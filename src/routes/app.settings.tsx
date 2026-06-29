import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Globe, Lock, Moon, UserRound, Loader2, Check } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { hospital } from "@/lib/mock-data";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings")({ component: Settings });

type Lang = "en" | "te";
type AppSettings = {
  darkMode: boolean;
  notifications: boolean;
  twoFactor: boolean;
  language: Lang;
  phone: string;
};

const DEFAULTS: AppSettings = { darkMode: true, notifications: true, twoFactor: false, language: "en", phone: "" };

function Settings() {
  const { profile, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(profile?.name ?? "");
  const [settings, setSettings] = useState<AppSettings>({ ...DEFAULTS, darkMode: theme === "dark" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const t = (en: string, te: string) => (settings.language === "en" ? en : te);

  // Load existing settings from Firestore
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isFirebaseConfigured || !user?.uid) { setLoading(false); return; }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (cancelled) return;
        const data = snap.data() as { name?: string; settings?: Partial<AppSettings> } | undefined;
        if (data?.name) setName(data.name);
        const merged: AppSettings = { ...DEFAULTS, ...(data?.settings ?? {}), darkMode: theme === "dark" };
        setSettings(merged);
      } catch (e) { console.warn("Could not load settings", e); }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [user?.uid]);

  // Keep toggle visual in sync with global theme
  useEffect(() => {
    setSettings((s) => (s.darkMode === (theme === "dark") ? s : { ...s, darkMode: theme === "dark" }));
  }, [theme]);



  const update = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if ("darkMode" in patch) setTheme(next.darkMode ? "dark" : "light");
    try { localStorage.setItem("mediflow.settings", JSON.stringify(next)); } catch { /* ignore */ }
    if (isFirebaseConfigured && user?.uid) {
      try {
        await setDoc(doc(db, "users", user.uid), { settings: next }, { merge: true });
        if ("darkMode" in patch) toast.success(next.darkMode ? "Dark mode on" : "Light mode on");
        else if ("notifications" in patch) toast.success(next.notifications ? "Notifications enabled" : "Notifications muted");
        else if ("language" in patch) toast.success(next.language === "en" ? "Language: English" : "భాష: తెలుగు");
        else if ("twoFactor" in patch) toast.success(next.twoFactor ? "Two-factor auth on" : "Two-factor auth off");
      } catch (e) { console.warn("Persist settings failed", e); toast.error("Could not save setting"); }
    }
  };

  const saveProfile = async () => {
    if (!user?.uid || !isFirebaseConfigured) { toast.error("Sign in required"); return; }
    setSaving(true); setSaved(false);
    try {
      await setDoc(doc(db, "users", user.uid), { name: name.trim() || profile?.name, settings }, { merge: true });
      setSaved(true);
      toast.success("Profile saved");
      setTimeout(() => setSaved(false), 1800);
    } catch (e) { console.error("Save failed", e); toast.error("Save failed", { description: (e as Error).message }); }
    finally { setSaving(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <GlowCard className="lg:col-span-2">
        <div className="mb-3 flex items-center gap-2">
          <UserRound className="h-4 w-4 text-cyan" />
          <div className="font-display text-lg font-semibold text-foreground">{t("Profile", "ప్రొఫైల్")}</div>
        </div>

        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-cyan text-xl font-semibold text-white">
            {(name || profile?.name || "U").split(" ").map((p) => p[0]).slice(0, 2).join("")}
          </div>
          <div>
            <div className="font-display text-lg font-semibold text-foreground">{name || profile?.name}</div>
            <div className="text-xs text-muted-foreground capitalize">{profile?.role} · {hospital.name}</div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label={t("Full name", "పూర్తి పేరు")} value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="Email" value={profile?.email ?? ""} readOnly disabled />
          <Field label={t("Phone", "ఫోన్")} value={settings.phone} onChange={(e) => update({ phone: e.target.value })} placeholder="+91" />
          <Field label={t("Role", "పాత్ర")} value={profile?.role ?? ""} readOnly disabled />
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          {saved && <span className="inline-flex items-center gap-1 text-xs text-success"><Check className="h-3.5 w-3.5" /> {t("Saved", "సేవ్ చేయబడింది")}</span>}
          <button onClick={saveProfile} disabled={saving || loading || !user}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-cyan px-4 py-2 text-sm font-semibold text-white glow-primary disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t("Save changes", "మార్పులు సేవ్ చేయండి")}
          </button>
        </div>
      </GlowCard>

      <div className="space-y-6">
        <GlowCard>
          <div className="mb-3 flex items-center gap-2">
            <Globe className="h-4 w-4 text-cyan" />
            <div className="font-display text-base font-semibold text-foreground">{t("Language", "భాష")}</div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([{ id: "en", label: "English" }, { id: "te", label: "తెలుగు" }] as const).map((l) => (
              <button key={l.id} onClick={() => update({ language: l.id })}
                className={`rounded-xl border px-3 py-2 text-sm transition ${
                  settings.language === l.id ? "border-cyan/60 bg-cyan/15 text-foreground" : "border-border/60 text-muted-foreground hover:text-foreground"
                }`}>{l.label}</button>
            ))}
          </div>
        </GlowCard>

        <GlowCard>
          <Toggle icon={Bell} label={t("Notifications", "నోటిఫికేషన్‌లు")} hint="Appointments · queue · reports" on={settings.notifications} onChange={(v) => update({ notifications: v })} />
          <div className="mt-2 border-t border-border/40" />
          <Toggle icon={Moon} label={t("Dark mode", "డార్క్ మోడ్")} hint="Clinical-grade dark theme" on={settings.darkMode} onChange={(v) => update({ darkMode: v })} />
          <div className="mt-2 border-t border-border/40" />
          <Toggle icon={Lock} label={t("Two-factor auth", "రెండు-అంశ ధృవీకరణ")} hint="Extra security on sign-in" on={settings.twoFactor} onChange={(v) => update({ twoFactor: v })} />
        </GlowCard>
      </div>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <div className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</div>
      <input {...props}
        className="w-full rounded-xl border border-border/60 bg-input/40 px-3 py-2.5 text-sm text-foreground outline-none focus:border-cyan/60 focus:ring-2 focus:ring-cyan/20 disabled:opacity-70" />
    </label>
  );
}

function Toggle({ icon: Icon, label, hint, on, onChange }: { icon: typeof Bell; label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-cyan/10 text-cyan ring-1 ring-cyan/30">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-foreground">{label}</div>
        <div className="truncate text-xs text-muted-foreground">{hint}</div>
      </div>
      <button onClick={() => onChange(!on)} aria-pressed={on}
        className={`relative h-6 w-11 rounded-full transition ${on ? "bg-gradient-to-r from-primary to-cyan glow-primary" : "bg-secondary/60"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[1.4rem]" : "left-0.5"}`} />
      </button>
    </div>
  );
}
