import { createEmptyState, getDateKey, type CatalogState } from "./catalog-model";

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
    products: Array.isArray(candidate.products) ? candidate.products : [],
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
  if (typeof window === "undefined") return createEmptyState(now);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw), now) : createEmptyState(now);
  } catch {
    return createEmptyState(now);
  }
}

export function saveCatalogState(state: CatalogState): void {
  if (typeof window === "undefined") return;
  const products = state.products.map((product) => {
    const { photoUrl: _photoUrl, ...storedProduct } = product;
    return storedProduct;
  });
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, products }));
}

export { STORAGE_KEY };
