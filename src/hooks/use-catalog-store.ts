import { useEffect } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addCloudSeparation,
  catalogQueryKey,
  changeCloudSeparation,
  deleteCloudProduct,
  loadCloudCatalog,
  saveCloudProduct,
} from "@/lib/catalog-cloud";
import { getDateKey, type Product, type ProductDraft } from "@/lib/catalog-model";

export function useCatalogStore() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: catalogQueryKey,
    queryFn: loadCloudCatalog,
    staleTime: 30_000,
    refetchInterval: 30 * 60_000,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: async (operation: () => Promise<void>) => operation(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogQueryKey });
    },
  });
  useEffect(() => {
    const checkDay = () => {
      if (data.state.separationDate !== getDateKey())
        void queryClient.invalidateQueries({ queryKey: catalogQueryKey });
    };
    const interval = window.setInterval(checkDay, 1000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkDay);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, [data.state.separationDate, queryClient]);
  const run = async (operation: () => Promise<void>): Promise<boolean> => {
    if (data.accessRequired) {
      toast.error(
        "O acesso privado aguarda a configuração de entrada por conta. Nenhum dado foi salvo.",
      );
      return false;
    }
    try {
      await mutation.mutateAsync(operation);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente.",
      );
      return false;
    }
  };
  return {
    state: data.state,
    accessRequired: data.accessRequired,
    isSaving: mutation.isPending,
    addProduct: (draft: ProductDraft) => run(() => saveCloudProduct(draft)),
    updateProduct: (id: string, draft: ProductDraft) =>
      run(() =>
        saveCloudProduct(
          draft,
          data.state.products.find((p) => p.id === id),
        ),
      ),
    deleteProduct: (id: string) =>
      run(async () => {
        const product = data.state.products.find((p) => p.id === id);
        if (product) await deleteCloudProduct(product);
      }),
    addToSeparation: (product: Product, quantity: number) =>
      run(() => addCloudSeparation(product.id, quantity)),
    updateSeparationQuantity: (id: string, quantity: number) =>
      run(() => changeCloudSeparation(id, "quantity", quantity)),
    removeSeparationItem: (id: string) => run(() => changeCloudSeparation(id, "remove")),
    completeSeparationItem: (id: string) => run(() => changeCloudSeparation(id, "complete")),
  };
}
