import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useListBookings } from "@workspace/api-client-react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 – 21:00

const EVENT_COLORS: Record<number, { bg: string; text: string }> = {
  1: { bg: "#4a90d9", text: "#fff" },
  2: { bg: "#e8824a", text: "#fff" },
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

function formatTime(t: string) { return t.substring(0, 5); }

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toMonthStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function getWeekStart(d: Date) {
  const r = new Date(d);
  const dow = r.getDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  r.setDate(r.getDate() + offset);
  return r;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function getBookingDateStr(bookingDate: unknown) {
  const raw = bookingDate as string | Date;
  const s = typeof raw === "string" ? raw : raw.toISOString();
  return s.substring(0, 10);
}

type CalView = "month" | "week" | "day";

// ─── Legend ──────────────────────────────────────────────────────────────────

function Legend() {
  return (
    <div className="bg-card border border-border rounded-xl p-3 shadow-sm">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Locations</p>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: "#4a90d9" }} />
          <span className="text-xs text-foreground">Pretoria</span>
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
  );
}

// ─── Month view ───────────────────────────────────────────────────────────────

interface BookingRow {
  id: number;
  customerName: string;
  customerLocation?: string | null;
  bookingDate: string | Date;
  bookingTime: string;
  duration: number;
  locationId: number;
  status: string;
  weddingDate?: string | Date | null;
  purchased?: boolean | null;
  notes?: string | null;
}

