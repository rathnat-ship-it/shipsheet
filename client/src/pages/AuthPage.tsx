import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { ArrowLeft, Mail, Lock, Eye, EyeOff } from "lucide-react";

const RATE_LIMIT_COOLDOWN_SEC = 60;
const EMAIL_CONFIRM_MESSAGE =
  "Email confirmation is disabled in development. Please disable it in Supabase Auth settings.";

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const { user, loading, login, signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? "/user-dashboard";

  const isDisabled = submitting || cooldown > 0;
  const friendlyError = useMemo(() => {
    if (!error) return null;
    const msg = error.toLowerCase();
    if (msg.includes("email not confirmed")) return EMAIL_CONFIRM_MESSAGE;
    if (msg.includes("rate limit")) return "Too many attempts. Please wait 60 seconds.";
    return error;
  }, [error]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const startCooldown = useCallback(() => {
    setCooldown(RATE_LIMIT_COOLDOWN_SEC);
  }, []);

  if (user && !loading) {
    navigate(from, { replace: true });
    return null;
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { error: err } = isSignUp
        ? await signup(email, password)
        : await login(email, password);
      if (err) {
        const msg = err.message || "Authentication failed.";
        setError(msg);
        if (msg.toLowerCase().includes("rate limit")) startCooldown();
        return;
      }
      navigate(from, { replace: true });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleClick() {
    setError(null);
    setSubmitting(true);
    try {
      const { error: err } = await loginWithGoogle();
      if (err) {
        setError(err.message);
        if ((err.message || "").toLowerCase().includes("rate limit")) startCooldown();
      }
    } catch {
      setError("Google sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleBack() {
    if (user) navigate("/user-dashboard", { replace: true });
    else navigate("/", { replace: true });
  }

  if (loading) {
    return (
      <div className="relative min-h-[60vh] flex items-center justify-center bg-background">
        <AnimatedBackground />
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-background text-foreground overflow-hidden">
      <AnimatedBackground />
      <motion.div
        className="auth-card relative w-full max-w-md rounded-2xl p-6 md:p-8 z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-center justify-between gap-3 mb-6">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 rounded-xl hover:bg-white/5 text-foreground"
            onClick={handleBack}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 text-right pr-2">
            <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
              {isSignUp ? "Create account" : "Log in"}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {isSignUp
                ? "Sign up with email or Google to use ShipSheet."
                : "Log in to access your dashboard."}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {friendlyError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 mb-4"
            >
              {friendlyError}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="auth-email" className="text-foreground">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                disabled={isDisabled}
                className="pl-10 h-11 glass-input rounded-lg"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="auth-password" className="text-foreground">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                required
                minLength={6}
                disabled={isDisabled}
                className="pl-10 pr-10 h-11 glass-input rounded-lg"
              />
              <button
                type="button"
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {isSignUp && (
              <p className="text-xs text-muted-foreground">Minimum 6 characters</p>
            )}
          </div>
          <Button
            type="submit"
            className="w-full h-12 rounded-xl font-semibold btn-violet-gradient disabled:opacity-60 disabled:hover:scale-100"
            disabled={isDisabled}
          >
            {cooldown > 0
              ? `Wait ${cooldown}s`
              : submitting
              ? "Please wait…"
              : isSignUp
              ? "Sign up"
              : "Log in"}
          </Button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase text-muted-foreground">
            <span className="bg-card px-3">or continue with</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full h-12 rounded-xl border-border hover:bg-muted/50 gap-2"
          onClick={handleGoogleClick}
          disabled={isDisabled}
        >
          <GoogleIcon />
          Continue with Google
        </Button>

        <p className="text-center text-sm text-muted-foreground mt-6">
          {isSignUp ? "Already have an account? " : "Don't have an account? "}
          <button
            type="button"
            className="font-medium text-primary hover:underline"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError(null);
            }}
          >
            {isSignUp ? "Log in" : "Sign up"}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
