import React from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { VendorParkingListing } from "@/lib/parking.types";
import { CircleParking, Plus, Building2, CheckCircle2, Clock, Car, ArrowRight } from "lucide-react";

interface DashboardOverviewProps {
  stats: {
    totalLocations: number;
    activeListings: number;
    pendingVerification: number;
    totalSlots: number;
  };
  recentListings?: VendorParkingListing[];
}

export function DashboardOverview({ stats }: DashboardOverviewProps) {
  const navigate = useNavigate();
  const hasListings = stats.totalLocations > 0;

  if (!hasListings) {
    return (
      <div className="space-y-8 max-w-4xl mx-auto py-4">
        {/* Welcome Empty State Card */}
        <div className="rounded-2xl border border-border bg-linear-to-b from-card via-card to-secondary/30 p-8 md:p-12 text-center shadow-xs">
          <div className="mx-auto size-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 shadow-xs">
            <CircleParking className="size-8" />
          </div>

          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            List Your Parking Space
          </h2>
          <p className="mt-3 text-base text-muted-foreground max-w-lg mx-auto">
            Turn your unused parking space into an earning opportunity. List residential,
            commercial, or private parking on NIRUTHAM.
          </p>

          <div className="mt-8">
            <Button
              size="lg"
              variant="hero"
              onClick={() => navigate({ to: "/vendor/parking/new" })}
              className="gap-2 text-base px-8 py-6 shadow-md cursor-pointer"
            >
              <Plus className="size-5" /> Add Parking
            </Button>
          </div>

          {/* 4 Supporting Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12 text-left border-t border-border pt-10">
            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <span className="grid size-7 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                1
              </span>
              <h3 className="font-semibold text-sm text-foreground">Add your location</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Provide the address, area, and landmarks so drivers can reach you easily.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <span className="grid size-7 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                2
              </span>
              <h3 className="font-semibold text-sm text-foreground">
                Configure your parking slots
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Generate or add slots for cars, bikes, SUVs, and accessible parking.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <span className="grid size-7 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                3
              </span>
              <h3 className="font-semibold text-sm text-foreground">Set your pricing</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Choose hourly and daily rates in ₹ with transparent earnings.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <span className="grid size-7 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                4
              </span>
              <h3 className="font-semibold text-sm text-foreground">Publish your listing</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Submit for fast verification and start welcoming paying drivers.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Banner with Prominent CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-brand-deep text-primary-foreground">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-success">
            Vendor Operations
          </span>
          <h2 className="text-xl md:text-2xl font-bold mt-1">Manage Your Parking Business</h2>
          <p className="text-xs md:text-sm text-primary-foreground/75 mt-1">
            Track performance, add new locations, and monitor slot occupancies.
          </p>
        </div>

        <Button
          size="lg"
          variant="hero"
          onClick={() => navigate({ to: "/vendor/parking/new" })}
          className="gap-2 shrink-0 cursor-pointer shadow-md"
        >
          <Plus className="size-5" /> Add Parking
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Total Locations
            </span>
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Building2 className="size-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground">{stats.totalLocations}</div>
          <p className="text-xs text-muted-foreground">Registered parking premises</p>
        </Card>

        <Card className="p-5 border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Active Listings
            </span>
            <div className="size-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground">{stats.activeListings}</div>
          <p className="text-xs text-muted-foreground">Live & discoverable by drivers</p>
        </Card>

        <Card className="p-5 border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Pending Verification
            </span>
            <div className="size-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Clock className="size-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground">{stats.pendingVerification}</div>
          <p className="text-xs text-muted-foreground">Under review by NIRUTHAM admin</p>
        </Card>

        <Card className="p-5 border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Total Slots
            </span>
            <div className="size-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Car className="size-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground">{stats.totalSlots}</div>
          <p className="text-xs text-muted-foreground">Total capacity across all spaces</p>
        </Card>
      </div>

      {/* Quick Action Link to Parking Management */}
      <div className="flex items-center justify-between pt-2">
        <h3 className="text-lg font-semibold text-foreground">Your Parking Inventory</h3>
        <Link
          to="/vendor/parking"
          className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
        >
          View all parking spaces <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
