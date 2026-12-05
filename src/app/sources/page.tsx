import type { Metadata } from "next";
import { getAirportData, getSourceStatuses } from "@/lib/data";

export const metadata: Metadata = { title: "Source monitoring" };

export default async function SourcesPage() {
  const [{ sources, live }, { airports }] = await Promise.all([getSourceStatuses(), getAirportData()]);
  const nameOf = new Map(airports.map((a) => [a.icao, `${a.name} (${a.iata})`]));

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Source monitoring</h1>
      <p className="mt-3 max-w-3xl text-slate-600">
        A scraper checks official airport security pages every day. It extracts the relevant section, detects content changes and looks for
        mentions of CT scanners and liquid limits. It never changes published data on its own. When a page changes or contradicts what we
        show, the entry is flagged for human review.
      </p>
      {!live && <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">The scraper has not reported any runs yet.</p>}

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Airport</th>
              <th className="px-4 py-3">Last check</th>
              <th className="px-4 py-3">Signals</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sources.map((s) => (
              <tr key={s.id} className="align-top">
                <td className="px-4 py-3">
                  <div className="font-medium">{nameOf.get(s.icao) ?? s.icao}</div>
                  <a href={s.url} className="break-all text-xs text-sky-700 hover:underline" target="_blank" rel="noopener noreferrer">
                    {new URL(s.url).hostname}
                  </a>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {s.lastRunAt ? new Date(s.lastRunAt).toLocaleString("en-GB", { timeZone: "Europe/Berlin" }) : "never"}
                  {s.lastChangedAt && (
                    <div className="text-xs text-slate-400">changed {new Date(s.lastChangedAt).toLocaleDateString("en-GB")}</div>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {s.signals ? (
                    <>
                      <div>CT mentions: {Object.values(s.signals.ctMentions).reduce((a, b) => a + b, 0)}</div>
                      <div>
                        2 L: {s.signals.liquids2l} · 100 ml: {s.signals.liquids100ml}
                      </div>
                    </>
                  ) : (
                    "–"
                  )}
                </td>
                <td className="px-4 py-3">
                  {s.ok === null ? (
                    <span className="text-slate-400">pending</span>
                  ) : !s.ok ? (
                    <span className="text-rose-700">Failed: {s.error}</span>
                  ) : s.review.length ? (
                    <ul className="list-disc pl-4 text-amber-800">
                      {s.review.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-emerald-700">OK</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
