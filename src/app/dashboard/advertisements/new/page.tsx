import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PublishWizard } from "@/components/publishing/publish-wizard";

export const metadata: Metadata = {
  title: "Create advertisement | Marketly",
};

async function NewAdvertisementContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect("/login?next=/dashboard/advertisements/new");

  const [{ data: categories }, { data: businesses }] = await Promise.all([
    supabase.from("categories").select("id,name").eq("is_active", true).order("display_order"),
    supabase.from("business_profiles").select("id,business_name").eq("user_id", userData.user.id),
  ]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Advertising studio</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Create advertisement</h1>
      <div className="mt-7">
        <PublishWizard
          businesses={(businesses ?? []).map((business) => ({ id: business.id, name: business.business_name }))}
          categories={(categories ?? []).map((category) => ({ id: category.id, name: category.name }))}
        />
      </div>
    </main>
  );
}

export default function NewAdvertisementPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-4xl px-4 py-10" aria-label="Loading advertisement creator" role="status">
        <div className="h-10 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-7 h-[620px] animate-pulse rounded-3xl border border-border bg-white" />
      </main>
    }>
      <NewAdvertisementContent />
    </Suspense>
  );
}
