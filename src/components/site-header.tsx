import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";

const links = [{ label: "How it works", to: "/how-it-works" as const }];

export function SiteHeader({ inverse = false }: { inverse?: boolean }) {
  return (
    <header className="absolute inset-x-0 top-0 z-20 border-b border-primary-foreground/15">
      <div className="page-shell flex h-18 items-center justify-between">
        <Brand inverse={inverse} />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={
                inverse
                  ? "text-sm font-medium text-primary-foreground/80 hover:text-primary-foreground"
                  : "text-sm font-medium text-foreground hover:text-primary"
              }
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/auth"
            search={{ mode: "login" }}
            className={
              inverse
                ? "text-sm font-medium text-primary-foreground/80 hover:text-primary-foreground"
                : "text-sm font-medium text-foreground hover:text-primary"
            }
          >
            Sign in
          </Link>
          <Button asChild variant={inverse ? "hero" : "default"}>
            <Link to="/auth" search={{ mode: "signup" }}>
              Get started
            </Link>
          </Button>
        </nav>
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant={inverse ? "heroOutline" : "outline"}
              size="icon"
              className="md:hidden"
              aria-label="Open navigation"
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent className="flex flex-col gap-6 p-6">
            <Brand />
            {links.map((link) => (
              <Link key={link.to} to={link.to} className="text-base font-semibold">
                {link.label}
              </Link>
            ))}
            <Button asChild variant="outline">
              <Link to="/auth" search={{ mode: "login" }}>
                Sign in
              </Link>
            </Button>
            <Button asChild>
              <Link to="/auth" search={{ mode: "signup" }}>
                Create account
              </Link>
            </Button>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
