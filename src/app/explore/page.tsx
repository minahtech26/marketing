import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Eye, Flame, Search, Sparkles } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicAdvertisements, getPublicCategories, type PublicAdvertisement, type PublicCategory, type PublicMediaFilter, type PublicSort } from "@/lib/advertisements/public";
import { ResponsiveNavigation } from "@/components/ui/navigation";
import { PublicAdvertisementCard } from "@/components/marketing/public-ad-card";
import { PublicDataError, PublicEmptyState } from "@/components/marketing/public-data-state";

export const metadata: Metadata = {
  title: "Explore advertisements | Marketly",
  description: "Search and explore approved advertisements from brands and businesses.",
};

type ExploreSearchParams = Promise<Record<string, string | string[] | undefined>>;

const navigationLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/#categories", label: "Categories" },
  { href: "/explore?sort=trending", label: "Trending" },
];

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function validPage(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, 100000) : 1;
}

function validSort(value: string): PublicSort {
  return ["trending", "most_viewed", "most_liked"].includes(value)
    ? (value as PublicSort)
    : "latest";
}

function validMedia(value: string): PublicMediaFilter | undefined {
  return value === "image" || value === "video" ? value : undefined;
}

function makePageHref(
  current: { q: string; category: string; sort: PublicSort; media?: PublicMediaFilter },
  page: number,
) {
  const params = new URLSearchParams();
  if (current.q) params.set("q", current.q);
  if (current.category) params.set("category", current.category);
  if (current.sort !== "latest") params.set("sort", current.sort);
  if (current.media) params.set("media", current.media);
  params.set("page", String(page));
  return `/explore?${params.toString()}`;
}

function PaginationLinks({
  current,
  page,
  totalPages,
}: {
  current: { q: string; category: string; sort: PublicSort; media?: PublicMediaFilter };
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const visiblePages = Array.from(
    { length: Math.min(totalPages, 7) },
    (_, index) => Math.max(1, Math.min(page - 3, totalPages - 6)) + index,
  );

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          className="rounded-xl border border-[#e5dcf5] bg-white px-4 py-2.5 text-sm font-bold text-[#5c3bb6] transition hover:bg-[#f0ebff]"
          href={makePageHref(current, page - 1)}
        >
          Previous
        </Link>
      ) : null}
      {visiblePages.map((number) => (
        <Link
          aria-current={number === page ? "page" : undefined}
          className={`grid size-10 place-items-center rounded-xl border text-sm font-bold transition ${number === page ? "border-[#7047eb] bg-[#7047eb] text-white shadow-md shadow-[#7047eb]/20" : "border-[#e5dcf5] bg-white hover:bg-[#f0ebff]"}`}
          href={makePageHref(current, number)}
          key={number}
        >
          {number}
        </Link>
      ))}
      {page < totalPages ? (
        <Link
          className="rounded-xl border border-[#e5dcf5] bg-white px-4 py-2.5 text-sm font-bold text-[#5c3bb6] transition hover:bg-[#f0ebff]"
          href={makePageHref(current, page + 1)}
        >
          Next
        </Link>
      ) : null}
    </nav>
  );
}

