export type ArticleLabel = "human-created" | "ai-assisted" | "ai-generated";
export type ArticleStatus = "draft" | "published";
export type AssessmentState =
  | "supported"
  | "uncertain"
  | "suspicious"
  | "insufficient";
export type ProvenanceState = "supported" | "partial" | "limited";

export type InputMethod = "pointer" | "keyboard" | "touch" | "mixed" | "none";

/**
 * Privacy-preserving interaction features. These are the only behavioural
 * values the SDK sends to the server. No raw coordinates, keystrokes, text or
 * cross-site identifiers are included.
 */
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
  inputMethod: InputMethod;
}

export interface Reason {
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
  state: AssessmentState;
  confidence: number;
  headline: string;
  components: SignalComponent[];
  reasons: Reason[];
}

export interface ParticipationAssessment {
  score: number;
  state: AssessmentState;
  confidence: number;
  sessions: number;
  supported: number;
  uncertain: number;
  suspicious: number;
  insufficient: number;
  components: SignalComponent[];
  reasons: Reason[];
  headline: string;
}

export interface ProvenanceAssessment {
  score: number;
  state: ProvenanceState;
  confidence: number;
  components: SignalComponent[];
  reasons: Reason[];
  headline: string;
}

export interface PublisherAssessment {
  score: number;
  confidence: number;
  articles: number;
  since: string;
  components: SignalComponent[];
  reasons: Reason[];
}

export interface AuthorParticipation {
  score: number;
  state: AssessmentState;
  confidence: number;
  components: SignalComponent[];
  reasons: Reason[];
}

export interface ArticleAttestation {
  articleId: string;
  slug: string;
  siteId: string;
  siteName: string;
  title: string;
  label: ArticleLabel;
  assessedAt: string;
  overall: number;
  /** True when reader participation evidence is too thin to support a full overall score. */
  overallProvisional: boolean;
  humanParticipation: ParticipationAssessment;
  provenance: ProvenanceAssessment;
  publisher: PublisherAssessment;
  authorParticipation: AuthorParticipation;
  author: {
    name: string;
    handle: string;
    avatarHue: number;
  };
  signature: string;
  limitations: string[];
}

export interface EditStats {
  sessions: number;
  activeMs: number;
  typedChars: number;
  pastedChars: number;
  keyEvents: number;
  pasteEvents: number;
  firstEditAt: string;
  lastEditAt: string;
}

export interface User {
  id: string;
  handle: string;
  name: string;
  email: string;
  passwordHash: string;
  bio: string;
  role: "writer" | "editor";
  avatarHue: number;
  createdAt: string;
  links?: { label: string; href: string }[];
}

export interface AuthSession {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  authorId: string;
  label: ArticleLabel;
  status: ArticleStatus;
  tags: string[];
  cover: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  editStats: EditStats;
  externalSiteId?: string;
  hiddenFromFeed?: boolean;
}

export interface Revision {
  id: string;
  articleId: string;
  title: string;
  content?: string;
  preview: string;
  wordCount: number;
  source: "manual" | "mixed" | "paste";
  createdAt: string;
}

export type ProvenanceEventType =
  | "draft_created"
  | "edit_session"
  | "paste"
  | "revision"
  | "publish"
  | "label_set";

export interface ProvenanceEvent {
  id: string;
  articleId: string;
  type: ProvenanceEventType;
  at: string;
  note: string;
  meta?: Record<string, string | number | boolean>;
}

export interface StoredInteraction {
  id: string;
  siteId: string;
  articleId: string;
  visitorId: string;
  /** Per-page-load identifier used to upsert incremental flushes into one session. */
  sessionId?: string;
  features: InteractionFeatures;
  assessment: AudienceAssessment;
  consent: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ExternalSite {
  id: string;
  name: string;
  domain: string;
  description: string;
}

export interface Database {
  version: number;
  users: User[];
  authSessions: AuthSession[];
  articles: Article[];
  revisions: Revision[];
  provenance: ProvenanceEvent[];
  interactions: StoredInteraction[];
  externalSites: ExternalSite[];
}
