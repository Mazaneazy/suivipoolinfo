import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Download, Paperclip, Trash2 } from "lucide-react";

const BUCKET = "intervention-attachments";
const MAX_BYTES = 10 * 1024 * 1024;

export function InterventionAttachments({ interventionId }: { interventionId: string }) {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const { data: files } = useQuery({
    queryKey: ["attachments", interventionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("intervention_attachments")
        .select("*")
        .eq("intervention_id", interventionId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (file.size > MAX_BYTES) throw new Error("Fichier trop volumineux (max 10 Mo)");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");
      const safe = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${interventionId}/${crypto.randomUUID()}-${safe}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file);
      if (upErr) throw upErr;
      const { error } = await supabase.from("intervention_attachments").insert({
        intervention_id: interventionId,
        file_path: path,
        file_name: file.name,
        mime_type: file.type || null,
        size_bytes: file.size,
        uploaded_by: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attachments", interventionId] });
      toast.success("Pièce jointe ajoutée");
    },
    onError: (e: any) => toast.error(e.message ?? "Erreur d'envoi"),
  });

  const remove = useMutation({
    mutationFn: async (f: { id: string; file_path: string }) => {
      await supabase.storage.from(BUCKET).remove([f.file_path]);
      const { error } = await supabase.from("intervention_attachments").delete().eq("id", f.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attachments", interventionId] });
      toast.success("Pièce jointe supprimée");
    },
    onError: (e: any) => toast.error(e.message ?? "Erreur"),
  });

  async function openFile(path: string) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
    if (error || !data) return toast.error("Lien indisponible");
    window.open(data.signedUrl, "_blank", "noopener");
  }

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold flex items-center gap-2">
          <Paperclip className="w-4 h-4" /> Pièces jointes
        </h2>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            await upload.mutateAsync(f).catch(() => {});
            setBusy(false);
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? "Envoi…" : "Ajouter un fichier"}
        </Button>
      </div>

      {(files ?? []).length === 0 && (
        <p className="text-sm text-muted-foreground">Aucun fichier joint.</p>
      )}
      <ul className="divide-y">
        {(files ?? []).map((f) => (
          <li key={f.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{f.file_name}</p>
              <p className="text-xs text-muted-foreground">
                {f.size_bytes ? `${(f.size_bytes / 1024).toFixed(0)} Ko · ` : ""}
                {new Date(f.created_at).toLocaleDateString("fr-FR")}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button type="button" size="icon" variant="ghost" onClick={() => openFile(f.file_path)} aria-label="Télécharger">
                <Download className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Supprimer"
                onClick={() => { if (confirm("Supprimer ce fichier ?")) remove.mutate(f); }}
              >
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}