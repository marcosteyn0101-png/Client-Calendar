import { useAuth } from "@workspace/replit-auth-web";

export function Login() {
  const { login } = useAuth();

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "hsl(235 32% 13%)" }}
    >
      <div className="w-full max-w-sm">
        {/* Card */}
        <div className="bg-white rounded-xl shadow-2xl overflow-hidden">
          {/* Brand crimson header band */}
          <div className="h-2 w-full" style={{ background: "hsl(348 72% 35%)" }} />

          <div className="px-8 py-10">
            {/* Logo */}
            <div className="flex items-center justify-center mb-8">
              <div
                className="rounded-xl px-8 py-5 shadow-md w-full"
                style={{ background: "hsl(348 72% 27%)" }}
              >
                <img
                  src={`${import.meta.env.BASE_URL}logo.png`}
                  alt="The Wedding Collective"
                  className="w-full h-auto object-contain"
                  style={{ maxHeight: 80 }}
                />
              </div>
            </div>

            <p className="text-center text-sm text-gray-500 mb-8">
              Atelier management &amp; scheduling
            </p>

            <button
              onClick={() => login()}
              className="w-full rounded-lg py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 active:opacity-80"
              style={{ background: "hsl(348 72% 35%)" }}
            >
              Sign in to continue
            </button>

            <p className="text-center text-xs text-gray-400 mt-6">
              Secure access for boutique staff only
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
