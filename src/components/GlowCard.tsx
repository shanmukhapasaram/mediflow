import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type Props = HTMLMotionProps<"div"> & {
  glow?: boolean;
  hover?: boolean;
};

export function GlowCard({ className, glow, hover = true, children, ...rest }: Props) {
  return (
    <motion.div
      whileHover={hover ? { y: -3, scale: 1.005 } : undefined}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={cn(
        "relative rounded-2xl glass-strong p-5 transition-shadow duration-300",
        hover && "hover:glow-border",
        glow && "glow-border",
        className,
      )}
      {...rest}
    >
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan/[0.04] via-transparent to-primary/[0.04]" />
      <div className="relative">{children as React.ReactNode}</div>
    </motion.div>
  );
}
