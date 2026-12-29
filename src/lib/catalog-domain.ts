import {
  createId,
  getDateKey,
  isPositiveInteger,
  type CatalogState,
  type Product,
  type ProductDraft,
} from "./catalog-model";

function productFields(draft: ProductDraft) {
  const photo = draft.photoUrl ? { photoUrl: draft.photoUrl } : {};
  return {
    name: draft.name.trim(),
    brand: draft.brand.trim(),
    weightKg: draft.weightKg,
    phase: draft.phase,
    category: draft.category,
    flavor: draft.flavor.trim(),
    size: draft.size.trim(),
    notes: draft.notes.trim(),
    description: draft.description.trim(),
    active: draft.active,
    ...photo,
  };
}

export function addProduct(
  state: CatalogState,
  draft: ProductDraft,
  now = new Date(),
): CatalogState {
  const timestamp = now.toISOString();
  const product: Product = {
    id: createId(),
    ...productFields(draft),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  return { ...state, products: [product, ...state.products] };
}

export function updateProduct(
  state: CatalogState,
  productId: string,
  draft: ProductDraft,
  now = new Date(),
): CatalogState {
  return {
    ...state,
    products: state.products.map((product) =>
      product.id === productId
        ? {
            ...product,
            ...productFields(draft),
            id: product.id,
            createdAt: product.createdAt,
            updatedAt: now.toISOString(),
          }
        : product,
    ),
  };
}

export function deleteProduct(state: CatalogState, productId: string): CatalogState {
  return {
    ...state,
    products: state.products.filter((product) => product.id !== productId),
  };
}

export function addToSeparation(
  state: CatalogState,
  product: Product,
  quantity: number,
  now = new Date(),
): CatalogState {
  if (!product.active || !isPositiveInteger(quantity)) return state;
  const item = {
    id: createId(),
    productId: product.id,
    productName: product.name,
    brand: product.brand,
    weightKg: product.weightKg,
    quantity,
    status: "pending" as const,
    addedAt: now.toISOString(),
    completedAt: null,
  };
  return { ...state, separationItems: [item, ...state.separationItems] };
}

export function updateSeparationQuantity(
  state: CatalogState,
  itemId: string,
  quantity: number,
): CatalogState {
  if (!isPositiveInteger(quantity)) return state;
  return {
    ...state,
    separationItems: state.separationItems.map((item) =>
      item.id === itemId && item.status === "pending" ? { ...item, quantity } : item,
    ),
  };
}

export function removeSeparationItem(state: CatalogState, itemId: string): CatalogState {
  return {
    ...state,
    separationItems: state.separationItems.filter(
      (item) => item.id !== itemId || item.status !== "pending",
    ),
  };
}

export function completeSeparationItem(
  state: CatalogState,
  itemId: string,
  now = new Date(),
): CatalogState {
  const item = state.separationItems.find(
    (candidate) => candidate.id === itemId && candidate.status === "pending",
  );
  if (!item) return state;

  const completedAt = now.toISOString();
  const historyEntry = {
    id: createId(),
    productId: item.productId,
    productName: item.productName,
    brand: item.brand,
    weightKg: item.weightKg,
    quantity: item.quantity,
    completedAt,
    dateKey: getDateKey(now),
  };

  return {
    ...state,
    separationItems: state.separationItems.map((candidate) =>
      candidate.id === itemId
        ? { ...candidate, status: "completed" as const, completedAt }
        : candidate,
    ),
    history: [historyEntry, ...state.history],
  };
}

export interface ProductFilters {
  query?: string | undefined;
  brand?: string | undefined;
  phase?: string | undefined;
  weight?: string | undefined;
  category?: string | undefined;
  status?: string | undefined;
}

export function filterProducts(products: Product[], filters: ProductFilters): Product[] {
  const query = filters.query?.trim().toLocaleLowerCase("pt-BR") ?? "";
  return products.filter((product) => {
    const matchesQuery =
      !query ||
      `${product.name} ${product.brand}`.toLocaleLowerCase("pt-BR").includes(query);
    const matchesBrand = !filters.brand || product.brand === filters.brand;
    const matchesPhase = !filters.phase || product.phase === filters.phase;
    const matchesWeight = !filters.weight || String(product.weightKg) === filters.weight;
    const matchesCategory = !filters.category || product.category === filters.category;
    const matchesStatus =
      !filters.status ||
      (filters.status === "active" && product.active) ||
      (filters.status === "inactive" && !product.active);
    return (
      matchesQuery &&
      matchesBrand &&
      matchesPhase &&
      matchesWeight &&
      matchesCategory &&
      matchesStatus
    );
  });
}

export interface HistoryFilters {
  query?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
}

export function filterHistory(
  history: CatalogState["history"],
  filters: HistoryFilters,
): CatalogState["history"] {
  const query = filters.query?.trim().toLocaleLowerCase("pt-BR") ?? "";
  return history.filter((entry) => {
    const matchesQuery =
      !query ||
      `${entry.productName} ${entry.brand}`.toLocaleLowerCase("pt-BR").includes(query);
    const matchesFrom = !filters.from || entry.dateKey >= filters.from;
    const matchesTo = !filters.to || entry.dateKey <= filters.to;
    return matchesQuery && matchesFrom && matchesTo;
  });
}