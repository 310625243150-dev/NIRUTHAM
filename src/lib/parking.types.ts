import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export type ParkingType = Database["public"]["Enums"]["parking_type"];
export type ListingStatus = Database["public"]["Enums"]["listing_status"];
export type VerificationStatus = Database["public"]["Enums"]["verification_status"];
export type SlotType = Database["public"]["Enums"]["slot_type"];
export type VehicleType = Database["public"]["Enums"]["vehicle_type"];
export type SlotStatus = Database["public"]["Enums"]["slot_status"];

export interface ParkingSlotItem {
  id?: string;
  slot_number: string;
  slot_type: SlotType;
  vehicle_type: VehicleType;
  status: SlotStatus;
}

export interface ParkingImageItem {
  id?: string;
  image_url: string;
  display_order: number;
  is_primary: boolean;
  file?: File;
  previewUrl?: string;
}

export interface ParkingAmenityItem {
  id?: string;
  amenity: string;
}

export interface ParkingRuleItem {
  id?: string;
  rule: string;
  display_order: number;
}

export interface ParkingAvailabilityItem {
  id?: string;
  day_of_week: number; // 0: Sunday, 1: Monday, ..., 6: Saturday
  is_open: boolean;
  open_time: string;
  close_time: string;
}

export interface ParkingFormData {
  id?: string;
  // Step 1: Basic
  title: string;
  description: string;
  parking_type: ParkingType;

  // Step 2: Location
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;

  // Step 3: Slots
  slots: ParkingSlotItem[];

  // Step 4: Pricing
  price_per_hour: number;
  price_per_day: number | null;
  peak_hour_rate?: number | null;
  weekend_rate?: number | null;

  // Step 5: Amenities
  amenities: string[];

  // Step 6: Rules
  rules: string[];

  // Step 7: Photos
  images: ParkingImageItem[];

  // Step 8: Availability
  availability: ParkingAvailabilityItem[];

  // Status
  status: ListingStatus;
  verification_status: VerificationStatus;
}

export interface VendorParkingListing {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  parking_type: ParkingType;
  total_slots: number;
  price_per_hour: number;
  price_per_day: number | null;
  status: ListingStatus;
  verification_status: VerificationStatus;
  rejection_reason?: string | null;
  peak_hour_rate?: number | null;
  weekend_rate?: number | null;
  created_at: string;
  updated_at: string;
  primary_image?: string | null;
  parking_images?: Array<{
    id: string;
    image_url: string;
    display_order: number;
    is_primary: boolean;
    created_at?: string;
  }>;
  parking_slots?: Array<{
    id: string;
    slot_number: string;
    slot_type: SlotType;
    vehicle_type: VehicleType;
    status: SlotStatus;
    created_at?: string;
    updated_at?: string;
  }>;
  parking_amenities?: Array<{ id: string; amenity: string; created_at?: string }>;
  parking_rules?: Array<{ id: string; rule: string; display_order: number; created_at?: string }>;
  parking_availability?: Array<{
    id: string;
    day_of_week: number;
    is_open: boolean;
    open_time: string;
    close_time: string;
    created_at?: string;
  }>;
}

export const DEFAULT_WEEK_AVAILABILITY: ParkingAvailabilityItem[] = [
  { day_of_week: 1, is_open: true, open_time: "06:00", close_time: "22:00" }, // Monday
  { day_of_week: 2, is_open: true, open_time: "06:00", close_time: "22:00" }, // Tuesday
  { day_of_week: 3, is_open: true, open_time: "06:00", close_time: "22:00" }, // Wednesday
  { day_of_week: 4, is_open: true, open_time: "06:00", close_time: "22:00" }, // Thursday
  { day_of_week: 5, is_open: true, open_time: "06:00", close_time: "22:00" }, // Friday
  { day_of_week: 6, is_open: true, open_time: "06:00", close_time: "22:00" }, // Saturday
  { day_of_week: 0, is_open: true, open_time: "06:00", close_time: "22:00" }, // Sunday
];

