import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { pushSubscriptions } from "@/lib/db/schema";

const subscriptionInput = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({ p256dh: z.string().min(16).max(256), auth: z.string().min(8).max(128) }),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to enable notifications." }, { status: 401 });
  const parsed = subscriptionInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isAllowedPushEndpoint(parsed.data?.endpoint)) {
    return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
  }
  const vapidConfigured = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY;
  if (!vapidConfigured) {
    return NextResponse.json({ error: "Push notifications are not configured yet." }, { status: 503 });
  }
  await getDb().insert(pushSubscriptions).values({
    userId: user.id,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
  }).onConflictDoUpdate({
    target: pushSubscriptions.endpoint,
    set: { userId: user.id, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth },
  });
  return NextResponse.json({ subscribed: true });
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const parsed = z.object({ endpoint: z.string().url().max(2048) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });
  await getDb().delete(pushSubscriptions).where(and(
    eq(pushSubscriptions.endpoint, parsed.data.endpoint),
    eq(pushSubscriptions.userId, user.id),
  ));
  return NextResponse.json({ subscribed: false });
}

function isAllowedPushEndpoint(value: string | undefined) {
  if (!value) return false;
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "https:" && [
      "fcm.googleapis.com",
      "push.services.mozilla.com",
      "web.push.apple.com",
      "wns.windows.com",
    ].some((host) => hostname === host || hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}
