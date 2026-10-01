import { Badge } from "@/components/ui/badge";
import type { ListingStatus, VerificationStatus } from "@/lib/parking.types";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  PauseCircle,
} from "lucide-react";

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  switch (status) {
    case "active":
      return (
        <Badge
          variant="outline"
          className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 gap-1 font-medium"
        >
          <CheckCircle2 className="size-3.5" /> Active
        </Badge>
      );
    case "pending_verification":
      return (
        <Badge
          variant="outline"
          className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 gap-1 font-medium"
        >
          <Clock className="size-3.5" /> Pending Verification
        </Badge>
      );
    case "draft":
      return (
        <Badge
          variant="outline"
          className="bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30 gap-1 font-medium"
        >
          Draft
        </Badge>
      );
    case "inactive":
    case "suspended":
      return (
        <Badge
          variant="outline"
          className="bg-muted text-muted-foreground border-border gap-1 font-medium"
        >
          <PauseCircle className="size-3.5" /> {status === "suspended" ? "Suspended" : "Inactive"}
        </Badge>
      );
    case "rejected":
      return (
        <Badge
          variant="outline"
          className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30 gap-1 font-medium"
        >
          <AlertTriangle className="size-3.5" /> Rejected
        </Badge>
      );
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  switch (status) {
    case "verified":
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
          <ShieldCheck className="size-3" /> Verified
        </span>
      );
    case "pending":
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
          <Clock className="size-3" /> Verification In Review
        </span>
      );
    case "rejected":
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
          <ShieldAlert className="size-3" /> Verification Declined
        </span>
      );
    case "unverified":
    default:
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border">
          Unverified
        </span>
      );
  }
}
