import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import type { ParkingFormData, ParkingImageItem } from "@/lib/parking.types";
import {
  UploadCloud,
  Image as ImageIcon,
  Star,
  Trash2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Info,
} from "lucide-react";
import { toast } from "sonner";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
const MAX_FILE_SIZE_MB = 10;

export function StepPhotos({ formData, updateFormData, errors }: StepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadProgress("Preparing upload...");

    try {
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userData.user) {
        toast.error("You must be logged in to upload photos.");
        setIsUploading(false);
        return;
      }

      const userId = userData.user.id;
      const uploadedImages: ParkingImageItem[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Uploading photo ${i + 1} of ${files.length}...`);

        // Validate type
        if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
          toast.error(
            `"${file.name}" is not a supported image format. Please use JPG, PNG, or WebP.`,
          );
          continue;
        }

        // Validate size
        if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
          toast.error(`"${file.name}" exceeds the maximum size limit of ${MAX_FILE_SIZE_MB}MB.`);
          continue;
        }

        const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `${userId}/${fileName}`;

        const { error: uploadErr } = await supabase.storage
          .from("parking-images")
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadErr) {
          console.error("Storage upload error:", uploadErr);
          toast.error(`Failed to upload ${file.name}: ${uploadErr.message}`);
          continue;
        }

        const { data: publicUrlData } = supabase.storage
          .from("parking-images")
          .getPublicUrl(filePath);

        const currentCount = formData.images.length + uploadedImages.length;
        uploadedImages.push({
          image_url: publicUrlData.publicUrl,
          display_order: currentCount,
          is_primary: currentCount === 0,
        });
      }

      if (uploadedImages.length > 0) {
        const allImages = [...formData.images, ...uploadedImages];
        // Ensure at least one primary
        if (!allImages.some((img) => img.is_primary) && allImages.length > 0) {
          allImages[0].is_primary = true;
        }
        updateFormData({ images: allImages });
        toast.success(`Successfully uploaded ${uploadedImages.length} photo(s)!`);
      }
    } catch (err: unknown) {
      console.error("Error during upload:", err);
      const msg =
        err instanceof Error ? err.message : "An unexpected error occurred during upload.";
      toast.error(msg);
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSetPrimary = (index: number) => {
    const updated = formData.images.map((img, i) => ({
      ...img,
      is_primary: i === index,
    }));
    updateFormData({ images: updated });
    toast.success("Primary display image updated");
  };

  const handleRemoveImage = async (index: number) => {
    const targetImage = formData.images[index];
    const updated = formData.images.filter((_, i) => i !== index);

    // If removed image was primary, make the first one primary
    if (targetImage.is_primary && updated.length > 0) {
      updated[0].is_primary = true;
    }

    updateFormData({ images: updated });

    // Try deleting from storage if URL matches our storage pattern
    try {
      if (targetImage.image_url.includes("/parking-images/")) {
        const pathPart = targetImage.image_url.split("/parking-images/").pop();
        if (pathPart) {
          await supabase.storage.from("parking-images").remove([decodeURIComponent(pathPart)]);
        }
      }
    } catch (e) {
      console.warn("Could not delete from storage bucket:", e);
    }

    toast.info("Image removed");
  };

  const moveImage = (index: number, direction: "left" | "right") => {
    const targetIdx = direction === "left" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= formData.images.length) return;

    const copy = [...formData.images];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;

    // update display orders
    const reordered = copy.map((img, i) => ({ ...img, display_order: i }));
    updateFormData({ images: reordered });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Photos</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Upload clear photos of your parking area, entry gate, signage, and surroundings.
        </p>
      </div>

      {/* Upload Zone */}
      <div
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
          isUploading
            ? "border-primary/50 bg-primary/5 cursor-wait"
            : "border-border hover:border-primary/60 bg-card hover:bg-secondary/30"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/jpg"
          className="hidden"
          onChange={handleFileSelect}
          disabled={isUploading}
        />

        {isUploading ? (
          <div className="flex flex-col items-center justify-center py-4 space-y-2">
            <Loader2 className="size-8 text-primary animate-spin" />
            <p className="text-sm font-semibold text-foreground">
              {uploadProgress || "Uploading..."}
            </p>
            <p className="text-xs text-muted-foreground">
              Please wait while your photos are uploaded to storage
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="size-12 rounded-full bg-secondary flex items-center justify-center text-primary">
              <UploadCloud className="size-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Click to select photos or drag & drop
            </p>
            <p className="text-xs text-muted-foreground">
              Supported: JPG, PNG, WebP up to 10MB each. At least 1 photo required before
              publishing.
            </p>
          </div>
        )}
      </div>

      {errors?.images && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <AlertCircle className="size-3 shrink-0" /> {errors.images}
        </p>
      )}

      {/* Uploaded Photos Gallery */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Uploaded Photos ({formData.images.length})
          </h3>
          <span className="text-xs text-muted-foreground">
            The star indicates the primary thumbnail image
          </span>
        </div>

        {formData.images.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center bg-card">
            <ImageIcon className="size-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium text-foreground">No photos uploaded yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Add at least one photo showing the parking space or entrance.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {formData.images.map((img, index) => (
              <Card
                key={index}
                className={`overflow-hidden group border relative ${
                  img.is_primary ? "ring-2 ring-primary border-primary" : "border-border"
                }`}
              >
                <div className="aspect-4/3 relative bg-muted">
                  <img
                    src={img.image_url}
                    alt={`Parking space photo ${index + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />

                  {/* Primary Badge */}
                  {img.is_primary && (
                    <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow flex items-center gap-1">
                      <Star className="size-3 fill-current" /> Primary
                    </div>
                  )}

                  {/* Actions overlay */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                    {!img.is_primary && (
                      <Button
                        type="button"
                        size="sm"
                        variant="heroOutline"
                        className="h-8 text-xs gap-1"
                        onClick={() => handleSetPrimary(index)}
                        title="Set as primary thumbnail"
                      >
                        <Star className="size-3.5" /> Make Primary
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="size-8"
                      onClick={() => handleRemoveImage(index)}
                      title="Remove image"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Bottom reorder bar */}
                <div className="flex items-center justify-between px-2 py-1.5 bg-card border-t text-xs text-muted-foreground">
                  <span>Photo #{index + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveImage(index, "left")}
                      className="p-1 hover:text-foreground disabled:opacity-30"
                      title="Move left"
                    >
                      <ArrowLeft className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === formData.images.length - 1}
                      onClick={() => moveImage(index, "right")}
                      className="p-1 hover:text-foreground disabled:opacity-30"
                      title="Move right"
                    >
                      <ArrowRight className="size-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
