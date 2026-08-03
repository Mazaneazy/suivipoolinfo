import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { History } from "lucide-react";
import {
  STATUS_LABELS,
  PRIORITY_LABELS,
  TYPE_LABELS,
  displayName,
  type Status,
  type Priority,
  type InterventionType,
} from "@/lib/anor-labels";

const FIELD_LABELS: Record<string, string> = {
  creation: "Création",
  status: "Statut",
  priority: "Priorité",
  type: "Type",
  technicien: "Technicien",
  service: "Service",
  equipement: "Équipement",
  date: "Date",
  titre: "Titre",
};

export function InterventionHistory({ interventionId }: { interventionId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["intervention-history", interventionId],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("intervention_history")
        .select("*")
        .eq("intervention_id", interventionId)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const ids = new Set<string>();
      for (const r of rows ?? []) {
        if (r.changed_by) ids.add(r.changed_by);
        if (r.field === "technicien") {
          if (r.old_value) ids.add(r.old_value);
          if (r.new_value) ids.add(r.new_value);
        }
      }
      const [profiles, services, equipements] = await Promise.all([
        ids.size
          ? supabase.from("profiles").select("id, first_name, last_name").in("id", [...ids])
          : Promise.resolve({ data: [] as any[] }),
        supabase.from("services").select("id, name"),
        supabase.from("equipements").select("id, name"),
      ]);

      const names = new Map<string, string>();
      for (const p of profiles.data ?? []) names.set(p.id, displayName(p, "Utilisateur"));
      for (const s of services.data ?? []) names.set(s.id, s.name);
      for (const e of equipements.data ?? []) names.set(e.id, e.name);
      return { rows: rows ?? [], names };
    },
  });

  function label(field: string, value: string | null) {
    if (!value) return "—";
    if (field === "status") return STATUS_LABELS[value as Status] ?? value;
    if (field === "priority") return PRIORITY_LABELS[value as Priority] ?? value;
    if (field === "type") return TYPE_LABELS[value as InterventionType] ?? value;
    return data?.names.get(value) ?? value;
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-4 h-4 text-muted-foreground" />
        <h2 className="font-semibold">Historique</h2>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : !data?.rows.length ? (
        <p className="text-sm text-muted-foreground">Aucune modification enregistrée.</p>
      ) : (
        <ol className="relative border-l pl-5 space-y-4">
          {data.rows.map((r) => (
            <li key={r.id} className="text-sm">
              <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-primary" />
              <div className="font-medium">
                {FIELD_LABELS[r.field] ?? r.field}
                {r.field !== "creation" && (
                  <span className="font-normal text-muted-foreground">
                    {" : "}
                    {label(r.field, r.old_value)} → {label(r.field, r.new_value)}
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {new Date(r.created_at).toLocaleString("fr-FR")}
                {r.changed_by ? ` · ${data.names.get(r.changed_by) ?? "Utilisateur"}` : ""}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}