function MonthView({
  focusDate,
  bookings,
  today,
  onDayFocus,
  onSwitchToDay,
}: {
  focusDate: Date;
  bookings: BookingRow[];
  today: Date;
  onDayFocus: (d: Date) => void;
  onSwitchToDay: () => void;
}) {
  const year = focusDate.getFullYear();
  const month = focusDate.getMonth();

  const firstDayDow = new Date(year, month, 1).getDay();
  const leadingBlanks = firstDayDow === 0 ? 6 : firstDayDow - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const bookingsByDay: Record<number, BookingRow[]> = {};
  bookings.forEach((b) => {
    const dateStr = getBookingDateStr(b.bookingDate);
    const [y, m, d] = dateStr.split("-").map(Number);
    if (y === year && m === month + 1) {
      if (!bookingsByDay[d!]) bookingsByDay[d!] = [];
      bookingsByDay[d!]!.push(b);
    }
  });

  const selectedDay = isSameDay(focusDate, new Date(year, month, focusDate.getDate()))
    && focusDate.getMonth() === month ? focusDate.getDate() : null;
  const selectedBookings = selectedDay ? (bookingsByDay[selectedDay] ?? []) : [];

  return (
    <div className="flex gap-4">
      <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-7 border-b border-border" style={{ background: "hsl(30 50% 98%)" }}>
          {DAYS_SHORT.map((d) => (
            <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2.5 uppercase tracking-wide">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            const dayBookings = day ? (bookingsByDay[day] ?? []) : [];
            const cellDate = day ? new Date(year, month, day) : null;
            const isToday = cellDate ? isSameDay(cellDate, today) : false;
            const isSelected = day === selectedDay;
            const isWeekend = (i % 7 === 5) || (i % 7 === 6);

            return (
              <div
                key={i}
                onClick={() => day && onDayFocus(new Date(year, month, day))}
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
                        <span className="text-[10px] text-muted-foreground font-medium">{dayBookings.length}</span>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      {dayBookings.slice(0, 3).map((b) => {
                        const col = getEventColor(b.locationId, b.status);
                        return (
                          <Link
                            key={b.id}
                            href={`/bookings/${b.id}`}
                            onClick={(e: React.MouseEvent) => e.stopPropagation()}
                          >
                            <div
                              className="rounded px-1.5 py-0.5 text-[10px] leading-tight truncate font-medium hover:opacity-80 transition-opacity"
                              style={{ background: col.bg, color: col.text }}
                              title={`${b.customerName} — ${formatTime(b.bookingTime)}`}
                            >
                              {formatTime(b.bookingTime)} {b.customerName.split(" ")[0]}
                            </div>
                          </Link>
                        );
                      })}
                      {dayBookings.length > 3 && (
                        <div className="text-[10px] text-muted-foreground pl-1">+{dayBookings.length - 3} more</div>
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
      <div className="w-72 shrink-0 hidden lg:flex flex-col gap-3">
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between" style={{ background: "hsl(30 50% 98%)" }}>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {selectedDay ? `${MONTHS[month]} ${selectedDay}, ${year}` : "Select a day"}
              </p>
              {selectedDay && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedBookings.length === 0 ? "No bookings" : `${selectedBookings.length} booking${selectedBookings.length !== 1 ? "s" : ""}`}
                </p>
              )}
            </div>
            {selectedDay && (
              <button
                onClick={onSwitchToDay}
                className="text-xs text-primary font-medium hover:underline"
              >
                Day view
              </button>
            )}
          </div>
          <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto">
            {!selectedDay && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Click any day to see its bookings
              </p>
            )}
            {selectedDay && selectedBookings.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No bookings on this day</p>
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
                  <div className="rounded-lg border border-border hover:shadow-sm transition-all cursor-pointer overflow-hidden">
                    <div className="h-1 w-full" style={{ background: col.bg }} />
                    <div className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{b.customerName}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{formatTime(b.bookingTime)} · {b.duration} min</p>
                          {weddingStr && (
                            <p className="text-xs text-muted-foreground mt-0.5">Wedding: {weddingStr}</p>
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
        <Legend />
      </div>
    </div>
  );
}

// ─── Week view ────────────────────────────────────────────────────────────────

function WeekView({
  weekStart,
  bookings,
  today,
}: {
  weekStart: Date;
  bookings: BookingRow[];
  today: Date;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const byDayHour: Record<string, Record<number, BookingRow[]>> = {};
  bookings.forEach((b) => {
    const dateStr = getBookingDateStr(b.bookingDate);
    const hour = parseInt(b.bookingTime.substring(0, 2), 10);
    if (!byDayHour[dateStr]) byDayHour[dateStr] = {};
    if (!byDayHour[dateStr]![hour]) byDayHour[dateStr]![hour] = [];
    byDayHour[dateStr]![hour]!.push(b);
  });

  return (
    <div className="flex gap-4">
      <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        {/* Day header row */}
        <div className="grid border-b border-border" style={{ gridTemplateColumns: "56px repeat(7, 1fr)" }}>
          <div className="border-r border-border/60" />
          {days.map((day) => {
            const isToday = isSameDay(day, today);
            return (
              <div key={toDateStr(day)} className={`text-center py-2 border-l border-border/60 ${isToday ? "bg-primary/5" : ""}`}>
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                  {DAYS_SHORT[(day.getDay() + 6) % 7]}
                </div>
                <div
                  className="inline-flex w-7 h-7 items-center justify-center rounded-full text-sm font-bold mt-0.5"
                  style={isToday ? { background: "hsl(142 60% 42%)", color: "white" } : { color: "hsl(220 15% 25%)" }}
                >
                  {day.getDate()}
                </div>
                {day.getMonth() !== days[0]!.getMonth() && (
                  <div className="text-[9px] text-muted-foreground">{MONTHS_SHORT[day.getMonth()]}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Time rows */}
        <div className="overflow-y-auto" style={{ maxHeight: 580 }}>
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="grid border-b border-border/40"
              style={{ gridTemplateColumns: "56px repeat(7, 1fr)", minHeight: 56 }}
            >
              <div className="border-r border-border/60 text-right pr-2 pt-1.5 text-[11px] text-muted-foreground font-medium shrink-0">
                {String(hour).padStart(2, "0")}:00
              </div>
              {days.map((day) => {
                const dateStr = toDateStr(day);
                const cellBookings = byDayHour[dateStr]?.[hour] ?? [];
                const isToday = isSameDay(day, today);
                return (
                  <div
                    key={dateStr}
                    className={`border-l border-border/60 p-0.5 space-y-0.5 ${isToday ? "bg-primary/[0.025]" : ""}`}
                  >
                    {cellBookings.map((b) => {
                      const col = getEventColor(b.locationId, b.status);
                      return (
                        <Link key={b.id} href={`/bookings/${b.id}`}>
                          <div
                            className="rounded px-1.5 py-1 text-[10px] leading-tight font-medium cursor-pointer hover:opacity-80 transition-opacity"
                            style={{ background: col.bg, color: col.text }}
                            title={`${b.customerName} · ${formatTime(b.bookingTime)} · ${b.duration}min`}
                          >
                            <div className="font-semibold truncate">{b.customerName.split(" ")[0]}</div>
                            <div className="opacity-80">{formatTime(b.bookingTime)}</div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="w-44 shrink-0 hidden lg:block">
        <Legend />
      </div>
    </div>
  );
}

// ─── Day view ─────────────────────────────────────────────────────────────────

function DayView({
  focusDate,
  bookings,
  today,
}: {
  focusDate: Date;
  bookings: BookingRow[];
  today: Date;
}) {
  const dateStr = toDateStr(focusDate);
  const dayBookings = bookings
    .filter((b) => getBookingDateStr(b.bookingDate) === dateStr)
    .sort((a, b) => a.bookingTime.localeCompare(b.bookingTime));

  const byHour: Record<number, BookingRow[]> = {};
  dayBookings.forEach((b) => {
    const h = parseInt(b.bookingTime.substring(0, 2), 10);
    if (!byHour[h]) byHour[h] = [];
    byHour[h]!.push(b);
  });

  const isToday = isSameDay(focusDate, today);
  const currentHour = isToday ? today.getHours() : -1;

  return (
    <div className="flex gap-4">
      <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        {/* Day header */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between" style={{ background: "hsl(30 50% 98%)" }}>
          <div>
            <p className="font-semibold text-sm text-foreground">
              {focusDate.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {dayBookings.length} booking{dayBookings.length !== 1 ? "s" : ""}
            </p>
          </div>
          {isToday && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "hsl(142 60% 42%)", color: "white" }}>
              Today
            </span>
          )}
        </div>

        {/* Time slots */}
        <div className="overflow-y-auto" style={{ maxHeight: 580 }}>
          {HOURS.map((hour) => {
            const cellBookings = byHour[hour] ?? [];
            const isCurrentHour = hour === currentHour;
            return (
              <div
                key={hour}
                className={`flex border-b border-border/40 ${isCurrentHour ? "bg-primary/5" : ""}`}
                style={{ minHeight: 64 }}
              >
                <div className="w-16 shrink-0 text-right pr-3 pt-3 text-xs text-muted-foreground font-medium">
                  {String(hour).padStart(2, "0")}:00
                </div>
                <div className="flex-1 border-l border-border/60 p-2 space-y-1.5">
                  {isCurrentHour && cellBookings.length === 0 && (
                    <div className="h-0.5 w-full rounded-full" style={{ background: "hsl(142 60% 42% / 0.4)" }} />
                  )}
                  {cellBookings.map((b) => {
                    const col = getEventColor(b.locationId, b.status);
                    return (
                      <Link key={b.id} href={`/bookings/${b.id}`}>
                        <div
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 cursor-pointer hover:opacity-80 transition-opacity"
                          style={{ background: col.bg, color: col.text }}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold truncate">{b.customerName}</div>
                            <div className="text-xs opacity-80 mt-0.5">
                              {formatTime(b.bookingTime)} · {b.duration} min · {b.customerLocation ?? "–"}
                            </div>
                          </div>
                          <span
                            className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize"
                            style={{ background: "rgba(0,0,0,0.2)", color: col.text }}
                          >
                            {b.status}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-44 shrink-0 hidden lg:block">
        <Legend />
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function CalendarPage() {
  const today = new Date();
  const [view, setView] = useState<CalView>("month");
  const [focusDate, setFocusDate] = useState(today);

  const primaryMonth = toMonthStr(focusDate);
  const weekStart = getWeekStart(focusDate);
  const weekEnd = addDays(weekStart, 6);
  const secondaryMonth = toMonthStr(weekEnd);

  const { data: primaryData, isLoading: l1 } = useListBookings({ month: primaryMonth });
  const { data: secondaryData, isLoading: l2 } = useListBookings({ month: secondaryMonth });
  const isLoading = l1 || (view === "week" && l2);

  const bookings = useMemo(() => {
    const all = [...(primaryData ?? []), ...(secondaryData ?? [])];
    const seen = new Set<number>();
    return all.filter((b) => {
      if (seen.has(b.id)) return false;
      seen.add(b.id);
      return true;
    });
  }, [primaryData, secondaryData]);

  const navigate = (delta: number) => {
    setFocusDate((prev) => {
      const d = new Date(prev);
      if (view === "month") d.setMonth(d.getMonth() + delta);
      else if (view === "week") d.setDate(d.getDate() + delta * 7);
      else d.setDate(d.getDate() + delta);
      return d;
    });
  };

  const goToday = () => setFocusDate(new Date());

  const weekEndSameMonth = weekEnd.getMonth() === weekStart.getMonth();
  const periodLabel =
    view === "month"
      ? `${MONTHS[focusDate.getMonth()]} ${focusDate.getFullYear()}`
      : view === "week"
      ? weekEndSameMonth
        ? `${MONTHS_SHORT[weekStart.getMonth()]} ${weekStart.getDate()} – ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`
        : `${MONTHS_SHORT[weekStart.getMonth()]} ${weekStart.getDate()} – ${MONTHS_SHORT[weekEnd.getMonth()]} ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`
      : focusDate.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-2xl text-foreground">Calendar</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{periodLabel}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* View toggle */}
          <div className="flex rounded-lg border border-border overflow-hidden text-xs font-medium">
            {(["month", "week", "day"] as CalView[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1.5 capitalize transition-colors ${
                  view === v
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Today */}
          <button
            onClick={goToday}
            className="hidden sm:flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Today
          </button>

          {/* Prev / Next */}
          <div className="flex items-center gap-1 bg-card border border-border rounded-md overflow-hidden">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1.5 text-sm font-semibold text-foreground min-w-[140px] text-center select-none">
              {periodLabel}
            </span>
            <button
              onClick={() => navigate(1)}
              className="p-2 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Views */}
      {view === "month" && (
        <MonthView
          focusDate={focusDate}
          bookings={bookings}
          today={today}
          onDayFocus={setFocusDate}
          onSwitchToDay={() => setView("day")}
        />
      )}
      {view === "week" && (
        <WeekView
          weekStart={weekStart}
          bookings={bookings}
          today={today}
        />
      )}
      {view === "day" && (
        <DayView
          focusDate={focusDate}
          bookings={bookings}
          today={today}
        />
      )}

      {isLoading && (
        <div className="text-center text-sm text-muted-foreground py-4">Loading bookings…</div>
      )}
    </div>
  );
}
