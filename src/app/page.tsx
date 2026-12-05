import Link from "next/link";
import { Codes, CoverageBadge } from "@/components/Badge";
import SearchBox from "@/components/SearchBox";
import { getAirportData, getTopAirports } from "@/lib/data";
import { toSearchEntries } from "@/lib/entries";
import { countryName } from "@/lib/format";

export default async function Home() {
  const [{ airports }, top] = await Promise.all([getAirportData(), getTopAirports()]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">Can my liquids and laptop stay in the bag?</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
        Check CT scanners and liquid limits at {airports.length} European airports, terminal by terminal.
      </p>

      <div className="mt-12">
        <SearchBox entries={toSearchEntries(airports)} autoFocus />
      </div>

      <section className="mt-16">
        <h2 className="text-sm font-medium uppercase tracking-[0.08em] text-muted">Most searched</h2>
        <ol className="mt-4 border-t border-line">
          {top.map((a, i) => (
            <li key={a.icao} className="border-b border-line">
              <Link
                href={`/airport/${a.iata.toLowerCase()}`}
                className="group grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-4 gap-y-1 py-4 transition-colors sm:grid-cols-[2rem_1fr_auto_auto]"
              >
                <span className="text-sm text-muted">{i + 1}</span>
                <span>
                  <span className="text-lg text-ink underline-offset-4 group-hover:underline">{a.name}</span>
                  <span className="block text-sm text-muted sm:ml-2 sm:inline">
                    {a.city}, {countryName(a.country)}
                  </span>
                </span>
                <span className="col-span-2 col-start-2 flex flex-wrap gap-x-5 gap-y-1 sm:col-span-1 sm:col-start-3">
                  <CoverageBadge kind="ct" value={a.ct} />
                  <CoverageBadge kind="liquids" value={a.liquids} />
                </span>
                <span className="col-start-3 row-start-1 text-right sm:col-start-4">
                  <Codes iata={a.iata} icao={a.icao} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link href="/airports" className="mt-6 inline-block text-[15px] text-accent underline-offset-4 hover:underline">
          Browse all {airports.length} airports on a list or map →
        </Link>
      </section>
    </div>
  );
}
