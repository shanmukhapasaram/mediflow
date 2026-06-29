import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider, isFirebaseConfigured } from "@/lib/firebase";

export type Role = "doctor" | "patient" | "reception" | "admin";

export type UserProfile = {
  uid: string;
  email: string;
  name: string;
  role: Role;
  photoURL?: string | null;
  createdAt?: unknown;
};

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (email: string, password: string, name: string) => Promise<UserProfile>;
  signInWithGoogle: () => Promise<UserProfile>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const ROLE_PATHS: Record<Role, string> = {
  doctor: "/app/dashboard",
  patient: "/app/patient",
  reception: "/app/reception",
  admin: "/app/dashboard",
};

export function pathForRole(role: Role) {
  return ROLE_PATHS[role];
}

const ROLES: Role[] = ["doctor", "patient", "reception", "admin"];

function safeRole(value: unknown): Role {
  return ROLES.includes(value as Role) ? (value as Role) : "patient";
}

function isPermissionDenied(error: unknown) {
  const code = (error as { code?: string })?.code;
  const message = (error as { message?: string })?.message ?? "";
  return code === "permission-denied" || message.includes("Missing or insufficient permissions");
}

async function waitForAuthToken(user: User) {
  try {
    await user.getIdToken(true);
  } catch (error) {
    console.warn("[auth] Could not refresh Firebase ID token before Firestore access", error);
  }
}

function fallbackProfile(user: User, overrides?: Partial<UserProfile>): UserProfile {
  return {
    uid: user.uid,
    email: user.email ?? overrides?.email ?? "",
    name: overrides?.name ?? user.displayName ?? user.email?.split("@")[0] ?? "User",
    role: "patient",
    photoURL: user.photoURL ?? null,
  };
}

async function createProfileDocument(ref: ReturnType<typeof doc>, profile: UserProfile) {
  await setDoc(
    ref,
    {
      uid: profile.uid,
      email: profile.email,
      name: profile.name,
      role: "patient",
      photoURL: profile.photoURL ?? null,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
}

async function loadOrCreateProfile(
  user: User,
  overrides?: Partial<UserProfile>,
): Promise<UserProfile> {
  await waitForAuthToken(user);
  const ref = doc(db, "users", user.uid);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    if (isPermissionDenied(error)) {
      console.error(
        "[auth] Firestore blocked reading the signed-in user's profile. Deploy firestore.rules or allow users/{uid} self-read.",
        error,
      );
      return fallbackProfile(user, overrides);
    }
    throw error;
  }
  if (snap.exists()) {
    const data = snap.data();
    return {
      uid: user.uid,
      email: user.email ?? data.email ?? "",
      name: data.name ?? user.displayName ?? "User",
      role: safeRole(data.role),
      photoURL: data.photoURL ?? user.photoURL ?? null,
      createdAt: data.createdAt,
    };
  }
  const created = fallbackProfile(user, overrides);
  try {
    await createProfileDocument(ref, created);
  } catch (error) {
    if (isPermissionDenied(error)) {
      await waitForAuthToken(user);
      try {
        await createProfileDocument(ref, created);
      } catch (retryError) {
        if (isPermissionDenied(retryError)) {
          console.error(
            "[auth] Firestore blocked creating the signed-in user's profile. Deploy firestore.rules or allow users/{uid} self-create with role 'patient'.",
            retryError,
          );
          return created;
        }
        throw retryError;
      }
    } else {
      throw error;
    }
  }
  return created;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const p = await loadOrCreateProfile(u);
          setProfile(p);
        } catch (e) {
          console.error("Failed to load profile", e);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const signIn = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const p = await loadOrCreateProfile(cred.user);
    setProfile(p);
    return p;
  };

  const signUp = async (email: string, password: string, name: string) => {
    // Hardcoded: self-registration is always 'patient'. Elevated roles must be
    // assigned out-of-band (Firebase Admin SDK / console) to prevent escalation.
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    const p = await loadOrCreateProfile(cred.user, { email, name, role: "patient" });
    setProfile(p);
    return p;
  };

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const p = await loadOrCreateProfile(cred.user);
    setProfile(p);
    return p;
  };

  const signOut = async () => {
    await fbSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        configured: isFirebaseConfigured,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** Friendly Firebase error → human-readable string */
export function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  const map: Record<string, string> = {
    "auth/invalid-email": "That email address looks invalid.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account found for that email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/network-request-failed": "Network issue. Check your connection and try again.",
    "auth/too-many-requests": "Too many attempts. Please wait a minute and retry.",
    "auth/operation-not-allowed": "Email/Password sign-in is disabled in your Firebase project.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/popup-blocked": "Popup was blocked by the browser. Allow popups and try again.",
    "auth/cancelled-popup-request": "Another sign-in popup is already open.",
    "auth/account-exists-with-different-credential":
      "An account already exists with this email using a different sign-in method.",
    "auth/unauthorized-domain":
      "This domain isn't authorized for Google sign-in. Add it in Firebase Console → Authentication → Settings → Authorized domains.",
    "auth/invalid-api-key":
      "Invalid Firebase API key. Check your VITE_FIREBASE_* env vars and restart the dev server.",
    "permission-denied":
      "Your account was created, but Firestore blocked the profile record. Deploy the included firestore.rules, then try again.",
  };
  if (map[code]) return map[code];
  return (err as { message?: string })?.message ?? "Something went wrong. Please try again.";
}
