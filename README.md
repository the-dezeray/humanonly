# HumanOnly

**A human-participation evidence layer for online publishing.**

HumanOnly is a prototype with three surfaces:

- **Authors** document how a piece was made — typing vs. pasting, revision depth,
  editing sessions, time spent, and a declared production label.
- **Readers** contribute consented, aggregate evidence of genuine reading —
  pointer dynamics, scroll rhythm, dwell, and keyboard/touch alternative input.
- **Publishers** carry a portable, signed attestation and an embeddable badge
  that can travel with the work to other sites.

The claim is deliberately narrow: **evidence, not proof.** HumanOnly reports
what it observed, how confident it is, and what it cannot conclude. It is not an
AI detector and does not read the words anyone types.

**Live:** <https://humanonly.onrender.com> — free Render tier, so the first
request after idle can take 30–60 seconds.  
**Demo video (2:55):** <https://github.com/the-dezeray/humanonly/releases/tag/demo-v0.1>

---

## Quick start

```sh
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

Demo account:

```
demo@humanonly.dev
humanonly
```

Other seeded authors use `<handle>@humanonly.dev` with the same password.

For a production-mode run, create `.env.local` from `.env.example` and set a
`HUMANONLY_SECRET` of at least 16 characters. Development falls back to a
dev-only secret; production refuses to sign without a real one.

### Useful commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Next.js app |
| `pnpm build` | Production build |
| `pnpm start` | Run the production server |
| `pnpm lint` | TypeScript check (`tsc --noEmit`) |
| `pnpm build:sdk` | Bundle the browser SDK to `public/sdk/humanonly.js` |
| `pnpm seed` | Delete `data/db.json`; reseeds on next request |
| `pnpm simulate` | Send scripted sessions to a running instance |

`pnpm simulate` supports `--base` and `--article`:

```sh
pnpm simulate --base http://localhost:3001 --article art_long_field
```

---

## What to try

1. **Read an article** — `/articles/the-quiet-web-is-being-rebuilt-by-hand`.
   Consent to signals, move around, wait a few seconds; the rail updates with
   your own session assessment. The evidence section explains every
   contributing component.
2. **Open the evidence lab** — `/demo/lab`. Send a person, a keyboard-only
   reader, a silent session and a scripted session through the same API and
   compare the reasoning. Lab traffic writes to an isolated draft
   (`art_lab_bench`), never to a published article.
3. **Visit the simulated integration** — `/demo/external`. *The Long Field* uses
   a different design on its own route, but it is still inside this deployment.
   A real installation would load the absolute SDK URL from an allowlisted
   origin.
4. **Open the live receipt** — `/demo/receipt`. The page fetches the signed
   attestation at runtime and shows the status, signature header and exact JSON
   your browser receives.
5. **Read the integration guide** — `/sdk`. Install, badge, consent, protocol,
   the exact feature list, privacy model and limitations.
6. **Read the privacy page** — `/privacy`. The collected fields, the fields that
   are never collected, consent choices, retention, and the signing caveat.
7. **Write and publish** — log in, open the dashboard, create a draft. The
   full-screen editor tracks typing/pasting, revisions, edit sessions and
   autosave. Publishing emits provenance events and an attestation.
8. **Inspect the API** —
   `/api/v1/articles/art_quiet_web/attestation` returns signed JSON; the
   `x-humanonly-signature` header carries the HMAC.

---

## Architecture

```
app/
  (site)/            Blog, authors, dashboard, /sdk, /privacy, /demo/lab
  (auth)/            Login and signup
  (external)/        The Long Field simulated integration
  (embed)/           Iframe badge target for <humanonly-badge>
  (workspace)/       Full-screen editor
  api/
    auth/            Cookie sessions, scrypt password hashing
    articles/        Create, autosave, snapshot, publish
    health/          Deployment health check
    v1/interactions/ Public SDK ingestion endpoint (CORS + rate limit)
    v1/articles/     Signed attestation endpoint (public CORS read)
    demo/simulate/   Scripted sessions for the lab and CLI
components/          Server + client UI, reader widget, badge, editor, lab
lib/
  scoring.ts         Explainable rules for every assessment
  attestation.ts     Aggregation, signature, portable record
  cors.ts            Public reads, allowlisted writes
  rate-limit.ts      Per-IP in-memory ingestion limit
  seed.ts            Deterministic demo database
  db.ts              JSON file persistence (data/db.json)
  markdown.tsx       Small safe Markdown renderer (no HTML injection)
