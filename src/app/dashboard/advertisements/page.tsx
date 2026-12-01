import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdvertisementActions } from "@/components/publishing/advertisement-actions";

export const metadata: Metadata = {
  title: "My advertisements | Marketly",
};

async function AdvertisementList() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect("/login?next=/dashboard/advertisements");

  const { data: ads, error } = await supabase
    .from("advertisements")
    .select("id,title,status,advertisement_type,created_at,ad_media(media_url,thumbnail_url)")
    .eq("advertiser_id", userData.user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Advertising studio</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">My advertisements</h1>
        </div>
        <div className="flex gap-2">
          <Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold hover:bg-[#f5f5f0]" href="/dashboard/analytics">
            Analytics
          </Link>
          <Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-[#2f5b48]" href="/dashboard/advertisements/new">
            Create advertisement
          </Link>
        </div>
      </div>

      {error ? (
        <p className="mt-8 rounded-2xl border border-[#e8d5ca] bg-[#fff9f4] px-5 py-4 text-sm text-[#765b4a]" role="alert">
          Advertisements could not be loaded.
        </p>
      ) : !ads?.length ? (
        <section className="mt-8 rounded-3xl border border-dashed border-border bg-white px-5 py-16 text-center">
          <h2 className="font-heading text-lg font-semibold">No advertisements yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
            Create an image or social video advertisement and submit it for review.
          </p>
          <Link className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-white" href="/dashboard/advertisements/new">
            Start creating
          </Link>
        </section>
      ) : (
        <div className="mt-8 grid gap-4">
          {ads.map((ad) => {
            const media = Array.isArray(ad.ad_media) ? ad.ad_media[0] : null;
            const statusLabel = ad.status.replaceAll("_", " ");
            return (
              <article className="grid gap-4 rounded-2xl border border-border bg-white p-4 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center" key={ad.id}>
                <div
                  aria-label={ad.title}
                  className="aspect-[4/3] rounded-xl bg-[#edf0e9] bg-cover bg-center"
                  role="img"
                  style={{ backgroundImage: media?.thumbnail_url || media?.media_url ? `url("${(media.thumbnail_url || media.media_url).replaceAll('"', "%22")}")` : undefined }}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#edf2ed] px-2.5 py-1 text-[11px] font-semibold text-accent">
                      {statusLabel}
                    </span>
                    <span className="text-xs text-muted">{ad.advertisement_type}</span>
                  </div>
                  <h2 className="mt-2 truncate font-heading text-base font-semibold">{ad.title}</h2>
                  <p className="mt-1 text-xs text-muted">
                    Created {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(ad.created_at))}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <AdvertisementActions id={ad.id} status={ad.status} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function AdvertisementsPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-7xl px-4 py-10" aria-label="Loading advertisements" role="status">
        <div className="h-10 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-8 h-40 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      </main>
    }>
      <AdvertisementList />
    </Suspense>
  );
}
