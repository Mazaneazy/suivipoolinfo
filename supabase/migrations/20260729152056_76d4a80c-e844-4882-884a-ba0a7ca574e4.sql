CREATE TABLE public.intervention_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  intervention_id uuid NOT NULL REFERENCES public.interventions(id) ON DELETE CASCADE,
  changed_by uuid,
  field text NOT NULL,
  old_value text,
  new_value text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.intervention_history TO authenticated;
GRANT ALL ON public.intervention_history TO service_role;

ALTER TABLE public.intervention_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Historique lisible" ON public.intervention_history
FOR SELECT TO authenticated USING (true);

CREATE INDEX idx_intervention_history_intervention ON public.intervention_history(intervention_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.log_intervention_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'creation', NULL, NEW.title);
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'status', OLD.status::text, NEW.status::text);
  END IF;
  IF NEW.priority IS DISTINCT FROM OLD.priority THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'priority', OLD.priority::text, NEW.priority::text);
  END IF;
  IF NEW.type IS DISTINCT FROM OLD.type THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'type', OLD.type::text, NEW.type::text);
  END IF;
  IF NEW.technicien_id IS DISTINCT FROM OLD.technicien_id THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'technicien', OLD.technicien_id::text, NEW.technicien_id::text);
  END IF;
  IF NEW.service_id IS DISTINCT FROM OLD.service_id THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'service', OLD.service_id::text, NEW.service_id::text);
  END IF;
  IF NEW.equipement_id IS DISTINCT FROM OLD.equipement_id THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'equipement', OLD.equipement_id::text, NEW.equipement_id::text);
  END IF;
  IF NEW.intervention_date IS DISTINCT FROM OLD.intervention_date THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'date', OLD.intervention_date::text, NEW.intervention_date::text);
  END IF;
  IF NEW.title IS DISTINCT FROM OLD.title THEN
    INSERT INTO public.intervention_history(intervention_id, changed_by, field, old_value, new_value)
    VALUES (NEW.id, actor, 'titre', OLD.title, NEW.title);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_log_intervention_change
AFTER INSERT OR UPDATE ON public.interventions
FOR EACH ROW EXECUTE FUNCTION public.log_intervention_change();