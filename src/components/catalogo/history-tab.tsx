import { useMemo } from "react";
import { CalendarDays, CheckCircle2, History, Package, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { filterHistory } from "@/lib/catalog-domain";
import {
  formatDateKey,
  formatTime,
  formatWeight,
  getDateKey,
  type HistoryEntry,
} from "@/lib/catalog-model";
import type { AppSearch, SearchPatch } from "@/lib/app-search";

interface HistoryTabProps {
  history: HistoryEntry[];
  search: AppSearch;
  onSearchChange: (patch: SearchPatch) => void;
}

export function HistoryTab({ history, search, onSearchChange }: HistoryTabProps) {
  const filteredHistory = useMemo(
    () =>
      filterHistory(history, {
        query: search.hq,
        from: search.from,
        to: search.to,
      }).sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [history, search.hq, search.from, search.to],
  );
  const totalUnits = filteredHistory.reduce((total, entry) => total + entry.quantity, 0);
  const periodInvalid = Boolean(search.from && search.to && search.from > search.to);
  const grouped = useMemo(() => {
    const groups = new Map<string, HistoryEntry[]>();
    filteredHistory.forEach((entry) => {
      const group = groups.get(entry.dateKey) ?? [];
      group.push(entry);
      groups.set(entry.dateKey, group);
    });
    return [...groups.entries()];
  }, [filteredHistory]);

  const setToday = () => {
    const today = getDateKey();
    onSearchChange({ from: today, to: today });
  };
  const setLastSevenDays = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 6);
    onSearchChange({ from: getDateKey(start), to: getDateKey(end) });
  };
  const clearPeriod = () => onSearchChange({ from: undefined, to: undefined });

  return (
    <section aria-labelledby="history-title" className="space-y-5">
      <div>
        <p className="mb-1 text-sm font-semibold uppercase tracking-[0.16em] text-primary/70">
          Acompanhe o trabalho
        </p>
        <h2 id="history-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Histórico de separações
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Consulte itens concluídos, quantidades e totais por data ou período.
        </p>
      </div>

      <Card className="space-y-4 rounded-3xl border-border/80 p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search.hq ?? ""}
            onChange={(event) => onSearchChange({ hq: event.target.value || undefined })}
            placeholder="Buscar por produto ou marca"
            aria-label="Buscar no histórico por produto ou marca"
            className="h-12 rounded-xl pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="h-10" onClick={setToday}>
            Hoje
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10"
            onClick={setLastSevenDays}
          >
            Últimos 7 dias
          </Button>
          {(search.from || search.to) && (
            <Button type="button" variant="ghost" size="sm" className="h-10" onClick={clearPeriod}>
              Limpar período
            </Button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="history-from">Data inicial</Label>
            <Input
              id="history-from"
              type="date"
              value={search.from ?? ""}
              onChange={(event) => onSearchChange({ from: event.target.value || undefined })}
              className="h-12"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="history-to">Data final</Label>
            <Input
              id="history-to"
              type="date"
              value={search.to ?? ""}
              onChange={(event) => onSearchChange({ to: event.target.value || undefined })}
              className="h-12"
            />
          </div>
        </div>
        {periodInvalid && (
          <p role="alert" className="text-sm text-destructive">
            A data inicial precisa ser anterior ou igual à data final.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-3xl p-4 shadow-sm">
          <p className="text-sm font-semibold text-muted-foreground">Registros encontrados</p>
          <p className="mt-2 text-3xl font-extrabold text-primary">{filteredHistory.length}</p>
        </Card>
        <Card className="rounded-3xl p-4 shadow-sm">
          <p className="text-sm font-semibold text-muted-foreground">Unidades separadas</p>
          <p className="mt-2 text-3xl font-extrabold text-primary">{totalUnits}</p>
        </Card>
      </div>

      {history.length === 0 ? (
        <EmptyHistory
          title="Nenhuma separação concluída"
          description="Quando você concluir um item na Separação, ele aparecerá aqui com data, horário e quantidade."
        />
      ) : filteredHistory.length === 0 || periodInvalid ? (
        <EmptyHistory
          title="Nenhum registro neste período"
          description="Tente outro produto, outra data ou limpe os filtros para ver o histórico completo."
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(([dateKey, entries]) => (
            <section
              key={dateKey}
              className="space-y-3"
              aria-label={`Separações de ${formatDateKey(dateKey)}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-5 text-primary" />
                  <h3 className="font-bold capitalize">
                    {formatDateKey(dateKey, {
                      weekday: "long",
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </h3>
                </div>
                <span className="shrink-0 text-sm font-semibold text-muted-foreground">
                  {entries.reduce((total, entry) => total + entry.quantity, 0)} un.
                </span>
              </div>
              <Card className="divide-y overflow-hidden rounded-3xl border-border/80 shadow-sm">
                {entries.map((entry) => (
                  <HistoryRow key={entry.id} entry={entry} />
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function HistoryRow({ entry }: { entry: HistoryEntry }) {
  return (
    <div className="flex items-center gap-3 p-4 sm:p-5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-success/10 text-success">
        <CheckCircle2 className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="font-bold leading-snug">{entry.productName}</h4>
        <p className="mt-1 text-sm text-muted-foreground">
          {entry.brand} · {formatWeight(entry.weightKg)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Concluído às {formatTime(entry.completedAt)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-2xl font-extrabold text-primary">{entry.quantity}</p>
        <p className="text-xs text-muted-foreground">
          {entry.quantity === 1 ? "unidade" : "unidades"}
        </p>
      </div>
    </div>
  );
}

function EmptyHistory({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-3xl border border-dashed bg-card px-6 py-14 text-center">
      <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-secondary text-secondary-foreground">
        <History className="size-8" />
      </div>
      <h3 className="mt-5 text-xl font-bold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
