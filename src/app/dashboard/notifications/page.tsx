import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  NotificationList,
  type NotificationRow,
} from "@/components/notifications/notification-center";

export const metadata: Metadata = {
  title: "Notifications | Marketly",
};

async function NotificationContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect("/login?next=/dashboard/notifications");

  const { data, error } = await supabase
    .from("notifications")
    .select("id,type,title,body,read_at,created_at,metadata")
    .eq("user_id", userData.user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Account updates</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Notifications</h1>
      <div className="mt-7">
        {error ? (
          <p className="rounded-2xl border border-[#e8d5ca] bg-[#fff9f4] px-5 py-4 text-sm text-[#765b4a]" role="alert">
            Notifications could not be loaded.
          </p>
        ) : (
          <NotificationList notifications={(data ?? []) as NotificationRow[]} />
        )}
      </div>
    </main>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-3xl px-4 py-10" aria-label="Loading notifications" role="status">
        <div className="h-10 w-56 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-7 h-40 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      </main>
    }>
      <NotificationContent />
    </Suspense>
  );
}
