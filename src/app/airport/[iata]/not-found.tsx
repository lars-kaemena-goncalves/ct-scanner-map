import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold">We do not track this airport yet</h1>
      <p className="mt-2 text-slate-600">
        If you know whether it uses CT scanners, please{" "}
        <a className="text-sky-700 underline" href="https://github.com/lars-kaemena-goncalves/ct-scanner-map/issues/new?title=Add%20airport">
          suggest it on GitHub
        </a>
        .
      </p>
      <Link href="/" className="mt-4 inline-block text-sky-700 hover:underline">
        ← All airports
      </Link>
    </div>
  );
}
