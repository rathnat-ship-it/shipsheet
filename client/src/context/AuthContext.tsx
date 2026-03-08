import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { isValidEmail, isValidPassword } from "@/utils/validation";

export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export interface AuthContextValue extends AuthState {
  signup: (email: string, password: string) => Promise<{ error: Error | null }>;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  loginWithGoogle: () => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const updateState = useCallback((session: Session | null) => {
    setSession(session);
    setUser(session?.user ?? null);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (mounted && initialSession) {
          updateState(initialSession);
        } else if (mounted) {
          updateState(null);
        }
      } catch (err) {
        if (mounted) updateState(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) updateState(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [updateState]);

  const signup = useCallback(async (email: string, password: string): Promise<{ error: Error | null }> => {
    if (!isValidEmail(email)) return { error: new Error("Please enter a valid email address.") };
    if (!isValidPassword(password)) return { error: new Error("Password must be at least 6 characters.") };
    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: undefined },
      });
      if (signUpError) return { error: signUpError };

      const { data: sessionData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        const msg = (signInError.message || "").toLowerCase();
        if (msg.includes("email not confirmed")) {
          return {
            error: new Error(
              "Email confirmation is disabled in development. Please disable it in Supabase Auth settings.",
            ),
          };
        }
        return { error: signInError };
      }
      if (sessionData?.user?.id) {
        console.log("User created:", sessionData.user.id);
      }
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error("Signup failed.") };
    }
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<{ error: Error | null }> => {
    if (!isValidEmail(email)) return { error: new Error("Please enter a valid email address.") };
    if (!isValidPassword(password)) return { error: new Error("Password must be at least 6 characters.") };
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error ?? null };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error("Login failed.") };
    }
  }, []);

  const loginWithGoogle = useCallback(async (): Promise<{ error: Error | null }> => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/user-dashboard`,
        },
      });
      return { error: error ?? null };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error("Google login failed.") };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
    } catch {
      setUser(null);
      setSession(null);
    }
  }, []);

  const value: AuthContextValue = {
    user,
    session,
    loading,
    signup,
    login,
    loginWithGoogle,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
