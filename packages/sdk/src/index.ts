/* eslint-disable @typescript-eslint/no-explicit-any */

export interface HumanOnlyOptions {
  siteId: string;
  /** Base URL of the HumanOnly API. Defaults to the current origin. */
  endpoint?: string;
  /** Show a consent gate before collecting anything. Defaults to true. */
  consentRequired?: boolean;
  privacyUrl?: string;
  debug?: boolean;
}

export interface InitOptions {
  articleId: string;
  onAssessment?: (assessment: AudienceAssessment) => void;
}

export interface AssessmentReason {
  tone: "positive" | "attention" | "negative";
  title: string;
  detail: string;
}

export interface SignalComponent {
  key: string;
  label: string;
  score: number;
  max: number;
  note: string;
}

export interface AudienceAssessment {
  score: number;
  state: "supported" | "uncertain" | "suspicious" | "insufficient";
  confidence: number;
  headline: string;
  components: SignalComponent[];
  reasons: AssessmentReason[];
}

export interface InteractionFeatures {
  pointerSamples: number;
  pointerDistance: number;
  pointerEntropy: number;
  pointerVelocityVariance: number;
  pointerStraightness: number;
  clicks: number;
  clickIntervalVariance: number;
  scrollEvents: number;
  scrollVariance: number;
  keyEvents: number;
  keyIntervalVariance: number;
  focusChanges: number;
  activeMs: number;
  visibilityChanges: number;
  timeToFirstInteractionMs: number;
  automatedFlag: boolean;
  touchEvents: number;
  inputMethod: "pointer" | "keyboard" | "touch" | "mixed" | "none";
}

const CONSENT_KEY = "humanonly_consent_v1";
const VISITOR_PREFIX = "humanonly_visitor_";

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}

function coefficientOfVariation(values: number[]) {
  if (values.length < 2) return 0;
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (avg === 0) return 0;
  const variance =
    values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance) / avg;
}

function storeGet(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, strict settings). Consent still
    // works for the current page through in-memory state.
  }
}

