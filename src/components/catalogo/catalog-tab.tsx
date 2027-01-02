import { useMemo, useState } from "react";
import { ChevronDown, Filter, Package, Search, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { filterProducts } from "@/lib/catalog-domain";
import {
  CATEGORIES,
  PHASES,
  categoryLabels,
  formatWeight,
  phaseLabels,
  type Product,
} from "@/lib/catalog-model";
import type { AppSearch, SearchPatch } from "@/lib/app-search";

interface CatalogTabProps {
  products: Product[];
  search: AppSearch;
  onSearchChange: (patch: SearchPatch) => void;
}

export function CatalogTab({ products, search, onSearchChange }: CatalogTabProps) {
  const [showFilters, setShowFilters] = useState(false);

  const brands = useMemo(
    () => [...new Set(products.map((product) => product.brand))].sort((a, b) => a.localeCompare(b)),
    [products],
  );
  const weights = useMemo(
    () =>
      [
        ...new Set(products.map((product) => product.weightKg).filter((weight) => weight !== null)),
      ].sort((a, b) => a - b),
    [products],
  );
  const filteredProducts = useMemo(
    () =>
      filterProducts(products, {
        query: search.q,
        brand: search.brand,
        phase: search.phase,
        weight: search.weight,
        category: search.category,
        status: search.status,
      }),
    [products, search],
  );
  const hasFilters = Boolean(
    search.q || search.brand || search.phase || search.weight || search.category || search.status,
  );

  const clearFilters = () => {
    onSearchChange({
      q: undefined,
      brand: undefined,
      phase: undefined,
      weight: undefined,
      category: undefined,
      status: undefined,
    });
  };

  return (
    <section aria-labelledby="catalog-title" className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-sm font-semibold uppercase tracking-[0.16em] text-primary/70">
            Organize seu estoque
          </p>
          <h2 id="catalog-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Catálogo de rações
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {`${products.length} ${products.length === 1 ? "produto cadastrado" : "produtos cadastrados"}`}
          </p>
        </div>
      </div>
      <p className="rounded-xl bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
        O catálogo é atualizado por solicitação no chat. As fotos das embalagens podem ser
        adicionadas depois.
      </p>

      <Card className="space-y-4 rounded-3xl border-border/80 p-4 shadow-sm sm:p-5">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search.q ?? ""}
              onChange={(event) => onSearchChange({ q: event.target.value || undefined })}
              placeholder="Buscar por nome ou marca"
              aria-label="Buscar por nome ou marca"
              className="h-12 rounded-xl pl-10"
            />
          </div>
          <Button
            type="button"
            variant={showFilters || hasFilters ? "secondary" : "outline"}
            className="h-12 shrink-0 rounded-xl px-3 sm:px-4"
            onClick={() => setShowFilters((current) => !current)}
            aria-expanded={showFilters}
            aria-label="Filtros"
          >
            <SlidersHorizontal className="size-5" />
            <span className="hidden sm:inline">Filtros</span>
            <ChevronDown
              className={`size-4 transition-transform ${showFilters ? "rotate-180" : ""}`}
            />
          </Button>
        </div>

        {showFilters && (
          <div className="grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-5">
            <FilterSelect
              label="Marca"
              value={search.brand ?? "all"}
              onValueChange={(value) =>
                onSearchChange({ brand: value === "all" ? undefined : value })
              }
              options={brands.map((brand) => ({ value: brand, label: brand }))}
              allLabel="Todas as marcas"
            />
            <FilterSelect
              label="Fase"
              value={search.phase ?? "all"}
              onValueChange={(value) =>
                onSearchChange({ phase: value === "all" ? undefined : value })
              }
              options={PHASES.map((phase) => ({ value: phase, label: phaseLabels[phase] }))}
              allLabel="Todas as fases"
            />
            <FilterSelect
              label="Peso"
              value={search.weight ?? "all"}
              onValueChange={(value) =>
                onSearchChange({ weight: value === "all" ? undefined : value })
              }
              options={weights.map((weight) => ({
                value: String(weight),
                label: formatWeight(weight),
              }))}
              allLabel="Todos os pesos"
            />
            <FilterSelect
              label="Categoria"
              value={search.category ?? "all"}
              onValueChange={(value) =>
                onSearchChange({ category: value === "all" ? undefined : value })
              }
              options={CATEGORIES.map((category) => ({
                value: category,
                label: categoryLabels[category],
              }))}
              allLabel="Todas as categorias"
            />
            <FilterSelect
              label="Situação"
              value={search.status ?? "all"}
              onValueChange={(value) =>
                onSearchChange({ status: value === "all" ? undefined : value })
              }
              options={[
                { value: "active", label: "Ativos" },
                { value: "inactive", label: "Inativos" },
              ]}
              allLabel="Ativos e inativos"
            />
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                className="h-11 justify-start px-2 text-muted-foreground sm:col-span-2 lg:col-span-5"
                onClick={clearFilters}
              >
                <Filter className="size-4" /> Limpar filtros
              </Button>
            )}
          </div>
        )}
      </Card>

      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed bg-card px-6 py-14 text-center">
          <Search className="mx-auto size-10 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">Nenhuma ração encontrada</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Tente outro nome ou remova os filtros para ver todos os produtos.
          </p>
          <Button variant="outline" className="mt-5 h-11" onClick={clearFilters}>
            Limpar filtros
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

function FilterSelect({
  label,
  value,
  onValueChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  allLabel: string;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className="h-11 w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <Card className="overflow-hidden rounded-3xl border-border/80 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex gap-4 p-4 sm:p-5">
        {product.photoUrl ? (
          <img
            src={product.photoUrl}
            alt={`Embalagem de ${product.name}`}
            width={80}
            height={80}
            className="size-20 shrink-0 rounded-2xl border object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <Package className="size-9" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-base font-bold leading-snug">{product.name}</h3>
              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="inline-flex size-6 items-center justify-center rounded-md bg-primary/10 text-[10px] font-extrabold text-primary"
                >
                  {brandMonogram(product.brand)}
                </span>
                <span className="truncate">{product.brand}</span>
              </div>
            </div>
            <Badge
              variant={product.active ? "secondary" : "outline"}
              className={product.active ? "shrink-0 bg-success/10 text-success" : "shrink-0"}
            >
              {product.active ? "Ativo" : "Inativo"}
            </Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge variant="outline">{formatWeight(product.weightKg)}</Badge>
            <Badge variant="outline">
              {product.phase ? phaseLabels[product.phase] : "Fase não informada"}
            </Badge>
            <Badge variant="outline">{categoryLabels[product.category]}</Badge>
          </div>
        </div>
      </div>
      {(product.flavor || product.size || product.description) && (
        <div className="border-t px-4 py-3 text-sm text-muted-foreground sm:px-5">
          {product.flavor && <p>Sabor: {product.flavor}</p>}
          {product.size && <p>Porte: {product.size}</p>}
          {product.description && <p className="mt-1 line-clamp-2">{product.description}</p>}
        </div>
      )}
    </Card>
  );
}

function brandMonogram(brand: string): string {
  const words = brand.trim().split(/\s+/);
  return words.length > 1
    ? words
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toLocaleUpperCase("pt-BR")
    : brand.slice(0, 2).toLocaleUpperCase("pt-BR");
}
