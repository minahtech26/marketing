import type { Metadata } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title: {
    default: "Marketly — Discover what's being advertised",
    template: "%s | Marketly",
  },
  description:
    "A thoughtful place to discover brands, ideas, and offers worth your attention.",
  applicationName: "Marketly",
  category: "advertising",
  openGraph: {
    type: "website",
    siteName: "Marketly",
    title: "Marketly — Discover what's being advertised",
    description: "Discover brands, products, and promotions worth your attention.",
  },
  twitter: {
    card: "summary",
    title: "Marketly — Discover what's being advertised",
    description: "Discover brands, products, and promotions worth your attention.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Marketly",
              url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
              description:
                "A marketplace for discovering brands, products, and advertised promotions.",
            }),
          }}
        />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
