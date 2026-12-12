import type {
  Article,
  AudienceAssessment,
  AuthorParticipation,
  InteractionFeatures,
  ParticipationAssessment,
  ProvenanceAssessment,
  ProvenanceEvent,
  PublisherAssessment,
  Reason,
  SignalComponent,
  StoredInteraction,
  User,
} from "./types";

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));

const round = (value: number, places = 0) => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

const mean = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

const varianceOf = (values: number[]) => {
  if (values.length < 2) return 0;
  const average = mean(values);
  return mean(values.map((value) => (value - average) ** 2));
};

const formatDuration = (ms: number) => {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)}m`;
  return `${round(ms / 3_600_000, 1)}h`;
};

const formatCount = (value: number) =>
  value >= 1000 ? `${round(value / 1000, 1)}k` : `${Math.round(value)}`;

/**
 * Explainable, rules-based assessment of a single visitor session.
 * This intentionally does not claim to identify a person. It returns
 * evidentiary support, with a confidence and explicit limitations.
 */
export function assessInteraction(features: InteractionFeatures): AudienceAssessment {
  const pointerPresent = features.pointerSamples >= 8;
  const keyPresent = features.keyEvents >= 5;
  const touchPresent = features.touchEvents >= 2;
  const clickPresent = features.clicks > 0;
  const altInput = !pointerPresent && (keyPresent || touchPresent);
  const anyInput =
    pointerPresent ||
    keyPresent ||
    touchPresent ||
    clickPresent ||
    features.scrollEvents > 0;

  const components: SignalComponent[] = [];
  const reasons: Reason[] = [];

  if (!anyInput) {
    return {
      score: 0,
      state: "insufficient",
      confidence: 0.05,
      headline: "Not enough interaction evidence to assess this session.",
      components: [
        {
          key: "breadth",
          label: "Interaction breadth",
          score: 0,
          max: 18,
          note: "No pointer, touch, keyboard or scroll activity recorded.",
        },
      ],
      reasons: [
        {
          tone: "attention",
          title: "No interaction evidence",
          detail:
            "A silent session can be entirely legitimate (for example, a background tab). It is recorded as insufficient evidence, never as automation.",
        },
      ],
    };
  }

  let score = 0;

  // 1. Interaction breadth (18)
  let breadth = 0;
  if (pointerPresent) breadth += 6;
  if (clickPresent) breadth += 4;
  if (features.scrollEvents > 2) breadth += 4;
  if (keyPresent || touchPresent) breadth += 2;
  if (features.focusChanges > 0) breadth += 2;
  breadth = clamp(breadth, 0, 18);
  score += breadth;
  components.push({
    key: "breadth",
    label: "Interaction breadth",
    score: round(breadth),
    max: 18,
    note: `${[pointerPresent && "pointer", touchPresent && "touch", keyPresent && "keyboard", features.scrollEvents > 2 && "scroll"]
      .filter(Boolean)
      .join(" · ") || "no channels"}`,
  });

  // 2. Pointer dynamics (22) — alternative input receives equivalent credit
  let pointer = 0;
  if (pointerPresent) {
    pointer =
      clamp(features.pointerEntropy / 0.55) * 9 +
      clamp(features.pointerVelocityVariance / 0.45) * 7 +
      (1 - clamp((features.pointerStraightness - 0.7) / 0.3)) * 4 +
      clamp(features.pointerSamples / 120) * 2;
    pointer = clamp(pointer, 0, 22);
  } else if (altInput) {
    pointer = clamp(18 + (features.keyEvents + features.touchEvents) / 160, 18, 20);
    reasons.push({
      tone: "positive",
      title: "Alternative input credited",
      detail:
        "No pointer trace was required. Keyboard or touch interaction was assessed on its own terms so assistive-technology and mobile readers are not penalised.",
    });
  }
  score += pointer;
  components.push({
    key: "pointer",
    label: "Pointer dynamics",
    score: round(pointer),
    max: 22,
    note: pointerPresent
      ? `entropy ${round(features.pointerEntropy, 2)} · velocity variation ${round(features.pointerVelocityVariance, 2)} · straightness ${round(features.pointerStraightness, 2)}`
      : altInput
        ? "Alternative-input credit applied."
        : "No pointer or alternative interaction.",
  });

  // 3. Timing irregularity (18)
  const timingSignals: number[] = [];
  if (features.clicks > 1) timingSignals.push(features.clickIntervalVariance);
  if (features.keyEvents > 3) timingSignals.push(features.keyIntervalVariance);
  if (features.scrollEvents > 3) timingSignals.push(features.scrollVariance);
  const timingVariation = mean(timingSignals);
  const timing = timingSignals.length
    ? clamp(timingVariation / 0.45) * 18
    : altInput
      ? 8
      : 3;
  score += timing;
  components.push({
    key: "timing",
    label: "Timing irregularity",
    score: round(timing),
    max: 18,
    note: timingSignals.length
      ? `coefficient of variation ${round(timingVariation, 2)} across ${timingSignals.length} timing channel${timingSignals.length === 1 ? "" : "s"}`
      : "Not enough repeated events to establish a rhythm.",
  });

  // 4. Dwell (16)
  let dwell = 0;
  if (features.activeMs >= 1_800_000) dwell = 12;
  else if (features.activeMs >= 180_000) dwell = 16;
  else if (features.activeMs >= 30_000) dwell = 14;
  else if (features.activeMs >= 8_000) dwell = 9;
  else if (features.activeMs >= 2_000) dwell = 4;
  score += dwell;
  components.push({
    key: "dwell",
    label: "Active dwell",
    score: dwell,
    max: 16,
    note: `${formatDuration(features.activeMs)} of visible, active time.`,
  });

  // 5. Coherence (14)
  let coherence = 0;
  const firstInteraction = features.timeToFirstInteractionMs;
  if (firstInteraction >= 250 && firstInteraction <= 8_000) coherence += 4;
  else if (firstInteraction > 8_000 && firstInteraction <= 25_000) coherence += 2;

  const minutesActive = Math.max(features.activeMs, 1) / 60_000;
  const clicksPerMinute = features.clicks / minutesActive;
  if (features.clicks > 0 && clicksPerMinute >= 0.15 && clicksPerMinute <= 35) coherence += 4;
  else if (features.clicks > 0 && clicksPerMinute <= 60) coherence += 2;

  const scrollsPerMinute = features.scrollEvents / minutesActive;
  if (features.scrollEvents === 0) coherence += 1;
  else if (scrollsPerMinute >= 0.5 && scrollsPerMinute <= 120) coherence += 3;
  else if (scrollsPerMinute <= 200) coherence += 1;

  if (features.focusChanges > 0) coherence += 2;
  if (features.visibilityChanges > 0) coherence += 1;
  coherence = clamp(coherence, 0, 14);
  score += coherence;
  components.push({
    key: "coherence",
    label: "Engagement coherence",
    score: round(coherence),
    max: 14,
    note: `${formatCount(clicksPerMinute)} clicks/min · ${formatCount(scrollsPerMinute)} scrolls/min · first input at ${formatDuration(firstInteraction)}`,
  });

  // 6. Session continuity (12)
  let continuity = 0;
  if (!features.automatedFlag) continuity += 4;
  if (features.inputMethod !== "none") continuity += 2;
  if (features.focusChanges > 0 || features.visibilityChanges > 0) continuity += 2;
  if (features.activeMs >= 4_000) continuity += 2;
  if (timingSignals.length > 0 && timingVariation > 0.04) continuity += 2;
  continuity = clamp(continuity, 0, 12);
  score += continuity;
  components.push({
    key: "continuity",
    label: "Session continuity",
    score: round(continuity),
    max: 12,
    note: `${features.focusChanges} focus changes · ${features.visibilityChanges} visibility changes · input ${features.inputMethod}`,
  });

  // Integrity adjustments
  let adjustment = 0;
  const penalties: string[] = [];
  if (features.automatedFlag) {
    adjustment -= 38;
    penalties.push("browser reports an automation flag");
    reasons.push({
      tone: "negative",
      title: "Automation flag present",
      detail:
        "The session identified itself as automated (for example, a controlled or headless browser). This is strong evidence against human participation.",
    });
  }
  if (pointerPresent && features.pointerEntropy < 0.08) {
    adjustment -= 10;
    penalties.push("near-zero pointer entropy");
    reasons.push({
      tone: "negative",
      title: "Mechanical pointer trace",
      detail:
        "Pointer movement had almost no directional entropy, a pattern typical of generated trajectories rather than hand movement.",
    });
  } else if (pointerPresent && features.pointerEntropy >= 0.4) {
    reasons.push({
      tone: "positive",
      title: "Organic pointer trace",
      detail:
        "Pointer movement showed curved paths, pauses and speed variation consistent with hand control.",
    });
  }
  if (pointerPresent && features.pointerStraightness > 0.97 && features.pointerDistance > 2_500) {
    adjustment -= 8;
    penalties.push("perfectly straight pointer travel");
  }
  if (features.clicks > 4 && features.clickIntervalVariance < 0.04) {
    adjustment -= 8;
    penalties.push("uniform click cadence");
    reasons.push({
      tone: "negative",
      title: "Uniform click cadence",
      detail:
        "Repeated clicks arrived at an almost fixed interval, which is difficult for a person to produce consistently.",
    });
  }
  if (features.activeMs < 2_500) {
    adjustment -= 15;
    penalties.push("session shorter than 2.5s");
    reasons.push({
      tone: "attention",
      title: "Very short session",
      detail:
        "The entire interaction happened faster than a typical reading or navigation decision.",
    });
  }
  if (clicksPerMinute > 80) {
    adjustment -= 8;
    penalties.push("extreme click rate");
  }
  if (features.keyEvents > 20 && features.keyIntervalVariance < 0.03) {
    adjustment -= 6;
    penalties.push("metronomic keyboard timing");
  }

  if (dwell >= 14) {
    reasons.push({
      tone: "positive",
      title: "Sustained attention",
      detail: `The session remained active for ${formatDuration(features.activeMs)} with visible engagement.`,
    });
  }
  if (timingSignals.length > 0 && timingVariation >= 0.3) {
    reasons.push({
      tone: "positive",
      title: "Human-scale irregularity",
      detail:
        "Click, scroll and key rhythms varied naturally rather than following a fixed schedule.",
    });
  }

  score += adjustment;
  score = Math.round(clamp(score, 0, 100));

  if (adjustment !== 0) {
    components.push({
      key: "adjustments",
      label: "Integrity adjustments",
      score: round(adjustment),
      max: 0,
      note: penalties.join(" · ") || "No adjustments.",
    });
  }

  let state: AudienceAssessment["state"];
  if (score >= 70) state = "supported";
  else if (score >= 40) state = "uncertain";
  else state = "suspicious";

  if (features.automatedFlag && score > 34) score = 34;
  if (features.automatedFlag) state = "suspicious";

  const channels = [pointerPresent, keyPresent, touchPresent, features.scrollEvents > 0].filter(
    Boolean,
  ).length;
  const confidence = round(
    clamp(0.5 + channels * 0.075 + (features.activeMs > 20_000 ? 0.06 : 0) + Math.min(0.08, features.pointerSamples / 8_000), 0.45, 0.97),
    2,
  );

  const headline =
    state === "supported"
      ? "Interaction evidence is consistent with a person."
      : state === "uncertain"
        ? "Some evidence is present, but the session remains ambiguous."
        : features.automatedFlag
          ? "Automation was detected in this session."
          : "Interaction patterns are not consistent with human control.";

  if (reasons.length === 0) {
    reasons.push({
      tone: "attention",
      title: "Limited evidence",
      detail: "There were too few interaction signals to make a confident assessment.",
    });
  }

  return {
    score,
    state,
    confidence,
    headline,
    components,
    reasons: reasons.slice(0, 5),
  };
}

export function aggregateParticipation(sessions: StoredInteraction[]): ParticipationAssessment {
  const eligible = sessions.filter((session) => session.consent);
  const supported = eligible.filter((session) => session.assessment.state === "supported");
  const uncertain = eligible.filter((session) => session.assessment.state === "uncertain");
  const suspicious = eligible.filter((session) => session.assessment.state === "suspicious");
  const insufficient = eligible.filter((session) => session.assessment.state === "insufficient");
  const trusted = [...supported, ...uncertain];

  if (eligible.length === 0) {
    return {
      score: 0,
      state: "insufficient",
      confidence: 0.05,
      sessions: 0,
      supported: 0,
      uncertain: 0,
      suspicious: 0,
      insufficient: 0,
      components: [],
      headline: "No consented reader evidence yet.",
      reasons: [
        {
          tone: "attention",
          title: "Awaiting reader evidence",
          detail:
            "This article has not yet collected consented interaction evidence. The absence of evidence is not evidence of automation.",
        },
      ],
    };
  }

  // Suspicious sessions are reported, but filtered out of the trust score so a
  // scripted traffic burst cannot depress a publisher's reputation. Silent
  // sessions are also excluded: they cannot support either conclusion.
  const source = trusted.length ? trusted : suspicious.length ? suspicious : insufficient;
  const scores = source.map((session) => session.assessment.score);
  const score = scores.length ? Math.round(mean(scores)) : 0;
  const spread = Math.sqrt(varianceOf(scores));
  const agreement = clamp(1 - spread / 80, 0.4, 1);
  let confidence = round(
    clamp(0.42 + Math.min(0.42, source.length * 0.055) + agreement * 0.12, 0.2, 0.98),
    2,
  );

  let state: ParticipationAssessment["state"] = "insufficient";
  if (trusted.length > 0) {
    if (score >= 70 && suspicious.length / eligible.length < 0.3) state = "supported";
    else if (score < 40 || suspicious.length / eligible.length >= 0.6) state = "suspicious";
    else state = "uncertain";
  } else if (suspicious.length > 0) {
    state = "suspicious";
  }
  if (state === "insufficient") confidence = 0.05;

  const componentKeys = [
    "breadth",
    "pointer",
    "timing",
    "dwell",
    "coherence",
    "continuity",
    "adjustments",
  ];
  const components: SignalComponent[] = componentKeys
    .map((key) => {
      const found = source
        .map((session) => session.assessment.components.find((component) => component.key === key))
        .filter((component): component is SignalComponent => Boolean(component));
      if (!found.length) return null;
      return {
        key,
        label: found[0].label,
        score: round(mean(found.map((component) => component.score))),
        max: found[0].max,
        note: `${found.length} session${found.length === 1 ? "" : "s"} contributing.`,
      };
    })
    .filter((component): component is SignalComponent => Boolean(component));

  const reasons: Reason[] = [
    {
      tone: state === "supported" ? "positive" : state === "suspicious" ? "negative" : "attention",
      title: `${supported.length} of ${eligible.length} eligible sessions supported human participation`,
      detail:
        suspicious.length > 0
          ? `${suspicious.length} session${suspicious.length === 1 ? " was" : "s were"} assessed as automated and excluded from the trust score${insufficient.length ? `; ${insufficient.length} had insufficient evidence` : ""}.`
          : insufficient.length > 0
            ? `${insufficient.length} session${insufficient.length === 1 ? " had" : "s had"} insufficient evidence and cannot contribute to the trust score.`
            : "No automated sessions were filtered from this article.",
    },
  ];
  if (source.length > 0) {
    reasons.push({
      tone: spread < 18 ? "positive" : "attention",
      title: spread < 18 ? "Consistent reader evidence" : "Mixed reader evidence",
      detail: `Session scores varied by ${round(spread, 1)} points around the mean.`,
    });
  }
  reasons.push({
    tone: "attention",
    title: "Evidence, not identity",
    detail:
      "Reader participation describes observed interaction quality. It does not prove who a visitor is or that every word was written by a person.",
  });

  return {
    score,
    state,
    confidence,
    sessions: eligible.length,
    supported: supported.length,
    uncertain: uncertain.length,
    suspicious: suspicious.length,
    insufficient: insufficient.length,
    components,
    reasons,
    headline:
      state === "supported"
        ? "A consistent body of human reader evidence."
        : state === "suspicious"
          ? "Reader evidence is dominated by automation."
          : state === "insufficient"
            ? "Not enough reader evidence to assess participation."
            : "Reader evidence is limited or mixed.",
  };
}

export function assessProvenance(
  article: Article,
  events: ProvenanceEvent[],
): ProvenanceAssessment {
  const stats = article.editStats;
  const typed = Math.max(0, stats.typedChars);
  const pasted = Math.max(0, stats.pastedChars);
  const total = typed + pasted;
  const manualRatio = total > 0 ? typed / total : 0;
  const revisions = events.filter((event) => event.type === "revision").length;
  const publishEvents = events.filter((event) => event.type === "publish");
  const firstEdit = new Date(stats.firstEditAt).getTime();
  const published = article.publishedAt ? new Date(article.publishedAt).getTime() : 0;
  const timeToPublish = published && firstEdit ? published - firstEdit : 0;

  const components: SignalComponent[] = [
    {
      key: "manual",
      label: "Manual composition",
      score: round(manualRatio * 30),
      max: 30,
      note:
        total > 0
          ? `${formatCount(typed)} typed characters · ${formatCount(pasted)} pasted`
          : "No composition history recorded.",
    },
    {
      key: "revisions",
      label: "Revision depth",
      score: round(clamp(revisions / 8) * 20),
      max: 20,
      note: `${revisions} documented revision${revisions === 1 ? "" : "s"}.`,
    },
    {
      key: "sessions",
      label: "Writing sessions",
      score: round(clamp(stats.sessions / 6) * 16),
      max: 16,
      note: `${stats.sessions} distinct editing session${stats.sessions === 1 ? "" : "s"}.`,
    },
    {
      key: "active",
      label: "Deliberation time",
      score: round(clamp(stats.activeMs / 21_600_000) * 14),
      max: 14,
      note: `${formatDuration(stats.activeMs)} of active editing.`,
    },
    {
      key: "timeline",
      label: "Documented timeline",
      score: round(clamp(events.length / 8) * 10),
      max: 10,
      note: `${events.length} provenance event${events.length === 1 ? "" : "s"} recorded.`,
    },
    {
      key: "transparency",
      label: "Declared process",
      score:
        article.label === "ai-generated" ? 7 : 10,
      max: 10,
      note:
        article.label === "human-created"
          ? "Declared human-created."
          : article.label === "ai-assisted"
            ? "Declared AI-assisted."
            : "Declared AI-generated.",
    },
  ];

  let score = components.reduce((sum, component) => sum + component.score, 0);
  const reasons: Reason[] = [];
  let adjustment = 0;

  if (manualRatio >= 0.85 && typed > 500) {
    reasons.push({
      tone: "positive",
      title: "Predominantly manual composition",
      detail: `${Math.round(manualRatio * 100)}% of recorded characters were typed rather than pasted.`,
    });
  }
  if (revisions >= 3) {
    reasons.push({
      tone: "positive",
      title: "Revision history is present",
      detail: `${revisions} snapshots document how the piece changed over time.`,
    });
  }
  if (timeToPublish >= 6 * 3_600_000) {
    reasons.push({
      tone: "positive",
      title: "Sustained creation window",
      detail: `The piece was developed over ${formatDuration(timeToPublish)} before publication.`,
    });
  }
  if (pasted > typed && typed < 400) {
    adjustment -= 18;
    reasons.push({
      tone: "negative",
      title: "Mostly pasted text",
      detail:
        "Almost all recorded characters arrived through paste, so the editor history offers little evidence of composition.",
    });
  }
  if (stats.sessions <= 1 && stats.activeMs < 600_000) {
    adjustment -= 10;
    reasons.push({
      tone: "attention",
      title: "Thin editing history",
      detail: "The piece was produced in a single short session with few revisions.",
    });
  }
  if (timeToPublish > 0 && timeToPublish < 10 * 60_000) {
    adjustment -= 8;
    reasons.push({
      tone: "attention",
      title: "Publication followed quickly",
      detail: "Only a few minutes elapsed between the first edit and publication.",
    });
  }
  if (stats.pasteEvents > 6 && manualRatio < 0.5) {
    adjustment -= 6;
  }
  if (total < 50) {
    adjustment -= 10;
    reasons.push({
      tone: "attention",
      title: "Insufficient text evidence",
      detail: "The recorded composition history is too small to assess confidently.",
    });
  }

  score = Math.round(clamp(score + adjustment, 0, 100));
  const state: ProvenanceAssessment["state"] =
    score >= 70 ? "supported" : score >= 45 ? "partial" : "limited";
  const confidence = round(
    clamp(
      0.36 + clamp(total / 30_000) * 0.28 + clamp(revisions / 8) * 0.18 + clamp(events.length / 8) * 0.14,
      0.2,
      0.96,
    ),
    2,
  );

  if (reasons.length === 0) {
    reasons.push({
      tone: "attention",
      title: "Provenance is thin",
      detail: "There is not yet enough recorded creation history to support a strong claim.",
    });
  }
  reasons.push({
    tone: "attention",
    title: "Process, not authorship detection",
    detail:
      "Provenance documents how a draft was assembled. It cannot determine whether the ideas or sentences originated with a human or a model.",
  });

  return {
    score,
    state,
    confidence,
    components,
    reasons: reasons.slice(0, 5),
    headline:
      state === "supported"
        ? "Creation history supports a documented human editing process."
        : state === "partial"
          ? "Some creation history is documented, but evidence is partial."
          : "Creation history is too limited to support a provenance claim.",
  };
}

export function assessAuthorParticipation(
  articles: Article[],
  provenance: ProvenanceEvent[],
): AuthorParticipation {
  const published = articles.filter((article) => article.status === "published");
  if (published.length === 0) {
    return {
      score: 0,
      state: "uncertain",
      confidence: 0.1,
      components: [],
      reasons: [
        {
          tone: "attention",
          title: "No publishing history",
          detail: "This author has not published a piece yet.",
        },
      ],
    };
  }

  const stats = published.map((article) => article.editStats);
  const typed = stats.reduce((sum, item) => sum + item.typedChars, 0);
  const pasted = stats.reduce((sum, item) => sum + item.pastedChars, 0);
  const total = typed + pasted;
  const manualRatio = total > 0 ? typed / total : 0;
  const sessions = stats.reduce((sum, item) => sum + item.sessions, 0);
  const activeMs = stats.reduce((sum, item) => sum + item.activeMs, 0);
  const revisionCount = provenance.filter((event) => event.type === "revision").length;
  const labelCount = new Set(published.map((article) => article.label)).size;

  const components: SignalComponent[] = [
    {
      key: "manual",
      label: "Manual authorship",
      score: round(manualRatio * 32),
      max: 32,
      note: `${Math.round(manualRatio * 100)}% of recorded characters typed.`,
    },
    {
      key: "sessions",
      label: "Writing practice",
      score: round(clamp(sessions / (published.length * 3)) * 22),
      max: 22,
      note: `${sessions} sessions across ${published.length} published pieces.`,
    },
    {
      key: "revisions",
      label: "Revision depth",
      score: round(clamp(revisionCount / (published.length * 4)) * 20),
      max: 20,
      note: `${revisionCount} total revisions.`,
    },
    {
      key: "active",
      label: "Deliberation",
      score: round(clamp(activeMs / (published.length * 3_600_000)) * 16),
      max: 16,
      note: `${formatDuration(activeMs)} of recorded editing.`,
    },
    {
      key: "transparency",
      label: "Process transparency",
      score: Math.round(clamp(labelCount / 3, 0.3, 1) * 10),
      max: 10,
      note: `${labelCount} declared production label${labelCount === 1 ? "" : "s"} in use.`,
    },
  ];

  let score = components.reduce((sum, component) => sum + component.score, 0);
  const reasons: Reason[] = [];
  if (manualRatio >= 0.8) {
    reasons.push({
      tone: "positive",
      title: "Consistent manual writing across pieces",
      detail: "Typing dominates the recorded composition history across the published body of work.",
    });
  }
  if (published.length >= 3) {
    reasons.push({
      tone: "positive",
      title: "Established publishing practice",
      detail: `${published.length} published pieces provide a history to compare against.`,
    });
  }
  if (manualRatio < 0.5) {
    score -= 10;
    reasons.push({
      tone: "attention",
      title: "Paste-heavy body of work",
      detail: "A large share of recorded characters arrived through paste rather than composition.",
    });
  }
  score = Math.round(clamp(score, 0, 100));

  return {
    score,
    state: score >= 70 ? "supported" : score >= 45 ? "uncertain" : "suspicious",
    confidence: round(clamp(0.38 + published.length * 0.1 + sessions * 0.01, 0.25, 0.96), 2),
    components,
    reasons: reasons.length
      ? reasons
      : [
          {
            tone: "attention",
            title: "Limited author evidence",
            detail: "More publishing history is needed to support a stable assessment.",
          },
        ],
  };
}

export function assessPublisher(
  author: User,
  articles: Article[],
  authorParticipation: AuthorParticipation,
  provenance: ProvenanceAssessment,
  readerSessions: StoredInteraction[],
): PublisherAssessment {
  const published = articles.filter(
    (article) => article.status === "published" && article.authorId === author.id,
  );
  const consented = readerSessions.filter(
    (session) =>
      session.consent && published.some((article) => article.id === session.articleId || article.slug === session.articleId),
  );
  // Automated and silent sessions are not publisher sample volume. Counting
  // them would let a traffic burst inflate or deflate a reputation.
  const trusted = consented.filter(
    (session) =>
      session.assessment.state === "supported" ||
      session.assessment.state === "uncertain",
  );
  const excluded = consented.length - trusted.length;
  const ageDays = Math.max(
    0,
    (Date.now() - new Date(author.createdAt).getTime()) / 86_400_000,
  );

  const components: SignalComponent[] = [
    {
      key: "age",
      label: "Account history",
      score: round(clamp(ageDays / 240) * 18),
      max: 18,
      note: `${Math.round(ageDays)} days since registration.`,
    },
    {
      key: "history",
      label: "Publishing history",
      score: round(clamp(published.length / 4) * 24),
      max: 24,
      note: `${published.length} published piece${published.length === 1 ? "" : "s"}.`,
    },
    {
      key: "audience",
      label: "Reader evidence",
      score: round(clamp(trusted.length / 30) * 24),
      max: 24,
      note: `${trusted.length} usable reader session${trusted.length === 1 ? "" : "s"}${excluded ? ` · ${excluded} excluded` : ""}.`,
    },
    {
      key: "consistency",
      label: "Assessment consistency",
      score: round((authorParticipation.score * 0.12 + provenance.score * 0.12)),
      max: 24,
      note: `Author participation ${authorParticipation.score} · provenance ${provenance.score}.`,
    },
    {
      key: "transparency",
      label: "Transparent process",
      score: round(clamp(published.length / 4) * 10),
      max: 10,
      note: "Declared labels and documented provenance.",
    },
  ];

  const score = Math.round(clamp(components.reduce((sum, component) => sum + component.score, 0), 0, 100));
  const reasons: Reason[] = [];
  if (published.length >= 3) {
    reasons.push({
      tone: "positive",
      title: "A body of work to assess",
      detail: `${published.length} published pieces contribute to this publisher profile.`,
    });
  } else {
    reasons.push({
      tone: "attention",
      title: "Early publishing history",
      detail: "A short history lowers confidence. It is not treated as evidence of automation.",
    });
  }
  if (trusted.length >= 10) {
    reasons.push({
      tone: "positive",
      title: "Reader evidence at scale",
      detail: `${trusted.length} usable sessions contribute to the publication assessment.`,
    });
  }
  if (excluded > 0) {
    reasons.push({
      tone: "attention",
      title: "Unusable sessions excluded",
      detail: `${excluded} consented session${excluded === 1 ? " was" : "s were"} automated or had insufficient evidence, so ${excluded === 1 ? "it was" : "they were"} kept out of the publisher sample.`,
    });
  }
  reasons.push({
    tone: "attention",
    title: "Reputation is separate from confidence",
    detail:
      "A new publisher can have a modest reputation while their evidence confidence is still growing.",
  });

  return {
    score,
    confidence: round(clamp(0.3 + published.length * 0.09 + trusted.length * 0.006, 0.2, 0.96), 2),
    articles: published.length,
    since: author.createdAt,
    components,
    reasons,
  };
}

export function overallScore(
  participation: ParticipationAssessment,
  provenance: ProvenanceAssessment,
  publisher: PublisherAssessment,
): number {
  const usableReaders = participation.supported + participation.uncertain;
  if (
    participation.state === "insufficient" ||
    participation.sessions === 0 ||
    usableReaders === 0
  ) {
    // Without usable reader evidence, the overall number is provisional. It
    // can describe the author's record, but it must not imply an audience
    // verdict that was never observed.
    return Math.min(
      50,
      Math.round(provenance.score * 0.56 + publisher.score * 0.44),
    );
  }
  return Math.round(
    participation.score * 0.45 + provenance.score * 0.35 + publisher.score * 0.2,
  );
}

export const scoringInternals = { clamp, mean, varianceOf, formatDuration };
