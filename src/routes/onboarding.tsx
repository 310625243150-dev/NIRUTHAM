import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, CarFront, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AccountLoading } from "@/components/account-loading";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getMyAccount } from "@/lib/account.functions";
import { roleHome } from "@/lib/auth-navigation";
import { completeOnboarding } from "@/lib/onboarding.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Choose Your NIRUTHAM Role" },
      { name: "description", content: "Set up your NIRUTHAM driver or parking owner workspace." },
      { property: "og:title", content: "Choose Your NIRUTHAM Role" },
      { property: "og:description", content: "Set up your NIRUTHAM workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const navigate = useNavigate();
  const save = useServerFn(completeOnboarding);
  const load = useServerFn(getMyAccount);
  const [role, setRole] = useState<"driver" | "vendor">("driver");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function check() {
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      if (!data.user) {
        navigate({ to: "/auth", search: { mode: "signup" }, replace: true });
        return;
      }
      try {
        const account = await load();
        if (account.role && account.profile?.onboarding_completed) {
          navigate({ to: roleHome(account.role), replace: true });
          return;
        }
        setFullName(account.profile?.full_name ?? data.user.user_metadata?.["full_name"] ?? "");
      } catch {
        toast.error("Your account could not be checked.");
      } finally {
        if (active) setChecking(false);
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [load, navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await save({ data: { role, fullName, phone: phone || undefined } });
      navigate({ to: roleHome(result.role), replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your workspace could not be set up.");
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <AccountLoading label="Checking your account…" />;
  const choices = [
    {
      value: "driver" as const,
      icon: CarFront,
      title: "Find Parking",
      copy: "Find and reserve parking spaces near you.",
    },
    {
      value: "vendor" as const,
      icon: Building2,
      title: "List My Parking",
      copy: "List your parking space and earn from unused capacity.",
    },
  ];
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="page-shell flex h-18 items-center">
          <Brand />
        </div>
      </header>
      <div className="page-shell grid gap-10 py-12 lg:grid-cols-[0.8fr_1.2fr]">
        <section>
          <p className="text-sm font-bold uppercase text-success">Account setup</p>
          <h1 className="mt-3 text-4xl font-semibold">How will you use NIRUTHAM?</h1>
          <p className="mt-5 leading-7 text-muted-foreground">
            Your selection creates the right protected workspace. Account roles cannot be changed
            from your profile.
          </p>
        </section>
        <form
          onSubmit={submit}
          className="space-y-7 border border-border bg-card p-6 shadow-sm sm:p-8"
        >
          <fieldset>
            <legend className="text-sm font-semibold">Choose your account type</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {choices.map(({ value, icon: Icon, title, copy }) => {
                const selected = role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setRole(value)}
                    className={
                      selected
                        ? "relative border-2 border-primary bg-secondary p-5 text-left"
                        : "relative border border-border bg-background p-5 text-left hover:border-primary/50"
                    }
                  >
                    <Icon className="size-6 text-primary" />
                    {selected && <Check className="absolute right-4 top-4 size-5 text-success" />}
                    <span className="mt-7 block font-semibold">{title}</span>
                    <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                      {copy}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-2 h-12"
            />
          </div>
          <div>
            <Label htmlFor="phone">
              Phone number <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="phone"
              type="tel"
              minLength={7}
              maxLength={24}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-2 h-12"
            />
          </div>
          <Button size="lg" className="w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {busy ? "Setting up…" : "Continue to my workspace"}
          </Button>
        </form>
      </div>
    </main>
  );
}
