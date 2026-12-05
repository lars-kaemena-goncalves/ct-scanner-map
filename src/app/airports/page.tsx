import type { Metadata } from "next";
import Explorer from "@/components/Explorer";
import { getAirportData } from "@/lib/data";

export const metadata: Metadata = { title: "All airports" };

export default async function AirportsPage() {
  const { airports } = await getAirportData();
  const withCt = airports.filter((a) => a.ct === "all" || a.ct === "some").length;
  const with2l = airports.filter((a) => a.liquids === "all" || a.liquids === "some").length;

  return (
    <div>
      <h1 className="text-4xl font-semibold tracking-tight">All airports</h1>
      <p className="mt-4 text-lg text-muted">
        {airports.length} airports tracked. {withCt} have CT scanners at some or all checkpoints, {with2l} allow liquids over 100 ml.
      </p>
      <div className="mt-10">
        <Explorer airports={airports} />
      </div>
    </div>
  );
}
