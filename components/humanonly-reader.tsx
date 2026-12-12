"use client";

import { useEffect, useRef, useState } from "react";
import type { AudienceAssessment } from "@/lib/types";
import { ScoreRing } from "./score-ring";
import { StatusPill } from "./chips";

type Mode = "unknown" | "granted" | "essential" | "declined";

const CONSENT_KEY = "humanonly_consent_v1";

export function HumanOnlyReader({
  articleId,
  siteId = "humanonly-blog",
}: {
  articleId: string;
  siteId?: string;
}) {
  const instance = useRef<any>(null);
  const [mode, setMode] = useState<Mode>("unknown");
  const [assessment, setAssessment] = useState<AudienceAssessment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let script = document.querySelector<HTMLScriptElement>("script[data-humanonly-sdk]");

    const start = () => {
      if (cancelled || !window.HumanOnly) return;
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (saved === "granted") setMode("granted");
      else if (saved === "essential") setMode("essential");

      instance.current = new window.HumanOnly({
        siteId,
        consentRequired: true,
        privacyUrl: "/privacy",
      });
      instance.current.init({
        articleId,
        onAssessment: (next: AudienceAssessment) => {
          if (!cancelled) setAssessment(next);
        },
      });
    };

    if (script) {
      if (window.HumanOnly) start();
      else script.addEventListener("load", start, { once: true });
    } else {
      script = document.createElement("script");
      script.src = "/sdk/humanonly.js";
      script.async = true;
      script.dataset.humanonlySdk = "true";
      script.addEventListener("load", start, { once: true });
      script.addEventListener(
        "error",
        () => !cancelled && setError("The HumanOnly SDK could not be loaded."),
        { once: true },
      );
      document.head.appendChild(script);
    }

    const onAssessment = (event: Event) => {
      const detail = (event as CustomEvent<AudienceAssessment>).detail;
      if (!cancelled && detail?.state) setAssessment(detail);
    };
    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<{ state: string }>).detail;
      if (cancelled) return;
      if (detail.state === "granted") setMode("granted");
      else setMode("essential");
    };
    const onReady = () => {
      if (!cancelled) setMode("granted");
    };

    window.addEventListener("humanonly:assessment", onAssessment);
    window.addEventListener("humanonly:consent", onConsent);
    window.addEventListener("humanonly:ready", onReady);

    return () => {
      cancelled = true;
      window.removeEventListener("humanonly:assessment", onAssessment);
      window.removeEventListener("humanonly:consent", onConsent);
      window.removeEventListener("humanonly:ready", onReady);
    };
  }, [articleId, siteId]);

  const state = assessment?.state ?? "insufficient";

  return (
    <section className="reader-widget" data-state={state} aria-label="Your reader session">
      <div className="reader-widget-head">
        <span className="reader-widget-title">
          <span className="live-dot" />
          Your reader session
        </span>
        <span className="mono reader-widget-live">live</span>
      </div>

      {mode === "essential" ? (
        <div className="reader-widget-body">
          <span className="reader-mode">Essential only</span>
          <p>No interaction signals are being collected from this browser.</p>
          <button
            type="button"
            className="text-button"
            onClick={() => instance.current?.resetConsent()}
          >
            Review signal settings
          </button>
        </div>
      ) : assessment ? (
        <>
          <div className="reader-widget-score">
            <ScoreRing score={assessment.score} size={82} state={assessment.state} />
            <div>
              <StatusPill state={assessment.state} compact />
              <p>{assessment.headline}</p>
              <span className="reader-confidence">
                Confidence {Math.round(assessment.confidence * 100)}%
              </span>
            </div>
          </div>
          <ul className="reader-reasons">
            {assessment.reasons.slice(0, 2).map((reason) => (
              <li key={reason.title} data-tone={reason.tone}>
                <span className="reason-dot" />
                {reason.title}
              </li>
            ))}
          </ul>
        </>
      ) : mode === "granted" ? (
        <div className="reader-widget-body">
          <span className="reader-mode reader-mode-live">
            <span className="collecting-bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            Collecting aggregate signals
          </span>
          <p>
            Your first assessment appears after a few seconds of interaction. No
            keystrokes, text or coordinates leave this browser.
          </p>
        </div>
      ) : (
        <div className="reader-widget-body">
          <span className="reader-mode">Consent required</span>
          <p>
            Allow interaction signals to see how this reader session is assessed — and
            exactly why.
          </p>
          <button
            type="button"
            className="text-button"
            onClick={() => instance.current?.resetConsent()}
          >
            Open the signal notice
          </button>
        </div>
      )}

      {error && <p className="reader-error">{error}</p>}

      <div className="reader-widget-foot">
        <span>{assessment ? "Aggregates only · no text" : "Consent-first by design"}</span>
        <button
          type="button"
          className="text-button reader-manage"
          onClick={() => instance.current?.resetConsent()}
        >
          Manage
        </button>
      </div>
    </section>
  );
}
