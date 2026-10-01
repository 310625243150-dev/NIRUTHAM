import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  CalendarDays,
  MapPin,
  Car,
  IndianRupee,
  ChevronRight,
  AlertCircle,
  CircleParking,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getMyBookings, cancelBooking, type BookingRecord } from "@/lib/driver.booking.functions";

export const Route = createFileRoute("/_authenticated/driver/bookings")({
  head: () => ({
    meta: [
      { title: "My Bookings — NIRUTHAM" },
      { name: "description", content: "Manage your NIRUTHAM parking bookings." },
      { property: "og:title", content: "My Bookings — NIRUTHAM" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverBookingsPage,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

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

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string; icon: React.ElementType }
> = {
  confirmed: {
    label: "Confirmed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
    icon: Clock,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
    icon: XCircle,
  },
  completed: {
    label: "Completed",
    className: "bg-secondary text-muted-foreground border-border",
    icon: CheckCircle2,
  },
  expired: {
    label: "Expired",
    className: "bg-secondary text-muted-foreground border-border",
    icon: XCircle,
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG["pending"];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cfg.className}`}
    >
      <Icon className="size-2.5" />
      {cfg.label}
    </span>
  );
}

// ─── Booking Row Card ──────────────────────────────────────────────────────────

function BookingCard({
  booking,
  onCancel,
  cancelling,
}: {
  booking: BookingRecord;
  onCancel: (id: string) => void;
  cancelling: boolean;
}) {
  const now = new Date();
  const startTime = new Date(booking.start_time);
  const isFuture = startTime > now;
  const canCancel = isFuture && ["confirmed", "pending"].includes(booking.status);

  return (
    <Card className="p-4 border-border bg-card hover:shadow-xs transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        {/* Info */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground truncate">{booking.parking_title}</span>
            <StatusBadge status={booking.status} />
          </div>

          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="size-3 shrink-0" />
            {booking.parking_area}, {booking.parking_city}
          </p>

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-0.5">
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3" />
              {formatDate(booking.start_time)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
            </span>
            <span className="flex items-center gap-1">
              <Car className="size-3" />
              Slot {booking.slot_number}
            </span>
            <span className="flex items-center gap-1 font-semibold text-foreground">
              <IndianRupee className="size-3" />
              {booking.total_amount}
            </span>
          </div>

          <p className="text-[10px] font-mono text-muted-foreground/60">
            ID: {booking.id.slice(0, 8).toUpperCase()}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {canCancel && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/20"
              onClick={() => onCancel(booking.id)}
              disabled={cancelling}
            >
              {cancelling ? <Loader2 className="size-3 animate-spin" /> : "Cancel"}
            </Button>
          )}
          <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
            <Link to="/driver/bookings/$id" params={{ id: booking.id }}>
              Details <ChevronRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

function SkeletonCard() {
  return (
    <Card className="p-4 border-border">
      <div className="space-y-2">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function DriverBookingsPage() {
  const queryClient = useQueryClient();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { data: bookings, isLoading, error } = useQuery({
    queryKey: ["my-bookings"],
    queryFn: () => getMyBookings(),
  });

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    try {
      await cancelBooking({ data: { id } });
      toast.success("Booking cancelled successfully.");
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["public-parking-listings"] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel booking";
      toast.error(msg);
    } finally {
      setCancellingId(null);
    }
  };

  const now = new Date();
  const upcoming = (bookings || []).filter(
    (b) => new Date(b.start_time) > now && !["cancelled", "expired"].includes(b.status),
  );
  const past = (bookings || []).filter(
    (b) => new Date(b.start_time) <= now || ["cancelled", "expired", "completed"].includes(b.status),
  );

  return (
    <AppShell role="driver" eyebrow="Your trips" title="My Bookings">
      <div className="max-w-3xl space-y-8">
        {/* Loading */}
        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-4 w-20" />
            <SkeletonCard />
            <SkeletonCard />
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

        {/* Empty state */}
        {!isLoading && !error && bookings?.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-14 text-center space-y-4">
            <CircleParking className="size-12 mx-auto text-muted-foreground/30" />
            <div>
              <p className="font-semibold text-foreground">No bookings yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Explore verified parking spaces and book your first slot.
              </p>
            </div>
            <Button asChild variant="default" size="sm">
              <Link to="/driver/explore">Explore Parking</Link>
            </Button>
          </div>
        )}

        {/* Upcoming */}
        {!isLoading && !error && upcoming.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Upcoming ({upcoming.length})
            </h2>
            {upcoming.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                onCancel={handleCancel}
                cancelling={cancellingId === b.id}
              />
            ))}
          </section>
        )}

        {/* Past */}
        {!isLoading && !error && past.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Past &amp; Cancelled ({past.length})
            </h2>
            {past.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                onCancel={handleCancel}
                cancelling={cancellingId === b.id}
              />
            ))}
          </section>
        )}
      </div>
    </AppShell>
  );
}
