import {
  Armchair,
  BookOpen,
  CalendarDays,
  Cpu,
  HeartPulse,
  Plane,
  Shapes,
  Shirt,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  ArrowDown,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { getPublicAdvertisements, getPublicCategories, type PublicAdvertisement, type PublicCategory } from "@/lib/advertisements/public";
import { CategoryCard } from "@/components/ui/category-card";
import { ResponsiveNavigation } from "@/components/ui/navigation";
import { PublicAdvertisementCard } from "./public-ad-card";
import { AdvertisementGridSkeleton, PublicDataError, PublicEmptyState } from "./public-data-state";

const navigationLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/#categories", label: "Categories" },
  { href: "/explore?sort=trending", label: "Trending" },
];

const categoryIcons: Record<string, typeof Cpu> = {
  technology: Cpu,
  education: BookOpen,
  fashion: Shirt,
  food: UtensilsCrossed,
  "real-estate": Store,
  healthcare: HeartPulse,
  "interior-design": Armchair,
  travel: Plane,
  "e-commerce": ShoppingBag,
  "local-businesses": Store,
  events: CalendarDays,
  other: Shapes,
};
const categoryTones = ["violet", "coral", "orange", "mint", "indigo", "lavender"] as const;

function SectionHeading({ description, href, linkLabel, title }: {
  description: string;
  href?: string;
  linkLabel?: string;
  title: string;
}) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#927dbb]">The discovery edit</p>
        <h2 className="font-heading text-3xl font-extrabold tracking-[-0.06em] sm:text-4xl">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
      </div>
      {href && linkLabel ? (
        <Link className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ded4f4] bg-white px-4 py-2.5 text-xs font-bold text-[#5e3ac2] transition hover:border-[#7047eb] hover:bg-[#f0ebff]" href={href}>
          {linkLabel} <ArrowUpRight aria-hidden="true" size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      ) : null}
    </div>
  );
}

function AdvertisementShelf({
  advertisements,
  description,
  error,
  title,
}: {
  advertisements: Awaited<ReturnType<typeof getPublicAdvertisements>>;
  description: string;
  error?: string | null;
  title: string;
}) {
  return (
    <section className="py-12 sm:py-14">
      <SectionHeading description={description} title={title} />
      {error || advertisements.error !== null ? (
        <PublicDataError message={error ?? advertisements.error ?? "Advertisements could not be loaded."} />
      ) : advertisements.data && advertisements.data.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {advertisements.data.map((advertisement) => (
            <PublicAdvertisementCard advertisement={advertisement} key={advertisement.id} />
          ))}
        </div>
      ) : (
        <PublicEmptyState />
      )}
    </section>
  );
}

function CategorySection({ result }: { result: Awaited<ReturnType<typeof getPublicCategories>> }) {
  return (
    <section className="scroll-mt-24 py-12 sm:py-16" id="categories">
      <SectionHeading
        description="Browse by the things you're curious about."
        href="/explore"
        linkLabel="Explore all"
        title="Find your corner"
      />
      {result.error !== null ? (
        <PublicDataError message={result.error} />
      ) : result.data && result.data.length ? (
        <ul aria-label="Browse advertisement categories" className="category-scroller flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
          {result.data.map((category, index) => (
            <li className="w-[158px] flex-none snap-start sm:w-[190px] lg:w-[205px]" key={category.id}>
              <CategoryTile category={category} tone={categoryTones[index % categoryTones.length]} />
            </li>
          ))}
        </ul>
      ) : (
        <PublicEmptyState
          description="Categories will appear here as soon as they're available."
          title="Categories are being prepared"
        />
      )}
    </section>
  );
}

function CategoryTile({ category, tone }: { category: PublicCategory; tone: (typeof categoryTones)[number] }) {
  const Icon = categoryIcons[category.slug] ?? Shapes;
  return (
    <CategoryCard
      href={`/explore?category=${encodeURIComponent(category.slug)}`}
      icon={<Icon aria-hidden="true" size={19} />}
      name={category.name}
      tone={tone}
    />
  );
}

async function HomeSections() {
  await connection();
  const [featured, trending, latest, categories] = await Promise.all([
    getPublicAdvertisements({ featured: true, pageSize: 4 }),
    getPublicAdvertisements({ pageSize: 4, sort: "trending" }),
    getPublicAdvertisements({ pageSize: 8 }),
    getPublicCategories(),
  ]);

  const spotlight = featured.data?.[0] ?? latest.data?.[0] ?? null;
  const sideSpotlight = trending.data?.find((item) => item.id !== spotlight?.id) ?? null;

  return (
    <>
      <HomeHero spotlight={spotlight} sideSpotlight={sideSpotlight} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CategorySection result={categories} />
        <AdvertisementShelf
          advertisements={featured}
          description="Big ideas, fresh launches, and standout campaigns."
          title="In the spotlight"
        />
        <AdvertisementShelf
          advertisements={trending}
          description="The promotions people are stopping to explore."
          title="Making a little noise"
        />
        <AdvertiseCallout />
        <AdvertisementShelf
          advertisements={latest}
          description="The newest approved campaigns, straight from the source."
          title="Fresh off the feed"
        />
      </div>
    </>
  );
}

