# @humanonly/sdk

A small, dependency-free browser SDK for collecting **consented, aggregate
interaction evidence** and displaying a signed HumanOnly attestation.

> Evidence, not proof. The SDK does not identify people, does not read what
> anyone types, and does not join activity across sites.
>
> This is prototype source, not a published npm package. The name is a
> placeholder; build the bundle from this repository.

## What it does

- Shows a consent gate before collecting anything (shadow DOM, two honest
  choices, modal focus trap, Escape selects "Essential only").
- Reduces a session to 18 aggregate features — timing, movement and attention.
- Sends one JSON packet to `POST /api/v1/interactions`, tagged with a
  per-page-load `sessionId` so incremental flushes upsert one session.
- Registers `<humanonly-badge>`, an iframe-isolated attestation card.
- Can auto-initialise from `<script data-humanonly>` attributes.

## What it never collects

- Keystrokes or typed text
- Raw pointer or touch coordinates
- Page contents or reading history
- Cross-site identifiers or profiles
- Anything from a page where consent was not granted

## Install

The prototype ships a prebuilt IIFE at `/sdk/humanonly.js` (17.3 kB minified):

```html
<script
  src="https://your-humanonly-host/sdk/humanonly.js"
  data-humanonly
  data-article="art_long_field"
  data-site-id="long-field"
  data-endpoint="https://your-humanonly-host"
  data-consent="true"
  defer
></script>

<humanonly-badge
  article="art_long_field"
  site-id="long-field"
  endpoint="https://your-humanonly-host"
></humanonly-badge>
```

The publication's origin must be listed in the server's
`HUMANONLY_ALLOWED_ORIGINS`. Reads are public; ingestion answers CORS preflight
and rejects non-allowlisted origins.

Or import the class:

```ts
import { HumanOnly } from "@humanonly/sdk";

const human = new HumanOnly({
  siteId: "the-long-field",
  endpoint: "https://humanonly.example",
  consentRequired: true,
  privacyUrl: "/privacy",
});

human.init({
  articleId: "art_long_field",
  onAssessment: (assessment) => console.log(assessment.state, assessment.score),
});
```

## API

```ts
new HumanOnly(options)
  .init({ articleId, onAssessment })
  .resetConsent()        // clear the stored choice, reopen the gate
  .flushNow()            // send the current aggregate packet
  .getAssessment(id?)    // GET the signed attestation
  .getSignals()          // inspect the local aggregate packet
```

DOM events: `humanonly:ready`, `humanonly:consent`, `humanonly:assessment`.

Assessment states are `supported`, `uncertain`, `suspicious` and `insufficient`.
`insufficient` means no usable interaction evidence was observed; it is never a
bot verdict. Points are never deducted for a missing input method — keyboard and
touch sessions are credited on their own terms.

Consent is stored under the single key `humanonly_consent_v1`. Visitor IDs are
random and namespaced per site (`humanonly_visitor_<siteId>`); the same browser
gets a different ID on a different publication. Session IDs are regenerated per
page load and are used only to merge incremental flushes.

The default privacy link points at `/privacy` on the HumanOnly host. Override it
with `privacyUrl` if your publication hosts its own notice.

## Badge

```html
<humanonly-badge
  article="art_long_field"
  site-id="long-field"
  theme="light"
  endpoint="https://humanonly.example"
></humanonly-badge>
```

The element renders a same-origin iframe at `/embed/badge/:article` so host CSS
cannot distort the attestation. Fixed height: 226px.

## Build

From the repository root:

```sh
pnpm build:sdk
```

This bundles `src/index.ts` to `public/sdk/humanonly.js`.

## Limitations

- Sophisticated automation can imitate human movement.
- Behavioural evidence cannot prove authorship.
- The scoring rules are explainable heuristics, not a trained or audited model.
- A missing pointer trace is never, by itself, treated as automation.
- A silent session is recorded as `insufficient`, not `suspicious`.
- The consent gate is an integrator obligation as much as a UI. Setting
  `consentRequired: false` shifts that obligation to the publisher.
- The signature is a prototype HMAC, not a production certificate.
