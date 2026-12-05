import Explorer from "@/components/Explorer";
import { getAirportData } from "@/lib/data";

export default async function Home() {
  const { airports } = await getAirportData();
  const withCt = airports.filter((a) => a.ct === "all" || a.ct === "some").length;
  const with2l = airports.filter((a) => a.liquids === "all" || a.liquids === "some").length;

  return (
    <div>
      <section className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Can my liquids and laptop stay in the bag?</h1>
        <p className="mt-3 text-lg text-slate-600">
          New CT scanners at airport security mean you no longer unpack electronics, and at many airports you can carry liquids up to 2 litres.
          But rollout is uneven, often terminal by terminal. Check before you fly.
        </p>
      </section>

      <dl className="mt-6 grid max-w-2xl grid-cols-3 gap-3">
        <Stat label="Airports tracked" value={airports.length} />
        <Stat label="With CT scanners" value={withCt} />
        <Stat label="Allow liquids over 100 ml" value={with2l} />
      </dl>

      <section className="mt-8">
        <Explorer airports={airports} />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}
