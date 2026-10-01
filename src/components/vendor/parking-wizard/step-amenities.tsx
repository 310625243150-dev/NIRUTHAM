import React, { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PRESET_AMENITIES, type ParkingFormData } from "@/lib/parking.types";
import {
  Camera,
  Shield,
  Warehouse,
  Zap,
  Lightbulb,
  Accessibility,
  Key,
  Sparkles,
  Bath,
  Plus,
  X,
  Check,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

const AMENITY_ICONS: Record<string, LucideIcon> = {
  CCTV: Camera,
  "Security Guard": Shield,
  "Covered Parking": Warehouse,
  "EV Charging": Zap,
  "Good Lighting": Lightbulb,
  "Accessible Parking": Accessibility,
  Valet: Key,
  "Car Wash": Sparkles,
  Restroom: Bath,
};

export function StepAmenities({ formData, updateFormData }: StepProps) {
  const [customAmenity, setCustomAmenity] = useState("");

  const toggleAmenity = (amenity: string) => {
    const exists = formData.amenities.includes(amenity);
    if (exists) {
      updateFormData({ amenities: formData.amenities.filter((a) => a !== amenity) });
    } else {
      updateFormData({ amenities: [...formData.amenities, amenity] });
    }
  };

  const handleAddCustom = () => {
    const trimmed = customAmenity.trim();
    if (!trimmed) return;
    if (!formData.amenities.includes(trimmed)) {
      updateFormData({ amenities: [...formData.amenities, trimmed] });
    }
    setCustomAmenity("");
  };

  const customList = formData.amenities.filter(
    (a) => !PRESET_AMENITIES.includes(a as (typeof PRESET_AMENITIES)[number]),
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Amenities & Features
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Highlight key conveniences and security features that make your parking location stand
          out.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {PRESET_AMENITIES.map((amenity) => {
          const Icon = AMENITY_ICONS[amenity] || Sparkles;
          const isSelected = formData.amenities.includes(amenity);

          return (
            <label
              key={amenity}
              htmlFor={`amenity-${amenity}`}
              className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-all select-none ${
                isSelected
                  ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary/20 shadow-xs"
                  : "border-border bg-card hover:border-primary/40 text-muted-foreground"
              }`}
            >
              <Checkbox
                id={`amenity-${amenity}`}
                checked={isSelected}
                onCheckedChange={() => toggleAmenity(amenity)}
                className="mt-0.5"
              />
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`size-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                />
                <span className="text-sm font-medium leading-none text-foreground">{amenity}</span>
              </div>
            </label>
          );
        })}
      </div>

      {/* Custom Amenities Section */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Custom / Additional Amenities
        </h3>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. Tire Inflation Point, Drinking Water, 24/7 Gate Access"
            value={customAmenity}
            maxLength={80}
            onChange={(e) => setCustomAmenity(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustom())}
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleAddCustom}
            className="shrink-0 gap-1"
          >
            <Plus className="size-4" /> Add
          </Button>
        </div>

        {customList.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {customList.map((item) => (
              <Badge
                key={item}
                variant="secondary"
                className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-medium"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className="rounded-full hover:bg-destructive/20 hover:text-destructive p-0.5 transition-colors"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
