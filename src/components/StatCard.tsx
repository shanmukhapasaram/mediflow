import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect } from "react";
import type { LucideIcon } from "lucide-react";
import { GlowCard } from "./GlowCard";

export function StatCard({
  icon: Icon, label, value, suffix = "", trend, accent = "primary",
}: {
  icon: LucideIcon; label: string; value: number; suffix?: string;
  trend?: string; accent?: "primary" | "cyan" | "success" | "warning" | "destructive";
}) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => { const c = animate(mv, value, { duration: 1.2, ease: "easeOut" }); return c.stop; }, [value, mv]);

  const accentClass = {
    primary: "from-primary/30 to-primary/0 text-primary",
    cyan: "from-cyan/30 to-cyan/0 text-cyan",
    success: "from-success/30 to-success/0 text-success",
    warning: "from-warning/30 to-warning/0 text-warning",
    destructive: "from-destructive/30 to-destructive/0 text-destructive",
  }[accent];

  return (
    <GlowCard className="overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="mt-2 flex items-baseline gap-1">
            <motion.span className="font-display text-3xl font-semibold text-foreground">{rounded}</motion.span>
            {suffix && <span className="text-lg font-medium text-muted-foreground">{suffix}</span>}
          </div>
          {trend && <div className="mt-1 text-xs text-success">{trend}</div>}
        </div>
        <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${accentClass} ring-1 ring-border`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </GlowCard>
  );
}
