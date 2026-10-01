import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  CircleParking,
  Heart,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Search,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";

type Role = "driver" | "vendor" | "admin";
const nav: Record<Role, { label: string; to: string; icon: LucideIcon }[]> = {
  driver: [
    { label: "Home", to: "/driver", icon: LayoutDashboard },
    { label: "Explore", to: "/driver/explore", icon: Search },
    { label: "Bookings", to: "/driver/bookings", icon: CalendarDays },
    { label: "Favorites", to: "/driver/favorites", icon: Heart },
    { label: "Profile", to: "/driver/profile", icon: UserRound },
  ],
  vendor: [
    { label: "Dashboard", to: "/vendor", icon: LayoutDashboard },
    { label: "Parking", to: "/vendor/parking", icon: CircleParking },
    { label: "Bookings", to: "/vendor/bookings", icon: CalendarDays },
    { label: "Earnings", to: "/vendor/earnings", icon: IndianRupee },
    { label: "Profile", to: "/vendor/profile", icon: UserRound },
  ],
  admin: [
    { label: "Dashboard", to: "/admin", icon: BarChart3 },
    { label: "Parking", to: "/admin/parking", icon: CircleParking },
  ],
};

export function AppShell({
  role,
  title,
  eyebrow,
  displayName,
  avatarUrl,
  children,
}: {
  role: Role;
  title: string;
  eyebrow: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { mode: "login" }, replace: true });
  }
  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[15rem_1fr]">
      <aside className="hidden min-h-screen border-r border-sidebar-border bg-brand-deep p-5 text-primary-foreground md:flex md:flex-col">
        <Brand inverse />
        <nav className="mt-12 flex flex-1 flex-col gap-1" aria-label={`${role} navigation`}>
          {nav[role].map(({ label, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeProps={{ className: "bg-primary-foreground/12 text-primary-foreground" }}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-primary-foreground/65 hover:bg-primary-foreground/8 hover:text-primary-foreground"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <Button variant="heroOutline" onClick={signOut}>
          <LogOut /> Sign out
        </Button>
      </aside>
      <main className="pb-24 md:pb-8">
        <header className="border-b border-border bg-card">
          <div className="flex min-h-20 items-center justify-between px-5 md:px-8">
            <div>
              <p className="text-xs font-bold uppercase text-success">{eyebrow}</p>
              <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-semibold">
                  {displayName || "NIRUTHAM member"}
                </span>
                <span className="block text-xs capitalize text-muted-foreground">{role}</span>
              </span>
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="size-10 rounded-full object-cover" />
              ) : (
                <div className="grid size-10 place-items-center rounded-full bg-secondary text-sm font-bold text-primary">
                  {displayName?.trim().charAt(0).toUpperCase() || "N"}
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="p-5 md:p-8">{children}</div>
      </main>
      <nav
        className={
          role === "admin"
            ? "fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 border-t border-border bg-card md:hidden"
            : "fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-card md:hidden"
        }
        aria-label={`${role} mobile navigation`}
      >
        {nav[role].slice(0, 5).map(({ label, to, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeProps={{ className: "text-primary" }}
            className="flex h-18 min-w-0 flex-col items-center justify-center gap-1 text-muted-foreground"
          >
            <Icon className="size-5" />
            <span className="max-w-full truncate px-1 text-xs">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
