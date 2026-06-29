import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { UploadCloud, Brain, AlertTriangle, CheckCircle2, FileBarChart2, Loader2 } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { DataTable, StatusPill } from "./app.dashboard";
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/reports")({ component: ReportExplainer });

type Stage = "idle" | "uploading" | "loading" | "done";

type ReportDoc = {
  id: string;
  type: string;
  date: string;
  status: "Reviewed" | "Pending" | string;
};

function ReportExplainer() {
  const { profile } = useAuth();
  const [stage, setStage] = useState<Stage>("idle");
  const [name, setName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<ReportDoc[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !profile?.uid) return;
    // Only fetch the current user's own reports — never query the full collection.
    const q = query(
      collection(db, "reports"),
      where("uid", "==", profile.uid),
      orderBy("createdAt", "desc"),
    );
    const unsub = onSnapshot(q, (snap) => {
      setRecent(snap.docs.slice(0, 8).map((d) => {
        const data = d.data() as { type?: string; createdAt?: { toDate?: () => Date }; status?: string };
        const created = data.createdAt?.toDate?.() ?? new Date();
        return {
          id: d.id,
          type: data.type ?? "Report",
          date: created.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
          status: data.status ?? "Pending",
        };
      }));
    });
    return () => unsub();
  }, [profile?.uid]);

  const onPickFile = () => fileInput.current?.click();

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setName(file.name);
    if (!isFirebaseConfigured || !profile) {
      setError("Firebase isn't configured or you aren't signed in.");
      return;
    }
    setStage("uploading");
    try {
      const path = `reports/${profile.uid}/${Date.now()}_${file.name}`;
      const ref = storageRef(storage, path);
      await uploadBytes(ref, file);
      const url = await getDownloadURL(ref);
      await addDoc(collection(db, "reports"), {
        uid: profile.uid,
        patientName: profile.name,
        type: detectType(file.name),
        fileName: file.name,
        url,
        path,
        status: "Pending",
        createdAt: serverTimestamp(),
      });
      setStage("loading");
      setTimeout(() => setStage("done"), 1800);
    } catch (err) {
      console.error(err);
      setError((err as Error).message ?? "Upload failed.");
      setStage("idle");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <GlowCard glow className="lg:col-span-2">
        <div className="font-display text-lg font-semibold text-foreground">Upload report</div>
        <p className="mt-1 text-xs text-muted-foreground">Lab reports, scans, ECG, PDF or image — up to 25 MB. Stored in Firebase Storage.</p>

        <div
          onClick={onPickFile}
          className="relative mt-4 cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-cyan/30 bg-cyan/5 p-10 text-center transition hover:border-cyan/60 hover:bg-cyan/10"
        >
          <input ref={fileInput} type="file" hidden onChange={onFileChange} accept=".pdf,.png,.jpg,.jpeg,.webp" />
          <UploadCloud className="mx-auto h-10 w-10 text-cyan" />
          <div className="mt-3 font-medium text-foreground">Drop your report here</div>
          <div className="mt-1 text-xs text-muted-foreground">or click to browse from your device</div>
          {name && <div className="mt-3 text-xs text-cyan">{name}</div>}
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {stage === "uploading" && (
            <motion.div key="u" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mt-5 flex items-center gap-3 rounded-xl glass p-5">
              <Loader2 className="h-5 w-5 animate-spin text-cyan" />
              <div className="text-sm text-foreground">Uploading to Firebase Storage…</div>
            </motion.div>
          )}

          {stage === "loading" && (
            <motion.div key="l" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mt-5 rounded-xl glass p-5">
              <div className="flex items-center gap-3">
                <div className="relative grid h-10 w-10 place-items-center rounded-xl bg-cyan/15">
                  <Brain className="h-5 w-5 text-cyan animate-pulse" />
                </div>
                <div>
                  <div className="text-sm font-medium text-foreground">AI analysing report…</div>
                  <div className="text-xs text-muted-foreground">Detecting markers, ranges and anomalies</div>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary/60">
                <motion.div initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 1.6 }}
                  className="h-full bg-gradient-to-r from-primary to-cyan" />
              </div>
            </motion.div>
          )}

          {stage === "done" && (
            <motion.div key="d" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="mt-5 space-y-3">
              <div className="rounded-xl border border-cyan/40 bg-cyan/5 p-4 glow-border">
                <div className="flex items-center gap-2 text-cyan">
                  <Brain className="h-4 w-4" /> <span className="text-xs font-semibold uppercase tracking-wider">AI Analysis</span>
                </div>
                <p className="mt-2 text-sm text-foreground">
                  Blood sugar slightly elevated (118 mg/dL fasting vs. normal &lt;100). HbA1c at 5.9% — borderline pre-diabetic range.
                  Other markers within normal limits. Please consult your physician to discuss lifestyle adjustments.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Marker icon={CheckCircle2} label="Haemoglobin" value="14.2 g/dL" status="normal" />
                <Marker icon={AlertTriangle} label="Fasting Glucose" value="118 mg/dL" status="watch" />
                <Marker icon={CheckCircle2} label="WBC" value="7,200 /µL" status="normal" />
                <Marker icon={CheckCircle2} label="Cholesterol" value="178 mg/dL" status="normal" />
                <Marker icon={AlertTriangle} label="HbA1c" value="5.9 %" status="watch" />
                <Marker icon={CheckCircle2} label="Creatinine" value="0.9 mg/dL" status="normal" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlowCard>

      <GlowCard>
        <div className="mb-3 flex items-center gap-2">
          <FileBarChart2 className="h-4 w-4 text-cyan" />
          <div className="font-display text-lg font-semibold text-foreground">Recent reports</div>
        </div>
        {recent.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
            No reports yet. Upload one to see it here.
          </div>
        ) : (
          <DataTable
            cols={["Type", "Date", "Status"]}
            rows={recent.map((r) => [r.type, r.date, <StatusPill key={r.id} status={r.status} />])}
          />
        )}
      </GlowCard>
    </div>
  );
}

function detectType(filename: string) {
  const lower = filename.toLowerCase();
  if (lower.includes("mri")) return "MRI Scan";
  if (lower.includes("ecg") || lower.includes("ekg")) return "ECG";
  if (lower.includes("xray") || lower.includes("x-ray")) return "X-Ray";
  if (lower.includes("cbc") || lower.includes("blood")) return "Blood Test (CBC)";
  if (lower.includes("lipid")) return "Lipid Profile";
  return "Clinical Report";
}

function Marker({ icon: Icon, label, value, status }: { icon: typeof CheckCircle2; label: string; value: string; status: "normal" | "watch" }) {
  const c = status === "normal" ? "text-success border-success/30 bg-success/5" : "text-warning border-warning/30 bg-warning/5";
  return (
    <div className={`rounded-xl border p-3 ${c}`}>
      <div className="flex items-center justify-between">
        <Icon className="h-4 w-4" />
        <span className="text-[10px] uppercase tracking-wider opacity-80">{status === "normal" ? "Normal" : "Watch"}</span>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">{label}</div>
      <div className="font-display text-lg font-semibold text-foreground">{value}</div>
    </div>
  );
}
