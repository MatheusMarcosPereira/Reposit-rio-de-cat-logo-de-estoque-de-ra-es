import { beforeEach, describe, expect, it } from "vitest";

import { addProduct, addToSeparation, completeSeparationItem } from "./catalog-domain";
import { createEmptyState } from "./catalog-model";
import {
  ensureCurrentDay,
  loadCatalogState,
  saveCatalogState,
  STORAGE_KEY,
} from "./catalog-storage";
import { productCatalog } from "./product-catalog";

describe("catalog storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("persists and restores the code-managed catalog, active separation, and history", () => {
    const withProduct = { ...createEmptyState(), products: productCatalog };
    const product = productCatalog[0]!;
    const queued = addToSeparation(withProduct, product, 2);
    const completed = completeSeparationItem(queued, queued.separationItems[0]!.id);

    saveCatalogState(completed);
    const restored = loadCatalogState();

    expect(restored.products).toHaveLength(productCatalog.length);
    expect(restored.separationItems[0]!.status).toBe("completed");
    expect(restored.history).toHaveLength(1);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}").products).toBeUndefined();
  });

  it("clears only the daily separation when the local date changes", () => {
    const oldDate = new Date(2026, 11, 28, 12, 0, 0);
    const newDate = new Date(2026, 11, 29, 0, 1, 0);
    const draft = {
      name: "Ração Adultos",
      brand: "Marca Pet",
      weightKg: 10,
      phase: "adulto" as const,
      category: "outra" as const,
      flavor: "",
      size: "",
      notes: "",
      description: "",
      active: true,
      photoUrl: "",
    };
    const withProduct = addProduct(createEmptyState(oldDate), draft, oldDate);
    const product = withProduct.products[0]!;
    const queued = addToSeparation(withProduct, product, 2, oldDate);
    const completed = completeSeparationItem(queued, queued.separationItems[0]!.id, oldDate);

    const nextDay = ensureCurrentDay(completed, newDate);

    expect(nextDay.separationItems).toHaveLength(0);
    expect(nextDay.products).toHaveLength(1);
    expect(nextDay.history).toHaveLength(1);
    expect(nextDay.separationDate).toBe("2026-12-29");
  });

  it("recovers safely from malformed local storage", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not-json");
    expect(loadCatalogState().products).toHaveLength(productCatalog.length);
  });

  it("does not duplicate product variants in the code-managed catalog", () => {
    expect(new Set(productCatalog.map((product) => product.id)).size).toBe(productCatalog.length);
    expect(
      productCatalog.filter(
        (product) => product.name.includes("Select Cães") && product.weightKg === 1,
      ),
    ).toHaveLength(2);
  });
});
