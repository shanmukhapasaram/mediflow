import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  type Auth,
} from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

// Validate every key and log a clear warning for whatever is missing.
const REQUIRED_KEYS = [
  "apiKey",
  "authDomain",
  "projectId",
  "storageBucket",
  "messagingSenderId",
  "appId",
] as const;

const missing = REQUIRED_KEYS.filter((k) => !firebaseConfig[k]);
export const isFirebaseConfigured = missing.length === 0;

if (typeof window !== "undefined" && missing.length > 0) {
  // eslint-disable-next-line no-console
  console.warn(
    `[firebase] Missing env variables: ${missing
      .map((k) => `VITE_FIREBASE_${k.replace(/[A-Z]/g, (m) => `_${m}`).toUpperCase()}`)
      .join(", ")}. Add them to a .env file at the project root, then restart the dev server.`,
  );
}

// Initialize Firebase exactly once. Use safe placeholder values so importing
// `auth`/`db` never throws at module load — calls will fail with a clear
// Firebase error only when the user actually tries to sign in.
function init(): { app: FirebaseApp; auth: Auth; db: Firestore; storage: FirebaseStorage } {
  const config = {
    apiKey: firebaseConfig.apiKey ?? "missing-api-key",
    authDomain: firebaseConfig.authDomain ?? "missing.firebaseapp.com",
    projectId: firebaseConfig.projectId ?? "missing-project",
    storageBucket: firebaseConfig.storageBucket ?? "missing.appspot.com",
    messagingSenderId: firebaseConfig.messagingSenderId ?? "0",
    appId: firebaseConfig.appId ?? "missing-app-id",
  };

  const app = getApps()[0] ?? initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);

  if (typeof window !== "undefined" && isFirebaseConfigured) {
    setPersistence(auth, browserLocalPersistence).catch((err) => {
      // eslint-disable-next-line no-console
      console.warn("[firebase] Could not set local persistence:", err);
    });
  }

  return { app, auth, db, storage };
}

const services = init();

export const app = services.app;
export const auth = services.auth;
export const db = services.db;
export const storage = services.storage;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const FIREBASE_SETUP_HINT = `Add these to a .env file at the project root, then restart the dev server:

VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

Find these in Firebase Console → Project Settings → Your apps → Web app.`;
