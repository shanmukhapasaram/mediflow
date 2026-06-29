import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, CheckCheck, Inbox, Loader2 } from "lucide-react";
import { GlowCard } from "@/components/GlowCard";
import { useAuth } from "@/contexts/AuthContext";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  collection, onSnapshot, orderBy, query, where, doc, updateDoc, writeBatch,
} from "firebase/firestore";
import { toast } from "sonner";

export const Route = createFileRoute("/app/notifications")({ component: Notifications });

type Notif = {
  id: string;
  title: string;
  message: string;
  type?: string;
  read?: boolean;
  createdAt?: { toDate: () => Date } | null;
};

function Notifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !user?.uid) { setLoading(false); return; }
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notif, "id">) })));
        setLoading(false);
      },
      (err) => { console.warn("notifications listener", err); setLoading(false); },
    );
    return () => unsub();
  }, [user?.uid]);

  const markRead = async (id: string) => {
    if (!isFirebaseConfigured) return;
    try { await updateDoc(doc(db, "notifications", id), { read: true }); }
    catch (e) { toast.error("Could not update", { description: (e as Error).message }); }
  };

  const markAllRead = async () => {
    if (!isFirebaseConfigured) return;
    const unread = items.filter((i) => !i.read);
    if (!unread.length) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((i) => batch.update(doc(db, "notifications", i.id), { read: true }));
      await batch.commit();
      toast.success("All notifications marked read");
    } catch (e) { toast.error("Action failed", { description: (e as Error).message }); }
  };

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <div className="space-y-6">
      <GlowCard>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan ring-1 ring-cyan/30">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-semibold text-foreground">Notifications</div>
              <div className="text-xs text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"} · live from Firestore
              </div>
            </div>
          </div>
          <button
            onClick={markAllRead}
            disabled={!unreadCount}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-cyan px-3 py-2 text-xs font-semibold text-white glow-primary disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        </div>
      </GlowCard>

      <GlowCard>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Inbox className="h-8 w-8 opacity-50" />
            No notifications yet. Book an appointment to see updates here.
          </div>
        ) : (
          <ul className="divide-y divide-border/40">
            {items.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--color-primary)]" />}
                    <div className="truncate text-sm font-medium text-foreground">{n.title}</div>
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">{n.message}</div>
                  {n.createdAt?.toDate && (
                    <div className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                      {n.createdAt.toDate().toLocaleString()}
                    </div>
                  )}
                </div>
                {!n.read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="shrink-0 rounded-lg border border-border/60 px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:border-cyan/40"
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </GlowCard>
    </div>
  );
}
