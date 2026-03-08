import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { PackageSearch, CheckCircle2, ArrowRight, Zap, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/AnimatedBackground";

const features = [
  {
    icon: Zap,
    title: "AI Risk Prediction",
    desc: "ML-powered failure probability scoring for every address.",
  },
  {
    icon: ShieldCheck,
    title: "Smart Autocorrection",
    desc: "Fuzzy matching and pincode validation to fix typos instantly.",
  },
  {
    icon: CheckCircle2,
    title: "Geo Clustering",
    desc: "Visual insights into your shipping density and distribution.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col relative overflow-hidden bg-background">
      <AnimatedBackground />
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-12 md:py-20 relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8"
          >
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium text-primary">Intelligent Shipping for Instagram Sellers</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="text-4xl md:text-6xl lg:text-7xl font-display font-extrabold leading-tight mb-6 text-foreground"
          >
            Risk-free logistics{" "}
            <span className="text-primary">at lightspeed.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            ShipSheet helps Instagram sellers validate addresses, predict delivery failures, and optimize routes—so you ship with confidence.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button size="lg" className="w-full sm:w-auto text-base h-12 px-8 rounded-xl btn-violet-gradient" asChild>
              <Link to="/auth">
                Get started
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto h-12 px-8 rounded-xl border-white/20 hover:bg-white/5"
              asChild
            >
              <Link to="/auth">Log in</Link>
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-20 md:mt-24 w-full"
        >
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08, duration: 0.3 }}
                whileHover={{ scale: 1.03, y: -4 }}
                className="rounded-xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-md p-8 flex flex-col items-center gap-4 text-center shadow-lg hover:shadow-xl hover:border-white/[0.12] transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30 text-primary">
                  <Icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-display font-bold text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.desc}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      <footer className="border-t border-border bg-card/50 py-8 px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm font-medium text-foreground mb-2">Contact Us</p>
          <a
            href="mailto:shipsheetai.contact@gmail.com"
            className="text-primary hover:underline font-medium"
          >
            shipsheetai.contact@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}
