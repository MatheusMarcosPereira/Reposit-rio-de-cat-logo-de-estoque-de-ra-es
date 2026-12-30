export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type ProductRow = { id:string; owner_id:string; name:string; brand:string; weight_kg:number; phase:string; category:string; flavor:string; size:string; notes:string; description:string; active:boolean; photo_path:string|null; created_at:string; updated_at:string };
type SeparationRow = { id:string; owner_id:string; product_id:string; product_name:string; brand:string; weight_kg:number; quantity:number; status:string; time_zone:string; date_key:string; added_at:string; completed_at:string|null };
export type Database = { public: { Tables: {
  products: { Row:ProductRow; Insert:Partial<ProductRow> & Pick<ProductRow,"name"|"brand"|"weight_kg"|"phase"|"category">; Update:Partial<ProductRow>; Relationships:[] };
  separation_items: { Row:SeparationRow; Insert:Partial<SeparationRow> & Pick<SeparationRow,"product_id"|"quantity">; Update:Partial<SeparationRow>; Relationships:[] };
}; Views:Record<string,never>; Functions:Record<string,never>; Enums:Record<string,never>; CompositeTypes:Record<string,never> } };
export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
