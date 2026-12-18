# Pulse

A morning dashboard for an operations lead. The public demo uses **synthetic data** for eight services over 30 days. Select the search alert to investigate its error rate increase from 0.21% to 3.20%.

## Run

Use Node.js 20 or newer. From the repository root run `npm start` and open [the dashboard](http://127.0.0.1:3000). No dependencies or build step. Run `npm test` to verify the demo fixture and calculations.

To inspect the original take-home file locally, copy service-usage.json into the project as **usage.json** and restart. Both filenames are ignored by Git. The server prefers usage.json when present and otherwise loads demo.json. Use only trusted snapshots matching the demo schema.

## How it works

- server.js serves the page and [GET /api/usage](http://127.0.0.1:3000/api/usage), which returns cleaned rows and data issues.
- public/data.js removes exact duplicates, excludes unexpected mixed-case identifiers for review, and flags missing service days. An ambiguous row is never reassigned to fill a gap. This can undercount traffic.
- Missing latency stays unknown. The table shows the highest available daily p95. Negative prices are excluded pending credit confirmation. Traffic is retained. Recorded spend is summed in cents.
- public/app.js filters the snapshot locally by service, case-insensitive name search and inclusive dates. The error rate divides total errors by total requests. The alert selects the largest rise of at least 0.10 percentage points across the last two complete seven-day windows in the selection. A dash indicates insufficient data.
- Open Data notes to review issues for the current filters. Click a service to drill down or Reset to restore all rows.

## What I would change

Add a service registry with stable IDs and an expected reporting calendar. The current snapshot assumes lowercase names and at least one record on each date. A registry and calendar would allow validation of renamed services and detection of entire missing dates.

Built with Codex using Node.js, plain HTML, CSS and JavaScript.
