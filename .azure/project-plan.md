# Naie Salon Booking PWA — Approved Implementation Plan

## Status

Approved first-release scope; implementation is in progress. This file records the user-approved product decisions and the implementation boundary.

## Product and roles

- **Salon owner/staff:** each owner and staff member belongs to one salon tenant. Owners manage salon details, services, staff, schedules and the salon booking book. Staff can manage salon bookings; only owners edit the service menu, team and opening hours.
- **Customer:** can discover salons, make instant bookings only against live availability, change/cancel upcoming bookings, and view appointment history. One customer account can book across many salons.
- **Super-admin:** can review users and tenants, suspend/reactivate a tenant, assign an operational plan, manage plan descriptions/staff limits, grant/revoke super-admin access, and review the audit trail.

## First-release workflows

1. Clerk phone/email OTP sign-up/sign-in.
2. Public salon discovery by salon name or city.
3. Customer service/date/time selection and server-validated booking confirmation.
4. Customer read-only booking history when offline; booking mutations always require network access.
5. Salon onboarding, service catalogue, team, hours and appointment management.
6. Platform control room for tenant/user/plan/status/audit operations.

The supplied Figma node `4149:6020` (file `IY7Z8CSW9tzeo7jIGcGKME`) establishes the mobile-first auth and booking tone. Discovery and role dashboards are derived extensions for the approved product scope.

## Approved implementation stack

- Next.js 16 App Router, React 19, TypeScript
- Vercel hosting, project `naie-salon`
- Neon PostgreSQL, project `naie-salon-db`, Singapore region
- Clerk authentication, project `naie-salon-auth`, phone/email OTP
- Installable PWA manifest, cached app shell and best-effort web push when VAPID keys are configured
- INR pricing stored in paise; salon timezone defaults to `Asia/Kolkata`

## Billing boundary

Stripe subscription provisioning and billing flows are explicitly deferred. The available Marketplace Stripe test environment was limited to US/CA with USD/CAD, incompatible with the merchant’s India/INR launch. Operational plan metadata and team limits are not payment processing. Do not collect, simulate, or record subscription payments.

## Launch boundary

Configure local/Vercel build and startup behavior only. Do not create a Vercel deployment or promote a production release as part of this task.
