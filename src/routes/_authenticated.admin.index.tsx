import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ShieldCheck,
  CircleParking,
  CheckCircle2,
  XCircle,
  Clock,
  LayoutGrid,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminParkingStats } from "@/lib/admin.parking.functions";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — NIRUTHAM" },
      { name: "description", content: "NIRUTHAM operations dashboard." },
      { property: "og:title", content: "Admin Dashboard — NIRUTHAM" },
      { property: "og:description", content: "NIRUTHAM operations dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminDashboardPage,
});

function StatCard({
  label,
  value,
  icon: Icon,
  colorClass,
  loading,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  colorClass: string;
  loading: boolean;
}) {
  return (
    <Card className="p-5 border-border bg-card space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
        <div className={`size-8 rounded-lg flex items-center justify-center ${colorClass}`}>
          <Icon className="size-4" />
        </div>
      </div>
      {loading ? (
        <Skeleton className="h-9 w-16" />
      ) : (
        <div className="text-3xl font-bold text-foreground">{value}</div>
      )}
    </Card>
  );
}

function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-parking-stats"],
    queryFn: () => getAdminParkingStats(),
  });

  return (
    <AppShell role="admin" eyebrow="Platform operations" title="Admin Dashboard">
      <div className="space-y-8 max-w-5xl">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-brand-deep text-primary-foreground">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-success">
              Operations Console
            </span>
            <h2 className="text-xl md:text-2xl font-bold mt-1">NIRUTHAM Admin</h2>
            <p className="text-xs md:text-sm text-primary-foreground/75 mt-1">
              Review and manage platform listings, vendors, and operations.
            </p>
          </div>
          <ShieldCheck className="size-12 text-primary-foreground/30 shrink-0 hidden md:block" />
        </div>

        {/* Parking Stats */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Parking Listings Overview
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Pending Verification"
              value={stats?.pending ?? 0}
              icon={Clock}
              colorClass="bg-amber-500/10 text-amber-600 dark:text-amber-400"
              loading={isLoading}
            />
            <StatCard
              label="Active Listings"
              value={stats?.active ?? 0}
              icon={CheckCircle2}
              colorClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              loading={isLoading}
            />
            <StatCard
              label="Rejected"
              value={stats?.rejected ?? 0}
              icon={XCircle}
              colorClass="bg-rose-500/10 text-rose-600 dark:text-rose-400"
              loading={isLoading}
            />
            <StatCard
              label="Total Listings"
              value={stats?.total ?? 0}
              icon={LayoutGrid}
              colorClass="bg-primary/10 text-primary"
              loading={isLoading}
            />
          </div>
        </div>

        {/* Parking Verification Module CTA */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <CircleParking className="size-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Parking Verification</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Review vendor-submitted parking listings. Approve verified spaces or reject with
                  a reason.
                </p>
                {(stats?.pending ?? 0) > 0 && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/25">
                    <Clock className="size-3" />
                    {stats!.pending} listing{stats!.pending !== 1 ? "s" : ""} awaiting review
                  </div>
                )}
              </div>
            </div>
            <Button asChild variant="default" size="sm" className="gap-2 shrink-0">
              <Link to="/admin/parking">
                Review Queue <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Upcoming Modules Placeholder */}
        <div className="rounded-xl border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Additional operations modules — bookings, payments, complaints, vendor management —
            will appear here as they are implemented.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
