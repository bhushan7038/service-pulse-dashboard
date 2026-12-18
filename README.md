# Pulse

A morning dashboard for the October 1–30, 2026 service usage snapshot. Start with **search**. Its error rate rose from 0.84% on October 17–23 to 2.70% on October 24–30. Select it to inspect the trend and peak daily latency.

## Run

From the repository root with Node.js 20 or newer, run `npm start` and open [the dashboard](http://127.0.0.1:3000). No installation, build, database or credentials required. Set PORT to change the port. Run `npm test` for the four Node tests.

## How it works

- `server.js` loads the supplied usage.json once and serves the static files and [GET /api/usage](http://127.0.0.1:3000/api/usage). The response contains cleaned rows and issues. Restart after replacing the snapshot.
- `public/data.js` holds the cleanup, aggregation and comparison functions. The browser filters the small snapshot locally. Service selection, case-insensitive search and inclusive dates apply together.
- `public/app.js` renders the cards, SVG chart, service table and filtered data notes. Select a service name to drill down. Reset restores all eight services.
- Error rate is total errors divided by total requests. Spend sums valid prices in integer cents. Peak daily p95 is the highest available daily p95 in the selection. The raw latency distribution would be needed for a true period percentile.
- The alert shows the largest increase of at least 0.10 percentage points between the last seven selected days and the preceding seven. This threshold is a triage heuristic. A dash indicates insufficient data. Only services with both complete weeks qualify.

## Data decisions

The input has 241 rows. The dashboard uses 239 of 240 expected service days, with 238 prices.

- Removed the exact duplicate for payments-api on October 12.
- Assumed lowercase service identifiers for this snapshot. On October 19, Payments-API conflicts with an existing payments-api entry. Excluded the mixed-case row and flagged web-gateway as missing. The source cannot confirm a reassignment. Totals may understate actual usage.
- Excluded the negative search price on October 9 pending confirmation of a possible credit. Retained its requests and errors.
- Preserved missing latency for media-resize on October 5 and auth-api on October 15. Gaps remain unknown.

## What I would change

Before accepting more snapshots, I would add a service registry with stable IDs and an expected reporting calendar. This would let the importer validate names and detect dates missing across every service. The current implementation assumes a trusted, fixed-format file with at least one record per day.

Built with Codex. Verified the API response, rendered summary and alert in headless Chrome, and tested the data handling with Node.
 
## Vercel

Vercel serves the public directory and runs api/usage.js as a Node.js function. The local server uses the same handler. Import the repository root with the Other framework preset. No build command is needed.
