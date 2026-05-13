import { Button } from "@/components/ui/button";
import { useAuth } from "@workspace/replit-auth-web";

export function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 z-0 bg-[url('https://images.unsplash.com/photo-1594552072238-b8a33785b261?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center opacity-5"></div>
      
      <div className="w-full max-w-md bg-card rounded-xl shadow-xl border border-border p-8 md:p-12 z-10 relative">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-primary"></div>
            </div>
          </div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground mb-2">Bridal Bookings</h1>
          <p className="text-muted-foreground">Atelier management & scheduling</p>
        </div>

        <Button 
          className="w-full py-6 text-lg rounded-full" 
          onClick={() => login()}
        >
          Log in with Replit
        </Button>
        
        <p className="text-center text-xs text-muted-foreground mt-8">
          Secure access for boutique staff only
        </p>
      </div>
    </div>
  );
}
