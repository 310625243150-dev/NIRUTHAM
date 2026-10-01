import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AccessDenied } from "@/components/access-denied";
import { requireRole } from "@/lib/account.functions";
export const Route = createFileRoute("/_authenticated/vendor")({
  beforeLoad: async () => {
    const access = await requireRole({ data: { role: "vendor" } });
    if (!access.actualRole) throw redirect({ to: "/onboarding" });
    return access;
  },
  component: VendorLayout,
});
function VendorLayout() {
  const access = Route.useRouteContext();
  return access.authorized ? <Outlet /> : <AccessDenied actualRole={access.actualRole} />;
}
