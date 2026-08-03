import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_COLORS, STATUS_LABELS, type Status } from "@/lib/anor-labels";

export const Route = createFileRoute("/_authenticated/calendrier")({
  head: () => ({
    meta: [
      { title: "Calendrier des interventions — ANOR" },
      { name: "description", content: "Vue mensuelle des interventions du pool informatique ANOR Littoral." },
      { property: "og:title", content: "Calendrier des interventions — ANOR" },
      { property: "og:description", content: "Planning mensuel des interventions informatiques ANOR Littoral." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Calendrier,
});

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const fmt = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Calendrier() {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);

  const { data } = useQuery({
    queryKey: ["calendar", fmt(start)],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("interventions")
        .select("id, title, status, intervention_date")
        .gte("intervention_date", fmt(start))
        .lte("intervention_date", fmt(end))
        .order("intervention_date");
      if (error) throw error;
      return data;
    },
  });

  const byDay = useMemo(() => {
    const m = new Map<string, NonNullable<typeof data>>();
    for (const i of data ?? []) {
      const k = (i.intervention_date as string).slice(0, 10);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(i);
    }
    return m;
  }, [data]);

  const leading = (start.getDay() + 6) % 7;
  const cells: (Date | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from(
      { length: end.getDate() },
      (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1),
    ),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-semibold">Calendrier</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-44 text-center font-medium capitalize">
            {cursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
          </div>
          <Button variant="outline" size="icon" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="ghost" onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}>
            Aujourd'hui
          </Button>
        </div>
      </div>

      <Card className="p-2 md:p-4 overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 text-xs font-medium text-muted-foreground mb-1">
            {DAYS.map((d) => (
              <div key={d} className="px-2 py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, idx) => {
              if (!d) return <div key={`e${idx}`} className="min-h-24 rounded bg-muted/30" />;
              const key = fmt(d);
              const items = byDay.get(key) ?? [];
              const isToday = key === fmt(today);
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-24 rounded border p-1.5 space-y-1",
                    isToday && "border-primary ring-1 ring-primary/30",
                  )}
                >
                  <div className={cn("text-xs font-medium", isToday && "text-primary")}>
                    {d.getDate()}
                  </div>
                  {items.slice(0, 3).map((i) => (
                    <Link
                      key={i.id}
                      to="/interventions/$id"
                      params={{ id: i.id }}
                      className={cn(
                        "block truncate text-[11px] px-1.5 py-0.5 rounded border",
                        STATUS_COLORS[i.status as Status],
                      )}
                      title={`${i.title} — ${STATUS_LABELS[i.status as Status]}`}
                    >
                      {i.title}
                    </Link>
                  ))}
                  {items.length > 3 && (
                    <div className="text-[11px] text-muted-foreground px-1">
                      +{items.length - 3} autre(s)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}