import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { friendlyAuthError, resolveAccountDestination } from "@/lib/auth-navigation";
import { supabase } from "@/integrations/supabase/client";

const searchSchema = z.object({
  mode: z.enum(["login", "signup"]).catch("login"),
  message: z.enum(["expired"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Join or Sign In — NIRUTHAM" },
      { name: "description", content: "Create or access your NIRUTHAM account." },
      { property: "og:title", content: "Join or Sign In — NIRUTHAM" },
      { property: "og:description", content: "Create or access your NIRUTHAM account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode, message } = useSearch({ from: "/auth" });
  const signup = mode === "signup";
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) {
        if (active) setChecking(false);
        return;
      }
      try {
        const destination = await resolveAccountDestination();
        if (active) navigate({ to: destination, replace: true });
      } catch {
        if (active) setChecking(false);
      }
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (!data.session) {
          setConfirmationSent(true);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      navigate({ to: await resolveAccountDestination(), replace: true });
    } catch (error) {
      toast.error(friendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    try {
      const redirectUri = `${window.location.origin}/auth/callback`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUri,
          queryParams: {
            prompt: "select_account",
            access_type: "offline",
          },
        },
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      toast.error(friendlyAuthError(error));
      setBusy(false);
    }
  }

  async function reset() {
    if (!z.string().email().safeParse(email).success) {
      toast.error("Enter a valid email address first.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) toast.error(friendlyAuthError(error));
    else toast.success("If an account exists, a reset link is on its way.");
  }

  if (checking)
    return (
      <main className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="size-7 animate-spin text-primary" aria-label="Checking your session" />
      </main>
    );
  return (
    <main className="grid min-h-screen bg-brand-deep lg:grid-cols-[1fr_1.05fr]">
      <section className="hidden flex-col justify-between p-12 text-primary-foreground lg:flex">
        <Brand inverse />
        <div className="max-w-xl">
          <p className="text-sm font-bold uppercase text-success">One smart connection</p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight">
            Your next parking move starts here.
          </h1>
          <p className="mt-5 text-lg leading-8 text-primary-foreground/70">
            Join as a driver searching for convenience or an owner ready to put valuable space to
            work.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/55">NIRUTHAM · Built for city movement</p>
      </section>
      <section className="flex min-h-screen items-center bg-background p-5 sm:p-10">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back home
          </Link>
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>
          {confirmationSent ? (
            <div role="status">
              <p className="text-sm font-bold uppercase text-success">Confirmation sent</p>
              <h2 className="mt-3 text-3xl font-semibold">Check your email</h2>
              <p className="mt-4 leading-7 text-muted-foreground">
                Open the secure confirmation link for{" "}
                <strong className="text-foreground">{email}</strong>. You’ll return to finish
                choosing your account type.
              </p>
              <Button variant="outline" className="mt-7" onClick={() => setConfirmationSent(false)}>
                Use another email
              </Button>
            </div>
          ) : (
            <>
              <h2 className="text-3xl font-semibold">
                {signup ? "Create your account" : "Welcome back"}
              </h2>
              <p className="mt-2 text-muted-foreground">
                {signup
                  ? "Choose your role after confirming your account."
                  : "Sign in to continue to your workspace."}
              </p>
              {message === "expired" && (
                <p
                  role="alert"
                  className="mt-5 border-l-4 border-warning bg-warning/10 px-4 py-3 text-sm"
                >
                  Your session ended. Sign in again to continue.
                </p>
              )}
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="mt-8 w-full cursor-pointer"
                onClick={google}
                disabled={busy}
              >
                <span className="font-bold text-primary">G</span> Continue with Google
              </Button>
              <div className="my-6 flex items-center gap-4 text-xs uppercase text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or use email
                <span className="h-px flex-1 bg-border" />
              </div>
              <form onSubmit={submit} className="space-y-5">
                <div>
                  <Label htmlFor="email">Email address</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="mt-2 h-12"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {!signup && (
                      <button
                        type="button"
                        onClick={reset}
                        disabled={busy}
                        className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-2">
                    <Input
                      id="password"
                      type={show ? "text" : "password"}
                      autoComplete={signup ? "new-password" : "current-password"}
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
                  {signup && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Use at least 8 characters and avoid reused passwords.
                    </p>
                  )}
                </div>
                <Button type="submit" size="lg" className="w-full cursor-pointer" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" />}
                  {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
                </Button>
              </form>
              <p className="mt-7 text-center text-sm text-muted-foreground">
                {signup ? "Already have an account?" : "New to NIRUTHAM?"}{" "}
                <Link
                  to="/auth"
                  search={{ mode: signup ? "login" : "signup" }}
                  className="font-semibold text-primary hover:underline"
                >
                  {signup ? "Sign in" : "Create account"}
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
