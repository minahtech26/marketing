import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { AdminActions } from "@/components/admin/admin-actions";
import { CategoryManager, type CategoryRow } from "@/components/admin/category-manager";
import { NotificationBell } from "@/components/notifications/notification-center";

export const metadata: Metadata = {
  title: "Administration | Marketly",
};

async function AdminContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const [
    dashboardResult,
    pendingResult,
    reportsResult,
    usersResult,
    businessesResult,
    categoriesResult,
  ] = await Promise.all([
    supabase.rpc("get_admin_dashboard"),
    supabase
      .from("advertisements")
      .select("id,title,status,advertisement_type,created_at,advertiser_id,business_id,ad_media(media_url,thumbnail_url)")
      .eq("status", "pending_review")
      .order("created_at", { ascending: true }),
    supabase
      .from("reports")
      .select("id,advertisement_id,reason,description,status,created_at")
      .in("status", ["open", "investigating"])
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id,full_name,email,account_type,is_suspended,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("business_profiles")
      .select("id,user_id,business_name,location,verification_status,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("categories")
      .select("id,name,slug,description,icon,is_active,display_order")
      .order("display_order", { ascending: true }),
  ]);

  const dashboard =
    typeof dashboardResult.data === "object" && dashboardResult.data !== null
      ? dashboardResult.data as Record<string, number>
      : null;
  const pending = pendingResult.data ?? [];
  const reports = reportsResult.data ?? [];
  const users = usersResult.data ?? [];
  const businesses = businessesResult.data ?? [];
  const categories = (categoriesResult.data ?? []) as CategoryRow[];

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link className="font-heading text-lg font-bold tracking-tight" href="/admin">Marketly Admin</Link>
          <div className="flex items-center gap-3">
            <Link className="text-sm font-semibold text-muted hover:text-accent" href="/dashboard">Advertiser dashboard</Link>
            <NotificationBell />
            <form action="/auth/logout" method="post">
              <button className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-muted hover:bg-[#f5f5f0]" type="submit">Log out</button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Administration</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Platform control</h1>

        <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Users", dashboard?.total_users],
            ["Advertisers", dashboard?.total_advertisers],
            ["Advertisements", dashboard?.total_advertisements],
            ["Pending review", dashboard?.pending_advertisements],
            ["Published", dashboard?.approved_advertisements],
            ["Rejected", dashboard?.rejected_advertisements],
            ["Open reports", dashboard?.open_reports],
            ["Advertised views", dashboard?.total_views],
          ].map(([label, value]) => (
            <div className="rounded-2xl border border-border bg-white p-5" key={String(label)}>
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-2 font-heading text-2xl font-semibold">{typeof value === "number" ? value.toLocaleString() : "—"}</p>
            </div>
          ))}
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold">Advertisement moderation</h2>
          <p className="mt-1 text-sm text-muted">Review pending advertisements, advertiser submissions, and media.</p>
          <div className="mt-5 space-y-3">
            {pending.length ? pending.map((ad) => {
              const media = Array.isArray(ad.ad_media) ? ad.ad_media[0] : null;
              return (
                <article className="grid gap-4 rounded-2xl border border-border bg-white p-4 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-center" key={ad.id}>
                  <div
                    aria-label={ad.title}
                    className="aspect-[4/3] rounded-xl bg-[#edf0e9] bg-cover bg-center"
                    role="img"
                    style={{ backgroundImage: media?.thumbnail_url || media?.media_url ? `url("${(media.thumbnail_url || media.media_url).replaceAll('"', "%22")}")` : undefined }}
                  />
                  <div>
                    <p className="text-xs text-muted">{ad.advertisement_type}</p>
                    <h3 className="mt-1 font-heading text-base font-semibold">{ad.title}</h3>
                    <p className="mt-1 text-xs text-muted">
                      Submitted {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(ad.created_at))}
                    </p>
                  </div>
                  <AdminActions id={ad.id} kind="moderate" />
                </article>
              );
            }) : (
              <p className="rounded-2xl border border-dashed border-border bg-white px-5 py-10 text-center text-sm text-muted">
                No advertisements are waiting for review.
              </p>
            )}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold">Reports</h2>
          <div className="mt-5 space-y-3">
            {reports.length ? reports.map((report) => (
              <article className="grid gap-4 rounded-2xl border border-border bg-white p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={report.id}>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#fff0ed] px-2.5 py-1 text-[11px] font-semibold text-[#9d382f]">{report.reason}</span>
                    <span className="text-xs text-muted">{report.status}</span>
                  </div>
                  <p className="mt-2 text-sm">{report.description || "No additional description."}</p>
                  <p className="mt-1 text-xs text-muted">Advertisement {report.advertisement_id}</p>
                </div>
                <AdminActions id={report.id} kind="report" />
              </article>
            )) : (
              <p className="rounded-2xl border border-dashed border-border bg-white px-5 py-10 text-center text-sm text-muted">
                No open reports.
              </p>
            )}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold">Category management</h2>
          <div className="mt-5">
            <CategoryManager categories={categories} />
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold">Users and advertisers</h2>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-border bg-white">
              <div className="border-b border-border px-4 py-3 font-heading text-sm font-semibold">Accounts</div>
              {users.length ? users.map((user) => (
                <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-3 first:border-t-0" key={user.id}>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user.full_name || user.email || "User"}</p>
                    <p className="truncate text-xs text-muted">{user.email || user.id}</p>
                  </div>
                  <AdminActions id={user.id} kind="user" suspended={user.is_suspended} />
                </div>
              )) : (
                <p className="px-4 py-8 text-sm text-muted">No accounts found.</p>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-white">
              <div className="border-b border-border px-4 py-3 font-heading text-sm font-semibold">Business verification</div>
              {businesses.length ? businesses.map((business) => (
                <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-3 first:border-t-0" key={business.id}>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{business.business_name}</p>
                    <p className="truncate text-xs text-muted">{business.location || "Location not provided"}</p>
                  </div>
                  <AdminActions id={business.id} kind="business" status={business.verification_status} />
                </div>
              )) : (
                <p className="px-4 py-8 text-sm text-muted">No business profiles found.</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-7xl px-4 py-10" aria-label="Loading administration" role="status">
        <div className="h-10 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-8 h-80 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      </main>
    }>
      <AdminContent />
    </Suspense>
  );
}
