import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, bookingsTable } from "@workspace/db";
import { sendPushToAll } from "../lib/push";
import {
  ListBookingsQueryParams,
  ListBookingsResponse,
  CreateBookingBody,
  GetBookingParams,
  GetBookingResponse,
  UpdateBookingParams,
  UpdateBookingBody,
  UpdateBookingResponse,
  DeleteBookingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/bookings", async (req, res): Promise<void> => {
  const parsed = ListBookingsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { locationId, status, month } = parsed.data;

  const conditions = [];
  if (locationId != null) {
    conditions.push(eq(bookingsTable.locationId, locationId));
  }
  if (status) {
    conditions.push(eq(bookingsTable.status, status));
  }
  if (month) {
    const [year, m] = month.split("-");
    const startDate = `${year}-${m}-01`;
    const endYear = m === "12" ? String(parseInt(year) + 1) : year;
    const endMonth = m === "12" ? "01" : String(parseInt(m) + 1).padStart(2, "0");
    const endDate = `${endYear}-${endMonth}-01`;
    conditions.push(gte(bookingsTable.bookingDate, startDate));
    conditions.push(lte(bookingsTable.bookingDate, endDate));
  }

  const rows =
    conditions.length > 0
      ? await db.select().from(bookingsTable).where(and(...conditions)).orderBy(bookingsTable.bookingDate, bookingsTable.bookingTime)
      : await db.select().from(bookingsTable).orderBy(bookingsTable.bookingDate, bookingsTable.bookingTime);

  res.json(ListBookingsResponse.parse(rows));
});

router.post("/bookings", async (req, res): Promise<void> => {
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.insert(bookingsTable).values(parsed.data as any).returning();
  res.status(201).json(GetBookingResponse.parse(booking));

  // Fire-and-forget push notification to all subscribed devices
  setImmediate(() => {
    const date = new Date(String(booking.bookingDate) + "T00:00:00").toLocaleDateString("en-ZA", {
      weekday: "short", day: "numeric", month: "short",
    });
    const time = String(booking.bookingTime).substring(0, 5);
    sendPushToAll({
      title: "New Booking",
      body: `${booking.customerName} — ${date} at ${time}`,
      url: `/bookings/${booking.id}`,
      tag: `booking-${booking.id}`,
    }).catch(() => {});
  });
});

router.get("/bookings/:id", async (req, res): Promise<void> => {
  const params = GetBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, params.data.id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(GetBookingResponse.parse(booking));
});

router.patch("/bookings/:id", async (req, res): Promise<void> => {
  const params = UpdateBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db
    .update(bookingsTable)
    .set({ ...(parsed.data as any), updatedAt: new Date() })
    .where(eq(bookingsTable.id, params.data.id))
    .returning();

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(UpdateBookingResponse.parse(booking));
});

router.delete("/bookings/:id", async (req, res): Promise<void> => {
  const params = DeleteBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [booking] = await db.delete(bookingsTable).where(eq(bookingsTable.id, params.data.id)).returning();
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
