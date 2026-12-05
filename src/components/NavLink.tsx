"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = href === "/" ? path === "/" : path.startsWith(href) || (href === "/airports" && path.startsWith("/airport/"));
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
    >
      {children}
    </Link>
  );
}
