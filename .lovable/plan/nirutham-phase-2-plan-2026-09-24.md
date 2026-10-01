# NIRUTHAM Phase 2 plan

## Goal

Harden the existing account system without redesigning the product or adding later-phase parking features. Preserve the landing pages and current NIRUTHAM visual system.

## Database and security

- Extend `profiles` with `city` and keep one private profile per account.
- Add a secure account-created trigger that initializes a profile once, without assigning a public role or exposing privileged credentials.
- Tighten profile permissions so users can view and edit only their own row; remove unnecessary self-delete access.
- Keep roles in `user_roles`, prevent browser writes, add the missing role index, and retain service-only role assignment.
- Add server-validated helpers that return the signed-in user's profile and role and enforce driver, vendor, or admin access.
- Create a private `avatars` storage bucket with image type/size limits and owner-folder access rules.
- Re-run database security checks after the migration.

## Authentication flow

- Keep email/password and managed Google sign-in; preserve email confirmation and password safety settings.
- Fix Google callback handling by returning to a public callback page, waiting for the session, then routing safely.
- Add a single post-auth resolver: completed driver → `/driver`, vendor → `/vendor`, admin → `/admin`, incomplete account → `/onboarding`.
- Preserve intended destinations for protected links and handle expired sessions with a clear message.
- Make password recovery/reset robust, including recovery-session detection, password confirmation, and friendly validation.

## Onboarding and authorization

- Upgrade onboarding into a guarded account setup flow with the exact Driver/Vendor choices from the brief; never show Admin.
- Make profile completion and initial role assignment one server-authorized operation that cannot overwrite an existing role.
- Replace role checks based only on browser queries with server-validated role gates.
- Show a dedicated access-denied state for authenticated users who request another role's workspace; send incomplete accounts back to onboarding.

## Functional profiles

- Replace both profile placeholders with one reusable profile editor inside each role workspace.
- Support name, phone, city, basic preferences, and avatar upload/preview/replace/remove.
- Store only the avatar path in the profile row and serve the image through signed access.
- Include clear save/upload progress, success feedback, validation, and recoverable error states.
- Show the saved avatar/name in the workspace header.

## UX and routing

- Keep the existing deep-navy mobility/fintech design and shared components.
- Improve auth validation and translate backend failures into user-friendly messages.
- Add polished session/loading states while identity, profile, and role are being resolved.
- Make the public home session-aware so signed-in users get a direct link to their workspace.
- Preserve distinct metadata for all public and protected content pages.

## Verification

- Verify email signup confirmation, login, logout, recovery, reset, session persistence, and invalid credentials.
- Verify driver/vendor/admin routing and cross-role denial; confirm public signup cannot create Admin.
- Verify profile creation/update and avatar upload/replace/remove.
- Verify users cannot read or modify another profile or write roles directly.
- Check desktop, tablet, and mobile rendering, all routes, runtime logs, build health, and database security findings.

## Explicitly deferred

Google Maps, parking listings, booking and slot logic, Razorpay, AI, notifications, reviews, earnings, and payouts remain out of scope.
