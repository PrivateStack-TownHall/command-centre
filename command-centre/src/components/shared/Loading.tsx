import { motion } from "framer-motion";

interface LoadingProps {
  label?: string;
  variant?: "inline" | "page";
}

const dotTransition = (delay: number) => ({
  duration: 0.85,
  repeat: Infinity,
  ease: "easeInOut" as const,
  delay,
});

export default function Loading({
  label = "Loading...",
  variant = "inline",
}: LoadingProps) {
  return (
    <div
      className={
        variant === "page"
          ? "flex min-h-[65vh] w-full flex-col items-center justify-center gap-4"
          : "cc-card flex min-h-[280px] w-full flex-col items-center justify-center gap-4 p-8"
      }
    >
      <div className="flex items-end gap-2">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-3 w-3 rounded-full bg-gradient-to-br from-[#0F2D6B] via-[#2563EB] to-[#FF6B00]"
            animate={{
              y: ["0%", "-85%", "0%"],
              opacity: [0.55, 1, 0.55],
            }}
            transition={dotTransition(i * 0.14)}
          />
        ))}
      </div>

      <p className="text-xs font-bold tracking-wide text-slate-500">{label}</p>
    </div>
  );
}