export const PRESET_AMENITIES = [
  "CCTV",
  "Security Guard",
  "Covered Parking",
  "EV Charging",
  "Good Lighting",
  "Accessible Parking",
  "Valet",
  "Car Wash",
  "Restroom",
] as const;

export const PRESET_RULES = [
  "No overnight parking",
  "No commercial vehicles",
  "Vehicle documents required",
  "Entry closes at 11 PM",
  "No smoking",
  "No large vehicles",
  "Park at owner's risk",
] as const;

export const PARKING_TYPES = [
  { value: "private", label: "Private Property / Driveway" },
  { value: "residential", label: "Residential Society" },
  { value: "commercial", label: "Commercial Complex" },
  { value: "office", label: "Office Building" },
  { value: "mall", label: "Shopping Mall" },
  { value: "roadside", label: "Dedicated Roadside Plot" },
  { value: "other", label: "Other" },
] as const;

export const VEHICLE_TYPES = [
  { value: "car", label: "Car" },
  { value: "bike", label: "Bike / Two-Wheeler" },
  { value: "suv", label: "SUV / Large Car" },
  { value: "other", label: "Other" },
] as const;

export const SLOT_TYPES = [
  { value: "standard", label: "Standard" },
  { value: "compact", label: "Compact" },
  { value: "large", label: "Large" },
  { value: "accessible", label: "Accessible / Disabled" },
  { value: "two_wheeler", label: "Two-Wheeler Slot" },
] as const;

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// Zod schemas for validation
export const basicDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Parking name must be at least 3 characters")
    .max(150, "Parking name cannot exceed 150 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  parking_type: z.enum([
    "private",
    "residential",
    "commercial",
    "office",
    "mall",
    "roadside",
    "other",
  ]),
});

export const locationSchema = z.object({
  address: z
    .string()
    .trim()
    .min(5, "Address must be at least 5 characters")
    .max(300, "Address cannot exceed 300 characters"),
  area: z.string().trim().min(2, "Area is required").max(100, "Area cannot exceed 100 characters"),
  city: z.string().trim().min(2, "City is required").max(100, "City cannot exceed 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State is required")
    .max(100, "State cannot exceed 100 characters"),
  pincode: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, "Pincode must be a valid 6-digit Indian postal code"),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
});

export const pricingSchema = z.object({
  price_per_hour: z
    .number()
    .min(0, "Hourly price cannot be negative")
    .max(10000, "Hourly price exceeds reasonable maximum"),
  price_per_day: z
    .number()
    .min(0, "Daily price cannot be negative")
    .max(100000, "Daily price exceeds reasonable maximum")
    .nullable()
    .optional(),
});

export const publishValidationSchema = z.object({
  title: z.string().trim().min(3, "Parking name is required"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  address: z.string().trim().min(5, "Address is required"),
  city: z.string().trim().min(2, "City is required"),
  pincode: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, "Valid 6-digit pincode is required"),
  price_per_hour: z.number().min(1, "Hourly price must be at least ₹1/hour"),
  slots: z
    .array(
      z.object({
        slot_number: z.string().trim().min(1, "Slot number is required"),
        slot_type: z.enum(["standard", "compact", "large", "accessible", "two_wheeler"]),
        vehicle_type: z.enum(["car", "bike", "suv", "other"]),
      }),
    )
    .min(1, "At least one parking slot is required to publish"),
  images: z
    .array(
      z.object({
        image_url: z.string().min(1, "Valid image URL required"),
      }),
    )
    .min(1, "At least one photo is required to publish"),
  availability: z
    .array(
      z.object({
        day_of_week: z.number().min(0).max(6),
        is_open: z.boolean(),
        open_time: z.string(),
        close_time: z.string(),
      }),
    )
    .min(1, "Operating hours must be configured"),
});
