import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS, TYPES, TYPE_LABELS, displayName } from "@/lib/anor-labels";
import { toast } from "sonner";

export type InterventionFormValue = {
  title: string;
  description: string;
  type: string;
  status: string;
  priority: string;
  service_id: string | null;
  equipement_id: string | null;
  technicien_id: string | null;
  intervention_date: string;
  duration_minutes: number | null;
  resolution: string;
};

export function InterventionForm({
  initial,
  onSubmit,
  submitting,
  submitLabel = "Enregistrer",
}: {
  initial?: Partial<InterventionFormValue>;
  onSubmit: (v: InterventionFormValue) => Promise<void> | void;
  submitting?: boolean;
  submitLabel?: string;
}) {
  const [v, setV] = useState<InterventionFormValue>({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    type: initial?.type ?? "maintenance",
    status: initial?.status ?? "en_attente",
    priority: initial?.priority ?? "moyenne",
    service_id: initial?.service_id ?? null,
    equipement_id: initial?.equipement_id ?? null,
    technicien_id: initial?.technicien_id ?? null,
    intervention_date: initial?.intervention_date ?? new Date().toISOString().slice(0, 10),
    duration_minutes: initial?.duration_minutes ?? null,
    resolution: initial?.resolution ?? "",
  });

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: async () => (await supabase.from("services").select("id,name").order("name")).data ?? [],
  });
  const { data: equipements } = useQuery({
    queryKey: ["equipements"],
    queryFn: async () => (await supabase.from("equipements").select("id,name").order("name")).data ?? [],
  });
  const { data: techs } = useQuery({
    queryKey: ["techs"],
    queryFn: async () => (await supabase.from("profiles").select("id,first_name,last_name").order("last_name")).data ?? [],
  });

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (v.title.trim().length < 3) {
          toast.error("Titre trop court");
          return;
        }
        await onSubmit(v);
      }}
      className="space-y-4"
    >
      <div>
        <Label>Titre *</Label>
        <Input value={v.title} maxLength={200} onChange={(e) => setV({ ...v, title: e.target.value })} required />
      </div>
      <div className="grid md:grid-cols-3 gap-3">
        <div>
          <Label>Type</Label>
          <Select value={v.type} onValueChange={(x) => setV({ ...v, type: x })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABELS[t]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Statut</Label>
          <Select value={v.status} onValueChange={(x) => setV({ ...v, status: x })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priorité</Label>
          <Select value={v.priority} onValueChange={(x) => setV({ ...v, priority: x })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        <div>
          <Label>Service</Label>
          <Select value={v.service_id ?? "_none"} onValueChange={(x) => setV({ ...v, service_id: x === "_none" ? null : x })}>
            <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">Aucun</SelectItem>
              {services?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Équipement</Label>
          <Select value={v.equipement_id ?? "_none"} onValueChange={(x) => setV({ ...v, equipement_id: x === "_none" ? null : x })}>
            <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">Aucun</SelectItem>
              {equipements?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Technicien assigné</Label>
          <Select value={v.technicien_id ?? "_none"} onValueChange={(x) => setV({ ...v, technicien_id: x === "_none" ? null : x })}>
            <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">Non attribué</SelectItem>
              {techs?.map((t) => <SelectItem key={t.id} value={t.id}>{displayName(t)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <Label>Date</Label>
          <Input type="date" value={v.intervention_date} onChange={(e) => setV({ ...v, intervention_date: e.target.value })} required />
        </div>
        <div>
          <Label>Durée (minutes)</Label>
          <Input type="number" min={0} max={100000} value={v.duration_minutes ?? ""} onChange={(e) => setV({ ...v, duration_minutes: e.target.value ? Number(e.target.value) : null })} />
        </div>
      </div>

      <div>
        <Label>Description</Label>
        <Textarea value={v.description} maxLength={2000} rows={3} onChange={(e) => setV({ ...v, description: e.target.value })} />
      </div>
      <div>
        <Label>Résolution / commentaire</Label>
        <Textarea value={v.resolution} maxLength={2000} rows={3} onChange={(e) => setV({ ...v, resolution: e.target.value })} />
      </div>

      <Button type="submit" disabled={submitting}>{submitLabel}</Button>
    </form>
  );
}

export function useCreateIntervention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: InterventionFormValue) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");
      const { data, error } = await supabase
        .from("interventions")
        .insert({
          title: v.title,
          description: v.description || null,
          type: v.type as any,
          status: v.status as any,
          priority: v.priority as any,
          service_id: v.service_id,
          equipement_id: v.equipement_id,
          technicien_id: v.technicien_id,
          intervention_date: v.intervention_date,
          duration_minutes: v.duration_minutes,
          resolution: v.resolution || null,
          created_by: u.user.id,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interventions"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Intervention créée");
    },
    onError: (e: any) => toast.error(e.message ?? "Erreur"),
  });
}

export function useUpdateIntervention(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: InterventionFormValue) => {
      const { error } = await supabase
        .from("interventions")
        .update({
          title: v.title,
          description: v.description || null,
          type: v.type as any,
          status: v.status as any,
          priority: v.priority as any,
          service_id: v.service_id,
          equipement_id: v.equipement_id,
          technicien_id: v.technicien_id,
          intervention_date: v.intervention_date,
          duration_minutes: v.duration_minutes,
          resolution: v.resolution || null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interventions"] });
      qc.invalidateQueries({ queryKey: ["intervention", id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Intervention mise à jour");
    },
    onError: (e: any) => toast.error(e.message ?? "Erreur"),
  });
}