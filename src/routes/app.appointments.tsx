import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, Check, Sparkles, AlertCircle, Loader2, CalendarDays } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { departments, doctors, getSlotsForDoctorOnDate, getNextAvailable } from "@/lib/mock-data";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export const Route = createFileRoute("/app/appointments")({
  validateSearch: (s: Record<string, unknown>) => ({ doctor: typeof s.doctor === "string" ? s.doctor : undefined }),
  component: Booking,
});

function Booking() {
  const { profile } = useAuth();
  const search = Route.useSearch();
  const initialDoctor = doctors.find((d) => d.id === search.doctor) ?? doctors[0];
  const initialNext = getNextAvailable(initialDoctor.id);
  const [doctor, setDoctor] = useState(initialDoctor.id);
  const [dept, setDept] = useState(initialDoctor.dept);
  const [date, setDate] = useState(initialNext?.date ?? new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState(initialNext?.slot ?? "");
  const selectedDoc = doctors.find((d) => d.id === doctor)!;
  const availableSlots = useMemo(() => getSlotsForDoctorOnDate(doctor, date), [doctor, date]);
  const patientName = profile?.name ?? "";
  const [phone, setPhone] = useState("");
  const [visitType, setVisitType] = useState("In-person consultation");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isFirebaseConfigured) {
      const msg = "Firebase isn't configured. Add VITE_FIREBASE_* env vars.";
      setError(msg); toast.error(msg); return;
    }
    if (!profile?.uid) {
      const msg = "You must be signed in to book an appointment.";
      setError(msg); toast.error(msg); return;
    }
    const phoneOk = /^[+\d][\d\s\-()]{6,20}$/.test(phone.trim());
    if (!phoneOk) {
      const msg = "Please enter a valid phone number.";
      setError(msg); toast.error(msg); return;
    }
    if (!slot || !availableSlots.includes(slot)) {
      const msg = "Please pick a slot within the doctor's consultation timings.";
      setError(msg); toast.error(msg); return;
    }
    setLoading(true);
    try {
      const doc = doctors.find((d) => d.id === doctor)!;
      const apptRef = await addDoc(collection(db, "appointments"), {
        userId: profile.uid,
        patientUid: profile.uid,
        patientName: profile.name,
        phone: phone.trim(),
        department: dept,
        doctorId: doc.id,
        doctorName: doc.name,
        date,
        slot,
        visitType,
        status: "Confirmed",
        fee: 600,
        createdAt: serverTimestamp(),
      });
      // Auto-create a notification for the patient
      try {
        await addDoc(collection(db, "notifications"), {
          userId: profile.uid,
          type: "appointment",
          title: "Appointment confirmed",
          message: `${doc.name} · ${date} at ${slot}`,
          appointmentId: apptRef.id,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch (nerr) { console.warn("notification create failed", nerr); }
      toast.success("Appointment confirmed", { description: `${doc.name} · ${date} · ${slot}` });
      setDone(true);
    } catch (err) {
      console.error(err);
      const msg = (err as Error).message ?? "Could not save appointment.";
      setError(msg);
      toast.error("Booking failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <GlowCard glow className="lg:col-span-2">
        <div className="flex items-center gap-2 text-xs text-cyan">
          <Sparkles className="h-3.5 w-3.5" /> Smart slot suggestions enabled
        </div>
        <h2 className="mt-2 font-display text-2xl font-semibold text-foreground">Book an appointment</h2>
        <p className="mt-1 text-sm text-muted-foreground">Pick a department, doctor, date and slot.</p>

        <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Patient name"><input value={patientName} readOnly disabled className="w-full bg-transparent text-sm outline-none text-muted-foreground" /></Field>
          <Field label="Phone"><input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+91 98765 43210" className="w-full bg-transparent text-sm outline-none" /></Field>

          <Field label="Department">
            <select value={dept} onChange={(e) => setDept(e.target.value)} className="w-full bg-transparent text-sm outline-none">
              {departments.map((d) => <option key={d} className="bg-background">{d}</option>)}
            </select>
          </Field>
          <Field label="Doctor">
            <select value={doctor} onChange={(e) => { const id = e.target.value; setDoctor(id); const d = doctors.find(x => x.id === id); if (d) setDept(d.dept); const n = getNextAvailable(id); if (n) { setDate(n.date); setSlot(n.slot); } else { setSlot(""); } }} className="w-full bg-transparent text-sm outline-none">
              {doctors.map((d) => <option key={d.id} value={d.id} className="bg-background">{d.name} — {d.dept}</option>)}
            </select>
          </Field>

          <Field label="Date">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-transparent text-sm outline-none" />
          </Field>
          <Field label="Visit type">
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)} className="w-full bg-transparent text-sm outline-none">
              <option className="bg-background">In-person consultation</option>
              <option className="bg-background">Tele-consultation</option>
              <option className="bg-background">Follow-up</option>
            </select>
          </Field>

          <div className="sm:col-span-2">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-muted-foreground">Available time slots</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <CalendarDays className="h-3 w-3 text-cyan" />
                {selectedDoc.schedule.map((b) => `${b.daysLabel} · ${b.display}`).join("  |  ")}
              </span>
            </div>
            {availableSlots.length === 0 ? (
              <div className="rounded-xl border border-warning/30 bg-warning/5 px-3 py-3 text-xs text-warning">
                {selectedDoc.name} does not consult on this date. Please pick another date within their schedule.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {availableSlots.map((s) => {
                  const active = s === slot;
                  return (
                    <button type="button" key={s} onClick={() => setSlot(s)}
                      className={`rounded-xl border px-2 py-2 text-xs transition ${
                        active ? "border-cyan/60 bg-cyan/15 text-foreground shadow-[0_0_18px_-6px_var(--color-glow)]"
                        : "border-border/60 text-muted-foreground hover:text-foreground hover:border-cyan/40"
                      }`}>{s}</button>
                  );
                })}
              </div>
            )}
          </div>


          {error && (
            <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
            </div>
          )}

          <div className="sm:col-span-2">
            <button type="submit" disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-cyan px-4 py-3 text-sm font-semibold text-white glow-primary disabled:opacity-70">
              {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Booking…</>) : "Confirm appointment"}
            </button>
          </div>
        </form>
      </GlowCard>

      <GlowCard>
        <div className="font-display text-lg font-semibold text-foreground">Booking summary</div>
        <div className="mt-4 space-y-3 text-sm">
          <Row k="Doctor" v={doctors.find((d) => d.id === doctor)!.name} />
          <Row k="Department" v={dept} />
          <Row k="Date" v={date} />
          <Row k="Slot" v={slot} />
          <Row k="Fee" v="₹ 600" />
        </div>
        <div className="mt-5 rounded-xl glass p-3 text-xs text-muted-foreground">
          <CalendarCheck className="mr-1 inline h-3.5 w-3.5 text-cyan" /> Confirmation saved to Firestore · SMS reminder 1 hour before.
        </div>
      </GlowCard>

      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
            onClick={() => setDone(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
              className="w-full max-w-sm rounded-2xl glass-strong p-6 text-center glow-border"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1, type: "spring" }}
                className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-success to-cyan glow-primary">
                <Check className="h-8 w-8 text-white" strokeWidth={3} />
              </motion.div>
              <h3 className="mt-4 font-display text-xl font-semibold text-foreground">Appointment confirmed</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {doctors.find((d) => d.id === doctor)!.name} · {slot} · {date}
              </p>
              <button onClick={() => setDone(false)} className="mt-5 w-full rounded-xl bg-gradient-to-r from-primary to-cyan py-2.5 text-sm font-semibold text-white">Done</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</div>
      <div className="rounded-xl border border-border/60 bg-input/40 px-3 py-2.5 focus-within:border-cyan/60 focus-within:ring-2 focus-within:ring-cyan/20">
        {children}
      </div>
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/40 pb-2">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium text-foreground">{v}</span>
    </div>
  );
}
