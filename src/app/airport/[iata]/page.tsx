import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Codes, CoverageBadge, TriBadge } from "@/components/Badge";
import ViewBeacon from "@/components/ViewBeacon";
import VoteButtons from "@/components/VoteButtons";
import { getAirport, getAirportData } from "@/lib/data";
import { COVERAGE_TEXT, SOURCE_LABEL, TYPE_LABEL, countryName, formatObserved } from "@/lib/format";
import { coverage } from "@/lib/status";
import type { Airport, Checkpoint } from "@/lib/types";

export async function generateStaticParams() {
  const { airports } = await getAirportData();
  return airports.map((a) => ({ iata: a.iata.toLowerCase() }));
}

export async function generateMetadata({ params }: PageProps<"/airport/[iata]">): Promise<Metadata> {
  const { iata } = await params;
  const { airport } = await getAirport(iata);
  if (!airport) return { title: "Airport not found" };
  return {
    title: `${airport.name} (${airport.iata} / ${airport.icao}) CT scanners and liquids`,
    description: `${COVERAGE_TEXT.ct[airport.ct]}, ${COVERAGE_TEXT.liquids[airport.liquids].toLowerCase()} at ${airport.name} airport. Terminal by terminal, with sources.`,
  };
}

export default async function AirportPage({ params }: PageProps<"/airport/[iata]">) {
  const { iata } = await params;
  const { airport, live } = await getAirport(iata);
  if (!airport) notFound();

  return (
    <article>
      <ViewBeacon icao={airport.icao} />
      <Link href="/airports" className="text-[15px] text-muted transition-colors hover:text-ink">
        ← All airports
      </Link>

      <header className="mt-8">
        <Codes iata={airport.iata} icao={airport.icao} size="lg" />
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{airport.name}</h1>
        <p className="mt-3 text-muted">
          {airport.city}, {countryName(airport.country)} · latest evidence {formatObserved(airport.lastObserved)}
        </p>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
          <CoverageBadge kind="ct" value={airport.ct} />
          <CoverageBadge kind="liquids" value={airport.liquids} />
        </div>
      </header>

      <Verdict airport={airport} />

      {(airport.note || airport.officialUrl) && (
        <div className="mt-6 max-w-3xl space-y-3 border-l-2 border-ink pl-5 text-[15px] leading-relaxed">
          {airport.note && <p>{airport.note}</p>}
          {airport.officialUrl && (
            <a href={airport.officialUrl} className="inline-block text-accent underline-offset-4 hover:underline" rel="noopener noreferrer" target="_blank">
              Official security information ↗
            </a>
          )}
        </div>
      )}

      <div className="mt-14 space-y-14">
        {airport.terminals.map((t) => (
          <section key={t.name}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b-2 border-ink pb-3">
              <h2 className="text-2xl font-semibold tracking-tight">{t.name}</h2>
              <div className="flex gap-6">
                <CoverageBadge kind="ct" value={coverage(t.checkpoints.map((c) => c.ct))} />
                <CoverageBadge kind="liquids" value={coverage(t.checkpoints.map((c) => c.liquids))} />
              </div>
            </div>
            <ul>
              {t.checkpoints.map((c) => (
                <CheckpointRow key={c.id} checkpoint={c} live={live} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}

function Verdict({ airport }: { airport: Airport }) {
  const { ct, liquids } = airport;
  let text: string;
  if (ct === "all" && liquids === "all") text = "Every checkpoint has CT scanners and allows liquids up to 2 litres. Leave laptop and liquids in the bag.";
  else if (ct === "all") text = "Every checkpoint has CT scanners, so laptops and liquids stay in the bag. The 100 ml limit per container still applies.";
  else if (ct === "some")
    text = "Only some checkpoints have CT scanners. Check your terminal below and pack for the 100 ml rule if you are unsure which lane you will get.";
  else if (ct === "none") text = "No CT scanners known here. Expect to unpack laptops and liquids, and stick to 100 ml containers in a 1 litre bag.";
  else text = "We do not know yet. Pack for the classic rules: 100 ml containers in a 1 litre bag, laptop out.";
  return <p className="mt-10 max-w-3xl text-xl leading-relaxed text-ink">{text}</p>;
}

function CheckpointRow({ checkpoint: c, live }: { checkpoint: Checkpoint; live: boolean }) {
  return (
    <li className="grid gap-4 border-b border-line py-6 sm:grid-cols-[1fr_auto] sm:items-start">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-lg text-ink">{c.name}</span>
          {c.area && <span className="text-muted">{c.area}</span>}
          {c.type !== "main" && !c.name.toLowerCase().replace(/\s/g, "").includes(TYPE_LABEL[c.type].toLowerCase().replace(/\s/g, "")) && <span className="text-sm uppercase tracking-[0.08em] text-accent">{TYPE_LABEL[c.type]}</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
          <TriBadge kind="ct" value={c.ct} />
          <TriBadge kind="liquids" value={c.liquids} />
        </div>
        {c.notes && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#3d3d3d]">{c.notes}</p>}
        <p className="mt-3 text-sm text-muted">
          {SOURCE_LABEL[c.source.type]}, {formatObserved(c.source.observedAt)}
          {c.source.url && (
            <>
              {" · "}
              <a href={c.source.url} className="underline decoration-line underline-offset-4 transition-colors hover:text-ink" rel="noopener noreferrer" target="_blank">
                {c.source.title}
              </a>
            </>
          )}
        </p>
      </div>
      <VoteButtons checkpointId={c.id} initial={c.votes} enabled={live} />
    </li>
  );
}
