import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { PackageSearch, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const publicPaths = ["/", "/auth"];

export function MainLayout() {
  const location = useLocation();
  const isPublic = publicPaths.includes(location.pathname);
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground relative">
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card/50 backdrop-blur-xl">
        <div className="container flex h-14 md:h-16 items-center justify-between px-4 md:px-6 max-w-7xl mx-auto">
          <Link to="/" className="flex items-center gap-2.5 font-display font-bold">
            <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
              <PackageSearch className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg tracking-tight text-foreground">ShipSheet</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-lg"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            {!loading && user ? (
              <>
                <Button variant="ghost" asChild size="sm" className="text-muted-foreground hover:text-foreground hover:bg-muted/50">
                  <Link to="/user-dashboard">Dashboard</Link>
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogout} className="border-border hover:bg-muted/50">
                  Log out
                </Button>
              </>
            ) : isPublic ? (
              <>
                <Button variant="ghost" asChild size="sm" className="text-muted-foreground hover:text-foreground hover:bg-muted/50">
                  <Link to="/auth">Log in</Link>
                </Button>
                <Button asChild size="sm" className="btn-violet-gradient rounded-lg">
                  <Link to="/auth">Sign up</Link>
                </Button>
              </>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="flex-1 relative z-0">
        <Outlet />
      </main>
    </div>
  );
}
