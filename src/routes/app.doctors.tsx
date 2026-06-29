import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Stethoscope, GraduationCap, Clock, X, CheckCircle2, CalendarCheck, CalendarDays } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { doctors, hospital, getNextAvailable, type Doctor } from "@/lib/mock-data";

export const Route = createFileRoute("/app/doctors")({ component: Doctors });

function Doctors() {
  const [profile, setProfile] = useState<Doctor | null>(null);
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <GlowCard className="border-cyan/30 bg-cyan/5">
        <div className="font-display text-lg font-semibold text-foreground">{hospital.name}</div>
        <div className="text-xs text-muted-foreground">{hospital.tagline} · {doctors.length} consultants on panel</div>
        <div className="mt-1 text-[11px] text-muted-foreground">{hospital.address}</div>
      </GlowCard>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {doctors.map((d) => {
          const next = getNextAvailable(d.id);
          return (
            <GlowCard key={d.id}>
              <div className="flex items-center gap-4">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-cyan text-lg font-semibold text-white">
                  {d.initials}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-base font-semibold text-foreground">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{d.dept}</div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <GraduationCap className="h-3 w-3 text-cyan" /> {d.qualification}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-cyan" /> {d.exp} experience</span>
                {next && (
                  <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] text-success ring-1 ring-success/30">
                    Next: {next.date === new Date().toISOString().slice(0,10) ? "Today" : next.date} · {next.slot}
                  </span>
                )}
              </div>

              <div className="mt-3 rounded-xl border border-border/60 bg-background/40 p-2.5 text-[11px] text-muted-foreground">
                <div className="mb-1 inline-flex items-center gap-1 font-medium text-foreground">
                  <CalendarDays className="h-3 w-3 text-cyan" /> Consultation timings
                </div>
                <ul className="space-y-0.5">
                  {d.schedule.map((s, i) => (
                    <li key={i}><span className="text-foreground">{s.daysLabel}</span> · {s.label}: {s.display}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {d.treatments.slice(0, 3).map((t) => (
                  <span key={t} className="rounded-full bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground ring-1 ring-border/60">{t}</span>
                ))}
                {d.treatments.length > 3 && (
                  <span className="text-[10px] text-muted-foreground">+{d.treatments.length - 3} more</span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setProfile(d)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs font-medium text-foreground hover:border-cyan/40"
                >
                  View Profile
                </button>
                <Link
                  to="/app/appointments"
                  search={{ doctor: d.id } as never}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-cyan px-3 py-2 text-xs font-semibold text-white glow-primary"
                >
                  <Stethoscope className="h-3 w-3" /> Book
                </Link>
              </div>
            </GlowCard>
          );
        })}
      </div>

      <AnimatePresence>
        {profile && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
            onClick={() => setProfile(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl glass-strong p-6 glow-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-cyan text-xl font-semibold text-white">
                    {profile.initials}
                  </div>
                  <div>
                    <div className="font-display text-xl font-semibold text-foreground">{profile.name}</div>
                    <div className="text-xs text-muted-foreground">{profile.dept}</div>
                    <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <GraduationCap className="h-3 w-3 text-cyan" /> {profile.qualification}
                    </div>
                  </div>
                </div>
                <button onClick={() => setProfile(null)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted/40 hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>

              <div className="mt-4 text-xs text-muted-foreground inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-cyan" /> {profile.exp} experience
              </div>

              <div className="mt-4 rounded-xl border border-border/60 bg-background/40 p-3">
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <CalendarDays className="h-3.5 w-3.5 text-cyan" /> Consultation days & timings
                </div>
                <ul className="space-y-1 text-xs">
                  {profile.schedule.map((s, i) => (
                    <li key={i} className="flex items-center justify-between">
                      <span className="text-foreground">{s.daysLabel}</span>
                      <span className="text-muted-foreground">{s.label}: {s.display}</span>
                    </li>
                  ))}
                </ul>
                {(() => {
                  const n = getNextAvailable(profile.id);
                  return n ? (
                    <div className="mt-2 text-[11px] text-success">Next available: {n.date} · {n.slot}</div>
                  ) : null;
                })()}
              </div>

              <div className="mt-4">
                <div className="mb-2 text-xs font-medium text-muted-foreground">Treatments handled</div>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {profile.treatments.map((t) => (
                    <li key={t} className="inline-flex items-center gap-2 text-xs text-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" /> {t}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => { const id = profile.id; setProfile(null); navigate({ to: "/app/appointments", search: { doctor: id } as never }); }}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-cyan py-2.5 text-sm font-semibold text-white glow-primary"
              >
                <CalendarCheck className="h-4 w-4" /> Book Appointment
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
