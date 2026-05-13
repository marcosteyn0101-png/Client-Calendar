import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import { Login } from "@/pages/login";

// Mock pages for now
const Dashboard = () => <div>Dashboard</div>;
const Calendar = () => <div>Calendar</div>;
const Bookings = () => <div>Bookings</div>;
const BookingDetail = () => <div>Booking Detail</div>;
const BookingForm = () => <div>Booking Form</div>;

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/calendar" component={Calendar} />
        <Route path="/bookings" component={Bookings} />
        <Route path="/bookings/new" component={BookingForm} />
        <Route path="/bookings/:id" component={BookingDetail} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function AuthApp() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return <Router />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthApp />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
