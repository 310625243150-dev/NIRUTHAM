import { createFileRoute } from "@tanstack/react-router";
import { IndianRupee } from "lucide-react";
import { WorkspacePage } from "@/components/workspace-page";
export const Route = createFileRoute("/_authenticated/vendor/earnings")({
  head: () => ({
    meta: [
      { title: "Earnings — NIRUTHAM" },
      { name: "description", content: "Track parking earnings on NIRUTHAM." },
      { property: "og:title", content: "Earnings — NIRUTHAM" },
      { property: "og:description", content: "Track parking earnings on NIRUTHAM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <WorkspacePage
      role="vendor"
      eyebrow="Performance"
      title="Earnings"
      icon={IndianRupee}
      emptyTitle="No earnings to report"
      emptyDescription="Revenue, payouts, and transaction history will be shown once payments launch."
    />
  ),
});
