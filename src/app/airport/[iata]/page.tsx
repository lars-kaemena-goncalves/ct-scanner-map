import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverageBadge, TriBadge } from "@/components/Badge";
import VoteButtons from "@/components/VoteButtons";
import { getAirport, getAirportData, getSourceStatuses } from "@/lib/data";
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
    title: `${airport.name} (${airport.iata}) CT scanners and liquids`,
    description: `${COVERAGE_TEXT.ct[airport.ct]}, ${COVERAGE_TEXT.liquids[airport.liquids].toLowerCase()} at ${airport.name} airport. Terminal by terminal, with sources.`,
  };
}

export default async function AirportPage({ params }: PageProps<"/airport/[iata]">) {
  const { iata } = await params;
  const { airport, live } = await getAirport(iata);
  if (!airport) notFound();
  const { sources } = await getSourceStatuses();
  const monitored = sources.filter((s) => s.icao === airport.icao);

  return (
    <article>
      <Link href="/" className="text-sm text-sky-700 hover:underline">
        ← All airports
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {airport.name} <span className="font-mono text-slate-400">{airport.iata}</span>
          </h1>
          <p className="mt-1 text-slate-500">
            {airport.city}, {countryName(airport.country)} · ICAO {airport.icao} · last evidence {formatObserved(airport.lastObserved)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CoverageBadge kind="ct" value={airport.ct} />
          <CoverageBadge kind="liquids" value={airport.liquids} />
        </div>
      </header>

      <Verdict airport={airport} />

      {airport.note && <p className="mt-4 max-w-3xl rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">{airport.note}</p>}
      {airport.officialUrl && (
        <p className="mt-3 text-sm">
          <a href={airport.officialUrl} className="text-sky-700 hover:underline" rel="noopener noreferrer" target="_blank">
            Official security information from {airport.name} airport ↗
          </a>
        </p>
      )}

      <div className="mt-8 space-y-6">
        {airport.terminals.map((t) => (
          <section key={t.name} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <h2 className="text-lg font-semibold">{t.name}</h2>
              <div className="flex gap-2">
                <CoverageBadge kind="ct" value={coverage(t.checkpoints.map((c) => c.ct))} />
                <CoverageBadge kind="liquids" value={coverage(t.checkpoints.map((c) => c.liquids))} />
              </div>
            </div>
            <ul className="divide-y divide-slate-100">
              {t.checkpoints.map((c) => (
                <CheckpointRow key={c.id} checkpoint={c} live={live} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Automated source monitoring</h2>
        {monitored.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            No official page is monitored for this airport yet. Data comes from the sources listed per checkpoint.
          </p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {monitored.map((s) => (
              <li key={s.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <a href={s.url} className="break-all text-sky-700 hover:underline" rel="noopener noreferrer" target="_blank">
                  {s.url}
                </a>
                <p className="mt-1 text-slate-500">
                  {s.lastRunAt ? `Checked ${new Date(s.lastRunAt).toLocaleDateString("en-GB")}` : "Not checked yet"}
                  {s.ok === false && ` · check failed: ${s.error}`}
                  {s.review.length > 0 && " · flagged for review"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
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
  return <p className="mt-4 max-w-3xl text-lg text-slate-700">{text}</p>;
}

function CheckpointRow({ checkpoint: c, live }: { checkpoint: Checkpoint; live: boolean }) {
  return (
    <li className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-start">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{c.name}</span>
          {c.area && <span className="text-slate-500">· {c.area}</span>}
          {c.type !== "main" && (
            <span className="rounded bg-violet-100 px-1.5 py-0.5 text-xs font-medium text-violet-900">{TYPE_LABEL[c.type]}</span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <TriBadge kind="ct" value={c.ct} />
          <TriBadge kind="liquids" value={c.liquids} />
        </div>
        {c.notes && <p className="mt-2 text-sm text-slate-600">{c.notes}</p>}
        <p className="mt-2 text-xs text-slate-500">
          {SOURCE_LABEL[c.source.type]}, {formatObserved(c.source.observedAt)}
          {c.source.url && (
            <>
              {" · "}
              <a href={c.source.url} className="text-sky-700 hover:underline" rel="noopener noreferrer" target="_blank">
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
