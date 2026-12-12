import { hashPassword } from "./crypto";
import { assessInteraction } from "./scoring";
import type {
  Article,
  ArticleLabel,
  Database,
  EditStats,
  InteractionFeatures,
  ProvenanceEvent,
  Revision,
  StoredInteraction,
  User,
} from "./types";

const HOUR = 3_600_000;
const DAY = 86_400_000;
const now = Date.now();

const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const range = (rng: () => number, min: number, max: number) => min + rng() * (max - min);

const users: User[] = [
  {
    id: "usr_mara",
    handle: "mara",
    name: "Mara Voss",
    email: "mara@humanonly.dev",
    passwordHash: hashPassword("humanonly"),
    bio: "Writer in the north. Notes on slow software, the handmade web, and what attention is actually for.",
    role: "writer",
    avatarHue: 86,
    createdAt: iso(620 * DAY),
    links: [{ label: "Field notes", href: "/authors/mara" }],
  },
  {
    id: "usr_iris",
    handle: "iris",
    name: "Iris Calder",
    email: "iris@humanonly.dev",
    passwordHash: hashPassword("humanonly"),
    bio: "Archivist and essayist. Interested in what records leave out, and who gets to sign them.",
    role: "writer",
    avatarHue: 26,
    createdAt: iso(280 * DAY),
    links: [{ label: "Archive", href: "/authors/iris" }],
  },
  {
    id: "usr_sam",
    handle: "sam",
    name: "Sam Rivera",
    email: "demo@humanonly.dev",
    passwordHash: hashPassword("humanonly"),
    bio: "Product designer and occasional essayist. Building HumanOnly in public, one revision at a time.",
    role: "writer",
    avatarHue: 205,
    createdAt: iso(90 * DAY),
    links: [{ label: "HumanOnly", href: "/sdk" }],
  },
  {
    id: "usr_june",
    handle: "june",
    name: "June Alvarez",
    email: "june@thelongfield.example",
    passwordHash: hashPassword("humanonly"),
    bio: "Editor of The Long Field, a small journal about place, attention, and the things that do not scale.",
    role: "editor",
    avatarHue: 330,
    createdAt: iso(410 * DAY),
    links: [{ label: "The Long Field", href: "/demo/external" }],
  },
];

const quietWeb = `The loudest parts of the internet are optimized for the moment after arrival. The headline that stops the thumb. The modal that catches the exit. The recommendation that turns one minute into forty.

I have started to think of the quiet web as everything that happens underneath that economy.

## A different metric

Last winter I moved my reading into a folder of RSS feeds and a handful of newsletters written by people I have actually met. The change was not dramatic. Nobody sent me a certificate. But my reading began to feel like a practice again, something I chose rather than something that happened to me.

The interesting thing was not the absence of algorithms. It was the presence of evidence: a typo that survived three revisions, a footnote that linked to a book instead of a landing page, a paragraph that changed because the author had second thoughts in public.

Evidence of a person at work is not the same thing as proof of a person. That distinction matters. But it is enough to change how a page feels.

## What a handmade page carries

When someone builds a page by hand, small decisions accumulate. The line length is a little narrow because the writer reads on a laptop. The headings are inconsistent because they were added at different times. There is a link to a source that is not a competitor.

These are not quality signals in the way a search engine understands quality. They are traces.

- A draft that was revised after publication.
- A paragraph that begins again, because the first attempt did not survive.
- A correction that names the mistake instead of quietly deleting it.

A trust layer for the web should start here, with the traces that already exist, rather than with a black box that assigns a personhood score at the door.

> A signature can tell you that something was made. It cannot tell you what it cost.

## The narrow claim

The useful claim is not "this was written by a human." The useful claim is narrower and more defensible: here is what we observed about how this piece was made, how it was edited, and how readers interacted with it.

That claim will sometimes be wrong in interesting ways. A person can paste a model's draft and revise it for an hour. A person can type a model's sentences by hand. A machine can imitate a hand well enough to fool a casual reader.

The point is not to make lying impossible. The point is to make honesty legible.

## A smaller ambition

I do not want a badge that follows me across the web and pronounces me real. I want a small, boring record attached to a piece of writing: created over six days, revised five times, mostly typed, read by people who scrolled, paused, and came back.

That record does not settle the question of authorship. It gives the reader something better than a verdict. It gives them context.

The quiet web is not a place. It is a set of choices about what to make visible. Rebuilding it by hand means choosing, over and over, to leave the traces in.`;

