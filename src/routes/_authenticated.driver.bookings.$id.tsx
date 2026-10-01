import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  MapPin,
  Car,
  IndianRupee,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Copy,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { getBookingById, cancelBooking } from "@/lib/driver.booking.functions";

export const Route = createFileRoute("/_authenticated/driver/bookings/$id")({
  head: () => ({
    meta: [
      { title: "Booking Details — NIRUTHAM" },
      { name: "description", content: "Your NIRUTHAM booking details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverBookingDetailPage,
});

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string; icon: React.ElementType }
> = {
  confirmed: {
    label: "Confirmed",
    className: "text-emerald-700 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  pending: {
    label: "Pending",
    className: "text-amber-700 dark:text-amber-400",
    icon: Clock,
  },
  cancelled: {
    label: "Cancelled",
    className: "text-rose-700 dark:text-rose-400",
    icon: XCircle,
  },
  completed: {
    label: "Completed",
    className: "text-muted-foreground",
    icon: CheckCircle2,
  },
  expired: {
    label: "Expired",
    className: "text-muted-foreground",
    icon: XCircle,
  },
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-border/60 last:border-0">
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      <span className="text-xs font-semibold text-foreground text-right">{value}</span>
    </div>
  );
}

function DriverBookingDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState(false);

  const { data: booking, isLoading, error } = useQuery({
    queryKey: ["booking-detail", id],
    queryFn: () => getBookingById({ data: { id } }),
  });

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelBooking({ data: { id } });
      toast.success("Booking cancelled.");
      queryClient.invalidateQueries({ queryKey: ["booking-detail", id] });
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel";
      toast.error(msg);
    } finally {
      setCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell role="driver" eyebrow="Booking" title="Loading…">
        <div className="max-w-lg space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (error || !booking) {
    return (
      <AppShell role="driver" eyebrow="Booking" title="Not Found">
        <div className="max-w-lg">
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
            <AlertCircle className="size-7 mx-auto text-destructive" />
            <p className="font-semibold text-destructive">Booking not found</p>
            <p className="text-xs text-muted-foreground">
              {error instanceof Error ? error.message : "This booking does not exist or belongs to another driver."}
            </p>
            <Button variant="outline" onClick={() => navigate({ to: "/driver/bookings" })}>
              Back to Bookings
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const cfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG["pending"];
  const StatusIcon = cfg.icon;
  const now = new Date();
  const isFuture = new Date(booking.start_time) > now;
  const canCancel = isFuture && ["confirmed", "pending"].includes(booking.status);

  return (
    <AppShell role="driver" eyebrow="Your Trips" title="Booking Details">
      <div className="max-w-lg space-y-6 pb-10">
        <button
          type="button"
          onClick={() => navigate({ to: "/driver/bookings" })}
          className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-medium"
        >
          <ArrowLeft className="size-3.5" /> Back to Bookings
        </button>

        {/* Status Banner */}
        <div className={`rounded-xl p-5 flex items-center gap-3 ${
          booking.status === "confirmed"
            ? "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800"
            : booking.status === "cancelled" || booking.status === "expired"
              ? "bg-secondary border border-border"
              : "bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800"
        }`}>
          <StatusIcon className={`size-7 ${cfg.className}`} />
          <div>
            <p className={`font-bold text-base ${cfg.className}`}>{cfg.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Booking ID:{" "}
              <button
                type="button"
                className="font-mono hover:underline"
                onClick={() => {
                  navigator.clipboard?.writeText(booking.id);
                  toast.success("Booking ID copied");
                }}
                title="Click to copy"
              >
                {booking.id.slice(0, 8).toUpperCase()}
                <Copy className="size-2.5 inline ml-1 opacity-60" />
              </button>
            </p>
          </div>
        </div>

        {/* Details Card */}
        <Card className="p-5 border-border bg-card">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Parking Space
          </h3>
          <p className="font-semibold text-foreground">{booking.parking_title}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
            <MapPin className="size-3" />
            {booking.parking_address}, {booking.parking_area}, {booking.parking_city},{" "}
            {booking.parking_state} — {booking.parking_pincode}
          </p>

          <div className="mt-4 space-y-0">
            <DetailRow label="Slot" value={
              <span className="flex items-center gap-1">
                <Car className="size-3" />
                {booking.slot_number} ({booking.slot_type.replace("_", " ")} · {booking.vehicle_type})
              </span>
            } />
            <DetailRow label="Date" value={formatDate(booking.start_time)} />
            <DetailRow label="Start" value={
              <span className="flex items-center gap-1">
                <Clock className="size-3" /> {formatTime(booking.start_time)}
              </span>
            } />
            <DetailRow label="End" value={formatTime(booking.end_time)} />
            <DetailRow label="Duration" value={`${booking.duration_minutes} minutes`} />
            <DetailRow label="Rate" value={`₹${booking.price_per_hour}/hr`} />
          </div>

          <div className="border-t-2 border-border mt-2 pt-3 flex justify-between items-center">
            <span className="font-semibold text-sm">Total Amount</span>
            <span className="text-xl font-extrabold text-primary flex items-center gap-0.5">
              <IndianRupee className="size-4" />{booking.total_amount}
            </span>
          </div>
        </Card>

        {/* Payment note */}
        <div className="rounded-lg border border-amber-500/25 bg-amber-50 dark:bg-amber-950/20 p-3 text-xs text-amber-700 dark:text-amber-400">
          💳 <strong>Payment integration coming soon.</strong> No payment was charged for this booking.
        </div>

        {/* Actions */}
        {canCancel && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/20"
                disabled={cancelling}
              >
                {cancelling ? (
                  <><Loader2 className="size-4 animate-spin mr-2" /> Cancelling…</>
                ) : (
                  "Cancel This Booking"
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel Booking?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will cancel your reservation at <strong>{booking.parking_title}</strong> on{" "}
                  {formatDate(booking.start_time)}. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep Booking</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleCancel}
                  className="bg-rose-600 hover:bg-rose-700 text-white"
                >
                  Yes, Cancel
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        <Button asChild variant="outline" className="w-full">
          <Link to="/driver/explore">Explore More Parking</Link>
        </Button>
      </div>
    </AppShell>
  );
}
