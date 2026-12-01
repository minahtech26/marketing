import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/settings/settings-form";

export const metadata: Metadata = {
  title: "Advertiser settings | Marketly",
};

async function SettingsContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) redirect("/login?next=/dashboard/settings");

  const [{ data: profile }, { data: business }, { data: categories }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name,avatar_url,email")
      .eq("id", userData.user.id)
      .maybeSingle(),
    supabase
      .from("business_profiles")
      .select("business_name,business_logo,description,website_url,whatsapp_number,contact_email,location,category_id")
      .eq("user_id", userData.user.id)
      .maybeSingle(),
    supabase
      .from("categories")
      .select("id,name")
      .eq("is_active", true)
      .order("display_order"),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Account</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-2 text-sm text-muted">Manage personal details, business information, logo, and password.</p>
      <div className="mt-8">
        <SettingsForm
          accountEmail={profile?.email ?? userData.user.email ?? ""}
          avatarUrl={profile?.avatar_url ?? ""}
          business={business ? {
            name: business.business_name,
            logo: business.business_logo ?? "",
            description: business.description ?? "",
            website: business.website_url ?? "",
            whatsapp: business.whatsapp_number ?? "",
            contactEmail: business.contact_email ?? "",
            location: business.location ?? "",
            categoryId: business.category_id ?? "",
          } : null}
          categories={(categories ?? []).map((category) => ({ id: category.id, name: category.name }))}
          fullName={profile?.full_name ?? userData.user.user_metadata.full_name ?? ""}
        />
      </div>
    </main>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-7xl px-4 py-10" aria-label="Loading settings" role="status">
        <div className="h-10 w-48 animate-pulse rounded bg-[#e9e8e1]" />
        <div className="mt-8 h-96 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      </main>
    }>
      <SettingsContent />
    </Suspense>
  );
}
