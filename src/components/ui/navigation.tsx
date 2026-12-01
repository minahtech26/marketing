"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Compass, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export type NavigationLink = {
  href: string;
  label: string;
};

type ResponsiveNavigationProps = {
  advertiseHref: string;
  activeHref?: string;
  links: NavigationLink[];
  loginHref: string;
  logoLabel?: string;
};

export function ResponsiveNavigation({
  activeHref,
  advertiseHref,
  links,
  loginHref,
  logoLabel = "Marketly",
}: ResponsiveNavigationProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = (href: string) =>
    `relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors hover:bg-[#f0ebff] hover:text-accent ${activeHref === href ? "text-accent" : "text-muted"}`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#e9e3f2]/80 bg-[#fff8ef]/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">
        <Link className="inline-flex shrink-0 items-center gap-2.5 font-heading text-lg font-extrabold tracking-[-0.06em]" href="/">
          <span className="grid size-10 place-items-center rounded-[14px] bg-gradient-to-br from-[#7047eb] to-[#35216f] text-white shadow-md shadow-[#7047eb]/20">
            <Compass size={19} strokeWidth={2.2} />
          </span>
          {logoLabel}
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link className={linkClass(link.href)} href={link.href} key={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <Link className="rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-[#f0ebff] hover:text-accent" href={loginHref}>
            Log in
          </Link>
          <Link className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047eb] to-[#5231bf] px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-[#7047eb]/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#7047eb]/25" href={advertiseHref}>
            Advertise with us <ArrowUpRight aria-hidden="true" size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="grid size-10 place-items-center rounded-xl border border-[#e5dcf5] bg-white text-foreground transition-colors hover:bg-[#f0ebff] lg:hidden"
          onClick={() => setMenuOpen((value) => !value)}
          type="button"
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>
      <AnimatePresence>
        {menuOpen ? (
          <motion.nav
            animate={{ opacity: 1, height: "auto" }}
            aria-label="Mobile navigation"
            className="overflow-hidden border-t border-[#e9e3f2] bg-[#fff8ef] lg:hidden"
            exit={{ opacity: 0, height: 0 }}
            initial={{ opacity: 0, height: 0 }}
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
              {links.map((link) => (
                <Link
                  className={linkClass(link.href)}
                  href={link.href}
                  key={link.href}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-[#f0ebff] hover:text-accent"
                href={loginHref}
                onClick={() => setMenuOpen(false)}
              >
                Log in
              </Link>
              <Link
                className="mt-1 rounded-xl bg-gradient-to-r from-[#7047eb] to-[#5231bf] px-4 py-3 text-center text-sm font-bold text-white"
                href={advertiseHref}
                onClick={() => setMenuOpen(false)}
              >
                Advertise with us
              </Link>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
