import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">We do not track this airport yet</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        If you know whether it uses CT scanners,{" "}
        <a className="text-accent underline-offset-4 hover:underline" href="https://github.com/lars-kaemena-goncalves/ct-scanner-map/issues/new?title=Add%20airport">
          suggest it on GitHub
        </a>
        .
      </p>
      <Link href="/" className="mt-8 inline-block text-[15px] text-muted transition-colors hover:text-ink">
        ← Back to search
      </Link>
    </div>
  );
}
