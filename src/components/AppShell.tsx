import { useEffect, useState } from "react";
import { Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Menu, Search, X, Loader2 } from "lucide-react";
import { AppSidebar } from "./AppSidebar";
import { BlurOrbs } from "./BlurOrbs";
import { useAuth, pathForRole, type Role } from "@/contexts/AuthContext";


const titles: Record<string, { title: string; sub: string }> = {
  "/app/dashboard": { title: "Doctor Dashboard", sub: "Live overview of today's clinical operations" },
  "/app/patient": { title: "Patient Dashboard", sub: "Your personal health hub" },
  "/app/reception": { title: "Reception Desk", sub: "Front-desk operations & live queue" },
  "/app/appointments": { title: "Appointments", sub: "Book and manage patient visits" },
  "/app/queue": { title: "Live Queue", sub: "Real-time token & waiting room" },
  "/app/reports": { title: "Report Explainer", sub: "AI-assisted clinical report analysis" },
  "/app/prescription": { title: "Prescription Scanner", sub: "OCR & medication extraction" },
  "/app/emergency": { title: "Emergency Support", sub: "Nearest hospitals & ambulance" },
  "/app/doctors": { title: "Doctors", sub: "Specialists across departments" },
  "/app/patients": { title: "Patients", sub: "Patient registry & records" },
  "/app/settings": { title: "Settings", sub: "Profile, security & preferences" },
  "/app/notifications": { title: "Notifications", sub: "Real-time alerts from Sri Lakshmi Srinivasa Doctors Plaza" },
};

// Role-based route access. Routes not listed are allowed for all authenticated roles.
const ROUTE_ROLES: Record<string, Role[]> = {
  "/app/dashboard": ["doctor", "admin"],
  "/app/patient": ["patient"],
  "/app/reception": ["reception", "admin"],
  "/app/appointments": ["doctor", "reception", "admin", "patient"],
  "/app/queue": ["doctor", "reception", "admin"],
  "/app/reports": ["patient", "doctor", "admin"],
  "/app/prescription": ["doctor", "patient", "admin"],
  "/app/emergency": ["patient", "doctor", "reception", "admin"],
  "/app/doctors": ["doctor", "reception", "admin", "patient"],
  "/app/patients": ["doctor", "reception", "admin"],
  "/app/settings": ["doctor", "patient", "reception", "admin"],
  "/app/notifications": ["doctor", "patient", "reception", "admin"],
};

function isRouteAllowed(path: string, role: Role | undefined) {
  if (!role) return false;
  const key = Object.keys(ROUTE_ROLES).find((p) => path.startsWith(p));
  if (!key) return true;
  return ROUTE_ROLES[key].includes(role);
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (r) => r.location.pathname });
  const meta = titles[path] ?? { title: "MediFlow", sub: "Smarter patient management" };
  const navigate = useNavigate();
  const { user, profile, loading, configured } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user || !configured) {
      navigate({ to: "/login", search: { redirect: path } });
      return;
    }
    if (profile && !isRouteAllowed(path, profile.role)) {
      navigate({ to: pathForRole(profile.role) });
    }
  }, [loading, user, profile, configured, navigate, path]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-muted-foreground text-sm gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        Loading workspace…
      </div>
    );
  }


  return (
    <div className="relative flex min-h-screen w-full text-foreground">
      <BlurOrbs />

      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-screen lg:block">
        <AppSidebar />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ x: -320 }} animate={{ x: 0 }} exit={{ x: -320 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="absolute inset-y-0 left-0"
            >
              <AppSidebar onNavigate={() => setOpen(false)} />
              <button
                onClick={() => setOpen(false)}
                className="absolute right-2 top-2 rounded-lg p-2 text-muted-foreground hover:bg-accent"
              ><X className="h-5 w-5" /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/50 bg-background/60 backdrop-blur-xl px-4 py-3 sm:px-6 lg:px-8">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-muted-foreground hover:bg-accent lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg font-semibold text-foreground sm:text-xl">{meta.title}</h1>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">{meta.sub}</p>
          </div>
          <div className="hidden items-center gap-2 rounded-xl glass px-3 py-2 md:flex">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Search patients, doctors, reports…"
              className="w-72 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded bg-secondary/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">⌘K</kbd>
          </div>
          <Link to="/app/notifications" className="relative rounded-xl glass p-2.5 hover:glow-border" aria-label="Notifications">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive shadow-[0_0_8px_var(--color-destructive)]" />
          </Link>
        </header>

        <motion.main
          key={path}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="flex-1 p-4 sm:p-6 lg:p-8"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}
