import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DAY_NAMES, type ParkingFormData } from "@/lib/parking.types";
import {
  Building2,
  MapPin,
  Car,
  IndianRupee,
  Sparkles,
  ShieldCheck,
  Clock,
  Images,
  Edit2,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";

interface StepProps {
  formData: ParkingFormData;
  goToStep: (stepIndex: number) => void;
  errors?: Record<string, string>;
}

export function StepReview({ formData, goToStep }: StepProps) {
  const primaryPhoto = formData.images.find((img) => img.is_primary) || formData.images[0];

  // Slot breakdown by vehicle type
  const vehicleCounts = formData.slots.reduce(
    (acc, slot) => {
      acc[slot.vehicle_type] = (acc[slot.vehicle_type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Review & Submit</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Please review your parking space details before saving as draft or publishing for
          verification.
        </p>
      </div>

      {/* Verification notice banner */}
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 flex items-start gap-3">
        <ShieldCheck className="size-5 text-primary shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-semibold text-foreground">Verification Process</p>
          <p className="text-muted-foreground leading-relaxed">
            When you select <strong>Publish Listing</strong>, your submission will be set to{" "}
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              Pending Verification
            </span>
            . Our NIRUTHAM admin team verifies details and safety standards before marking it active
            for public bookings.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Basic Details */}
        <Card className="p-5 border-border space-y-3 relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Basic Information</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep(0)}
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="size-3" /> Edit
            </Button>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <span className="text-muted-foreground">Name: </span>
              <span className="font-semibold text-foreground text-sm">{formData.title || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Property Type: </span>
              <span className="capitalize font-medium text-foreground">
                {formData.parking_type}
              </span>
            </div>
            <div className="pt-1">
              <span className="text-muted-foreground block mb-0.5">Description:</span>
              <p className="text-muted-foreground text-xs leading-relaxed line-clamp-3 bg-secondary/50 p-2 rounded">
                {formData.description || "—"}
              </p>
            </div>
          </div>
        </Card>

        {/* 2. Location */}
        <Card className="p-5 border-border space-y-3 relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Location</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep(1)}
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="size-3" /> Edit
            </Button>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <span className="text-muted-foreground">Address: </span>
              <span className="font-medium text-foreground">{formData.address || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Area / Locality: </span>
              <span className="font-medium text-foreground">{formData.area || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">City & State: </span>
              <span className="font-medium text-foreground">
                {formData.city}, {formData.state}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Pincode: </span>
              <span className="font-mono font-medium text-foreground">
                {formData.pincode || "—"}
              </span>
            </div>
            {(formData.latitude !== null || formData.longitude !== null) && (
              <div className="text-[11px] text-muted-foreground pt-1">
                GPS: {formData.latitude ?? "—"}, {formData.longitude ?? "—"}
              </div>
            )}
          </div>
        </Card>

        {/* 3. Capacity & Slots */}
        <Card className="p-5 border-border space-y-3 relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Car className="size-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Capacity & Slots</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep(2)}
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="size-3" /> Edit
            </Button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-foreground">{formData.slots.length}</span>
              <span className="text-muted-foreground">total parking slots</span>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {Object.entries(vehicleCounts).map(([type, count]) => (
                <Badge key={type} variant="secondary" className="capitalize text-xs">
                  {type}: {count}
                </Badge>
              ))}
            </div>

            {formData.slots.length > 0 && (
              <p className="text-[11px] text-muted-foreground">
                Slots:{" "}
                {formData.slots
                  .slice(0, 6)
                  .map((s) => s.slot_number)
                  .join(", ")}
                {formData.slots.length > 6 ? ` +${formData.slots.length - 6} more` : ""}
              </p>
            )}
          </div>
        </Card>

        {/* 4. Pricing */}
        <Card className="p-5 border-border space-y-3 relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IndianRupee className="size-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Pricing</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep(3)}
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="size-3" /> Edit
            </Button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-foreground">₹{formData.price_per_hour}</span>
              <span className="text-muted-foreground">/ hour</span>
            </div>

            {formData.price_per_day ? (
              <div className="text-muted-foreground">
                Daily max rate:{" "}
                <strong className="text-foreground">₹{formData.price_per_day}</strong> / day
              </div>
            ) : (
              <div className="text-muted-foreground">
                Daily rate: Not set (standard hourly applies)
              </div>
            )}

            {(formData.peak_hour_rate || formData.weekend_rate) && (
              <div className="pt-1 flex flex-wrap gap-2 text-[11px]">
                {formData.peak_hour_rate && (
                  <span className="bg-secondary px-2 py-0.5 rounded">
                    Peak: ₹{formData.peak_hour_rate}/hr
                  </span>
                )}
                {formData.weekend_rate && (
                  <span className="bg-secondary px-2 py-0.5 rounded">
                    Weekend: ₹{formData.weekend_rate}/hr
                  </span>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Photos Preview */}
      <Card className="p-5 border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Images className="size-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">
              Photos ({formData.images.length})
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => goToStep(6)}
            className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
          >
            <Edit2 className="size-3" /> Edit
          </Button>
        </div>

        {formData.images.length === 0 ? (
          <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <AlertCircle className="size-4" /> No photos uploaded. At least 1 photo is required
            before publishing.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {formData.images.map((img, idx) => (
              <div
                key={idx}
                className="aspect-4/3 rounded-md overflow-hidden bg-muted relative border"
              >
                <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                {img.is_primary && (
                  <span className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded">
                    Primary
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Amenities & Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-5 border-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">
                Amenities ({formData.amenities.length})
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep(4)}
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="size-3" /> Edit
            </Button>
          </div>

          {formData.amenities.length === 0 ? (
            <p className="text-xs text-muted-foreground">No amenities selected.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {formData.amenities.map((item) => (
                <Badge key={item} variant="secondary" className="text-xs font-normal">
                  ✓ {item}
                </Badge>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 border-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">
                Rules ({formData.rules.length})
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep(5)}
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="size-3" /> Edit
            </Button>
          </div>

          {formData.rules.length === 0 ? (
            <p className="text-xs text-muted-foreground">No specific rules set.</p>
          ) : (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {formData.rules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-primary font-bold">•</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Operating Hours Summary */}
      <Card className="p-5 border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">Operating Schedule</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => goToStep(7)}
            className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
          >
            <Edit2 className="size-3" /> Edit
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {formData.availability.map((day) => (
            <div key={day.day_of_week} className="p-2.5 rounded border bg-card text-center text-xs">
              <span className="font-semibold block text-foreground">
                {DAY_NAMES[day.day_of_week].slice(0, 3)}
              </span>
              {day.is_open ? (
                <span className="text-[11px] text-muted-foreground mt-1 block">
                  {day.open_time.slice(0, 5)} - {day.close_time.slice(0, 5)}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-destructive mt-1 block">
                  Closed
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
