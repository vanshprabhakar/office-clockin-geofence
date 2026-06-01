# GeoIP Office Clock-In — Cloudflare JavaScript Version

This is a Cloudflare Workers version of the GeoIP attendance system originally written in Python.
It uses the same Haversine-based distance check and exposes the same admin and clock-in workflow.

## What is included

- `src/worker.js` — Cloudflare Worker backend in JavaScript
- `wrangler.toml` — Cloudflare configuration
- `package.json` — local dev helpers for `wrangler`

## How it works

- `/` serves the employee clock-in page
- `/admin` serves the admin setup page
- `POST /api/set-office` stores the office coordinates
- `POST /api/clock-in` checks the employee location against the saved location

The distance math uses the Haversine formula, which gives accurate Earth-surface distances for two GPS coordinates.

## Local testing with Cloudflare Worker

1. Open a terminal inside this folder:
   ```bash
   cd /Users/vansh/Desktop/QuickWage/GeoIP/cloudflare-js
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. If you want persistent storage, create a KV namespace:
   ```bash
   npx wrangler kv:namespace create "OFFICE_LOCATIONS"
   ```
   Then paste the generated `id` and `preview_id` into `wrangler.toml`.

4. Start local dev:
   ```bash
   npm run dev
   ```
5. Open the pages in your browser:
   - `http://127.0.0.1:8787/admin`
   - `http://127.0.0.1:8787/`

## Notes

- The admin token is still `super-secret-admin-key` for demo use.
- If KV is not configured, the worker falls back to temporary in-memory storage during the running session.
- This gives the same accuracy as the Python backend with the same geofence logic.