const signatureEssay = `A content credential is a small act of faith. It says: this file has a history, and here is the part of that history we can verify.

That is genuinely useful. It is also easy to overread.

## What the signature covers

Modern provenance formats can bind a piece of media to a signing entity and a set of assertions. The signature can tell you that the bytes you received are the bytes that were signed. It can tell you which tool produced a manifest, and sometimes which edits happened after the initial capture.

It cannot tell you whether the person holding the pen was telling the truth.

I have spent enough time in archives to be suspicious of the clean document. A signed letter can be forged by its author. A photograph can be staged. A perfectly preserved file can be the least interesting object in the box.

## The difference between custody and character

Archivists talk about chain of custody: who held the record, when, and what changed. Chain of custody is not the same as character. A document can have an impeccable chain of custody and still be nonsense.

Provenance on the web has the same shape. We can know that a draft passed through an editor, that an image was not altered after export, that a model was used at a particular step. None of that tells us whether the result is worth reading, or whether the person who pressed publish understood what they were publishing.

This is not a reason to abandon provenance. It is a reason to be precise about what it is for.

## A better use of the tool

The most interesting use of content credentials is not at the moment of consumption. It is at the moment of correction.

Imagine a page that keeps a public record of what changed and why. Not a diff for its own sake, but a small ledger of editorial decisions: this claim was overstated; this paragraph was removed after a reader pointed out an error; this image was replaced with an unedited original.

That is provenance as a practice rather than a badge.

## The part I want to keep

I used a model to help me outline this essay. It suggested a structure, I rejected two of its sections, and the paragraph you are reading was typed on a train with the wifi off.

I am telling you this because the disclosure is part of the evidence. The label on this piece says AI-assisted. That label does not lower the value of the essay. It simply tells you where to look.

A signature can establish that a record exists. It cannot establish that the record is honest. The gap between those two things is where editorial work lives.`;

const fieldGuide = `Noticing is a skill, and like most skills it decays without use.

I have been keeping a small notebook for a year. Not a journal, exactly. More like a field guide to the ordinary. The rules are simple: one page a day, no photographs, no summaries of the news.

## The practice

The first month was terrible. I wrote things like "walked to the shop" and "the light was nice." Then I started paying attention to the specific.

- The sound a metal gate makes when it is opened slowly.
- The way the woman at the bakery counts change without looking.
- A sentence overheard on the bus that was grammatically perfect and completely false.

Specificity is not decoration. It is a way of proving to yourself that you were there.

## What it has to do with software

I design software for a living. Most of my job is deciding what to leave out. The notebook has made me better at that, because it has made me suspicious of summaries.

A dashboard is a summary. A recommendation is a summary. A trust score is a summary. All of them are useful, and all of them are lossy. The question is whether the summary leaves a path back to the thing it describes.

When we build a system that tells a reader "this page shows evidence of human participation," we are writing a summary. The reader deserves to see the evidence underneath it, not just the number.

## A small test

Before you publish something this week, write down one thing you noticed while making it. Not a justification. An observation.

The observation does not need to appear in the final piece. It is there to remind you that the work happened in a body, in a place, at a particular time.

That is the only kind of provenance I trust completely.`;

const infrastructureEssay = `Every publishing platform eventually asks its writers to move in.

Bring your archive. Bring your audience. Bring your habits. The platform will provide the pipes, the templates, and the growth chart. In exchange, it will hold the keys to the front door.

I understand the appeal. I have moved in before. But the older I get, the more interested I am in infrastructure that assumes I might leave.

## What portability actually means

Portability is usually described as an export button. That is the minimum, not the standard.

Real portability means that the identity of a piece is not owned by the platform that displays it. A canonical URL, a durable identifier, a signatures file, a plain-text archive. The ability to say: this essay exists independently of the interface you are reading it in.

This is not a new idea. It is what the web was supposed to be.

## The small, honest stack

For the last two years I have run my own site on a server that costs less than a takeaway dinner each month. It is not fast. It is not clever. It goes down sometimes when I update it.

But it has a property that matters more than speed: the record of what I published is mine, and the evidence of how I made it does not belong to a growth team.

That is the kind of infrastructure I want to see more of. Not another walled garden with a nice typeface. Small systems that make a narrow promise and keep it.

## A trust layer should be a exit ramp

The best trust layer for independent publishing is not a destination. It is a set of portable claims that can travel with a piece: this was the creation process, this was the editing history, this is how readers responded.

A publisher should be able to install the layer, display the evidence, and leave without losing the record. If the trust layer only works while you are inside it, it is not infrastructure. It is a landlord with better branding.

I want a web where the evidence of human work is small, inspectable, and portable. That is a more modest ambition than fixing the internet. It is also the only version I can imagine sustaining.`;

