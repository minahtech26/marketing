import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Eye, Heart, ArrowUpRight } from "lucide-react";
import { getSocialEmbedUrl } from "@/components/marketing/public-ad-card";
import { PublicAdvertisementCard } from "@/components/marketing/public-ad-card";
import { PublicDataError, PublicEmptyState } from "@/components/marketing/public-data-state";
import { ProfileAvatar } from "@/components/ui/feedback";
import { ResponsiveNavigation } from "@/components/ui/navigation";
import { ShareButton } from "@/components/ui/share-button";
import { AdvertisementViewTracker, AnonymousLikeButton } from "@/components/marketing/anonymous-interactions";
import { TrackedCtaLink } from "@/components/marketing/tracked-cta-link";
import {
  getPublicAdvertisementBySlug,
  getPublicAdvertisements,
} from "@/lib/advertisements/public";

const navigationLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/#categories", label: "Categories" },
  { href: "/explore?sort=trending", label: "Trending" },
];

export async function generateMetadata({
  params,
}: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicAdvertisementBySlug(slug);
  const advertisement = result.data;
  if (result.error !== null || !advertisement) {
    return {
      title: "Advertisement | Marketly",
      description: "Explore promotions from brands and businesses on Marketly.",
    };
  }

  const description =
    advertisement.description.slice(0, 155) ||
    `Discover ${advertisement.title} from ${advertisement.business.name} on Marketly.`;
  const image = advertisement.media?.thumbnailUrl ?? advertisement.media?.url;

  return {
    title: `${advertisement.title} | Marketly`,
    description,
    openGraph: {
      title: advertisement.title,
      description,
      type: "article",
      ...(image ? { images: [{ url: image, alt: advertisement.title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: advertisement.title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    ...(getCanonicalUrl(slug) ? { alternates: { canonical: getCanonicalUrl(slug) as string } } : {}),
  };
}

function AdvertisementDetailSkeleton() {
  return (
    <main aria-label="Loading advertisement" className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8" role="status">
      <div className="aspect-video animate-pulse rounded-3xl bg-[#e9e8e1]" />
      <div className="h-8 w-2/3 animate-pulse rounded bg-[#e9e8e1]" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-[#e9e8e1]" />
    </main>
  );
}

async function AdvertisementDetail({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const result = await getPublicAdvertisementBySlug(slug);

  if (result.error !== null) {
    return (
      <main className="mx-auto min-h-[50vh] max-w-3xl px-4 py-16 sm:px-6">
        <PublicDataError message={result.error} />
        <Link className="mt-6 inline-block text-sm font-semibold text-accent hover:underline" href="/explore">
          Return to explore
        </Link>
      </main>
    );
  }

  const advertisement = result.data;
  if (!advertisement) notFound();

  const related = advertisement.category
    ? await getPublicAdvertisements({ category: advertisement.category.slug, pageSize: 4 })
    : null;
  const relatedAdvertisements =
    related && related.error === null
      ? related.data.filter((item) => item.id !== advertisement.id).slice(0, 3)
      : [];
  const mediaUrl = advertisement.media?.url || null;
  const embedUrl = getSocialEmbedUrl(advertisement.type, mediaUrl);
  const whatsappDigits = advertisement.business.whatsappNumber?.replace(/\D/g, "") ?? "";
  const whatsappUrl = /^[1-9]\d{6,14}$/.test(whatsappDigits)
    ? `https://wa.me/${whatsappDigits}`
    : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: advertisement.title,
            description: advertisement.description || undefined,
            url: getCanonicalUrl(advertisement.slug),
            datePublished: advertisement.publishedAt || undefined,
            creator: {
              "@type": "Organization",
              name: advertisement.business.name,
            },
            image:
              advertisement.media?.thumbnailUrl ??
              advertisement.media?.url ??
              undefined,
          }),
        }}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-muted">
          <Link className="hover:text-accent" href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link className="hover:text-accent" href="/explore">Explore</Link>
          {advertisement.category ? (
            <>
              <span aria-hidden="true">/</span>
              <Link className="hover:text-accent" href={`/explore?category=${encodeURIComponent(advertisement.category.slug)}`}>
                {advertisement.category.name}
              </Link>
            </>
          ) : null}
        </nav>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)] lg:gap-12">
          <div className="overflow-hidden rounded-3xl border border-border bg-white">
            <AdvertisementViewTracker advertisementId={advertisement.id}>
            {advertisement.type === "image" ? (
              mediaUrl ? (
                <div
                  aria-label={`${advertisement.title} advertisement`}
                  className="aspect-[4/3] bg-[#edf0e9] bg-contain bg-center bg-no-repeat sm:aspect-video"
                  role="img"
                  style={{ backgroundImage: `url("${mediaUrl.replaceAll('"', "%22")}")` }}
                />
              ) : (
                <div className="grid aspect-video place-items-center text-sm text-muted">
                  This advertisement has no available image.
                </div>
              )
            ) : embedUrl ? (
              <div className="relative aspect-video bg-[#202522]">
                <iframe
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  className="absolute inset-0 size-full"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  src={embedUrl}
                  title={`${advertisement.title} video`}
                />
              </div>
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-[#202522] px-5 text-center text-white">
                <p className="text-sm text-white/75">This video can&apos;t be embedded here.</p>
                {mediaUrl ? (
                  <a
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white underline underline-offset-4"
                    href={mediaUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Watch on the original platform <ArrowUpRight aria-hidden="true" size={16} />
                  </a>
                ) : null}
              </div>
            )}
            </AdvertisementViewTracker>
          </div>

          <aside className="lg:sticky lg:top-8">
            <div className="flex flex-wrap items-center gap-2">
              {advertisement.category ? (
                <Link
                  className="rounded-full bg-[#edf2ed] px-3 py-1.5 text-xs font-semibold text-accent"
                  href={`/explore?category=${encodeURIComponent(advertisement.category.slug)}`}
                >
                  {advertisement.category.name}
                </Link>
              ) : null}
              {advertisement.isFeatured ? (
                <span className="rounded-full bg-[#f8e6d3] px-3 py-1.5 text-xs font-semibold text-[#805c39]">
                  {advertisement.isSponsored ? "Sponsored" : "Featured"}
                </span>
              ) : null}
            </div>
            <h1 className="mt-4 font-heading text-3xl font-semibold leading-tight tracking-[-0.05em] sm:text-4xl">
              {advertisement.title}
            </h1>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted">
              {advertisement.description || "Discover this promotion from the advertiser."}
            </p>

            <div className="mt-6 flex items-center gap-3 border-y border-border py-5">
              <ProfileAvatar alt={`${advertisement.business.name} profile`} name={advertisement.business.name} size={44} src={advertisement.business.logoUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-sm font-semibold">{advertisement.business.name}</p>
                {advertisement.business.websiteUrl ? (
                  <a
                    className="mt-0.5 block truncate text-xs text-muted hover:text-accent"
                    href={advertisement.business.websiteUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {new URL(advertisement.business.websiteUrl).hostname}
                  </a>
                ) : null}
              </div>
              <ShareButton advertisementId={advertisement.id} title={advertisement.title} url={`/advertisements/${encodeURIComponent(advertisement.slug)}`} />
            </div>

            <div className="mt-5 flex flex-wrap gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Eye aria-hidden="true" size={15} /> {advertisement.views.toLocaleString()} views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart aria-hidden="true" size={15} /> {advertisement.likes.toLocaleString()} likes
              </span>
              {advertisement.publishedAt ? (
                <time className="inline-flex items-center gap-1.5" dateTime={advertisement.publishedAt}>
                  <CalendarDays aria-hidden="true" size={15} />
                  {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(advertisement.publishedAt))}
                </time>
              ) : null}
            </div>
            <div className="mt-5">
              <AnonymousLikeButton
                advertisementId={advertisement.id}
                initialCount={advertisement.likes}
                title={advertisement.title}
              />
            </div>

            <div className="mt-7 flex flex-col gap-3">
              {advertisement.destinationUrl ? (
                <TrackedCtaLink
                  advertisementId={advertisement.id}
                  eventType="website"
                  href={advertisement.destinationUrl}
                  label="Visit website"
                  variant="primary"
                />
              ) : null}
              {whatsappUrl ? (
                <TrackedCtaLink
                  advertisementId={advertisement.id}
                  eventType="whatsapp"
                  href={whatsappUrl}
                  label="Contact on WhatsApp"
                  variant="secondary"
                />
              ) : null}
              {!advertisement.destinationUrl && !whatsappUrl ? (
                <p className="rounded-xl bg-[#f5f5f0] px-4 py-3 text-center text-xs text-muted">
                  No external contact link was provided for this advertisement.
                </p>
              ) : null}
            </div>
          </aside>
        </div>
      </main>

      <section className="border-t border-border bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="mb-6 font-heading text-2xl font-semibold tracking-tight">You might also like</h2>
          {related?.error ? (
            <PublicDataError message={related.error} />
          ) : relatedAdvertisements.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedAdvertisements.map((item) => (
                <PublicAdvertisementCard advertisement={item} key={item.id} />
              ))}
            </div>
          ) : (
            <PublicEmptyState
              description="More related promotions will appear as they are approved."
              title="No related advertisements yet"
            />
          )}
        </div>
      </section>
    </>
  );
}

export default async function AdvertisementPage({
  params,
}: { params: Promise<{ slug: string }> }) {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation advertiseHref="/register" links={navigationLinks} loginHref="/login" />
      <Suspense fallback={<AdvertisementDetailSkeleton />}>
        <AdvertisementDetail params={params} />
      </Suspense>
      <footer className="border-t border-border bg-white px-4 py-6 text-center text-xs text-muted">
        Marketly — Discover brands and offers worth your attention.
      </footer>
    </div>
  );
}

function getCanonicalUrl(slug: string): string | null {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return null;

  try {
    const base = new URL(siteUrl);
    if (base.protocol !== "https:" && base.protocol !== "http:") return null;
    return new URL(`/advertisements/${encodeURIComponent(slug)}`, base).toString();
  } catch {
    return null;
  }
}
