import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AccessDenied } from "@/components/access-denied";
import { requireRole } from "@/lib/account.functions";
export const Route = createFileRoute("/_authenticated/driver")({
  beforeLoad: async () => {
    const access = await requireRole({ data: { role: "driver" } });
    if (!access.actualRole) throw redirect({ to: "/onboarding" });
    return access;
  },
  component: DriverLayout,
});
function DriverLayout() {
  const access = Route.useRouteContext();
  return access.authorized ? <Outlet /> : <AccessDenied actualRole={access.actualRole} />;
}