const longField = `The field behind the house is not a field in the agricultural sense. It is a strip of unclaimed ground between a road and a row of new houses, maybe forty metres across, full of thistle and a single apple tree that nobody planted on purpose.

I walk there most mornings before the traffic starts.

## The inventory

There is a fox, or there are several foxes and I have only ever seen one. There is a drainage ditch that fills after rain and empties in a day. There is a plastic crate that has been in the same place for three years, slowly becoming part of the landscape.

The field is not wild. It is what happens when a piece of land is left alone long enough to develop opinions.

## Attention as maintenance

I started writing things down because I kept forgetting what the field looked like in a particular week. The notes are not beautiful. Most of them are lists.

- Hawthorn in leaf, blackthorn still bare.
- Two magpies on the fence, one with a damaged tail.
- The apple tree has more blossom on the road side.

Keeping the list has changed the walk. I notice more because I know I will have to write something down. That is a small, slightly ridiculous kind of accountability.

## A note on publishing

This piece is published on a site that does not belong to HumanOnly. The page you are reading was built by hand, and the evidence attached to it travels with it through a small script.

I like that the record of my attention can be portable. The field does not care. But the reader might.

If you have a patch of unclaimed ground near you, I recommend walking it regularly. Learn the drainage. Notice what comes back.`;

interface ArticleSeed {
  article: Omit<Article, "editStats"> & { editStats: EditStats };
  revisionCount: number;
  interactions: { human: number; partial: number; bots: number; stealth: number };
}

function makeStats(
  sessions: number,
  activeHours: number,
  typed: number,
  pasted: number,
  pasteEvents: number,
  firstDaysAgo: number,
  publishDaysAgo: number,
): EditStats {
  return {
    sessions,
    activeMs: Math.round(activeHours * HOUR),
    typedChars: typed,
    pastedChars: pasted,
    keyEvents: Math.round(typed * 1.04),
    pasteEvents,
    firstEditAt: iso(firstDaysAgo * DAY),
    lastEditAt: iso(publishDaysAgo * DAY),
  };
}

