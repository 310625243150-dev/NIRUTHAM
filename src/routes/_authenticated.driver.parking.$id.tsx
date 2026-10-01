import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useCallback } from "react";
import {
  ArrowLeft,
  MapPin,
  Car,
  IndianRupee,
  ShieldCheck,
  Camera,
  Sparkles,
  Shield,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  X,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { getPublicParkingListingById } from "@/lib/driver.parking.functions";
import { getSlotAvailability, createBooking } from "@/lib/driver.booking.functions";
import type { SlotAvailabilityResult } from "@/lib/driver.booking.functions";
import { DAY_NAMES } from "@/lib/parking.types";

export const Route = createFileRoute("/_authenticated/driver/parking/$id")({
  head: () => ({
    meta: [
      { title: "Parking Details — NIRUTHAM" },
      { name: "description", content: "View parking space details and book a slot." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverParkingDetailPage,
});

const PARKING_TYPE_LABELS: Record<string, string> = {
  private: "Private",
  residential: "Residential",
  commercial: "Commercial",
  office: "Office",
  mall: "Mall",
  roadside: "Roadside",
  other: "Other",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toISOLocal(date: string, time: string): string {
  // Build a UTC ISO string from a local date (YYYY-MM-DD) + time (HH:mm)
  // We treat input as IST (UTC+5:30)
  return `${date}T${time}:00+05:30`;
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

function addMinutes(isoStr: string, minutes: number): string {
  const d = new Date(isoStr);
  d.setMinutes(d.getMinutes() + minutes);
  return d.toISOString();
}

function calcDurationMinutes(startIso: string, endIso: string): number {
  return Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000);
}

function calcTotal(pricePerHour: number, durationMin: number): number {
  return Math.round(pricePerHour * (durationMin / 60) * 100) / 100;
}

// ─── Booking Flow Steps ───────────────────────────────────────────────────────

type BookingStep = "datetime" | "slot" | "confirm" | "success";

interface BookingState {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationHours: number; // 1-12
  selectedSlotId: string | null;
}

const DURATION_OPTIONS = [
  { label: "30 min", hours: 0.5 },
  { label: "1 hr", hours: 1 },
  { label: "2 hrs", hours: 2 },
  { label: "3 hrs", hours: 3 },
  { label: "4 hrs", hours: 4 },
  { label: "6 hrs", hours: 6 },
  { label: "8 hrs", hours: 8 },
  { label: "12 hrs", hours: 12 },
];

// ─── Booking Modal ────────────────────────────────────────────────────────────

function BookingModal({
  open,
  onClose,
  listing,
}: {
  open: boolean;
  onClose: () => void;
  listing: {
    id: string;
    title: string;
    area: string;
    city: string;
    price_per_hour: number;
    availability: Array<{
      day_of_week: number;
      is_open: boolean;
      open_time: string;
      close_time: string;
    }>;
  };
}) {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const nowTime = (() => {
    const d = new Date();
    d.setMinutes(Math.ceil(d.getMinutes() / 30) * 30, 0, 0);
    return d.toTimeString().slice(0, 5);
  })();

  const [step, setStep] = useState<BookingStep>("datetime");
  const [booking, setBooking] = useState<BookingState>({
    date: today,
    startTime: nowTime,
    durationHours: 2,
    selectedSlotId: null,
  });
  const [isBooking, setIsBooking] = useState(false);
  const [confirmationData, setConfirmationData] = useState<{
    id: string;
    total_amount: number;
    start_time: string;
    end_time: string;
    duration_minutes: number;
  } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const startIso = toISOLocal(booking.date, booking.startTime);
  const durationMin = Math.round(booking.durationHours * 60);
  const endIso = addMinutes(startIso, durationMin);
  const estimatedTotal = calcTotal(listing.price_per_hour, durationMin);

  // Validate date/time
  const dateTimeValid = useMemo(() => {
    const start = new Date(startIso);
    const now = new Date();
    return start > now;
  }, [startIso]);

  // Availability check query (runs when entering slot selection step)
  const {
    data: slotData,
    isLoading: slotsLoading,
    error: slotsError,
    refetch: refetchSlots,
  } = useQuery({
    queryKey: ["slot-availability", listing.id, startIso, endIso],
    queryFn: () =>
      getSlotAvailability({
        data: {
          parkingLocationId: listing.id,
          startTime: startIso,
          endTime: endIso,
        },
      }),
    enabled: step === "slot" && dateTimeValid,
  });

  const handleDateTimeNext = () => {
    setValidationError(null);
    if (!dateTimeValid) {
      setValidationError("Please select a future date and time.");
      return;
    }
    setBooking((b) => ({ ...b, selectedSlotId: null }));
    setStep("slot");
  };

  const handleSlotNext = () => {
    if (!booking.selectedSlotId) {
      setValidationError("Please select a slot.");
      return;
    }
    setValidationError(null);
    setStep("confirm");
  };

  const handleConfirm = async () => {
    if (!booking.selectedSlotId) return;
    setIsBooking(true);
    try {
      const result = await createBooking({
        data: {
          parkingLocationId: listing.id,
          parkingSlotId: booking.selectedSlotId,
          startTime: startIso,
          endTime: endIso,
        },
      });
      setConfirmationData(result);
      setStep("success");
      // Invalidate driver bookings cache
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["public-parking-listings"] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create booking";
      if (msg.includes("SLOT_UNAVAILABLE") || msg.includes("already booked")) {
        toast.error("This slot was just taken by another driver. Please choose a different slot or time.");
        setStep("slot");
        refetchSlots();
      } else {
        toast.error(msg);
      }
    } finally {
      setIsBooking(false);
    }
  };

  const handleClose = () => {
    setStep("datetime");
    setBooking({ date: today, startTime: nowTime, durationHours: 2, selectedSlotId: null });
    setValidationError(null);
    setConfirmationData(null);
    onClose();
  };

  const selectedSlot = slotData?.find((s) => s.slot_id === booking.selectedSlotId);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className="max-w-md w-full">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Car className="size-5 text-primary" />
            {step === "success" ? "Booking Confirmed!" : "Book Parking"}
          </DialogTitle>
        </DialogHeader>

        {/* ── Step 1: Date & Time ── */}
        {step === "datetime" && (
          <div className="space-y-5 py-1">
            <div className="text-xs text-muted-foreground pb-1 border-b border-border">
              <span className="font-semibold text-foreground">{listing.title}</span>
              {" — "}{listing.area}, {listing.city}
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  <Calendar className="size-3.5 inline mr-1" /> Date
                </label>
                <input
                  type="date"
                  min={today}
                  value={booking.date}
                  onChange={(e) => setBooking((b) => ({ ...b, date: e.target.value }))}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  <Clock className="size-3.5 inline mr-1" /> Start Time
                </label>
                <input
                  type="time"
                  step="1800"
                  value={booking.startTime}
                  onChange={(e) => setBooking((b) => ({ ...b, startTime: e.target.value }))}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  Duration
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.hours}
                      type="button"
                      onClick={() => setBooking((b) => ({ ...b, durationHours: opt.hours }))}
                      className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                        booking.durationHours === opt.hours
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-primary/50 text-muted-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Preview */}
            <div className="rounded-lg bg-secondary/60 border border-border p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">End time</span>
                <span className="font-medium">{formatTime(endIso)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rate</span>
                <span className="font-medium">₹{listing.price_per_hour}/hr</span>
              </div>
              <div className="flex justify-between font-semibold text-sm">
                <span>Estimated Total</span>
                <span className="text-primary">₹{estimatedTotal}</span>
              </div>
            </div>

            {validationError && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="size-3.5" /> {validationError}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <Button variant="outline" size="sm" className="flex-1" onClick={handleClose}>
                Cancel
              </Button>
              <Button size="sm" className="flex-1 gap-1" onClick={handleDateTimeNext}>
                Next <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 2: Slot Selection ── */}
        {step === "slot" && (
          <div className="space-y-4 py-1">
            <div className="text-xs text-muted-foreground border-b border-border pb-2">
              {formatDate(startIso)} · {formatTime(startIso)} – {formatTime(endIso)} · {durationMin} min
            </div>

            <div>
              <p className="text-xs font-semibold text-foreground mb-2">Select a Slot</p>
              {slotsLoading && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-4">
                  <Loader2 className="size-4 animate-spin" /> Checking availability…
                </div>
              )}
              {slotsError && (
                <p className="text-xs text-destructive py-2">
                  Could not load slots. Please try again.
                </p>
              )}
              {slotData && slotData.length === 0 && (
                <p className="text-xs text-muted-foreground py-2">
                  No slots configured for this parking location.
                </p>
              )}
              {slotData && slotData.length > 0 && (
                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {slotData.map((slot: SlotAvailabilityResult) => (
                    <button
                      key={slot.slot_id}
                      type="button"
                      disabled={!slot.is_available}
                      onClick={() => {
                        if (slot.is_available) {
                          setBooking((b) => ({ ...b, selectedSlotId: slot.slot_id }));
                          setValidationError(null);
                        }
                      }}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        !slot.is_available
                          ? "opacity-50 cursor-not-allowed border-border bg-muted/30"
                          : booking.selectedSlotId === slot.slot_id
                            ? "border-primary bg-primary/10"
                            : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="font-bold text-sm text-foreground">{slot.slot_number}</div>
                      <div className="text-[10px] text-muted-foreground capitalize mt-0.5">
                        {slot.vehicle_type} · {slot.slot_type.replace("_", " ")}
                      </div>
                      <div
                        className={`text-[10px] font-semibold mt-1 ${
                          slot.is_available ? "text-emerald-600" : "text-rose-500"
                        }`}
                      >
                        {slot.is_available ? "Available" : "Unavailable"}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {validationError && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="size-3.5" /> {validationError}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setStep("datetime")}>
                Back
              </Button>
              <Button size="sm" className="flex-1 gap-1" onClick={handleSlotNext} disabled={slotsLoading}>
                Next <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 3: Confirm ── */}
        {step === "confirm" && (
          <div className="space-y-4 py-1">
            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Parking</span>
                <span className="font-semibold text-right max-w-[60%] truncate">{listing.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Slot</span>
                <span className="font-semibold">{selectedSlot?.slot_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span className="font-semibold">{formatDate(startIso)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Start</span>
                <span className="font-semibold">{formatTime(startIso)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">End</span>
                <span className="font-semibold">{formatTime(endIso)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-semibold">{durationMin} min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rate</span>
                <span className="font-semibold">₹{listing.price_per_hour}/hr</span>
              </div>
              <div className="border-t border-border pt-3 flex justify-between text-base font-bold">
                <span>Total Amount</span>
                <span className="text-primary">₹{estimatedTotal}</span>
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/25 bg-amber-50 dark:bg-amber-950/20 p-3 text-xs text-amber-700 dark:text-amber-400">
              ⚠️ <strong>No payment required yet.</strong> This booking will be confirmed immediately. Payment integration is coming soon.
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setStep("slot")} disabled={isBooking}>
                Back
              </Button>
              <Button
                size="sm"
                className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={handleConfirm}
                disabled={isBooking}
              >
                {isBooking ? (
                  <><Loader2 className="size-4 animate-spin" /> Booking…</>
                ) : (
                  <><CheckCircle2 className="size-4" /> Confirm Booking</>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 4: Success ── */}
        {step === "success" && confirmationData && (
          <div className="space-y-5 py-1 text-center">
            <div className="size-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center">
              <CheckCircle2 className="size-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="font-bold text-lg text-foreground">Booking Confirmed!</p>
              <p className="text-xs text-muted-foreground mt-1">
                Your slot has been reserved. No payment needed right now.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2 text-sm text-left">
              <div className="flex justify-between">
                <span className="text-muted-foreground text-xs">Booking ID</span>
                <span className="font-mono text-xs text-foreground">{confirmationData.id.slice(0, 8).toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground text-xs">Parking</span>
                <span className="font-semibold text-xs text-right max-w-[55%] truncate">{listing.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground text-xs">Start</span>
                <span className="font-semibold text-xs">{formatTime(confirmationData.start_time)} · {formatDate(confirmationData.start_time)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground text-xs">Duration</span>
                <span className="font-semibold text-xs">{confirmationData.duration_minutes} min</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="font-semibold text-xs">Total</span>
                <span className="font-bold text-primary">₹{confirmationData.total_amount}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={handleClose}>
                Close
              </Button>
              <Button asChild size="sm" className="flex-1">
                <Link to="/driver/bookings">View My Bookings</Link>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function DriverParkingDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [bookingOpen, setBookingOpen] = useState(false);

  const { data: listing, isLoading, error } = useQuery({
    queryKey: ["public-parking-detail", id],
    queryFn: () => getPublicParkingListingById({ data: { id } }),
  });

  if (isLoading) {
    return (
      <AppShell role="driver" eyebrow="Parking Space" title="Loading…">
        <div className="max-w-5xl space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Skeleton className="aspect-video rounded-xl" />
            </div>
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (error || !listing) {
    return (
      <AppShell role="driver" eyebrow="Parking Space" title="Not Found">
        <div className="max-w-5xl">
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
            <AlertCircle className="size-8 mx-auto text-destructive" />
            <p className="font-semibold text-destructive">Parking space not found</p>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "This space may no longer be available."}
            </p>
            <Button variant="outline" onClick={() => navigate({ to: "/driver/explore" })}>
              Back to Explore
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const images = listing.images || [];
  const slots = listing.slots || [];
  const amenities = listing.amenities || [];
  const rules = listing.rules || [];
  const availability = [...(listing.availability || [])].sort(
    (a, b) => [1, 2, 3, 4, 5, 6, 0].indexOf(a.day_of_week) - [1, 2, 3, 4, 5, 6, 0].indexOf(b.day_of_week),
  );
  const availableSlots = slots.filter((s) => s.status === "available").length;

  return (
    <AppShell role="driver" eyebrow="Parking Space" title={listing.title}>
      <div className="max-w-5xl space-y-6 pb-12">
        {/* Breadcrumb */}
        <div>
          <button
            type="button"
            onClick={() => navigate({ to: "/driver/explore" })}
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-2 font-medium"
          >
            <ArrowLeft className="size-3.5" /> Back to Explore
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{listing.title}</h1>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="size-3" /> Verified
            </span>
            <Badge variant="secondary" className="text-xs capitalize">
              {PARKING_TYPE_LABELS[listing.parking_type] ?? listing.parking_type}
            </Badge>
          </div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
            <MapPin className="size-3.5" />
            {listing.address}, {listing.area}, {listing.city}, {listing.state} — {listing.pincode}
          </p>
        </div>

        {/* Gallery + Key Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Photos */}
          <div className="lg:col-span-2 space-y-3">
            <div className="aspect-video rounded-xl overflow-hidden bg-muted border border-border">
              {images.length > 0 ? (
                <img
                  src={images[activePhotoIdx]?.image_url ?? images[0]?.image_url}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/50">
                  <Camera className="size-10 mb-2" />
                  <p className="text-xs">No photos available</p>
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`aspect-square rounded-md overflow-hidden border transition-all ${
                      activePhotoIdx === idx
                        ? "ring-2 ring-primary border-primary"
                        : "opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-4">
            <Card className="p-5 border-border bg-card space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pricing</span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <IndianRupee className="size-4 text-foreground" />
                  <span className="text-3xl font-extrabold text-foreground">{listing.price_per_hour}</span>
                  <span className="text-sm text-muted-foreground">/ hour</span>
                </div>
                {listing.price_per_day && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Day cap: <strong className="text-foreground">₹{listing.price_per_day}</strong> / 24h
                  </p>
                )}
                {listing.peak_hour_rate && (
                  <p className="text-xs text-muted-foreground">
                    Peak: <strong className="text-foreground">₹{listing.peak_hour_rate}</strong>/hr
                  </p>
                )}
              </div>

              <div className="border-t border-border pt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="capitalize font-medium">{PARKING_TYPE_LABELS[listing.parking_type] ?? listing.parking_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Slots</span>
                  <span className="font-semibold">{listing.total_slots}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Available Now</span>
                  <span className={`font-semibold ${availableSlots > 0 ? "text-emerald-600" : "text-rose-500"}`}>
                    {availableSlots > 0 ? `${availableSlots} slots` : "Full"}
                  </span>
                </div>
              </div>

              {/* REAL Book Now button */}
              <div className="border-t border-border pt-3">
                <Button
                  className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => setBookingOpen(true)}
                >
                  <Car className="size-4" /> Book Now
                </Button>
              </div>
            </Card>

            <Card className="p-4 border-border bg-card text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <MapPin className="size-4 text-primary" /> Location
              </div>
              <p className="text-muted-foreground leading-relaxed pl-5">
                {listing.address}, {listing.area}, {listing.city}, {listing.state} — {listing.pincode}
              </p>
            </Card>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="info" className="w-full space-y-4">
          <TabsList className="grid grid-cols-4 w-full max-w-xl">
            <TabsTrigger value="info">Overview</TabsTrigger>
            <TabsTrigger value="slots">Slots ({slots.length})</TabsTrigger>
            <TabsTrigger value="schedule">Hours</TabsTrigger>
            <TabsTrigger value="extras">Rules &amp; Amenities</TabsTrigger>
          </TabsList>

          <TabsContent value="info">
            <Card className="p-6 border-border bg-card">
              <h3 className="text-sm font-semibold text-foreground mb-2">About this space</h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            </Card>
          </TabsContent>

          <TabsContent value="slots">
            <Card className="p-6 border-border bg-card space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Parking Slots ({slots.length})</h3>
              {slots.length === 0 ? (
                <p className="text-xs text-muted-foreground">No slot information available.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`p-3 rounded-lg border text-center space-y-1.5 ${
                        slot.status === "available"
                          ? "border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20"
                          : "border-border bg-muted/50 opacity-60"
                      }`}
                    >
                      <span className="font-bold text-base text-foreground block">{slot.slot_number}</span>
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant="secondary" className="text-[10px] capitalize">{slot.vehicle_type}</Badge>
                        <span className="text-[10px] text-muted-foreground capitalize">{slot.slot_type.replace("_", " ")}</span>
                        <span className={`text-[10px] font-semibold capitalize ${slot.status === "available" ? "text-emerald-600" : "text-muted-foreground"}`}>
                          {slot.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="schedule">
            <Card className="p-6 border-border bg-card space-y-4">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Clock className="size-4 text-primary" /> Operating Hours
              </h3>
              {availability.length === 0 ? (
                <p className="text-xs text-muted-foreground">No operating hours configured.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {availability.map((day) => (
                    <div
                      key={day.day_of_week}
                      className={`p-3.5 rounded-lg border flex items-center justify-between ${
                        day.is_open ? "border-border bg-card" : "border-border/50 bg-muted/40 opacity-60"
                      }`}
                    >
                      <span className="font-semibold text-sm text-foreground">{DAY_NAMES[day.day_of_week]}</span>
                      {day.is_open ? (
                        <span className="text-xs text-muted-foreground font-medium">
                          {day.open_time.slice(0, 5)} – {day.close_time.slice(0, 5)}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-muted-foreground uppercase">Closed</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="extras">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6 border-border bg-card space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" /> Amenities
                </h3>
                {amenities.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No amenities listed.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {amenities.map((a) => (
                      <Badge key={a} variant="secondary" className="text-xs py-1 px-2.5">✓ {a}</Badge>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-6 border-border bg-card space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Shield className="size-4 text-primary" /> Rules &amp; Policies
                </h3>
                {rules.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No specific rules set.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {rules.map((r) => (
                      <li key={r.id} className="flex items-start gap-2">
                        <span className="text-primary font-bold">•</span>
                        <span>{r.rule}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Booking Modal */}
      <BookingModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        listing={{
          id: listing.id,
          title: listing.title,
          area: listing.area,
          city: listing.city,
          price_per_hour: listing.price_per_hour,
          availability: listing.availability,
        }}
      />
    </AppShell>
  );
}
