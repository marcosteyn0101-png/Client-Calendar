import { useState } from "react";
import { Link } from "wouter";
import { useListBookings } from "@workspace/api-client-react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

const EVENT_COLORS: Record<number, { bg: string; text: string }> = {
  1: { bg: "#4a90d9", text: "#fff" },   // Johannesburg — blue
  2: { bg: "#e8824a", text: "#fff" },   // Cape Town — orange
};
const FALLBACK_COLOR = { bg: "#7c6fd4", text: "#fff" };

function getEventColor(locationId: number, status: string) {
  if (status === "cancelled") return { bg: "#e05252", text: "#fff" };
  if (status === "pending") {
    const base = EVENT_COLORS[locationId] ?? FALLBACK_COLOR;
    return { bg: base.bg + "bb", text: "#fff" };
  }
  return EVENT_COLORS[locationId] ?? FALLBACK_COLOR;
}

function formatTime(t: string) {
  return t.substring(0, 5);
}

export function CalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const monthStr = `${year}-${String(month + 1).padStart(2, "0")}`;
  const { data: bookings, isLoading } = useListBookings({ month: monthStr });

  // Calendar grid — Monday-first
  const firstDayOfMonth = new Date(year, month, 1);
  const firstDayDow = firstDayOfMonth.getDay(); // 0=Sun
  const leadingBlanks = firstDayDow === 0 ? 6 : firstDayDow - 1; // Mon-first offset
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const bookingsByDay: Record<number, NonNullable<typeof bookings>> = {};
  (bookings ?? []).forEach((b) => {
    const raw = b.bookingDate as unknown as string | Date;
    const dateStr = typeof raw === "string" ? raw : raw.toISOString();
    const day = parseInt(dateStr.substring(8, 10), 10);
    if (!bookingsByDay[day]) bookingsByDay[day] = [];
    bookingsByDay[day]!.push(b);
  });

  const todayDay = today.getFullYear() === year && today.getMonth() === month ? today.getDate() : null;

  const prevMonth = () => {
    if (month === 0) { setYear((y) => y - 1); setMonth(11); }
    else setMonth((m) => m - 1);
    setSelectedDay(null);
  };
  const nextMonth = () => {
    if (month === 11) { setYear((y) => y + 1); setMonth(0); }
    else setMonth((m) => m + 1);
    setSelectedDay(null);
  };
  const goToday = () => {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
    setSelectedDay(today.getDate());
  };

  const selectedBookings = selectedDay ? (bookingsByDay[selectedDay] ?? []) : [];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Calendar</h1>
          <p className="text-sm text-muted-foreground mt-0.5">All appointments by date</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={goToday}
            className="hidden sm:flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Today
          </button>
          <div className="flex items-center gap-1 bg-card border border-border rounded-md overflow-hidden">
            <button
              onClick={prevMonth}
              className="p-2 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1.5 text-sm font-semibold text-foreground min-w-[140px] text-center">
              {MONTHS[month]} {year}
            </span>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        {/* Calendar grid */}
        <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-border" style={{ background: "hsl(220 15% 97%)" }}>
            {DAYS.map((d) => (
              <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2.5 uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, i) => {
              const dayBookings = day ? (bookingsByDay[day] ?? []) : [];
              const isToday = day === todayDay;
              const isSelected = day === selectedDay;
              const isWeekend = (i % 7 === 5) || (i % 7 === 6); // Sat/Sun

              return (
                <div
                  key={i}
                  onClick={() => day && setSelectedDay(day === selectedDay ? null : day)}
                  className="border-b border-r border-border/60 transition-colors"
                  style={{
                    minHeight: 88,
                    background: isSelected
                      ? "hsl(220 60% 97%)"
                      : !day
                      ? "hsl(220 15% 98%)"
                      : isWeekend
                      ? "hsl(220 20% 98.5%)"
                      : "white",
                    cursor: day ? "pointer" : "default",
                    outline: isSelected ? "2px inset hsl(142 60% 42% / 0.3)" : "none",
                  }}
                >
                  {day && (
                    <div className="p-1.5">
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className="inline-flex w-6 h-6 items-center justify-center rounded-full text-xs font-semibold"
                          style={
                            isToday
                              ? { background: "hsl(142 60% 42%)", color: "white" }
                              : { color: "hsl(220 15% 35%)" }
                          }
                        >
                          {day}
                        </span>
                        {dayBookings.length > 0 && (
                          <span className="text-[10px] text-muted-foreground font-medium">
                            {dayBookings.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-0.5">
                        {dayBookings.slice(0, 3).map((b) => {
                          const col = getEventColor(b.locationId, b.status);
                          return (
                            <div
                              key={b.id}
                              className="rounded px-1.5 py-0.5 text-[10px] leading-tight truncate font-medium"
                              style={{ background: col.bg, color: col.text }}
                              title={`${b.customerName} — ${formatTime(b.bookingTime)}`}
                            >
                              {formatTime(b.bookingTime)} {b.customerName.split(" ")[0]}
                            </div>
                          );
                        })}
                        {dayBookings.length > 3 && (
                          <div className="text-[10px] text-muted-foreground pl-1">
                            +{dayBookings.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Day detail panel */}
        <div className="w-72 shrink-0 hidden lg:block">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-border" style={{ background: "hsl(220 15% 97%)" }}>
              <p className="text-sm font-semibold text-foreground">
                {selectedDay
                  ? `${MONTHS[month]} ${selectedDay}, ${year}`
                  : "Select a day"}
              </p>
              {selectedDay && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedBookings.length === 0 ? "No bookings" : `${selectedBookings.length} booking${selectedBookings.length !== 1 ? "s" : ""}`}
                </p>
              )}
            </div>

            <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto">
              {!selectedDay && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Click any day on the calendar to see its bookings
                </p>
              )}
              {selectedDay && selectedBookings.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No bookings on this day
                </p>
              )}
              {selectedBookings.map((b) => {
                const col = getEventColor(b.locationId, b.status);
                const raw = b.weddingDate as unknown as string | Date | null | undefined;
                const weddingStr = raw
                  ? new Date(typeof raw === "string" ? raw + "T00:00:00" : raw).toLocaleDateString("en-ZA", {
                      day: "numeric", month: "short", year: "numeric",
                    })
                  : null;

                return (
                  <Link key={b.id} href={`/bookings/${b.id}`}>
                    <div className="rounded-lg border border-border hover:border-border/80 hover:shadow-sm transition-all cursor-pointer overflow-hidden">
                      <div className="h-1 w-full" style={{ background: col.bg }} />
                      <div className="p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{b.customerName}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {formatTime(b.bookingTime)} · {b.duration} min
                            </p>
                            {weddingStr && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Wedding: {weddingStr}
                              </p>
                            )}
                          </div>
                          <span
                            className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize"
                            style={
                              b.status === "confirmed"
                                ? { background: "#dcfce7", color: "#166534" }
                                : b.status === "cancelled"
                                ? { background: "#fee2e2", color: "#991b1b" }
                                : { background: "#fef9c3", color: "#854d0e" }
                            }
                          >
                            {b.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 bg-card border border-border rounded-xl p-3 shadow-sm">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Locations</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: "#4a90d9" }} />
                <span className="text-xs text-foreground">Johannesburg</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: "#e8824a" }} />
                <span className="text-xs text-foreground">Cape Town</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: "#e05252" }} />
                <span className="text-xs text-foreground">Cancelled</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="text-center text-sm text-muted-foreground py-4">Loading bookings…</div>
      )}
    </div>
  );
}
