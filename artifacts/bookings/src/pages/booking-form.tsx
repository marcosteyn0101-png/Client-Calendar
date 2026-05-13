import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateBooking, useUpdateBooking, useListLocations, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";

type Booking = {
  id: number;
  locationId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerLocation: string;
  bookingDate: string;
  weddingDate?: string | null;
  bookingTime: string;
  duration: number;
  price: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference?: string | null;
  status: string;
  notes?: string | null;
  numberOfGuests: number;
  standardDressSize?: number | null;
  triedOnDressesBefore: string;
  howDidYouHear: string;
  budget: string;
  purchased?: boolean;
};

interface BookingFormProps {
  existingBooking?: Booking;
  onCancel?: () => void;
  onSaved?: () => void;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-card-border rounded-xl bg-card p-5">
      <h3 className="font-semibold text-sm text-foreground mb-4 pb-3 border-b border-card-border">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">{children}</div>
    </div>
  );
}

export function BookingForm({ existingBooking, onCancel, onSaved }: BookingFormProps) {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const { data: locations } = useListLocations();
  const create = useCreateBooking();
  const update = useUpdateBooking();
  const isEdit = !!existingBooking;

  const [form, setForm] = useState({
    locationId: String(existingBooking?.locationId ?? 1),
    customerName: existingBooking?.customerName ?? "",
    customerEmail: existingBooking?.customerEmail ?? "",
    customerPhone: existingBooking?.customerPhone ?? "",
    customerLocation: existingBooking?.customerLocation ?? "",
    bookingDate: existingBooking?.bookingDate ?? "",
    weddingDate: existingBooking?.weddingDate ?? "",
    bookingTime: existingBooking?.bookingTime?.substring(0, 5) ?? "10:00",
    duration: String(existingBooking?.duration ?? 90),
    price: String(existingBooking?.price ?? 500),
    paymentMethod: existingBooking?.paymentMethod ?? "payfast",
    paymentStatus: existingBooking?.paymentStatus ?? "pending",
    paymentReference: existingBooking?.paymentReference ?? "",
    status: existingBooking?.status ?? "pending",
    notes: existingBooking?.notes ?? "",
    numberOfGuests: String(existingBooking?.numberOfGuests ?? 1),
    standardDressSize: String(existingBooking?.standardDressSize ?? ""),
    triedOnDressesBefore: existingBooking?.triedOnDressesBefore ?? "No",
    howDidYouHear: existingBooking?.howDidYouHear ?? "",
    budget: existingBooking?.budget ?? "",
    purchased: existingBooking?.purchased ?? false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.customerName.trim()) e.customerName = "Required";
    if (!form.bookingDate) e.bookingDate = "Required";
    if (!form.bookingTime) e.bookingTime = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildData = () => ({
    locationId: parseInt(form.locationId, 10),
    customerName: form.customerName.trim(),
    customerEmail: form.customerEmail.trim(),
    customerPhone: form.customerPhone.trim(),
    customerLocation: form.customerLocation.trim(),
    bookingDate: form.bookingDate,
    weddingDate: form.weddingDate || null,
    bookingTime: form.bookingTime,
    duration: parseInt(form.duration, 10) || 90,
    price: parseFloat(form.price) || 0,
    paymentMethod: form.paymentMethod,
    paymentStatus: form.paymentStatus,
    paymentReference: form.paymentReference || null,
    status: form.status,
    notes: form.notes || null,
    numberOfGuests: parseInt(form.numberOfGuests, 10) || 1,
    standardDressSize: form.standardDressSize ? parseInt(form.standardDressSize, 10) : null,
    triedOnDressesBefore: form.triedOnDressesBefore,
    howDidYouHear: form.howDidYouHear,
    budget: form.budget,
    purchased: form.purchased,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const data = buildData();

    if (isEdit && existingBooking) {
      update.mutate({ id: existingBooking.id, data } as any, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
          onSaved?.();
        },
      });
    } else {
      create.mutate({ data } as any, {
        onSuccess: (newBooking) => {
          qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
          navigate(`/bookings/${newBooking.id}`);
        },
      });
    }
  };

  const isPending = create.isPending || update.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-3">
        <Button type="button" variant="ghost" size="icon" onClick={() => onCancel ? onCancel() : navigate("/bookings")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="font-serif text-2xl font-bold text-foreground">{isEdit ? "Edit Booking" : "New Booking"}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{isEdit ? "Update booking details" : "Create a new appointment"}</p>
        </div>
      </div>

      <Section title="Appointment">
        <Field label="Location" error={errors.locationId}>
          <Select value={form.locationId} onValueChange={v => setForm(f => ({ ...f, locationId: v }))}>
            <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
            <SelectContent>
              {(locations ?? []).map(l => <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Booking Date" error={errors.bookingDate}>
          <Input type="date" value={form.bookingDate} onChange={set("bookingDate")} />
        </Field>
        <Field label="Time" error={errors.bookingTime}>
          <Input type="time" value={form.bookingTime} onChange={set("bookingTime")} />
        </Field>
        <Field label="Duration (minutes)">
          <Input type="number" value={form.duration} onChange={set("duration")} min={15} step={15} />
        </Field>
        <Field label="Wedding Date">
          <Input type="date" value={form.weddingDate} onChange={set("weddingDate")} />
        </Field>
        <Field label="Status">
          <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section title="Client Details">
        <Field label="Full Name" error={errors.customerName}>
          <Input value={form.customerName} onChange={set("customerName")} placeholder="Jane Smith" />
        </Field>
        <Field label="Email">
          <Input type="email" value={form.customerEmail} onChange={set("customerEmail")} placeholder="jane@example.com" />
        </Field>
        <Field label="Phone">
          <Input value={form.customerPhone} onChange={set("customerPhone")} placeholder="+27 xx xxx xxxx" />
        </Field>
        <Field label="City / Location">
          <Input value={form.customerLocation} onChange={set("customerLocation")} placeholder="Pretoria" />
        </Field>
        <Field label="Number of Guests">
          <Input type="number" value={form.numberOfGuests} onChange={set("numberOfGuests")} min={1} max={20} />
        </Field>
        <Field label="How Did They Hear">
          <Select value={form.howDidYouHear || "__custom"} onValueChange={v => v !== "__custom" && setForm(f => ({ ...f, howDidYouHear: v }))}>
            <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Instagram">Instagram</SelectItem>
              <SelectItem value="Facebook">Facebook</SelectItem>
              <SelectItem value="Word of mouth">Word of mouth</SelectItem>
              <SelectItem value="Google">Google</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
          <Input className="mt-1.5" value={form.howDidYouHear} onChange={set("howDidYouHear")} placeholder="Or type custom..." />
        </Field>
      </Section>

      <Section title="Dress Details">
        <Field label="Dress Size">
          <Input type="number" value={form.standardDressSize} onChange={set("standardDressSize")} placeholder="e.g. 12" min={4} max={30} />
        </Field>
        <Field label="Tried On Before?">
          <Select value={form.triedOnDressesBefore} onValueChange={v => setForm(f => ({ ...f, triedOnDressesBefore: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="No">No</SelectItem>
              <SelectItem value="Yes">Yes</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Budget">
          <Input value={form.budget} onChange={set("budget")} placeholder="e.g. R28 000 - R35 000" />
        </Field>
      </Section>

      <Section title="Payment">
        <Field label="Booking Fee (R)">
          <Input type="number" value={form.price} onChange={set("price")} min={0} step={50} />
        </Field>
        <Field label="Payment Method">
          <Select value={form.paymentMethod} onValueChange={v => setForm(f => ({ ...f, paymentMethod: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="payfast">PayFast</SelectItem>
              <SelectItem value="eft">EFT</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="card">Card</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Payment Status">
          <Select value={form.paymentStatus} onValueChange={v => setForm(f => ({ ...f, paymentStatus: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Payment Reference">
          <Input value={form.paymentReference} onChange={set("paymentReference")} placeholder="Reference number" />
        </Field>
      </Section>

      <div className="border border-card-border rounded-xl bg-card p-5">
        <h3 className="font-semibold text-sm text-foreground mb-4 pb-3 border-b border-card-border">Sales Outcome</h3>
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <div
            role="checkbox"
            aria-checked={form.purchased}
            tabIndex={0}
            onClick={() => setForm(f => ({ ...f, purchased: !f.purchased }))}
            onKeyDown={(e) => e.key === " " && setForm(f => ({ ...f, purchased: !f.purchased }))}
            className="relative w-10 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 flex-shrink-0"
            style={{ background: form.purchased ? "hsl(var(--primary))" : "hsl(var(--muted))", cursor: "pointer" }}
          >
            <span
              className="absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform"
              style={{ transform: form.purchased ? "translateX(16px)" : "translateX(0)" }}
            />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Client Purchased</p>
            <p className="text-xs text-muted-foreground">Mark if the client bought a dress or product during this appointment</p>
          </div>
        </label>
      </div>

      <div className="border border-card-border rounded-xl bg-card p-5">
        <h3 className="font-semibold text-sm text-foreground mb-4 pb-3 border-b border-card-border">Notes</h3>
        <Textarea value={form.notes} onChange={set("notes")} placeholder="Any additional notes about this appointment..." rows={3} />
      </div>

      <div className="flex items-center gap-3 pb-8">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Booking"}
        </Button>
        <Button type="button" variant="outline" onClick={() => onCancel ? onCancel() : navigate("/bookings")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