function HomeHero({
  spotlight,
  sideSpotlight,
}: {
  spotlight: PublicAdvertisement | null;
  sideSpotlight: PublicAdvertisement | null;
}) {
  const image = spotlight?.media?.thumbnailUrl ?? spotlight?.media?.url ?? null;
  const sideImage = sideSpotlight?.media?.thumbnailUrl ?? sideSpotlight?.media?.url ?? null;
  return (
    <section className="relative isolate overflow-hidden bg-[#f0ebff]">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_5%,rgba(255,170,69,0.27),transparent_30%),radial-gradient(ellipse_at_88%_76%,rgba(54,207,161,0.2),transparent_25%)]" />
      <div aria-hidden="true" className="hero-orbit absolute -right-36 -top-56 size-[540px] rounded-full border border-[#7047eb]/10 sm:size-[760px]" />
      <div aria-hidden="true" className="hero-orbit absolute -right-16 -top-36 size-[390px] rounded-full border border-[#7047eb]/10 sm:size-[600px]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:min-h-[590px] lg:grid-cols-[1.03fr_0.97fr] lg:px-8 lg:py-20">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#ded4f4] bg-white/80 px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#5c3bb6] shadow-sm backdrop-blur">
            <Sparkles aria-hidden="true" size={14} className="text-[#ff6859]" />
            A more interesting kind of feed
          </div>
          <h1 className="max-w-[660px] font-heading text-[clamp(2.8rem,6.6vw,5.7rem)] font-extrabold leading-[0.99] tracking-[-0.075em]">
            Discover brands.
            <br />
            Explore what&apos;s
            <br />
            <span className="gradient-text">worth your attention.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#625d70] sm:text-lg sm:leading-8">
            Explore exciting brands, discover products, find exclusive promotions, and connect with businesses around you.
          </p>
          <form action="/explore" className="mt-8 flex max-w-[610px] flex-col gap-2 rounded-[18px] border border-white bg-white p-2 shadow-[0_16px_50px_-25px_rgba(53,33,111,0.35)] sm:flex-row">
            <label className="sr-only" htmlFor="homepage-search">Search advertisements</label>
            <input
              className="min-h-12 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-sm outline-none placeholder:text-[#9893a3] focus-visible:outline-[#7047eb]"
              id="homepage-search"
              name="q"
              placeholder="Search a brand, product, or idea"
              type="search"
            />
            <button className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047eb] to-[#5231bf] px-5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#7047eb]/25" type="submit">
              Explore advertisements <ArrowUpRight aria-hidden="true" size={17} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </form>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link className="inline-flex items-center gap-2 text-sm font-extrabold text-[#35216f] transition-colors hover:text-[#7047eb]" href="/register">
              Advertise your business <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
            <span className="h-4 w-px bg-[#d8cfee]" />
            <span className="text-xs font-medium text-[#777482]">Explore freely. No account needed.</span>
          </div>
        </div>

        <div className="relative mx-auto min-h-[350px] w-full max-w-[540px] sm:min-h-[440px]">
          <div aria-hidden="true" className="absolute left-[12%] top-[10%] size-[78%] rounded-[36%_64%_54%_46%/45%_39%_61%_55%] bg-gradient-to-br from-[#7047eb] via-[#8753e8] to-[#c36bd2] shadow-[0_35px_80px_-40px_rgba(53,33,111,0.55)]" />
          <div aria-hidden="true" className="absolute left-[21%] top-[20%] size-[62%] rounded-[48%_52%_62%_38%/50%_39%_61%_50%] bg-gradient-to-br from-[#ffcf7e] to-[#ff6859] opacity-90 mix-blend-screen" />
          {spotlight ? (
            <Link
              className="hero-float absolute left-[14%] top-[18%] z-10 w-[64%] overflow-hidden rounded-[22px] border-[5px] border-white bg-white shadow-[0_28px_70px_-24px_rgba(35,21,76,0.55)] transition-transform hover:scale-[1.025]"
              href={`/advertisements/${encodeURIComponent(spotlight.slug)}`}
            >
              <div
                className="relative aspect-[1.18] overflow-hidden bg-gradient-to-br from-[#ffdbb0] via-[#ffc5a4] to-[#e9d8ff] bg-cover bg-center"
                style={image ? { backgroundImage: `url("${image.replaceAll('"', "%22")}")` } : undefined}
              >
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#7047eb]">
                  {spotlight.isSponsored ? "Sponsored" : "In the spotlight"}
                </span>
                {!image ? <span className="absolute inset-0 grid place-items-center font-heading text-4xl font-black tracking-tighter text-[#7047eb]/30">{spotlight.business.name}</span> : null}
              </div>
              <div className="p-3.5">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#9a87c9]">{spotlight.business.name}</p>
                <p className="mt-1 line-clamp-1 font-heading text-sm font-extrabold tracking-tight">{spotlight.title}</p>
                <p className="mt-1 text-[10px] font-medium text-muted">{spotlight.category?.name ?? "Featured promotion"}</p>
              </div>
            </Link>
          ) : (
            <div className="hero-float absolute left-[14%] top-[20%] z-10 w-[64%] rounded-[22px] border-[5px] border-white bg-white p-6 shadow-[0_28px_70px_-24px_rgba(35,21,76,0.55)]">
              <Sparkles aria-hidden="true" size={28} className="text-[#ff6859]" />
              <p className="mt-4 font-heading text-2xl font-extrabold leading-tight tracking-[-0.05em]">The next thing you love is out there.</p>
              <p className="mt-2 text-xs leading-5 text-muted">Fresh campaigns will show up here as businesses publish.</p>
            </div>
          )}
          {sideSpotlight ? (
            <Link
              className="hero-float-delayed absolute bottom-[8%] right-[0%] z-20 w-[47%] overflow-hidden rounded-[19px] border-4 border-white bg-white shadow-[0_20px_55px_-25px_rgba(35,21,76,0.5)] transition-transform hover:scale-[1.03]"
              href={`/advertisements/${encodeURIComponent(sideSpotlight.slug)}`}
            >
              <div
                className="aspect-[1.25] bg-gradient-to-br from-[#d8fff0] to-[#a5e9d4] bg-cover bg-center"
                style={sideImage ? { backgroundImage: `url("${sideImage.replaceAll('"', "%22")}")` } : undefined}
              />
              <div className="p-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#278d70]">{sideSpotlight.business.name}</p>
                <p className="mt-1 line-clamp-1 text-xs font-extrabold">{sideSpotlight.title}</p>
              </div>
            </Link>
          ) : null}
          <span className="hero-float absolute right-[2%] top-[10%] z-20 inline-flex rotate-6 items-center gap-2 rounded-full bg-[#ffcf7e] px-4 py-2.5 text-xs font-extrabold text-[#512c67] shadow-lg shadow-[#a04c9b]/15">
            <Sparkles aria-hidden="true" size={14} /> Good stuff, found
          </span>
          <span className="hero-float-delayed absolute bottom-[10%] left-[0%] z-20 inline-flex -rotate-6 items-center gap-2 rounded-full bg-[#36cfa1] px-4 py-2.5 text-xs font-extrabold text-[#173c35] shadow-lg shadow-[#278d70]/20">
            <ArrowDown aria-hidden="true" size={14} /> Scroll into something new
          </span>
        </div>
      </div>
    </section>
  );
}

