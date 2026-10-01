import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AccountLoading } from "@/components/account-loading";
import { Button } from "@/components/ui/button";
import { friendlyAuthError, resolveAccountDestination } from "@/lib/auth-navigation";
import { supabase } from "@/integrations/supabase/client";
import { AlertCircle } from "lucide-react";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Completing Sign In — NIRUTHAM" },
      { name: "description", content: "Completing your secure NIRUTHAM sign in." },
      { property: "og:title", content: "Completing Sign In — NIRUTHAM" },
      { property: "og:description", content: "Completing your secure sign in." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function handleAuthCallback() {
      try {
        if (typeof window === "undefined") return;

        const url = new URL(window.location.href);
        const searchParams = url.searchParams;

        // Check for error in query params from OAuth provider
        const errorParam = searchParams.get("error");
        const errorDesc = searchParams.get("error_description");
        if (errorParam || errorDesc) {
          const userFriendly = friendlyAuthError(errorDesc || errorParam);
          if (active) setErrorMessage(userFriendly);
          return;
        }

        // Check for authorization code (PKCE flow)
        const code = searchParams.get("code");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            console.error("Code exchange error:", exchangeError);
            // Check if a valid session exists anyway
            const { data: sessionData } = await supabase.auth.getSession();
            if (!sessionData?.session) {
              if (active) setErrorMessage(friendlyAuthError(exchangeError));
              return;
            }
          }
        }

        // Ensure session is active
        const { data: currentSession, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr || !currentSession?.session) {
          // If no session found in query/storage, give a small retry window for auth state listener
          const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (!active) return;
            if (event === "SIGNED_IN" && session) {
              authListener.subscription.unsubscribe();
              const destination = await resolveAccountDestination();
              if (active) navigate({ to: destination, replace: true });
            }
          });

          // Fallback timeout after 3s
          setTimeout(async () => {
            if (!active) return;
            authListener.subscription.unsubscribe();
            const { data: finalCheck } = await supabase.auth.getSession();
            if (finalCheck?.session) {
              const destination = await resolveAccountDestination();
              if (active) navigate({ to: destination, replace: true });
            } else {
              if (active)
                setErrorMessage(
                  "Sign-in session could not be established. Please try logging in again.",
                );
            }
          }, 3000);
          return;
        }

        // Session confirmed: resolve user's role and destination
        const destination = await resolveAccountDestination();
        if (active) {
          navigate({ to: destination, replace: true });
        }
      } catch (err: unknown) {
        console.error("Unexpected OAuth callback failure:", err);
        if (active) {
          setErrorMessage(friendlyAuthError(err));
        }
      }
    }

    handleAuthCallback();

    return () => {
      active = false;
    };
  }, [navigate]);

  if (!errorMessage) {
    return <AccountLoading label="Completing secure sign in…" />;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <div className="max-w-md text-center space-y-4">
        <div className="mx-auto size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Sign In Could Not Be Completed
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">{errorMessage}</p>
        <div className="pt-3">
          <Button
            size="lg"
            className="cursor-pointer"
            onClick={() => navigate({ to: "/auth", search: { mode: "login" }, replace: true })}
          >
            Return to Sign In
          </Button>
        </div>
      </div>
    </main>
  );
}
