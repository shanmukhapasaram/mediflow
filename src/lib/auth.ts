// Backwards-compatibility shim. Real auth lives in src/contexts/AuthContext.tsx.
// Kept so any straggling imports keep type-checking; prefer `useAuth()`.
export type { Role, UserProfile as SessionUser } from "@/contexts/AuthContext";
export { pathForRole } from "@/contexts/AuthContext";
