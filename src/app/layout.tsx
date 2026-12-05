import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import Link from "next/link";
import NavLink from "@/components/NavLink";
import "./globals.css";

const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "CT Scanner Map: keep liquids and laptops in your bag", template: "%s · CT Scanner Map" },
  description:
    "Which airports use CT scanners at security, terminal by terminal? Find out where liquids and laptops can stay in your carry-on and where the 100 ml rule is lifted.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrument.variable} h-full bg-white antialiased`}>
      <body className="flex min-h-full flex-col bg-white font-sans text-ink">
        <header className="border-b border-line">
          <nav className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-5 sm:gap-8">
            <Link href="/" className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-ink">
              CT Scanner Map
            </Link>
            <div className="ml-auto flex gap-4 whitespace-nowrap text-[15px] sm:gap-6">
              <NavLink href="/">Search</NavLink>
              <NavLink href="/airports">All airports</NavLink>
              <NavLink href="/about">About</NavLink>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:py-16">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:justify-between">
            <p>Information without guarantee. Rules can differ by lane and change at short notice.</p>
            <a className="underline decoration-line underline-offset-4 transition-colors hover:text-ink" href="https://github.com/lars-kaemena-goncalves/ct-scanner-map">
              Source on GitHub
            </a>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
