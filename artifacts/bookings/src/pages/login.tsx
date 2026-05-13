import { useAuth } from "@workspace/replit-auth-web";

export function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex font-sans">
      {/* ── Left panel: zebra pattern + branding (desktop only) ── */}
      <div
        className="hidden md:flex flex-col items-center justify-center w-1/2 relative overflow-hidden"
        style={{ background: "hsl(348 72% 27%)" }}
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
              "linear-gradient(160deg, rgba(122,13,42,0.55) 0%, rgba(30,10,20,0.75) 100%)",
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
            className="text-base leading-relaxed max-w-xs"
            style={{ color: "rgba(255,255,255,0.7)" }}
          >
            Atelier management &amp; scheduling for our Johannesburg and Cape
            Town boutiques
          </p>
        </div>

        {/* Bottom decorative strip */}
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: "rgba(255,255,255,0.15)" }}
        />
      </div>

      {/* ── Right panel: login form ── */}
      <div className="flex-1 flex items-center justify-center bg-white p-8 relative overflow-hidden">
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
            className="flex md:hidden items-center justify-center rounded-xl px-6 py-4 mb-8 shadow"
            style={{ background: "hsl(348 72% 27%)" }}
          >
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="The Wedding Collective"
              className="w-full h-auto object-contain"
              style={{ maxHeight: 70 }}
            />
          </div>

          <h2
            className="text-2xl font-bold mb-1"
            style={{ color: "hsl(235 32% 13%)" }}
          >
            Welcome back
          </h2>
          <p className="text-sm text-gray-500 mb-8">
            Sign in to access the booking system
          </p>

          <button
            onClick={() => login()}
            className="w-full rounded-lg py-3.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 active:opacity-80"
            style={{ background: "hsl(348 72% 35%)" }}
          >
            Sign in to continue
          </button>

          <p className="text-center text-xs text-gray-400 mt-6">
            Secure access · Staff only
          </p>
        </div>
      </div>
    </div>
  );
}
