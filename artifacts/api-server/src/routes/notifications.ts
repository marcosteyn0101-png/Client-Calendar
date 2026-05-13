import crypto from "crypto";
import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, bookingsTable, locationsTable, pushSubscriptionsTable } from "@workspace/db";
const router: IRouter = Router();

// GET /api/notifications/vapid-public-key
router.get("/notifications/vapid-public-key", (_req, res) => {
  const key = process.env.VAPID_PUBLIC_KEY ?? "";
  res.json({ publicKey: key });
});

// POST /api/notifications/push-subscribe
router.post("/notifications/push-subscribe", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { endpoint, p256dh, auth } = req.body ?? {};
  if (!endpoint || !p256dh || !auth) {
    res.status(400).json({ error: "endpoint, p256dh, auth are required" });
    return;
  }

  await db
    .insert(pushSubscriptionsTable)
    .values({
      id: crypto.randomUUID(),
      staffId: req.user.id,
      endpoint: endpoint as string,
      p256dh: p256dh as string,
      auth: auth as string,
    })
    .onConflictDoNothing();

  res.json({ ok: true });
});

// DELETE /api/notifications/push-subscribe
router.delete("/notifications/push-subscribe", async (req, res): Promise<void> => {
  const { endpoint } = req.body ?? {};
  if (!endpoint) {
    res.status(400).json({ error: "endpoint is required" });
    return;
  }
  await db
    .delete(pushSubscriptionsTable)
    .where(eq(pushSubscriptionsTable.endpoint, endpoint as string));
  res.json({ ok: true });
});

function fmtDate(raw: string | Date): string {
  const s = String(raw).substring(0, 10);
  return new Date(s + "T00:00:00").toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function buildEmailHtml(opts: {
  customerName: string;
  bookingDate: string | Date;
  bookingTime: string;
  duration: number;
  locationName: string;
  locationAddress: string | null | undefined;
}): string {
  const date = fmtDate(opts.bookingDate);
  const time = opts.bookingTime.substring(0, 5);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Appointment Reminder</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f5;padding:32px 16px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

      <!-- Header -->
      <tr>
        <td style="background:#7a0d2a;padding:28px 36px;text-align:center;">
          <p style="margin:0 0 2px 0;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.7);">THE</p>
          <p style="margin:0 0 2px 0;font-size:28px;font-weight:900;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">WEDDING</p>
          <p style="margin:0;font-size:13px;letter-spacing:4px;text-transform:uppercase;color:rgba(255,255,255,0.85);">COLLECTIVE</p>
        </td>
      </tr>

      <!-- Crimson accent bar -->
      <tr><td style="height:4px;background:linear-gradient(90deg,#7a0d2a,#b01a42,#7a0d2a);"></td></tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 36px 24px;">
          <p style="margin:0 0 8px 0;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#7a0d2a;font-weight:600;">Appointment Reminder</p>
          <h1 style="margin:0 0 20px 0;font-size:22px;font-weight:700;color:#1a1a2e;">Hi ${opts.customerName.split(" ")[0]},</h1>
          <p style="margin:0 0 28px 0;font-size:15px;line-height:1.7;color:#4b5563;">
            This is a friendly reminder about your upcoming appointment at <strong>The Wedding Collective</strong>. We look forward to seeing you!
          </p>

          <!-- Details card -->
          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fdf8f8;border-radius:8px;border:1px solid #f0dde1;margin-bottom:28px;">
            <tr>
              <td style="padding:20px 24px;">
                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding:8px 0;border-bottom:1px solid #f0dde1;">
                      <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#9ca3af;">Date</p>
                      <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1a1a2e;">${date}</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:8px 0;border-bottom:1px solid #f0dde1;">
                      <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#9ca3af;">Time</p>
                      <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1a1a2e;">${time} (${opts.duration} minutes)</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:8px 0;">
                      <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#9ca3af;">Location</p>
                      <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1a1a2e;">${opts.locationName}</p>
                      ${opts.locationAddress ? `<p style="margin:2px 0 0;font-size:13px;color:#6b7280;">${opts.locationAddress}</p>` : ""}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <p style="margin:0;font-size:14px;line-height:1.7;color:#4b5563;">
            If you need to reschedule or have any questions, please don't hesitate to reach out to us.<br/>
            We can't wait to help you find your perfect dress! 🤍
          </p>
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="padding:20px 36px 32px;border-top:1px solid #f0f0f0;text-align:center;">
          <p style="margin:0;font-size:12px;color:#9ca3af;">The Wedding Collective &nbsp;·&nbsp; Pretoria &amp; Cape Town</p>
          <p style="margin:4px 0 0;font-size:11px;color:#d1d5db;">This is an automated reminder from our booking system.</p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

async function sendViaResend(opts: {
  to: string;
  subject: string;
  html: string;
  apiKey: string;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "The Wedding Collective <bookings@theweddingcollective.co.za>",
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
    }),
  });
  if (res.ok) return { ok: true };
  const body = await res.json().catch(() => ({}));
  return { ok: false, error: (body as any).message ?? `HTTP ${res.status}` };
}

