import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScanLine, Pill, UploadCloud, Sun, Moon, Utensils } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";

export const Route = createFileRoute("/app/prescription")({ component: Scanner });

type Stage = "idle" | "scanning" | "done";

const meds = [
  { name: "Paracetamol 500mg", dose: "1 tablet", timing: ["morning", "night"], note: "After food · 5 days" },
  { name: "Amoxicillin 250mg", dose: "1 capsule", timing: ["morning", "afternoon", "night"], note: "After food · 7 days" },
  { name: "Cetirizine 10mg", dose: "1 tablet", timing: ["night"], note: "Before bed · As needed" },
  { name: "Pantoprazole 40mg", dose: "1 tablet", timing: ["morning"], note: "Before breakfast · 14 days" },
];

function Scanner() {
  const [stage, setStage] = useState<Stage>("idle");

  const start = () => { setStage("scanning"); setTimeout(() => setStage("done"), 2200); };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <GlowCard glow>
        <div className="font-display text-lg font-semibold text-foreground">Upload prescription</div>
        <p className="mt-1 text-xs text-muted-foreground">Camera scan, image or PDF.</p>

        <div onClick={start}
          className="relative mt-4 cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-cyan/30 bg-cyan/5 p-8 text-center transition hover:border-cyan/60 hover:bg-cyan/10">
          <UploadCloud className="mx-auto h-10 w-10 text-cyan" />
          <div className="mt-3 font-medium text-foreground">Tap to scan or upload</div>
          <div className="mt-1 text-xs text-muted-foreground">JPG, PNG, HEIC, PDF — up to 15 MB</div>
        </div>

        <AnimatePresence>
          {stage !== "idle" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="relative mt-5 overflow-hidden rounded-2xl border border-cyan/30 bg-background/40 p-4">
              <div className="aspect-[4/3] w-full rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 p-4 font-mono text-[10px] leading-snug text-foreground/70">
                <div className="opacity-60">— Sri Lakshmi Srinivasa Doctors Plaza · Dr. Devandra Reddy Goutham ——</div>
                <div className="mt-2">Rx</div>
                <div>1. Paracetamol 500mg — 1-0-1 × 5d</div>
                <div>2. Amoxicillin 250mg — 1-1-1 × 7d</div>
                <div>3. Cetirizine 10mg — 0-0-1 SOS</div>
                <div>4. Pantoprazole 40mg — 1-0-0 × 14d</div>
                <div className="mt-2 opacity-50">Signed · 22 May 2026</div>
              </div>
              {stage === "scanning" && (
                <div className="scanline pointer-events-none absolute inset-4 overflow-hidden rounded-xl" />
              )}
              <div className="mt-3 inline-flex items-center gap-2 text-xs">
                <ScanLine className="h-3.5 w-3.5 text-cyan" />
                {stage === "scanning" ? <span className="text-cyan">OCR scanning…</span> : <span className="text-success">Scan complete</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlowCard>

      <GlowCard>
        <div className="mb-3 flex items-center gap-2">
          <Pill className="h-4 w-4 text-cyan" />
          <div className="font-display text-lg font-semibold text-foreground">Extracted medicines</div>
        </div>

        {stage !== "done" ? (
          <div className="grid h-64 place-items-center text-center text-sm text-muted-foreground">
            Upload a prescription to see medicines, dosage and timing.
          </div>
        ) : (
          <div className="space-y-3">
            {meds.map((m, i) => (
              <motion.div key={m.name}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className="rounded-xl glass p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-base font-semibold text-foreground">{m.name}</div>
                    <div className="text-xs text-muted-foreground">{m.dose} · {m.note}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {m.timing.includes("morning") && <TimePill icon={Sun} label="AM" />}
                    {m.timing.includes("afternoon") && <TimePill icon={Utensils} label="PM" />}
                    {m.timing.includes("night") && <TimePill icon={Moon} label="Night" />}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </GlowCard>
    </div>
  );
}

function TimePill({ icon: Icon, label }: { icon: typeof Sun; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-cyan/10 px-2 py-1 text-[10px] font-medium text-cyan ring-1 ring-cyan/30">
      <Icon className="h-3 w-3" /> {label}
    </span>
  );
}
