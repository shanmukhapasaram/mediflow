import { createFileRoute } from "@tanstack/react-router";
import { Siren, Phone, Ambulance, MapPin, HeartPulse, Flame, Shield } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { hospital } from "@/lib/mock-data";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export const Route = createFileRoute("/app/emergency")({ component: Emergency });

const quick = [
  { icon: Ambulance,  label: "Ambulance",      num: "108" },
  { icon: HeartPulse, label: "Medical",        num: "104" },
  { icon: Flame,      label: "Fire & Rescue",  num: "101" },
  { icon: Shield,     label: "Police",         num: "100" },
] as const;

function Emergency() {
  const { profile } = useAuth();

  const logRequest = async (kind: string, number: string) => {
    if (!isFirebaseConfigured || !profile?.uid) return;
    try {
      await addDoc(collection(db, "emergency_requests"), {
        userId: profile.uid,
        patientName: profile.name ?? null,
        kind,
        number,
        hospital: hospital.name,
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, "notifications"), {
        userId: profile.uid,
        type: "emergency",
        title: `Emergency · ${kind}`,
        message: `Dialed ${number} from ${hospital.name}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (e) { console.warn("emergency log failed", e); }
  };

  const callEmergency = (n: string, label = "Emergency") => {
    toast.success(`Calling ${label}`, { description: n });
    logRequest(label, n);
    window.location.href = `tel:${n}`;
  };
  const callHospital = () => {
    const n = hospital.phone.replace(/\s/g, "");
    toast.success("Calling hospital", { description: hospital.phone });
    logRequest("Hospital reception", n);
    window.location.href = `tel:${n}`;
  };
  const openDirections = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hospital.mapsQuery ?? `${hospital.name} ${hospital.address}`)}`;
    toast("Opening directions", { description: hospital.name });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      <GlowCard className="overflow-hidden border-destructive/40 bg-destructive/5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => callEmergency("108", "Ambulance")} className="relative grid h-16 w-16 place-items-center rounded-full bg-destructive text-foreground animate-pulse-glow">
              <Siren className="h-7 w-7" />
            </button>
            <div>
              <div className="font-display text-xl font-semibold text-foreground">Emergency SOS</div>
              <div className="text-sm text-muted-foreground">Calls ambulance (108) — request logged for {hospital.name}.</div>
            </div>
          </div>
          <button onClick={() => callEmergency("108", "Ambulance")} className="rounded-xl bg-gradient-to-r from-destructive to-warning px-5 py-3 text-sm font-semibold text-foreground shadow-[0_0_24px_-4px_var(--color-destructive)]">
            Call Ambulance · 108
          </button>
        </div>
      </GlowCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quick.map((q) => (
          <GlowCard key={q.label} className="text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-cyan/15 ring-1 ring-cyan/30">
              <q.icon className="h-5 w-5 text-cyan" />
            </div>
            <div className="mt-3 text-sm text-muted-foreground">{q.label}</div>
            <div className="font-display text-3xl font-bold text-foreground">{q.num}</div>
            <a
              href={`tel:${q.num}`}
              onClick={() => { logRequest(q.label, q.num); toast.success(`Calling ${q.label}`, { description: q.num }); }}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-cyan py-2 text-xs font-semibold text-white glow-primary"
            >
              <Phone className="h-3.5 w-3.5" /> Call now
            </a>
          </GlowCard>
        ))}
      </div>

      <GlowCard>
        <div className="mb-3 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-cyan" />
          <div className="font-display text-lg font-semibold text-foreground">{hospital.name}</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl glass p-4">
          <div>
            <div className="font-medium text-foreground">{hospital.name}</div>
            <div className="text-xs text-muted-foreground">{hospital.address}</div>
            <div className="text-xs text-muted-foreground">Reception: {hospital.phone}</div>
          </div>
          <div className="flex gap-2">
            <button onClick={openDirections} className="rounded-lg glass px-3 py-1.5 text-xs ring-1 ring-cyan/30 hover:bg-cyan/10">Directions</button>
            <button onClick={callHospital} className="rounded-lg bg-gradient-to-r from-primary to-cyan px-3 py-1.5 text-xs font-medium text-white glow-primary">Call</button>
          </div>
        </div>
      </GlowCard>
    </div>
  );
}
