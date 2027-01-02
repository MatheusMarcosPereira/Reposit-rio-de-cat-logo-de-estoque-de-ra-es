import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { Suspense, useEffect, useState } from "react";
import {
  History,
  ListChecks,
  LoaderCircle,
  Package,
  PawPrint,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { CatalogTab } from "@/components/catalogo/catalog-tab";
import { SeparationTab } from "@/components/catalogo/separation-tab";
import { HistoryTab } from "@/components/catalogo/history-tab";
import { AuthGate } from "@/components/catalogo/auth-gate";
import { useCatalogStore } from "@/hooks/use-catalog-store";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";
import type { AppSearch, AppTab, SearchPatch } from "@/lib/app-search";
import type { ProductDraft } from "@/lib/catalog-model";

const tabs: { id: AppTab; label: string; icon: typeof Package }[] = [
  { id: "separacao", label: "Separação", icon: ListChecks },
  { id: "catalogo", label: "Catálogo", icon: Package },
  { id: "historico", label: "Histórico", icon: History },
];

export const Route = createFileRoute("/")({
  validateSearch: (raw): AppSearch => {
    const result: AppSearch = {};
    if (raw["tab"] === "separacao" || raw["tab"] === "catalogo" || raw["tab"] === "historico")
      result.tab = raw["tab"];
    for (const key of [
      "q",
      "brand",
      "phase",
      "weight",
      "category",
      "status",
      "hq",
      "from",
      "to",
    ] as const) {
      if (typeof raw[key] === "string" && raw[key]) result[key] = raw[key];
    }
    return result;
  },
  head: () => ({
    meta: [
      { title: "Catálogo Pet | Rações & estoque" },
      {
        name: "description",
        content:
          "Seu catálogo privado de rações, separação diária e histórico de unidades concluídas.",
      },
      { property: "og:title", content: "Catálogo Pet | Rações & estoque" },
      {
        property: "og:description",
        content: "Organize suas rações e acompanhe a separação diária.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});
function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-72 items-center justify-center gap-3 text-muted-foreground"
    >
      <LoaderCircle className="size-5 animate-spin" /> Carregando Catálogo Pet…
    </div>
  );
}
function Index() {
  const search = Route.useSearch();
  const tab = search.tab ?? "separacao";
  return (
    <div className="min-h-dvh bg-background pb-[calc(6rem_+_env(safe-area-inset-bottom))] sm:pb-10">
      <header className="border-b border-primary/10 bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-5 sm:px-8 sm:py-7">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <PawPrint className="size-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Catálogo Pet</h1>
            <p className="text-sm text-muted-foreground">Rações &amp; estoque</p>
          </div>
          <div className="ml-auto hidden items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm text-secondary-foreground sm:flex">
            <ShieldCheck className="size-4" /> Espaço privado
          </div>
        </div>
      </header>
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:mx-auto sm:mt-6 sm:max-w-6xl sm:border-0 sm:bg-transparent sm:px-8 sm:pb-0"
      >
        <div className="grid grid-cols-3 gap-1 px-3 py-2 sm:max-w-lg sm:gap-2 sm:rounded-2xl sm:border sm:bg-card sm:p-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              to="/"
              search={(prev) => ({ ...prev, tab: id })}
              aria-current={tab === id ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-bold transition-colors sm:min-h-12 sm:flex-row sm:gap-2 sm:text-sm ${tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <ClientOnly fallback={<Loading />}>
          <Suspense fallback={<Loading />}>
            <Workspace />
          </Suspense>
        </ClientOnly>
      </main>
    </div>
  );
}
function Workspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) {
        setSession(data.session);
        setChecking(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setChecking(false);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);
  if (checking) return <Loading />;
  if (recovery) return <AuthGate recovery onRecoveryComplete={() => setRecovery(false)} />;
  if (!session) return <AuthGate />;
  return <AuthenticatedWorkspace />;
}
function AuthenticatedWorkspace() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const store = useCatalogStore();
  const onSearchChange = (patch: SearchPatch) => {
    void navigate({
      to: ".",
      search: (prev) => {
        const next = { ...prev, ...patch };
        for (const key of Object.keys(next) as (keyof AppSearch)[])
          if (!next[key]) delete next[key];
        return next as AppSearch;
      },
      replace: true,
    });
  };
  const saveProduct = (draft: ProductDraft, id?: string) =>
    id ? store.updateProduct(id, draft) : store.addProduct(draft);
  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-secondary"
        >
          <LogOut className="size-4" /> Sair da conta
        </button>
      </div>
      {store.accessRequired && (
        <div
          role="alert"
          className="rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm leading-relaxed"
        >
          <p className="font-bold">Não foi possível acessar os dados privados</p>
          <p className="mt-1">
            Sua sessão está ativa, mas o banco recusou o acesso. Confira as políticas de segurança e
            tente novamente.
          </p>
        </div>
      )}
      <div aria-busy={store.isSaving}>
        {(search.tab ?? "separacao") === "separacao" && (
          <SeparationTab
            products={store.state.products}
            items={store.state.separationItems}
            onAdd={store.addToSeparation}
            onUpdateQuantity={store.updateSeparationQuantity}
            onRemove={store.removeSeparationItem}
            onComplete={store.completeSeparationItem}
            onGoCatalog={() => onSearchChange({ tab: "catalogo" })}
          />
        )}
        {search.tab === "catalogo" && (
          <CatalogTab
            products={store.state.products}
            search={search}
            onSearchChange={onSearchChange}
            onSaveProduct={saveProduct}
            onDeleteProduct={store.deleteProduct}
          />
        )}
        {search.tab === "historico" && (
          <HistoryTab
            history={store.state.history}
            search={search}
            onSearchChange={onSearchChange}
          />
        )}
      </div>
    </div>
  );
}
