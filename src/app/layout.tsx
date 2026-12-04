import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Runway: OAuth app approval guides",
  description:
    "How long until your OAuth app works, and until anyone can use it? Evidence-backed setup and approval guides for developers building AI agents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-line bg-panel/80 backdrop-blur sticky top-0 z-20">
          <nav className="mx-auto max-w-5xl px-4 h-14 flex items-center gap-6 text-sm">
            <Link href="/" className="font-semibold tracking-tight text-base">
              Runway<span className="text-accent">.</span>
            </Link>
            <Link href="/" className="text-muted hover:text-ink">Library</Link>
            <Link href="/method" className="text-muted hover:text-ink">How we verify</Link>
          </nav>
        </header>
        <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8">{children}</main>
        <footer className="border-t border-line text-xs text-muted">
          <div className="mx-auto max-w-5xl px-4 py-6">
            A take-home prototype. Guides can go stale: check the evidence links and the &quot;last verified&quot; date before you rely on a step.
          </div>
        </footer>
      </body>
    </html>
  );
}
