import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock3,
  ListChecks,
  Minus,
  Package,
  Pencil,
  Plus,
  Share,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import {
  formatDateKey,
  formatDateTime,
  formatTime,
  formatWeight,
  getDateKey,
  isPositiveInteger,
  type Product,
  type SeparationItem,
} from "@/lib/catalog-model";

interface SeparationTabProps {
  products: Product[];
  items: SeparationItem[];
  onAdd: (product: Product, quantity: number) => Promise<boolean>;
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  onRemove: (itemId: string) => Promise<boolean>;
  onComplete: (itemId: string) => Promise<boolean>;
  onGoCatalog: () => void;
}

export function SeparationTab({
  products,
  items,
  onAdd,
  onUpdateQuantity,
  onRemove,
  onComplete,
  onGoCatalog,
}: SeparationTabProps) {
  const activeProducts = useMemo(() => products.filter((product) => product.active), [products]);
  const [saving, setSaving] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [quantityError, setQuantityError] = useState("");
  const [editingItem, setEditingItem] = useState<SeparationItem | null>(null);
  const [completeTarget, setCompleteTarget] = useState<SeparationItem | null>(null);
  const [removeTarget, setRemoveTarget] = useState<SeparationItem | null>(null);

  const selectedProduct = activeProducts.find((product) => product.id === selectedProductId);
  const pendingItems = items.filter((item) => item.status === "pending");
  const completedItems = items
    .filter((item) => item.status === "completed")
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const pendingUnits = pendingItems.reduce((total, item) => total + item.quantity, 0);
  const completedUnits = completedItems.reduce((total, item) => total + item.quantity, 0);
  const todayLabel = formatDateKey(getDateKey(), {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });

  const handleAdd = async () => {
    if (saving) return;
    const parsedQuantity = Number(quantity);
    if (!selectedProduct) {
      setQuantityError("Escolha um produto ativo.");
      return;
    }
    if (!isPositiveInteger(parsedQuantity)) {
      setQuantityError("Informe uma quantidade inteira maior que zero.");
      return;
    }
    setSaving(true);
    const saved = await onAdd(selectedProduct, parsedQuantity);
    setSaving(false);
    if (!saved) return;
    setQuantity("1");
    setQuantityError("");
    toast.success(
      `${parsedQuantity} ${parsedQuantity === 1 ? "unidade adicionada" : "unidades adicionadas"} à separação.`,
    );
  };

  return (
    <section aria-labelledby="separation-title" className="space-y-5">
      <div>
        <p className="mb-1 text-sm font-semibold uppercase tracking-[0.16em] text-primary/70">
          {todayLabel}
        </p>
        <h2 id="separation-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Separação diária
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          A lista recomeça automaticamente na virada do dia. O catálogo e o histórico são mantidos.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-3xl border-primary/15 bg-primary p-4 text-primary-foreground shadow-sm sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary-foreground/80">
            <Clock3 className="size-4" /> Pendentes
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{pendingUnits}</p>
          <p className="mt-1 text-sm text-primary-foreground/80">
            {pendingItems.length} {pendingItems.length === 1 ? "item" : "itens"} · unidades
          </p>
        </Card>
        <Card className="rounded-3xl border-success/20 bg-success/10 p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-success">
            <CheckCircle2 className="size-4" /> Concluídas
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-success">
            {completedUnits}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {completedItems.length} {completedItems.length === 1 ? "item" : "itens"} · unidades
          </p>
        </Card>
      </div>

      <Card className="rounded-3xl border-border/80 p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
            <Plus className="size-5" />
          </div>
          <div>
            <h3 className="font-bold">Adicionar à separação</h3>
            <p className="text-sm text-muted-foreground">Escolha o produto e a quantidade.</p>
          </div>
        </div>
        {activeProducts.length === 0 ? (
          <div className="rounded-2xl bg-muted/60 px-4 py-6 text-center">
            <Package className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-semibold">Nenhum produto ativo no catálogo</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Cadastre ou ative uma ração para montar a separação de hoje.
            </p>
            <Button variant="outline" className="mt-4 h-11" onClick={onGoCatalog}>
              Abrir catálogo
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
              <div className="space-y-2">
                <Label htmlFor="separation-product">Produto</Label>
                <Select
                  value={selectedProduct ? selectedProductId : ""}
                  onValueChange={(value) => {
                    setSelectedProductId(value);
                    setQuantityError("");
                  }}
                >
                  <SelectTrigger
                    id="separation-product"
                    className="h-12 w-full"
                    aria-label="Escolher produto"
                  >
                    <SelectValue placeholder="Escolha uma ração" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeProducts.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name} · {product.brand} · {formatWeight(product.weightKg)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="separation-quantity">Quantidade</Label>
                <Input
                  id="separation-quantity"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={quantity}
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    setQuantityError("");
                  }}
                  className="h-12"
                />
              </div>
            </div>
            {quantityError && <p className="text-sm text-destructive">{quantityError}</p>}
            <Button className="h-12 w-full rounded-xl" onClick={handleAdd} disabled={saving}>
              <Plus className="size-5" /> Adicionar pendentes
            </Button>
          </div>
        )}
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ListChecks className="size-5 text-primary" />
            <h3 className="text-lg font-bold">Pendentes</h3>
          </div>
          <Badge variant="secondary" className="px-3 py-1">
            {pendingItems.length}
          </Badge>
        </div>
        {pendingItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed bg-card px-5 py-10 text-center">
            <Clock3 className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-semibold">Nenhum item pendente</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Adicione produtos acima para começar a separação de hoje.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingItems.map((item) => (
              <PendingItemCard
                key={item.id}
                item={item}
                onEdit={() => setEditingItem(item)}
                onRemove={() => setRemoveTarget(item)}
                onComplete={() => setCompleteTarget(item)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" />
            <h3 className="text-lg font-bold">Concluídos hoje</h3>
          </div>
          <Badge className="bg-success/10 px-3 py-1 text-success hover:bg-success/10">
            {completedItems.length}
          </Badge>
        </div>
        {completedItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed bg-card px-5 py-8 text-center">
            <p className="text-sm text-muted-foreground">
              Os itens concluídos aparecerão aqui e ficarão registrados no histórico.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {completedItems.map((item) => (
              <CompletedItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>

      <InstallHint />

      {editingItem && (
        <EditQuantityDialog
          key={editingItem.id}
          item={editingItem}
          onOpenChange={(open) => {
            if (!open) setEditingItem(null);
          }}
          onSave={async (value) => {
            if (!(await onUpdateQuantity(editingItem.id, value))) return false;
            setEditingItem(null);
            toast.success("Quantidade atualizada.");
            return true;
          }}
        />
      )}

      <AlertDialog
        open={Boolean(completeTarget)}
        onOpenChange={(open) => {
          if (!open) setCompleteTarget(null);
        }}
      >
        <AlertDialogContent className="w-[calc(100%_-_2rem)] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Concluir este item?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirme que todas as {completeTarget?.quantity} unidades de{" "}
              {completeTarget?.productName}
              foram separadas. O item será movido para concluídos e registrado no histórico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className="h-11">Voltar</AlertDialogCancel>
            <AlertDialogAction
              className="h-11"
              onClick={async () => {
                if (completeTarget && (await onComplete(completeTarget.id)))
                  toast.success("Item concluído e registrado no histórico.");
              }}
            >
              <Check className="size-4" /> Confirmar conclusão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent className="w-[calc(100%_-_2rem)] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover item pendente?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget?.productName} será removido da separação de hoje. Essa ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (removeTarget && (await onRemove(removeTarget.id)))
                  toast.success("Item removido da separação.");
              }}
            >
              Remover item
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function PendingItemCard({
  item,
  onEdit,
  onRemove,
  onComplete,
}: {
  item: SeparationItem;
  onEdit: () => void;
  onRemove: () => void;
  onComplete: () => void;
}) {
  return (
    <Card className="rounded-3xl border-border/80 p-4 shadow-sm sm:p-5">
      <div className="flex gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
          <Package className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-snug">{item.productName}</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.brand} · {formatWeight(item.weightKg)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Adicionado às {formatTime(item.addedAt)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-3xl font-extrabold leading-none text-primary">{item.quantity}</p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            {item.quantity === 1 ? "unidade" : "unidades"}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11" onClick={onEdit}>
          <Pencil className="size-4" /> Editar
        </Button>
        <Button
          variant="ghost"
          className="h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="size-4" /> Remover
        </Button>
        <Button className="col-span-2 h-12 rounded-xl" onClick={onComplete}>
          <Check className="size-5" /> Concluir item
        </Button>
      </div>
    </Card>
  );
}

function CompletedItemCard({ item }: { item: SeparationItem }) {
  return (
    <Card className="rounded-3xl border-success/20 bg-success/5 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="size-7 shrink-0 text-success" />
        <div className="min-w-0 flex-1">
          <h4 className="font-bold">{item.productName}</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.quantity} {item.quantity === 1 ? "unidade" : "unidades"} · concluído às{" "}
            {item.completedAt ? formatTime(item.completedAt) : "--:--"}
          </p>
        </div>
        <Badge className="shrink-0 bg-success/10 text-success hover:bg-success/10">Concluído</Badge>
      </div>
    </Card>
  );
}

function EditQuantityDialog({
  item,
  onOpenChange,
  onSave,
}: {
  item: SeparationItem;
  onOpenChange: (open: boolean) => void;
  onSave: (quantity: number) => Promise<boolean>;
}) {
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [error, setError] = useState("");
  const parsedQuantity = Number(quantity);

  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (saving) return;
    if (!isPositiveInteger(parsedQuantity)) {
      setError("Informe uma quantidade inteira maior que zero.");
      return;
    }
    setSaving(true);
    try {
      await onSave(parsedQuantity);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%_-_2rem)] rounded-3xl">
        <DialogHeader>
          <DialogTitle>Editar quantidade</DialogTitle>
          <DialogDescription>{item.productName}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="edit-quantity">Quantidade de unidades</Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              aria-label="Diminuir quantidade"
              onClick={() => setQuantity(String(Math.max(1, (parsedQuantity || 1) - 1)))}
            >
              <Minus className="size-5" />
            </Button>
            <Input
              id="edit-quantity"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                setError("");
              }}
              className="h-12 text-center text-lg font-bold"
            />
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              aria-label="Aumentar quantidade"
              onClick={() => setQuantity(String((parsedQuantity || 0) + 1))}
            >
              <Plus className="size-5" />
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button variant="outline" className="h-11" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="h-11" onClick={save} disabled={saving}>
            Salvar quantidade
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InstallHint() {
  return (
    <Card className="rounded-3xl border-secondary bg-secondary/50 p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-card text-primary">
          <Smartphone className="size-5" />
        </div>
        <div>
          <h3 className="font-bold">Instale no seu iPhone</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Abra no Safari, toque em <Share className="inline size-4 align-[-2px]" /> Compartilhar e
            escolha <strong>Adicionar à Tela de Início</strong>. Assim o Catálogo Pet fica com cara
            de aplicativo.
          </p>
        </div>
      </div>
    </Card>
  );
}
