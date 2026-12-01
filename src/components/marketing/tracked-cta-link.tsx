"use client";

import { ArrowUpRight } from "lucide-react";

type TrackedCtaLinkProps = {
  advertisementId: string;
  eventType: "website" | "whatsapp";
  href: string;
  label: string;
  variant: "primary" | "secondary";
};

export function TrackedCtaLink({
  advertisementId,
  eventType,
  href,
  label,
  variant,
}: TrackedCtaLinkProps) {
  const className =
    variant === "primary"
      ? "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2f5b48]"
      : "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 text-sm font-semibold text-foreground transition-colors hover:bg-[#f5f5f0]";

  return (
    <a
      className={className}
      href={href}
      rel="noopener noreferrer"
      target="_blank"
      onClick={() => {
        fetch("/api/interactions/click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ advertisementId, eventType }),
          keepalive: true,
        }).catch(() => undefined);
      }}
    >
      {label} <ArrowUpRight aria-hidden="true" size={17} />
    </a>
  );
}
