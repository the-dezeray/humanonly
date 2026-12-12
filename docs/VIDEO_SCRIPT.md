# HumanOnly — 3-minute demo video

**Final render:** 2:55, 1920×1080, 30fps, synthetic narration
(`en-US-AndrewNeural`). Public MP4:
<https://github.com/the-dezeray/humanonly/releases/download/demo-v0.1/humanonly-demo.mp4>.

This document is the recording script and shot list used for that render. Keep it
for a re-record; the timed section order is home → article consent and reader
evidence → live receipt → evidence lab → SDK → privacy → simulated external
badge → limitations → end card.

Target length: **2:48–2:55** (hard limit 3:00). Record at 1920×1080, 30fps.
Speak at a calm pace; the on-screen action carries the argument.

## Before you record

1. `pnpm seed` — reset the demo to a known state.
2. `pnpm dev` — run on `http://localhost:3000`.
3. Close extra tabs, hide bookmarks, set the browser to 100% zoom.
4. Log in once (`demo@humanonly.dev` / `humanonly`) so the header is settled.
5. Clear `humanonly_consent_v1` from local storage if you want the consent
   dialog to appear again on the featured article.
6. Record two takes: one of the article, one of the lab. Cut between them.

The first lab visit should show **Overall now 49\*** — the asterisk is the
provisional cap. That is a feature, not a glitch.

---

## Shot list and narration

### 0:00–0:16 — The problem

**Screen:** Home page hero (`/`). Slow scroll from the headline to the three
question rows (Bot detection / AI detection / HumanOnly).

**Narration:**
> Publishing platforms can tell you a page loaded. They cannot tell you whether
> anyone was really there. Bot detection blocks first and explains later. AI
> detection guesses at the text. HumanOnly asks a narrower, more useful
> question: what evidence of human participation actually exists?

### 0:16–0:32 — The product

**Screen:** Stay on home. Point at the hero ribbon and the attestation table.

**Narration:**
> HumanOnly is an evidence layer for publishing. Authors record how a piece was
> made. Readers contribute consented, aggregate interaction evidence. Publishers
> carry a signed attestation and a badge that can travel with the work. The claim
> is evidence, not proof.

### 0:32–1:14 — The reader side

**Screen:** Open
`/articles/the-quiet-web-is-being-rebuilt-by-hand`. The consent dialog appears
bottom-right. Pause for two seconds so the copy is readable. Click **Allow
signals**. Move the pointer in a curve, scroll down slowly, pause, scroll a
little more.

**Narration:**
> The SDK asks before it collects anything. Aggregates only: movement, timing,
> scroll rhythm, attention. No keystrokes, no text, no raw coordinates, no
> cross-site profile. If I choose essential only, nothing is stored.
>
> After a few seconds, the reader rail updates with my own session. It shows a
> state, a confidence value, and the exact components behind the score. Notice
> that a missing input method is never treated as automation: keyboard and touch
> sessions are credited on their own terms.

**Screen:** Scroll to the evidence section. Hover the score ring and signal
bars. Then open
`/api/v1/articles/the-quiet-web-is-being-rebuilt-by-hand/attestation` in a new
tab for three seconds.

**Narration:**
> The same record is public JSON, signed with an HMAC and returned with
> signature headers. Anyone can inspect it. The signature proves the payload is
> the payload the server produced; it does not prove the reader was human.

### 1:14–1:58 — The evidence lab

**Screen:** Open `/demo/lab`. Point at **49\*** and the isolated bench copy. Click
**A person, reading**. Let the result render; scroll just enough to show the
component breakdown. Click **A person, keyboard only**; show that it is still
supported without a pointer. Then click **A stealthy script** and **A headless
browser**, showing the suspicious results and the filtered count.

**Narration:**
> The lab sends four realistic sessions through the same production rules. A
> person reading: supported. A keyboard-only reader with no pointer trace at
> all: also supported, because alternative input earns equivalent credit. A
> script imitating a hand: suspicious, with the mechanical movement and uniform
> cadence named. A headless browser: flagged and filtered out.
>
> Every point is attributed. Suspicious sessions are reported, then excluded
> from the trust score, so a traffic burst cannot move the number. And when
> there is no usable reader evidence, the overall score is capped at fifty and
> marked provisional. Silence is not a verdict.

### 1:58–2:26 — The integration

**Screen:** Open `/sdk`. Scroll to the script snippet and the state table. Then
open `/privacy` and scroll through the collected / never-collected lists. If
time allows, open `/embed/badge/the-quiet-web-is-being-rebuilt-by-hand`.

**Narration:**
> The integration is one script tag or a module import. Reads are public; writes
> require an allowlisted origin and answer CORS preflight, so the SDK can run on
> a publisher's own domain. Incremental flushes share a session id, so they
> update one session instead of inflating the sample.
>
> The privacy page lists every field. The badge is an isolated iframe, so host
> CSS cannot distort the evidence. The prototype ships as a single Render
> service with a deterministic seed. The free disk is ephemeral, and the app
> says so.

### 2:26–2:50 — Limits and close

**Screen:** Return to `/sdk#limitations`. Hold on the limitations list. End on
the HumanOnly logo or the home hero.

**Narration:**
> The limits are part of the product. Sophisticated automation can imitate a
> hand. A human can paste a machine's words. Short sessions and assistive
> technology lower confidence, not character. HumanOnly is not an AI detector
> and not a truth machine.
>
> It is a small, inspectable record of what was observed, how confident the
> system is, and what it cannot conclude. Evidence, not proof.

### 2:50–2:55 — End card

**Screen:** Static end card (optional, 5 seconds):

```
HumanOnly
Evidence, not proof.
github.com/the-dezeray/humanonly
```

---

## Optional shorter cut (2:10)

If the recording runs long, drop the `/privacy` section and one lab case. Keep:

1. Problem + product (0:00–0:30)
2. Consent + reader evidence + signed JSON (0:30–1:10)
3. Lab: human, keyboard-only, script (1:10–1:45)
4. SDK/CORS + provisional cap (1:45–2:00)
5. Limits + close (2:00–2:10)

## Recording notes

- Use OBS **Display Capture** at 1080p, 30fps, CQP 20. Record to MKV, remux to
  MP4 after.
- Hide the OBS preview and any notifications.
- Keep the pointer movement deliberate. Avoid rapid jitter; it makes the
  encoding noisy and the narration harder to follow.
- If a live session does not update, wait ten seconds for the next flush or
  click once. Do not reload mid-sentence.
- If you use text-to-speech, generate one sentence at a time so pauses land on
  the cuts. Keep the same voice throughout.
- Check the final file duration with `ffprobe -show_entries format=duration`.
  Anything at or above 3:00 must be cut.

## Assets to have ready

- Public repo: <https://github.com/the-dezeray/humanonly>
- Render URL: <https://humanonly.onrender.com>
- Devpost thumbnail: 3:2 image, at least 1280×854. Use the home hero at
  1440×960.
