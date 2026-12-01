import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { ResponsiveNavigation } from "@/components/ui/navigation";

export const metadata: Metadata = {
  title: "Create advertiser account | Marketly",
  description: "Create a Marketly advertiser account.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation advertiseHref="/register" links={[
        { href: "/", label: "Home" },
        { href: "/explore", label: "Explore" },
        { href: "/#categories", label: "Categories" },
      ]} loginHref="/login" />
      <main className="mx-auto grid min-h-[calc(100vh-68px)] max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
        <section className="mx-auto w-full max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Start advertising</p>
          <h1 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.05em]">Create your account</h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Use this account to publish and manage promotions. Browsing remains open to everyone.
          </p>
          <div className="mt-7">
            <AuthForm mode="register" />
          </div>
          <p className="mt-5 text-sm text-muted">
            Already registered?{" "}
            <Link className="font-semibold text-accent hover:underline" href="/login">
              Log in
            </Link>
          </p>
        </section>
        <section className="hidden min-h-[480px] flex-col justify-between rounded-3xl border border-border bg-white p-8 lg:flex">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">No account is needed to browse</p>
          <div>
            <h2 className="font-heading text-4xl font-semibold leading-tight tracking-[-0.06em]">
              Build a presence that feels considered.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted">
              Businesses, individuals, and creators can all publish with the right profile.
            </p>
          </div>
          <Link className="w-fit text-sm font-semibold text-accent hover:underline" href="/explore">
            Explore first
          </Link>
        </section>
      </main>
    </div>
  );
}
