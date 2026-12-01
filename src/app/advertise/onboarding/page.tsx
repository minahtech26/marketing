import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicCategories } from "@/lib/advertisements/public";

export const metadata: Metadata = {
  title: "Complete advertiser profile | Marketly",
};

async function AdvertiserOnboardingContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) redirect("/login?next=/advertise/onboarding");

  const [{ data: profile }, categories] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", userData.user.id)
      .maybeSingle(),
    getPublicCategories(),
  ]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Advertiser onboarding</p>
      <h1 className="mt-3 font-heading text-4xl font-semibold tracking-[-0.06em]">Set up your profile</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
        Tell us whether you&apos;re advertising as an individual or business. You can update these details later.
      </p>
      <div className="mt-8">
        <OnboardingForm
          categories={(categories.data ?? []).map((category) => ({
            id: category.id,
            name: category.name,
          }))}
          initialFullName={profile?.full_name ?? userData.user.user_metadata.full_name ?? ""}
        />
      </div>
    </main>
  );
}

export default function AdvertiserOnboardingPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-2xl px-4 py-16" aria-label="Loading advertiser profile" role="status">
        <div className="h-8 w-64 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-6 h-96 animate-pulse rounded-3xl border border-border bg-white" />
      </main>
    }>
      <AdvertiserOnboardingContent />
    </Suspense>
  );
}
