# Naie — salon booking PWA

Naie helps customers discover salons and book a time, while giving each salon a private space to manage its services, people, opening hours and bookings.

## Status and scope

This is the approved first-release implementation; see [`STATUS.md`](STATUS.md) and [`.azure/project-plan.md`](.azure/project-plan.md). The root route (`/`) is public discovery. Signed-in accounts go to `/app`, which routes to the salon owner/staff, customer, or super-admin workspace. No production deployment has been made.

Payments and subscriptions are intentionally not implemented. Stripe setup available for this India/INR merchant was limited to US/CA USD/CAD sandbox configurations. Read [`BILLING.md`](BILLING.md); do not infer payment support from operational plan limits.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Clerk phone/email OTP authentication
- Neon PostgreSQL with Drizzle ORM and SQL migrations
- Vercel hosting (configured for `sin1`, Singapore)
- Installable PWA; only the app shell and explicitly cached read data are available offline

## Local setup

Requirements: Node.js 20.9+ and npm. Marketplace resources and a linked Vercel project are already provisioned for this workspace.

1. Copy `.env.example` to `.env.local` only if you need to recreate the local environment. Keep real credentials out of Git; `.env.local` is ignored.
2. Ensure `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, and `CLERK_SECRET_KEY` are set in `.env.local`.
3. Configure Clerk’s sign-in methods for phone and/or email one-time codes, with the local and deployed app URLs allow-listed.
4. Install and initialize:

   ```sh
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```

5. Open `http://localhost:3000`. The seed creates clearly labelled fictional salons and a non-billable operational plan catalog. It does **not** create fake users or bookings.

Useful checks: `npm run typecheck`, `npm test`, `npm run lint`, `npm run build`.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection |
| `DATABASE_URL_UNPOOLED` | Optional | Direct Neon connection for database tooling |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk browser SDK |
| `CLERK_SECRET_KEY` | Yes | Clerk server SDK |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Optional | Browser push subscription key |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Optional | Server push signing keys |
| `VAPID_SUBJECT` | Optional | VAPID contact URI; defaults to a Naie mailto address |

Never paste secret values into issues, documentation or source. Vercel and the local environment should each hold their own values.

## Guides

- [Architecture](ARCHITECTURE.md)
- [Data model and migrations](DATA_MODEL.md)
- [API reference](API.md)
- [Security and admin bootstrap](SECURITY.md)
- [Billing blocker](BILLING.md)
- [Vercel deployment](DEPLOYMENT.md)
- [Testing](TESTING.md)
- [Customer guide](USAGE_CUSTOMERS.md)
- [Salon owner and staff guide](USAGE_SALON.md)
- [Super-admin guide](USAGE_SUPER_ADMIN.md)
