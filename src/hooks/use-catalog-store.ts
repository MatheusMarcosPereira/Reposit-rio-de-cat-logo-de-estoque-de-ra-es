import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  addProduct as addProductToState,
  addToSeparation as addItemToState,
  completeSeparationItem as completeItemInState,
  deleteProduct as deleteProductFromState,
  removeSeparationItem as removeItemFromState,
  updateProduct as updateProductInState,
  updateSeparationQuantity as updateItemQuantityInState,
} from "@/lib/catalog-domain";
import type { CatalogState, Product, ProductDraft } from "@/lib/catalog-model";
import { ensureCurrentDay, loadCatalogState, saveCatalogState } from "@/lib/catalog-storage";

export function useCatalogStore() {
  const [state, setState] = useState<CatalogState | null>(null);

  useEffect(() => {
    setState(loadCatalogState());
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      saveCatalogState(state);
    } catch {
      toast.error("Não foi possível salvar os dados neste navegador.");
    }
  }, [state]);

  useEffect(() => {
    const checkDay = () => {
      setState((current) => (current ? ensureCurrentDay(current) : current));
    };
    const interval = window.setInterval(checkDay, 60_000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkDay);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, []);

  const update = (updater: (current: CatalogState) => CatalogState) => {
    setState((current) => (current ? updater(current) : current));
  };

  return {
    state,
    isLoading: state === null,
    addProduct: (draft: ProductDraft) => update((current) => addProductToState(current, draft)),
    updateProduct: (productId: string, draft: ProductDraft) =>
      update((current) => updateProductInState(current, productId, draft)),
    deleteProduct: (productId: string) =>
      update((current) => deleteProductFromState(current, productId)),
    addToSeparation: (product: Product, quantity: number) =>
      update((current) => addItemToState(current, product, quantity)),
    updateSeparationQuantity: (itemId: string, quantity: number) =>
      update((current) => updateItemQuantityInState(current, itemId, quantity)),
    removeSeparationItem: (itemId: string) =>
      update((current) => removeItemFromState(current, itemId)),
    completeSeparationItem: (itemId: string) =>
      update((current) => completeItemInState(current, itemId)),
  };
}