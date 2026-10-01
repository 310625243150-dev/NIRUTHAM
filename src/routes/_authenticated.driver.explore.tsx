import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import {
  Search,
  MapPin,
  Car,
  IndianRupee,
  ShieldCheck,
  X,
  AlertCircle,
  CircleParking,
  ChevronRight,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getPublicParkingListings, type DriverParkingCard } from "@/lib/driver.parking.functions";
import { useDebounce } from "@/hooks/use-debounce";

export const Route = createFileRoute("/_authenticated/driver/explore")({
  head: () => ({
    meta: [
      { title: "Explore Parking — NIRUTHAM" },
      { name: "description", content: "Find verified parking spaces near your destination." },
      { property: "og:title", content: "Explore Parking — NIRUTHAM" },
      { property: "og:description", content: "Find verified parking spaces near your destination." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverExplorePage,
});

// ─── Constants ─────────────────────────────────────────────────────────────────

const PARKING_TYPE_LABELS: Record<string, string> = {
  private: "Private",
  residential: "Residential",
  commercial: "Commercial",
  office: "Office",
  mall: "Mall",
  roadside: "Roadside",
  other: "Other",
};

const ALL_TYPES = "all";
const ALL_PRICES = "all";

// ─── Parking Card ──────────────────────────────────────────────────────────────

function ParkingCard({ listing }: { listing: DriverParkingCard }) {
  const topAmenities = listing.amenities.slice(0, 4);

  return (
    <Card className="overflow-hidden border-border bg-card hover:shadow-md transition-shadow flex flex-col">
      {/* Image */}
      <div className="aspect-video bg-muted relative overflow-hidden">
        {listing.primary_image ? (
          <img
            src={listing.primary_image}
            alt={listing.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/50">
            <CircleParking className="size-10 mb-1" />
            <span className="text-xs">No photo</span>
          </div>
        )}
        {/* Verified badge overlay */}
        <div className="absolute top-2 right-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50/95 px-2 py-0.5 rounded-full border border-emerald-200 backdrop-blur-xs">
            <ShieldCheck className="size-3" /> Verified
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1 gap-3">
        {/* Title + type */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-foreground leading-tight line-clamp-1">
              {listing.title}
            </h3>
            <Badge variant="secondary" className="text-[10px] capitalize shrink-0">
              {PARKING_TYPE_LABELS[listing.parking_type] ?? listing.parking_type}
            </Badge>
          </div>
          <p className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">
              {listing.area}, {listing.city}
            </span>
          </p>
        </div>

        {/* Price + slots row */}
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-0.5 font-bold text-foreground">
            <IndianRupee className="size-3.5" />
            {listing.price_per_hour}
            <span className="text-xs font-normal text-muted-foreground">/hr</span>
          </span>
          {listing.price_per_day && (
            <span className="text-xs text-muted-foreground">
              ₹{listing.price_per_day}/day
            </span>
          )}
          <span className="flex items-center gap-1 text-xs text-muted-foreground ml-auto">
            <Car className="size-3" />
            {listing.available_slots > 0 ? (
              <span className="text-emerald-600 font-medium">
                {listing.available_slots} available
              </span>
            ) : (
              <span className="text-rose-500 font-medium">Full</span>
            )}
          </span>
        </div>

        {/* Amenities */}
        {topAmenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {topAmenities.map((a) => (
              <Badge key={a} variant="outline" className="text-[10px] py-0.5">
                {a}
              </Badge>
            ))}
            {listing.amenities.length > 4 && (
              <span className="text-[10px] text-muted-foreground self-center">
                +{listing.amenities.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* CTA */}
        <div className="mt-auto pt-1">
          <Button asChild variant="default" size="sm" className="w-full gap-1.5">
            <Link to="/driver/parking/$id" params={{ id: listing.id }}>
              View Details <ChevronRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ─── Skeleton Card ─────────────────────────────────────────────────────────────

function ParkingCardSkeleton() {
  return (
    <Card className="overflow-hidden border-border bg-card">
      <Skeleton className="aspect-video w-full" />
      <div className="p-4 space-y-3">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-4 w-1/3" />
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="h-8 w-full" />
      </div>
    </Card>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

function DriverExplorePage() {
  const [rawSearch, setRawSearch] = useState("");
  const [parkingTypeFilter, setParkingTypeFilter] = useState<string>(ALL_TYPES);
  const [priceFilter, setPriceFilter] = useState<string>(ALL_PRICES);

  // Debounce search to avoid excessive filtering on every keystroke
  const search = useDebounce(rawSearch, 200);

  const { data: listings, isLoading, error } = useQuery({
    queryKey: ["public-parking-listings"],
    queryFn: () => getPublicParkingListings(),
    staleTime: 60_000, // 1 min cache — don't re-fetch on every focus
  });

  // Client-side filter + search (all data already fetched, fast)
  const filtered = useMemo(() => {
    if (!listings) return [];
    let result = listings;

    // Search filter
    const q = search.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.area.toLowerCase().includes(q) ||
          l.address.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          l.pincode.includes(q),
      );
    }

    // Parking type filter
    if (parkingTypeFilter !== ALL_TYPES) {
      result = result.filter((l) => l.parking_type === parkingTypeFilter);
    }

    // Price filter (per hour buckets)
    if (priceFilter !== ALL_PRICES) {
      if (priceFilter === "0-50") result = result.filter((l) => l.price_per_hour <= 50);
      else if (priceFilter === "51-100") result = result.filter((l) => l.price_per_hour > 50 && l.price_per_hour <= 100);
      else if (priceFilter === "101-200") result = result.filter((l) => l.price_per_hour > 100 && l.price_per_hour <= 200);
      else if (priceFilter === "200+") result = result.filter((l) => l.price_per_hour > 200);
    }

    return result;
  }, [listings, search, parkingTypeFilter, priceFilter]);

  const hasActiveFilters =
    rawSearch.trim() !== "" || parkingTypeFilter !== ALL_TYPES || priceFilter !== ALL_PRICES;

  function clearFilters() {
    setRawSearch("");
    setParkingTypeFilter(ALL_TYPES);
    setPriceFilter(ALL_PRICES);
  }

  return (
    <AppShell role="driver" eyebrow="Discover" title="Explore Parking">
      <div className="max-w-6xl space-y-6">
        {/* Hero search bar */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Find a parking space</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Browse verified parking spaces near your destination.
            </p>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              className="pl-9 h-11 text-sm"
              placeholder="Search by parking name, area, address or city…"
              value={rawSearch}
              onChange={(e) => setRawSearch(e.target.value)}
            />
            {rawSearch && (
              <button
                type="button"
                onClick={() => setRawSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Filters row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground shrink-0">
              <SlidersHorizontal className="size-3.5" /> Filters
            </div>

            <Select value={parkingTypeFilter} onValueChange={setParkingTypeFilter}>
              <SelectTrigger className="h-8 text-xs w-40">
                <SelectValue placeholder="Parking Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_TYPES}>All Types</SelectItem>
                {Object.entries(PARKING_TYPE_LABELS).map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={priceFilter} onValueChange={setPriceFilter}>
              <SelectTrigger className="h-8 text-xs w-44">
                <SelectValue placeholder="Price Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_PRICES}>Any Price</SelectItem>
                <SelectItem value="0-50">Up to ₹50/hr</SelectItem>
                <SelectItem value="51-100">₹51–₹100/hr</SelectItem>
                <SelectItem value="101-200">₹101–₹200/hr</SelectItem>
                <SelectItem value="200+">₹200+/hr</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-8 text-xs text-muted-foreground gap-1"
              >
                <X className="size-3" /> Clear all
              </Button>
            )}
          </div>
        </div>

        {/* Results count */}
        {!isLoading && !error && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {filtered.length === 0 ? (
                "No listings found"
              ) : (
                <>
                  <span className="font-semibold text-foreground">{filtered.length}</span>{" "}
                  verified parking space{filtered.length !== 1 ? "s" : ""} found
                </>
              )}
            </p>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <ParkingCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
            <AlertCircle className="size-8 mx-auto text-destructive" />
            <p className="font-semibold text-destructive">Could not load parking listings</p>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Something went wrong. Please try again."}
            </p>
          </div>
        )}

        {/* Empty — no listings in DB */}
        {!isLoading && !error && listings?.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-12 text-center space-y-3">
            <CircleParking className="size-12 mx-auto text-muted-foreground/30" />
            <p className="font-semibold text-foreground">No verified parking spaces yet</p>
            <p className="text-sm text-muted-foreground">
              Verified listings will appear here once vendors submit and admins approve them.
            </p>
          </div>
        )}

        {/* Empty — search/filter returned nothing */}
        {!isLoading && !error && listings && listings.length > 0 && filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-12 text-center space-y-3">
            <Search className="size-12 mx-auto text-muted-foreground/30" />
            <p className="font-semibold text-foreground">No parking spaces match your search</p>
            <p className="text-sm text-muted-foreground">
              Try a different search term, area, or adjust the filters.
            </p>
            <Button variant="outline" size="sm" onClick={clearFilters} className="mt-2 gap-1.5">
              <X className="size-3.5" /> Clear search &amp; filters
            </Button>
          </div>
        )}

        {/* Listing grid */}
        {!isLoading && !error && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((listing) => (
              <ParkingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
