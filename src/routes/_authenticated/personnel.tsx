import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { displayName } from "@/lib/anor-labels";

export const Route = createFileRoute("/_authenticated/personnel")({
  head: () => ({
    meta: [
      { title: "Personnel — ANOR" },
      { name: "description", content: "Personnel du pool informatique ANOR — antenne du Littoral et interventions associées." },
    ],
  }),
  component: Personnel,
});

function Personnel() {
  const { data } = useQuery({
    queryKey: ["personnel"],
    queryFn: async () => {
      const [{ data: profiles }, { data: roles }, { data: itvs }] = await Promise.all([
        supabase.from("profiles").select("*").order("last_name"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("interventions").select("technicien_id, status"),
      ]);
      return { profiles: profiles ?? [], roles: roles ?? [], itvs: itvs ?? [] };
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Personnel</h1>
      <Card className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Nom</TableHead><TableHead>Matricule</TableHead><TableHead>Téléphone</TableHead><TableHead>Rôles</TableHead>
            <TableHead className="text-right">Interventions</TableHead>
            <TableHead className="text-right">En cours</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {data?.profiles.map((p) => {
              const rs = data.roles.filter((r) => r.user_id === p.id).map((r) => r.role);
              const own = data.itvs.filter((i) => i.technicien_id === p.id);
              return (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{displayName(p)}</TableCell>
                  <TableCell className="text-muted-foreground">{p.matricule ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{p.phone ?? "—"}</TableCell>
                  <TableCell className="space-x-1">
                    {rs.length === 0 ? <span className="text-muted-foreground text-sm">—</span> :
                      rs.map((r) => <Badge key={r} variant="secondary">{r}</Badge>)}
                  </TableCell>
                  <TableCell className="text-right">{own.length}</TableCell>
                  <TableCell className="text-right">{own.filter((i) => i.status === "en_cours").length}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}