# Devpost submission copy

Category: **Grand Prize** (single category; no AI/ML or secondary category).

## Project name

HumanOnly

## Tagline

Evidence of human participation for online publishing — not an AI detector.

## Inspiration

Publishing platforms can tell you that a page loaded. They cannot tell you
whether anyone was genuinely there. The tools that try fall into two camps:
bot detection that blocks first and explains later, and AI-text detection that
guesses at authorship from the words alone. Both turn a narrow observation into
a verdict the reader has to trust.

I wanted the opposite: a small, inspectable layer that records what was
observed, how confident it is, and what it cannot conclude. A layer that credits
a keyboard-only reader instead of treating a missing mouse as guilt. A layer
that can say "we do not know" without quietly converting silence into suspicion.

## What it does

HumanOnly has three surfaces:

1. **Authors** document how a piece was made — typing versus pasting, revision
   depth, editing sessions, deliberation time, and a declared production label.
2. **Readers** contribute consented, aggregate interaction evidence — pointer
   breadth and dynamics, scroll rhythm, dwell, focus changes, and keyboard or
   touch alternative input.
3. **Publishers** get a portable, signed attestation and an embeddable badge
   that can travel with the work to another site.

The attestation combines reader participation, creation provenance and publisher
reputation with explicit weights. Every point is attributed to a named
component, and every adjustment has a readable reason. A session lands in one of
four states:

- **Supported** — enough consistent evidence of human participation.
- **Uncertain** — thin or mixed evidence, reported as caution rather than guilt.
- **Suspicious** — mechanical movement, uniform cadence or an automation flag;
  reported, then excluded from the trust score.
- **Insufficient** — no usable interaction evidence at all. A background tab is
  never called a bot.

When there is no usable reader evidence, the overall score is capped at 50 and
marked **provisional**. The record then describes the author's process, not an
audience verdict that was never observed.

The SDK is one script tag or a module import. It asks for consent before
collecting anything, reduces a session in the browser, and sends a fixed feature
packet. Reads are public; writes require an allowlisted origin and answer CORS
preflight. Incremental flushes share a per-page-load session id, so they upsert
one session instead of inflating the sample.

## How I built it

- **Framework:** Next.js 16 App Router, React 19, TypeScript.
- **Scoring:** hand-written, rules-based heuristics in `lib/scoring.ts`. No
  trained classifier and no opaque model.
- **Persistence:** a JSON file with atomic writes and a deterministic seed. One
  long-lived Node service, not serverless functions.
- **Auth:** cookie sessions backed by the database, `scrypt` password hashing.
- **SDK:** dependency-free TypeScript bundled with esbuild to a 17.3 kB IIFE. It
  registers a Web Component badge, renders consent in a shadow root, and
  auto-initialises from script attributes.
- **Accessibility:** semantic landmarks, one `<main>` per document, visible focus
  styles, 44px consent controls, a focus-trapped modal consent gate, Escape maps
  to "Essential only", reduced-motion support, and responsive layouts down to
  small phone widths.
- **Deployment:** Render blueprint (`render.yaml`), `/api/health`, required
  `HUMANONLY_SECRET`, allowlisted ingestion origins, and a documented ephemeral
  disk.

The disclaimer is enforced in the data model, not just the copy: the
`insufficient` state, the `overallProvisional` flag, and the exclusion of silent
and automated sessions from publisher sample volume are all part of the signed
payload.

## Challenges

The hardest problem was honesty at the edges.

- **Silence.** The first version turned a session with no input into
  "suspicious." That is wrong: a background tab, a screen reader, or a reader
  who simply does not move the mouse can all produce silence. I added a distinct
  `insufficient` state with 5% confidence, and stopped it from contributing to
  the trust score.
- **The provisional overall.** Without reader evidence, an overall number still
  looked authoritative. Capping it at 50 and marking it provisional made the
  absence of evidence visible instead of hiding it inside a weighted average.
- **Sample inflation.** Incremental SDK flushes were creating multiple sessions
  per page load. A per-page-load `sessionId` plus server-side upsert fixed the
  count without adding a persistent identifier.
- **CORS.** A browser SDK on another origin needs preflight and an allowlist,
  while attestations should stay publicly readable. Splitting read and write
  CORS made both true.
- **Honest demos.** The external publication is a distinct route and design, but
  it is still inside the same deployment. The UI now calls it a simulated
  integration rather than implying a second live host.
- **Time.** The demo had to stay small enough to finish and explain. I cut new
  features, kept the existing journal, and spent the remaining time on integrity,
  accessibility and a reproducible deploy.

## What I am proud of

- A scoring model a reader can argue with: every point is named, and every
  negative adjustment has a reason.
- The four-state model, especially `insufficient`. "We do not know" is a
  first-class result.
- Alternative input is credited. A keyboard-only or touch session can be
  supported without a single pointer sample.
- The privacy page and the consent gate describe the same data the code sends.
- The whole thing is inspectable: source, seed, API, signature headers and
  limitations in the product.

