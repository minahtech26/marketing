import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProfileAvatar } from "@/components/ui/feedback";
import { NotificationBell } from "@/components/notifications/notification-center";

export const metadata: Metadata = {
  title: "Advertiser dashboard | Marketly",
};

async function DashboardContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) redirect("/login?next=/dashboard");

  const [{ data: profile }, { data: business }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name,email,account_type,avatar_url")
      .eq("id", userData.user.id)
      .maybeSingle(),
    supabase
      .from("business_profiles")
      .select("business_name,business_logo,verification_status")
      .eq("user_id", userData.user.id)
      .maybeSingle(),
  ]);
  const dashboardResult = await supabase.rpc("get_advertiser_dashboard");
  const dashboard =
    typeof dashboardResult.data === "object" && dashboardResult.data !== null
      ? dashboardResult.data as Record<string, number>
      : null;

  const displayName =
    profile?.full_name ??
    userData.user.user_metadata.full_name ??
    userData.user.email ??
    "Advertiser";

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ProfileAvatar
            alt={`${displayName} profile`}
            name={displayName}
            size={52}
            src={profile?.avatar_url ?? business?.business_logo ?? null}
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Advertiser dashboard</p>
            <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">{displayName}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <form action="/auth/logout" method="post">
            <button className="min-h-10 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-muted hover:bg-[#f5f5f0] hover:text-foreground" type="submit">
              Log out
            </button>
          </form>
        </div>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Advertisements", dashboard?.total_advertisements ?? 0],
          ["Approved", dashboard?.approved_advertisements ?? 0],
          ["Pending", dashboard?.pending_advertisements ?? 0],
          ["Views", dashboard?.total_views ?? 0],
        ].map(([label, value]) => (
          <div className="rounded-2xl border border-border bg-white p-5" key={label}>
            <p className="text-xs font-medium text-muted">{label}</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{typeof value === "number" ? value.toLocaleString() : value}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Likes", dashboard?.total_likes ?? 0],
          ["CTA clicks", dashboard?.total_clicks ?? 0],
          ["Rejected", dashboard?.rejected_advertisements ?? 0],
        ].map(([label, value]) => (
          <div className="rounded-2xl border border-border bg-white p-5" key={String(label)}>
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-2 font-heading text-2xl font-semibold">{typeof value === "number" ? value.toLocaleString() : value}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-white p-6">
        <h2 className="font-heading text-lg font-semibold">Get your first advertisement ready</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Your account is signed in and protected. Create advertisements, review analytics, and manage promotions from this dashboard.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:bg-[#f5f5f0]" href="/advertise/onboarding">
            Edit advertiser profile
          </Link>
          <Link className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:bg-[#f5f5f0]" href="/dashboard/advertisements">
            Manage advertisements
          </Link>
          <Link className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-[#2f5b48]" href="/explore">
            Browse public feed
          </Link>
          <Link className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:bg-[#f5f5f0]" href="/dashboard/analytics">
            View analytics
          </Link>
          <Link className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:bg-[#f5f5f0]" href="/dashboard/settings">
            Account settings
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-7xl px-4 py-10" aria-label="Loading advertiser dashboard" role="status">
        <div className="h-12 w-72 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div className="h-28 animate-pulse rounded-2xl border border-border bg-white" key={item} />
          ))}
        </div>
      </main>
    }>
      <DashboardContent />
    </Suspense>
  );
}
