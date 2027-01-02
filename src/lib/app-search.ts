export type AppTab = "separacao" | "catalogo" | "historico";

export interface AppSearch {
  tab?: AppTab;
  q?: string;
  brand?: string;
  phase?: string;
  weight?: string;
  category?: string;
  status?: string;
  hq?: string;
  from?: string;
  to?: string;
}

export type SearchPatch = {
  [K in keyof AppSearch]?: AppSearch[K] | undefined;
};
