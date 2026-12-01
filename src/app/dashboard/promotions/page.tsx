import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Promote advertisements | Marketly",
};

type PromotionSearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

async function PromotionsContent({
  searchParams,
}: {
  searchParams: PromotionSearchParams;
}) {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect("/login?next=/dashboard/promotions");

  const params = await searchParams;
  const selectedId = firstValue(params.advertisement);
  const [{ data: advertisements }, { data: activePromotions }] =
    await Promise.all([
      supabase
        .from("advertisements")
        .select("id,title,status,is_featured")
        .eq("advertiser_id", userData.user.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false }),
      supabase
        .from("promotions")
        .select("id,advertisement_id,promotion_type,status,start_date,end_date")
        .eq("advertiser_id", userData.user.id)
        .eq("status", "active")
        .order("end_date", { ascending: false }),
    ]);

  const approved = advertisements ?? [];
  const selected =
    approved.find((item) => item.id === selectedId) ?? approved[0] ?? null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Paid placement</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Promote an advertisement</h1>
      <section className="mt-8 rounded-2xl border border-[#ead6bf] bg-[#fff9f4] px-5 py-6">
        <h2 className="font-heading text-lg font-semibold text-[#805c39]">Promotions are temporarily unavailable</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Razorpay integration is currently disabled. Payment activation will be enabled once the production keys are configured.
        </p>
      </section>

      {approved.length ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside>
            <p className="mb-3 text-xs font-semibold text-muted">Choose advertisement</p>
            <div className="space-y-2">
              {approved.map((advertisement) => (
                <Link
                  className={`block rounded-xl border px-3 py-3 text-sm font-semibold ${selected?.id === advertisement.id ? "border-accent bg-[#edf2ed] text-accent" : "border-border bg-white hover:border-accent/40"}`}
                  href={`/dashboard/promotions?advertisement=${encodeURIComponent(advertisement.id)}`}
                  key={advertisement.id}
                >
                  {advertisement.title}
                </Link>
              ))}
            </div>
          </aside>

          {selected ? (
            <div className="space-y-6">
              {activePromotions?.some((item) => item.advertisement_id === selected.id) ? (
                <div className="rounded-2xl border border-[#ead6bf] bg-[#fff9f4] px-5 py-4">
                  <p className="text-sm font-semibold text-[#805c39]">This advertisement has an active promotion.</p>
                  {activePromotions
                    .filter((item) => item.advertisement_id === selected.id)
                    .map((item) => (
                      <p className="mt-1 text-xs text-muted" key={item.id}>
                        {item.promotion_type} · ends {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(item.end_date))}
                      </p>
                    ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <section className="mt-8 rounded-2xl border border-dashed border-border bg-white px-5 py-14 text-center">
          <h2 className="font-heading text-lg font-semibold">No approved advertisements</h2>
          <p className="mt-2 text-sm text-muted">Promotions become available after an advertisement is approved.</p>
          <Link className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-white" href="/dashboard/advertisements">
            Manage advertisements
          </Link>
        </section>
      )}
    </main>
  );
}

export default function PromotionsPage({
  searchParams,
}: {
  searchParams: PromotionSearchParams;
}) {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-5xl px-4 py-10" aria-label="Loading promotions" role="status">
        <div className="h-10 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-8 h-80 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      </main>
    }>
      <PromotionsContent searchParams={searchParams} />
    </Suspense>
  );
}
