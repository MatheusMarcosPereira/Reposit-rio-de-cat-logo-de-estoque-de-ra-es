import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  createEmptyState,
  getDateKey,
  type CatalogState,
  type Product,
  type ProductDraft,
} from "./catalog-model";

const PHOTO_BUCKET = "pet-product-photos";
export const catalogQueryKey = ["pet-catalog"] as const;
export interface CloudCatalog {
  state: CatalogState;
  accessRequired: boolean;
}

// Advance by the actual returned count, not the requested size: Cloud may cap responses.
async function readPages<T>(
  page: (
    offset: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const result = await page(rows.length);
    if (result.error) throw result.error;
    if (!result.data?.length) return rows;
    rows.push(...result.data);
  }
}

export async function loadCloudCatalog(): Promise<CloudCatalog> {
  try {
    const products = await readPages<Tables<"products">>((offset) =>
      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .range(offset, offset + 199),
    );
    const today = getDateKey();
    const items = await readPages<Tables<"separation_items">>((offset) =>
      supabase
        .from("separation_items")
        .select("*")
        .eq("date_key", today)
        .order("added_at", { ascending: false })
        .order("id")
        .range(offset, offset + 199),
    );
    const history = await readPages<Tables<"separation_items">>((offset) =>
      supabase
        .from("separation_items")
        .select("*")
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .order("id")
        .range(offset, offset + 199),
    );
    const mappedProducts = await Promise.all(
      products.map(async (row): Promise<Product> => {
        let photoUrl: string | undefined;
        if (row.photo_path) {
          const photo = await supabase.storage
            .from(PHOTO_BUCKET)
            .createSignedUrl(row.photo_path, 3600);
          if (photo.error)
            throw new Error("Não foi possível carregar uma foto privada. Tente novamente.");
          photoUrl = photo.data.signedUrl;
        }
        return {
          id: row.id,
          ownerId: row.owner_id,
          name: row.name,
          brand: row.brand,
          weightKg: Number(row.weight_kg),
          phase: row.phase as Product["phase"],
          category: row.category as Product["category"],
          flavor: row.flavor,
          size: row.size,
          notes: row.notes,
          description: row.description,
          active: row.active,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          ...(row.photo_path ? { photoPath: row.photo_path } : {}),
          ...(photoUrl ? { photoUrl } : {}),
        };
      }),
    );
    return {
      accessRequired: false,
      state: {
        products: mappedProducts,
        separationDate: today,
        separationItems: items.map((row) => ({
          id: row.id,
          productId: row.product_id,
          productName: row.product_name,
          brand: row.brand,
          weightKg: Number(row.weight_kg),
          quantity: row.quantity,
          status: row.status as "pending" | "completed",
          addedAt: row.added_at,
          completedAt: row.completed_at,
        })),
        history: history
          .filter((row) => row.completed_at)
          .map((row) => ({
            id: row.id,
            productId: row.product_id,
            productName: row.product_name,
            brand: row.brand,
            weightKg: Number(row.weight_kg),
            quantity: row.quantity,
            completedAt: row.completed_at!,
            dateKey: row.date_key,
          })),
      },
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error.code === "42501" || error.code === "PGRST301")
    )
      return { state: createEmptyState(), accessRequired: true };
    throw new Error(
      "Não foi possível carregar os dados do Lovable Cloud. Verifique sua conexão e tente novamente.",
    );
  }
}

export function validatePhoto(file: File): void {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Escolha uma foto JPEG, PNG ou WebP.");
  if (file.size > 10 * 1024 * 1024) throw new Error("A foto deve ter no máximo 10 MB.");
}

