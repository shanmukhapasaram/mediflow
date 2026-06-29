import { createFileRoute, useNavigate, useSearch, Navigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  Activity, ArrowRight, ShieldCheck, Lock, Mail,
  HeartPulse, Sparkles, AlertCircle, User as UserIcon, Loader2,
} from "lucide-react";
import { BlurOrbs } from "@/components/BlurOrbs";
import { GlowCard } from "@/components/GlowCard";
import { useAuth, friendlyAuthError, pathForRole } from "@/contexts/AuthContext";


export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>) => ({ redirect: (s.redirect as string) || "" }),
  component: Login,
});

// Self-signup is always "patient". Elevated roles (doctor, reception, admin)
// must be assigned by an administrator from a trusted environment (Firebase
// console / Cloud Function with Admin SDK) to prevent privilege escalation.

type Mode = "signin" | "signup";

function Login() {
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/login" });
  const { signIn, signUp, signInWithGoogle, user, profile, loading } = useAuth();

  const [mode, setMode] = useState<Mode>("signin");
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-redirect if already signed in
  useEffect(() => {
    if (!loading && user && profile) {
      navigate({ to: redirect || pathForRole(profile.role) });
    }
  }, [loading, user, profile, navigate, redirect]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (user && profile) {
    return <Navigate to={redirect || pathForRole(profile.role)} />;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const p = mode === "signin"
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password, name.trim() || email.split("@")[0]);
      navigate({ to: redirect || pathForRole(p.role) });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const p = await signInWithGoogle();
      navigate({ to: redirect || pathForRole(p.role) });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <BlurOrbs />

      <div className="relative hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-cyan/5 to-transparent" />
        <div className="flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-cyan glow-primary">
            <Activity className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display text-xl font-semibold text-foreground">MediFlow</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-primary">Care · OS</div>
          </div>
        </div>

        <div>
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-primary ring-1 ring-primary/20">
            <Sparkles className="h-3.5 w-3.5" /> Sri Lakshmi Srinivasa Doctors Plaza · Care OS
          </div>
          <h2 className="mt-5 font-display text-4xl font-bold leading-tight text-foreground">
            One hospital.<br />One <span className="text-gradient">clinical OS</span>.
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Book appointments, manage the live queue, upload reports and reach our doctors — all in one secure place.
          </p>

          <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              { v: "7", l: "Doctors" },
              { v: "7", l: "Departments" },
              { v: "24/7", l: "Emergency" },
            ].map((s) => (
              <div key={s.l} className="rounded-xl glass-strong p-3 text-center">
                <div className="font-display text-xl font-semibold text-primary">{s.v}</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-success" /> HIPAA · ISO 27001 · SOC 2 aligned
          <span className="mx-2">·</span>
          <HeartPulse className="h-4 w-4 text-primary" /> End-to-end encryption
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <GlowCard glow hover={false} className="p-8">
            <div className="lg:hidden mb-6 flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-cyan glow-primary">
                <Activity className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
              <div className="font-display text-lg font-semibold text-foreground">MediFlow</div>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-secondary/60 p-1">
              {(["signin", "signup"] as Mode[]).map((m) => (
                <button key={m} type="button" onClick={() => { setMode(m); setError(null); }}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    mode === m ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}>
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
              {mode === "signin" ? "Welcome back" : "Join MediFlow"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "signin" ? "Sign in to your clinical workspace." : "Create your patient account to get started."}
            </p>

            {mode === "signup" && (
              <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Patient account.</span> Staff
                accounts (doctor, reception, admin) are provisioned by an administrator.
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4">
              {mode === "signup" && (
                <Field icon={UserIcon} label="Full name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
              )}
              <Field icon={Mail} label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
              <Field icon={Lock} label="Password" type="password" required minLength={6} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
                </div>
              )}

              {mode === "signin" && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-muted-foreground">
                    <input type="checkbox" defaultChecked className="accent-primary" /> Remember me
                  </label>
                  <a className="text-primary font-medium hover:underline" href="#">Forgot password?</a>
                </div>
              )}

              <button
                type="submit" disabled={submitting}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-primary to-cyan px-4 py-3 text-sm font-semibold text-white glow-primary transition hover:brightness-105 disabled:opacity-60"
              >
                {submitting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Please wait…</>) : (
                  <>{mode === "signin" ? "Sign in" : "Create account"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-wider text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              or continue with
              <div className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading || submitting}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-foreground shadow-sm transition hover:bg-secondary/60 disabled:opacity-60"
            >
              {googleLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Connecting to Google…</>
              ) : (
                <>
                  <GoogleIcon className="h-4 w-4" />
                  Continue with Google
                </>
              )}
            </button>




            <div className="mt-4 text-center text-xs text-muted-foreground">
              By continuing you agree to MediFlow's Terms & Privacy Policy.
            </div>
          </GlowCard>
        </motion.div>
      </div>
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6 29.3 4 24 4c-7.5 0-14 4.1-17.7 10.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.9 39.8 16.4 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.2 5.2C41.1 35.3 44 30 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Field({ icon: Icon, label, ...props }: { icon: typeof Lock; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <div className="mb-1.5 text-xs font-medium text-foreground/70">{label}</div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 transition focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <input {...props} className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
      </div>
    </label>
  );
}
