import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PARKING_TYPES, type ParkingFormData, type ParkingType } from "@/lib/parking.types";
import { Building2, FileText, Info } from "lucide-react";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

export function StepBasicDetails({ formData, updateFormData, errors }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Basic Details</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Tell drivers about your parking space, its type, and what makes it special.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="title" className="text-sm font-medium">
              Parking Space Name <span className="text-destructive">*</span>
            </Label>
            <span className="text-xs text-muted-foreground">{formData.title.length}/150</span>
          </div>
          <Input
            id="title"
            placeholder="e.g. Anna Nagar Secure Covered Parking"
            value={formData.title}
            maxLength={150}
            onChange={(e) => updateFormData({ title: e.target.value })}
            className={errors?.title ? "border-destructive focus-visible:ring-destructive" : ""}
          />
          {errors?.title ? (
            <p className="text-xs text-destructive">{errors.title}</p>
          ) : (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Info className="size-3 shrink-0" />
              Use a recognizable name including area or landmark (3–150 characters).
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="parking_type" className="text-sm font-medium">
            Property Type <span className="text-destructive">*</span>
          </Label>
          <Select
            value={formData.parking_type}
            onValueChange={(val) => updateFormData({ parking_type: val as ParkingType })}
          >
            <SelectTrigger id="parking_type">
              <SelectValue placeholder="Select property type" />
            </SelectTrigger>
            <SelectContent>
              {PARKING_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="description" className="text-sm font-medium">
              Description <span className="text-destructive">*</span>
            </Label>
            <span className="text-xs text-muted-foreground">
              {formData.description.length}/2000
            </span>
          </div>
          <Textarea
            id="description"
            rows={5}
            placeholder="Describe the parking lot, entry gate directions, security features, height clearance, and nearby landmarks..."
            value={formData.description}
            maxLength={2000}
            onChange={(e) => updateFormData({ description: e.target.value })}
            className={
              errors?.description ? "border-destructive focus-visible:ring-destructive" : ""
            }
          />
          {errors?.description ? (
            <p className="text-xs text-destructive">{errors.description}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Provide clear instructions on access, surroundings, and safety features.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