const articles: ArticleSeed[] = [
  {
    article: {
      id: "art_quiet_web",
      slug: "the-quiet-web-is-being-rebuilt-by-hand",
      title: "The quiet web is being rebuilt by hand",
      excerpt:
        "Not a destination, but a set of choices about what to make visible. On traces, revision, and the small evidence that a person was here.",
      content: quietWeb,
      authorId: "usr_mara",
      label: "human-created" as ArticleLabel,
      status: "published",
      tags: ["Craft", "The web", "Attention"],
      cover: "quiet",
      createdAt: iso(12 * DAY),
      updatedAt: iso(3 * DAY + 4 * HOUR),
      publishedAt: iso(3 * DAY),
      editStats: makeStats(7, 5.2, 18_400, 2_200, 2, 12, 3),
    },
    revisionCount: 6,
    interactions: { human: 12, partial: 1, bots: 1, stealth: 0 },
  },
  {
    article: {
      id: "art_signature",
      slug: "what-a-signature-cant-tell-you",
      title: "What a signature can't tell you",
      excerpt:
        "Content credentials can prove custody. They cannot prove character. A note on provenance, disclosure, and the gap where editorial work lives.",
      content: signatureEssay,
      authorId: "usr_iris",
      label: "ai-assisted" as ArticleLabel,
      status: "published",
      tags: ["Provenance", "Archives", "AI"],
      cover: "signature",
      createdAt: iso(9 * DAY),
      updatedAt: iso(6 * DAY + 2 * HOUR),
      publishedAt: iso(6 * DAY),
      editStats: makeStats(4, 2.2, 7_200, 5_800, 4, 9, 6),
    },
    revisionCount: 5,
    interactions: { human: 7, partial: 2, bots: 1, stealth: 1 },
  },
  {
    article: {
      id: "art_noticing",
      slug: "a-field-guide-to-noticing",
      title: "A field guide to noticing",
      excerpt:
        "One page a day, no photographs, no summaries of the news. A small practice for proving to yourself that you were there.",
      content: fieldGuide,
      authorId: "usr_sam",
      label: "human-created" as ArticleLabel,
      status: "published",
      tags: ["Practice", "Design"],
      cover: "noticing",
      createdAt: iso(13 * DAY),
      updatedAt: iso(10 * DAY),
      publishedAt: iso(10 * DAY),
      editStats: makeStats(3, 1.4, 6_100, 120, 1, 13, 10),
    },
    revisionCount: 5,
    interactions: { human: 4, partial: 1, bots: 0, stealth: 0 },
  },
  {
    article: {
      id: "art_infrastructure",
      slug: "the-case-for-small-honest-infrastructure",
      title: "The case for small, honest infrastructure",
      excerpt:
        "A trust layer should be an exit ramp, not a destination. On portable evidence and systems that assume you might leave.",
      content: infrastructureEssay,
      authorId: "usr_mara",
      label: "human-created" as ArticleLabel,
      status: "published",
      tags: ["Infrastructure", "Independence"],
      cover: "infrastructure",
      createdAt: iso(22 * DAY),
      updatedAt: iso(16 * DAY),
      publishedAt: iso(16 * DAY),
      editStats: makeStats(5, 3.4, 14_800, 300, 1, 22, 16),
    },
    revisionCount: 6,
    interactions: { human: 8, partial: 0, bots: 0, stealth: 1 },
  },
  {
    article: {
      id: "art_long_field",
      slug: "notes-from-the-long-field",
      title: "Notes from the long field",
      excerpt:
        "A strip of unclaimed ground, a drainage ditch, and a plastic crate becoming part of the landscape. Published outside HumanOnly.",
      content: longField,
      authorId: "usr_june",
      label: "human-created" as ArticleLabel,
      status: "published",
      tags: ["Place", "Attention"],
      cover: "longfield",
      createdAt: iso(10 * DAY),
      updatedAt: iso(4 * DAY),
      publishedAt: iso(4 * DAY),
      editStats: makeStats(6, 4.1, 16_500, 400, 1, 10, 4),
      externalSiteId: "long-field",
      hiddenFromFeed: true,
    },
    revisionCount: 7,
    interactions: { human: 7, partial: 0, bots: 1, stealth: 0 },
  },
  {
    article: {
      id: "art_lab_bench",
      slug: "evidence-lab-bench",
      title: "The evidence lab bench",
      excerpt:
        "An isolated draft used by the evidence lab. Sessions sent here never touch a published piece.",
      content: `This draft exists as a bench for the evidence lab.

## Why it is isolated

Every session sent from the lab is stored here, not on a published article. That keeps the journal's live evidence clean while the lab demonstrates how the same API assesses a person, a keyboard-only reader, and a script.

## What it is not

This is not a publication and it is not a verdict. It is a workbench.`,
      authorId: "usr_sam",
      label: "human-created" as ArticleLabel,
      status: "draft",
      tags: ["Lab"],
      cover: "notebook",
      createdAt: iso(5 * DAY),
      updatedAt: iso(1 * DAY),
      editStats: makeStats(2, 0.7, 1_450, 0, 0, 5, 1),
      hiddenFromFeed: true,
    },
    revisionCount: 2,
    interactions: { human: 0, partial: 0, bots: 0, stealth: 0 },
  },
  {
    article: {
      id: "art_notebook_draft",
      slug: "on-keeping-a-paper-notebook",
      title: "On keeping a paper notebook",
      excerpt:
        "A draft about analog tools, bad handwriting, and why the first page is always wasted.",
      content: `There is no good reason for me to keep a paper notebook.

## The first page problem

Every notebook begins with a wasted page. I have decided this is not a failure but a tax.

I write down the date, the weather, and one sentence that I will later find embarrassing. Then the notebook is officially started.

## What paper is for

Paper is for the thought before it is ready to be a sentence.`,
      authorId: "usr_sam",
      label: "human-created" as ArticleLabel,
      status: "draft",
      tags: ["Practice"],
      cover: "notebook",
      createdAt: iso(2 * DAY),
      updatedAt: iso(40 * 60_000),
      editStats: makeStats(1, 0.4, 680, 0, 0, 2, 2),
    },
    revisionCount: 1,
    interactions: { human: 0, partial: 0, bots: 0, stealth: 0 },
  },
];

