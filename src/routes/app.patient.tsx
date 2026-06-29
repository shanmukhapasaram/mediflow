import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarCheck, FileBarChart2, HeartPulse, Clock, MapPin, Stethoscope } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { StatCard } from "@/components/StatCard";
import { DataTable, StatusPill } from "./app.dashboard";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { hospital } from "@/lib/mock-data";

export const Route = createFileRoute("/app/patient")({ component: PatientDashboard });

type Appt = { id: string; slot?: string; date?: string; doctorName?: string; department?: string; status?: string; createdAt?: { toDate?: () => Date } };
type Rpt = { id: string; type?: string; status?: string; createdAt?: { toDate?: () => Date } };

function PatientDashboard() {
  const { profile } = useAuth();
  const [appts, setAppts] = useState<Appt[]>([]);
  const [reports, setReports] = useState<Rpt[]>([]);

  useEffect(() => {
    if (!isFirebaseConfigured || !profile?.uid) return;
    const u1 = onSnapshot(
      query(collection(db, "appointments"), where("patientUid", "==", profile.uid)),
      (s) => setAppts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appt, "id">) }))),
      () => {},
    );
    const u2 = onSnapshot(
      query(collection(db, "reports"), where("uid", "==", profile.uid), orderBy("createdAt", "desc")),
      (s) => setReports(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Rpt, "id">) }))),
      () => {},
    );
    return () => { u1(); u2(); };
  }, [profile?.uid]);

  const upcoming = appts
    .filter((a) => (a.status ?? "Confirmed") !== "Done")
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CalendarCheck} label="Upcoming Visits" value={appts.filter((a) => (a.status ?? "Confirmed") !== "Done").length} accent="cyan" />
        <StatCard icon={FileBarChart2} label="My Reports" value={reports.length} accent="success" />
        <StatCard icon={Stethoscope} label="Specialists" value={7} trend={hospital.name} accent="primary" />
        <StatCard icon={HeartPulse} label="Emergency" value={108} accent="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlowCard glow className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="font-display text-lg font-semibold text-foreground">Upcoming appointment</div>
            {upcoming && <span className="rounded-full bg-cyan/15 px-2 py-0.5 text-[10px] uppercase tracking-wider text-cyan ring-1 ring-cyan/30">{upcoming.status ?? "Confirmed"}</span>}
          </div>
          {upcoming ? (
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-cyan text-xl font-semibold text-white">
                {(upcoming.doctorName ?? "Dr").split(" ").map((p) => p[0]).slice(0, 2).join("")}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-xl font-semibold text-foreground">{upcoming.doctorName}</div>
                <div className="text-sm text-muted-foreground">{upcoming.department} · {hospital.name}</div>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-cyan" /> {upcoming.date} · {upcoming.slot}</span>
                  <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-cyan" /> {hospital.address}</span>
                </div>
              </div>
              <Link to="/app/queue" className="rounded-xl bg-gradient-to-r from-primary to-cyan px-4 py-2 text-sm font-medium text-white glow-primary">
                Check queue
              </Link>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-border/60 p-8 text-center">
              <p className="text-sm text-muted-foreground">You have no upcoming appointments.</p>
              <Link to="/app/appointments" className="mt-3 inline-flex rounded-xl bg-gradient-to-r from-primary to-cyan px-4 py-2 text-sm font-semibold text-white glow-primary">
                Book an appointment
              </Link>
            </div>
          )}
        </GlowCard>

        <GlowCard>
          <div className="mb-3 font-display text-lg font-semibold text-foreground">My reports</div>
          {reports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
              No reports yet. Upload one from the Reports page.
            </div>
          ) : (
            <DataTable
              cols={["Type", "Date", "Status"]}
              rows={reports.slice(0, 5).map((r) => [
                r.type ?? "Report",
                (r.createdAt?.toDate?.() ?? new Date()).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
                <StatusPill key={r.id} status={r.status ?? "Pending"} />,
              ])}
            />
          )}
        </GlowCard>
      </div>

      <GlowCard>
        <div className="mb-3 font-display text-lg font-semibold text-foreground">All appointments</div>
        {appts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">No appointments booked yet.</div>
        ) : (
          <DataTable
            cols={["Date", "Slot", "Doctor", "Department", "Status"]}
            rows={appts.map((a) => [
              a.date ?? "—", a.slot ?? "—", a.doctorName ?? "—", a.department ?? "—",
              <StatusPill key={a.id} status={a.status ?? "Confirmed"} />,
            ])}
          />
        )}
      </GlowCard>
    </div>
  );
}
