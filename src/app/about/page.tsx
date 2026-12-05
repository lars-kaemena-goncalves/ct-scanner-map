import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

const h2 = "text-sm font-medium uppercase tracking-[0.08em] text-muted";
const p = "mt-4 text-lg leading-relaxed text-ink";

export default function AboutPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">About</h1>
      <p className="mt-6 text-xl leading-relaxed text-ink">
        The idea came while transferring through my third airport in one day, wondering each time whether I had to unpack again. No site
        collected this across airports, so I built one.
      </p>

      <div className="mt-16 space-y-14">
        <section>
          <h2 className={h2}>Two separate questions</h2>
          <p className={p}>
            A <strong className="font-semibold">CT scanner</strong> means laptops and liquids can stay in your bag. A{" "}
            <strong className="font-semibold">lifted liquid limit</strong> means containers up to 2 litres are allowed. The second needs extra
            certification, so many airports have CT scanners and still enforce 100 ml. We track both, for every checkpoint.
          </p>
        </section>

        <section>
          <h2 className={h2}>Statuses</h2>
          <dl className="mt-4 divide-y divide-line border-y border-line text-lg">
            {[
              ["Yes", "Confirmed present."],
              ["No", "Confirmed absent."],
              ["Unknown", "Not checked, or the source says nothing. Never treated as no."],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 py-3">
                <dt className="font-semibold">{k}</dt>
                <dd className="text-[#3d3d3d]">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className={h2}>Sources</h2>
          <p className={p}>
            Official airport pages come first and are checked daily by a scraper. Then authorities, airport press releases, news reports and
            first hand observations. Official pages are often stale, so a recent report can outrank an older official statement. Every
            checkpoint shows its source and date.
          </p>
        </section>

        <section>
          <h2 className={h2}>Community checks</h2>
          <p className={p}>
            Were you there recently? Mark a checkpoint as correct or outdated. Votes are anonymous, one per person and checkpoint. Flagging
            something as outdated needs a short note on what changed. Entries with clearly more outdated votes than confirmations are marked
            as disputed and reviewed.
          </p>
        </section>

        <section>
          <h2 className={h2}>Contribute</h2>
          <p className={p}>
            Missing an airport or found a mistake?{" "}
            <a className="text-accent underline-offset-4 hover:underline" href="https://github.com/lars-kaemena-goncalves/ct-scanner-map/issues">
              Open an issue on GitHub
            </a>
            .
          </p>
          <p className="mt-10 text-lg text-muted">Safe travels and happy landings.</p>
        </section>
      </div>
    </div>
  );
}