function ExploreHero({
  categories,
  spotlight,
  secondary,
}: {
  categories: PublicCategory[];
  spotlight: PublicAdvertisement | null;
  secondary: PublicAdvertisement | null;
}) {
  const image = spotlight?.media?.thumbnailUrl ?? spotlight?.media?.url ?? null;
  const secondaryImage = secondary?.media?.thumbnailUrl ?? secondary?.media?.url ?? null;

  return (
    <section className="relative isolate overflow-hidden bg-[#35216f] text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_76%_22%,rgba(112,71,235,0.82),transparent_37%),radial-gradient(ellipse_at_8%_100%,rgba(255,104,89,0.25),transparent_34%)]" />
      <div aria-hidden="true" className="hero-orbit absolute -right-36 -top-56 size-[540px] rounded-full border border-white/10 sm:size-[760px]" />
      <div aria-hidden="true" className="hero-orbit absolute -right-16 -top-36 size-[390px] rounded-full border border-white/10 sm:size-[600px]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:min-h-[470px] lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-14">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ded2ff]">
            <span className="size-1.5 rounded-full bg-[#36cfa1]" /> The public feed
          </p>
          <h1 className="mt-4 max-w-2xl font-heading text-4xl font-extrabold leading-[1.03] tracking-[-0.07em] sm:text-5xl lg:text-6xl">
            Explore what&apos;s
            <br className="hidden sm:block" /> worth discovering.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/70 sm:text-base sm:leading-7">
            Real campaigns, fresh ideas, and brands you haven&apos;t met yet. Find your next favorite in the feed.
          </p>
          <nav aria-label="Quick discovery links" className="mt-7 flex flex-wrap items-center gap-2">
            <Link className="group inline-flex items-center gap-2 rounded-full bg-[#ffcf7e] px-4 py-2.5 text-xs font-extrabold text-[#35216f] transition hover:-translate-y-0.5 hover:bg-[#ffb95a]" href="/explore?sort=trending">
              <Flame aria-hidden="true" size={15} /> Trending now <ArrowUpRight aria-hidden="true" size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link className="rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:-translate-y-0.5 hover:border-white/50 hover:bg-white/15" href="/explore?sort=most_viewed">
              Most viewed
            </Link>
            {categories.slice(0, 3).map((category) => (
              <Link
                className="rounded-full border border-white/20 px-3.5 py-2.5 text-xs font-semibold text-white/80 transition hover:-translate-y-0.5 hover:border-[#36cfa1] hover:bg-[#36cfa1]/15 hover:text-white"
                href={`/explore?category=${encodeURIComponent(category.slug)}`}
                key={category.id}
              >
                {category.name}
              </Link>
            ))}
          </nav>
          <Link className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-white/60 transition-colors hover:text-white" href="#discovery-filters">
            Fine-tune your search <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>

        <div className="relative mx-auto min-h-[300px] w-full max-w-[500px] sm:min-h-[370px]">
          <div aria-hidden="true" className="absolute left-[13%] top-[7%] size-[74%] rounded-[36%_64%_54%_46%/45%_39%_61%_55%] bg-gradient-to-br from-[#7047eb] via-[#8753e8] to-[#c36bd2] shadow-[0_35px_80px_-40px_rgba(9,3,33,0.7)]" />
          <div aria-hidden="true" className="absolute left-[25%] top-[20%] size-[52%] rounded-[48%_52%_62%_38%/50%_39%_61%_50%] bg-gradient-to-br from-[#ffcf7e] to-[#ff6859] opacity-90 mix-blend-screen" />
          {spotlight ? (
            <Link
              className="hero-float group absolute left-[14%] top-[14%] z-10 w-[65%] overflow-hidden rounded-[22px] border-[5px] border-white bg-white text-[#20202a] shadow-[0_28px_70px_-24px_rgba(9,3,33,0.65)] transition duration-300 hover:-translate-y-2 hover:rotate-1 hover:shadow-[0_35px_80px_-24px_rgba(9,3,33,0.75)]"
              href={`/advertisements/${encodeURIComponent(spotlight.slug)}`}
            >
              <div
                className="relative aspect-[1.2] overflow-hidden bg-gradient-to-br from-[#ffdbb0] via-[#ffc5a4] to-[#e9d8ff] bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.03]"
                style={image ? { backgroundImage: `url("${image.replaceAll('"', "%22")}")` } : undefined}
              >
                {!image ? <span className="absolute inset-0 grid place-items-center px-4 text-center font-heading text-3xl font-black tracking-tight text-[#7047eb]/40">{spotlight.business.name}</span> : null}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#7047eb] shadow-sm">
                  <Sparkles aria-hidden="true" size={12} /> {spotlight.isSponsored ? "Sponsored" : "In the feed"}
                </span>
              </div>
              <div className="p-3.5">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#8b7daf]">{spotlight.business.name}</p>
                <p className="mt-1 line-clamp-1 font-heading text-sm font-extrabold tracking-tight">{spotlight.title}</p>
                <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-[#777482]">
                  <span>{spotlight.category?.name ?? "Promotion"}</span>
                  <span className="inline-flex items-center gap-1"><Eye aria-hidden="true" size={12} /> {spotlight.views.toLocaleString()}</span>
                </div>
              </div>
            </Link>
          ) : (
            <div className="hero-float absolute left-[14%] top-[17%] z-10 w-[65%] rounded-[22px] border-[5px] border-white bg-white p-5 text-[#20202a] shadow-[0_28px_70px_-24px_rgba(9,3,33,0.65)] sm:p-7">
              <Sparkles aria-hidden="true" className="text-[#ff6859]" size={28} />
              <p className="mt-4 font-heading text-2xl font-extrabold leading-tight tracking-[-0.05em]">Fresh finds start with a little curiosity.</p>
              <p className="mt-2 text-xs leading-5 text-[#777482]">Explore a category or browse the full feed to see what&apos;s new.</p>
            </div>
          )}
          {secondary ? (
            <Link
              className="hero-float-delayed group absolute bottom-[7%] right-[0%] z-20 w-[46%] overflow-hidden rounded-[18px] border-4 border-white bg-white text-[#20202a] shadow-[0_20px_55px_-25px_rgba(9,3,33,0.6)] transition duration-300 hover:-translate-y-2 hover:-rotate-2"
              href={`/advertisements/${encodeURIComponent(secondary.slug)}`}
            >
              <div
                className="aspect-[1.25] bg-gradient-to-br from-[#d8fff0] to-[#a5e9d4] bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={secondaryImage ? { backgroundImage: `url("${secondaryImage.replaceAll('"', "%22")}")` } : undefined}
              />
              <div className="p-2.5">
                <p className="truncate text-[9px] font-bold uppercase tracking-[0.1em] text-[#278d70]">{secondary.business.name}</p>
                <p className="mt-1 line-clamp-1 text-[11px] font-extrabold">{secondary.title}</p>
              </div>
            </Link>
          ) : null}
          <span className="hero-float absolute right-[1%] top-[5%] z-20 inline-flex rotate-6 items-center gap-2 rounded-full bg-[#36cfa1] px-3.5 py-2 text-[10px] font-extrabold text-[#173c35] shadow-lg sm:text-xs">
            <Sparkles aria-hidden="true" size={13} /> Made for discovery
          </span>
          <span className="hero-float-delayed absolute bottom-[9%] left-[0%] z-20 -rotate-6 rounded-full bg-[#ffcf7e] px-3.5 py-2 text-[10px] font-extrabold text-[#512c67] shadow-lg sm:text-xs">
            Meet your next favorite
          </span>
        </div>
      </div>
    </section>
  );
}

