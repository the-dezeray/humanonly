# Deploying HumanOnly

HumanOnly is a single long-lived Next.js server. It keeps its prototype data in a
JSON file on local disk, so it is deployed as one Node web service — not as
serverless functions.

The repository includes a Render blueprint (`render.yaml`).

## Current deployment

| Item | Value |
| --- | --- |
| Service | `humanonly` (`srv-dcerigs0916s738uquk0`) |
| URL | <https://humanonly.onrender.com> |
| Dashboard | <https://dashboard.render.com/web/srv-dcerigs0916s738uquk0> |
| Plan / region | Free / Oregon |
| Health | `/api/health` |
| Last verified | 12 Dec 2026 — 9/9 deployed checks passed |

`HUMANONLY_SECRET` is generated inside Render and is not in this repository. No
`HUMANONLY_ALLOWED_ORIGINS` value is needed for the built-in journal; its own
origin is accepted automatically. Add that variable only for external publisher
origins. Trigger a manual deploy after pushing; auto-deploy on this service may
require connecting the GitHub account in the Render dashboard.

## What Render needs

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Build command | `pnpm install --frozen-lockfile && pnpm build` |
| Start command | `pnpm start` |
| Health check | `/api/health` |
| Node version | 24 |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `HUMANONLY_SECRET` | Yes in production | HMAC key for attestation signatures. At least 16 characters. The server refuses to sign if it is missing in production. |
| `HUMANONLY_ALLOWED_ORIGINS` | Optional | Comma-separated **external** browser origins allowed to POST interaction packets. The service's own origin is always accepted. Reads are public. |
| `PORT` | Set by Render | Next.js reads it automatically. |

Local development falls back to a visible dev-only secret. Never deploy that
fallback.

Do not run `corepack enable` in the build command on Render. Its Node image
already ships `pnpm` on `PATH`, and `corepack enable` tries to unlink
`/usr/bin/pnpm` on the read-only build filesystem. That was the cause of the
first failed deploy.

## First deploy

1. Push the repository to GitHub.
2. In Render: **New → Blueprint**, pick the repository, and apply `render.yaml`.
3. No origin allowlist is needed for the built-in journal. Add external
   publisher origins to `HUMANONLY_ALLOWED_ORIGINS` only when you install the
   SDK on another domain.
4. Deploy. Confirm `https://your-service.onrender.com/api/health` returns JSON
   and `https://your-service.onrender.com/` renders the journal.
5. Open `/demo/lab` and send one session of each kind. Confirm the lab writes to
   the isolated bench, not to a published article.
6. Open an article, grant consent, wait for a flush, and confirm the reader
   evidence updates. Confirm the badge renders at `/embed/badge/<slug>`.

## Manual service (no blueprint)

Use the same build and start commands, then add the environment variables in the
dashboard. Set the health check path to `/api/health`.

## Persistence caveats

The free Render plan has an **ephemeral disk**. A redeploy, restart or idle
spin-down can reset `data/db.json`. The database is rebuilt deterministically
from `lib/seed.ts` on the next request, so the demo always recovers to a known
state. Sessions collected before a reset are lost. This is stated in the UI and
in the Devpost description.

For durable data, attach a Render disk and point the app at it, or move
`lib/db.ts` to a real database. Neither is part of this prototype.

## CORS

- `GET /api/v1/articles/:id/attestation` answers `Access-Control-Allow-Origin: *`
  and exposes the signature headers. Attestations are public evidence.
- `POST /api/v1/interactions` accepts the service's own origin automatically, so
  the built-in journal and lab work before any configuration. Requests from any
  other origin must be listed in `HUMANONLY_ALLOWED_ORIGINS`; otherwise they get
  `403`.
- `OPTIONS` is implemented on both routes, so a publisher's own domain can load
  the SDK and post without a proxy.

`localhost` and `127.0.0.1` are accepted as origins so the same build works
locally. Add every external publication origin to `HUMANONLY_ALLOWED_ORIGINS`;
you do not need to add the Render service URL itself.

## Notes

- Interaction ingestion is rate limited in memory per client IP: 120 packets per
  minute. This is per instance and intentionally simple.
- No third-party analytics, fonts are loaded from Google Fonts, and the app makes
  no other outbound calls at runtime.
- Rotating `HUMANONLY_SECRET` invalidates old signatures. The evidence payload
  remains public and readable, but its receipt no longer verifies.
