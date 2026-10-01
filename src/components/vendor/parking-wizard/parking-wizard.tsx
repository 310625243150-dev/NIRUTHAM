import React, { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  type ParkingFormData,
  DEFAULT_WEEK_AVAILABILITY,
  basicDetailsSchema,
  locationSchema,
  pricingSchema,
  publishValidationSchema,
} from "@/lib/parking.types";
import { saveParkingListing } from "@/lib/parking.functions";
import { StepBasicDetails } from "./step-basic-details";
import { StepLocation } from "./step-location";
import { StepSlots } from "./step-slots";
import { StepPricing } from "./step-pricing";
import { StepAmenities } from "./step-amenities";
import { StepRules } from "./step-rules";
import { StepPhotos } from "./step-photos";
import { StepAvailability } from "./step-availability";
import { StepReview } from "./step-review";
import { ArrowLeft, ArrowRight, Save, Send, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const STEPS = [
  { id: "basic", title: "Basic Details" },
  { id: "location", title: "Location" },
  { id: "slots", title: "Parking Slots" },
  { id: "pricing", title: "Pricing" },
  { id: "amenities", title: "Amenities" },
  { id: "rules", title: "Rules" },
  { id: "photos", title: "Photos" },
  { id: "availability", title: "Availability" },
  { id: "review", title: "Review" },
];

const STORAGE_KEY_PREFIX = "nirutham_parking_draft_";

interface ParkingWizardProps {
  initialData?: Partial<ParkingFormData>;
  isEditing?: boolean;
}

export function ParkingWizard({ initialData, isEditing = false }: ParkingWizardProps) {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const initialDraftId = initialData?.id || "new";
  const storageKey = `${STORAGE_KEY_PREFIX}${initialDraftId}`;

  // Form State
  const [formData, setFormData] = useState<ParkingFormData>(() => {
    // 1. Try initialData if provided (e.g. editing)
    if (initialData && Object.keys(initialData).length > 0) {
      return {
        id: initialData.id,
        title: initialData.title || "",
        description: initialData.description || "",
        parking_type: initialData.parking_type || "private",
        address: initialData.address || "",
        area: initialData.area || "",
        city: initialData.city || "",
        state: initialData.state || "Tamil Nadu",
        pincode: initialData.pincode || "",
        latitude: initialData.latitude ?? null,
        longitude: initialData.longitude ?? null,
        slots: initialData.slots || [],
        price_per_hour: initialData.price_per_hour || 0,
        price_per_day: initialData.price_per_day ?? null,
        peak_hour_rate: initialData.peak_hour_rate ?? null,
        weekend_rate: initialData.weekend_rate ?? null,
        amenities: initialData.amenities || [],
        rules: initialData.rules || [],
        images: initialData.images || [],
        availability:
          initialData.availability && initialData.availability.length > 0
            ? initialData.availability
            : DEFAULT_WEEK_AVAILABILITY,
        status: initialData.status || "draft",
        verification_status: initialData.verification_status || "unverified",
      };
    }

    // 2. Try localStorage draft
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          return JSON.parse(saved);
        }
      } catch (e) {
        console.warn("Could not read local draft:", e);
      }
    }

    // 3. Default empty
    return {
      title: "",
      description: "",
      parking_type: "private",
      address: "",
      area: "",
      city: "",
      state: "Tamil Nadu",
      pincode: "",
      latitude: null,
      longitude: null,
      slots: [],
      price_per_hour: 40,
      price_per_day: null,
      peak_hour_rate: null,
      weekend_rate: null,
      amenities: ["CCTV", "Security Guard", "Good Lighting"],
      rules: ["Park at owner's risk"],
      images: [],
      availability: DEFAULT_WEEK_AVAILABILITY,
      status: "draft",
      verification_status: "unverified",
    };
  });

  // Autosave to localStorage on change
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(storageKey, JSON.stringify(formData));
      } catch {
        // Ignore storage write limits
      }
    }
  }, [formData, storageKey]);

  const updateFormData = (updates: Partial<ParkingFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
    // Clear errors for modified keys
    if (Object.keys(errors).length > 0) {
      const remainingErrors = { ...errors };
      Object.keys(updates).forEach((key) => delete remainingErrors[key]);
      setErrors(remainingErrors);
    }
  };

  // Step Validation
  const validateStep = (stepIdx: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (stepIdx === 0) {
      const result = basicDetailsSchema.safeParse({
        title: formData.title,
        description: formData.description,
        parking_type: formData.parking_type,
      });
      if (!result.success) {
        result.error.issues.forEach((issue) => {
          if (issue.path[0]) newErrors[issue.path[0].toString()] = issue.message;
        });
      }
    } else if (stepIdx === 1) {
      const result = locationSchema.safeParse({
        address: formData.address,
        area: formData.area,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        latitude: formData.latitude,
        longitude: formData.longitude,
      });
      if (!result.success) {
        result.error.issues.forEach((issue) => {
          if (issue.path[0]) newErrors[issue.path[0].toString()] = issue.message;
        });
      }
    } else if (stepIdx === 2) {
      if (formData.slots.length === 0) {
        newErrors.slots = "Please configure at least one parking slot.";
      }
    } else if (stepIdx === 3) {
      const result = pricingSchema.safeParse({
        price_per_hour: formData.price_per_hour,
        price_per_day: formData.price_per_day,
      });
      if (!result.success) {
        result.error.issues.forEach((issue) => {
          if (issue.path[0]) newErrors[issue.path[0].toString()] = issue.message;
        });
      }
    } else if (stepIdx === 6) {
      if (formData.images.length === 0) {
        newErrors.images = "At least one parking photo is required before publishing.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(STEPS.length - 1, prev + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      toast.error("Please fill in the required fields before proceeding.");
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveDraft = async () => {
    setIsSubmitting(true);
    try {
      if (!formData.title.trim()) {
        toast.error("Please provide at least a parking name to save as draft.");
        setIsSubmitting(false);
        return;
      }

      const res = await saveParkingListing({
        data: {
          ...formData,
          status: "draft",
          verification_status: "unverified",
        },
      });

      if (res?.success) {
        // Clear local storage draft
        if (typeof window !== "undefined") {
          localStorage.removeItem(storageKey);
        }
        toast.success("Draft saved successfully!");
        navigate({ to: "/vendor/parking" });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save draft. Please try again.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePublish = async () => {
    setIsSubmitting(true);
    try {
      // Validate full publish payload
      const result = publishValidationSchema.safeParse({
        title: formData.title,
        description: formData.description,
        address: formData.address,
        city: formData.city,
        pincode: formData.pincode,
        price_per_hour: formData.price_per_hour,
        slots: formData.slots,
        images: formData.images,
        availability: formData.availability,
      });

      if (!result.success) {
        const firstIssue = result.error.issues[0];
        toast.error(`Validation error: ${firstIssue.message}`);
        setIsSubmitting(false);
        return;
      }

      const res = await saveParkingListing({
        data: {
          ...formData,
          status: "pending_verification",
          verification_status: "pending",
        },
      });

      if (res?.success) {
        if (typeof window !== "undefined") {
          localStorage.removeItem(storageKey);
        }
        toast.success("Listing submitted for verification! Our team will review it shortly.");
        navigate({ to: "/vendor/parking" });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to publish listing. Please try again.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressPercent = Math.round(((currentStep + 1) / STEPS.length) * 100);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <button
            type="button"
            onClick={() => navigate({ to: "/vendor/parking" })}
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-1 font-medium"
          >
            <ArrowLeft className="size-3.5" /> Back to My Parking Spaces
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEditing ? "Edit Parking Space" : "List Your Parking Space"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSaveDraft}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Save Draft
          </Button>
        </div>
      </div>

      {/* Stepper Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span>
            Step {currentStep + 1} of {STEPS.length}:{" "}
            <strong className="text-foreground">{STEPS[currentStep].title}</strong>
          </span>
          <span>{progressPercent}% Complete</span>
        </div>
        <Progress value={progressPercent} className="h-2 bg-secondary" />

        {/* Stepper dots (Desktop) */}
        <div className="hidden md:flex items-center justify-between pt-2">
          {STEPS.map((step, idx) => {
            const isCompleted = idx < currentStep;
            const isCurrent = idx === currentStep;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  if (idx < currentStep || validateStep(currentStep)) {
                    setCurrentStep(idx);
                  }
                }}
                className={`flex flex-col items-center gap-1 group text-center cursor-pointer transition-colors ${
                  isCurrent
                    ? "text-primary font-bold"
                    : isCompleted
                      ? "text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <div
                  className={`size-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
                    isCurrent
                      ? "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/30"
                      : isCompleted
                        ? "bg-emerald-500 text-white"
                        : "bg-secondary text-muted-foreground group-hover:bg-secondary/80"
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="size-3.5" /> : idx + 1}
                </div>
                <span className="text-[10px] leading-tight max-w-[4.5rem] truncate">
                  {step.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Step Content */}
      <Card className="p-6 md:p-8 border-border bg-card shadow-xs">
        {currentStep === 0 && (
          <StepBasicDetails formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 1 && (
          <StepLocation formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 2 && (
          <StepSlots formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 3 && (
          <StepPricing formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 4 && (
          <StepAmenities formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 5 && (
          <StepRules formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 6 && (
          <StepPhotos formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 7 && (
          <StepAvailability formData={formData} updateFormData={updateFormData} errors={errors} />
        )}
        {currentStep === 8 && (
          <StepReview formData={formData} goToStep={(idx) => setCurrentStep(idx)} errors={errors} />
        )}
      </Card>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={handlePrev}
          disabled={currentStep === 0 || isSubmitting}
          className="gap-1.5"
        >
          <ArrowLeft className="size-4" /> Previous
        </Button>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={handleSaveDraft}
            disabled={isSubmitting}
            className="text-muted-foreground hover:text-foreground hidden sm:inline-flex gap-1.5"
          >
            <Save className="size-4" /> Save Draft
          </Button>

          {currentStep < STEPS.length - 1 ? (
            <Button type="button" onClick={handleNext} disabled={isSubmitting} className="gap-1.5">
              Next Step <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="hero"
              onClick={handlePublish}
              disabled={isSubmitting}
              className="gap-2 px-6"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              Publish Listing
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
