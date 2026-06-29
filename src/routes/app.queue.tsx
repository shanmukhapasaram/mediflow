import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Clock, Users, Plus, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { GlowCard } from "@/components/GlowCard";
import { doctors } from "@/lib/mock-data";
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/queue")({ component: Queue });

type Ticket = {
  id: string;
  token: number;
  name: string;
  status: "waiting" | "current" | "done";
  uid?: string | null;
};

function Queue() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) { setLoading(false); return; }
    const q = query(collection(db, "queue"), orderBy("token", "asc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setTickets(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ticket, "id">) })));
        setLoading(false);
      },
      (err) => { console.error(err); setLoading(false); },
    );
    return () => unsub();
  }, []);

  const currentTicket = tickets.find((t) => t.status === "current");
  const waiting = tickets.filter((t) => t.status === "waiting");
  const myTicket = tickets.find((t) => t.uid && t.uid === profile?.uid);
  const current = currentTicket?.token ?? 0;
  const yours = myTicket?.token ?? (current + waiting.length);
  const ahead = Math.max(0, yours - current);
  const eta = ahead * 2.5;
  const progress = yours > 0 ? Math.min(100, (current / yours) * 100) : 0;

  const joinQueue = async () => {
    if (!isFirebaseConfigured || !profile) return;
    setJoining(true);
    try {
      const nextToken = (tickets[tickets.length - 1]?.token ?? 15) + 1;
      await addDoc(collection(db, "queue"), {
        token: nextToken,
        name: profile.name,
        uid: profile.uid,
        status: "waiting",
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.error(e);
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <GlowCard glow className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Live token board</div>
              <div className="font-display text-lg font-semibold text-foreground">Sri Lakshmi Srinivasa Doctors Plaza · OPD queue</div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-success/15 px-3 py-1 text-xs text-success ring-1 ring-success/30">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> Live · Firestore
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <BigToken label="Current" value={current} accent="cyan" pulse />
            <BigToken label={myTicket ? "Your token" : "Next token"} value={yours} accent="primary" />
            <BigToken label="Patients ahead" value={ahead} accent="warning" />
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>Queue progress</span><span>{Math.round(progress)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary/60">
              <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1.2, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-primary to-cyan shadow-[0_0_12px_var(--color-glow)]" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4 text-cyan" /> Estimated wait:&nbsp;
                <span className="font-semibold text-foreground">{Math.round(eta)} mins</span>
              </div>
              {!myTicket && profile && (
                <button onClick={joinQueue} disabled={joining || !isFirebaseConfigured}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-cyan px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
                  {joining ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Join queue
                </button>
              )}
            </div>
          </div>
        </GlowCard>

        <GlowCard>
          <div className="font-display text-lg font-semibold text-foreground">Doctor availability</div>
          <div className="mt-4 space-y-3">
            {doctors.slice(0, 4).map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl glass p-3">
                <div>
                  <div className="text-sm font-medium text-foreground">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{d.dept}</div>
                </div>
                <span className="rounded-full px-2 py-0.5 text-[10px] ring-1 bg-success/15 text-success ring-success/30">
                  {d.schedule[0]?.daysLabel ?? "On call"}
                </span>
              </div>
            ))}
          </div>
        </GlowCard>
      </div>

      <GlowCard>
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-4 w-4 text-cyan" />
          <div className="font-display text-lg font-semibold text-foreground">Waiting room</div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading live queue…
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 p-10 text-center text-sm text-muted-foreground">
            No one in the queue yet. {profile && "Tap “Join queue” above to get a token."}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tickets.map((q) => {
              const isYou = q.uid === profile?.uid;
              const isCurr = q.status === "current";
              return (
                <div key={q.id} className={`flex items-center gap-3 rounded-xl border p-3 ${
                  isCurr ? "border-cyan/60 bg-cyan/10" : isYou ? "border-primary/60 bg-primary/10" : "border-border/60 glass"
                }`}>
                  <div className={`grid h-12 w-12 place-items-center rounded-xl font-display text-lg font-bold ${
                    isCurr ? "bg-cyan/25 text-cyan" : isYou ? "bg-primary/25 text-primary" : "bg-secondary/60 text-muted-foreground"
                  }`}>#{q.token}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-foreground">{isYou ? "You" : q.name}</div>
                    <div className="text-xs capitalize text-muted-foreground">{q.status}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlowCard>
    </div>
  );
}

function BigToken({ label, value, accent, pulse }: { label: string; value: number; accent: "cyan" | "primary" | "warning"; pulse?: boolean }) {
  const c = { cyan: "from-cyan/25 to-cyan/5 text-cyan ring-cyan/30", primary: "from-primary/25 to-primary/5 text-primary ring-primary/30", warning: "from-warning/25 to-warning/5 text-warning ring-warning/30" }[accent];
  return (
    <div className={`relative rounded-2xl bg-gradient-to-br ${c} p-5 text-center ring-1`}>
      {pulse && <span className="absolute right-3 top-3 h-2 w-2 animate-pulse rounded-full bg-current" />}
      <div className="text-[10px] uppercase tracking-wider opacity-80">{label}</div>
      <motion.div key={value} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="mt-1 font-display text-5xl font-bold">#{String(value).padStart(2, "0")}</motion.div>
    </div>
  );
}
