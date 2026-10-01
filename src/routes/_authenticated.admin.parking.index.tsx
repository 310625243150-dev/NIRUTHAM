import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  LayoutGrid,
  Search,
  Eye,
  ChevronRight,
  MapPin,
  Car,
  IndianRupee,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminParkingListings, type AdminParkingListing } from "@/lib/admin.parking.functions";

export const Route = createFileRoute("/_authenticated/admin/parking/")({
  head: () => ({
    meta: [
      { title: "Parking Verification — NIRUTHAM Admin" },
      { name: "description", content: "Review and verify parking listings." },
    ],
  }),
  component: AdminParkingListPage,
});

type FilterKey = "pending" | "active" | "rejected" | "all";

const FILTERS: { key: FilterKey; label: string; icon: React.ElementType; color: string }[] = [
  { key: "pending", label: "Pending", icon: Clock, color: "text-amber-600 dark:text-amber-400" },
  { key: "active", label: "Verified", icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400" },
  { key: "rejected", label: "Rejected", icon: XCircle, color: "text-rose-600 dark:text-rose-400" },
  { key: "all", label: "All", icon: LayoutGrid, color: "text-muted-foreground" },
];

function VerificationPill({ vs }: { vs: string }) {
  if (vs === "pending")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/25">
        <Clock className="size-2.5" /> Pending
      </span>
    );
  if (vs === "verified")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
        <CheckCircle2 className="size-2.5" /> Verified
      </span>
    );
  if (vs === "rejected")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/25">
        <XCircle className="size-2.5" /> Rejected
      </span>
    );
  return <span className="text-[11px] text-muted-foreground">{vs}</span>;
}

function ListingRow({ listing }: { listing: AdminParkingListing }) {
  const submittedDate = listing.submitted_at
    ? new Date(listing.submitted_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : listing.created_at
      ? new Date(listing.created_at).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "—";

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
      {/* Thumbnail */}
      <div className="size-16 sm:size-14 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
        {listing.primary_image ? (
          <img
            src={listing.primary_image}
            alt={listing.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <MapPin className="size-5 opacity-40" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2 flex-wrap">
          <span className="font-semibold text-sm text-foreground truncate">{listing.title}</span>
          <VerificationPill vs={listing.verification_status} />
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
          <span className="flex items-center gap-0.5">
            <MapPin className="size-3" />
            {listing.area}, {listing.city}
          </span>
          <span className="flex items-center gap-0.5">
            <Car className="size-3" />
            {listing.total_slots} slots
          </span>
          <span className="flex items-center gap-0.5">
            <IndianRupee className="size-3" />
            {listing.price_per_hour}/hr
          </span>
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
          {listing.vendor_name && (
            <span>
              Vendor:{" "}
              <span className="text-foreground font-medium">{listing.vendor_name}</span>
            </span>
          )}
          <span>Submitted: {submittedDate}</span>
        </div>
      </div>

      {/* Action */}
      <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5 text-xs">
        <Link to="/admin/parking/$id" params={{ id: listing.id }}>
          <Eye className="size-3.5" />
          Review
          <ChevronRight className="size-3" />
        </Link>
      </Button>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4 border-b border-border last:border-0">
      <Skeleton className="size-14 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-72" />
        <Skeleton className="h-3 w-56" />
      </div>
      <Skeleton className="h-8 w-20 shrink-0" />
    </div>
  );
}

function AdminParkingListPage() {
  const [filter, setFilter] = useState<FilterKey>("pending");
  const [search, setSearch] = useState("");

  const { data: listings, isLoading } = useQuery({
    queryKey: ["admin-parking-listings", filter],
    queryFn: () => getAdminParkingListings({ data: { filter } }),
  });

  const filtered = (listings || []).filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.title.toLowerCase().includes(q) ||
      l.area.toLowerCase().includes(q) ||
      l.city.toLowerCase().includes(q) ||
      (l.vendor_name ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <AppShell role="admin" eyebrow="Platform operations" title="Parking Verification">
      <div className="max-w-5xl space-y-6">
        {/* Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary/60 border border-border">
            {FILTERS.map(({ key, label, icon: Icon, color }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  filter === key
                    ? "bg-card shadow-xs text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className={`size-3.5 ${filter === key ? color : ""}`} />
                {label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              className="pl-8 h-8 text-xs"
              placeholder="Search by title, area, city, vendor…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Results Card */}
        <Card className="border-border bg-card overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/20">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {filter === "pending"
                ? "Pending Verification"
                : filter === "active"
                  ? "Verified Listings"
                  : filter === "rejected"
                    ? "Rejected Listings"
                    : "All Listings"}
            </span>
            {!isLoading && (
              <Badge variant="secondary" className="text-xs">
                {filtered.length} {filtered.length === 1 ? "listing" : "listings"}
              </Badge>
            )}
          </div>

          {/* Body */}
          {isLoading ? (
            <div>
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="size-10 mx-auto text-muted-foreground/30" />
              <p className="text-sm font-medium text-foreground">
                {search ? "No listings match your search" : filter === "pending" ? "No listings pending verification" : "No listings found"}
              </p>
              <p className="text-xs text-muted-foreground">
                {search
                  ? "Try a different search term"
                  : filter === "pending"
                    ? "Vendors haven't submitted any listings for review yet."
                    : "Nothing to show here."}
              </p>
            </div>
          ) : (
            <div>
              {filtered.map((listing) => (
                <ListingRow key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
