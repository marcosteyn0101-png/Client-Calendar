import { Link } from "wouter";
import { useGetStatsSummary, useGetStatsByLocation, useGetStatsByStatus, useGetUpcomingBookings } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { CalendarDays, CheckCircle2, Clock, TrendingUp } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  confirmed: "hsl(var(--chart-1))",
  pending: "hsl(var(--chart-2))",
  cancelled: "hsl(var(--chart-3))",
};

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
  const { data: summary, isLoading: summaryLoading } = useGetStatsSummary();
  const { data: byLocation, isLoading: locLoading } = useGetStatsByLocation();
  const { data: byStatus, isLoading: statusLoading } = useGetStatsByStatus();
  const { data: upcoming, isLoading: upLoading } = useGetUpcomingBookings();

  const stats = [
    { label: "Total Bookings", value: summary?.totalBookings, icon: CalendarDays, sub: "All time" },
    { label: "Confirmed", value: summary?.confirmedBookings, icon: CheckCircle2, sub: "Active appointments" },
    { label: "This Month", value: summary?.upcomingThisMonth, icon: Clock, sub: "Upcoming" },
    { label: "Revenue", value: summary ? `R ${summary.totalRevenue.toLocaleString("en-ZA", { minimumFractionDigits: 0 })}` : undefined, icon: TrendingUp, sub: "Total collected" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Overview of your boutique bookings</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                    <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* By Location */}
        <Card className="border border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Bookings by Location</CardTitle>
          </CardHeader>
          <CardContent>
            {locLoading ? <Skeleton className="h-40 w-full" /> : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={byLocation ?? []} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
                  <XAxis dataKey="locationName" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }}
                    formatter={(v: number) => [v, "Bookings"]}
                  />
                  <Bar dataKey="count" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* By Status */}
        <Card className="border border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Bookings by Status</CardTitle>
          </CardHeader>
          <CardContent>
            {statusLoading ? <Skeleton className="h-40 w-full" /> : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={byStatus ?? []} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
                  <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }}
                    formatter={(v: number) => [v, "Bookings"]}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {(byStatus ?? []).map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? "hsl(var(--chart-5))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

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
                      <p className="text-xs text-muted-foreground">{formatDate(b.bookingDate)} at {b.bookingTime.substring(0, 5)} · {b.customerLocation}</p>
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
