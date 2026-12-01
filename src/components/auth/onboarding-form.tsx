"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";

export type OnboardingCategory = {
  id: string;
  name: string;
};

export function OnboardingForm({
  categories,
  initialFullName,
}: {
  categories: OnboardingCategory[];
  initialFullName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [accountType, setAccountType] = useState<"individual" | "business">("individual");
  const [fullName, setFullName] = useState(initialFullName);
  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [location, setLocation] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function complete() {
    setPending(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: rpcError } = await supabase.rpc("upsert_advertiser_profile", {
        p_full_name: fullName,
        p_account_type: accountType,
        p_business_name: accountType === "business" ? businessName : fullName,
        p_business_description: description || null,
        p_website_url: website || null,
        p_whatsapp_number: whatsapp || null,
        p_contact_email: contactEmail || null,
        p_location: location || null,
        p_category_id: accountType === "business" && categoryId ? categoryId : null,
        p_business_logo: null,
      });
      if (rpcError) throw rpcError;
      router.replace("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Profile could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-7 flex items-center gap-2" aria-label={`Step ${step} of 3`}>
        {[1, 2, 3].map((number) => (
          <span
            className={`h-1.5 flex-1 rounded-full ${number <= step ? "bg-accent" : "bg-[#e9e8e1]"}`}
            key={number}
          />
        ))}
      </div>

      {step === 1 ? (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 1 of 3</p>
            <h2 className="mt-2 font-heading text-2xl font-semibold">Choose your account type</h2>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Full name</span>
            <Input onChange={(event) => setFullName(event.target.value)} required value={fullName} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["individual", "business"] as const).map((type) => (
              <button
                aria-pressed={accountType === type}
                className={`rounded-2xl border p-4 text-left transition-colors ${accountType === type ? "border-accent bg-[#edf2ed]" : "border-border bg-white hover:border-accent/40"}`}
                key={type}
                onClick={() => setAccountType(type)}
                type="button"
              >
                <span className="block font-heading text-sm font-semibold">
                  {type === "individual" ? "Individual or creator" : "Business"}
                </span>
                <span className="mt-1 block text-xs leading-5 text-muted">
                  {type === "individual"
                    ? "For personal brands and independent creators."
                    : "For companies and organizations."}
                </span>
              </button>
            ))}
          </div>
          <Button className="w-full" disabled={!fullName.trim()} size="lg" onClick={() => setStep(2)}>
            Continue
          </Button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 2 of 3</p>
            <h2 className="mt-2 font-heading text-2xl font-semibold">
              {accountType === "business" ? "Business profile" : "Profile details"}
            </h2>
          </div>
          {accountType === "business" ? (
            <>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Business name</span>
                <Input onChange={(event) => setBusinessName(event.target.value)} required value={businessName} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Business category</span>
                <Select onChange={(event) => setCategoryId(event.target.value)} value={categoryId}>
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Description</span>
                <Textarea onChange={(event) => setDescription(event.target.value)} value={description} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">Website</span>
                  <Input onChange={(event) => setWebsite(event.target.value)} placeholder="https://" type="url" value={website} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">WhatsApp</span>
                  <Input onChange={(event) => setWhatsapp(event.target.value)} placeholder="+91..." value={whatsapp} />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">Contact email</span>
                  <Input onChange={(event) => setContactEmail(event.target.value)} type="email" value={contactEmail} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">Location</span>
                  <Input onChange={(event) => setLocation(event.target.value)} value={location} />
                </label>
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Location</span>
                <Input onChange={(event) => setLocation(event.target.value)} value={location} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Website</span>
                <Input onChange={(event) => setWebsite(event.target.value)} placeholder="https://" type="url" value={website} />
              </label>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
            <Button
              className="flex-1"
              disabled={accountType === "business" && (!businessName.trim() || !categoryId)}
              onClick={() => setStep(3)}
            >
              Review
            </Button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 3 of 3</p>
            <h2 className="mt-2 font-heading text-2xl font-semibold">Review your profile</h2>
          </div>
          <dl className="divide-y divide-border rounded-2xl border border-border">
            <div className="flex justify-between gap-4 px-4 py-3 text-sm">
              <dt className="text-muted">Name</dt><dd className="font-semibold">{fullName}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3 text-sm">
              <dt className="text-muted">Account</dt><dd className="font-semibold">{accountType}</dd>
            </div>
            {accountType === "business" ? (
              <>
                <div className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-muted">Business</dt><dd className="font-semibold">{businessName}</dd>
                </div>
                <div className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-muted">Category</dt>
                  <dd className="font-semibold">{categories.find((category) => category.id === categoryId)?.name}</dd>
                </div>
              </>
            ) : null}
          </dl>
          {error ? (
            <p className="rounded-xl bg-[#fff0ed] px-3 py-2.5 text-sm text-[#9d382f]" role="alert">{error}</p>
          ) : null}
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
            <Button className="flex-1" disabled={pending} onClick={complete}>
              {pending ? "Saving…" : "Complete registration"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