function AdvertiseCallout() {
  return (
    <section className="relative my-10 overflow-hidden rounded-[28px] bg-[#35216f] px-6 py-10 text-white sm:my-14 sm:px-10 sm:py-12 lg:px-14">
      <div aria-hidden="true" className="absolute -right-10 -top-36 size-80 rounded-full bg-[#7047eb] blur-3xl opacity-60" />
      <div aria-hidden="true" className="absolute -bottom-40 right-[25%] size-72 rounded-full bg-[#ff6859] blur-3xl opacity-30" />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
        <div className="max-w-2xl">
          <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#c8b7ff]">For businesses with a story</p>
          <h2 className="font-heading text-3xl font-extrabold leading-tight tracking-[-0.06em] sm:text-4xl">Your brand deserves to be seen.</h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
            Reach new audiences, showcase what you do, and meet people who are ready to discover something new.
          </p>
        </div>
        <Link className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ffcf7e] px-5 text-sm font-extrabold text-[#35216f] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#ffb95a]" href="/register">
          Start advertising <ArrowUpRight aria-hidden="true" size={17} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
      <span aria-hidden="true" className="absolute right-8 top-8 hidden size-14 rotate-12 rounded-2xl border border-white/20 sm:block" />
    </section>
  );
}

export function HomePage() {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation
        activeHref="/"
        advertiseHref="/register"
        links={navigationLinks}
        loginHref="/login"
      />
      <main>
        <Suspense fallback={<HomeSectionsSkeleton />}>
          <HomeSections />
        </Suspense>
      </main>
      <footer className="border-t border-[#e9e3f2] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-7 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span className="font-heading text-sm font-extrabold tracking-tight text-[#35216f]">Marketly</span>
          <span>Discover brands and offers worth your attention.</span>
          <Link className="font-bold text-[#7047eb] hover:underline" href="/explore">Explore the feed</Link>
        </div>
      </footer>
    </div>
  );
}

function HomeSectionsSkeleton() {
  return (
    <div aria-label="Loading advertisements" className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8" role="status">
      <AdvertisementGridSkeleton />
      <AdvertisementGridSkeleton />
    </div>
  );
}
