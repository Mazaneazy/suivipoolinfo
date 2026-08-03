import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import anorLogo from "@/assets/anor-logo.png.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Suivi des interventions ANOR" },
      { name: "description", content: "Espace de connexion à la plateforme de suivi des interventions du pool informatique ANOR — antenne du Littoral." },
      { property: "og:title", content: "Connexion — Suivi des interventions ANOR" },
      { property: "og:description", content: "Plateforme interne ANOR pour le suivi des interventions informatiques." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) nav({ to: "/dashboard", replace: true });
    });
  }, [nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Bienvenue !");
        nav({ to: "/dashboard", replace: true });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { first_name: firstName, last_name: lastName },
          },
        });
        if (error) throw error;
        toast.success("Compte créé. Vous pouvez vous connecter.");
        setMode("login");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Connexion Google impossible");
      return;
    }
    if (result.redirected) return;
    nav({ to: "/dashboard", replace: true });
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-background">
      <div className="hidden md:flex flex-col justify-between bg-sidebar text-sidebar-foreground p-10">
        <div className="flex items-center gap-3">
          <img src={anorLogo.url} alt="Logo ANOR" className="w-12 h-12 rounded-lg object-contain" />
          <div>
            <div className="text-lg font-semibold">ANOR</div>
            <div className="text-xs opacity-70">
              Agence des Normes et de la Qualité
            </div>
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-semibold leading-tight">
            Suivi des interventions
            <br />
            <span className="opacity-80">Pool informatique — Littoral</span>
          </h1>
          <p className="mt-4 text-sm opacity-70 max-w-md">
            Enregistrez, suivez et analysez chaque intervention par service, type,
            technicien et équipement.
          </p>
        </div>
        <div className="text-xs opacity-50">© ANOR — Antenne du Littoral</div>
      </div>

      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-6">
          <div className="mb-6">
            <img src={anorLogo.url} alt="Logo ANOR" className="md:hidden w-14 h-14 rounded-lg object-contain mb-4" />
            <h2 className="text-2xl font-semibold">
              {mode === "login" ? "Connexion" : "Créer un compte"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Suivi des interventions — ANOR Littoral
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="fn">Prénom</Label>
                  <Input id="fn" value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={60} />
                </div>
                <div>
                  <Label htmlFor="ln">Nom</Label>
                  <Input id="ln" value={lastName} onChange={(e) => setLastName(e.target.value)} required maxLength={60} />
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="em">Email</Label>
              <Input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} />
            </div>
            <div>
              <Label htmlFor="pw">Mot de passe</Label>
              <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} maxLength={128} />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "…" : mode === "login" ? "Se connecter" : "Créer le compte"}
            </Button>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">ou</span>
            </div>
          </div>

          <Button variant="outline" className="w-full" onClick={google} type="button">
            Continuer avec Google
          </Button>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <>
                Pas encore de compte ?{" "}
                <button type="button" onClick={() => setMode("signup")} className="text-primary hover:underline">
                  Créer un compte
                </button>
              </>
            ) : (
              <>
                Déjà inscrit ?{" "}
                <button type="button" onClick={() => setMode("login")} className="text-primary hover:underline">
                  Se connecter
                </button>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}