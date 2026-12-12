# Deployment and launch configuration

## Linked Vercel project

The workspace is linked to the already-created Vercel project `naie-salon`. `vercel.json` selects the Next.js framework, `npm install`, `npm run build`, `npm run dev`, and the Singapore function region (`sin1`) to stay near the Neon Singapore database.

The app starts at `/` (salon discovery); signed-in users enter `/app`, which routes to the dashboard for their database-backed role. This task configures launch behavior but does **not** run `vercel deploy`, promote production, or modify any other Vercel project.

## Vercel environment setup

Set these values in the linked Vercel project’s Development, Preview and Production environments as appropriate:

- `DATABASE_URL` from the linked Neon integration
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` for the matching Clerk instance
- Optional `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`

Keep development and production Clerk instances/origins separated where practical. Do not commit environment values. `.env.local` is ignored; `.env.example` is safe to share.

## Database release steps

1. Apply `npm run db:migrate` against the intended Neon branch.
2. For a fresh non-production environment, optionally run `npm run db:seed`. The seed data is visibly labelled as demo data; never treat it as real salon consent or booking inventory.
3. Bootstrap a trusted super-admin manually as documented in `SECURITY.md`.
4. Ensure the Vercel function region is close to the active Neon branch and that production has enough Neon capacity for launch.

## Clerk

Enable the desired phone and/or email OTP factors in the Clerk dashboard. Add local, preview and production callback/redirect URLs, and configure abuse protections and production verification. Sign-in UI uses Clerk-hosted components; no OTP implementation or credential storage is maintained in this app.

## Optional web push

Generate a VAPID key pair using a trusted local tool such as `npx web-push generate-vapid-keys`. Store the public key in `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, the private key in server-only `VAPID_PRIVATE_KEY`, and set matching `VAPID_PUBLIC_KEY`/`VAPID_SUBJECT`. Never commit the private key. Without these values, booking works and the app simply reports that push has not been configured.

## Local launch

Use `npm run dev` for local development and `npm run build` followed by `npm run start` to test production mode. Validate Clerk callbacks and real Neon connection locally before release. No production launch is included here.
