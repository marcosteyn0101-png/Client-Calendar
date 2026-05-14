import { Router, type IRouter } from "express";
import { eq, count, sql, gte } from "drizzle-orm";
import { db, bookingsTable, locationsTable } from "@workspace/db";
import {
  GetStatsSummaryResponse,
  GetStatsByLocationResponse,
  GetStatsByStatusResponse,
  GetStatsByLocationMonthResponse,
  GetStatsConversionResponse,
  GetUpcomingBookingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

/**
 * Parse a YYYY-MM or YYYY string from the yearMonth query param and return
 * start/end date strings for a WHERE clause covering that period.
 * YYYY-MM  → single calendar month
 * YYYY     → full calendar year (Jan 1 – Dec 31)
 * Missing / invalid → current month
 */
function parseMonthRange(req: { query: Record<string, unknown> }): { start: string; end: string; yearMonth: string } {
  const raw = String(req.query.yearMonth ?? "");
  const yearOnly = raw.match(/^(\d{4})$/);
  const monthMatch = raw.match(/^(\d{4})-(\d{2})$/);
  const now = new Date();

  if (yearOnly) {
    const year = parseInt(yearOnly[1], 10);
    return {
      start: `${year}-01-01`,
      end: `${year + 1}-01-01`,
      yearMonth: raw,
    };
  }

  const year = monthMatch ? parseInt(monthMatch[1], 10) : now.getFullYear();
  const month = monthMatch ? parseInt(monthMatch[2], 10) : now.getMonth() + 1;
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const yearMonth = `${year}-${String(month).padStart(2, "0")}`;
  return { start, end, yearMonth };
}

router.get("/stats/summary", async (req, res): Promise<void> => {
  const { start, end } = parseMonthRange(req);
  const today = new Date().toISOString().split("T")[0];

  const [totals] = await db
    .select({
      total: count(),
      confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')`,
      pending: sql<number>`count(*) filter (where ${bookingsTable.status} = 'pending')`,
      cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} = 'cancelled')`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.price}::numeric), 0)`,
    })
    .from(bookingsTable)
    .where(sql`${bookingsTable.bookingDate} >= ${start} AND ${bookingsTable.bookingDate} < ${end}`);

  const [upcomingCount] = await db
    .select({ count: count() })
    .from(bookingsTable)
    .where(
      sql`${bookingsTable.bookingDate} >= ${start} AND ${bookingsTable.bookingDate} < ${end} AND ${bookingsTable.bookingDate} >= ${today}`
    );

  res.json(
    GetStatsSummaryResponse.parse({
      totalBookings: totals.total,
      confirmedBookings: Number(totals.confirmed),
      pendingBookings: Number(totals.pending),
      cancelledBookings: Number(totals.cancelled),
      totalRevenue: Number(totals.revenue),
      upcomingThisMonth: upcomingCount.count,
    })
  );
});

router.get("/stats/by-location", async (req, res): Promise<void> => {
  const { start, end } = parseMonthRange(req);

  const rows = await db
    .select({
      locationId: bookingsTable.locationId,
      locationName: locationsTable.name,
      count: count(),
    })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(sql`${bookingsTable.bookingDate} >= ${start} AND ${bookingsTable.bookingDate} < ${end}`)
    .groupBy(bookingsTable.locationId, locationsTable.name)
    .orderBy(bookingsTable.locationId);

  res.json(
    GetStatsByLocationResponse.parse(
      rows.map((r) => ({
        locationId: r.locationId,
        locationName: r.locationName ?? "Unknown",
        count: r.count,
      }))
    )
  );
});

router.get("/stats/by-status", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      status: bookingsTable.status,
      count: count(),
    })
    .from(bookingsTable)
    .groupBy(bookingsTable.status)
    .orderBy(bookingsTable.status);

  res.json(GetStatsByStatusResponse.parse(rows));
});

router.get("/stats/by-location-month", async (req, res): Promise<void> => {
  const { start, end } = parseMonthRange(req);

  const rows = await db
    .select({
      month: sql<string>`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`,
      locationId: bookingsTable.locationId,
      locationName: locationsTable.name,
      count: count(),
    })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(sql`${bookingsTable.bookingDate} >= ${start} AND ${bookingsTable.bookingDate} < ${end}`)
    .groupBy(
      sql`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`,
      bookingsTable.locationId,
      locationsTable.name
    )
    .orderBy(sql`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`, bookingsTable.locationId);

  res.json(
    GetStatsByLocationMonthResponse.parse(
      rows.map((r) => ({
        month: r.month,
        locationId: r.locationId,
        locationName: r.locationName ?? "Unknown",
        count: r.count,
      }))
    )
  );
});

router.get("/stats/conversion", async (req, res): Promise<void> => {
  const { start, end } = parseMonthRange(req);

  const rows = await db
    .select({
      locationId: bookingsTable.locationId,
      locationName: locationsTable.name,
      total: count(),
      purchased: sql<number>`count(*) filter (where ${bookingsTable.purchased} = true)`,
    })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(sql`${bookingsTable.bookingDate} >= ${start} AND ${bookingsTable.bookingDate} < ${end}`)
    .groupBy(bookingsTable.locationId, locationsTable.name)
    .orderBy(bookingsTable.locationId);

  res.json(
    GetStatsConversionResponse.parse(
      rows.map((r) => ({
        locationId: r.locationId,
        locationName: r.locationName ?? "Unknown",
        total: r.total,
        purchased: Number(r.purchased),
        rate: r.total > 0 ? Math.round((Number(r.purchased) / r.total) * 100) : 0,
      }))
    )
  );
});

router.get("/stats/upcoming", async (req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];

  const rows = await db
    .select({
      id: bookingsTable.id,
      locationId: bookingsTable.locationId,
      locationName: locationsTable.name,
      customerName: bookingsTable.customerName,
      customerEmail: bookingsTable.customerEmail,
      customerPhone: bookingsTable.customerPhone,
      customerLocation: bookingsTable.customerLocation,
      bookingDate: bookingsTable.bookingDate,
      weddingDate: bookingsTable.weddingDate,
      bookingTime: bookingsTable.bookingTime,
      duration: bookingsTable.duration,
      price: bookingsTable.price,
      paymentMethod: bookingsTable.paymentMethod,
      paymentStatus: bookingsTable.paymentStatus,
      paymentReference: bookingsTable.paymentReference,
      status: bookingsTable.status,
      notes: bookingsTable.notes,
      numberOfGuests: bookingsTable.numberOfGuests,
      standardDressSize: bookingsTable.standardDressSize,
      triedOnDressesBefore: bookingsTable.triedOnDressesBefore,
      howDidYouHear: bookingsTable.howDidYouHear,
      budget: bookingsTable.budget,
      purchased: bookingsTable.purchased,
      createdAt: bookingsTable.createdAt,
      updatedAt: bookingsTable.updatedAt,
    })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(gte(bookingsTable.bookingDate, today))
    .orderBy(bookingsTable.bookingDate, bookingsTable.bookingTime)
    .limit(10);

  res.json(GetUpcomingBookingsResponse.parse(rows.map((r) => ({ ...r, locationName: r.locationName ?? "Unknown" }))));
});

export default router;