packages/sdk/        Portable TypeScript SDK source + package metadata
scripts/             Reset and simulation CLIs
public/sdk/          Built IIFE bundle
```

### Persistence

A JSON file at `data/db.json` keeps the prototype self-contained. The database
is seeded deterministically on first read and written atomically (`.tmp` +
rename). `pnpm seed` removes it. On the free Render plan the disk is ephemeral,
so a restart can reset the demo to its seed; this is documented rather than
hidden.

### Auth

Cookie session tokens backed by `authSessions` in the database. Passwords use
`scrypt` with a per-user salt. This is prototype-grade: there is no email
verification, password reset or distributed rate limiting.

### Signing

Attestations are HMAC-SHA256 signed with `HUMANONLY_SECRET` and truncated to 32
hex characters for display. In production this would be an asymmetric
credential verifiable without the issuer's secret. The prototype says so in the
UI rather than implying more.

### SDK sessions

Each page load gets a random `sessionId`. Incremental flushes carry the same id,
so the server upserts one stored session instead of inflating the sample. Older
clients without a session id fall back to a short same-visitor window.

---

## Scoring model

All scoring is **rules-based and explainable**. No trained classifier, no opaque
model. Every point is attributed to a named component and every negative
adjustment has a human-readable reason.

### Audience session (0–100)

| Component | Max | What it observes |
| --- | --- | --- |
| Interaction breadth | 18 | pointer, clicks, scroll, keyboard/touch, focus |
| Pointer dynamics | 22 | directional entropy, velocity variation, straightness |
| Timing irregularity | 18 | click/scroll/key interval variation |
| Active dwell | 16 | visible, engaged time |
| Engagement coherence | 14 | plausible rates and first-interaction timing |
| Session continuity | 12 | focus/visibility changes, non-automated |
| Integrity adjustments | — | automation flag, mechanical traces, uniform cadence |

States: `supported` (≥70), `uncertain` (40–69), `suspicious` (<40), and
`insufficient` when no pointer, touch, keyboard or scroll evidence exists at
all. A silent session scores 0 with 5% confidence and is **never** treated as
automation. An automation flag caps the score at 34 and forces `suspicious`.

**Alternative input is credited.** If no pointer trace exists but keyboard or
touch input does, the pointer component awards 18–20 points on its own terms.
A missing mouse is never, by itself, evidence of automation.

### Provenance (0–100)

Manual composition ratio (30), revision depth (20), writing sessions (16),
deliberation time (14), documented timeline (10), declared process (10).
States: `supported`, `partial`, `limited`.

### Publisher reputation (0–100)

Account age, publishing history, usable consented reader evidence, assessment
consistency and transparent process. Automated and silent sessions are excluded
from the sample and reported as exclusions. Confidence is reported **separately
from reputation** so a new publisher is not punished for being new.

### Overall

```
0.45 × reader evidence + 0.35 × provenance + 0.20 × publisher reputation
```

When there is no usable reader evidence (`supported` + `uncertain` = 0), the
overall score is capped at 50 and marked `overallProvisional`. The record then
describes the author's process, not an audience verdict that was never observed.

Suspicious sessions are reported in the counts but excluded from the trust
score, so a burst of scripted traffic cannot inflate or depress a publisher's
reputation.

---

## Privacy model

Collected (aggregates only):

- pointer sample count, distance, directional entropy, velocity variation,
  straightness
- click count and interval variation
- scroll count and velocity variation
- key **count** and interval variation — never which keys
- active time, focus/visibility changes, first-interaction delay
- input method and browser automation flag
- a random, **site-scoped** visitor ID and a per-page-load session ID

Never collected: keystrokes, text, raw coordinates, page contents, reading
history, cross-site identifiers.

The consent gate renders in a shadow root before any listener attaches. It is a
modal dialog with a focus trap, Escape maps to "Essential only", controls meet a
44px target, and reduced-motion preferences are respected. "Essential only"
stores nothing and collects nothing. Consent is one local key
(`humanonly_consent_v1`).

### API CORS

- Attestation reads answer `Access-Control-Allow-Origin: *`.
- Interaction ingestion requires an allowlisted `Origin` and answers `OPTIONS`
  preflight.
- Set `HUMANONLY_ALLOWED_ORIGINS` to the publisher origins you trust.

---

## Honest limitations

- Sophisticated automation, hardware farms and human-in-the-loop click farms can
  imitate a hand.
- A human can type or paste machine-generated writing; provenance documents
  process, not authorship or originality.
- Absence of evidence is not evidence of absence. Short sessions, background
  tabs and assistive technology lower confidence, not character.
- These are hand-tuned heuristics, not a calibrated or independently audited
  model.
- The HMAC signature is a demo credential, not a production certificate.
- The external integration demo is simulated on one origin; true cross-site
  deployment is designed for but not demonstrated in this submission.
- Free Render hosting is ephemeral. Restarts can reset collected sessions.

See the in-app `/privacy` and `/sdk#limitations` pages for the same claims in
product language.

---

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · plain CSS · JSON file
persistence · esbuild for the SDK. No UI framework, no database server, no
third-party analytics.

Deployment notes for Render are in [`docs/DEPLOY.md`](docs/DEPLOY.md).

Built as a prototype for BUILD 4 ALL. The interesting part is not the score; it
is whether the evidence is legible, consentful and honest about its own limits.