## What I learned

- An evidence product is mostly a language problem. The score is easy; naming
  what it can and cannot mean is the work.
- Accessibility is not a checklist at the end. It changes the model: if the
  system cannot see a mouse, it must have another way to credit attention.
- A demo that overclaims is worse than a smaller demo that is precise. Calling
  the external page "simulated" made the submission stronger, not weaker.

## Limitations and what is next

- **Sophisticated automation can imitate a hand.** Hardware-level automation and
  human click farms defeat behavioural signals. HumanOnly lowers confidence; it
  does not guarantee a person.
- **Provenance is process, not authorship.** A human can type or paste
  machine-generated writing. The label is declared and the record is evidence,
  not a certificate of originality.
- **The rules are hand-tuned.** They are explainable but not calibrated or
  independently audited. A real deployment needs adversarial testing and
  published error rates.
- **The signature is a prototype HMAC.** Production should use an asymmetric key
  so third parties can verify without holding the signing secret.
- **Persistence is ephemeral on the free tier.** A restart can reset collected
  sessions to the deterministic seed. The UI and docs say so.
- **The external integration is simulated on one origin.** True cross-site
  installation is designed for, but not demonstrated in this submission.

Next: a durable store, per-publisher key management, an accessibility audit with
real assistive-technology users, calibration against labelled traffic, and a
small verification CLI for signed attestations.

## Built with

`nextjs` `react` `typescript` `css` `esbuild` `render` `web-components`
`hmac` `json`

## Try it out

- Live app: <https://humanonly.onrender.com>
- Source: <https://github.com/the-dezeray/humanonly>
- Featured article:
  <https://humanonly.onrender.com/articles/the-quiet-web-is-being-rebuilt-by-hand>
- Evidence lab: <https://humanonly.onrender.com/demo/lab>
- Live signed receipt: <https://humanonly.onrender.com/demo/receipt>
- SDK and limitations: <https://humanonly.onrender.com/sdk>
- Privacy and data: <https://humanonly.onrender.com/privacy>
- Sample signed attestation:
  <https://humanonly.onrender.com/api/v1/articles/the-quiet-web-is-being-rebuilt-by-hand/attestation>

Demo account: `demo@humanonly.dev` / `humanonly`

> The demo runs on Render's free tier. The first request after an idle period can
> take 30–60 seconds to wake. The database is deterministic and rebuilds from the
> seed if the instance restarts; sessions collected before a reset are lost.

## Video

<https://github.com/the-dezeray/humanonly/releases/download/demo-v0.1/humanonly-demo.mp4>

2:55 · 1080p · synthetic narration. The same MP4 is in the `demo-v0.1` GitHub
release. If a YouTube/Vimeo link is required by the form, upload this file and
replace the URL above.

---

## Short version (if the form limits length)

HumanOnly is an evidence layer for online publishing. Authors record how a piece
was made; readers contribute consented, aggregate interaction evidence; publishers
carry a signed attestation and an embeddable badge. It is not an AI detector and
not a truth machine. Every point is attributed to a named signal, keyboard and
touch input are credited, and silence is recorded as `insufficient` rather than
suspicion. When no usable reader evidence exists, the overall score is capped at
50 and marked provisional. Built with Next.js, React, TypeScript and a
dependency-free browser SDK, deployed as one Node service on Render. The limits
are in the product: behavioural signals can be imitated, provenance is process
not authorship, and the free-tier disk is ephemeral.

## Deployed verification

Checked against <https://humanonly.onrender.com> on 12 Dec 2026:

- health endpoint returns JSON; 7 articles, 5 published
- signed attestation returns `Access-Control-Allow-Origin: *`, signature header,
  and `overallProvisional: false` for the featured article
- same-origin ingestion returns `200` with a supported assessment without
  needing an env allowlist
- foreign-origin ingestion returns `403`
- `consent: false` stores nothing
- isolated lab still shows the provisional `49*` overall
- live receipt, badge, privacy page and demo login all return `200`

## Submission checklist

Ready:

- [x] Public repo is live and matches the submitted app code.
- [x] Render URL is live and `/api/health` returns JSON.
- [x] Same-origin ingestion verified; no `HUMANONLY_ALLOWED_ORIGINS` needed for
      the built-in journal. Add it only for external publisher domains.
- [x] Video is public and under 3:00 (GitHub release MP4).
- [x] No unfilled service or video placeholders remain in this document.
- [x] Thumbnail generated at 3:2, 1280×853.
- [x] Description states: rules-based scoring, spoofability, simulated external
      demo, ephemeral persistence, HMAC prototype signature.
- [x] Demo credentials work on the deployed instance.

Still to do in the Devpost form:

- [ ] Paste the video URL (or the YouTube URL if the form requires it).
- [ ] Upload the 1280×853 thumbnail.
- [ ] Select **Grand Prize** only.
- [ ] Final phone-width check on the deployed URL (local 390px pass done).
- [ ] Rotate the Render API key after submission.