// POST /api/notifications/send-reminder
// Body: { bookingId: number }
router.post("/notifications/send-reminder", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const bookingId = parseInt(req.body?.bookingId, 10);
  if (!bookingId || bookingId <= 0) {
    res.status(400).json({ error: "bookingId (integer) is required" });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "Email service not configured. Please set RESEND_API_KEY." });
    return;
  }

  const rows = await db
    .select({ booking: bookingsTable, location: locationsTable })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(eq(bookingsTable.id, bookingId));

  if (!rows.length) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const { booking, location } = rows[0]!;

  const html = buildEmailHtml({
    customerName: booking.customerName,
    bookingDate: booking.bookingDate,
    bookingTime: booking.bookingTime,
    duration: booking.duration ?? 90,
    locationName: location?.name ?? `Location ${booking.locationId}`,
    locationAddress: location?.address,
  });

  const result = await sendViaResend({
    to: booking.customerEmail,
    subject: `Appointment Reminder – The Wedding Collective`,
    html,
    apiKey,
  });

  if (!result.ok) {
    req.log.error({ error: result.error }, "Failed to send reminder email");
    res.status(502).json({ error: `Failed to send email: ${result.error}` });
    return;
  }

  req.log.info({ bookingId: booking.id, to: booking.customerEmail }, "Reminder email sent");
  res.json({ success: true, to: booking.customerEmail });
});

// POST /api/notifications/send-daily-reminders
// Sends reminders for all confirmed bookings scheduled for tomorrow
router.post("/notifications/send-daily-reminders", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "Email service not configured. Please set RESEND_API_KEY." });
    return;
  }

  // tomorrow's date in YYYY-MM-DD
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().substring(0, 10);

  const rows = await db
    .select({ booking: bookingsTable, location: locationsTable })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(eq(bookingsTable.bookingDate, tomorrowStr));

  const confirmed = rows.filter((r) => r.booking.status === "confirmed");

  const results = await Promise.allSettled(
    confirmed.map(({ booking, location }) =>
      sendViaResend({
        to: booking.customerEmail,
        subject: `Appointment Reminder – The Wedding Collective`,
        html: buildEmailHtml({
          customerName: booking.customerName,
          bookingDate: booking.bookingDate,
          bookingTime: booking.bookingTime,
          duration: booking.duration ?? 90,
          locationName: location?.name ?? `Location ${booking.locationId}`,
          locationAddress: location?.address,
        }),
        apiKey,
      })
    )
  );

  const sent = results.filter((r) => r.status === "fulfilled" && (r as PromiseFulfilledResult<any>).value.ok).length;
  const failed = confirmed.length - sent;

  res.json({ date: tomorrowStr, total: confirmed.length, sent, failed });
});

export default router;
