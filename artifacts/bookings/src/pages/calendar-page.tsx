import { useState } from "react";
import { Link } from "wouter";
import { useListBookings } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const STATUS_DOT: Record<string, string> = {
  confirmed: "bg-emerald-500",
  pending: "bg-amber-500",
  cancelled: "bg-red-400",
};

export function CalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-indexed

  const monthStr = `${year}-${String(month + 1).padStart(2, "0")}`;
  const { data: bookings } = useListBookings({ month: monthStr });

  // Build calendar grid
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const bookingsByDay: Record<number, typeof bookings> = {};
  (bookings ?? []).forEach((b) => {
    const day = parseInt(b.bookingDate.split("-")[2], 10);
    if (!bookingsByDay[day]) bookingsByDay[day] = [];
    bookingsByDay[day]!.push(b);
  });

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  };

  const todayDay = today.getFullYear() === year && today.getMonth() === month ? today.getDate() : null;

  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const selectedBookings = selectedDay ? (bookingsByDay[selectedDay] ?? []) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">Calendar</h1>
          <p className="text-muted-foreground mt-1">All appointments by date</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="font-semibold w-36 text-center text-sm">{MONTHS[month]} {year}</span>
          <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="border border-card-border rounded-xl bg-card overflow-hidden">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-card-border">
              {DAYS.map(d => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">{d}</div>
              ))}
            </div>
            {/* Cells */}
            <div className="grid grid-cols-7">
              {cells.map((day, i) => {
                const dayBookings = day ? (bookingsByDay[day] ?? []) : [];
                const isToday = day === todayDay;
                const isSelected = day === selectedDay;
                return (
                  <div
                    key={i}
                    onClick={() => day && setSelectedDay(day === selectedDay ? null : day)}
                    className={`min-h-[72px] border-b border-r border-card-border/50 p-1.5 transition-colors
                      ${day ? "cursor-pointer hover:bg-accent/30" : "bg-muted/20"}
                      ${isSelected ? "bg-accent/50 ring-1 ring-inset ring-primary/30" : ""}
                      ${i % 7 === 6 ? "border-r-0" : ""}
                    `}
                  >
                    {day && (
                      <>
                        <span className={`inline-flex w-6 h-6 items-center justify-center rounded-full text-xs font-medium
                          ${isToday ? "bg-primary text-primary-foreground" : "text-foreground"}
                        `}>
                          {day}
                        </span>
                        <div className="mt-1 space-y-0.5">
                          {dayBookings.slice(0, 2).map((b) => (
                            <div key={b.id} className="flex items-center gap-1">
                              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${STATUS_DOT[b.status] ?? "bg-muted"}`} />
                              <span className="text-[10px] leading-tight text-foreground truncate">{b.customerName.split(" ")[0]}</span>
                            </div>
                          ))}
                          {dayBookings.length > 2 && (
                            <span className="text-[10px] text-muted-foreground">+{dayBookings.length - 2} more</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          {/* Legend */}
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            {Object.entries(STATUS_DOT).map(([s, cls]) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${cls}`} /> {s.charAt(0).toUpperCase() + s.slice(1)}
              </span>
            ))}
          </div>
        </div>

        {/* Day detail panel */}
        <div className="border border-card-border rounded-xl bg-card p-4">
          {selectedDay ? (
            <>
              <h3 className="font-semibold mb-3 text-sm text-foreground">
                {MONTHS[month]} {selectedDay}, {year}
              </h3>
              {selectedBookings.length === 0 ? (
                <p className="text-muted-foreground text-sm">No bookings on this day</p>
              ) : (
                <div className="space-y-3">
                  {selectedBookings.map((b) => (
                    <Link key={b.id} href={`/bookings/${b.id}`}>
                      <div className="rounded-lg border border-card-border p-3 hover:bg-accent/30 cursor-pointer transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-sm">{b.customerName}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{b.bookingTime.substring(0, 5)} · {b.duration} min</p>
                            <p className="text-xs text-muted-foreground">{b.customerLocation}</p>
                            {b.weddingDate && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Wedding: {new Date(b.weddingDate + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
                              </p>
                            )}
                          </div>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0
                            ${b.status === "confirmed" ? "bg-emerald-100 text-emerald-800" : b.status === "cancelled" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                            {b.status}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="h-full flex items-center justify-center py-12">
              <p className="text-muted-foreground text-sm text-center">Click a day on the calendar<br />to see its bookings</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
