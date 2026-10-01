# NIRUTHAM project foundation

## Goal

Build the production-oriented first foundation for NIRUTHAM: real authentication and profile/role storage, polished public pages, and protected role-specific application shells. Payments, maps, AI, and booking logic remain intentionally out of scope.

## What will be built

- A deep-navy, white, green-accented mobility design system with responsive typography, spacing, controls, navigation, and clear status treatments.
- Public landing and How It Works pages with the NIRUTHAM brand and tagline.
- Email/password and Google sign-in, sign-up, password recovery, and role selection onboarding.
- Secure profile records for names, phone numbers, avatars, preferences, and role assignment.
- Protected driver screens: Home, Explore, Bookings, Favorites, and Profile.
- Protected vendor screens: Dashboard, Parking, Bookings, Earnings, and Profile.
- A protected admin dashboard shell.
- Reusable empty, loading, error, navigation, form, and status components.

## Data and security

- Create a profiles table linked to authenticated accounts.
- Store authorization roles in a separate user_roles table with secure role checks.
- Add row-level policies, ownership checks, grants, indexes, and a signup trigger.
- Keep profile access user-scoped and admin authorization server-validated.

## Technical details

- Preserve the existing TanStack Start structure and Tailwind v4 setup.
- Use managed protected routes for signed-in areas and public routes for landing/authentication.
- Use semantic design tokens and shared components rather than page-specific styling.
- Add route-specific page titles and social descriptions.
- Verify desktop and mobile layouts, all links, authentication states, and preview health.

## Deferred

- Google Maps, Razorpay checkout, booking conflict logic, real listings, notifications, reviews, and AI recommendations.
