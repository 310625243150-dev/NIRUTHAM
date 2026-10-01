import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { ParkingFormData } from "@/lib/parking.types";
import { MapPin, Map, AlertCircle, Info } from "lucide-react";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

export function StepLocation({ formData, updateFormData, errors }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Location Details</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Specify the physical address so drivers can locate your parking facility easily.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="address" className="text-sm font-medium">
            Street Address / Building <span className="text-destructive">*</span>
          </Label>
          <Input
            id="address"
            placeholder="e.g. Plot No. 42, 2nd Main Road, Near Metro Station"
            value={formData.address}
            onChange={(e) => updateFormData({ address: e.target.value })}
            className={errors?.address ? "border-destructive focus-visible:ring-destructive" : ""}
          />
          {errors?.address && <p className="text-xs text-destructive">{errors.address}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="area" className="text-sm font-medium">
              Area / Locality <span className="text-destructive">*</span>
            </Label>
            <Input
              id="area"
              placeholder="e.g. Anna Nagar West"
              value={formData.area}
              onChange={(e) => updateFormData({ area: e.target.value })}
              className={errors?.area ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors?.area && <p className="text-xs text-destructive">{errors.area}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="city" className="text-sm font-medium">
              City <span className="text-destructive">*</span>
            </Label>
            <Input
              id="city"
              placeholder="e.g. Chennai"
              value={formData.city}
              onChange={(e) => updateFormData({ city: e.target.value })}
              className={errors?.city ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors?.city && <p className="text-xs text-destructive">{errors.city}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="state" className="text-sm font-medium">
              State <span className="text-destructive">*</span>
            </Label>
            <Input
              id="state"
              placeholder="e.g. Tamil Nadu"
              value={formData.state}
              onChange={(e) => updateFormData({ state: e.target.value })}
              className={errors?.state ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors?.state && <p className="text-xs text-destructive">{errors.state}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="pincode" className="text-sm font-medium">
              Pincode (6 digits) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="pincode"
              maxLength={6}
              placeholder="e.g. 600040"
              value={formData.pincode}
              onChange={(e) => {
                const numeric = e.target.value.replace(/\D/g, "").slice(0, 6);
                updateFormData({ pincode: numeric });
              }}
              className={errors?.pincode ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {errors?.pincode && <p className="text-xs text-destructive">{errors.pincode}</p>}
          </div>
        </div>

        {/* Map Coordinates & Placeholder */}
        <div className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Map className="size-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Map Geolocation (Optional)</h3>
            </div>
            <span className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded font-medium">
              Future Google Maps Integration
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            You can enter GPS coordinates manually or use the map picker once live.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="latitude" className="text-xs text-muted-foreground">
                Latitude
              </Label>
              <Input
                id="latitude"
                type="number"
                step="any"
                placeholder="e.g. 13.0827"
                value={formData.latitude ?? ""}
                onChange={(e) => {
                  const val = e.target.value ? parseFloat(e.target.value) : null;
                  updateFormData({ latitude: isNaN(val as number) ? null : val });
                }}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="longitude" className="text-xs text-muted-foreground">
                Longitude
              </Label>
              <Input
                id="longitude"
                type="number"
                step="any"
                placeholder="e.g. 80.2707"
                value={formData.longitude ?? ""}
                onChange={(e) => {
                  const val = e.target.value ? parseFloat(e.target.value) : null;
                  updateFormData({ longitude: isNaN(val as number) ? null : val });
                }}
              />
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="opacity-60 cursor-not-allowed w-full sm:w-auto"
            >
              <MapPin className="size-3.5 mr-1" />
              Select location on map (Coming soon)
            </Button>
            <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
              <Info className="size-3 shrink-0" />
              Interactive map pin selection will be enabled in the upcoming Google Maps integration
              phase.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
