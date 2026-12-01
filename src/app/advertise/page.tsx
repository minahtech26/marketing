import Link from "next/link";
import { ResponsiveNavigation } from "@/components/ui/navigation";

const navigationLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/#categories", label: "Categories" },
  { href: "/explore?sort=trending", label: "Trending" },
];

export default function AdvertisePage() {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation activeHref="/advertise" advertiseHref="/register" links={navigationLinks} loginHref="/login" />
      <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">For brands and creators</p>
        <h1 className="mt-4 font-heading text-4xl font-semibold tracking-[-0.06em] sm:text-5xl">
          Your next audience is out there.
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-muted">
          Create an advertiser account, complete your profile, and manage your presence. Public browsing remains open without registration.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2f5b48]" href="/register">
            Create advertiser account
          </Link>
          <Link className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-white px-5 text-sm font-semibold hover:bg-[#f5f5f0]" href="/login">
            Log in
          </Link>
        </div>
      </main>
    </div>
  );
}
