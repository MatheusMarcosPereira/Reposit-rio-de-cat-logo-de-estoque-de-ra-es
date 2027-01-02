import { createEmptyState, getDateKey, type CatalogState } from "./catalog-model";
import { productCatalog } from "./product-catalog";

const STORAGE_KEY = "catalogo-pet:state:v1";

export function ensureCurrentDay(state: CatalogState, now = new Date()): CatalogState {
  const today = getDateKey(now);
  if (state.separationDate === today) return state;
  return { ...state, separationDate: today, separationItems: [] };
}

function normalizeState(value: unknown, now = new Date()): CatalogState {
  if (!value || typeof value !== "object") return createEmptyState(now);
  const candidate = value as Partial<CatalogState>;
  const fallback = createEmptyState(now);
  const state: CatalogState = {
    products: productCatalog,
    separationItems: Array.isArray(candidate.separationItems) ? candidate.separationItems : [],
    history: Array.isArray(candidate.history) ? candidate.history : [],
    separationDate:
      typeof candidate.separationDate === "string" && candidate.separationDate
        ? candidate.separationDate
        : fallback.separationDate,
  };
  return ensureCurrentDay(state, now);
}

export function loadCatalogState(now = new Date()): CatalogState {
  const withProducts = (state: CatalogState): CatalogState => ({
    ...state,
    products: productCatalog,
  });
  if (typeof window === "undefined") return withProducts(createEmptyState(now));
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return withProducts(raw ? normalizeState(JSON.parse(raw), now) : createEmptyState(now));
  } catch {
    return withProducts(createEmptyState(now));
  }
}

export function saveCatalogState(state: CatalogState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      separationItems: state.separationItems,
      history: state.history,
      separationDate: state.separationDate,
    }),
  );
}

export { STORAGE_KEY };
