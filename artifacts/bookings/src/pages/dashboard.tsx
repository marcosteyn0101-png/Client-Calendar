import { Link } from "wouter";
import {
  useGetStatsSummary,
  useGetStatsByLocation,
  useGetUpcomingBookings,
  useGetStatsConversion,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { CalendarDays, CheckCircle2, Clock, ChevronLeft, ChevronRight, ShoppingBag, TrendingUp, MapPin } from "lucide-react";
import { useState } from "react";

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_ABBR  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function currentYear() { return new Date().getFullYear(); }

function currentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatYearMonth(ym: string) {
  const [y, m] = ym.split("-");
  return `${MONTH_NAMES[parseInt(m, 10) - 1]} ${y}`;
}

function stepMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function MonthPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const max = currentYearMonth();
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(stepMonth(value, -1))}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors"
        aria-label="Previous month"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <div className="relative">
        <input
          type="month"
          value={value}
          max={max}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="appearance-none bg-background border border-border rounded-lg px-3 py-1.5 text-sm font-medium text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/40 pr-8"
        />
      </div>
      <button
        onClick={() => { const next = stepMonth(value, 1); if (next <= max) onChange(next); }}
        disabled={value >= max}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Next month"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function YearPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const maxYear = currentYear();
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(value - 1)}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors"
        aria-label="Previous year"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <div className="min-w-[72px] text-center bg-background border border-border rounded-lg px-3 py-1.5 text-sm font-medium text-foreground select-none">
        {value}
      </div>
      <button
        onClick={() => { if (value < maxYear) onChange(value + 1); }}
        disabled={value >= maxYear}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Next year"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

type PeriodMode = "monthly" | "yearly";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    confirmed: "bg-emerald-100 text-emerald-800",
    pending: "bg-amber-100 text-amber-800",
    cancelled: "bg-red-100 text-red-800",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[status] ?? "bg-muted text-muted-foreground"}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function formatDate(date: string | Date) {
  const s = String(date).substring(0, 10);
  return new Date(s + "T00:00:00").toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
}

export function Dashboard() {
  const [mode, setMode] = useState<PeriodMode>("monthly");
  const [yearMonth, setYearMonth] = useState(currentYearMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const apiPeriod = mode === "yearly" ? String(selectedYear) : yearMonth;
  const periodLabel = mode === "yearly" ? String(selectedYear) : formatYearMonth(yearMonth);

  const { data: summary, isLoading: summaryLoading } = useGetStatsSummary({ yearMonth: apiPeriod });
  const { data: byLocation, isLoading: locLoading } = useGetStatsByLocation({ yearMonth: apiPeriod });
  const { data: conversionData, isLoading: convLoading } = useGetStatsConversion({ yearMonth: apiPeriod });
  const { data: upcoming, isLoading: upLoading } = useGetUpcomingBookings();

  const stats = [
    { label: "Total Bookings", value: summary?.totalBookings, icon: CalendarDays },
    { label: "Confirmed", value: summary?.confirmedBookings, icon: CheckCircle2 },
    { label: "Upcoming", value: summary?.upcomingThisMonth, icon: Clock },
  ];

  const LOCATION_COLORS: Record<number, string> = { 1: "#4a90d9", 2: "#e8824a" };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-2xl text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{periodLabel}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {/* Mode toggle */}
          <div className="flex rounded-lg border border-border overflow-hidden text-xs font-medium">
            <button
              onClick={() => setMode("monthly")}
              className={`px-3 py-1.5 transition-colors ${mode === "monthly" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setMode("yearly")}
              className={`px-3 py-1.5 transition-colors ${mode === "yearly" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
            >
              Yearly
            </button>
          </div>
          {/* Picker */}
          {mode === "monthly" ? (
            <MonthPicker value={yearMonth} onChange={setYearMonth} />
          ) : (
            <YearPicker value={selectedYear} onChange={setSelectedYear} />
          )}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border border-card-border">
              <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">{s.label}</p>
                    {summaryLoading ? (
                      <Skeleton className="h-8 w-16 mt-1" />
                    ) : (
                      <p className="text-2xl font-bold mt-1 text-foreground">{s.value ?? "—"}</p>
                    )}
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Bookings by Location */}
      <Card className="border border-card-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Bookings by Location</CardTitle>
        </CardHeader>
        <CardContent>
          {locLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : !byLocation?.length ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No bookings in {periodLabel}</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={byLocation} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
                <XAxis dataKey="locationName" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }}
                  formatter={(v: number) => [v, "Bookings"]}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {(byLocation ?? []).map((entry, i) => (
                    <Cell key={entry.locationName} fill={i === 0 ? "#4a90d9" : "#e8824a"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Conversion stats */}
      <Card className="border border-card-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Sales Conversion by Location</CardTitle>
        </CardHeader>
        <CardContent>
          {convLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : !conversionData?.length ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No bookings in {periodLabel}</p>
          ) : (
            <div className="space-y-3">
              {conversionData.map((loc) => {
                const color = LOCATION_COLORS[loc.locationId] ?? "#888";
                return (
                  <div key={loc.locationId} className="rounded-lg border border-border overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold" style={{ borderLeft: `4px solid ${color}` }}>
                      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                      {loc.locationName}
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
                      {[
                        { label: "Bookings", value: loc.total, Icon: CalendarDays },
                        { label: "Purchased", value: loc.purchased, Icon: ShoppingBag },
                        { label: "Conversion", value: `${loc.rate}%`, Icon: TrendingUp },
                      ].map(({ label, value, Icon }) => (
                        <div key={label} className="flex flex-col gap-0.5 px-2 sm:px-4 py-3 bg-muted/30 min-w-0">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Icon className="w-3 h-3 shrink-0" />
                            <span className="text-[10px] uppercase tracking-wide leading-tight">{label}</span>
                          </div>
                          <p className="text-lg sm:text-xl font-bold text-foreground">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming */}
      <Card className="border border-card-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Upcoming Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          {upLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !upcoming?.length ? (
            <p className="text-muted-foreground text-sm py-4 text-center">No upcoming appointments</p>
          ) : (
            <div className="divide-y divide-border">
              {upcoming.map((b) => (
                <Link key={b.id} href={`/bookings/${b.id}`}>
                  <div className="flex items-center justify-between py-3 hover:bg-muted/30 -mx-2 px-2 rounded cursor-pointer transition-colors">
                    <div>
                      <p className="font-medium text-sm">{b.customerName}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(b.bookingDate)} at {b.bookingTime.substring(0, 5)} · {b.locationName}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
