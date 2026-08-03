import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { STATUS_LABELS, TYPE_LABELS, displayName } from "@/lib/anor-labels";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip,
  PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — ANOR Interventions" },
      { name: "description", content: "Vue d'ensemble des interventions du pool informatique ANOR : statistiques par service, type, technicien et équipement." },
    ],
  }),
  component: Dashboard,
});

const CHART_COLORS = [
  "hsl(220 70% 40%)",
  "hsl(210 60% 55%)",
  "hsl(200 40% 70%)",
  "hsl(230 20% 40%)",
  "hsl(0 0% 20%)",
  "hsl(30 50% 55%)",
];

function Kpi({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <Card className="p-5">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-3xl font-semibold mt-1">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </Card>
  );
}

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const { data: itvs, error } = await supabase
        .from("interventions")
        .select(`
          id, status, type, priority, duration_minutes, intervention_date, technicien_id,
          service:services(id, name),
          equipement:equipements(id, name)
        `)
        .order("intervention_date", { ascending: false });
      if (error) throw error;
      const rows = itvs ?? [];
      const techIds = Array.from(new Set(rows.map((r) => r.technicien_id).filter(Boolean))) as string[];
      const techMap = new Map<string, { first_name: string | null; last_name: string | null }>();
      if (techIds.length) {
        const { data: techs } = await supabase.from("profiles").select("id,first_name,last_name").in("id", techIds);
        (techs ?? []).forEach((t) => techMap.set(t.id, { first_name: t.first_name, last_name: t.last_name }));
      }
      return rows.map((r) => ({ ...r, technicien: r.technicien_id ? techMap.get(r.technicien_id) ?? null : null }));
    },
  });

  if (isLoading) return <div className="text-muted-foreground">Chargement…</div>;
  const items = data ?? [];

  const total = items.length;
  const enCours = items.filter((i) => i.status === "en_cours").length;
  const enAttente = items.filter((i) => i.status === "en_attente").length;
  const terminees = items.filter((i) => i.status === "terminee").length;

  const groupCount = <T extends string>(
    arr: unknown[],
    keyFn: (x: any) => T | null | undefined,
    labelFn: (k: T) => string,
  ) => {
    const m = new Map<string, number>();
    for (const x of arr) {
      const k = keyFn(x);
      if (!k) continue;
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return Array.from(m.entries()).map(([k, v]) => ({
      name: labelFn(k as T),
      value: v,
    })).sort((a, b) => b.value - a.value);
  };

  const byService = groupCount(items, (i) => i.service?.name ?? "Non attribué", (k) => k);
  const byType = groupCount(items, (i) => i.type, (k) => TYPE_LABELS[k as keyof typeof TYPE_LABELS]);
  const byStatus = groupCount(items, (i) => i.status, (k) => STATUS_LABELS[k as keyof typeof STATUS_LABELS]);
  const byTech = groupCount(items, (i) => i.technicien ? displayName(i.technicien) : "Non attribué", (k) => k).slice(0, 8);
  const byEquip = groupCount(items, (i) => i.equipement?.name ?? "Non attribué", (k) => k).slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Tableau de bord</h1>
        <p className="text-sm text-muted-foreground">Aperçu global des interventions</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi label="Total" value={total} />
        <Kpi label="En attente" value={enAttente} />
        <Kpi label="En cours" value={enCours} />
        <Kpi label="Terminées" value={terminees} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="font-medium mb-3">Interventions par service</div>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byService}>
                <XAxis dataKey="name" fontSize={11} interval={0} angle={-15} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="font-medium mb-3">Répartition par type</div>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byType} dataKey="value" nameKey="name" outerRadius={90} label>
                  {byType.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="font-medium mb-3">Top techniciens</div>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byTech} layout="vertical">
                <XAxis type="number" allowDecimals={false} fontSize={11} />
                <YAxis type="category" dataKey="name" width={110} fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" fill={CHART_COLORS[1]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="font-medium mb-3">Équipements les plus concernés</div>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byEquip} layout="vertical">
                <XAxis type="number" allowDecimals={false} fontSize={11} />
                <YAxis type="category" dataKey="name" width={140} fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" fill={CHART_COLORS[2]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 md:col-span-2">
          <div className="font-medium mb-3">Répartition par statut</div>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={byStatus}>
                <XAxis dataKey="name" fontSize={11} />
                <YAxis allowDecimals={false} fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}