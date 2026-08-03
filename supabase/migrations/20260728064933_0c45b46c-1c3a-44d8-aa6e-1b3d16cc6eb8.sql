
-- Enums
CREATE TYPE public.app_role AS ENUM ('admin', 'technicien', 'agent');
CREATE TYPE public.intervention_status AS ENUM ('en_attente', 'en_cours', 'terminee', 'annulee');
CREATE TYPE public.intervention_priority AS ENUM ('basse', 'moyenne', 'haute', 'urgente');
CREATE TYPE public.intervention_type AS ENUM ('maintenance', 'panne', 'installation', 'configuration', 'formation', 'autre');

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  matricule TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profils lisibles par utilisateurs connectés" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Utilisateur met à jour son profil" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Utilisateur crée son profil" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- User roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Utilisateurs voient leurs rôles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin gère les rôles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Services
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Services lisibles" ON public.services FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin gère les services" ON public.services FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Equipements
CREATE TABLE public.equipements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  category TEXT,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.equipements TO authenticated;
GRANT ALL ON public.equipements TO service_role;
ALTER TABLE public.equipements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipements lisibles" ON public.equipements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin gère les equipements" ON public.equipements FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Interventions
CREATE TABLE public.interventions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  type intervention_type NOT NULL DEFAULT 'maintenance',
  status intervention_status NOT NULL DEFAULT 'en_attente',
  priority intervention_priority NOT NULL DEFAULT 'moyenne',
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  equipement_id UUID REFERENCES public.equipements(id) ON DELETE SET NULL,
  technicien_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  intervention_date DATE NOT NULL DEFAULT CURRENT_DATE,
  duration_minutes INTEGER,
  resolution TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interventions TO authenticated;
GRANT ALL ON public.interventions TO service_role;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Interventions lisibles" ON public.interventions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Créer une intervention" ON public.interventions FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Modifier ses interventions ou admin" ON public.interventions FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR technicien_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (created_by = auth.uid() OR technicien_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin supprime interventions" ON public.interventions FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Attachments
CREATE TABLE public.intervention_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intervention_id UUID NOT NULL REFERENCES public.interventions(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.intervention_attachments TO authenticated;
GRANT ALL ON public.intervention_attachments TO service_role;
ALTER TABLE public.intervention_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Pièces jointes lisibles" ON public.intervention_attachments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Uploader ses pièces" ON public.intervention_attachments FOR INSERT TO authenticated WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY "Supprimer ses pièces ou admin" ON public.intervention_attachments FOR DELETE TO authenticated USING (uploaded_by = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Triggers updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_interventions_updated BEFORE UPDATE ON public.interventions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile + default role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id, first_name, last_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'first_name', NEW.raw_user_meta_data->>'last_name')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'agent') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Seed services
INSERT INTO public.services (name, description) VALUES
  ('Direction', 'Direction de l''antenne'),
  ('Certification', 'Service certification'),
  ('Métrologie', 'Service métrologie'),
  ('Normalisation', 'Service normalisation'),
  ('Administration', 'Service administratif et financier'),
  ('Informatique', 'Pool informatique');

INSERT INTO public.equipements (name, code, category, location) VALUES
  ('PC Bureau Dell OptiPlex', 'PC-001', 'Ordinateur', 'Bureau Direction'),
  ('Imprimante HP LaserJet', 'IMP-001', 'Imprimante', 'Secrétariat'),
  ('Serveur ANOR-SRV01', 'SRV-001', 'Serveur', 'Salle serveur'),
  ('Switch Cisco 24 ports', 'NET-001', 'Réseau', 'Salle serveur'),
  ('Onduleur APC 3kVA', 'OND-001', 'Onduleur', 'Salle serveur');
