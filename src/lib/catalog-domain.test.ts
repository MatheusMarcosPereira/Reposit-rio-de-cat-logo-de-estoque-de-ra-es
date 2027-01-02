import { describe, expect, it } from "vitest";

import {
  addProduct,
  addToSeparation,
  completeSeparationItem,
  filterHistory,
  filterProducts,
  updateSeparationQuantity,
} from "./catalog-domain";
import { createEmptyState, type ProductDraft } from "./catalog-model";

const draft: ProductDraft = {
  name: "Ração Premium",
  brand: "Marca Pet",
  weightKg: 15,
  phase: "adulto",
  category: "outra",
  flavor: "Frango",
  size: "Médio",
  notes: "",
  description: "",
  active: true,
  photoUrl: "",
};

describe("catalog domain", () => {
  it("creates products with normalized text and timestamps", () => {
    const state = addProduct(
      createEmptyState(new Date("2026-12-29T10:00:00.000Z")),
      {
        ...draft,
        name: "  Ração Premium  ",
      },
      new Date("2026-12-29T10:00:00.000Z"),
    );

    expect(state.products).toHaveLength(1);
    expect(state.products[0]!.name).toBe("Ração Premium");
    expect(state.products[0]!.createdAt).toBe("2026-12-29T10:00:00.000Z");
  });

  it("rejects zero, negative, and fractional separation quantities", () => {
    const product = addProduct(createEmptyState(), draft).products[0]!;
    const initial = createEmptyState();
    expect(addToSeparation(initial, product, 0)).toBe(initial);
    expect(addToSeparation(initial, product, -1)).toBe(initial);
    expect(addToSeparation(initial, product, 1.5)).toBe(initial);
  });

  it("completes an item once and creates a dated history entry", () => {
    const product = addProduct(createEmptyState(), draft).products[0]!;
    const queued = addToSeparation(createEmptyState(), product, 3);
    const itemId = queued.separationItems[0]!.id;
    const completed = completeSeparationItem(queued, itemId, new Date("2026-12-29T15:30:00.000Z"));

    expect(completed.separationItems[0]!.status).toBe("completed");
    expect(completed.separationItems[0]!.completedAt).toBe("2026-12-29T15:30:00.000Z");
    expect(completed.history).toHaveLength(1);
    expect(completed.history[0]!.quantity).toBe(3);
    expect(completed.history[0]!.dateKey).toBe("2026-12-29");
    expect(completeSeparationItem(completed, itemId).history).toHaveLength(1);
  });

  it("filters products and history by text and date", () => {
    const state = addProduct(createEmptyState(), draft);
    const product = state.products[0]!;
    const queued = addToSeparation(state, product, 2);
    const completed = completeSeparationItem(
      queued,
      queued.separationItems[0]!.id,
      new Date("2026-12-29T15:30:00.000Z"),
    );

    expect(
      filterProducts(completed.products, { query: "premium", brand: "Marca Pet" }),
    ).toHaveLength(1);
    expect(filterProducts(completed.products, { status: "inactive" })).toHaveLength(0);
    expect(filterHistory(completed.history, { from: "2026-12-30" })).toHaveLength(0);
    expect(filterHistory(completed.history, { query: "marca", to: "2026-12-29" })).toHaveLength(1);
  });

  it("does not allow changing a completed item's quantity", () => {
    const product = addProduct(createEmptyState(), draft).products[0]!;
    const queued = addToSeparation(createEmptyState(), product, 2);
    const completed = completeSeparationItem(queued, queued.separationItems[0]!.id);
    expect(updateSeparationQuantity(completed, queued.separationItems[0]!.id, 5)).toEqual(
      completed,
    );
  });
});
