import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CarFront,
  Clock3,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { resolveAccountDestination } from "@/lib/auth-navigation";
import { supabase } from "@/integrations/supabase/client";
import heroImage from "@/assets/nirutham-parking-hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NIRUTHAM — Smart Parking Marketplace" },
      {
        name: "description",
        content:
          "Find trusted parking or earn from your available space. One space, two needs, one smart connection.",
      },
      { property: "og:title", content: "NIRUTHAM — Smart Parking Marketplace" },
      {
        property: "og:description",
        content: "Find trusted parking or earn from your available space.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [workspace, setWorkspace] = useState<
    "/driver" | "/vendor" | "/admin" | "/onboarding" | null
  >(null);
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user || !active) return;
      try {
        const destination = await resolveAccountDestination();
        if (active) setWorkspace(destination);
      } catch {
        /* Keep the public calls to action available. */
      }
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <section className="relative min-h-[88vh] overflow-hidden bg-brand-deep text-primary-foreground">
        <img
          src={heroImage}
          alt="A modern car parked in a bright urban parking facility"
          width={1600}
          height={1000}
          className="absolute inset-0 size-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-deep via-brand-deep/85 to-brand-deep/10" />
        <SiteHeader inverse />
        <div className="page-shell relative flex min-h-[88vh] items-center pt-24">
          <div className="max-w-3xl py-16">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 py-1.5 text-sm font-medium">
              <span className="size-2 rounded-full bg-success" /> Built for smarter city movement
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl lg:text-7xl">
              Parking that works for everyone.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-primary-foreground/78">
              Find a trusted space near where you need to be, or turn your unused parking into a
              reliable source of income.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              {workspace ? (
                <Button asChild variant="hero" size="lg">
                  <Link to={workspace}>
                    Open my workspace <ArrowRight />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="hero" size="lg">
                    <Link to="/auth" search={{ mode: "signup" }}>
                      Find parking <ArrowRight />
                    </Link>
                  </Button>
                  <Button asChild variant="heroOutline" size="lg">
                    <Link to="/auth" search={{ mode: "signup" }}>
                      List my parking <Building2 />
                    </Link>
                  </Button>
                </>
              )}
            </div>
            <p className="mt-8 text-sm font-semibold text-primary-foreground/65">
              One Space. Two Needs. One Smart Connection.
            </p>
          </div>
        </div>
      </section>
      <section className="border-b border-border bg-card py-10">
        <div className="page-shell grid gap-8 md:grid-cols-3">
          {[
            [
              MapPin,
              "Closer to your destination",
              "Discover practical parking options around the places that matter.",
            ],
            [
              ShieldCheck,
              "A trusted connection",
              "Clear profiles and secure account access create confidence for both sides.",
            ],
            [
              Clock3,
              "Less time circling",
              "A focused experience designed to make parking decisions faster.",
            ],
          ].map(([Icon, title, copy]) => {
            const FeatureIcon = Icon as typeof MapPin;
            return (
              <div key={title as string} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                  <FeatureIcon className="size-5" />
                </span>
                <div>
                  <h2 className="font-semibold">{title as string}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{copy as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="py-20">
        <div className="page-shell grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase text-success">Two needs, one network</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">A simpler parking economy</h2>
            <p className="mt-5 max-w-xl leading-7 text-muted-foreground">
              NIRUTHAM brings drivers and space owners together through one clear, dependable
              platform.
            </p>
            <Button asChild variant="link" className="mt-5 px-0">
              <Link to="/how-it-works">
                See how it works <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="border-t-4 border-primary bg-card p-6 shadow-sm">
              <CarFront className="size-7 text-primary" />
              <h3 className="mt-8 text-xl font-semibold">For drivers</h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                A direct path from search to a confirmed place to park.
              </p>
            </div>
            <div className="border-t-4 border-success bg-card p-6 shadow-sm">
              <BadgeCheck className="size-7 text-success" />
              <h3 className="mt-8 text-xl font-semibold">For owners</h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Simple tools to list, manage, and earn from available space.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