export async function saveCloudProduct(draft: ProductDraft, existing?: Product): Promise<void> {
  if (draft.weightKg === null) throw new Error("Informe o peso antes de salvar.");
  if (draft.photoFile) validatePhoto(draft.photoFile);
  const fields = {
    name: draft.name.trim(),
    brand: draft.brand.trim(),
    weight_kg: draft.weightKg,
    phase: draft.phase,
    category: draft.category,
    flavor: draft.flavor.trim(),
    size: draft.size.trim(),
    notes: draft.notes.trim(),
    description: draft.description.trim(),
    active: draft.active,
  };
  let productId = existing?.id;
  let ownerId = existing?.ownerId;
  let uploadedPath: string | undefined;
  try {
    if (!existing) {
      const created = await supabase.from("products").insert(fields).select("id,owner_id").single();
      if (created.error) throw created.error;
      productId = created.data.id;
      ownerId = created.data.owner_id;
    }
    if (!productId || !ownerId) throw new Error("Entre na sua conta para salvar a ração.");
    if (draft.photoFile) {
      const extension =
        draft.photoFile.type === "image/jpeg"
          ? "jpg"
          : draft.photoFile.type === "image/png"
            ? "png"
            : "webp";
      uploadedPath = `${ownerId}/${productId}/${crypto.randomUUID()}.${extension}`;
      const uploaded = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(uploadedPath, draft.photoFile, {
          contentType: draft.photoFile.type,
          upsert: false,
        });
      if (uploaded.error) throw uploaded.error;
    }
    if (existing || uploadedPath) {
      const saved = await supabase
        .from("products")
        .update({ ...fields, ...(uploadedPath ? { photo_path: uploadedPath } : {}) })
        .eq("id", productId)
        .select("id")
        .single();
      if (saved.error) throw saved.error;
    }
  } catch (error) {
    if (uploadedPath) await supabase.storage.from(PHOTO_BUCKET).remove([uploadedPath]);
    if (!existing && productId) await supabase.from("products").delete().eq("id", productId);
    throw new Error(
      "Não foi possível salvar a ração e sua foto. Confira a conexão e o acesso à conta.",
    );
  }
  if (uploadedPath && existing?.photoPath)
    await supabase.storage.from(PHOTO_BUCKET).remove([existing.photoPath]);
}

export async function deleteCloudProduct(product: Product): Promise<void> {
  const result = await supabase
    .from("products")
    .delete()
    .eq("id", product.id)
    .select("id")
    .single();
  if (result.error) throw new Error("Não foi possível excluir a ração. Tente novamente.");
  if (product.photoPath) await supabase.storage.from(PHOTO_BUCKET).remove([product.photoPath]);
}

export async function addCloudSeparation(productId: string, quantity: number): Promise<void> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 2_147_483_647)
    throw new Error("Informe uma quantidade inteira positiva.");
  const dateKey = getDateKey();
  const existing = await supabase
    .from("separation_items")
    .select("id,quantity")
    .eq("product_id", productId)
    .eq("date_key", dateKey)
    .eq("status", "pending")
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) {
    const nextQuantity = existing.data.quantity + quantity;
    if (nextQuantity > 2_147_483_647)
      throw new Error("A quantidade total ultrapassa o limite permitido.");
    const updated = await supabase
      .from("separation_items")
      .update({ quantity: nextQuantity })
      .eq("id", existing.data.id)
      .eq("status", "pending")
      .select("id")
      .single();
    if (updated.error) throw updated.error;
    return;
  }
  const result = await supabase
    .from("separation_items")
    .insert({ product_id: productId, quantity, time_zone: timeZone })
    .select("id")
    .single();
  if (result.error)
    throw new Error(
      "Não foi possível adicionar. Verifique se o produto está ativo e a quantidade é inteira positiva.",
    );
}

export async function changeCloudSeparation(
  itemId: string,
  action: "quantity" | "remove" | "complete",
  quantity?: number,
): Promise<void> {
  if (
    action === "quantity" &&
    (quantity === undefined ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > 2_147_483_647)
  )
    throw new Error("Informe uma quantidade inteira positiva.");
  const table = supabase.from("separation_items");
  const query =
    action === "remove"
      ? table.delete()
      : table.update(action === "complete" ? { status: "completed" } : { quantity: quantity! });
  const result = await query.eq("id", itemId).eq("status", "pending").select("id").single();
  if (result.error)
    throw new Error(
      "Não foi possível alterar o item. Atualize a lista: ele pode ter sido concluído ou pertencer a outro dia.",
    );
}
