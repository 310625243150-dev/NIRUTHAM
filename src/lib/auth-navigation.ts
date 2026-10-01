import { getMyAccount } from "./account.functions";

export type AppRole = "driver" | "vendor" | "admin";

export function roleHome(role: AppRole) {
  if (role === "vendor") return "/vendor" as const;
  if (role === "admin") return "/admin" as const;
  return "/driver" as const;
}

export async function resolveAccountDestination() {
  const account = await getMyAccount();
  if (!account.profile?.onboarding_completed || !account.role) return "/onboarding" as const;
  return roleHome(account.role);
}

export function friendlyAuthError(error: unknown) {
  if (typeof error === "string") {
    const msg = error.toLowerCase();
    if (msg.includes("access_denied"))
      return "Sign in was cancelled or permissions were not granted.";
    if (msg.includes("unauthorized") || msg.includes("invalid_grant"))
      return "Authentication failed. Please try again.";
    return error;
  }
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("invalid login credentials")) return "The email or password is incorrect.";
  if (message.includes("email not confirmed")) return "Confirm your email before signing in.";
  if (message.includes("already registered")) return "An account already exists for this email.";
  if (message.includes("password")) return "Choose a stronger password with at least 8 characters.";
  if (message.includes("rate limit"))
    return "Too many attempts. Please wait a moment and try again.";
  if (
    message.includes("access_denied") ||
    message.includes("user cancelled") ||
    message.includes("popup_closed")
  )
    return "Google sign in was cancelled.";
  if (message.includes("provider is not enabled") || message.includes("unsupported provider"))
    return "Google sign in is not enabled on this Supabase project. Please configure Google provider in Supabase.";
  if (message.includes("network") || message.includes("fetch"))
    return "Network error occurred while connecting. Please check your connection and try again.";
  return error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Please try again.";
}
