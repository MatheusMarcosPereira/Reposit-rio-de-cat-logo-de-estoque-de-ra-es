import { useCallback, useEffect } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addToSeparation,
  completeSeparationItem,
  removeSeparationItem,
  updateSeparationQuantity,
} from "@/lib/catalog-domain";
import { ensureCurrentDay, loadCatalogState, saveCatalogState } from "@/lib/catalog-storage";
import { getDateKey, type CatalogState, type Product } from "@/lib/catalog-model";

export const catalogQueryKey = ["pet-catalog-local"] as const;

export function useCatalogStore() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: catalogQueryKey,
    queryFn: () => loadCatalogState(),
    staleTime: Infinity,
  });

  const setState = useCallback(
    (update: (state: CatalogState) => CatalogState): boolean => {
      try {
        const current = queryClient.getQueryData<CatalogState>(catalogQueryKey) ?? data;
        const next = update(current);
        saveCatalogState(next);
        queryClient.setQueryData(catalogQueryKey, next);
        return true;
      } catch {
        toast.error("Não foi possível salvar neste navegador.");
        return false;
      }
    },
    [data, queryClient],
  );

  useEffect(() => {
    const checkDay = () => {
      const current = queryClient.getQueryData<CatalogState>(catalogQueryKey) ?? data;
      if (current.separationDate !== getDateKey()) {
        const next = ensureCurrentDay(current);
        saveCatalogState(next);
        queryClient.setQueryData(catalogQueryKey, next);
      }
    };
    const interval = window.setInterval(checkDay, 60_000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkDay);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, [data, queryClient]);

  return {
    state: data,
    accessRequired: false,
    isSaving: false,
    addProduct: async () => false,
    updateProduct: async () => false,
    deleteProduct: async () => false,
    addToSeparation: async (product: Product, quantity: number) =>
      setState((state) => addToSeparation(state, product, quantity)),
    updateSeparationQuantity: async (id: string, quantity: number) =>
      setState((state) => updateSeparationQuantity(state, id, quantity)),
    removeSeparationItem: async (id: string) =>
      setState((state) => removeSeparationItem(state, id)),
    completeSeparationItem: async (id: string) =>
      setState((state) => completeSeparationItem(state, id)),
  };
}
