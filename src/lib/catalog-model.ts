export const PHASES = ["filhote", "adulto", "senior"] as const;
export type Phase = (typeof PHASES)[number];

export const CATEGORIES = [
  "light",
  "castrado",
  "indoor",
  "sensitive",
  "raca-especifica",
  "outra",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const phaseLabels: Record<Phase, string> = {
  filhote: "Filhote",
  adulto: "Adulto",
  senior: "Sênior",
};

export const categoryLabels: Record<Category, string> = {
  light: "Light",
  castrado: "Castrado",
  indoor: "Indoor",
  sensitive: "Sensitive",
  "raca-especifica": "Raça específica",
  outra: "Outra",
};

export interface Product {
  id: string;
  name: string;
  brand: string;
  weightKg: number | null;
  phase: Phase | null;
  category: Category;
  flavor: string;
  size: string;
  notes: string;
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  photoUrl?: string;
  photoPath?: string;
  ownerId?: string;
}

export interface ProductDraft {
  name: string;
  brand: string;
  weightKg: number | null;
  phase: Phase;
  category: Category;
  flavor: string;
  size: string;
  notes: string;
  description: string;
  active: boolean;
  photoUrl: string;
  photoFile?: File;
}

export type SeparationStatus = "pending" | "completed";

export interface SeparationItem {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  weightKg: number | null;
  quantity: number;
  status: SeparationStatus;
  addedAt: string;
  completedAt: string | null;
}

export interface HistoryEntry {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  weightKg: number | null;
  quantity: number;
  completedAt: string;
  dateKey: string;
}

export interface CatalogState {
  products: Product[];
  separationItems: SeparationItem[];
  history: HistoryEntry[];
  separationDate: string;
}

export function getDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createEmptyState(now = new Date()): CatalogState {
  return {
    products: [],
    separationItems: [],
    history: [],
    separationDate: getDateKey(now),
  };
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function isPositiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0 && value <= 2_147_483_647;
}

export function formatWeight(weightKg: number | null): string {
  if (weightKg === null) return "Peso não informado";
  if (weightKg > 0 && weightKg < 1) return `${Math.round(weightKg * 1000)} g`;
  return `${weightKg.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`;
}

export function formatDateKey(dateKey: string, options?: Intl.DateTimeFormatOptions): string {
  const date = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat(
    "pt-BR",
    options ?? {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(date);
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Horário indisponível";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
