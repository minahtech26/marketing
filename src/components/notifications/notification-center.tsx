"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
  metadata: Record<string, unknown>;
};

export function NotificationBell() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications/unread", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data: { unread?: number } | null) => {
        if (!cancelled && data) setUnread(Number(data.unread) || 0);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Link
      aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      className="relative grid size-10 place-items-center rounded-xl border border-border bg-white text-muted hover:bg-[#f5f5f0] hover:text-accent"
      href="/dashboard/notifications"
    >
      <Bell size={18} />
      {unread > 0 ? (
        <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#b74438] px-1 text-[10px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

export function NotificationList({
  notifications,
}: {
  notifications: NotificationRow[];
}) {
  const [pending, setPending] = useState(false);

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "POST" }).catch(() => undefined);
  }

  async function markAllRead() {
    setPending(true);
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      window.location.reload();
    } finally {
      setPending(false);
    }
  }

  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          {notifications.filter((item) => !item.read_at).length} unread
        </p>
        <button
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold text-muted hover:bg-[#f5f5f0] hover:text-accent disabled:opacity-60"
          disabled={pending || !notifications.some((item) => !item.read_at)}
          onClick={markAllRead}
          type="button"
        >
          <CheckCheck size={16} />
          Mark all read
        </button>
      </div>
      {notifications.length ? (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article
              className={`rounded-2xl border p-5 ${notification.read_at ? "border-border bg-white" : "border-accent/25 bg-[#f4f7f2]"}`}
              key={notification.id}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-heading text-sm font-semibold">{notification.title}</h2>
                  {notification.body ? (
                    <p className="mt-1.5 text-sm leading-6 text-muted">{notification.body}</p>
                  ) : null}
                  <time className="mt-2 block text-xs text-muted" dateTime={notification.created_at}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.created_at))}
                  </time>
                </div>
                {!notification.read_at ? (
                  <button
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-accent hover:bg-white"
                    onClick={() => {
                      void markRead(notification.id).then(() => window.location.reload());
                    }}
                    type="button"
                  >
                    Mark read
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-14 text-center">
          <Bell aria-hidden="true" className="mx-auto text-muted" size={22} />
          <h2 className="mt-3 font-heading text-base font-semibold">No notifications yet</h2>
          <p className="mt-1 text-sm text-muted">Moderation and payment updates will appear here.</p>
        </div>
      )}
    </section>
  );
}
