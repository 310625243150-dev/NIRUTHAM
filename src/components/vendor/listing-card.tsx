import React, { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import type { VendorParkingListing } from "@/lib/parking.types";
import {
  MapPin,
  Car,
  Clock,
  MoreVertical,
  Edit,
  Eye,
  Trash2,
  Power,
  Images,
  Layers,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface ListingCardProps {
  listing: VendorParkingListing;
  onRefresh?: () => void;
}

export function ListingCard({ listing, onRefresh }: ListingCardProps) {
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const isActive = listing.status === "active";

  const handleToggleActive = async () => {
    setIsToggling(true);
    try {
      const res = await toggleParkingStatus({
        data: {
          id: listing.id,
          active: !isActive,
        },
      });
      if (res?.success) {
        toast.success(!isActive ? "Listing activated" : "Listing deactivated");
        onRefresh?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to change listing status";
      toast.error(msg);
    } finally {
      setIsToggling(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteParkingListing({
        data: { id: listing.id },
      });
      if (res?.success) {
        toast.success("Parking space deleted successfully");
        setShowDeleteDialog(false);
        onRefresh?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete parking listing";
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  let formattedDate = "";
  try {
    formattedDate = formatDistanceToNow(new Date(listing.updated_at), { addSuffix: true });
  } catch {
    formattedDate = "recently";
  }

  return (
    <>
      <Card className="overflow-hidden border-border bg-card flex flex-col hover:border-primary/40 transition-all group">
        {/* Header Image */}
        <div className="aspect-16/9 bg-muted relative overflow-hidden">
          {listing.primary_image ? (
            <img
              src={listing.primary_image}
              alt={listing.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-secondary/60 text-muted-foreground">
              <Car className="size-10 mb-1 opacity-50" />
              <span className="text-xs">No image available</span>
            </div>
          )}

          {/* Badges Overlay */}
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            <ListingStatusBadge status={listing.status} />
          </div>

          <div className="absolute top-2.5 right-2.5">
            <VerificationBadge status={listing.verification_status} />
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-base text-foreground leading-snug line-clamp-1">
                {listing.title}
              </h3>

              {/* Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground shrink-0"
                  >
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={() => navigate({ to: `/vendor/parking/${listing.id}` })}
                  >
                    <Eye className="size-4 mr-2" /> View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate({ to: `/vendor/parking/${listing.id}/edit` })}
                  >
                    <Edit className="size-4 mr-2" /> Edit Listing
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate({ to: `/vendor/parking/${listing.id}/edit` })}
                  >
                    <Layers className="size-4 mr-2" /> Manage Slots
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate({ to: `/vendor/parking/${listing.id}/edit` })}
                  >
                    <Images className="size-4 mr-2" /> Manage Photos
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate({ to: `/vendor/parking/${listing.id}/edit` })}
                  >
                    <Calendar className="size-4 mr-2" /> Manage Availability
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleToggleActive} disabled={isToggling}>
                    <Power className="size-4 mr-2" />
                    {isActive ? "Deactivate" : "Activate"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setShowDeleteDialog(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="size-4 mr-2" /> Delete Space
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {listing.area}, {listing.city}
              </span>
            </div>
          </div>

          {/* Key Metrics Row */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Capacity</span>
              <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                <Car className="size-3.5 text-muted-foreground" />
                {listing.total_slots} {listing.total_slots === 1 ? "slot" : "slots"}
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Pricing</span>
              <span className="font-semibold text-foreground block mt-0.5">
                ₹{listing.price_per_hour}{" "}
                <span className="text-muted-foreground font-normal">/ hr</span>
              </span>
            </div>
          </div>

          {/* Footer Info & Quick Buttons */}
          <div className="pt-2 flex items-center justify-between gap-2 border-t border-border">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="size-3" /> Updated {formattedDate}
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs px-2.5"
                onClick={() => navigate({ to: `/vendor/parking/${listing.id}` })}
              >
                View
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-xs px-2.5"
                onClick={() => navigate({ to: `/vendor/parking/${listing.id}/edit` })}
              >
                Edit
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Parking Space</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete <strong>{listing.title}</strong>? This
              will remove all associated slots, photos, and availability settings. This action
              cannot be undone.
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
    </>
  );
}