function storeRemove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function randomId() {
  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function detectAutomation() {
  const nav = navigator as Navigator & { webdriver?: boolean };
  if (nav.webdriver) return true;
  return /HeadlessChrome|PhantomJS|Selenium|Puppeteer|Playwright/i.test(navigator.userAgent);
}

export class HumanOnly {
  readonly options: Required<Pick<HumanOnlyOptions, "siteId" | "consentRequired">> &
    HumanOnlyOptions;

  private articleId = "";
  private endpoint = "";
  private sessionId = "";
  private started = false;
  private consent: "granted" | "essential" | "unknown" = "unknown";
  private onAssessment?: (assessment: AudienceAssessment) => void;
  private bannerHost?: HTMLElement;
  private consentKeyHandler?: (event: KeyboardEvent) => void;
  private flushTimer?: number;
  private heartbeatTimer?: number;
  private lastFlush = 0;
  private lastRequestAt = 0;
  private initAt = Date.now();
  private firstInteractionAt = 0;
  private lastInteractionAt = 0;
  private activeMs = 0;
  private lastActiveTick = Date.now();
  private focused = document.visibilityState === "visible";

  private pointer = {
    samples: 0,
    distance: 0,
    speedSamples: [] as number[],
    directionBuckets: new Array(16).fill(0),
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastAt: 0,
    lastAngle: 0,
    hasStart: false,
  };

  private clickTimes: number[] = [];
  private scrollTimes: number[] = [];
  private scrollVelocities: number[] = [];
  private lastScrollAt = 0;
  private lastScrollY = 0;
  private keyTimes: number[] = [];
  private focusChanges = 0;
  private visibilityChanges = 0;
  private touchEvents = 0;
  private hasMousePointer = false;

  constructor(options: HumanOnlyOptions) {
    if (!options?.siteId) throw new Error("HumanOnly: siteId is required");
    this.options = { consentRequired: true, ...options };
    this.endpoint = (options.endpoint ?? window.location.origin).replace(/\/$/, "");
  }

  init(options: InitOptions) {
    if (!options?.articleId) throw new Error("HumanOnly: articleId is required");
    this.articleId = options.articleId;
    this.onAssessment = options.onAssessment;
    if (!this.sessionId) this.sessionId = `ses_${randomId().slice(0, 20)}`;

    const saved = storeGet(CONSENT_KEY);
    if (saved === "granted") {
      this.consent = "granted";
      this.start();
    } else if (saved === "essential") {
      this.consent = "essential";
      this.updateIndicators();
    } else if (this.options.consentRequired) {
      this.showConsent();
    } else {
      this.consent = "granted";
      this.start();
    }
    return this;
  }

  /** Remove the stored decision and open the consent gate again. */
  resetConsent() {
    storeRemove(CONSENT_KEY);
    this.stop();
    this.consent = "unknown";
    if (this.options.consentRequired) this.showConsent();
  }

  /** Send the current aggregate feature packet immediately. */
  flushNow() {
    return this.flush();
  }

  async getAssessment(articleId = this.articleId): Promise<unknown> {
    const response = await fetch(
      `${this.endpoint}/api/v1/articles/${encodeURIComponent(articleId)}/attestation`,
      { headers: { accept: "application/json" } },
    );
    if (!response.ok) throw new Error(`HumanOnly: attestation request failed (${response.status})`);
    return response.json();
  }

  /** Aggregated local features for the current session. Never includes raw input. */
  getSignals() {
    return this.features();
  }

  private decide(consent: "granted" | "essential") {
    storeSet(CONSENT_KEY, consent);
    this.consent = consent;
    this.removeBanner();
    if (consent === "granted") {
      this.start();
      this.emit("humanonly:consent", { state: "granted" });
    } else {
      this.updateIndicators();
      this.emit("humanonly:consent", { state: "essential" });
    }
  }

  private start() {
    if (this.started) return;
    this.started = true;
    this.initAt = Date.now();
    this.lastActiveTick = Date.now();
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    window.addEventListener("pointerdown", this.onPointerDown, { passive: true });
    window.addEventListener("click", this.onClick, { passive: true });
    window.addEventListener("touchstart", this.onTouch, { passive: true });
    window.addEventListener("scroll", this.onScroll, { passive: true, capture: true });
    window.addEventListener("keydown", this.onKeyDown, { passive: true });
    window.addEventListener("focus", this.onFocus);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("pagehide", this.onPageHide);

    this.lastScrollY = window.scrollY;
    this.heartbeatTimer = window.setInterval(this.heartbeat, 1000);
    this.flushTimer = window.setInterval(() => {
      if (this.hasActivity()) this.flush();
    }, 10_000);

    this.updateIndicators();
    this.emit("humanonly:ready", { consent: "granted" });
  }

  private stop() {
    if (!this.started) return;
    this.started = false;
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("click", this.onClick);
    window.removeEventListener("touchstart", this.onTouch);
    window.removeEventListener("scroll", this.onScroll, true);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("focus", this.onFocus);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("pagehide", this.onPageHide);
    if (this.flushTimer) window.clearInterval(this.flushTimer);
    if (this.heartbeatTimer) window.clearInterval(this.heartbeatTimer);
  }

  private markInteraction() {
    const now = Date.now();
    if (!this.firstInteractionAt) this.firstInteractionAt = now;
    this.lastInteractionAt = now;
  }

  private heartbeat = () => {
    const now = Date.now();
    if (this.focused && document.visibilityState === "visible") {
      const delta = Math.min(1500, now - this.lastActiveTick);
      this.activeMs += Math.max(0, delta);
    }
    this.lastActiveTick = now;
  };

  private onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    this.hasMousePointer = true;
    this.markInteraction();
    const now = performance.now();
    const p = this.pointer;
    if (now - p.lastAt < 24) return;
    if (!p.hasStart) {
      p.startX = event.clientX;
      p.startY = event.clientY;
      p.lastX = event.clientX;
      p.lastY = event.clientY;
      p.lastAt = now;
      p.hasStart = true;
      return;
    }
    const dx = event.clientX - p.lastX;
    const dy = event.clientY - p.lastY;
    const distance = Math.hypot(dx, dy);
    const dt = Math.max(1, now - p.lastAt);
    if (distance < 0.5) {
      p.lastAt = now;
      return;
    }
    p.samples += 1;
    p.distance += distance;
    p.speedSamples.push((distance / dt) * 16);
    if (p.speedSamples.length > 360) p.speedSamples.shift();
    const angle = Math.atan2(dy, dx);
    const normalized = (angle + Math.PI) / (2 * Math.PI);
    p.directionBuckets[Math.min(15, Math.floor(normalized * 16))] += 1;
    if (p.samples > 2) {
      let diff = Math.abs(angle - p.lastAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff > 0.12) p.directionBuckets[Math.min(15, Math.floor(normalized * 16))] += 0.4;
    }
    p.lastAngle = angle;
    p.lastX = event.clientX;
    p.lastY = event.clientY;
    p.lastAt = now;
  };

  private onPointerDown = () => {
    this.markInteraction();
  };

  private onClick = (event: MouseEvent) => {
    if (event.button !== 0) return;
    this.markInteraction();
    this.clickTimes.push(performance.now());
    if (this.clickTimes.length > 80) this.clickTimes.shift();
  };

  private onTouch = () => {
    this.touchEvents += 1;
    this.markInteraction();
  };

  private onScroll = () => {
    const now = performance.now();
    const y = window.scrollY;
    this.scrollTimes.push(now);
    if (this.scrollTimes.length > 160) this.scrollTimes.shift();
    if (this.lastScrollAt) {
      const dt = Math.max(1, now - this.lastScrollAt);
      this.scrollVelocities.push(Math.abs(y - this.lastScrollY) / dt);
      if (this.scrollVelocities.length > 160) this.scrollVelocities.shift();
    }
    this.lastScrollAt = now;
    this.lastScrollY = y;
    this.markInteraction();
  };

  private onKeyDown = (event: KeyboardEvent) => {
    if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key)) return;
    this.keyTimes.push(performance.now());
    if (this.keyTimes.length > 400) this.keyTimes.shift();
    this.markInteraction();
  };

  private onFocus = () => {
    this.focused = true;
    this.lastActiveTick = Date.now();
    this.focusChanges += 1;
    this.markInteraction();
  };

  private onBlur = () => {
    this.focused = false;
    this.focusChanges += 1;
  };

  private onVisibility = () => {
    this.visibilityChanges += 1;
    if (document.visibilityState === "visible") {
      this.focused = true;
      this.lastActiveTick = Date.now();
    } else {
      this.focused = false;
      if (this.hasActivity()) void this.flush(true);
    }
  };

  private onPageHide = () => {
    if (this.hasActivity()) void this.flush(true);
  };

  private hasActivity() {
    return (
      this.pointer.samples > 0 ||
      this.clickTimes.length > 0 ||
      this.keyTimes.length > 0 ||
      this.scrollTimes.length > 0 ||
      this.touchEvents > 0
    );
  }

  private intervalVariation(times: number[]) {
    if (times.length < 3) return 0;
    const intervals: number[] = [];
    for (let i = 1; i < times.length; i += 1) {
      const interval = times[i] - times[i - 1];
      if (interval > 0 && interval < 30_000) intervals.push(interval);
    }
    return coefficientOfVariation(intervals);
  }

  private pointerEntropy() {
    const total = this.pointer.directionBuckets.reduce((sum, value) => sum + value, 0);
    if (!total) return 0;
    let entropy = 0;
    for (const value of this.pointer.directionBuckets) {
      if (!value) continue;
      const p = value / total;
      entropy -= p * Math.log2(p);
    }
    return clamp(entropy / 4, 0, 1);
  }

  private pointerStraightness() {
    const p = this.pointer;
    if (!p.samples || p.distance < 1) return 0;
    const direct = Math.hypot(p.lastX - p.startX, p.lastY - p.startY);
    return clamp(direct / p.distance, 0, 1);
  }

  private features(): InteractionFeatures {
    const pointerSamples = this.pointer.samples;
    const keyEvents = this.keyTimes.length;
    const touchEvents = this.touchEvents;
    let inputMethod: InteractionFeatures["inputMethod"] = "none";
    if (touchEvents > 0 && pointerSamples < 10) inputMethod = "touch";
    else if (keyEvents > pointerSamples / 3) inputMethod = "keyboard";
    else if (pointerSamples > 0 && keyEvents > 0) inputMethod = "mixed";
    else if (pointerSamples > 0) inputMethod = "pointer";

    const activeMs = Math.max(
      this.activeMs,
      this.lastInteractionAt ? this.lastInteractionAt - (this.firstInteractionAt || this.initAt) : 0,
    );

    return {
      pointerSamples,
      pointerDistance: Math.round(this.pointer.distance),
      pointerEntropy: Number(this.pointerEntropy().toFixed(3)),
      pointerVelocityVariance: Number(
        clamp(coefficientOfVariation(this.pointer.speedSamples), 0, 2).toFixed(3),
      ),
      pointerStraightness: Number(this.pointerStraightness().toFixed(3)),
      clicks: this.clickTimes.length,
      clickIntervalVariance: Number(this.intervalVariation(this.clickTimes).toFixed(3)),
      scrollEvents: this.scrollTimes.length,
      scrollVariance: Number(
        clamp(coefficientOfVariation(this.scrollVelocities), 0, 2).toFixed(3),
      ),
      keyEvents,
      keyIntervalVariance: Number(this.intervalVariation(this.keyTimes).toFixed(3)),
      focusChanges: this.focusChanges,
      activeMs: Math.round(activeMs),
      visibilityChanges: this.visibilityChanges,
      timeToFirstInteractionMs: this.firstInteractionAt
        ? Math.round(this.firstInteractionAt - this.initAt)
        : 0,
      automatedFlag: detectAutomation(),
      touchEvents,
      inputMethod,
    };
  }

  private async flush(useBeacon = false) {
    if (this.consent !== "granted" || !this.articleId) return;
    const now = Date.now();
    if (now - this.lastRequestAt < 2_000) return;
    this.lastRequestAt = now;
    this.lastFlush = now;

    let visitorId = storeGet(`${VISITOR_PREFIX}${this.options.siteId}`);
    if (!visitorId) {
      visitorId = randomId();
      storeSet(`${VISITOR_PREFIX}${this.options.siteId}`, visitorId);
    }

    const payload = {
      siteId: this.options.siteId,
      articleId: this.articleId,
      visitorId,
      sessionId: this.sessionId,
      consent: true,
      features: this.features(),
      pagePath: window.location.pathname,
      sdkVersion: "0.1.0",
    };

    if (this.options.debug) console.info("[HumanOnly] sending aggregate features", payload);

    if (useBeacon && "sendBeacon" in navigator) {
      const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
      navigator.sendBeacon(`${this.endpoint}/api/v1/interactions`, blob);
      return;
    }

    try {
      const response = await fetch(`${this.endpoint}/api/v1/interactions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: useBeacon,
      });
      if (!response.ok) return;
      const result = (await response.json()) as { assessment: AudienceAssessment };
      this.updateIndicators(result.assessment);
      this.onAssessment?.(result.assessment);
      this.emit("humanonly:assessment", result.assessment);
    } catch {
      // The network is best-effort. Interaction evidence is never retried across
      // sessions or stored on the device.
    }
  }

  private updateIndicators(assessment?: AudienceAssessment) {
    const nodes = document.querySelectorAll<HTMLElement>("[data-humanonly-indicator]");
    nodes.forEach((node) => {
      if (this.consent === "essential") {
        node.setAttribute("data-state", "off");
        node.textContent = "Signals off";
        return;
      }
      if (this.consent === "unknown") {
        node.setAttribute("data-state", "waiting");
        node.textContent = "Awaiting consent";
        return;
      }
      if (assessment) {
        node.setAttribute("data-state", assessment.state);
        node.textContent =
          assessment.state === "insufficient"
            ? "Insufficient evidence"
            : `Session ${assessment.state} · ${assessment.score}`;
      } else {
        node.setAttribute("data-state", "collecting");
        node.textContent = "Collecting signals";
      }
    });
  }

  private emit(name: string, detail: unknown) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }

  private removeBanner() {
    if (this.consentKeyHandler) {
      document.removeEventListener("keydown", this.consentKeyHandler, true);
      this.consentKeyHandler = undefined;
    }
    this.bannerHost?.remove();
    this.bannerHost = undefined;
  }

  private showConsent() {
    if (this.bannerHost) return;
    const host = document.createElement("div");
    host.id = "humanonly-consent-host";
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.zIndex = "2147483000";
    host.style.pointerEvents = "none";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      .scrim {
        position: fixed; inset: 0;
        background: rgba(15, 17, 10, .28);
        animation: fade .2s ease both;
        pointer-events: auto;
      }
      .wrap {
        position: fixed;
        inset: auto 0 0 auto;
        box-sizing: border-box;
        width: min(390px, calc(100vw - 28px));
        max-height: calc(100vh - 28px);
        overflow-y: auto;
        margin: 14px;
        padding: 20px;
        border: 1px solid #1b1d15;
        border-radius: 18px;
        background: #f6f2e7;
        color: #17190f;
        font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        box-shadow: 0 26px 70px -18px rgba(15, 17, 10, .42);
        animation: enter .32s cubic-bezier(.2,.8,.2,1) both;
        pointer-events: auto;
      }
      @keyframes fade { from { opacity: 0 } to { opacity: 1 } }
      @keyframes enter { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
      .eyebrow {
        display: flex; align-items: center; gap: 8px;
        font-family: ui-monospace, "SFMono-Regular", monospace;
        font-size: 10px; letter-spacing: .13em; text-transform: uppercase;
        color: #5d6151; margin-bottom: 12px;
      }
      .dot { width: 7px; height: 7px; border-radius: 99px; background: #9acd32; box-shadow: 0 0 0 3px rgba(154,205,50,.18); }
      h2 { margin: 0 0 8px; font-family: Georgia, "Times New Roman", serif; font-size: 23px; font-weight: 500; letter-spacing: -.02em; line-height: 1.05; }
      p { margin: 0 0 14px; font-size: 12.5px; line-height: 1.55; color: #4d5144; }
      ul { margin: 0 0 16px; padding: 0; list-style: none; display: grid; gap: 7px; }
      li { display: flex; gap: 8px; font-size: 11.5px; line-height: 1.4; color: #4d5144; }
      li b { color: #17190f; font-weight: 600; }
      .tick { color: #4c7a19; font-weight: 700; }
      .actions { display: flex; flex-wrap: wrap; gap: 8px; }
      button {
        font: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
        min-height: 44px; border-radius: 999px; padding: 10px 15px; border: 1px solid #1b1d15;
        transition: transform .15s ease, background .15s ease, color .15s ease;
      }
      button:hover { transform: translateY(-1px); }
      button:focus-visible { outline: 2px solid #4c7a19; outline-offset: 2px; }
      .allow { background: #1b1d15; color: #f6f2e7; flex: 1 1 150px; }
      .allow:hover { background: #2e3223; }
      .essential { background: transparent; color: #17190f; flex: 1 1 110px; }
      .essential:hover { background: #eae4d5; }
      .fine { margin: 12px 0 0; font-size: 10px; color: #6d7161; line-height: 1.4; }
      a { color: inherit; text-underline-offset: 2px; }
      @media (max-width: 440px) { .wrap { margin: 8px; width: calc(100vw - 16px); } }
      @media (prefers-reduced-motion: reduce) {
        .scrim, .wrap { animation: none; }
        button { transition: none; }
      }
    `;
    const wrap = document.createElement("div");
    wrap.className = "wrap";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "humanonly-consent-title");
    wrap.setAttribute("aria-describedby", "humanonly-consent-copy");
    wrap.innerHTML = `
      <div class="eyebrow"><span class="dot" aria-hidden="true"></span> HumanOnly · signal notice</div>
      <h2 id="humanonly-consent-title">Help make this page's evidence legible.</h2>
      <p id="humanonly-consent-copy">This site uses HumanOnly to measure whether readers show genuine interaction. You choose whether that evidence is collected.</p>
      <ul>
        <li><span class="tick" aria-hidden="true">✓</span><span><b>Aggregates only.</b> Timing, movement and scroll patterns.</span></li>
        <li><span class="tick" aria-hidden="true">✓</span><span><b>No keystrokes.</b> Never the characters you type.</span></li>
        <li><span class="tick" aria-hidden="true">✓</span><span><b>No cross-site profile.</b> A random, site-specific session ID.</span></li>
      </ul>
      <div class="actions">
        <button class="allow" type="button">Allow signals</button>
        <button class="essential" type="button">Essential only</button>
      </div>
      <p class="fine">Evidence, not proof. <a href="${this.options.privacyUrl ?? `${this.endpoint}/privacy`}">How this works</a></p>
    `;
    const allow = wrap.querySelector<HTMLButtonElement>(".allow");
    const essential = wrap.querySelector<HTMLButtonElement>(".essential");
    allow?.addEventListener("click", () => this.decide("granted"));
    essential?.addEventListener("click", () => this.decide("essential"));

    const focusables = () =>
      Array.from(
        wrap.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      );
    this.consentKeyHandler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.decide("essential");
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = shadow.activeElement;
      if (event.shiftKey && (active === first || !active)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", this.consentKeyHandler, true);

    const scrim = document.createElement("div");
    scrim.className = "scrim";
    scrim.setAttribute("aria-hidden", "true");
    shadow.append(style, scrim, wrap);
    document.body.appendChild(host);
    this.bannerHost = host;
    this.updateIndicators();
    allow?.focus({ preventScroll: true });
  }
}

class HumanOnlyBadgeElement extends HTMLElement {
  static get observedAttributes() {
    return ["article", "site-id", "theme", "endpoint"];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  private render() {
    const article = this.getAttribute("article");
    if (!article) return;
    const endpointAttrs = this.getAttribute("endpoint");
    const endpoint = (endpointAttrs || window.location.origin).replace(/\/$/, "");
    const theme = this.getAttribute("theme") || "light";
    const site = this.getAttribute("site-id");
    const params = new URLSearchParams({ theme });
    if (site) params.set("site", site);
    const src = `${endpoint}/embed/badge/${encodeURIComponent(article)}?${params.toString()}`;
    let iframe = this.querySelector("iframe");
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.loading = "lazy";
      iframe.title = "HumanOnly participation attestation";
      iframe.style.cssText =
        "display:block;width:100%;height:226px;border:0;border-radius:18px;background:transparent;color-scheme:normal;";
      this.appendChild(iframe);
    }
    if (iframe.getAttribute("src") !== src) iframe.setAttribute("src", src);
  }
}

function autoInit() {
  const scripts = document.querySelectorAll<HTMLScriptElement>("script[data-humanonly]");
  scripts.forEach((script) => {
    const articleId = script.dataset.article;
    if (!articleId) return;
    const instance = new HumanOnly({
      siteId: script.dataset.siteId || "default",
      endpoint: script.dataset.endpoint,
      consentRequired: script.dataset.consent !== "false",
      privacyUrl: script.dataset.privacyUrl,
      debug: script.dataset.debug === "true",
    });
    instance.init({ articleId });
    const win = window as any;
    win.__humanOnly = win.__humanOnly || [];
    win.__humanOnly.push(instance);
  });
}

if (typeof window !== "undefined") {
  const win = window as any;
  win.HumanOnly = win.HumanOnly || HumanOnly;
  win.HumanOnlySDK = { HumanOnly };
  if (!customElements.get("humanonly-badge")) {
    customElements.define("humanonly-badge", HumanOnlyBadgeElement);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoInit, { once: true });
  } else {
    queueMicrotask(autoInit);
  }
}

export default HumanOnly;
