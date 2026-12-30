CREATE TABLE public.products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL DEFAULT auth.uid(),
 name text NOT NULL CHECK (length(trim(name)) > 0), brand text NOT NULL CHECK (length(trim(brand)) > 0),
 weight_kg numeric NOT NULL CHECK (weight_kg > 0), phase text NOT NULL CHECK (phase IN ('filhote','adulto','senior')),
 category text NOT NULL CHECK (category IN ('light','castrado','indoor','sensitive','raca-especifica','outra')),
 flavor text NOT NULL DEFAULT '', size text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '',
 active boolean NOT NULL DEFAULT true, photo_path text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY products_select ON public.products FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY products_insert ON public.products FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY products_update ON public.products FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY products_delete ON public.products FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));
CREATE INDEX products_owner_created_idx ON public.products (owner_id, created_at DESC, id);

CREATE TABLE public.separation_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL DEFAULT auth.uid(), product_id uuid NOT NULL,
 product_name text NOT NULL DEFAULT '', brand text NOT NULL DEFAULT '', weight_kg numeric NOT NULL DEFAULT 1,
 quantity integer NOT NULL CHECK (quantity > 0), status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed')),
 time_zone text NOT NULL DEFAULT 'America/Sao_Paulo', date_key date NOT NULL DEFAULT CURRENT_DATE,
 added_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz
);
COMMENT ON COLUMN public.separation_items.product_id IS 'Snapshot reference, deliberately no FK: product deletion must preserve separation and history.';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.separation_items TO authenticated;
GRANT ALL ON public.separation_items TO service_role;
ALTER TABLE public.separation_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY separation_select ON public.separation_items FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY separation_insert ON public.separation_items FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()) AND status = 'pending');
CREATE POLICY separation_update ON public.separation_items FOR UPDATE TO authenticated USING (owner_id = (select auth.uid()) AND status = 'pending') WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY separation_delete ON public.separation_items FOR DELETE TO authenticated USING (owner_id = (select auth.uid()) AND status = 'pending' AND date_key = (now() AT TIME ZONE time_zone)::date);
CREATE INDEX separation_owner_day_idx ON public.separation_items (owner_id, date_key DESC, id);
CREATE INDEX separation_owner_completed_idx ON public.separation_items (owner_id, completed_at DESC, id) WHERE status = 'completed';

CREATE FUNCTION public.validate_pet_separation() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.products;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.time_zone) THEN RAISE EXCEPTION 'Invalid time zone'; END IF;
 IF TG_OP = 'INSERT' THEN
  SELECT * INTO p FROM public.products WHERE id = NEW.product_id AND owner_id = NEW.owner_id AND active = true FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active owned product required'; END IF;
  NEW.product_name := p.name; NEW.brand := p.brand; NEW.weight_kg := p.weight_kg;
  NEW.status := 'pending'; NEW.completed_at := NULL; NEW.added_at := clock_timestamp();
  NEW.date_key := (NEW.added_at AT TIME ZONE NEW.time_zone)::date;
 ELSE
  IF OLD.status <> 'pending' OR OLD.date_key <> (now() AT TIME ZONE OLD.time_zone)::date THEN RAISE EXCEPTION 'Only current pending items can be changed'; END IF;
  NEW.id := OLD.id; NEW.owner_id := OLD.owner_id; NEW.product_id := OLD.product_id;
  NEW.product_name := OLD.product_name; NEW.brand := OLD.brand; NEW.weight_kg := OLD.weight_kg;
  NEW.time_zone := OLD.time_zone; NEW.date_key := OLD.date_key; NEW.added_at := OLD.added_at;
  IF NEW.status = 'completed' THEN
   NEW.quantity := OLD.quantity; NEW.completed_at := clock_timestamp();
  ELSE NEW.completed_at := NULL;
  END IF;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.validate_pet_separation() FROM PUBLIC, anon;
CREATE TRIGGER validate_pet_separation BEFORE INSERT OR UPDATE ON public.separation_items FOR EACH ROW EXECUTE FUNCTION public.validate_pet_separation();
CREATE FUNCTION public.stamp_pet_product() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 NEW.id := OLD.id; NEW.owner_id := OLD.owner_id; NEW.created_at := OLD.created_at; NEW.updated_at := clock_timestamp();
 IF NEW.photo_path IS NOT NULL AND NEW.photo_path NOT LIKE NEW.owner_id::text || '/%' THEN RAISE EXCEPTION 'Photo must belong to owner'; END IF;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.stamp_pet_product() FROM PUBLIC, anon;
CREATE TRIGGER stamp_pet_product BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.stamp_pet_product();

CREATE POLICY pet_photos_select ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'pet-product-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY pet_photos_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'pet-product-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY pet_photos_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'pet-product-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);