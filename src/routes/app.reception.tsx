import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ListOrdered, UserPlus, CalendarCheck, Stethoscope, Ticket, Search, Loader2 } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { GlowCard } from "@/components/GlowCard";
import { DataTable, StatusPill } from "./app.dashboard";
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { doctors, hospital } from "@/lib/mock-data";

export const Route = createFileRoute("/app/reception")({ component: Reception });

type Appt = { id: string; slot?: string; patientName?: string; doctorName?: string; department?: string; status?: string };
type Q = { id: string; token?: number; name?: string; status?: string };

function Reception() {
  const [appts, setAppts] = useState<Appt[]>([]);
  const [queueItems, setQueueItems] = useState<Q[]>([]);
  const [patientName, setPatientName] = useState("");
  const [doctorId, setDoctorId] = useState(doctors[0].id);
  const [issuing, setIssuing] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const u1 = onSnapshot(query(collection(db, "appointments"), orderBy("createdAt", "desc")),
      (s) => setAppts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appt, "id">) }))), () => {});
    const u2 = onSnapshot(query(collection(db, "queue"), orderBy("token", "asc")),
      (s) => setQueueItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Q, "id">) }))), () => {});
    return () => { u1(); u2(); };
  }, []);

  const issueToken = async () => {
    if (!patientName.trim() || !isFirebaseConfigured) return;
    setIssuing(true);
    try {
      const doc = doctors.find((d) => d.id === doctorId)!;
      const nextToken = (queueItems[queueItems.length - 1]?.token ?? 0) + 1;
      await addDoc(collection(db, "queue"), {
        token: nextToken,
        name: patientName.trim(),
        doctorId: doc.id,
        doctorName: doc.name,
        department: doc.dept,
        status: "waiting",
        createdAt: serverTimestamp(),
      });
      setPatientName("");
    } catch (e) { console.error(e); } finally { setIssuing(false); }
  };

  const last = queueItems[queueItems.length - 1];
  const waitingCount = queueItems.filter((q) => q.status === "waiting").length;
  const filteredAppts = appts.filter((a) =>
    !search || [a.patientName, a.doctorName, a.department].some((x) => x?.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ListOrdered} label="Active Queue" value={waitingCount} accent="cyan" />
        <StatCard icon={UserPlus} label="Tokens issued" value={queueItems.length} accent="primary" />
        <StatCard icon={CalendarCheck} label="Appointments" value={appts.length} accent="success" />
        <StatCard icon={Stethoscope} label="Doctors" value={doctors.length} trend={hospital.name} accent="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlowCard glow className="lg:col-span-1">
          <div className="font-display text-lg font-semibold text-foreground">Generate token</div>
          <p className="mt-1 text-xs text-muted-foreground">For walk-in patients</p>
          <div className="mt-4 space-y-3">
            <input value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="Patient name" className="w-full rounded-xl border border-border/60 bg-input/40 px-3 py-2.5 text-sm outline-none focus:border-cyan/60" />
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="w-full rounded-xl border border-border/60 bg-input/40 px-3 py-2.5 text-sm outline-none focus:border-cyan/60">
              {doctors.map((d) => <option key={d.id} value={d.id} className="bg-background">{d.dept} — {d.name}</option>)}
            </select>
            <button onClick={issueToken} disabled={issuing || !patientName.trim()} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-cyan py-2.5 text-sm font-semibold text-white glow-primary disabled:opacity-60">
              {issuing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ticket className="h-4 w-4" />} Generate Token
            </button>
          </div>

          <div className="mt-6 rounded-xl glass p-4 text-center">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Last issued</div>
            <div className="mt-1 font-display text-4xl font-bold text-cyan">{last?.token ?? "—"}</div>
            <div className="mt-1 text-xs text-muted-foreground">{last ? `${last.name}` : "No tokens yet"}</div>
          </div>
        </GlowCard>

        <GlowCard className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-display text-lg font-semibold text-foreground">Live queue</div>
            <Link to="/app/queue" className="text-xs text-cyan hover:underline">Full view</Link>
          </div>
          {queueItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">No active tokens.</div>
          ) : (
            <DataTable
              cols={["Token", "Patient", "Status"]}
              rows={queueItems.slice(0, 7).map((q) => [
                <span key={q.id} className="font-display font-semibold text-foreground">#{q.token}</span>,
                q.name ?? "—",
                <StatusPill key={q.id} status={q.status === "current" ? "In Progress" : q.status === "done" ? "Done" : "Waiting"} />,
              ])}
            />
          )}
        </GlowCard>
      </div>

      <GlowCard>
        <div className="mb-3 flex items-center justify-between">
          <div className="font-display text-lg font-semibold text-foreground">Appointments</div>
          <div className="flex items-center gap-2 rounded-xl glass px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" className="w-40 bg-transparent text-xs outline-none" />
          </div>
        </div>
        {filteredAppts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">No appointments yet.</div>
        ) : (
          <DataTable
            cols={["Time", "Patient", "Doctor", "Department", "Status"]}
            rows={filteredAppts.map((a) => [
              a.slot ?? "—", a.patientName ?? "—", a.doctorName ?? "—", a.department ?? "—",
              <StatusPill key={a.id} status={a.status ?? "Confirmed"} />,
            ])}
          />
        )}
      </GlowCard>
    </div>
  );
}
