import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users, CalendarCheck, Siren, FileBarChart2, ArrowUpRight, ChevronRight,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { GlowCard } from "@/components/GlowCard";
import { collection, onSnapshot, orderBy, query, limit } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { hospital } from "@/lib/mock-data";

export const Route = createFileRoute("/app/dashboard")({ component: DoctorDashboard });

type Appt = { id: string; slot?: string; patientName?: string; department?: string; status?: string };
type Rpt  = { id: string; patientName?: string; type?: string; createdAt?: { toDate?: () => Date }; status?: string };
type Q    = { id: string; token?: number; name?: string; status?: string };

function DoctorDashboard() {
  const [appts, setAppts] = useState<Appt[]>([]);
  const [reports, setReports] = useState<Rpt[]>([]);
  const [queue, setQueue] = useState<Q[]>([]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const u1 = onSnapshot(query(collection(db, "appointments"), orderBy("createdAt", "desc"), limit(10)),
      (s) => setAppts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appt, "id">) }))), () => {});
    const u2 = onSnapshot(query(collection(db, "reports"), orderBy("createdAt", "desc"), limit(6)),
      (s) => setReports(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Rpt, "id">) }))), () => {});
    const u3 = onSnapshot(query(collection(db, "queue"), orderBy("token", "asc"), limit(20)),
      (s) => setQueue(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Q, "id">) }))), () => {});
    return () => { u1(); u2(); u3(); };
  }, []);

  const currentT = queue.find((q) => q.status === "current")?.token ?? 0;
  const waiting = queue.filter((q) => q.status === "waiting");
  const todayAppts = appts.length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Patients in queue" value={waiting.length + (currentT > 0 ? 1 : 0)} trend={hospital.name} accent="primary" />
        <StatCard icon={CalendarCheck} label="Appointments" value={todayAppts} trend="Recent bookings" accent="cyan" />
        <StatCard icon={Siren} label="Emergency line" value={108} accent="destructive" trend="Ambulance" />
        <StatCard icon={FileBarChart2} label="Reports Uploaded" value={reports.length} accent="success" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlowCard className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-display text-lg font-semibold text-foreground">Recent appointments</div>
            <Link to="/app/appointments" className="text-xs text-cyan hover:underline">Book new</Link>
          </div>
          {appts.length === 0 ? (
            <EmptyState text="No appointments yet. New bookings will appear here in real time." />
          ) : (
            <DataTable
              cols={["Time", "Patient", "Department", "Status"]}
              rows={appts.slice(0, 6).map((a) => [
                a.slot ?? "—", a.patientName ?? "—", a.department ?? "—",
                <StatusPill key={a.id} status={a.status ?? "Confirmed"} />,
              ])}
            />
          )}
        </GlowCard>

        <GlowCard>
          <div className="flex items-center justify-between">
            <div className="font-display text-lg font-semibold text-foreground">Live Queue</div>
            <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] uppercase tracking-wider text-success ring-1 ring-success/30">Live</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <TokenBox label="Current" value={String(currentT).padStart(2, "0")} accent="cyan" />
            <TokenBox label="Next"    value={String(waiting[0]?.token ?? "—").padStart(2, "0")} accent="primary" />
            <TokenBox label="Waiting" value={String(waiting.length).padStart(2, "0")} accent="warning" />
          </div>
          <Link to="/app/queue" className="mt-4 inline-flex items-center gap-1 text-xs text-cyan hover:underline">
            Open queue manager <ChevronRight className="h-3 w-3" />
          </Link>
        </GlowCard>
      </div>

      <GlowCard>
        <div className="mb-3 flex items-center justify-between">
          <div className="font-display text-lg font-semibold text-foreground">Recent reports</div>
          <Link to="/app/reports" className="text-xs text-cyan hover:underline inline-flex items-center gap-1">View all <ArrowUpRight className="h-3 w-3" /></Link>
        </div>
        {reports.length === 0 ? (
          <EmptyState text="No reports uploaded yet." />
        ) : (
          <DataTable
            cols={["Patient", "Type", "Date", "Status"]}
            rows={reports.map((r) => [
              r.patientName ?? "—",
              r.type ?? "Report",
              (r.createdAt?.toDate?.() ?? new Date()).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
              <StatusPill key={r.id} status={r.status ?? "Pending"} />,
            ])}
          />
        )}
      </GlowCard>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">{text}</div>;
}

function TokenBox({ label, value, accent }: { label: string; value: string; accent: "cyan" | "primary" | "warning" }) {
  const c = { cyan: "text-cyan border-cyan/40", primary: "text-primary border-primary/40", warning: "text-warning border-warning/40" }[accent];
  return (
    <div className={`rounded-xl border bg-secondary/30 p-3 text-center ${c}`}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 font-display text-2xl font-bold">{value}</div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    Confirmed: "bg-cyan/15 text-cyan ring-cyan/30",
    "In Progress": "bg-primary/15 text-primary ring-primary/30",
    Waiting: "bg-warning/15 text-warning ring-warning/30",
    Reviewed: "bg-success/15 text-success ring-success/30",
    Pending: "bg-warning/15 text-warning ring-warning/30",
    Done: "bg-success/15 text-success ring-success/30",
  };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${map[status] ?? "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
}

export function DataTable({ cols, rows }: { cols: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {cols.map((c) => <th key={c} className="px-3 py-2 font-medium">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-border/40 transition hover:bg-secondary/40">
              {row.map((cell, j) => <td key={j} className="px-3 py-3 text-foreground/90">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Keep a tiny no-op so motion stays imported if needed later
void motion;
