import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, hoverEffect = false, ...props }, ref) => {
    const Component = hoverEffect ? motion.div : "div";
    const animationProps = hoverEffect
      ? {
          whileHover: { y: -5, transition: { duration: 0.2 } },
          whileTap: { y: 0 },
        }
      : {};

    return (
      <Component
        ref={ref as any}
        className={cn(
          "glass-panel rounded-2xl p-6 transition-all duration-300",
          hoverEffect && "hover:shadow-[0_8px_40px_0_rgba(124,58,237,0.15)] hover:border-primary/30 cursor-pointer",
          className
        )}
        {...animationProps}
        {...props}
      />
    );
  }
);
GlassCard.displayName = "GlassCard";
