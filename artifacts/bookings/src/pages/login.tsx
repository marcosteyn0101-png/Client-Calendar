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
          {/* Green header band */}
          <div className="h-2 w-full" style={{ background: "hsl(142 60% 42%)" }} />

          <div className="px-8 py-10">
            {/* Logo mark */}
            <div className="flex items-center justify-center mb-6">
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center shadow-md"
                style={{ background: "hsl(235 32% 13%)" }}
              >
                <span className="text-white font-bold text-base tracking-tight">TWC</span>
              </div>
            </div>

            <h1 className="text-center text-2xl font-bold text-gray-900 mb-1">
              The Wedding Collective
            </h1>
            <p className="text-center text-sm text-gray-500 mb-8">
              Atelier management &amp; scheduling
            </p>

            <button
              onClick={() => login()}
              className="w-full rounded-lg py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 active:opacity-80"
              style={{ background: "hsl(142 60% 42%)" }}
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