async function ExploreResults({ searchParams }: { searchParams: ExploreSearchParams }) {
  await connection();
  const params = await searchParams;
  const filters = {
    q: firstValue(params.q).slice(0, 100),
    category: firstValue(params.category).slice(0, 80),
    sort: validSort(firstValue(params.sort)),
    media: validMedia(firstValue(params.media)),
  };
  const requestedPage = validPage(firstValue(params.page));
  const [advertisements, categories] = await Promise.all([
    getPublicAdvertisements({
      category: filters.category || undefined,
      media: filters.media,
      page: requestedPage,
      query: filters.q,
      sort: filters.sort,
    }),
    getPublicCategories(),
  ]);
  const totalPages = advertisements.error
    ? 0
    : Math.ceil(advertisements.total / 12);
  const page = totalPages ? Math.min(requestedPage, totalPages) : 1;
  const currentFilters = {
    q: filters.q,
    category: filters.category,
    sort: filters.sort,
    media: filters.media,
  };
  const spotlight = advertisements.data?.[0] ?? null;
  const secondary = advertisements.data?.find((item) => item.id !== spotlight?.id) ?? null;

  return (
    <>
      <ExploreHero categories={categories.data ?? []} secondary={secondary} spotlight={spotlight} />
      <section className="scroll-mt-24 border-b border-[#e9e3f2] bg-[#fff8ef]" id="discovery-filters">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8b7daf]">Make it yours</p>
              <h2 className="mt-1 font-heading text-xl font-extrabold tracking-[-0.04em] text-[#35216f] sm:text-2xl">Find just what you&apos;re looking for</h2>
            </div>
            <p className="hidden text-xs font-medium text-[#777482] sm:block">Search, sort, and narrow the feed.</p>
          </div>
          <form action="/explore" className="mt-5 grid grid-cols-2 gap-3 rounded-[22px] border border-[#e9e3f2] bg-white p-3 shadow-[0_15px_45px_-35px_rgba(53,33,111,0.38)] sm:grid-cols-4 sm:p-4 lg:grid-cols-[minmax(280px,1.65fr)_minmax(190px,1.1fr)_minmax(155px,0.9fr)_minmax(145px,0.8fr)]">
            <label className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-4 lg:col-span-1">
              <span className="pl-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#81769a]">Find something good</span>
              <span className="flex min-w-0 gap-2">
                <span className="relative min-w-0 flex-1">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8b7daf]" size={17} />
                  <input
                    className="min-h-12 w-full rounded-xl border border-[#e9e3f2] bg-[#fffdfa] pl-10 pr-3.5 text-sm text-foreground outline-none placeholder:text-[#9893a3] transition focus:border-[#7047eb] focus:ring-2 focus:ring-[#7047eb]/10"
                    defaultValue={filters.q}
                    id="explore-search"
                    name="q"
                    placeholder="Brand, product, or idea"
                    type="search"
                  />
                </span>
                <button aria-label="Search advertisements" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047eb] to-[#5231bf] px-4 text-sm font-extrabold text-white shadow-sm shadow-[#7047eb]/20 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#7047eb]/25 sm:px-5" type="submit">
                  <Search aria-hidden="true" className="sm:hidden" size={17} />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </span>
            </label>
            <label className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
              <span className="pl-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#81769a]">Category</span>
              <select
                className="min-h-12 w-full rounded-xl border border-[#e9e3f2] bg-[#faf8ff] px-3.5 text-sm font-semibold text-[#35216f] outline-none transition focus:border-[#7047eb] focus:ring-2 focus:ring-[#7047eb]/10"
                defaultValue={filters.category}
                id="explore-category"
                name="category"
              >
                <option value="">All categories</option>
                {categories.data?.map((category) => (
                  <option key={category.id} value={category.slug}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="pl-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#81769a]">Sort by</span>
              <select
                className="min-h-12 w-full rounded-xl border border-[#e9e3f2] bg-[#faf8ff] px-3 text-sm font-semibold text-[#35216f] outline-none transition focus:border-[#7047eb] focus:ring-2 focus:ring-[#7047eb]/10"
                defaultValue={filters.sort}
                id="explore-sort"
                name="sort"
              >
                <option value="latest">Latest</option>
                <option value="trending">Trending</option>
                <option value="most_viewed">Most viewed</option>
                <option value="most_liked">Most liked</option>
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="pl-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#81769a]">Show me</span>
              <select
                className="min-h-12 w-full rounded-xl border border-[#e9e3f2] bg-[#faf8ff] px-3 text-sm font-semibold text-[#35216f] outline-none transition focus:border-[#7047eb] focus:ring-2 focus:ring-[#7047eb]/10"
                defaultValue={filters.media ?? ""}
                id="explore-media"
                name="media"
              >
                <option value="">All media</option>
                <option value="image">Images</option>
                <option value="video">Videos</option>
              </select>
            </label>
          </form>
        </div>
      </section>

      <main className="mx-auto min-h-[50vh] max-w-7xl px-4 py-9 sm:px-6 sm:py-11 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            {advertisements.error
              ? "Advertisements unavailable"
              : <><strong className="font-heading text-lg font-extrabold text-[#35216f]">{advertisements.total.toLocaleString()}</strong> {advertisements.total === 1 ? "advertisement" : "advertisements"} to explore</>}
          </p>
          <Link className="rounded-full px-3 py-2 text-xs font-bold text-[#7047eb] transition hover:bg-[#f0ebff]" href="/explore">
            Clear filters
          </Link>
        </div>
        {categories.error !== null ? <PublicDataError message={categories.error} /> : null}
        {advertisements.error !== null ? (
          <PublicDataError message={advertisements.error} />
        ) : advertisements.data && advertisements.data.length ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {advertisements.data.map((advertisement) => (
                <PublicAdvertisementCard advertisement={advertisement} key={advertisement.id} />
              ))}
            </div>
            <PaginationLinks current={currentFilters} page={page} totalPages={totalPages} />
          </>
        ) : (
          <PublicEmptyState
            description={filters.q || filters.category || filters.media
              ? "Try changing the search or filters to find more advertisements."
              : "Approved advertisements will show here as businesses publish them."}
            title={filters.q || filters.category || filters.media ? "No matching advertisements" : "No advertisements yet"}
          />
        )}
      </main>
    </>
  );
}

function ExploreSkeleton() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8" aria-label="Loading explore page" role="status">
      <div className="h-10 w-72 animate-pulse rounded-lg bg-[#e9e8e1]" />
      <div className="h-14 animate-pulse rounded-2xl bg-[#e9e8e1]" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="aspect-[4/5] animate-pulse rounded-2xl bg-[#e9e8e1]" key={index} />
        ))}
      </div>
    </main>
  );
}

export default function ExplorePage({ searchParams }: { searchParams: ExploreSearchParams }) {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation activeHref="/explore" advertiseHref="/register" links={navigationLinks} loginHref="/login" />
      <Suspense fallback={<ExploreSkeleton />}>
        <ExploreResults searchParams={searchParams} />
      </Suspense>
      <footer className="border-t border-[#e9e3f2] bg-white px-4 py-7 text-center text-xs text-muted">
        <span className="font-heading font-extrabold text-[#35216f]">Marketly</span> — Discover brands and offers worth your attention.
      </footer>
    </div>
  );
}