function makeFeatures(rng: () => number, kind: "human" | "partial" | "bot" | "stealth"): InteractionFeatures {
  if (kind === "human") {
    const keyboardReader = rng() > 0.72;
    const touchReader = !keyboardReader && rng() > 0.82;
    const pointer = !keyboardReader && !touchReader;
    return {
      pointerSamples: pointer ? Math.round(range(rng, 140, 620)) : 0,
      pointerDistance: pointer ? Math.round(range(rng, 2_400, 9_800)) : 0,
      pointerEntropy: pointer ? range(rng, 0.38, 0.66) : 0,
      pointerVelocityVariance: pointer ? range(rng, 0.28, 0.58) : 0,
      pointerStraightness: pointer ? range(rng, 0.36, 0.72) : 0,
      clicks: Math.round(range(rng, 3, 11)),
      clickIntervalVariance: range(rng, 0.32, 0.78),
      scrollEvents: Math.round(range(rng, 24, 110)),
      scrollVariance: range(rng, 0.3, 0.85),
      keyEvents: keyboardReader ? Math.round(range(rng, 160, 620)) : Math.round(range(rng, 0, 30)),
      keyIntervalVariance: keyboardReader ? range(rng, 0.4, 0.9) : range(rng, 0.3, 0.7),
      focusChanges: Math.round(range(rng, 1, 5)),
      activeMs: Math.round(range(rng, 55_000, 520_000)),
      visibilityChanges: Math.round(range(rng, 0, 3)),
      timeToFirstInteractionMs: Math.round(range(rng, 450, 3_600)),
      automatedFlag: false,
      touchEvents: touchReader ? Math.round(range(rng, 20, 160)) : 0,
      inputMethod: keyboardReader ? "keyboard" : touchReader ? "touch" : "mixed",
    };
  }

  if (kind === "partial") {
    return {
      pointerSamples: Math.round(range(rng, 2, 6)),
      pointerDistance: Math.round(range(rng, 80, 260)),
      pointerEntropy: range(rng, 0.08, 0.2),
      pointerVelocityVariance: range(rng, 0.1, 0.3),
      pointerStraightness: range(rng, 0.7, 0.9),
      clicks: Math.round(range(rng, 2, 5)),
      clickIntervalVariance: range(rng, 0.3, 0.6),
      scrollEvents: Math.round(range(rng, 6, 18)),
      scrollVariance: range(rng, 0.35, 0.7),
      keyEvents: 0,
      keyIntervalVariance: 0,
      focusChanges: Math.round(range(rng, 0, 2)),
      activeMs: Math.round(range(rng, 7_000, 18_000)),
      visibilityChanges: 0,
      timeToFirstInteractionMs: Math.round(range(rng, 200, 1_200)),
      automatedFlag: false,
      touchEvents: 0,
      inputMethod: "pointer",
    };
  }

  const automated = kind === "bot";
  return {
    pointerSamples: Math.round(range(rng, 40, 340)),
    pointerDistance: Math.round(range(rng, 3_000, 11_000)),
    pointerEntropy: range(rng, 0.005, 0.055),
    pointerVelocityVariance: range(rng, 0.008, 0.05),
    pointerStraightness: range(rng, 0.975, 0.999),
    clicks: Math.round(range(rng, 14, 70)),
    clickIntervalVariance: range(rng, 0.006, 0.045),
    scrollEvents: Math.round(range(rng, 0, 4)),
    scrollVariance: range(rng, 0.005, 0.04),
    keyEvents: 0,
    keyIntervalVariance: 0,
    focusChanges: 0,
    activeMs: Math.round(range(rng, 1_800, 8_000)),
    visibilityChanges: 0,
    timeToFirstInteractionMs: Math.round(range(rng, 4, 70)),
    automatedFlag: automated,
    touchEvents: 0,
    inputMethod: "pointer",
  };
}

