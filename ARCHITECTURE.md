# Architecture

## Request path

The Next.js App Router serves the discovery site, Clerk authentication pages, role-specific workspaces, and same-origin Route Handler APIs. `proxy.ts` requires a Clerk session for `/app/**`; every private API independently verifies the current Clerk user and authorizes the user against database records. The browser never receives a database credential.

The server synchronizes Clerk identity fields into `users` on authenticated requests. Salon ownership and staff permissions are represented by `memberships`; the customer identity is not tied to a single salon. Neon PostgreSQL is the source of truth for salon listings, availability, bookings and audit events. Drizzle schema definitions live in `src/lib/db/schema.ts`; migrations are under `drizzle/`.

## Application layers

- `src/app/page.tsx`: public salon search; last successful unfiltered listing is held in local storage for an offline, read-only view.
- `src/app/app/**`: customer, booking, owner and platform-admin experiences.
- `src/app/api/**`: public discovery/availability and authenticated, role-checked mutations.
- `src/lib/auth.ts`: Clerk-to-application user synchronization, membership and admin checks.
- `src/lib/booking-rules.ts`: pure timezone-aware time conversion, duration validation, opening-hour checks and overlap logic.
- `src/lib/push.ts`: optional best-effort web-push notifications; booking success is not coupled to push delivery.
- `public/sw.js`: cached app shell/static resources, an offline navigation fallback, and push notification display. API requests are never cached.

## Booking consistency

Booking creation and rescheduling re-read salon/service/hours state on the server. They hold a transaction lock on the salon row before checking overlap and writing the confirmed booking, serializing concurrent booking changes for that salon. Times are accepted as local date/time and converted using the salon’s IANA timezone; persisted instants are `timestamptz`. Back-to-back appointments are valid; intersecting time ranges are not.

Booking edits require a live connection. Cancellation/rescheduling is limited to future confirmed appointments and is checked against either the customer account or the salon membership. Mutations and access changes produce audit records.

## Tenant boundaries

Salon-scoped endpoints derive the salon from the authenticated user’s membership, never from a browser-supplied tenant id. Customer booking reads are restricted to the signed-in customer; owner/staff booking views require an explicit salon scope and active membership. Super-admin endpoints are guarded by the database `is_super_admin` flag.

## Locale and launch

The merchant launch assumptions are India, INR and `Asia/Kolkata`. Prices are integers in paise. Vercel startup/build behavior is in `vercel.json`; `/` is the public discovery entry and `/app` is the signed-in role router. The app is configured for Vercel’s Singapore function region (`sin1`) to be near the Neon database.
