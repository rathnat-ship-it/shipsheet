import { motion } from "framer-motion";

export function AnimatedBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Base gradient mesh */}
      <div
        className="absolute inset-0 opacity-100"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 20% 20%, rgba(124, 58, 237, 0.15) 0%, transparent 50%)," +
            "radial-gradient(ellipse 60% 40% at 80% 80%, rgba(139, 92, 246, 0.12) 0%, transparent 50%)," +
            "radial-gradient(ellipse 50% 30% at 50% 50%, rgba(167, 139, 250, 0.08) 0%, transparent 60%)",
        }}
      />

      {/* Floating gradient orbs - slow, smooth */}
      <motion.div
        className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-[#7C3AED]/25 via-[#8B5CF6]/15 to-transparent blur-3xl"
        animate={{
          x: [0, 40, -20, 0],
          y: [0, -30, 20, 0],
          opacity: [0.5, 0.8, 0.4, 0.5],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-32 -right-32 h-[450px] w-[450px] rounded-full bg-gradient-to-tl from-[#6D28D9]/20 via-[#A78BFA]/10 to-transparent blur-3xl"
        animate={{
          x: [0, -30, 25, 0],
          y: [0, 40, -25, 0],
          opacity: [0.4, 0.7, 0.3, 0.4],
        }}
        transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-[#C4B5FD]/15 via-transparent to-transparent blur-3xl"
        animate={{
          scale: [1, 1.15, 0.9, 1],
          opacity: [0.2, 0.45, 0.15, 0.2],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Abstract floating shapes */}
      <motion.div
        className="absolute top-[15%] right-[20%] h-24 w-24 rounded-2xl border border-[#7C3AED]/20 bg-[#7C3AED]/5"
        style={{ transform: "rotate(-15deg)" }}
        animate={{
          y: [0, -15, 10, 0],
          rotate: [-15, -10, -20, -15],
          opacity: [0.3, 0.6, 0.2, 0.3],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[25%] left-[15%] h-16 w-16 rounded-full border border-[#8B5CF6]/15 bg-[#8B5CF6]/5"
        animate={{
          x: [0, 20, -10, 0],
          y: [0, -10, 15, 0],
          opacity: [0.2, 0.5, 0.15, 0.2],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-[40%] right-[10%] h-12 w-12 rounded-xl border border-[#A78BFA]/15 bg-[#A78BFA]/5"
        style={{ transform: "rotate(12deg)" }}
        animate={{
          y: [0, 12, -8, 0],
          opacity: [0.25, 0.5, 0.2, 0.25],
        }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Subtle particle dots */}
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute h-1 w-1 rounded-full bg-[#7C3AED]/40"
          style={{
            left: `${10 + (i * 7) % 80}%`,
            top: `${5 + (i * 11) % 90}%`,
          }}
          animate={{
            opacity: [0.2, 0.6, 0.2],
          }}
          transition={{
            duration: 3 + (i % 3),
            repeat: Infinity,
            delay: i * 0.2,
          }}
        />
      ))}
    </div>
  );
}
