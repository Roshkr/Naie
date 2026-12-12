# Security

## Authentication

Clerk verifies phone/email one-time-code sign-in. Server APIs use Clerk `auth()`/`currentUser()` and synchronize the verified Clerk identity to `users`. Configure allowed origins and redirect URLs in Clerk. Do not accept client-supplied role claims as authorization.

## Authorization and tenant isolation

- Owner/staff API handlers derive salon access from the session user’s active `memberships` row.
- A query-string or body `salonId` is never sufficient to grant salon access.
- Customer booking APIs filter by the signed-in user; booking updates verify customer ownership or active salon membership.
- Super-admin routes check the database `is_super_admin` flag on every request.
- Team changes are owner-only; service visibility/status, hours, tenant status and plan changes are validated on the server.
- Suspended tenants are hidden from discovery and cannot make bookings.

## Data and application safety

- Keep `.env.local` and Vercel environment values private. Never log, commit, or paste secrets. `.env.example` contains names only.
- Drizzle parameterizes database values. Return generic API errors; do not expose SQL, credentials, or stack traces to clients.
- Booking writes use a transaction and per-salon row lock to prevent concurrent double-booking.
- Push subscription endpoints are HTTPS-only and constrained to known push-provider domains to reduce SSRF risk; user can delete only their own endpoint. Push private keys stay server-side.
- The service worker never caches `/api/**` or booking mutations. Offline booking state is read-only and edits require network access.
- Audit entries capture admin/owner changes. Do not put customer secrets or payment information in audit metadata.

## Super-admin bootstrap

Super-admin enrollment is deliberately not public or self-service. First have the trusted operator sign in through Clerk once so the user row is synchronized. Then, through a protected Neon SQL console, promote that exact verified Clerk user:

```sql
UPDATE users
SET is_super_admin = TRUE
WHERE clerk_id = 'user_<verified-clerk-id>';
```

Verify the affected row count is exactly one and retain a separate break-glass operator. Never add a public “make me admin” route or put an admin id in seed data. Revocation and promotion via the admin UI are audited; the current admin cannot revoke their own access.

## Before production

Configure Clerk production origins and OTP abuse controls; review Neon least-privilege credentials, backups and access; add rate limiting to public search, OTP entry and booking routes; validate privacy/retention obligations for phone numbers; review CSP and security headers; and complete an independent security review. This first release does not claim certification or a compliance posture.
