import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "CT Scanner Map: keep liquids and laptops in your bag", template: "%s · CT Scanner Map" },
  description:
    "Which airports use CT scanners at security, terminal by terminal? Find out where liquids and laptops can stay in your carry-on and where the 100 ml rule is lifted.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
              <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-sky-600 text-sm text-white">
                CT
              </span>
              CT Scanner Map
            </Link>
            <div className="ml-auto flex gap-5 text-sm text-slate-600">
              <Link href="/" className="hover:text-slate-900">Airports</Link>
              <Link href="/sources" className="hover:text-slate-900">Sources</Link>
              <Link href="/about" className="hover:text-slate-900">About</Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-slate-500">
            Information without guarantee. Rules can differ by lane and change at short notice, so check with your airport before you fly.{" "}
            <a className="underline hover:text-slate-700" href="https://github.com/lars-kaemena-goncalves/ct-scanner-map">
              Source on GitHub
            </a>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
