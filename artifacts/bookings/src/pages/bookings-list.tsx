import { useState, useRef } from "react";
import { Link } from "wouter";
import { useListBookings, useListLocations, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Upload, Search, FileSpreadsheet, CheckCircle2, AlertCircle, X } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  confirmed: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-800",
};
const PAYMENT_BADGE: Record<string, string> = {
  paid: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  refunded: "bg-blue-100 text-blue-800",
};

function Badge({ value, map }: { value: string; map: Record<string, string> }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[value] ?? "bg-muted text-muted-foreground"}`}>
      {value.charAt(0).toUpperCase() + value.slice(1)}
    </span>
  );
}

type ImportResult = { imported: number; total: number; errors: { row: number; error: string }[] } | null;

function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [result, setResult] = useState<ImportResult>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) { setFile(f); setStatus("idle"); setResult(null); setErrorMsg(""); }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) { setFile(f); setStatus("idle"); setResult(null); setErrorMsg(""); }
  };

  const handleImport = async () => {
    if (!file) return;
    setStatus("uploading");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const base = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
      const res = await fetch(`${base}/api/bookings/import`, { method: "POST", body: fd, credentials: "include" });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Import failed");
        setStatus("error");
        return;
      }
      setResult(json);
      setStatus("done");
      qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
    } catch (err) {
      setErrorMsg(String(err));
      setStatus("error");
    }
  };

  const reset = () => {
    setFile(null);
    setStatus("idle");
    setResult(null);
    setErrorMsg("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { onClose(); reset(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">Import Bookings</DialogTitle>
          <DialogDescription>
            Upload an Excel (.xlsx) or CSV file. Columns should match: <code className="text-xs bg-muted px-1 rounded">customer_name</code>, <code className="text-xs bg-muted px-1 rounded">booking_date</code>, <code className="text-xs bg-muted px-1 rounded">location_id</code>, and other booking fields.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {status !== "done" && (
            <div
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              className="border-2 border-dashed border-card-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-accent/20 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
              {file ? (
                <div>
                  <p className="font-medium text-sm text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium text-foreground">Drop your file here</p>
                  <p className="text-xs text-muted-foreground mt-1">or click to browse · .xlsx, .csv</p>
                </div>
              )}
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
            </div>
          )}

          {status === "done" && result && (
            <div className="rounded-xl border border-card-border bg-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-semibold">{result.imported} of {result.total} bookings imported successfully</span>
              </div>
              {result.errors.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{result.errors.length} row{result.errors.length > 1 ? "s" : ""} skipped</p>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {result.errors.map((e) => (
                      <div key={e.row} className="text-xs text-destructive flex gap-2">
                        <span className="font-mono text-muted-foreground">Row {e.row}</span>
                        <span>{e.error}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {status === "error" && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-2 justify-end">
            {status === "done" ? (
              <>
                <Button variant="outline" onClick={reset}>Import Another</Button>
                <Button onClick={() => { onClose(); reset(); }}>Done</Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => { onClose(); reset(); }}>Cancel</Button>
                <Button onClick={handleImport} disabled={!file || status === "uploading"}>
                  {status === "uploading" ? (
                    <span className="flex items-center gap-2"><span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />Importing...</span>
                  ) : (
                    <span className="flex items-center gap-2"><Upload className="w-4 h-4" />Import</span>
                  )}
                </Button>
              </>
            )}
          </div>

          <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="font-medium mb-1">Expected column names (case-insensitive):</p>
            <p className="font-mono leading-relaxed">location_id, customer_name, customer_email, customer_phone, customer_location, booking_date (DD-MM-YYYY), wedding_date, booking_time, duration, price, payment_method, payment_status, payment_reference, status, notes, number_of_guests, standard_dress_size, tried_on_dresses_before, how_did_you_hear, budget</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function BookingsList() {
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showImport, setShowImport] = useState(false);

  const { data: locations } = useListLocations();
  const { data: bookings, isLoading } = useListBookings({
    ...(locationFilter !== "all" ? { locationId: parseInt(locationFilter, 10) } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  });

  const filtered = (bookings ?? []).filter(b =>
    !search || b.customerName.toLowerCase().includes(search.toLowerCase()) ||
    b.customerEmail.toLowerCase().includes(search.toLowerCase()) ||
    b.customerLocation.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">Bookings</h1>
          <p className="text-muted-foreground mt-1">{isLoading ? "Loading..." : `${filtered.length} appointment${filtered.length !== 1 ? "s" : ""}`}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}>
            <Upload className="w-4 h-4 mr-1.5" /> Import Excel
          </Button>
          <Link href="/bookings/new">
            <Button><Plus className="w-4 h-4 mr-1.5" /> New Booking</Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, email, city..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={locationFilter} onValueChange={setLocationFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Location" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Locations</SelectItem>
            {(locations ?? []).map(l => <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        {(search || locationFilter !== "all" || statusFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setLocationFilter("all"); setStatusFilter("all"); }}>
            <X className="w-3.5 h-3.5 mr-1" /> Clear
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="border border-card-border rounded-xl bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-card-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Client</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Booking Date</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Wedding Date</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Location</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden xl:table-cell">Budget</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Payment</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-card-border/50">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full max-w-24" /></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    {search || locationFilter !== "all" || statusFilter !== "all" ? "No bookings match your filters." : "No bookings yet."}
                  </td>
                </tr>
              ) : (
                filtered.map(b => {
                  const loc = locations?.find(l => l.id === b.locationId);
                  return (
                    <tr key={b.id} className="border-b border-card-border/50 hover:bg-muted/20 cursor-pointer transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/bookings/${b.id}`}>
                          <div>
                            <p className="font-medium text-foreground">{b.customerName}</p>
                            <p className="text-xs text-muted-foreground">{b.customerLocation}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                        <Link href={`/bookings/${b.id}`}>
                          <div>
                            <p>{new Date(String(b.bookingDate).substring(0, 10) + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}</p>
                            <p className="text-xs">{b.bookingTime.substring(0, 5)}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                        <Link href={`/bookings/${b.id}`}>
                          {b.weddingDate ? new Date(String(b.weddingDate).substring(0, 10) + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : <span className="italic text-muted-foreground/50">—</span>}
                        </Link>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                        <Link href={`/bookings/${b.id}`}>{loc?.name ?? `Loc. ${b.locationId}`}</Link>
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell text-muted-foreground text-xs">
                        <Link href={`/bookings/${b.id}`}>{b.budget || <span className="italic text-muted-foreground/50">—</span>}</Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/bookings/${b.id}`}><Badge value={b.status} map={STATUS_BADGE} /></Link>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <Link href={`/bookings/${b.id}`}><Badge value={b.paymentStatus} map={PAYMENT_BADGE} /></Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ImportModal open={showImport} onClose={() => setShowImport(false)} />
    </div>
  );
}
