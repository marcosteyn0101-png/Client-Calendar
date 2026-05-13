import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export function Login() {
  const { loginWithCredentials } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await loginWithCredentials(email, password);
    if (!result.success) {
      setError(result.error ?? "Login failed");
      setLoading(false);
    } else {
      window.location.reload();
    }
  }

  return (
    <div className="min-h-screen flex font-sans">
      {/* ── Left panel: zebra pattern + branding (desktop only) ── */}
      <div
        className="hidden md:flex flex-col items-center justify-center w-1/2 relative overflow-hidden"
        style={{ background: "hsl(343 82% 23%)" }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${import.meta.env.BASE_URL}pattern.png)`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.18,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, rgba(108,11,38,0.55) 0%, rgba(27,23,23,0.75) 100%)",
          }}
        />
        <div className="relative z-10 flex flex-col items-center px-10 text-center">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="The Wedding Collective"
            className="w-full max-w-sm h-auto object-contain mb-8"
            style={{ maxWidth: "85%", filter: "brightness(0) invert(1)" }}
          />
          <p
            className="font-accent text-4xl leading-relaxed max-w-xs"
            style={{ color: "rgba(255,255,255,0.85)" }}
          >
            Atelier management &amp; scheduling for our Pretoria and Cape
            Town boutiques
          </p>
        </div>
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: "rgba(253,225,227,0.25)" }}
        />
      </div>

      {/* ── Right panel: login form ── */}
      <div
        className="flex-1 flex items-center justify-center p-8 relative overflow-hidden"
        style={{ background: "hsl(30 50% 98%)" }}
      >
        <div
          className="absolute inset-0 md:hidden"
          style={{
            backgroundImage: `url(${import.meta.env.BASE_URL}pattern.png)`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.06,
          }}
        />

        <div className="w-full max-w-sm relative z-10">
          {/* Mobile logo */}
          <div
            className="flex md:hidden items-center justify-center rounded-xl px-6 py-6 mb-8 shadow"
            style={{ background: "hsl(343 82% 23%)" }}
          >
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="The Wedding Collective"
              className="w-full h-auto object-contain"
              style={{ maxHeight: 120, filter: "brightness(0) invert(1)" }}
            />
          </div>

          <h2
            className="font-heading text-2xl mb-1"
            style={{ color: "hsl(0 8% 10%)" }}
          >
            Welcome back
          </h2>
          <p className="text-sm mb-8" style={{ color: "hsl(0 6% 43%)" }}>
            Sign in to access the booking system
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium mb-1.5"
                style={{ color: "hsl(0 8% 20%)" }}
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg px-4 py-3 text-sm border outline-none transition-colors"
                style={{
                  borderColor: error ? "hsl(0 60% 50%)" : "hsl(30 18% 85%)",
                  background: "white",
                  color: "hsl(0 8% 10%)",
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
                onBlur={(e) => (e.currentTarget.style.borderColor = error ? "hsl(0 60% 50%)" : "hsl(30 18% 85%)")}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium mb-1.5"
                style={{ color: "hsl(0 8% 20%)" }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg px-4 py-3 pr-11 text-sm border outline-none transition-colors"
                  style={{
                    borderColor: error ? "hsl(0 60% 50%)" : "hsl(30 18% 85%)",
                    background: "white",
                    color: "hsl(0 8% 10%)",
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "hsl(343 82% 23%)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = error ? "hsl(0 60% 50%)" : "hsl(30 18% 85%)")}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded transition-colors"
                  style={{ color: "hsl(0 6% 55%)" }}
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm" style={{ color: "hsl(0 60% 50%)" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg py-3.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60"
              style={{ background: "hsl(343 82% 23%)" }}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p
            className="text-center text-xs mt-6"
            style={{ color: "hsl(0 6% 55%)" }}
          >
            Secure access · Staff only
          </p>
        </div>
      </div>
    </div>
  );
}
