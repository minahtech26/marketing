import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { ResponsiveNavigation } from "@/components/ui/navigation";

export const metadata: Metadata = {
  title: "Reset password | Marketly",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen">
      <ResponsiveNavigation advertiseHref="/register" links={[
        { href: "/", label: "Home" },
        { href: "/explore", label: "Explore" },
      ]} loginHref="/login" />
      <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Account recovery</p>
        <h1 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.05em]">Reset your password</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Enter your account email and we&apos;ll send a secure reset link.
        </p>
        <div className="mt-7">
          <AuthForm mode="forgot" />
        </div>
        <Link className="mt-5 inline-block text-sm font-semibold text-accent hover:underline" href="/login">
          Return to login
        </Link>
      </main>
    </div>
  );
}
