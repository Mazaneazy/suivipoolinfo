import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/equipements")({
  head: () => ({
    meta: [
      { title: "Équipements — ANOR" },
      { name: "description", content: "Parc informatique de l'ANOR — antenne du Littoral." },
    ],
  }),
  component: EqPage,
});

function EqPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Ordinateur");
  const [code, setCode] = useState("");
  const [serviceId, setServiceId] = useState<string>("_none");

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: async () => (await supabase.from("services").select("id,name").order("name")).data ?? [],
  });

  const { data } = useQuery({
    queryKey: ["equipements-list"],
    queryFn: async () => (await supabase.from("equipements").select("*, service:services(name)").order("name")).data ?? [],
  });

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("equipements").insert({
        name, category, code: code || null,
        service_id: serviceId === "_none" ? null : serviceId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Équipement ajouté");
      setName(""); setCode("");
      qc.invalidateQueries({ queryKey: ["equipements-list"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("equipements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Supprimé"); qc.invalidateQueries({ queryKey: ["equipements-list"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Équipements</h1>

      <Card className="p-4">
        <form
          onSubmit={(e) => { e.preventDefault(); if (name.trim()) add.mutate(); }}
          className="grid md:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="text-sm">Nom *</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
          </div>
          <div>
            <label className="text-sm">Catégorie</label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} maxLength={80} />
          </div>
          <div>
            <label className="text-sm">Code / n° série</label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={80} />
          </div>
          <div>
            <label className="text-sm">Service</label>
            <Select value={serviceId} onValueChange={setServiceId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">Aucun</SelectItem>
                {services?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={add.isPending}>Ajouter</Button>
        </form>
      </Card>

      <Card className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Nom</TableHead><TableHead>Catégorie</TableHead><TableHead>Code</TableHead><TableHead>Service</TableHead><TableHead />
          </TableRow></TableHeader>
          <TableBody>
            {data?.map((s: any) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{s.category ?? "—"}</TableCell>
                <TableCell>{s.code ?? "—"}</TableCell>
                <TableCell>{s.service?.name ?? "—"}</TableCell>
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