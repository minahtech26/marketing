"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { useToast } from "@/components/ui/toast";

export type SettingsCategory = { id: string; name: string };

type Props = {
  accountEmail: string;
  avatarUrl: string;
  business: {
    name: string;
    logo: string;
    description: string;
    website: string;
    whatsapp: string;
    contactEmail: string;
    location: string;
    categoryId: string;
  } | null;
  categories: SettingsCategory[];
  fullName: string;
};

export function SettingsForm({
  accountEmail,
  avatarUrl,
  business,
  categories,
  fullName,
}: Props) {
  const router = useRouter();
  const showToast = useToast();
  const [name, setName] = useState(fullName);
  const [logo, setLogo] = useState(business?.logo ?? "");
  const [businessName, setBusinessName] = useState(business?.name ?? "");
  const [description, setDescription] = useState(business?.description ?? "");
  const [website, setWebsite] = useState(business?.website ?? "");
  const [whatsapp, setWhatsapp] = useState(business?.whatsapp ?? "");
  const [contactEmail, setContactEmail] = useState(business?.contactEmail ?? accountEmail);
  const [location, setLocation] = useState(business?.location ?? "");
  const [categoryId, setCategoryId] = useState(business?.categoryId ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function uploadLogo(file: File) {
    setError("");
    setUploading(true);
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Only JPG, PNG, and WebP logos are accepted.");
      }
      if (file.size > 2 * 1024 * 1024) throw new Error("Logo must be 2 MB or smaller.");
      const supabase = createSupabaseBrowserClient();
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData.user) throw new Error("Authentication is required.");
      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const path = `${userData.user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("advertiser-logos")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error("Logo upload failed.");
      const { data: publicUrl } = supabase.storage.from("advertiser-logos").getPublicUrl(path);
      setLogo(publicUrl.publicUrl);
      showToast({ message: "Logo uploaded.", tone: "success" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Logo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: rpcError } = await supabase.rpc("update_advertiser_settings", {
        p_full_name: name,
        p_avatar_url: avatarUrl || null,
        p_business_name: businessName || null,
        p_business_logo: logo || null,
        p_description: description || null,
        p_website_url: website || null,
        p_whatsapp_number: whatsapp || null,
        p_contact_email: contactEmail || null,
        p_location: location || null,
        p_category_id: categoryId || null,
      });
      if (rpcError) throw rpcError;
      showToast({ message: "Profile settings saved.", tone: "success" });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Settings could not be saved.");
    } finally {
      setPending(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword("");
      setConfirmPassword("");
      showToast({ message: "Password changed.", tone: "success" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Password could not be changed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <form className="space-y-5 rounded-2xl border border-border bg-white p-5 sm:p-7" onSubmit={saveProfile}>
        <div>
          <h2 className="font-heading text-lg font-semibold">Personal and business profile</h2>
          <p className="mt-1 text-sm text-muted">Keep your public advertiser details current.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Full name</span>
            <Input onChange={(event) => setName(event.target.value)} required value={name} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Account email</span>
            <Input disabled value={accountEmail} />
          </label>
        </div>
        {businessName !== "" || business ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Business name</span>
                <Input onChange={(event) => setBusinessName(event.target.value)} value={businessName} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Category</span>
                <Select onChange={(event) => setCategoryId(event.target.value)} value={categoryId}>
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </label>
            </div>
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
                <Input onChange={(event) => setWhatsapp(event.target.value)} value={whatsapp} />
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
        ) : null}
        {error ? (
          <p className="rounded-xl bg-[#fff0ed] px-3 py-2.5 text-sm text-[#9d382f]" role="alert">{error}</p>
        ) : null}
        <Button disabled={pending} type="submit">{pending ? "Saving…" : "Save profile"}</Button>
      </form>

      <aside className="space-y-6">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-heading text-base font-semibold">Business logo</h2>
          {logo ? (
            <Image alt="Business logo preview" className="mt-4 size-24 rounded-2xl border border-border object-cover" height={96} src={logo} unoptimized width={96} />
          ) : (
            <div className="mt-4 grid size-24 place-items-center rounded-2xl border border-dashed border-border text-xs text-muted">No logo</div>
          )}
          <label className="mt-4 inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-border px-3 text-sm font-semibold hover:bg-[#f5f5f0]">
            {uploading ? "Uploading…" : "Choose logo"}
            <input
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadLogo(file);
              }}
              type="file"
            />
          </label>
        </section>

        <form className="space-y-4 rounded-2xl border border-border bg-white p-5" onSubmit={changePassword}>
          <h2 className="font-heading text-base font-semibold">Change password</h2>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">New password</span>
            <Input minLength={8} onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Confirm password</span>
            <Input minLength={8} onChange={(event) => setConfirmPassword(event.target.value)} type="password" value={confirmPassword} />
          </label>
          <Button disabled={pending || !password} size="sm" type="submit">
            Update password
          </Button>
        </form>
      </aside>
    </div>
  );
}
