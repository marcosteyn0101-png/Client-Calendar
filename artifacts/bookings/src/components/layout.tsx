import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Calendar,
  BookOpen,
  Settings,
  ChevronRight,
  Menu,
  X,
  Plus,
  LogOut,
  Users,
  Bell,
  BellOff,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { usePushNotifications } from "@/hooks/use-push-notifications";

const baseNavItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Calendar", href: "/calendar", icon: Calendar },
  { label: "Manage Bookings", href: "/bookings", icon: BookOpen },
];

const adminNavItems = [
  { label: "Staff", href: "/staff", icon: Users },
];

function NotificationToggle() {
  const { state, loading, subscribe, unsubscribe } = usePushNotifications();

  if (state === "unsupported") return null;

  const isSubscribed = state === "subscribed";
  const isDenied = state === "denied";

  return (
    <div className="px-3 pb-2">
      <button
        disabled={loading || isDenied}
        onClick={isSubscribed ? unsubscribe : subscribe}
        title={
          isDenied
            ? "Notifications blocked in browser settings"
            : isSubscribed
            ? "Turn off notifications"
            : "Turn on booking notifications"
        }
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors"
        style={{
          color: "hsl(var(--sidebar-foreground))",
          opacity: loading || isDenied ? 0.4 : isSubscribed ? 1 : 0.6,
          background: isSubscribed ? "hsl(var(--sidebar-accent))" : "transparent",
          cursor: loading || isDenied ? "not-allowed" : "pointer",
        }}
      >
        {isSubscribed ? (
          <Bell className="h-4 w-4 shrink-0" />
        ) : (
          <BellOff className="h-4 w-4 shrink-0" />
        )}
        <span>{isSubscribed ? "Notifications on" : isDenied ? "Notifications blocked" : "Notifications off"}</span>
      </button>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    ...baseNavItems,
    ...(user?.role === "admin" ? adminNavItems : []),
  ];

  const initials = user?.firstName && user?.lastName
    ? `${user.firstName[0]}${user.lastName[0]}`
    : user?.firstName?.[0] ?? user?.email?.[0]?.toUpperCase() ?? "U";

  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email ?? "User";

  return (
    <div className="min-h-screen flex font-sans" style={{ background: "hsl(var(--background))" }}>
      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14 border-b shadow-sm" style={{ background: "hsl(var(--sidebar))", borderColor: "hsl(var(--sidebar-border))" }}>
        <img
          src={`${import.meta.env.BASE_URL}logo-mobile.png`}
          alt="The Wedding Collective"
          className="h-8 w-auto object-contain"
          style={{ filter: "brightness(0) invert(1)" }}
        />
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-md transition-colors"
          style={{ color: "hsl(var(--sidebar-foreground))" }}
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex flex-col w-56 transform transition-transform duration-200 ease-in-out
          md:relative md:translate-x-0 md:flex
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
        style={{ background: "hsl(var(--sidebar))", borderRight: "1px solid hsl(var(--sidebar-border))" }}
      >
        {/* Logo */}
        <div className="flex items-center justify-center px-5 py-4 shrink-0" style={{ borderBottom: "1px solid hsl(var(--sidebar-border))" }}>
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="The Wedding Collective"
            className="w-full h-auto object-contain"
            style={{ maxHeight: 52, filter: "brightness(0) invert(1)" }}
          />
        </div>

        {/* New Booking button */}
        <div className="px-3 py-4 shrink-0">
          <Link href="/bookings/new" onClick={() => setSidebarOpen(false)}>
            <button
              className="w-full flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 active:opacity-80"
              style={{ background: "hsl(var(--sidebar-primary))" }}
            >
              <Plus className="h-4 w-4" />
              New Booking
            </button>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? location === "/"
                : location === item.href || location.startsWith(item.href + "/");

            return (
              <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}>
                <div
                  className="group flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors text-sm"
                  style={
                    isActive
                      ? {
                          background: "hsl(var(--sidebar-accent))",
                          color: "hsl(var(--sidebar-primary))",
                          fontWeight: 600,
                        }
                      : {
                          color: "hsl(var(--sidebar-foreground))",
                        }
                  }
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      (e.currentTarget as HTMLDivElement).style.background = "hsl(var(--sidebar-accent))";
                      (e.currentTarget as HTMLDivElement).style.color = "hsl(0 0% 100%)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      (e.currentTarget as HTMLDivElement).style.background = "transparent";
                      (e.currentTarget as HTMLDivElement).style.color = "hsl(var(--sidebar-foreground))";
                    }
                  }}
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: isActive ? "hsl(var(--sidebar-primary))" : undefined, opacity: isActive ? 1 : 0.7 }}
                  />
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <ChevronRight className="h-3.5 w-3.5 ml-auto shrink-0" style={{ color: "hsl(var(--sidebar-primary))" }} />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Notification toggle */}
        <NotificationToggle />

        {/* User section */}
        <div className="px-3 py-4 shrink-0" style={{ borderTop: "1px solid hsl(var(--sidebar-border))" }}>
          <div className="flex items-center gap-3 px-2 py-2 rounded-md" style={{ background: "hsl(var(--sidebar-accent))" }}>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0"
              style={{ background: "hsl(var(--sidebar-primary))" }}
            >
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate" style={{ color: "hsl(0 0% 90%)" }}>
                {displayName}
              </p>
            </div>
            <button
              onClick={() => logout()}
              title="Log out"
              className="shrink-0 p-1 rounded transition-opacity hover:opacity-80"
              style={{ color: "hsl(var(--sidebar-foreground))", opacity: 0.6 }}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header
          className="hidden md:flex items-center justify-between px-6 h-14 shrink-0 border-b border-border"
          style={{ background: "hsl(0 0% 100%)" }}
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {navItems.find((n) =>
              n.href === "/"
                ? location === "/"
                : location === n.href || location.startsWith(n.href + "/")
            )?.label ?? ""}
          </div>
          <Link href="/bookings/new">
            <button
              className="flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: "hsl(var(--primary))" }}
            >
              <Plus className="h-4 w-4" />
              New Booking
            </button>
          </Link>
        </header>

        <main
          className="flex-1 overflow-y-auto pt-14 md:pt-0 relative"
          style={{
            backgroundImage: `url(${import.meta.env.BASE_URL}pattern.png)`,
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "center",
            backgroundAttachment: "local",
          }}
        >
          {/* Overlay to keep content readable */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: "rgba(252,249,246,0.93)" }} />
          <div className="relative z-10 max-w-7xl mx-auto p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
