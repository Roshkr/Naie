import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isAppRoute = createRouteMatcher(["/app(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (isAppRoute(request)) await auth.protect();
});

export const config = {
  matcher: [
    "/app(.*)",
    "/api/bookings(.*)",
    "/api/owner(.*)",
    "/api/admin(.*)",
    "/api/salons/register(.*)",
    "/api/push-subscriptions(.*)",
  ],
};
