import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Import Pages
import Landing from "./pages/landing";
import DashboardOverview from "./pages/dashboard/index";
import SettingsPage from "./pages/dashboard/settings";
import NewBatchPage from "./pages/dashboard/batches/new";
import BatchDetailPage from "./pages/dashboard/batches/[id]";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/dashboard" component={DashboardOverview} />
      <Route path="/dashboard/settings" component={SettingsPage} />
      <Route path="/dashboard/batches/new" component={NewBatchPage} />
      <Route path="/dashboard/batches/:id" component={BatchDetailPage} />
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
