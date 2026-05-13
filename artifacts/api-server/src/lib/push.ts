import webpush from "web-push";
import { db, pushSubscriptionsTable } from "@workspace/db";
import { logger } from "./logger";

let initialised = false;

function ensureInit() {
  if (initialised) return;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    logger.warn("VAPID keys not set — push notifications disabled");
    return;
  }
  webpush.setVapidDetails(
    "mailto:bookings@theweddingcollective.co.za",
    publicKey,
    privateKey,
  );
  initialised = true;
}

export async function sendPushToAll(payload: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<void> {
  ensureInit();
  if (!initialised) return;

  const subs = await db.select().from(pushSubscriptionsTable);
  if (!subs.length) return;

  const json = JSON.stringify(payload);

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          json,
        );
      } catch (err: unknown) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          // Subscription gone — remove it
          await db
            .delete(pushSubscriptionsTable)
            .where(
              (await import("drizzle-orm")).eq(pushSubscriptionsTable.endpoint, sub.endpoint),
            );
          logger.info({ endpoint: sub.endpoint }, "Removed stale push subscription");
        } else {
          logger.warn({ err, endpoint: sub.endpoint }, "Failed to send push notification");
        }
      }
    }),
  );
}
