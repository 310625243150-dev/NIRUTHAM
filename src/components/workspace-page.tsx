import type { LucideIcon } from "lucide-react";
import { AppShell } from "./app-shell";
import { EmptyState } from "./empty-state";

export function WorkspacePage({
  role,
  title,
  eyebrow,
  icon,
  emptyTitle,
  emptyDescription,
}: {
  role: "driver" | "vendor" | "admin";
  title: string;
  eyebrow: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <AppShell role={role} title={title} eyebrow={eyebrow}>
      <EmptyState icon={icon} title={emptyTitle} description={emptyDescription} />
    </AppShell>
  );
}
