import type { Metadata } from "next";
import Link from "next/link";
import { Fragment_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const sans = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const mono = Fragment_Mono({ variable: "--font-fragment", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Runway: OAuth app approval guides",
  description:
    "How long until your OAuth app works, and until anyone can use it? Setup and approval guides for developers building AI agents, with every claim checked against its source.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-[15px] leading-relaxed">
        <header className="mx-auto w-full max-w-5xl px-5 pt-6 pb-3 flex items-baseline gap-6 text-sm">
          <Link href="/" className="font-semibold text-base tracking-tight flex items-baseline gap-1.5">
            <span aria-hidden className="inline-block h-2.5 w-5 bg-mark" />
            runway
          </Link>
          <Link href="/" className="text-muted hover:text-ink">Library</Link>
          <Link href="/method" className="text-muted hover:text-ink">How we check</Link>
          <a href="https://github.com/KindaJayant/oauth-runway" className="ml-auto text-muted hover:text-ink">
            Source
          </a>
        </header>
        <main className="flex-1 mx-auto w-full max-w-5xl px-5 py-8">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-5 py-8 text-xs text-muted border-t border-line">
          Provider rules change. Every guide shows when it was last checked and links each claim to its source; look
          there before you bet a launch date on a step.
        </footer>
      </body>
    </html>
  );
}
