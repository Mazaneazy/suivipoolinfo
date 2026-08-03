export const STATUS_LABELS = {
  en_attente: "En attente",
  en_cours: "En cours",
  terminee: "Terminée",
  annulee: "Annulée",
} as const;

export const STATUS_COLORS = {
  en_attente: "bg-amber-100 text-amber-900 border-amber-200",
  en_cours: "bg-blue-100 text-blue-900 border-blue-200",
  terminee: "bg-emerald-100 text-emerald-900 border-emerald-200",
  annulee: "bg-gray-100 text-gray-700 border-gray-200",
} as const;

export const PRIORITY_LABELS = {
  basse: "Basse",
  moyenne: "Moyenne",
  haute: "Haute",
  urgente: "Urgente",
} as const;

export const PRIORITY_COLORS = {
  basse: "bg-gray-100 text-gray-800",
  moyenne: "bg-blue-100 text-blue-800",
  haute: "bg-orange-100 text-orange-900",
  urgente: "bg-red-100 text-red-900",
} as const;

export const TYPE_LABELS = {
  maintenance: "Maintenance",
  panne: "Panne",
  installation: "Installation",
  configuration: "Configuration",
  formation: "Formation",
  autre: "Autre",
} as const;

export type Status = keyof typeof STATUS_LABELS;
export type Priority = keyof typeof PRIORITY_LABELS;
export type InterventionType = keyof typeof TYPE_LABELS;

export const STATUSES = Object.keys(STATUS_LABELS) as Status[];
export const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];
export const TYPES = Object.keys(TYPE_LABELS) as InterventionType[];

export function displayName(p: { first_name?: string | null; last_name?: string | null } | null | undefined, fallback = "—") {
  if (!p) return fallback;
  const full = `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim();
  return full || fallback;
}

export function exportCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (x: unknown) => `"${String(x ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.join(";"), ...rows.map((r) => headers.map((h) => esc(r[h])).join(";"))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}