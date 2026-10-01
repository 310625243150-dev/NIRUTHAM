import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  MapPin,
  Car,
  IndianRupee,
  Clock,
  AlertCircle,
  CircleParking,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getVendorBookings } from "@/lib/driver.booking.functions";

export const Route = createFileRoute("/_authenticated/vendor/bookings")({
  head: () => ({
    meta: [
      { title: "Vendor Bookings — NIRUTHAM" },
      { name: "description", content: "Manage parking bookings on NIRUTHAM." },
      { property: "og:title", content: "Vendor Bookings — NIRUTHAM" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VendorBookingsPage,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const STATUS_CONFIG: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  confirmed: { label: "Confirmed", variant: "default" },
  pending:   { label: "Pending",   variant: "outline" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  completed: { label: "Completed", variant: "secondary" },
  expired:   { label: "Expired",   variant: "secondary" },
};

// ─── Main Page ────────────────────────────────────────────────────────────────

function VendorBookingsPage() {
  const { data: bookings, isLoading, error } = useQuery({
    queryKey: ["vendor-bookings"],
    queryFn: () => getVendorBookings(),
    staleTime: 30_000,
  });

  const now = new Date();
  const upcoming = (bookings || []).filter(
    (b) => new Date(b.start_time) > now && !["cancelled", "expired"].includes(b.status),
  );
  const past = (bookings || []).filter(
    (b) => new Date(b.start_time) <= now || ["cancelled", "expired", "completed"].includes(b.status),
  );

  return (
    <AppShell role="vendor" eyebrow="Reservations" title="Bookings">
      <div className="max-w-4xl space-y-8">
        {/* Loading */}
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center space-y-2">
            <AlertCircle className="size-7 mx-auto text-destructive" />
            <p className="text-sm font-semibold text-destructive">Could not load bookings</p>
            <p className="text-xs text-muted-foreground">
              {error instanceof Error ? error.message : "Something went wrong."}
            </p>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !error && bookings?.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-14 text-center space-y-4">
            <CircleParking className="size-12 mx-auto text-muted-foreground/30" />
            <div>
              <p className="font-semibold text-foreground">No bookings yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Booking activity on your parking listings will appear here.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/vendor/parking">View My Listings</Link>
            </Button>
          </div>
        )}

        {/* Upcoming */}
        {!isLoading && !error && upcoming.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Upcoming ({upcoming.length})
            </h2>
            {upcoming.map((b) => {
              const cfg = STATUS_CONFIG[b.status] ?? STATUS_CONFIG["pending"];
              return (
                <Card key={b.id} className="p-4 border-border bg-card">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">{b.parking_title}</span>
                        <Badge variant={cfg.variant} className="text-[10px]">{cfg.label}</Badge>
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="size-3" /> {b.parking_area}, {b.parking_city}
                      </p>

                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-0.5">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="size-3" /> {formatDate(b.start_time)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" /> {formatTime(b.start_time)} – {formatTime(b.end_time)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Car className="size-3" /> Slot {b.slot_number}
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <IndianRupee className="size-3" /> {b.total_amount}
                        </span>
                      </div>

                      {/* Driver ref — show anonymised ref only */}
                      <p className="text-[10px] text-muted-foreground/60">
                        Driver ref: {b.driver_ref} · ID: {b.id.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </section>
        )}

        {/* Past */}
        {!isLoading && !error && past.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Past &amp; Cancelled ({past.length})
            </h2>
            {past.map((b) => {
              const cfg = STATUS_CONFIG[b.status] ?? STATUS_CONFIG["past"];
              return (
                <Card key={b.id} className="p-4 border-border bg-card opacity-75">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">{b.parking_title}</span>
                        <Badge variant={cfg.variant} className="text-[10px]">{cfg.label}</Badge>
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="size-3" /> {b.parking_area}, {b.parking_city}
                      </p>

                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-0.5">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="size-3" /> {formatDate(b.start_time)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" /> {formatTime(b.start_time)} – {formatTime(b.end_time)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Car className="size-3" /> Slot {b.slot_number}
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <IndianRupee className="size-3" /> {b.total_amount}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground/60">
                        Driver ref: {b.driver_ref} · ID: {b.id.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </section>
        )}
      </div>
    </AppShell>
  );
}
