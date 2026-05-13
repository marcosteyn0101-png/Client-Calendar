import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Trash2, KeyRound, X, Users, AlertTriangle, CalendarPlus, Settings2, BookOpen } from "lucide-react";

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(path, { credentials: "include", ...options });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json();
}

function AddStaffForm({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("staff");
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      apiFetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff"] });
      toast({ title: "Staff member added" });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    mutate();
  }

  const inputClass = "w-full rounded-lg px-3 py-2.5 text-sm border outline-none transition-colors";
  const inputStyle = { borderColor: "hsl(30 18% 85%)", background: "white", color: "hsl(0 8% 10%)" };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1 text-muted-foreground uppercase tracking-wide">Full Name</label>
          <input
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Jane Smith"
            className={inputClass}
            style={inputStyle}
            onFocus={e => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
            onBlur={e => (e.currentTarget.style.borderColor = "hsl(30 18% 85%)")}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-muted-foreground uppercase tracking-wide">Email</label>
          <input
            required
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="jane@example.com"
            className={inputClass}
            style={inputStyle}
            onFocus={e => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
            onBlur={e => (e.currentTarget.style.borderColor = "hsl(30 18% 85%)")}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-muted-foreground uppercase tracking-wide">Password</label>
          <input
            required
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Min. 6 characters"
            className={inputClass}
            style={inputStyle}
            onFocus={e => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
            onBlur={e => (e.currentTarget.style.borderColor = "hsl(30 18% 85%)")}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-muted-foreground uppercase tracking-wide">Role</label>
          <select
            value={role}
            onChange={e => setRole(e.target.value)}
            className={inputClass}
            style={inputStyle}
            onFocus={e => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
            onBlur={e => (e.currentTarget.style.borderColor = "hsl(30 18% 85%)")}
          >
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={isPending} style={{ background: "hsl(343 82% 23%)", color: "white" }}>
          {isPending ? "Adding…" : "Add Member"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

function ResetPasswordModal({ staff, onClose }: { staff: StaffMember; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      apiFetch(`/api/staff/${staff.id}/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      }),
    onSuccess: () => {
      toast({ title: "Password updated" });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.4)" }}>
      <div className="bg-card border border-border rounded-xl shadow-lg w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-base">Reset Password</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Set a new password for <strong>{staff.name}</strong>.</p>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="New password (min. 6 characters)"
          className="w-full rounded-lg px-3 py-2.5 text-sm border outline-none mb-3"
          style={{ borderColor: "hsl(30 18% 85%)", background: "white" }}
          onFocus={e => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
          onBlur={e => (e.currentTarget.style.borderColor = "hsl(30 18% 85%)")}
        />
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}
        <div className="flex gap-2">
          <Button disabled={isPending || password.length < 6} onClick={() => mutate()} style={{ background: "hsl(343 82% 23%)", color: "white" }}>
            {isPending ? "Saving…" : "Save Password"}
          </Button>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

export function StaffPage() {
  const { user } = useAuth();
  const [showAddForm, setShowAddForm] = useState(false);
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: staff, isLoading } = useQuery<StaffMember[]>({
    queryKey: ["staff"],
    queryFn: () => apiFetch("/api/staff"),
    enabled: user?.role === "admin",
  });

  const { mutate: deleteStaff } = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/staff/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff"] });
      toast({ title: "Staff member removed" });
      setDeleteConfirm(null);
    },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  if (user?.role !== "admin") {
    return (
      <div className="max-w-3xl mx-auto py-20 text-center">
        <p className="text-muted-foreground text-sm">You don't have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">

      {/* Page title */}
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Management Tools</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Admin controls for staff and bookings</p>
      </div>

      {/* ── Section 1: Staff Management ── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-base font-semibold text-foreground">Staff Management</h2>
          </div>
          {!showAddForm && (
            <Button
              onClick={() => setShowAddForm(true)}
              style={{ background: "hsl(343 82% 23%)", color: "white" }}
            >
              <UserPlus className="w-4 h-4 mr-2" /> Add Staff
            </Button>
          )}
        </div>

        {showAddForm && (
          <Card className="border border-card-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">New Staff Member</CardTitle>
                <button onClick={() => setShowAddForm(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <AddStaffForm onClose={() => setShowAddForm(false)} />
            </CardContent>
          </Card>
        )}

        <Card className="border border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" />
              Staff Members {staff && <span className="text-muted-foreground font-normal text-sm">({staff.length})</span>}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
            ) : !staff?.length ? (
              <p className="text-muted-foreground text-sm py-8 text-center">No staff members yet</p>
            ) : (
              <div className="divide-y divide-border">
                {staff.map(member => (
                  <div key={member.id} className="flex items-center justify-between px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-foreground truncate">{member.name}</p>
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded"
                          style={
                            member.role === "admin"
                              ? { background: "hsl(343 82% 23%)", color: "white" }
                              : { background: "hsl(30 25% 93%)", color: "hsl(0 8% 30%)" }
                          }
                        >
                          {member.role}
                        </span>
                        {member.id === user?.id && (
                          <span className="text-[10px] text-muted-foreground">(you)</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-3">
                      <button
                        onClick={() => setResetTarget(member)}
                        title="Reset password"
                        className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      {member.id !== user?.id && (
                        deleteConfirm === member.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => deleteStaff(member.id)}
                              className="text-xs font-medium px-2 py-1 rounded text-white"
                              style={{ background: "hsl(0 60% 50%)" }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="text-xs font-medium px-2 py-1 rounded border border-border text-muted-foreground hover:text-foreground"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(member.id)}
                            title="Remove staff member"
                            className="p-1.5 rounded text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* ── Section 2: Booking & Client Management ── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-muted-foreground" />
          <h2 className="text-base font-semibold text-foreground">Booking & Client Management</h2>
        </div>

        {/* New Booking */}
        <Card className="border border-card-border">
          <CardContent className="py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">Create a new booking</p>
                <p className="text-xs text-muted-foreground">Add a new client appointment for Pretoria or Cape Town</p>
              </div>
              <Link href="/bookings/new">
                <Button style={{ background: "hsl(343 82% 23%)", color: "white" }} className="shrink-0 gap-2">
                  <CalendarPlus className="w-4 h-4" /> New Booking
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <DangerZone />
      </section>

      {resetTarget && (
        <ResetPasswordModal staff={resetTarget} onClose={() => setResetTarget(null)} />
      )}
    </div>
  );
}

function DangerZone() {
  const [confirm, setConfirm] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      fetch("/api/admin/clear-bookings", {
        method: "DELETE",
        credentials: "include",
      }).then(async (r) => {
        if (!r.ok) {
          const b = await r.json().catch(() => ({})) as { error?: string };
          throw new Error(b.error ?? "Failed");
        }
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      toast({ title: "All bookings deleted" });
      setConfirm(false);
    },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  return (
    <Card className="border-red-200">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2" style={{ color: "hsl(0 60% 45%)" }}>
          <AlertTriangle className="w-4 h-4" />
          Danger Zone
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium" style={{ color: "hsl(0 8% 10%)" }}>Delete all bookings</p>
            <p className="text-xs text-muted-foreground">Permanently removes every booking from the system. This cannot be undone.</p>
          </div>
          {confirm ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => mutate()}
                disabled={isPending}
                className="text-xs font-semibold px-3 py-1.5 rounded text-white disabled:opacity-60"
                style={{ background: "hsl(0 60% 45%)" }}
              >
                {isPending ? "Deleting…" : "Yes, delete all"}
              </button>
              <button
                onClick={() => setConfirm(false)}
                className="text-xs px-3 py-1.5 rounded border border-border text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirm(true)}
              className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded border transition-colors"
              style={{ borderColor: "hsl(0 60% 45%)", color: "hsl(0 60% 45%)" }}
            >
              Clear all bookings
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
