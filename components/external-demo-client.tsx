"use client";

import { useEffect, useRef, useState } from "react";
import type { AudienceAssessment } from "@/lib/types";

const CONSENT_KEY = "humanonly_consent_v1";

type Mode = "loading" | "unknown" | "granted" | "essential";

/**
 * The external publication does not import the HumanOnly blog. It loads the
 * published bundle from the HumanOnly origin and initialises the same public
 * SDK any third-party site would use.
 */
export function ExternalDemoReader({
  articleId,
  siteId = "long-field",
}: {
  articleId: string;
  siteId?: string;
}) {
  const instance = useRef<any>(null);
  const [mode, setMode] = useState<Mode>("loading");
  const [assessment, setAssessment] = useState<AudienceAssessment | null>(null);

  useEffect(() => {
    let cancelled = false;
    let script = document.querySelector<HTMLScriptElement>("script[data-humanonly-sdk]");

    const start = () => {
      if (cancelled || !window.HumanOnly) return;
      const saved = window.localStorage.getItem(CONSENT_KEY);
      setMode(saved === "granted" ? "granted" : saved === "essential" ? "essential" : "unknown");

      instance.current = new window.HumanOnly({
        siteId,
        consentRequired: true,
        privacyUrl: "/sdk#privacy",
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
      document.head.appendChild(script);
    }

    const onAssessment = (event: Event) => {
      const detail = (event as CustomEvent<AudienceAssessment>).detail;
      if (!cancelled && detail?.state) setAssessment(detail);
    };
    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<{ state: string }>).detail;
      if (cancelled) return;
      setMode(detail.state === "granted" ? "granted" : "essential");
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

  return (
    <aside className="field-evidence">
      <div className="field-evidence-head">
        <span className="field-evidence-title">
          <span className="field-live-dot" />
          Reader evidence
        </span>
        <span className="field-evidence-src">installed via SDK</span>
      </div>

      {mode === "essential" ? (
        <p className="field-evidence-body">
          This browser has opted out of interaction signals. The article still carries its
          signed provenance record.
          <button
            type="button"
            className="field-text-button"
            onClick={() => instance.current?.resetConsent()}
          >
            Change signal setting
          </button>
        </p>
      ) : assessment ? (
        <div className="field-evidence-body">
          <div className="field-evidence-score" data-state={assessment.state}>
            <b>{assessment.score}</b>
            <span>{assessment.state}</span>
          </div>
          <p>{assessment.headline}</p>
          <span className="field-evidence-conf">
            Confidence {Math.round(assessment.confidence * 100)}% · aggregates only
          </span>
        </div>
      ) : (
        <p className="field-evidence-body">
          {mode === "granted"
            ? "Collecting aggregate interaction signals. Your first assessment appears after a few seconds."
            : "This page uses HumanOnly to make its reader evidence legible. You choose whether that evidence is collected."}
          {mode === "unknown" && (
            <button
              type="button"
              className="field-text-button"
              onClick={() => instance.current?.resetConsent()}
            >
              Review the signal notice
            </button>
          )}
        </p>
      )}

      <div className="field-evidence-foot">
        <span>Evidence, not proof</span>
        <a href="/privacy">How this works</a>
      </div>
    </aside>
  );
}
