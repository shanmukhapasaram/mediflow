import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { DataTable } from "./app.dashboard";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

export const Route = createFileRoute("/app/patients")({ component: Patients });

type PatientRow = { id: string; name: string; email?: string };

function Patients() {
  const [rows, setRows] = useState<PatientRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) { setLoading(false); return; }
    const q = query(collection(db, "users"), where("role", "==", "patient"));
    const unsub = onSnapshot(q,
      (s) => {
        setRows(s.docs.map((d) => {
          const data = d.data() as { name?: string; email?: string };
          return { id: d.id, name: data.name ?? "Unnamed", email: data.email };
        }));
        setLoading(false);
      },
      (err) => { console.error(err); setLoading(false); },
    );
    return () => unsub();
  }, []);

  const filtered = rows.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <GlowCard>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-display text-lg font-semibold text-foreground">Patient registry</div>
          <div className="text-xs text-muted-foreground">{rows.length} registered patients</div>
        </div>
        <div className="flex items-center gap-2 rounded-xl glass px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name…" className="w-56 bg-transparent text-xs outline-none" />
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 p-10 text-center text-sm text-muted-foreground">
          <Users className="mx-auto mb-2 h-6 w-6 opacity-60" />
          {rows.length === 0 ? "No patients have registered yet." : "No patients match your search."}
        </div>
      ) : (
        <DataTable
          cols={["Patient", "Email"]}
          rows={filtered.map((p) => [
            <div key={p.id} className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-primary to-cyan text-xs font-semibold text-white">
                {p.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}
              </div>
              <span className="font-medium text-foreground">{p.name}</span>
            </div>,
            p.email ?? "—",
          ])}
        />
      )}
    </GlowCard>
  );
}
