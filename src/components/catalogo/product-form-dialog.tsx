import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Package } from "lucide-react";

import { validatePhoto } from "@/lib/catalog-cloud";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES,
  PHASES,
  categoryLabels,
  phaseLabels,
  type Category,
  type Phase,
  type Product,
  type ProductDraft,
} from "@/lib/catalog-model";

interface ProductFormDialogProps {
  product: Product | null;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: ProductDraft) => Promise<boolean>;
}

interface FormState {
  name: string;
  brand: string;
  weightKg: string;
  phase: Phase | "";
  category: Category | "";
  flavor: string;
  size: string;
  notes: string;
  description: string;
  active: boolean;
  photoUrl: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

function initialForm(product: Product | null): FormState {
  if (!product) {
    return {
      name: "",
      brand: "",
      weightKg: "",
      phase: "",
      category: "",
      flavor: "",
      size: "",
      notes: "",
      description: "",
      active: true,
      photoUrl: "",
    };
  }
  return {
    name: product.name,
    brand: product.brand,
    weightKg: product.weightKg === null ? "" : String(product.weightKg),
    phase: product.phase ?? "",
    category: product.category,
    flavor: product.flavor,
    size: product.size,
    notes: product.notes,
    description: product.description,
    active: product.active,
    photoUrl: product.photoUrl ?? "",
  };
}

export function ProductFormDialog({ product, onOpenChange, onSave }: ProductFormDialogProps) {
  const [form, setForm] = useState<FormState>(() => initialForm(product));
  const [photoFile, setPhotoFile] = useState<File | undefined>();
  const [saving, setSaving] = useState(false);
  useEffect(
    () => () => {
      if (form.photoUrl.startsWith("blob:")) URL.revokeObjectURL(form.photoUrl);
    },
    [form.photoUrl],
  );
  const [errors, setErrors] = useState<FormErrors>({});

  const setField = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      validatePhoto(file);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        photoUrl: error instanceof Error ? error.message : "Foto inválida.",
      }));
      return;
    }
    setPhotoFile(file);
    setField("photoUrl", URL.createObjectURL(file));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const nextErrors: FormErrors = {};
    const weight = Number(form.weightKg.replace(",", "."));
    if (!form.name.trim()) nextErrors.name = "Informe o nome ou a linha da ração.";
    if (!form.brand.trim()) nextErrors.brand = "Informe a marca.";
    if (!Number.isFinite(weight) || weight <= 0) {
      nextErrors.weightKg = "Informe um peso maior que zero.";
    }
    if (!form.phase) nextErrors.phase = "Selecione a fase.";
    if (!form.category) nextErrors.category = "Selecione a categoria.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !form.phase || !form.category) return;

    setSaving(true);
    try {
      await onSave({
        name: form.name,
        brand: form.brand,
        weightKg: weight,
        phase: form.phase,
        category: form.category,
        flavor: form.flavor,
        size: form.size,
        notes: form.notes,
        description: form.description,
        active: form.active,
        photoUrl: form.photoUrl,
        ...(photoFile ? { photoFile } : {}),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%_-_2rem)] overflow-y-auto rounded-3xl p-5 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl">{product ? "Editar ração" : "Nova ração"}</DialogTitle>
          <DialogDescription>
            Cadastre as informações da embalagem para encontrar o produto com facilidade.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <fieldset disabled={saving} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="product-name">Nome / linha *</Label>
                <Input
                  id="product-name"
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  placeholder="Ex.: Premium Cães Adultos"
                  className="h-12"
                  autoComplete="off"
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-brand">Marca *</Label>
                <Input
                  id="product-brand"
                  value={form.brand}
                  onChange={(event) => setField("brand", event.target.value)}
                  placeholder="Ex.: Marca da ração"
                  className="h-12"
                  autoComplete="off"
                />
                {errors.brand && <p className="text-sm text-destructive">{errors.brand}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-weight">Peso (kg) *</Label>
                <Input
                  id="product-weight"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={form.weightKg}
                  onChange={(event) => setField("weightKg", event.target.value)}
                  placeholder="Ex.: 15"
                  className="h-12"
                />
                {errors.weightKg && <p className="text-sm text-destructive">{errors.weightKg}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-phase">Fase *</Label>
                <Select
                  value={form.phase}
                  onValueChange={(value) => setField("phase", value as Phase)}
                >
                  <SelectTrigger id="product-phase" className="h-12 w-full">
                    <SelectValue placeholder="Selecione a fase" />
                  </SelectTrigger>
                  <SelectContent>
                    {PHASES.map((phase) => (
                      <SelectItem key={phase} value={phase}>
                        {phaseLabels[phase]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.phase && <p className="text-sm text-destructive">{errors.phase}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-category">Categoria *</Label>
                <Select
                  value={form.category}
                  onValueChange={(value) => setField("category", value as Category)}
                >
                  <SelectTrigger id="product-category" className="h-12 w-full">
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {categoryLabels[category]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-flavor">Sabor</Label>
                <Input
                  id="product-flavor"
                  value={form.flavor}
                  onChange={(event) => setField("flavor", event.target.value)}
                  placeholder="Ex.: Frango e arroz"
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-size">Porte</Label>
                <Input
                  id="product-size"
                  value={form.size}
                  onChange={(event) => setField("size", event.target.value)}
                  placeholder="Ex.: Médio e grande"
                  className="h-12"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="product-description">Descrição</Label>
                <Textarea
                  id="product-description"
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                  placeholder="Detalhes que ajudam a identificar a ração"
                  rows={3}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="product-notes">Observações</Label>
                <Textarea
                  id="product-notes"
                  value={form.notes}
                  onChange={(event) => setField("notes", event.target.value)}
                  placeholder="Anotações internas para a separação"
                  rows={2}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-input bg-muted/50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  <ImagePlus className="size-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <Label htmlFor="product-photo">Foto da embalagem</Label>
                  <Input
                    id="product-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhoto}
                    className="h-auto cursor-pointer py-2 text-sm"
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    JPEG, PNG ou WebP, até 10 MB. A foto será salva no armazenamento privado junto
                    com a ração.
                  </p>
                  {errors.photoUrl && <p className="text-sm text-destructive">{errors.photoUrl}</p>}
                  {form.photoUrl ? (
                    <img
                      src={form.photoUrl}
                      alt="Prévia da embalagem"
                      width={128}
                      height={128}
                      className="mt-2 h-32 w-32 rounded-2xl border object-cover"
                    />
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Package className="size-4" /> Nenhuma foto selecionada
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl bg-secondary/60 p-4">
              <div>
                <Label htmlFor="product-active" className="text-base">
                  Produto ativo
                </Label>
                <p className="text-sm text-muted-foreground">
                  Produtos inativos não aparecem para nova separação.
                </p>
              </div>
              <Switch
                id="product-active"
                checked={form.active}
                onCheckedChange={(checked) => setField("active", checked)}
                aria-label="Produto ativo"
              />
            </div>

            <DialogFooter className="gap-2 sm:space-x-0">
              <Button
                type="button"
                variant="outline"
                className="h-12"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" className="h-12">
                {saving ? "Salvando…" : product ? "Salvar alterações" : "Cadastrar ração"}
              </Button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
