import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  LayoutDashboard, CalendarCheck, Users, FileBarChart2, ScanLine,
  Siren, Stethoscope, UserRound, Settings, ListOrdered, Activity, LogOut, Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

import type { Role } from "@/contexts/AuthContext";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; roles: Role[] };

const nav: readonly NavItem[] = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["doctor", "admin"] },
  { to: "/app/patient", label: "My Health", icon: UserRound, roles: ["patient"] },
  { to: "/app/reception", label: "Reception", icon: ListOrdered, roles: ["reception", "admin"] },
  { to: "/app/appointments", label: "Appointments", icon: CalendarCheck, roles: ["doctor", "reception", "admin", "patient"] },
  { to: "/app/queue", label: "Queue System", icon: ListOrdered, roles: ["doctor", "reception", "admin"] },
  { to: "/app/reports", label: "Reports", icon: FileBarChart2, roles: ["patient", "doctor", "admin"] },
  { to: "/app/prescription", label: "Prescription Scanner", icon: ScanLine, roles: ["doctor", "patient", "admin"] },
  { to: "/app/emergency", label: "Emergency", icon: Siren, roles: ["patient", "doctor", "reception", "admin"] },
  { to: "/app/doctors", label: "Doctors", icon: Stethoscope, roles: ["doctor", "reception", "admin", "patient"] },
  { to: "/app/patients", label: "Patients", icon: UserRound, roles: ["doctor", "reception", "admin"] },
  { to: "/app/notifications", label: "Notifications", icon: Bell, roles: ["doctor", "patient", "reception", "admin"] },
  { to: "/app/settings", label: "Settings", icon: Settings, roles: ["doctor", "patient", "reception", "admin"] },
] as const;

const roleLabel: Record<string, string> = {
  doctor: "Doctor · Online",
  patient: "Patient · Verified",
  reception: "Reception · On-duty",
  admin: "Administrator · Online",
};

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const name = profile?.name ?? "Guest";
  const initials = name.replace(/^Dr\.\s*/, "").split(" ").map((w: string) => w[0]).slice(0, 2).join("");

  const logout = async () => { await signOut(); navigate({ to: "/login" }); };

  return (
    <aside className="flex h-full w-72 flex-col gap-2 border-r border-border bg-sidebar backdrop-blur-xl px-4 py-6">
      <Link to="/login" className="flex items-center gap-2.5 px-2 pb-4">
        <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-cyan glow-primary">
          <Activity className="h-5 w-5 text-white" strokeWidth={2.5} />
        </div>
        <div>
          <div className="font-display text-lg font-semibold tracking-tight text-foreground">MediFlow</div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-primary">Care · OS</div>
        </div>
      </Link>

      <div className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Navigation
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {nav.filter((item) => !profile?.role || item.roles.includes(profile.role)).map((item) => {
          const active = path.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground hover:bg-accent",
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-primary/12 to-cyan/8 ring-1 ring-primary/30 shadow-[0_4px_18px_-6px_var(--color-glow)]"
                />
              )}
              <Icon className={cn("relative h-[18px] w-[18px] shrink-0", active && "text-primary")} />
              <span className="relative font-medium">{item.label}</span>
              {active && <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-2 rounded-xl glass-strong p-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-primary to-cyan text-xs font-semibold text-white">
            {initials || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-foreground">{name}</div>
            <div className="truncate text-xs text-muted-foreground">{roleLabel[profile?.role ?? ""] ?? "Online"}</div>
          </div>
          <button onClick={logout} title="Sign out" className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-destructive">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
