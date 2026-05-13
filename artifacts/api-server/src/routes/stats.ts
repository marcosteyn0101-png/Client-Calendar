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

function getMonthsBack(req: { query: Record<string, unknown> }, defaultMonths = 6): number {
  const m = parseInt(String(req.query.months ?? ""), 10);
  return m > 0 ? m : defaultMonths;
}

router.get("/stats/summary", async (req, res): Promise<void> => {
  const months = getMonthsBack(req);
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const startOfMonth = `${year}-${month}-01`;
  const endMonth = now.getMonth() === 11 ? "01" : String(now.getMonth() + 2).padStart(2, "0");
  const endYear = now.getMonth() === 11 ? year + 1 : year;
  const endOfMonth = `${endYear}-${endMonth}-01`;
  const today = now.toISOString().split("T")[0];

  const [totals] = await db
    .select({
      total: count(),
      confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')`,
      pending: sql<number>`count(*) filter (where ${bookingsTable.status} = 'pending')`,
      cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} = 'cancelled')`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.price}::numeric), 0)`,
    })
    .from(bookingsTable)
    .where(sql`${bookingsTable.bookingDate} >= (current_date - (${months} || ' months')::interval)`);

  const [upcomingCount] = await db
    .select({ count: count() })
    .from(bookingsTable)
    .where(
      sql`${bookingsTable.bookingDate} >= ${startOfMonth} AND ${bookingsTable.bookingDate} < ${endOfMonth} AND ${bookingsTable.bookingDate} >= ${today}`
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
  const months = getMonthsBack(req);

  const rows = await db
    .select({
      locationId: bookingsTable.locationId,
      locationName: locationsTable.name,
      count: count(),
    })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(sql`${bookingsTable.bookingDate} >= (current_date - (${months} || ' months')::interval)`)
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
  const months = getMonthsBack(req);

  const rows = await db
    .select({
      month: sql<string>`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`,
      locationId: bookingsTable.locationId,
      locationName: locationsTable.name,
      count: count(),
    })
    .from(bookingsTable)
    .leftJoin(locationsTable, eq(bookingsTable.locationId, locationsTable.id))
    .where(sql`${bookingsTable.bookingDate} >= (current_date - (${months} || ' months')::interval)`)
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
  const months = getMonthsBack(req);

  const rows = await db
    .select({
      month: sql<string>`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`,
      total: count(),
      purchased: sql<number>`count(*) filter (where ${bookingsTable.purchased} = true)`,
    })
    .from(bookingsTable)
    .where(sql`${bookingsTable.bookingDate} >= (current_date - (${months} || ' months')::interval)`)
    .groupBy(sql`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${bookingsTable.bookingDate}, 'YYYY-MM')`);

  res.json(
    GetStatsConversionResponse.parse(
      rows.map((r) => ({
        month: r.month,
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
    .select()
    .from(bookingsTable)
    .where(gte(bookingsTable.bookingDate, today))
    .orderBy(bookingsTable.bookingDate, bookingsTable.bookingTime)
    .limit(10);

  res.json(GetUpcomingBookingsResponse.parse(rows));
});

export default router;
