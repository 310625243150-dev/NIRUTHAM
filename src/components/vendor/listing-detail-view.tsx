import React, { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ListingStatusBadge, VerificationBadge } from "./status-badge";
import { toggleParkingStatus, deleteParkingListing } from "@/lib/parking.functions";
import { DAY_NAMES, type VendorParkingListing } from "@/lib/parking.types";
import {
  MapPin,
  Clock,
  Edit,
  Trash2,
  Power,
  ArrowLeft,
  Shield,
  Sparkles,
  Camera,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

interface ListingDetailProps {
  location: VendorParkingListing;
  onRefresh?: () => void;
}

export function ListingDetailView({ location, onRefresh }: ListingDetailProps) {
  const navigate = useNavigate();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const images = location.parking_images || [];
  const slots = location.parking_slots || [];
  const amenities = location.parking_amenities || [];
  const rules = location.parking_rules || [];
  const availability = location.parking_availability || [];

  const isActive = location.status === "active";

  const handleToggleActive = async () => {
    setIsToggling(true);
    try {
      const res = await toggleParkingStatus({
        data: {
          id: location.id,
          active: !isActive,
        },
      });
      if (res?.success) {
        toast.success(!isActive ? "Listing activated" : "Listing deactivated");
        onRefresh?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
    } finally {
      setIsToggling(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteParkingListing({
        data: { id: location.id },
      });
      if (res?.success) {
        toast.success("Parking space deleted successfully");
        setShowDeleteDialog(false);
        navigate({ to: "/vendor/parking" });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete listing";
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <button
            type="button"
            onClick={() => navigate({ to: "/vendor/parking" })}
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-1.5 font-medium"
          >
            <ArrowLeft className="size-3.5" /> Back to My Parking Spaces
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{location.title}</h1>
            <ListingStatusBadge status={location.status} />
            <VerificationBadge status={location.verification_status} />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleActive}
            disabled={isToggling}
            className="gap-1.5"
          >
            <Power className="size-3.5" />
            {isActive ? "Deactivate" : "Activate"}
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={() => navigate({ to: `/vendor/parking/${location.id}/edit` })}
            className="gap-1.5"
          >
            <Edit className="size-3.5" /> Edit Space
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowDeleteDialog(true)}
            className="text-destructive hover:bg-destructive/10 size-8"
            title="Delete Space"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      {/* Verification Notice Banner */}
      {location.verification_status === "pending" && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
          <Clock className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              Listing is Under Review
            </p>
            <p className="text-amber-700 dark:text-amber-400 leading-relaxed">
              Your parking listing has been submitted for verification. Drivers will be able to
              discover and book this space once approved by our verification team.
            </p>
          </div>
        </div>
      )}

      {location.verification_status === "rejected" && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-3">
          <AlertCircle className="size-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-semibold text-rose-800 dark:text-rose-300">Verification Declined</p>
            <p className="text-rose-700 dark:text-rose-400 leading-relaxed">
              {location.rejection_reason ||
                "This listing could not be approved. Please edit the details, check your photos and location, and re-submit."}
            </p>
          </div>
        </div>
      )}

      {/* Main Grid: Gallery & Key Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Photos Gallery (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          <div className="aspect-16/9 rounded-xl overflow-hidden bg-muted border border-border relative">
            {images.length > 0 ? (
              <img
                src={images[activePhotoIdx]?.image_url || images[0]?.image_url}
                alt={location.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-secondary/60 text-muted-foreground">
                <Camera className="size-10 mb-2 opacity-50" />
                <p className="text-xs">No photos uploaded</p>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  className={`aspect-4/3 rounded-md overflow-hidden border transition-all ${
                    activePhotoIdx === idx
                      ? "ring-2 ring-primary border-primary"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Pricing & Quick Stats Card */}
        <div className="space-y-4">
          <Card className="p-5 border-border bg-card space-y-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Rate Card
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-3xl font-extrabold text-foreground">
                  ₹{location.price_per_hour}
                </span>
                <span className="text-sm text-muted-foreground font-medium">/ hour</span>
              </div>
              {location.price_per_day && (
                <p className="text-xs text-muted-foreground mt-1">
                  Daily cap: <strong className="text-foreground">₹{location.price_per_day}</strong>{" "}
                  / 24h
                </p>
              )}
            </div>

            <div className="border-t border-border pt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Property Type</span>
                <span className="capitalize font-medium text-foreground">
                  {location.parking_type}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Slots</span>
                <span className="font-semibold text-foreground">{slots.length} slots</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <ListingStatusBadge status={location.status} />
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <Button
                variant="hero"
                className="w-full gap-2"
                onClick={() => navigate({ to: `/vendor/parking/${location.id}/edit` })}
              >
                <Edit className="size-4" /> Manage Full Listing
              </Button>
            </div>
          </Card>

          {/* Location Summary Card */}
          <Card className="p-4 border-border bg-card space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <MapPin className="size-4 text-primary" /> Location Address
            </div>
            <p className="text-muted-foreground leading-relaxed pl-5">
              {location.address}, {location.area}, {location.city}, {location.state} -{" "}
              {location.pincode}
            </p>
          </Card>
        </div>
      </div>

      {/* Deep Dive Tabs: Description, Slots, Amenities, Rules, Availability */}
      <Tabs defaultValue="overview" className="w-full space-y-4">
        <TabsList className="grid grid-cols-4 w-full max-w-xl">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="slots">Slots ({slots.length})</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="rules">Rules & Amenities</TabsTrigger>
        </TabsList>

        {/* 1. Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <Card className="p-6 border-border bg-card space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1.5">Description</h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {location.description}
              </p>
            </div>
          </Card>
        </TabsContent>

        {/* 2. Slots Tab */}
        <TabsContent value="slots" className="space-y-4">
          <Card className="p-6 border-border bg-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Configured Parking Slots ({slots.length})
              </h3>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate({ to: `/vendor/parking/${location.id}/edit` })}
                className="text-xs h-8"
              >
                + Add / Edit Slots
              </Button>
            </div>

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
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* 3. Schedule Tab */}
        <TabsContent value="schedule" className="space-y-4">
          <Card className="p-6 border-border bg-card space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Weekly Operating Hours</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {availability.map((day) => (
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
          </Card>
        </TabsContent>

        {/* 4. Rules & Amenities Tab */}
        <TabsContent value="rules" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6 border-border bg-card space-y-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="size-4 text-primary" /> Amenities & Conveniences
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
                <Shield className="size-4 text-primary" /> Parking Rules & Policies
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

      {/* Delete Confirmation Alert */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Parking Space</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete <strong>{location.title}</strong>? All
              slots, photos, and availability schedules will be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
