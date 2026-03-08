import { BackgroundOrbs } from "@/components/ui/background-orbs";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { useLogin, useUser } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { PackageSearch, CheckCircle2, ArrowRight, Zap, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect } from "react";

export default function Landing() {
  const [_, setLocation] = useLocation();
  const { data: user, isLoading } = useUser();
  const login = useLogin();

  useEffect(() => {
    if (user) {
      setLocation("/dashboard");
    }
  }, [user, setLocation]);

  const handleGoogleLogin = () => {
    // In a real Supabase/Google OAuth setup, this would redirect to Supabase.
    // For this prototype, we'll continue with the high-fidelity mock flow.
    login.mutate({
      email: "founder@startup.com",
      name: "Alex Founder",
      avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop"
    });
  };

  if (isLoading) return null;

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-[#F5F3FF]">
      <BackgroundOrbs />
      
      <header className="py-6 px-8 flex items-center justify-between z-10 relative max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#C4B5FD] flex items-center justify-center shadow-lg shadow-primary/20">
            <PackageSearch className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-display font-bold text-[#7C3AED] tracking-wide">ShipSheet AI</span>
        </div>
        <Button 
          variant="outline" 
          className="glass-panel border-[#7C3AED]/10 hover:bg-[#7C3AED]/5 text-[#7C3AED] rounded-full px-6"
          onClick={handleGoogleLogin}
          disabled={login.isPending}
        >
          {login.isPending ? "Connecting..." : "Sign In"}
        </Button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 z-10 relative">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center max-w-4xl mx-auto mt-10 md:mt-20"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel border-[#7C3AED]/10 mb-8">
            <span className="flex h-2 w-2 rounded-full bg-[#7C3AED] animate-pulse"></span>
            <span className="text-sm font-medium text-[#7C3AED]/80">ShipSheet AI Upgrade is now live</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-display font-extrabold leading-tight mb-6 text-[#1E1B4B]">
            Risk-free logistics <br className="hidden md:block"/>
            <span className="text-[#7C3AED]">at lightspeed.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-[#4C1D95]/70 max-w-2xl mx-auto mb-10 leading-relaxed">
            AI-powered risk prediction and route optimization for small businesses. Stop losing money on failed deliveries.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              size="lg" 
              className="w-full sm:w-auto text-lg h-14 px-8 rounded-full bg-[#7C3AED] text-white hover:bg-[#6D28D9] hover:scale-105 transition-all shadow-[0_0_40px_rgba(124,58,237,0.3)]"
              onClick={handleGoogleLogin}
              disabled={login.isPending}
            >
              Continue with Google
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-24 mb-20 w-full"
        >
          {[
            { icon: Zap, title: "AI Risk Prediction", desc: "ML-powered failure probability scoring for every address." },
            { icon: ShieldCheck, title: "Smart Autocorrection", desc: "Fuzzy matching and pincode validation to fix typos instantly." },
            { icon: CheckCircle2, title: "Geo Clustering", desc: "Visual insights into your shipping density and distribution." }
          ].map((feature) => (
            <GlassCard key={feature.title} className="text-center p-8 flex flex-col items-center gap-4 border-none shadow-sm hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-full bg-[#7C3AED]/10 flex items-center justify-center border border-[#7C3AED]/20 text-[#7C3AED]">
                <feature.icon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1B4B]">{feature.title}</h3>
              <p className="text-[#4C1D95]/70">{feature.desc}</p>
            </GlassCard>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