function buildProvenance(seed: ArticleSeed, index: number): ProvenanceEvent[] {
  const article = seed.article;
  const published = article.publishedAt ? new Date(article.publishedAt).getTime() : now;
  const first = new Date(article.editStats.firstEditAt).getTime();
  const span = Math.max(published - first, HOUR);
  const events: ProvenanceEvent[] = [
    {
      id: `prov_${index}_draft`,
      articleId: article.id,
      type: "draft_created",
      at: new Date(first).toISOString(),
      note: "Draft created in the HumanOnly editor.",
    },
    {
      id: `prov_${index}_session_a`,
      articleId: article.id,
      type: "edit_session",
      at: new Date(first + span * 0.08).toISOString(),
      note: "Focused writing session · 46 minutes.",
      meta: { minutes: 46, typed: Math.round(article.editStats.typedChars * 0.18) },
    },
    {
      id: `prov_${index}_session_b`,
      articleId: article.id,
      type: "edit_session",
      at: new Date(first + span * 0.34).toISOString(),
      note: "Revision session · 31 minutes.",
      meta: { minutes: 31, typed: Math.round(article.editStats.typedChars * 0.12) },
    },
  ];

  if (article.editStats.pastedChars > 1_000) {
    events.push({
      id: `prov_${index}_paste`,
      articleId: article.id,
      type: "paste",
      at: new Date(first + span * 0.2).toISOString(),
      note: `Paste recorded · ${Math.round(article.editStats.pastedChars).toLocaleString()} characters.`,
      meta: { chars: article.editStats.pastedChars },
    });
  }

  const revisionNotes = [
    "Opened with a narrower claim.",
    "Restructured the middle section.",
    "Cut a paragraph that repeated the intro.",
    "Tightened the closing argument.",
    "Corrected a source reference.",
    "Line edit · rhythm and repetition.",
    "Final pass before publication.",
    "Post-publication correction.",
  ];
  for (let i = 0; i < seed.revisionCount; i += 1) {
    events.push({
      id: `prov_${index}_rev_${i}`,
      articleId: article.id,
      type: "revision",
      at: new Date(first + span * (0.22 + (0.7 * (i + 1)) / (seed.revisionCount + 1))).toISOString(),
      note: revisionNotes[i % revisionNotes.length],
      meta: { wordCount: 900 + i * 47 },
    });
  }

  if (article.publishedAt) {
    events.push({
      id: `prov_${index}_publish`,
      articleId: article.id,
      type: "publish",
      at: article.publishedAt,
      note: "Published from the HumanOnly editor.",
      meta: { label: article.label },
    });
  }

  return events.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

export function buildSeedDatabase(): Database {
  const revisions: Revision[] = [];
  const provenance: ProvenanceEvent[] = [];
  const interactions: StoredInteraction[] = [];
  const rng = mulberry32(20_260_412);

  articles.forEach((seed, articleIndex) => {
    const article = seed.article;
    const first = new Date(article.editStats.firstEditAt).getTime();
    const published = article.publishedAt ? new Date(article.publishedAt).getTime() : now;
    const span = Math.max(published - first, HOUR);
    const image = article.content.slice(0, 140);

    for (let i = 0; i < seed.revisionCount; i += 1) {
      revisions.push({
        id: `rev_${articleIndex}_${i}`,
        articleId: article.id,
        title: article.title,
        preview: image,
        wordCount: 780 + i * 53 + articleIndex * 11,
        source: i === 0 && article.editStats.pasteEvents > 0 ? "mixed" : "manual",
        createdAt: new Date(first + span * (0.18 + (0.72 * (i + 1)) / (seed.revisionCount + 1))).toISOString(),
      });
    }

    provenance.push(...buildProvenance(seed, articleIndex));

    if (article.status === "draft") return;

    const kinds: Array<"human" | "partial" | "bot" | "stealth"> = [];
    for (let i = 0; i < seed.interactions.human; i += 1) kinds.push("human");
    for (let i = 0; i < seed.interactions.partial; i += 1) kinds.push("partial");
    for (let i = 0; i < seed.interactions.bots; i += 1) kinds.push("bot");
    for (let i = 0; i < seed.interactions.stealth; i += 1) kinds.push("stealth");

    const publishTime = article.publishedAt ? new Date(article.publishedAt).getTime() : now;
    const windowStart = Math.max(publishTime, now - 2.4 * DAY);

    kinds.forEach((kind, i) => {
      const features = makeFeatures(rng, kind);
      const assessment = assessInteraction(features);
      const created = new Date(windowStart + ((now - windowStart) * (i + 0.5)) / (kinds.length + 1));
      interactions.push({
        id: `int_${articleIndex}_${i}`,
        siteId: article.externalSiteId ?? "humanonly-blog",
        articleId: article.id,
        visitorId: `seed_${articleIndex}_${i}_${Math.round(rng() * 1e6)}`,
        features,
        assessment,
        consent: true,
        createdAt: created.toISOString(),
      });
    });
  });

  return {
    version: 1,
    users,
    authSessions: [],
    articles: articles.map((seed) => seed.article),
    revisions,
    provenance,
    interactions,
    externalSites: [
      {
        id: "long-field",
        name: "The Long Field",
        domain: "thelongfield.example",
        description: "A small journal about place and attention. Integrated with the HumanOnly SDK.",
      },
    ],
  };
}
