import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { InterventionForm, useCreateIntervention } from "@/components/intervention-form";

export const Route = createFileRoute("/_authenticated/interventions/new")({
  head: () => ({
    meta: [
      { title: "Nouvelle intervention — ANOR" },
      { name: "description", content: "Créer une nouvelle intervention informatique dans la plateforme ANOR." },
    ],
  }),
  component: NewItv,
});

function NewItv() {
  const nav = useNavigate();
  const create = useCreateIntervention();
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Nouvelle intervention</h1>
      <Card className="p-6">
        <InterventionForm
          submitting={create.isPending}
          submitLabel="Créer"
          onSubmit={async (v) => {
            const r = await create.mutateAsync(v);
            if (r?.id) nav({ to: "/interventions/$id", params: { id: r.id } });
            else nav({ to: "/interventions" });
          }}
        />
      </Card>
    </div>
  );
}