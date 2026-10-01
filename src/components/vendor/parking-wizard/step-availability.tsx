import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DAY_NAMES,
  DEFAULT_WEEK_AVAILABILITY,
  type ParkingFormData,
  type ParkingAvailabilityItem,
} from "@/lib/parking.types";
import { Clock, Copy, Sparkles, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

export function StepAvailability({ formData, updateFormData }: StepProps) {
  // Ensure availability array has all 7 days
  const availability =
    formData.availability.length === 7 ? formData.availability : DEFAULT_WEEK_AVAILABILITY;

  const [masterOpenTime, setMasterOpenTime] = useState("06:00");
  const [masterCloseTime, setMasterCloseTime] = useState("22:00");

  const updateDay = (dayIndex: number, updates: Partial<ParkingAvailabilityItem>) => {
    const updated = availability.map((item, idx) =>
      idx === dayIndex ? { ...item, ...updates } : item,
    );
    updateFormData({ availability: updated });
  };

  const applySameHoursToAll = () => {
    const updated = availability.map((item) => ({
      ...item,
      is_open: true,
      open_time: masterOpenTime,
      close_time: masterCloseTime,
    }));
    updateFormData({ availability: updated });
    toast.success(`Applied ${masterOpenTime} – ${masterCloseTime} across all 7 days`);
  };

  const set24HoursAll = () => {
    const updated = availability.map((item) => ({
      ...item,
      is_open: true,
      open_time: "00:00",
      close_time: "23:59",
    }));
    updateFormData({ availability: updated });
    toast.success("Set 24/7 round-the-clock availability");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Operating Hours & Availability
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Define the daily schedule when drivers are permitted to enter and park.
        </p>
      </div>

      {/* Quick Presets Bar */}
      <Card className="p-4 border-border bg-card space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-primary" /> Quick Schedule Setup
          </h3>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={set24HoursAll}
              className="text-xs h-8"
            >
              Set 24/7 All Days
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Open:</Label>
            <Input
              type="time"
              value={masterOpenTime}
              onChange={(e) => setMasterOpenTime(e.target.value)}
              className="h-8 w-28 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Close:</Label>
            <Input
              type="time"
              value={masterCloseTime}
              onChange={(e) => setMasterCloseTime(e.target.value)}
              className="h-8 w-28 text-xs"
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={applySameHoursToAll}
            className="text-xs h-8 gap-1"
          >
            <Copy className="size-3" /> Apply Same Hours to All Days
          </Button>
        </div>
      </Card>

      {/* 7 Days Schedule Table */}
      <div className="space-y-2.5">
        {availability.map((dayItem, index) => {
          const dayName = DAY_NAMES[dayItem.day_of_week];

          return (
            <div
              key={dayItem.day_of_week}
              className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-lg border transition-all ${
                dayItem.is_open
                  ? "border-border bg-card shadow-xs"
                  : "border-border/50 bg-muted/40 opacity-70"
              }`}
            >
              <div className="flex items-center gap-3 min-w-36">
                <Switch
                  id={`day-switch-${index}`}
                  checked={dayItem.is_open}
                  onCheckedChange={(checked) => updateDay(index, { is_open: checked })}
                />
                <Label
                  htmlFor={`day-switch-${index}`}
                  className={`text-sm font-semibold cursor-pointer ${
                    dayItem.is_open ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {dayName}
                </Label>
              </div>

              {dayItem.is_open ? (
                <div className="flex items-center gap-2 mt-2 sm:mt-0">
                  <div className="flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground shrink-0" />
                    <Input
                      type="time"
                      value={dayItem.open_time.slice(0, 5)}
                      onChange={(e) => updateDay(index, { open_time: e.target.value })}
                      className="h-8 w-28 text-xs"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground font-medium">to</span>
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="time"
                      value={dayItem.close_time.slice(0, 5)}
                      onChange={(e) => updateDay(index, { close_time: e.target.value })}
                      className="h-8 w-28 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-2 sm:mt-0">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide bg-secondary px-2.5 py-1 rounded">
                    Closed
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
