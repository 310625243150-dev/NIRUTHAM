import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import type { ParkingFormData } from "@/lib/parking.types";
import { IndianRupee, Sparkles, TrendingUp, Calendar, Info } from "lucide-react";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

export function StepPricing({ formData, updateFormData, errors }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Pricing</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Set competitive base rates for your parking spaces in Indian Rupees (INR ₹).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Hourly Price */}
        <Card className="p-5 border-border space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="price_per_hour" className="text-base font-semibold text-foreground">
              Hourly Rate <span className="text-destructive">*</span>
            </Label>
            <span className="text-xs font-semibold uppercase text-primary bg-primary/10 px-2 py-0.5 rounded">
              Standard
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Charged per hour for short-term driver stays.
          </p>

          <div className="relative mt-2">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              <span className="text-sm font-semibold">₹</span>
            </div>
            <Input
              id="price_per_hour"
              type="number"
              min={0}
              step="1"
              placeholder="40"
              value={formData.price_per_hour || ""}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                updateFormData({ price_per_hour: isNaN(val) ? 0 : Math.max(0, val) });
              }}
              className={`pl-8 text-lg font-semibold ${errors?.price_per_hour ? "border-destructive focus-visible:ring-destructive" : ""}`}
            />
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
              <span className="text-xs font-medium">/ hour</span>
            </div>
          </div>
          {errors?.price_per_hour && (
            <p className="text-xs text-destructive">{errors.price_per_hour}</p>
          )}
        </Card>

        {/* Daily Price */}
        <Card className="p-5 border-border space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="price_per_day" className="text-base font-semibold text-foreground">
              Daily Max / Full Day Rate
            </Label>
            <span className="text-xs font-medium text-muted-foreground bg-secondary px-2 py-0.5 rounded">
              Optional
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Maximum flat rate charged for a full 24-hour stay.
          </p>

          <div className="relative mt-2">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              <span className="text-sm font-semibold">₹</span>
            </div>
            <Input
              id="price_per_day"
              type="number"
              min={0}
              step="1"
              placeholder="350"
              value={formData.price_per_day ?? ""}
              onChange={(e) => {
                const val = e.target.value ? parseFloat(e.target.value) : null;
                updateFormData({
                  price_per_day: val !== null && !isNaN(val) ? Math.max(0, val) : null,
                });
              }}
              className={`pl-8 text-lg font-semibold ${errors?.price_per_day ? "border-destructive focus-visible:ring-destructive" : ""}`}
            />
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
              <span className="text-xs font-medium">/ day</span>
            </div>
          </div>
          {errors?.price_per_day && (
            <p className="text-xs text-destructive">{errors.price_per_day}</p>
          )}
        </Card>
      </div>

      {/* Future Dynamic Pricing Tier Preview */}
      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Advanced Dynamic Pricing Tiers
            </h3>
          </div>
          <span className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded font-medium">
            Schema Ready
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          NIRUTHAM includes prepared schema support for peak hour and weekend dynamic rates. These
          can be adjusted now or managed later.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="peak_hour_rate"
              className="text-xs text-muted-foreground flex items-center gap-1.5"
            >
              <Sparkles className="size-3 text-amber-500" /> Peak Hour Rate (₹/hr)
            </Label>
            <Input
              id="peak_hour_rate"
              type="number"
              min={0}
              placeholder="Optional e.g. 60"
              value={formData.peak_hour_rate ?? ""}
              onChange={(e) => {
                const val = e.target.value ? parseFloat(e.target.value) : null;
                updateFormData({
                  peak_hour_rate: val !== null && !isNaN(val) ? Math.max(0, val) : null,
                });
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="weekend_rate"
              className="text-xs text-muted-foreground flex items-center gap-1.5"
            >
              <Calendar className="size-3 text-blue-500" /> Weekend Special Rate (₹/hr)
            </Label>
            <Input
              id="weekend_rate"
              type="number"
              min={0}
              placeholder="Optional e.g. 50"
              value={formData.weekend_rate ?? ""}
              onChange={(e) => {
                const val = e.target.value ? parseFloat(e.target.value) : null;
                updateFormData({
                  weekend_rate: val !== null && !isNaN(val) ? Math.max(0, val) : null,
                });
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
