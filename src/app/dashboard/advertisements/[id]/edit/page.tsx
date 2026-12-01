import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect, notFound } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PublishWizard } from "@/components/publishing/publish-wizard";

export const metadata: Metadata = {
  title: "Edit advertisement | Marketly",
};

async function EditAdvertisementContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect(`/login?next=/dashboard/advertisements/${id}/edit`);

  const [{ data: ad, error }, { data: categories }, { data: businesses }] = await Promise.all([
    supabase
      .from("advertisements")
      .select("id,business_id,category_id,title,description,advertisement_type,destination_url,status,ad_media(media_url,thumbnail_url,platform)")
      .eq("id", id)
      .eq("advertiser_id", userData.user.id)
      .maybeSingle(),
    supabase.from("categories").select("id,name").eq("is_active", true).order("display_order"),
    supabase.from("business_profiles").select("id,business_name").eq("user_id", userData.user.id),
  ]);

  if (error) redirect("/dashboard/advertisements");
  if (!ad) notFound();
  const media = Array.isArray(ad.ad_media) ? ad.ad_media[0] : null;
  if (!["image", "youtube", "instagram", "facebook"].includes(ad.advertisement_type)) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Advertising studio</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Edit advertisement</h1>
      {ad.status === "approved" ? (
        <p className="mt-3 rounded-xl border border-[#e8d5ca] bg-[#fff9f4] px-4 py-3 text-sm text-[#765b4a]">
          Saving changes to an approved advertisement will send it back for moderation.
        </p>
      ) : null}
      <div className="mt-7">
        <PublishWizard
          businesses={(businesses ?? []).map((business) => ({ id: business.id, name: business.business_name }))}
          categories={(categories ?? []).map((category) => ({ id: category.id, name: category.name }))}
          initial={{
            id: ad.id,
            businessId: ad.business_id ?? "",
            categoryId: ad.category_id ?? "",
            title: ad.title,
            description: ad.description ?? "",
            type: ad.advertisement_type,
            destinationUrl: ad.destination_url ?? "",
            mediaUrl: media?.media_url ?? "",
            thumbnailUrl: media?.thumbnail_url ?? "",
          }}
        />
      </div>
    </main>
  );
}

export default async function EditAdvertisementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-4xl px-4 py-10" aria-label="Loading advertisement editor" role="status">
        <div className="h-10 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-7 h-[620px] animate-pulse rounded-3xl border border-border bg-white" />
      </main>
    }>
      <EditAdvertisementContent params={params} />
    </Suspense>
  );
}
