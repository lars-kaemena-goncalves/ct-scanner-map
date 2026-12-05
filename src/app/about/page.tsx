import type { Metadata } from "next";

export const metadata: Metadata = { title: "About and methodology" };

export default function AboutPage() {
  return (
    <div className="prose max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">About CT Scanner Map</h1>
      <p className="mt-4 text-slate-700">
        I came up with this while transferring through my third airport in one day, wondering each time whether I had to unpack my laptop and
        liquids again. No site collected this across airports, so I built one. It is a student side project. Safe travels and happy landings!
      </p>

      <h2 className="mt-8 text-xl font-semibold">Two separate questions</h2>
      <p className="mt-2 text-slate-700">
        <strong>CT scanner</strong> means laptops and liquids can stay in your bag. <strong>Liquids lifted</strong> means containers over 100 ml
        (usually up to 2 litres) are allowed. The second needs EU certification on top of the scanner, so an airport can have CT scanners and
        still enforce 100 ml. We track both separately for every checkpoint.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Statuses</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
        <li><strong>Yes</strong>: confirmed present.</li>
        <li><strong>No</strong>: confirmed absent.</li>
        <li><strong>Unknown</strong>: not checked, or the source says nothing. Unknown is never treated as no.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Where the data comes from</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-700">
        <li>Official airport security pages, checked daily by a scraper.</li>
        <li>Authorities such as the Bundespolizei or national aviation authorities.</li>
        <li>Press releases from airports.</li>
        <li>Reputable news reports.</li>
        <li>Personal observations on site.</li>
      </ol>
      <p className="mt-2 text-slate-700">
        Official pages are often stale, so a more recent observation can outrank an older official statement. Every checkpoint shows its source
        and date.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Community checks</h2>
      <p className="mt-2 text-slate-700">
        Were you there recently? Mark a checkpoint as correct or outdated. Votes are anonymous, one per person and checkpoint, and you can change
        your vote. Entries with clearly more outdated votes than confirmations are marked as disputed and reviewed.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Contribute</h2>
      <p className="mt-2 text-slate-700">
        Missing an airport or found a mistake? Open an issue on{" "}
        <a className="text-sky-700 underline" href="https://github.com/lars-kaemena-goncalves/ct-scanner-map/issues">GitHub</a>.
      </p>
    </div>
  );
}
