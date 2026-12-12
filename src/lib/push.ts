import { eq } from "drizzle-orm";
import webpush from "web-push";
import { db, getDb } from "@/lib/db";
import { pushSubscriptions } from "@/lib/db/schema";

type PushMessage = { title: string; body: string; url?: string };

export async function notifyUser(userId: string, message: PushMessage) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!db || !publicKey || !privateKey) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:hello@naie.app", publicKey, privateKey);
  try {
    const subscriptions = await getDb().select().from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId));
    await Promise.all(subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify(message),
        );
      } catch (error) {
        if (isExpired(error)) {
          await getDb().delete(pushSubscriptions)
            .where(eq(pushSubscriptions.id, subscription.id));
        }
      }
    }));
  } catch {
    // Appointment mutations should succeed even if optional push delivery is unavailable.
  }
}

function isExpired(error: unknown): error is { statusCode: number } {
  return typeof error === "object" && error !== null && "statusCode" in error &&
    ((error as { statusCode: number }).statusCode === 404 ||
      (error as { statusCode: number }).statusCode === 410);
}
