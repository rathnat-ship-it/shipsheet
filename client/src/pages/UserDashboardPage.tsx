import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  LogOut,
  PackageSearch,
  Menu,
  X,
  Zap,
  BarChart3,
  User,
  History,
  Sparkles,
  Layers3,
  Route,
  Sun,
  Moon,
} from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeContext";

const navItems = [
  { to: "/user-dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/user-dashboard/quick-delivery", label: "Quick Delivery", icon: Zap },
  { to: "/user-dashboard/smart-address-autocorrection", label: "Address Intelligence", icon: Sparkles },
  { to: "/user-dashboard/address-clustering", label: "Address Clustering & Geo Grouping", icon: Layers3 },
  { to: "/user-dashboard/route-optimization", label: "Route Optimization", icon: Route },
  { to: "/user-dashboard/history", label: "History", icon: History },
  { to: "/user-dashboard/profile", label: "Profile Settings", icon: User },
  { to: "/user-dashboard/analytics", label: "Analytics", icon: BarChart3 },
] as const;

export function UserDashboardPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
  }

  const email = user?.email ?? "";
  const path = location.pathname;
  const isQuickDelivery = path.startsWith("/user-dashboard/quick-delivery");
  const isProfile = path.startsWith("/user-dashboard/profile");
  const isAnalytics = path.startsWith("/user-dashboard/analytics");
  const isHistory = path.startsWith("/user-dashboard/history");
  const isAutocorrect = path.startsWith("/user-dashboard/smart-address-autocorrection");
  const isClustering = path.startsWith("/user-dashboard/address-clustering");
  const isRouteOpt = path.startsWith("/user-dashboard/route-optimization");
  const pageTitle = isQuickDelivery
    ? "Quick Delivery"
    : isAutocorrect
      ? "Address Intelligence"
      : isClustering
        ? "Address Clustering & Geo Grouping"
        : isRouteOpt
          ? "Route Optimization"
          : isProfile
            ? "Profile Settings"
            : isAnalytics
              ? "Analytics"
              : isHistory
                ? "History"
                : "Overview";

  const SidebarContent = () => (
    <>
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
          <PackageSearch className="w-6 h-6 text-primary" />
        </div>
        <span className="text-xl font-display font-bold text-foreground tracking-wide">ShipSheet</span>
      </div>

      <nav className="flex-1 px-3 py-6 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                isActive
                  ? "bg-primary/20 text-primary border border-primary/30 shadow-lg shadow-primary/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
              )}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="font-medium text-sm">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
          className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-xl mb-2"
        >
          {theme === "dark" ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </Button>
        <div className="flex items-center gap-3 px-4 py-3 mb-2 rounded-xl bg-muted/30">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border border-primary/20">
            {email ? email.charAt(0).toUpperCase() : "?"}
          </div>
          <div className="flex flex-col truncate min-w-0">
            <span className="text-sm font-semibold text-foreground truncate">Account</span>
            <span className="text-xs text-muted-foreground truncate">{email || "—"}</span>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Log out
        </Button>
      </div>
    </>
  );

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex bg-background text-foreground overflow-hidden">
      {/* Subtle gradient for dashboard (no heavy AnimatedBackground) */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: theme === "dark"
            ? "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(124, 58, 237, 0.08) 0%, transparent 50%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(139, 92, 246, 0.06) 0%, transparent 50%)"
            : "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(167, 139, 250, 0.15) 0%, transparent 50%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(196, 181, 253, 0.1) 0%, transparent 50%)",
        }}
      />

      {/* Desktop sidebar - glass panel */}
      <aside className="hidden md:flex flex-col w-72 border-r border-border bg-card/30 backdrop-blur-xl shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-14 left-0 right-0 h-14 border-b border-border bg-background/95 backdrop-blur z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <PackageSearch className="w-6 h-6 text-primary" />
          <span className="font-display font-bold text-foreground">ShipSheet</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="text-foreground">
          <Menu className="w-5 h-5" />
        </Button>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 bottom-0 w-72 border-r border-border bg-background/98 backdrop-blur-xl z-50 flex flex-col md:hidden"
          >
            <div className="flex justify-end p-4">
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} aria-label="Close menu" className="text-foreground">
                <X className="w-5 h-5" />
              </Button>
            </div>
            <SidebarContent />
          </motion.aside>
        </>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 pt-14 md:pt-0 relative z-0">
        <div className="border-b border-border bg-card/30 backdrop-blur px-4 md:px-8 py-6">
          <h1 className="text-2xl font-display font-bold text-foreground">
            {pageTitle}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {isQuickDelivery
              ? "Generate print-ready shipping labels from your saved sender profile."
              : isAutocorrect
                ? "Review suggested address corrections and accept or reject."
                : isClustering
                  ? "Understand where shipments cluster by city, pincode, and region."
                  : isRouteOpt
                    ? "Simulate an optimized delivery sequence within each city."
              : isProfile
                ? "Manage your default sender address (FROM)."
                : isAnalytics
                  ? "Business intelligence. Labels, batches, errors, exports."
                  : isHistory
                    ? "Export audit trail. Re-download, re-print."
                    : `Welcome back${email ? `, ${email.split("@")[0]}` : ""}.`}
          </p>
        </div>
        <div className="flex-1 p-6 md:p-8 space-y-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
