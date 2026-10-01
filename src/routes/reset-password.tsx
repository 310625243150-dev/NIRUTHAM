import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { friendlyAuthError } from "@/lib/auth-navigation";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — NIRUTHAM" },
      { name: "description", content: "Choose a new NIRUTHAM account password." },
      { property: "og:title", content: "Reset Password — NIRUTHAM" },
      { property: "og:description", content: "Choose a new account password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});
function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [valid, setValid] = useState(false);
  useEffect(() => {
    let active = true;
    async function check() {
      const { data } = await supabase.auth.getSession();
      if (active) {
        setValid(Boolean(data.session));
        setChecking(false);
      }
    }
    check();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setValid(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      toast.error("The passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error(friendlyAuthError(error));
    else {
      toast.success("Password updated. You can now sign in.");
      await supabase.auth.signOut();
      navigate({ to: "/auth", search: { mode: "login" }, replace: true });
    }
  }
  if (checking)
    return (
      <main className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="animate-spin text-primary" />
      </main>
    );
  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <div className="w-full max-w-md border border-border bg-card p-7 shadow-sm">
        <Brand />
        <h1 className="mt-10 text-3xl font-semibold">Set a new password</h1>
        {!valid ? (
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            This reset link is invalid or expired.{" "}
            <Link to="/auth" search={{ mode: "login" }} className="font-semibold text-primary">
              Request a new link
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-5">
            <div>
              <Label htmlFor="password">New password</Label>
              <div className="relative mt-2">
                <Input
                  id="password"
                  type={show ? "text" : "password"}
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="absolute right-3 top-3 text-muted-foreground"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
            <div>
              <Label htmlFor="confirm">Confirm new password</Label>
              <Input
                id="confirm"
                type={show ? "text" : "password"}
                minLength={8}
                required
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="mt-2 h-12"
              />
            </div>
            <Button className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {busy ? "Updating…" : "Update password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
