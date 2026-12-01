"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";

type AuthMode = "login" | "register" | "forgot";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "forgot") {
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${siteUrl.replace(/\/$/, "")}/auth/callback?next=/reset-password`,
        });
        if (resetError) throw resetError;
        setMessage("Check your email for a secure password reset link.");
        return;
      }

      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/advertise/onboarding`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.replace("/advertise/onboarding");
          router.refresh();
        } else {
          setMessage("Check your email to confirm your account, then return to continue.");
        }
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;
      const requestedNext = new URLSearchParams(window.location.search).get("next");
      let redirect = requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
        ? requestedNext
        : null;

      if (!redirect) {
        const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
        if (roleError) {
          throw new Error("You are signed in, but administrator access could not be verified. Open /admin or try again.");
        }
        redirect = isAdmin ? "/admin" : "/dashboard";
      }

      router.replace(redirect);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication could not be completed.");
    } finally {
      setPending(false);
    }
  }

  async function googleLogin() {
    setError("");
    setPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/advertise/onboarding`,
        },
      });
      if (oauthError) throw oauthError;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Google login could not be started.");
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      {mode === "register" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Full name</span>
          <Input
            autoComplete="name"
            onChange={(event) => setFullName(event.target.value)}
            required
            value={fullName}
          />
        </label>
      ) : null}
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Email</span>
        <Input
          autoCapitalize="none"
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
      </label>
      {mode !== "forgot" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Password</span>
          <Input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {mode === "register" ? (
            <span className="mt-1.5 block text-xs text-muted">Use at least 8 characters.</span>
          ) : null}
        </label>
      ) : null}
      {error ? (
        <p className="rounded-xl bg-[#fff0ed] px-3 py-2.5 text-sm text-[#9d382f]" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-xl bg-[#edf2ed] px-3 py-2.5 text-sm text-accent" role="status">
          {message}
        </p>
      ) : null}
      <Button className="w-full" disabled={pending} size="lg" type="submit">
        {pending
          ? "Please wait…"
          : mode === "login"
            ? "Log in"
            : mode === "register"
              ? "Create account"
              : "Send reset link"}
      </Button>
      {mode !== "forgot" ? (
        <>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <button
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-semibold transition-colors hover:bg-[#f5f5f0] disabled:opacity-60"
            disabled={pending}
            onClick={googleLogin}
            type="button"
          >
            Continue with Google
          </button>
        </>
      ) : null}
    </form>
  );
}
