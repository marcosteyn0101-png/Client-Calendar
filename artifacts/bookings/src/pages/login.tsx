import { useAuth } from "@workspace/replit-auth-web";

export function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex font-sans">
      {/* ── Left panel: zebra pattern + branding (desktop only) ── */}
      <div
        className="hidden md:flex flex-col items-center justify-center w-1/2 relative overflow-hidden"
        style={{ background: "hsl(343 82% 23%)" }}
      >
        {/* Zebra pattern layer */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${import.meta.env.BASE_URL}pattern.png)`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.18,
          }}
        />
        {/* Gradient overlay for depth */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, rgba(108,11,38,0.55) 0%, rgba(27,23,23,0.75) 100%)",
          }}
        />

        {/* Logo + tagline */}
        <div className="relative z-10 flex flex-col items-center px-10 text-center">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="The Wedding Collective"
            className="w-full max-w-sm h-auto object-contain mb-8"
            style={{ maxWidth: "85%" }}
          />
          <p
            className="font-accent text-4xl leading-relaxed max-w-xs"
            style={{ color: "rgba(255,255,255,0.85)" }}
          >
            Atelier management &amp; scheduling for our Pretoria and Cape
            Town boutiques
          </p>
        </div>

        {/* Bottom decorative strip */}
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: "rgba(253,225,227,0.25)" }}
        />
      </div>

      {/* ── Right panel: login form ── */}
      <div className="flex-1 flex items-center justify-center p-8 relative overflow-hidden" style={{ background: "hsl(30 50% 98%)" }}>
        {/* Subtle zebra pattern watermark (mobile + desktop) */}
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
              style={{ maxHeight: 120 }}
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

          <button
            onClick={() => login()}
            className="w-full rounded-lg py-3.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 active:opacity-80"
            style={{ background: "hsl(343 82% 23%)" }}
          >
            Sign in to continue
          </button>

          <p className="text-center text-xs mt-6" style={{ color: "hsl(0 6% 55%)" }}>
            Secure access · Staff only
          </p>
        </div>
      </div>
    </div>
  );
}
