# CT Scanner Map
Find out whether an airport uses CT scanners at security, so you know if laptops and liquids can stay in your bag. Data is scraped from official sources and verified by the community.

It was created as a small personal side project. The idea came suddenly as I was transferring through the third different airport on a day and wondered whether the airport had new scanners installed in their security lines, therefore alleviating me from taking out all technical belongings and allowing me to take any liquid larger than 100ml with me.

After some quick research, I found out that there is no holistic website showcasing or compiling data across airports, and especially if you are transferring through multiple airports regularly, you do not want to find yourself checking with every single airport FAQ page all the time. So, the idea for this project was born.

I hope that you enjoy this uni student's side project and find it helpful for yourself.

Safe travels and happy landings!

## What it does

- **Search** by airport name, city, IATA or ICAO code, with the most searched airports on the start page.
- **List and map** of all tracked airports with CT scanners at security, filterable by country, CT and liquid rules.
- **Terminal and checkpoint detail**: every airport is broken down into terminals and checkpoints, because rollout is often partial (Stuttgart has CT in T1 and T3, not in T2 and T4).
- **Two separate answers per checkpoint**: does it have a CT scanner (laptops and liquids stay in the bag), and is the 100 ml limit lifted (up to 2 L). Each is `yes`, `no` or `unknown`.
- **Sources and dates** on every checkpoint, following the trust model in `docs/NOTES.md`.
- **Daily scraper** that checks official airport security pages, hashes the extracted text to detect changes, and flags pages that contradict the published data in the GitHub Action log. It never changes data itself.
- **Community votes**: anonymous "correct" and "outdated" votes per checkpoint, one per person. "Outdated" requires a short note. Entries with clearly more outdated votes get a "disputed" badge.

## Tech stack

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS, PostgreSQL (`postgres` client), MapLibre GL with OpenFreeMap tiles, Cheerio for scraping, Vitest, GitHub Actions, Vercel.

## Data

| File | Purpose |
|---|---|
| `data/seed/airports.json` | Curated source of truth: airports, terminals, checkpoints, statuses, sources. Edit this to change what the site shows. |
| `data/seed/airport-reference.json` | Coordinates and city from [airportsdata](https://github.com/mborsetti/airportsdata) (MIT). Regenerate with `npm run seed:enrich` after adding an airport. |
| `data/seed/sources.json` | Official pages the scraper monitors, with the CSS selector for the relevant section. |
| `db/schema.sql` | Database schema. |
| `docs/NOTES.md`, `docs/SOURCES.md` | Original research log and source analysis. |

Every build syncs the seed into the database (`scripts/db-setup.ts`). Votes and scraper history are kept. Checkpoints removed from the seed are deactivated, not deleted, so their votes survive.

## Run locally

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Without a database the site shows the seed data and voting is disabled.

With a database, put `DATABASE_URL=...` into a file called `.env.local` (see `.env.example`), then:

```powershell
npm run db:setup   # create tables and load the seed
npm run scrape     # check the monitored airport pages once
npm run dev
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`.

To add a monitored page, find a selector with `npm run inspect -- <url>` (or run the "Inspect source page" workflow in the GitHub Actions tab) and add it to `data/seed/sources.json`. Sites that block automated requests (HTTP 403) show up as "blocked" in the log and do not fail the daily run.

## Deploy on Vercel

1. Import this repository on [vercel.com](https://vercel.com/new). No settings need changing.
2. In the Vercel project, open **Storage** and add a **Neon** Postgres database (free tier). It sets `DATABASE_URL` for you.
3. Redeploy. The build creates the tables and loads the seed, and voting switches on.
4. For the daily scraper, add `DATABASE_URL` as a repository secret on GitHub (Settings, Secrets and variables, Actions). Optional: add a `REVALIDATE_SECRET` secret in both GitHub and Vercel, and a `SITE_URL` variable on GitHub with your Vercel URL, so the site refreshes right after each run.

Visitor statistics use Vercel Web Analytics. Enable it once in the Vercel project under **Analytics**.

Preview deployments do not write to the database unless `DB_SETUP_PREVIEW=1` is set.

Information without guarantee. Rules can differ by lane and change at short notice.
