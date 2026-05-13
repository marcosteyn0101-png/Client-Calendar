import { useRoute, useLocation } from "wouter";
import { useGetBooking, useDeleteBooking, useListLocations } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { BookingForm } from "./booking-form";

function Detail({ label, value, children }: { label: string; value?: string | number | null; children?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">{label}</p>
      {children ? (
        <div className="mt-0.5">{children}</div>
      ) : (
        <p className="text-sm font-medium text-foreground">{value ?? <span className="text-muted-foreground italic">—</span>}</p>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-card-border rounded-xl bg-card p-5">
      <h3 className="font-semibold text-sm text-foreground mb-4 pb-3 border-b border-card-border">{title}</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">{children}</div>
    </div>
  );
}

export function BookingDetail() {
  const [, params] = useRoute("/bookings/:id");
  const [, navigate] = useLocation();
  const id = parseInt(params?.id ?? "", 10);
  const [editing, setEditing] = useState(false);

  const { data: booking, isLoading } = useGetBooking(id, { query: { enabled: !!id, queryKey: ["/bookings", id] } });
  const { data: locations } = useListLocations();
  const deleteMutation = useDeleteBooking();

  const locationName = locations?.find(l => l.id === booking?.locationId)?.name;

  const handleDelete = () => {
    if (!confirm("Are you sure you want to delete this booking?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => navigate("/bookings"),
    });
  };

  if (editing && booking) {
    return <BookingForm existingBooking={booking} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/bookings")} className="flex-shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            {isLoading ? <Skeleton className="h-8 w-48" /> : (
              <h1 className="text-2xl font-bold text-foreground">{booking?.customerName}</h1>
            )}
            {isLoading ? <Skeleton className="h-4 w-32 mt-1" /> : (
              <p className="text-muted-foreground text-sm mt-0.5">
                Booking #{id} · {locationName ?? `Location ${booking?.locationId}`}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={isLoading}>
            <Pencil className="w-3.5 h-3.5 mr-1.5" /> Edit
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isLoading || deleteMutation.isPending}>
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : !booking ? (
        <div className="text-center py-16 text-muted-foreground">Booking not found.</div>
      ) : (
        <div className="space-y-4">
          <Section title="Appointment">
            <Detail label="Booking Date" value={new Date(String(booking.bookingDate).substring(0, 10) + "T00:00:00").toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />
            <Detail label="Time" value={booking.bookingTime.substring(0, 5)} />
            <Detail label="Duration" value={`${booking.duration} minutes`} />
            <Detail label="Location" value={locationName ?? `Location ${booking.locationId}`} />
            <Detail label="Wedding Date" value={booking.weddingDate ? new Date(String(booking.weddingDate).substring(0, 10) + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }) : null} />
            <Detail label="Status">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                ${booking.status === "confirmed" ? "bg-emerald-100 text-emerald-800" : booking.status === "cancelled" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
              </span>
            </Detail>
          </Section>

          <Section title="Client Details">
            <Detail label="Name" value={booking.customerName} />
            <Detail label="Email" value={booking.customerEmail} />
            <Detail label="Phone" value={booking.customerPhone} />
            <Detail label="Location (City)" value={booking.customerLocation} />
            <Detail label="Guests Attending" value={booking.numberOfGuests} />
            <Detail label="How Did They Hear" value={booking.howDidYouHear} />
          </Section>

          <Section title="Dress Details">
            <Detail label="Dress Size" value={booking.standardDressSize ?? null} />
            <Detail label="Tried On Before" value={booking.triedOnDressesBefore} />
            <Detail label="Budget" value={booking.budget} />
          </Section>

          <Section title="Payment">
            <Detail label="Booking Fee" value={`R ${Number(booking.price).toLocaleString("en-ZA", { minimumFractionDigits: 2 })}`} />
            <Detail label="Payment Method" value={booking.paymentMethod} />
            <Detail label="Payment Status">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                ${booking.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {booking.paymentStatus.charAt(0).toUpperCase() + booking.paymentStatus.slice(1)}
              </span>
            </Detail>
            <Detail label="Payment Reference" value={booking.paymentReference} />
          </Section>

          {booking.notes && (
            <div className="border border-card-border rounded-xl bg-card p-5">
              <h3 className="font-semibold text-sm text-foreground mb-3 pb-3 border-b border-card-border">Notes</h3>
              <p className="text-sm text-foreground whitespace-pre-wrap">{booking.notes}</p>
            </div>
          )}

          <div className="text-xs text-muted-foreground flex gap-6 pt-2">
            <span>Created: {new Date(booking.createdAt).toLocaleDateString("en-ZA")}</span>
            <span>Updated: {new Date(booking.updatedAt).toLocaleDateString("en-ZA")}</span>
          </div>
        </div>
      )}
    </div>
  );
}
