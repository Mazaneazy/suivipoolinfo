import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/services")({
  head: () => ({
    meta: [
      { title: "Services — ANOR" },
      { name: "description", content: "Gestion des services de l'ANOR — antenne du Littoral." },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  const { data } = useQuery({
    queryKey: ["services-list"],
    queryFn: async () => (await supabase.from("services").select("*").order("name")).data ?? [],
  });

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("services").insert({ name, description: desc || null });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Service ajouté");
      setName(""); setDesc("");
      qc.invalidateQueries({ queryKey: ["services-list"] });
      qc.invalidateQueries({ queryKey: ["services"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Supprimé"); qc.invalidateQueries({ queryKey: ["services-list"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4 max-w-4xl">
      <h1 className="text-2xl font-semibold">Services</h1>

      <Card className="p-4">
        <form
          onSubmit={(e) => { e.preventDefault(); if (name.trim()) add.mutate(); }}
          className="grid md:grid-cols-[1fr_2fr_auto] gap-3 items-end"
        >
          <div>
            <label className="text-sm">Nom *</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
          </div>
          <div>
            <label className="text-sm">Description</label>
            <Textarea rows={1} value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} />
          </div>
          <Button type="submit" disabled={add.isPending}>Ajouter</Button>
        </form>
      </Card>

      <Card className="p-0">
        <Table>
          <TableHeader><TableRow><TableHead>Nom</TableHead><TableHead>Description</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {data?.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="text-muted-foreground">{s.description ?? "—"}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => { if (confirm("Supprimer ?")) del.mutate(s.id); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}