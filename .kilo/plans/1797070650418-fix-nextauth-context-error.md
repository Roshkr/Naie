# Plan: Fix NextAuth React Context error in Server Components

## Problem

After replacing Clerk with NextAuth.js + Google OAuth, the app shows:
> React Context is unavailable in Server Components

Root causes:
1. `src/app/layout.tsx:25` — `<SessionProvider>` from `next-auth/react` is a client component rendered directly inside the Server Component `RootLayout`. Next.js 16 does not auto-establish the client boundary reliably in this configuration.
2. `src/app/app/setup/page.tsx:3,12` — Still imports `useUser` from `@clerk/nextjs` (leftover Clerk code). This should use NextAuth's `useSession` instead.

## Changes Required

### 1. Create `src/components/session-provider.tsx` (new file)

A client component wrapper around `SessionProvider` so the layout stays a server component:

```tsx
"use client";

import { SessionProvider } from "next-auth/react";
import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";

export function SessionProviderWrapper({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
```

### 2. Update `src/app/layout.tsx`

Replace direct `SessionProvider` import with the wrapper:

- Remove `import { SessionProvider } from "next-auth/react";`
- Add `import { SessionProviderWrapper } from "@/components/session-provider";`
- Replace `<SessionProvider>` with `<SessionProviderWrapper>` in the JSX

Keep `layout.tsx` as a Server Component (retains `metadata`, `viewport` exports).

### 3. Update `src/app/app/setup/page.tsx`

Replace Clerk `useUser` with NextAuth `useSession`:

- Remove `import { useUser } from "@clerk/nextjs";`
- Add `import { useSession } from "next-auth/react";`
- Replace `const { user } = useUser();` with `const { data: session } = useSession();`
- Update `user?.primaryEmailAddress?.emailAddress` references to `session.user?.email`
- Update any remaining Clerk-specific properties

## Validation

- Run `npx tsc --noEmit` — must pass with zero errors
- Run `npx eslint .` — must pass with zero errors
- Run `npm test` — all tests pass
- Start `npm run dev` — dev server starts at `http://localhost:3000` without the context error
- Verify Google OAuth sign-in flow works end-to-end

## Notes

- `src/app/app/page.tsx` already uses `getServerSession` via `getSessionUser()` in `src/lib/auth.ts` — correct for Server Components.
- `src/app/page.tsx` already uses `useSession` from `next-auth/react` and has `"use client"` — correct.
- All other app pages (book, customer, owner, admin) use `fetch()` which sends session cookies automatically — no changes needed.
