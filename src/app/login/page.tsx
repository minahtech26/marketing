import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { ResponsiveNavigation } from "@/components/ui/navigation";

export const metadata: Metadata = {
  title: "Advertiser login | Marketly",
  description: "Log in to manage your advertisements on Marketly.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation advertiseHref="/register" links={[
        { href: "/", label: "Home" },
        { href: "/explore", label: "Explore" },
        { href: "/#categories", label: "Categories" },
      ]} loginHref="/login" />
      <main className="mx-auto grid min-h-[calc(100vh-68px)] max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
        <section className="hidden min-h-[480px] flex-col justify-between rounded-3xl bg-accent p-8 text-white lg:flex">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Marketly for advertisers</p>
          <div>
            <h1 className="font-heading text-5xl font-semibold leading-tight tracking-[-0.07em]">
              Put good work in front of the right people.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/75">
              Manage campaigns, track meaningful engagement, and keep your business profile up to date.
            </p>
          </div>
          <Link className="w-fit text-sm font-semibold text-white/80 hover:text-white" href="/explore">
            Continue exploring as a visitor
          </Link>
        </section>
        <section className="mx-auto w-full max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Welcome back</p>
          <h1 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.05em]">Log in to Marketly</h1>
          <div className="mt-7">
            <AuthForm mode="login" />
          </div>
          <p className="mt-5 text-sm text-muted">
            <Link className="font-semibold text-accent hover:underline" href="/forgot-password">
              Forgot password?
            </Link>
          </p>
          <p className="mt-3 text-sm text-muted">
            New to Marketly?{" "}
            <Link className="font-semibold text-accent hover:underline" href="/register">
              Create an account
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
