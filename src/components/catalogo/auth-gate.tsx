import { useEffect, useState, type FormEvent } from "react";
import { PawPrint, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthGate({
  recovery = false,
  onRecoveryComplete,
}: {
  recovery?: boolean;
  onRecoveryComplete?: () => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup" | "recover">(
    recovery ? "recover" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (recovery) setMode("recover");
  }, [recovery]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (password.length < 8) {
      setNotice("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      if (mode === "recover") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setNotice("Senha atualizada. Você já pode continuar usando o Catálogo Pet.");
        onRecoveryComplete?.();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) {
          setNotice("Conta criada. Acesso liberado.");
        } else {
          setNotice(
            "Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre no aplicativo.",
          );
          setMode("signin");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Não foi possível autenticar. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setNotice("Informe seu e-mail para receber o link de recuperação.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setNotice("Se o e-mail estiver cadastrado, você receberá o link de recuperação.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível enviar o link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-[70dvh] items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <PawPrint className="size-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Catálogo Pet</h1>
            <p className="text-sm text-muted-foreground">Acesso privado ao seu estoque</p>
          </div>
        </div>
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setNotice("");
            }}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === "signin" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setNotice("");
            }}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === "signup" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
          >
            Criar conta
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="auth-email">E-mail</Label>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12"
              placeholder="seu@email.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="auth-password">{mode === "recover" ? "Nova senha" : "Senha"}</Label>
            <div className="relative">
              <Input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 pr-12"
                placeholder="Mínimo de 8 caracteres"
              />
              <button
                type="button"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </div>
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl">
            {busy
              ? "Aguarde…"
              : mode === "signup"
                ? "Criar minha conta"
                : mode === "recover"
                  ? "Salvar nova senha"
                  : "Entrar no Catálogo Pet"}
          </Button>
        </form>
        {mode === "signin" && (
          <button
            type="button"
            disabled={busy}
            onClick={resetPassword}
            className="mt-4 w-full text-center text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Esqueci minha senha
          </button>
        )}
        {notice && (
          <p role="status" className="mt-4 rounded-xl border bg-muted p-3 text-sm leading-relaxed">
            {notice}
          </p>
        )}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Seus produtos, fotos e histórico ficam restritos à sua conta.
        </p>
      </section>
    </main>
  );
}
