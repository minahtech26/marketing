import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password | Marketly",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Secure recovery</p>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.05em]">Choose a new password</h1>
      <ResetPasswordForm />
    </main>
  );
}
