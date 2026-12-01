import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  AdvertisementComparisonChart,
  DailyMetricsChart,
  type AdvertisementMetric,
  type DailyMetric,
} from "@/components/analytics/advertiser-chart";

export const metadata: Metadata = {
  title: "Advertisement analytics | Marketly",
};

async function AnalyticsContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect("/login?next=/dashboard/analytics");

  const [dailyResult, advertisementResult] = await Promise.all([
    supabase.rpc("get_advertiser_daily_metrics", { p_days: 30 }),
    supabase.rpc("get_advertiser_advertisement_metrics"),
  ]);

  const dailyMetrics = (dailyResult.data ?? []) as DailyMetric[];
  const advertisementMetrics = (advertisementResult.data ?? []) as AdvertisementMetric[];
  const totals = dailyMetrics.reduce(
    (sum, item) => ({
      views: sum.views + item.views,
      likes: sum.likes + item.likes,
      clicks: sum.clicks + item.clicks,
    }),
    { views: 0, likes: 0, clicks: 0 },
  );
  const engagementRate = totals.views
    ? (((totals.likes + totals.clicks) / totals.views) * 100).toFixed(1)
    : "0.0";

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Performance</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-2 text-sm text-muted">Last 30 days · unique visitor totals are not exposed in charts</p>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Views", totals.views],
          ["Likes", totals.likes],
          ["Clicks", totals.clicks],
          ["Engagement rate", `${engagementRate}%`],
        ].map(([label, value]) => (
          <div className="rounded-2xl border border-border bg-white p-5" key={String(label)}>
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{typeof value === "number" ? value.toLocaleString() : value}</p>
          </div>
        ))}
      </section>

      {dailyResult.error || advertisementResult.error ? (
        <p className="mt-8 rounded-2xl border border-[#e8d5ca] bg-[#fff9f4] px-5 py-4 text-sm text-[#765b4a]" role="alert">
          Analytics could not be loaded.
        </p>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-white p-5">
            <h2 className="font-heading text-base font-semibold">Views, likes, and clicks</h2>
            <p className="mt-1 text-xs text-muted">Daily event activity</p>
            <div className="mt-5">
              <DailyMetricsChart data={dailyMetrics} />
            </div>
          </section>
          <section className="rounded-2xl border border-border bg-white p-5">
            <h2 className="font-heading text-base font-semibold">Advertisement comparison</h2>
            <p className="mt-1 text-xs text-muted">Top advertisements by activity</p>
            <div className="mt-5">
              <AdvertisementComparisonChart data={advertisementMetrics} />
            </div>
          </section>
        </div>
      )}

      <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-white">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-heading text-base font-semibold">Best-performing advertisements</h2>
        </div>
        {advertisementMetrics.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Advertisement</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Views</th>
                  <th className="px-5 py-3 font-medium">Likes</th>
                  <th className="px-5 py-3 font-medium">Clicks</th>
                </tr>
              </thead>
              <tbody>
                {advertisementMetrics.map((item) => (
                  <tr className="border-t border-border" key={item.id}>
                    <td className="max-w-xs px-5 py-3 font-semibold">{item.title}</td>
                    <td className="px-5 py-3 text-muted">{item.status.replaceAll("_", " ")}</td>
                    <td className="px-5 py-3">{item.views.toLocaleString()}</td>
                    <td className="px-5 py-3">{item.likes.toLocaleString()}</td>
                    <td className="px-5 py-3">{item.clicks.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-8 text-sm text-muted">Publish an advertisement to start building analytics.</p>
        )}
      </section>
    </main>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-7xl px-4 py-10" aria-label="Loading analytics" role="status">
        <div className="h-10 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-8 h-80 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      </main>
    }>
      <AnalyticsContent />
    </Suspense>
  );
}
