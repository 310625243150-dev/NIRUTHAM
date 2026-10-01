import { Link } from "@tanstack/react-router";
import { ShieldX } from "lucide-react";
import { Button } from "./ui/button";
import { roleHome, type AppRole } from "@/lib/auth-navigation";

export function AccessDenied({ actualRole }: { actualRole: AppRole | null }) {
  const destination = actualRole ? roleHome(actualRole) : "/onboarding";
  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <div className="max-w-md text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-md bg-destructive/10 text-destructive">
          <ShieldX />
        </span>
        <h1 className="mt-6 text-3xl font-semibold">This workspace isn’t assigned to you</h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          Your account is protected from opening another role’s workspace.
        </p>
        <Button asChild className="mt-7">
          <Link to={destination}>Go to my workspace</Link>
        </Button>
      </div>
    </main>
  );
}
