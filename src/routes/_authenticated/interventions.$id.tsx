import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { InterventionForm, useUpdateIntervention } from "@/components/intervention-form";
import { InterventionAttachments } from "@/components/intervention-attachments";
import { InterventionHistory } from "@/components/intervention-history";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/interventions/$id")({
  head: () => ({
    meta: [
      { title: "Détail intervention — ANOR" },
      { name: "description", content: "Détail et édition d'une intervention informatique ANOR." },
    ],
  }),
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const update = useUpdateIntervention(id);

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return false;
      const { data: roles } = await supabase
        .from("user_roles").select("role").eq("user_id", u.user.id);
      return (roles ?? []).some((r) => r.role === "admin");
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["intervention", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("interventions").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <div className="text-muted-foreground">Chargement…</div>;
  if (!data) return <div>Introuvable</div>;

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Intervention</h1>
        {isAdmin && <Button
          variant="destructive"
          onClick={async () => {
            if (!confirm("Supprimer cette intervention ?")) return;
            const { error } = await supabase.from("interventions").delete().eq("id", id);
            if (error) toast.error(error.message);
            else { toast.success("Supprimée"); nav({ to: "/interventions" }); }
          }}
        >Supprimer</Button>}
      </div>
      <Card className="p-6">
        <InterventionForm
          initial={{
            title: data.title,
            description: data.description ?? "",
            type: data.type,
            status: data.status,
            priority: data.priority,
            service_id: data.service_id,
            equipement_id: data.equipement_id,
            technicien_id: data.technicien_id,
            intervention_date: (data.intervention_date as string).slice(0, 10),
            duration_minutes: data.duration_minutes,
            resolution: data.resolution ?? "",
          }}
          submitting={update.isPending}
          submitLabel="Mettre à jour"
          onSubmit={(v) => update.mutateAsync(v)}
        />
      </Card>
      <InterventionAttachments interventionId={id} />
      <InterventionHistory interventionId={id} />
    </div>
  );
}