import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, CalendarCheck, Search, WalletCards } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How NIRUTHAM Works" },
      {
        name: "description",
        content: "See how NIRUTHAM connects drivers with trusted parking space owners.",
      },
      { property: "og:title", content: "How NIRUTHAM Works" },
      {
        property: "og:description",
        content: "One clear connection between drivers and parking owners.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HowItWorks,
});
function HowItWorks() {
  const steps = [
    [Search, "Search nearby", "Choose where and when you need to park."],
    [
      CalendarCheck,
      "Reserve with clarity",
      "Review the space, time, rules, and total before booking.",
    ],
    [
      Building2,
      "Owners stay in control",
      "Manage locations, availability, and incoming reservations.",
    ],
    [
      WalletCards,
      "A dependable exchange",
      "Payments and earnings will be verified securely when launched.",
    ],
  ];
  return (
    <div className="min-h-screen bg-background">
      <div className="relative h-18 bg-brand-deep">
        <SiteHeader inverse />
      </div>
      <main>
        <section className="border-b border-border bg-card py-20">
          <div className="page-shell max-w-3xl">
            <p className="text-sm font-bold uppercase text-success">How it works</p>
            <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
              One smart connection, built around real needs.
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
              NIRUTHAM is being built to remove friction for drivers while giving parking owners
              practical control over their space.
            </p>
          </div>
        </section>
        <section className="py-18">
          <div className="page-shell grid gap-px overflow-hidden border border-border bg-border md:grid-cols-2">
            {steps.map(([Icon, title, copy], index) => {
              const StepIcon = Icon as typeof Search;
              return (
                <article key={title as string} className="bg-card p-7 sm:p-10">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-md bg-secondary text-primary">
                      <StepIcon />
                    </span>
                    <span className="text-4xl font-semibold text-muted">0{index + 1}</span>
                  </div>
                  <h2 className="mt-10 text-xl font-semibold">{title as string}</h2>
                  <p className="mt-3 leading-7 text-muted-foreground">{copy as string}</p>
                </article>
              );
            })}
          </div>
          <div className="mt-12 text-center">
            <Button asChild size="lg">
              <Link to="/auth" search={{ mode: "signup" }}>
                Choose your role <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
