import { Link } from "@tanstack/react-router";
import { CircleParking } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({
  inverse = false,
  compact = false,
}: {
  inverse?: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      to="/"
      className={cn(
        "focus-ring inline-flex items-center gap-2 rounded-sm",
        inverse ? "text-primary-foreground" : "text-primary",
      )}
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-md",
          inverse ? "bg-primary-foreground/10" : "bg-primary text-primary-foreground",
        )}
      >
        <CircleParking className="size-5" aria-hidden="true" />
      </span>
      {!compact && <span className="font-display text-lg font-bold">NIRUTHAM</span>}
    </Link>
  );
}
