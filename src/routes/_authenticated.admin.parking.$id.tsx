import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Car,
  IndianRupee,
  Camera,
  Sparkles,
  Shield,
  User,
  CalendarDays,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  getAdminParkingListingById,
  adminVerifyParking,
} from "@/lib/admin.parking.functions";
import { DAY_NAMES } from "@/lib/parking.types";

export const Route = createFileRoute("/_authenticated/admin/parking/$id")({
  head: () => ({
    meta: [
      { title: "Review Listing — NIRUTHAM Admin" },
      { name: "description", content: "Admin parking listing review." },
    ],
  }),
  component: AdminParkingReviewPage,
});

function VerificationStatusBanner({
  status,
  verificationStatus,
  rejectionReason,
  reviewedAt,
}: {
  status: string;
  verificationStatus: string;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
}) {
  if (verificationStatus === "pending") {
    return (
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
        <Clock className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-semibold text-amber-800 dark:text-amber-300">Pending Verification</p>
          <p className="text-amber-700 dark:text-amber-400 leading-relaxed">
            This listing is awaiting admin review. Use the actions below to approve or reject it.
          </p>
        </div>
      </div>
    );
  }
  if (verificationStatus === "verified") {
    return (
      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
        <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-semibold text-emerald-800 dark:text-emerald-300">Listing Approved</p>
          <p className="text-emerald-700 dark:text-emerald-400 leading-relaxed">
            This listing is live and visible to drivers.
            {reviewedAt && ` Approved ${new Date(reviewedAt).toLocaleString("en-IN")}.`}
          </p>
        </div>
      </div>
    );
  }
  if (verificationStatus === "rejected") {
    return (
      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-3">
        <AlertCircle className="size-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-semibold text-rose-800 dark:text-rose-300">Listing Rejected</p>
          {rejectionReason && (
            <p className="text-rose-700 dark:text-rose-400 leading-relaxed">
              Reason: {rejectionReason}
            </p>
          )}
          {reviewedAt && (
            <p className="text-rose-600/70 dark:text-rose-500">
              Reviewed {new Date(reviewedAt).toLocaleString("en-IN")}
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
}

function AdminParkingReviewPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState<string | null>(null);
  const [isActing, setIsActing] = useState(false);

  const {
    data: listing,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-parking-listing", id],
    queryFn: () => getAdminParkingListingById({ data: { id } }),
  });

  const handleApprove = async () => {
    setIsActing(true);
    try {
      await adminVerifyParking({
        data: { listingId: id, action: "approve" },
      });
      toast.success("Listing approved! It is now live for drivers.");
      setShowApproveDialog(false);
      // Invalidate all admin caches
      await queryClient.invalidateQueries({ queryKey: ["admin-parking-listing", id] });
      await queryClient.invalidateQueries({ queryKey: ["admin-parking-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-parking-stats"] });
      await refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to approve listing";
      toast.error(msg);
    } finally {
      setIsActing(false);
    }
  };

  const handleReject = async () => {
    const reason = rejectionReason.trim();
    if (!reason) {
      setRejectionError("Please provide a rejection reason before submitting.");
      return;
    }
    if (reason.length < 10) {
      setRejectionError("Rejection reason must be at least 10 characters.");
      return;
    }
    setRejectionError(null);
    setIsActing(true);
    try {
      await adminVerifyParking({
        data: { listingId: id, action: "reject", rejectionReason: reason },
      });
      toast.success("Listing rejected. The vendor will see the reason.");
      setShowRejectDialog(false);
      setRejectionReason("");
      await queryClient.invalidateQueries({ queryKey: ["admin-parking-listing", id] });
      await queryClient.invalidateQueries({ queryKey: ["admin-parking-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-parking-stats"] });
      await refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reject listing";
      toast.error(msg);
    } finally {
      setIsActing(false);
    }
  };

  const isPending =
    listing?.status === "pending_verification" && listing?.verification_status === "pending";

  // ── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <AppShell role="admin" eyebrow="Platform operations" title="Review Listing">
        <div className="max-w-5xl space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="aspect-video rounded-xl" />
            </div>
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────
  if (error || !listing) {
    return (
      <AppShell role="admin" eyebrow="Platform operations" title="Review Listing">
        <div className="max-w-5xl">
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center space-y-3">
            <AlertCircle className="size-8 mx-auto text-destructive" />
            <p className="font-semibold text-destructive">Could not load listing</p>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Listing not found or access denied."}
            </p>
            <Button variant="outline" onClick={() => navigate({ to: "/admin/parking" })}>
              Back to Queue
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const images = listing.parking_images || [];
  const slots = listing.parking_slots || [];
  const amenities = listing.parking_amenities || [];
  const rules = listing.parking_rules || [];
  const availability = listing.parking_availability || [];
  const sortedAvailability = [...availability].sort((a, b) => {
    // Sort Sun(0) Mon(1)...Sat(6) → Mon–Sun
    const order = [1, 2, 3, 4, 5, 6, 0];
    return order.indexOf(a.day_of_week) - order.indexOf(b.day_of_week);
  });

  const submittedDate = listing.submitted_at
    ? new Date(listing.submitted_at).toLocaleString("en-IN")
    : "—";

  // ── Main ─────────────────────────────────────────────────────────────────
  return (
    <AppShell role="admin" eyebrow="Platform operations" title="Review Listing">
      <div className="max-w-5xl space-y-6 pb-12">
        {/* Breadcrumb */}
        <div>
          <button
            type="button"
            onClick={() => navigate({ to: "/admin/parking" })}
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-2 font-medium"
          >
            <ArrowLeft className="size-3.5" /> Back to Parking Queue
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{listing.title}</h1>
            <Badge
              variant="outline"
              className={
                listing.verification_status === "pending"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                  : listing.verification_status === "verified"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30"
              }
            >
              {listing.verification_status === "pending"
                ? "Pending Verification"
                : listing.verification_status === "verified"
                  ? "Verified"
                  : "Rejected"}
            </Badge>
          </div>
        </div>

        {/* Status Banner */}
        <VerificationStatusBanner
          status={listing.status}
          verificationStatus={listing.verification_status}
          rejectionReason={listing.rejection_reason}
          reviewedAt={listing.reviewed_at}
        />

        {/* Admin Actions (only for pending) */}
        {isPending && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-xl border border-border bg-card">
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">Admin Actions</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Submitted {submittedDate} · Review the listing below before deciding.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="destructive"
                size="sm"
                className="gap-2"
                onClick={() => {
                  setRejectionReason("");
                  setRejectionError(null);
                  setShowRejectDialog(true);
                }}
              >
                <XCircle className="size-4" />
                Reject Listing
              </Button>
              <Button
                variant="default"
                size="sm"
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => setShowApproveDialog(true)}
              >
                <CheckCircle2 className="size-4" />
                Approve Listing
              </Button>
            </div>
          </div>
        )}

        {/* Gallery + Key Highlights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Photos */}
          <div className="lg:col-span-2 space-y-3">
            <div className="aspect-video rounded-xl overflow-hidden bg-muted border border-border relative">
              {images.length > 0 ? (
                <img
                  src={images[activePhotoIdx]?.image_url || images[0]?.image_url}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-secondary/60 text-muted-foreground">
                  <Camera className="size-10 mb-2 opacity-40" />
                  <p className="text-xs">No photos uploaded</p>
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                {images.map((img, idx) => (
                  <button
                    key={idx}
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

          {/* Right Sidebar */}
          <div className="space-y-4">
            {/* Pricing */}
            <Card className="p-5 border-border bg-card space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Rate Card
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-foreground">
                  ₹{listing.price_per_hour}
                </span>
                <span className="text-sm text-muted-foreground font-medium">/ hour</span>
              </div>
              {listing.price_per_day && (
                <p className="text-xs text-muted-foreground">
                  Daily cap: <strong className="text-foreground">₹{listing.price_per_day}</strong>{" "}
                  / 24h
                </p>
              )}
              <div className="border-t border-border pt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="capitalize font-medium">{listing.parking_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Slots</span>
                  <span className="font-semibold">{listing.total_slots}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">State</span>
                  <span className="font-medium">{listing.state}</span>
                </div>
              </div>
            </Card>

            {/* Location */}
            <Card className="p-4 border-border bg-card space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <MapPin className="size-4 text-primary" /> Location
              </div>
              <p className="text-muted-foreground leading-relaxed pl-5">
                {listing.address}, {listing.area}, {listing.city}, {listing.state} —{" "}
                {listing.pincode}
              </p>
            </Card>

            {/* Vendor Info */}
            <Card className="p-4 border-border bg-card space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <User className="size-4 text-primary" /> Vendor Information
              </div>
              <div className="pl-5 space-y-1 text-muted-foreground">
                {listing.vendor_name && (
                  <p>
                    Name:{" "}
                    <span className="text-foreground font-medium">{listing.vendor_name}</span>
                  </p>
                )}
                {(listing as typeof listing & { vendor_phone?: string | null }).vendor_phone && (
                  <p>
                    Phone:{" "}
                    <span className="text-foreground">
                      {(listing as typeof listing & { vendor_phone?: string | null }).vendor_phone}
                    </span>
                  </p>
                )}
                {(listing as typeof listing & { vendor_city?: string | null }).vendor_city && (
                  <p>
                    City:{" "}
                    <span className="text-foreground">
                      {(listing as typeof listing & { vendor_city?: string | null }).vendor_city}
                    </span>
                  </p>
                )}
                <p>
                  Vendor ID:{" "}
                  <span className="font-mono text-[10px] text-foreground break-all">
                    {listing.owner_id}
                  </span>
                </p>
              </div>
            </Card>

            {/* Audit Info */}
            <Card className="p-4 border-border bg-card space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <CalendarDays className="size-4 text-primary" /> Submission Audit
              </div>
              <div className="pl-5 space-y-1 text-muted-foreground">
                <p>
                  Created:{" "}
                  <span className="text-foreground">
                    {new Date(listing.created_at).toLocaleDateString("en-IN")}
                  </span>
                </p>
                <p>
                  Submitted: <span className="text-foreground">{submittedDate}</span>
                </p>
                {listing.reviewed_at && (
                  <p>
                    Reviewed:{" "}
                    <span className="text-foreground">
                      {new Date(listing.reviewed_at).toLocaleString("en-IN")}
                    </span>
                  </p>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Deep Dive Tabs */}
        <Tabs defaultValue="info" className="w-full space-y-4">
          <TabsList className="grid grid-cols-4 w-full max-w-xl">
            <TabsTrigger value="info">Information</TabsTrigger>
            <TabsTrigger value="slots">Slots ({slots.length})</TabsTrigger>
            <TabsTrigger value="schedule">Schedule</TabsTrigger>
            <TabsTrigger value="extras">Rules & Amenities</TabsTrigger>
          </TabsList>

          {/* Information Tab */}
          <TabsContent value="info">
            <Card className="p-6 border-border bg-card space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-1.5">Description</h3>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </div>
              <div className="border-t border-border pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground block">Parking Type</span>
                  <span className="capitalize font-medium text-foreground">
                    {listing.parking_type}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Total Slots</span>
                  <span className="font-medium text-foreground">{listing.total_slots}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Price / Hour</span>
                  <span className="font-medium text-foreground">₹{listing.price_per_hour}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Price / Day</span>
                  <span className="font-medium text-foreground">
                    {listing.price_per_day ? `₹${listing.price_per_day}` : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Area</span>
                  <span className="font-medium text-foreground">{listing.area}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">City</span>
                  <span className="font-medium text-foreground">{listing.city}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">State</span>
                  <span className="font-medium text-foreground">{listing.state}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Pincode</span>
                  <span className="font-mono font-medium text-foreground">{listing.pincode}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Full Address</span>
                  <span className="font-medium text-foreground">{listing.address}</span>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Slots Tab */}
          <TabsContent value="slots">
            <Card className="p-6 border-border bg-card space-y-4">
              <h3 className="text-sm font-semibold text-foreground">
                Parking Slots ({slots.length})
              </h3>
              {slots.length === 0 ? (
                <p className="text-xs text-muted-foreground">No slots configured.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3 rounded-lg border border-border bg-card text-center space-y-1.5"
                    >
                      <span className="font-bold text-base text-foreground block">
                        {slot.slot_number}
                      </span>
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {slot.vehicle_type}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground capitalize">
                          {slot.slot_type.replace("_", " ")}
                        </span>
                        <span
                          className={`text-[10px] font-medium capitalize ${
                            slot.status === "available" ? "text-emerald-600" : "text-muted-foreground"
                          }`}
                        >
                          {slot.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Schedule Tab */}
          <TabsContent value="schedule">
            <Card className="p-6 border-border bg-card space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Weekly Operating Hours</h3>
              {sortedAvailability.length === 0 ? (
                <p className="text-xs text-muted-foreground">No availability configured.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {sortedAvailability.map((day) => (
                    <div
                      key={day.day_of_week}
                      className={`p-3.5 rounded-lg border flex items-center justify-between ${
                        day.is_open
                          ? "border-border bg-card"
                          : "border-border/50 bg-muted/40 opacity-70"
                      }`}
                    >
                      <span className="font-semibold text-sm text-foreground">
                        {DAY_NAMES[day.day_of_week]}
                      </span>
                      {day.is_open ? (
                        <span className="text-xs text-muted-foreground font-medium">
                          {day.open_time.slice(0, 5)} – {day.close_time.slice(0, 5)}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-muted-foreground uppercase">
                          Closed
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Rules & Amenities Tab */}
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
                      <Badge key={a.id} variant="secondary" className="text-xs py-1 px-2.5">
                        ✓ {a.amenity}
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-6 border-border bg-card space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Shield className="size-4 text-primary" /> Parking Rules
                </h3>
                {rules.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No specific rules set.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {[...rules]
                      .sort((a, b) => a.display_order - b.display_order)
                      .map((r) => (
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

        {/* Bottom admin actions (repeat for convenience) */}
        {isPending && (
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button
              variant="destructive"
              size="sm"
              className="gap-2"
              onClick={() => {
                setRejectionReason("");
                setRejectionError(null);
                setShowRejectDialog(true);
              }}
            >
              <XCircle className="size-4" />
              Reject Listing
            </Button>
            <Button
              variant="default"
              size="sm"
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => setShowApproveDialog(true)}
            >
              <CheckCircle2 className="size-4" />
              Approve Listing
            </Button>
          </div>
        )}
      </div>

      {/* ── Approve Dialog ──────────────────────────────────────────────────── */}
      <AlertDialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-5" />
              Approve Listing
            </AlertDialogTitle>
            <AlertDialogDescription>
              You are about to{" "}
              <strong className="text-emerald-700 dark:text-emerald-400">approve</strong>{" "}
              <strong>{listing.title}</strong>. This will set the listing to{" "}
              <code>active</code> / <code>verified</code>. Drivers will be able to discover and
              book this parking space immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isActing}>Cancel</AlertDialogCancel>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              disabled={isActing}
              onClick={handleApprove}
            >
              {isActing ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Approving…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" /> Confirm Approval
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Reject Dialog ───────────────────────────────────────────────────── */}
      <AlertDialog
        open={showRejectDialog}
        onOpenChange={(open) => {
          if (!isActing) setShowRejectDialog(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <XCircle className="size-5" />
              Reject Listing
            </AlertDialogTitle>
            <AlertDialogDescription>
              You are rejecting <strong>{listing.title}</strong>. The vendor will see the reason
              you provide below. This action sets the listing to{" "}
              <code>rejected</code> status.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="px-1 space-y-2">
            <label className="text-xs font-semibold text-foreground">
              Rejection Reason <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder="Explain why this listing cannot be approved (e.g., unclear photos, incorrect address, incomplete slot information)…"
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value);
                if (rejectionError) setRejectionError(null);
              }}
              rows={4}
              className={rejectionError ? "border-destructive" : ""}
              disabled={isActing}
            />
            {rejectionError && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="size-3" />
                {rejectionError}
              </p>
            )}
            <p className="text-[11px] text-muted-foreground">
              {rejectionReason.length} characters · minimum 10
            </p>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isActing}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              className="gap-2"
              disabled={isActing}
              onClick={handleReject}
            >
              {isActing ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Rejecting…
                </>
              ) : (
                <>
                  <XCircle className="size-4" /> Confirm Rejection
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
