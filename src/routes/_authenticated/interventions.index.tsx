import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  PRIORITY_COLORS, PRIORITY_LABELS, STATUSES, STATUS_COLORS, STATUS_LABELS,
  TYPES, TYPE_LABELS, displayName, exportCsv,
} from "@/lib/anor-labels";
import { Download, Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/interventions/")({
  head: () => ({
    meta: [
      { title: "Interventions — ANOR" },
      { name: "description", content: "Liste complète des interventions du pool informatique ANOR avec filtres par statut, type et recherche." },
    ],
  }),
  component: List,
});

function List() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [serviceId, setServiceId] = useState<string>("all");
  const [techId, setTechId] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: async () => (await supabase.from("services").select("id,name").order("name")).data ?? [],
  });
  const { data: techs } = useQuery({
    queryKey: ["techs"],
    queryFn: async () => (await supabase.from("profiles").select("id,first_name,last_name").order("last_name")).data ?? [],
  });

  const { data, isLoading } = useQuery({
    queryKey: ["interventions", { status, type, serviceId, techId, from, to }],
    queryFn: async () => {
      let query = supabase
        .from("interventions")
        .select(`
          id, title, status, type, priority, intervention_date, duration_minutes,
          technicien_id,
          service:services(name),
          equipement:equipements(name)
        `)
        .order("intervention_date", { ascending: false });
      if (status !== "all") query = query.eq("status", status as any);
      if (type !== "all") query = query.eq("type", type as any);
      if (serviceId !== "all") query = query.eq("service_id", serviceId);
      if (techId !== "all") query = query.eq("technicien_id", techId);
      if (from) query = query.gte("intervention_date", from);
      if (to) query = query.lte("intervention_date", to);
      const { data, error } = await query;
      if (error) throw error;
      const rows = data ?? [];
      const techIds = Array.from(new Set(rows.map((r) => r.technicien_id).filter(Boolean))) as string[];
      const techMap = new Map<string, { first_name: string | null; last_name: string | null }>();
      if (techIds.length) {
        const { data: techs } = await supabase.from("profiles").select("id,first_name,last_name").in("id", techIds);
        (techs ?? []).forEach((t) => techMap.set(t.id, { first_name: t.first_name, last_name: t.last_name }));
      }
      return rows.map((r) => ({ ...r, technicien: r.technicien_id ? techMap.get(r.technicien_id) ?? null : null }));
    },
  });

  const filtered = (data ?? []).filter((i) =>
    q.trim() === "" ? true : i.title.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Interventions</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} résultat(s)</p>
        </div>
        <Button asChild>
          <Link to="/interventions/new"><Plus className="w-4 h-4 mr-1" />Nouvelle</Link>
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid md:grid-cols-3 gap-3">
          <Input placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger><SelectValue placeholder="Statut" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous statuts</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous types</SelectItem>
              {TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABELS[t]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={serviceId} onValueChange={setServiceId}>
            <SelectTrigger><SelectValue placeholder="Service" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous services</SelectItem>
              {services?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={techId} onValueChange={setTechId}>
            <SelectTrigger><SelectValue placeholder="Technicien" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous techniciens</SelectItem>
              {techs?.map((t) => <SelectItem key={t.id} value={t.id}>{displayName(t)}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input type="date" aria-label="Du" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" aria-label="Au" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button
            variant="outline"
            size="sm"
            disabled={filtered.length === 0}
            onClick={() =>
              exportCsv(
                `interventions-anor-${new Date().toISOString().slice(0, 10)}.csv`,
                filtered.map((i) => ({
                  Titre: i.title,
                  Service: i.service?.name ?? "",
                  Équipement: i.equipement?.name ?? "",
                  Technicien: displayName(i.technicien, ""),
                  Type: TYPE_LABELS[i.type as keyof typeof TYPE_LABELS],
                  Priorité: PRIORITY_LABELS[i.priority as keyof typeof PRIORITY_LABELS],
                  Statut: STATUS_LABELS[i.status as keyof typeof STATUS_LABELS],
                  Date: new Date(i.intervention_date).toLocaleDateString("fr-FR"),
                  "Durée (min)": i.duration_minutes ?? "",
                })),
              )
            }
          >
            <Download className="w-4 h-4 mr-1" /> Exporter CSV
          </Button>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Équipement</TableHead>
              <TableHead>Technicien</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Priorité</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Chargement…</TableCell></TableRow>
            )}
            {!isLoading && filtered.length === 0 && (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Aucune intervention</TableCell></TableRow>
            )}
            {filtered.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="font-medium">
                  <Link to="/interventions/$id" params={{ id: i.id }} className="hover:underline">{i.title}</Link>
                </TableCell>
                <TableCell>{i.service?.name ?? "—"}</TableCell>
                <TableCell>{i.equipement?.name ?? "—"}</TableCell>
                <TableCell>{displayName(i.technicien)}</TableCell>
                <TableCell>{TYPE_LABELS[i.type as keyof typeof TYPE_LABELS]}</TableCell>
                <TableCell><Badge className={PRIORITY_COLORS[i.priority as keyof typeof PRIORITY_COLORS]} variant="outline">{PRIORITY_LABELS[i.priority as keyof typeof PRIORITY_LABELS]}</Badge></TableCell>
                <TableCell><Badge className={STATUS_COLORS[i.status as keyof typeof STATUS_COLORS]} variant="outline">{STATUS_LABELS[i.status as keyof typeof STATUS_COLORS]}</Badge></TableCell>
                <TableCell>{new Date(i.intervention_date).toLocaleDateString("fr-FR")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}