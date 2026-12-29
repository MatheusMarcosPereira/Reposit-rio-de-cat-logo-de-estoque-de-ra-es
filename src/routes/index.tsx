import { useState } from "react";
import { Boxes, ClipboardList, History, PawPrint } from "lucide-react";

import { CatalogTab } from "@/components/catalogo/catalog-tab";
import { HistoryTab } from "@/components/catalogo/history-tab";
import { SeparationTab } from "@/components/catalogo/separation-tab";
import { Button } from "@/components/ui/button";
import { useCatalogStore } from "@/hooks/use-catalog-store";
import type { AppSearch, AppTab, SearchPatch } from "@/lib/app-search";
import type { ProductDraft } from "@/lib/catalog-model";

const tabs: { id: AppTab; label: string; shortLabel: string; icon: typeof ClipboardList }[] = [
  { id: "separacao", label: "Separação", shortLabel: "Separar", icon: ClipboardList },
  { id: "catalogo", label: "Catálogo", shortLabel: "Catálogo", icon: Boxes },
  { id: "historico", label: "Histórico", shortLabel: "Histórico", icon: History },
];

export const Route = createFileRoute("/")({
  component: Index,
});

import { createFileRoute } from "@tanstack/react-router";

function Index() {
  const store = useCatalogStore();
  const [tab, setTab] = useState<AppTab>("separacao");
  const [search, setSearch] = useState<AppSearch>({});

  const onSearchChange = (patch: SearchPatch) => {
    setSearch((current) => ({ ...current, ...patch }));
  };

  const saveProduct = (draft: ProductDraft, productId?: string) => {
    if (productId) store.updateProduct(productId, draft);
    else store.addProduct(draft);
  };

  if (store.isLoading || !store.state) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="text-center">
          <div className="mx-auto mb-3 size-10 animate-pulse rounded-2xl bg-primary/15" />
          <p className="text-sm font-semibold text-muted-foreground">Carregando Catálogo Pet…</p>
        </div>
      </main>
    );
  }

  const { products, separationItems, history } = store.state;

  return (
    <main className="min-h-screen bg-background pb-24 text-foreground">
      <header className="border-b border-border/70 bg-card/95">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <PawPrint className="size-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-heading text-xl font-extrabold tracking-tight sm:text-2xl">Catálogo Pet</h1>
              <p className="text-xs font-medium text-muted-foreground sm:text-sm">Rações, separação e histórico</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground">
              {products.length} {products.length === 1 ? "produto" : "produtos"}
            </span>
          </div>
        </div>
      </header>

      <nav aria-label="Seções do aplicativo" className="sticky top-0 z-20 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-3 gap-2 px-3 py-2 sm:px-6">
          {tabs.map(({ id, label, shortLabel, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              variant={tab === id ? "default" : "ghost"}
              className="h-11 rounded-xl px-2 sm:h-12 sm:px-4"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id)}
            >
              <Icon className="size-4 shrink-0" />
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </Button>
          ))}
        </div>
      </nav>

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === "separacao" && (
          <SeparationTab
            products={products}
            items={separationItems}
            onAdd={store.addToSeparation}
            onUpdateQuantity={store.updateSeparationQuantity}
            onRemove={store.removeSeparationItem}
            onComplete={store.completeSeparationItem}
            onGoCatalog={() => setTab("catalogo")}
          />
        )}
        {tab === "catalogo" && (
          <CatalogTab
            products={products}
            search={search}
            onSearchChange={onSearchChange}
            onSaveProduct={saveProduct}
            onDeleteProduct={store.deleteProduct}
          />
        )}
        {tab === "historico" && (
          <HistoryTab history={history} search={search} onSearchChange={onSearchChange} />
        )}
      </div>

      <footer className="mx-auto max-w-6xl px-4 pb-5 text-center text-xs text-muted-foreground sm:px-6">
        Catálogo Pet · Seus registros ficam salvos neste navegador.
      </footer>
    </main>
  );
}
