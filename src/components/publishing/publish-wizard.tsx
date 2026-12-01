"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { useToast } from "@/components/ui/toast";

export type PublishingCategory = { id: string; name: string };
export type PublishingBusiness = { id: string; name: string };
export type PublishingInitial = {
  id?: string;
  businessId: string;
  categoryId: string;
  title: string;
  description: string;
  type: "image" | "youtube" | "instagram" | "facebook";
  destinationUrl: string;
  mediaUrl: string;
  thumbnailUrl: string;
};

type Props = {
  businesses: PublishingBusiness[];
  categories: PublishingCategory[];
  initial?: PublishingInitial;
};

export function PublishWizard({ businesses, categories, initial }: Props) {
  const router = useRouter();
  const showToast = useToast();
  const [step, setStep] = useState(1);
  const [type, setType] = useState<PublishingInitial["type"]>(initial?.type ?? "image");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [businessId, setBusinessId] = useState(initial?.businessId ?? businesses[0]?.id ?? "");
  const [destinationUrl, setDestinationUrl] = useState(initial?.destinationUrl ?? "");
  const [mediaUrl, setMediaUrl] = useState(initial?.mediaUrl ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(initial?.thumbnailUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function uploadImage(file: File) {
    setError("");
    setUploading(true);
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Only JPG, PNG, and WebP images are accepted.");
      }
      if (file.size > 5 * 1024 * 1024) throw new Error("Image must be 5 MB or smaller.");

      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/advertisements/upload", { method: "POST", body: form });
      const data = await response.json() as { mediaUrl?: string; error?: string };
      if (!response.ok || !data.mediaUrl) throw new Error(data.error || "Upload failed.");
      setMediaUrl(data.mediaUrl);
      setThumbnailUrl("");
      showToast({ message: "Banner uploaded.", tone: "success" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function save(submit: boolean) {
    setPending(true);
    setError("");
    try {
      if (title.trim().length < 1) throw new Error("Add an advertisement title.");
      if (!categoryId) throw new Error("Choose a category.");
      if (type === "image" && !mediaUrl) throw new Error("Upload a banner image.");
      if (type !== "image" && !mediaUrl) throw new Error("Add a supported video URL.");

      const payload = {
        type,
        title,
        description,
        categoryId,
        businessId: businessId || null,
        destinationUrl,
        mediaUrl,
        thumbnailUrl,
        submit,
      };
      const response = await fetch(
        initial?.id ? `/api/advertisements/${initial.id}` : "/api/advertisements",
        {
          method: initial?.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Advertisement could not be saved.");

      showToast({
        message: submit ? "Submitted for moderation." : "Draft saved.",
        tone: "success",
      });
      router.replace("/dashboard/advertisements");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Advertisement could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-white">
      <div className="grid grid-cols-5 border-b border-border">
        {["Type", "Details", "Media", "Preview", "Submit"].map((label, index) => (
          <button
            className={`border-r border-border px-2 py-3 text-xs font-semibold last:border-r-0 ${step >= index + 1 ? "bg-[#edf2ed] text-accent" : "text-muted"}`}
            key={label}
            onClick={() => setStep(index + 1)}
            type="button"
          >
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{index + 1}</span>
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-7">
        {step === 1 ? (
          <section className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 1</p>
              <h2 className="mt-2 font-heading text-2xl font-semibold">Choose your advertisement format</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["image", "Image or banner", "JPG, PNG, or WebP"],
                ["youtube", "YouTube video", "YouTube or youtu.be"],
                ["instagram", "Instagram Reel", "Instagram reel or post"],
                ["facebook", "Facebook video", "Facebook or fb.watch"],
              ].map(([value, label, hint]) => (
                <button
                  aria-pressed={type === value}
                  className={`rounded-2xl border p-4 text-left ${type === value ? "border-accent bg-[#edf2ed]" : "border-border hover:border-accent/40"}`}
                  key={value}
                  onClick={() => setType(value as PublishingInitial["type"])}
                  type="button"
                >
                  <span className="block font-heading text-sm font-semibold">{label}</span>
                  <span className="mt-1 block text-xs text-muted">{hint}</span>
                </button>
              ))}
            </div>
            <Button className="w-full" onClick={() => setStep(2)} size="lg">Continue</Button>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 2</p>
              <h2 className="mt-2 font-heading text-2xl font-semibold">Advertisement details</h2>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Title</span>
              <Input maxLength={180} onChange={(event) => setTitle(event.target.value)} value={title} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Description</span>
              <Textarea maxLength={5000} onChange={(event) => setDescription(event.target.value)} value={description} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Category</span>
                <Select onChange={(event) => setCategoryId(event.target.value)} value={categoryId}>
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Business profile</span>
                <Select onChange={(event) => setBusinessId(event.target.value)} value={businessId}>
                  <option value="">Independent advertiser</option>
                  {businesses.map((business) => (
                    <option key={business.id} value={business.id}>{business.name}</option>
                  ))}
                </Select>
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Destination URL</span>
              <Input onChange={(event) => setDestinationUrl(event.target.value)} placeholder="https://" type="url" value={destinationUrl} />
            </label>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button className="flex-1" disabled={!title.trim() || !categoryId} onClick={() => setStep(3)}>Continue</Button>
            </div>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 3</p>
              <h2 className="mt-2 font-heading text-2xl font-semibold">Add the media</h2>
            </div>
            {type === "image" ? (
              <div>
                <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-accent/40 bg-[#f7f8f4] p-5 text-center">
                  {mediaUrl ? (
                    <Image alt="Uploaded banner preview" className="max-h-72 w-full rounded-xl object-contain" height={288} src={mediaUrl} width={512} unoptimized />
                  ) : (
                    <>
                      <span className="font-heading text-sm font-semibold">Choose a banner image</span>
                      <span className="mt-1 text-xs text-muted">JPG, PNG, or WebP · 5 MB maximum</span>
                    </>
                  )}
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadImage(file);
                    }}
                    type="file"
                  />
                </label>
              </div>
            ) : (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">
                    {type === "youtube" ? "YouTube URL" : type === "instagram" ? "Instagram Reel URL" : "Facebook Video URL"}
                  </span>
                  <Input onChange={(event) => setMediaUrl(event.target.value)} placeholder="https://" type="url" value={mediaUrl} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">Fallback thumbnail URL <span className="font-normal text-muted">(optional)</span></span>
                  <Input onChange={(event) => setThumbnailUrl(event.target.value)} placeholder="https://" type="url" value={thumbnailUrl} />
                </label>
              </>
            )}
            {mediaUrl ? (
              <Button variant="ghost" onClick={() => { setMediaUrl(""); setThumbnailUrl(""); }}>Remove media</Button>
            ) : null}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
              <Button className="flex-1" disabled={uploading || !mediaUrl} onClick={() => setStep(4)}>Preview</Button>
            </div>
          </section>
        ) : null}

        {step === 4 ? (
          <section className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 4</p>
              <h2 className="mt-2 font-heading text-2xl font-semibold">Preview</h2>
            </div>
            <article className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-border">
              {type === "image" && mediaUrl ? (
                <Image alt={`${title} preview`} className="aspect-[4/3] w-full object-cover" height={300} src={mediaUrl} width={400} unoptimized />
              ) : (
                <div className="grid aspect-video place-items-center bg-[#202522] px-5 text-center text-sm text-white/75">
                  {mediaUrl || "Video preview"}
                </div>
              )}
              <div className="p-5">
                <p className="text-xs text-muted">{businesses.find((business) => business.id === businessId)?.name ?? "Independent advertiser"}</p>
                <h3 className="mt-1 font-heading text-lg font-semibold">{title}</h3>
                {description ? <p className="mt-2 text-sm leading-6 text-muted">{description}</p> : null}
              </div>
            </article>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(3)}>Back</Button>
              <Button className="flex-1" onClick={() => setStep(5)}>Continue</Button>
            </div>
          </section>
        ) : null}

        {step === 5 ? (
          <section className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Step 5</p>
              <h2 className="mt-2 font-heading text-2xl font-semibold">Save or submit</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Saving keeps this advertisement private while you finish it. Submitting sends it to moderation before publication.
              </p>
            </div>
            {error ? (
              <p className="rounded-xl bg-[#fff0ed] px-3 py-2.5 text-sm text-[#9d382f]" role="alert">{error}</p>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button className="flex-1" disabled={pending} variant="outline" onClick={() => save(false)}>
                {pending ? "Saving…" : "Save draft"}
              </Button>
              <Button className="flex-1" disabled={pending} onClick={() => save(true)}>
                {pending ? "Submitting…" : "Submit for review"}
              </Button>
            </div>
          </section>
        ) : null}

        {error && step !== 5 ? (
          <p className="mt-4 rounded-xl bg-[#fff0ed] px-3 py-2.5 text-sm text-[#9d382f]" role="alert">{error}</p>
        ) : null}
      </div>
    </div>
  );
}
