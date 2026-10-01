import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AccessDenied } from "@/components/access-denied";
import { requireRole } from "@/lib/account.functions";

export const Route = createFileRoute("/_authenticated/admin/parking")({
  beforeLoad: async () => {
    const access = await requireRole({ data: { role: "admin" } });
    if (!access.actualRole) throw redirect({ to: "/onboarding" });
    return access;
  },
  component: AdminParkingLayout,
});

function AdminParkingLayout() {
  const access = Route.useRouteContext();
  return access.authorized ? <Outlet /> : <AccessDenied actualRole={access.actualRole} />;
}
