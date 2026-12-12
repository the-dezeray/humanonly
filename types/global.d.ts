import type * as React from "react";

declare global {
  interface Window {
    // Loaded at runtime from /sdk/humanonly.js in reader components.
    HumanOnly?: new (options: {
      siteId: string;
      endpoint?: string;
      consentRequired?: boolean;
      privacyUrl?: string;
      debug?: boolean;
    }) => {
      init: (options: {
        articleId: string;
        onAssessment?: (assessment: unknown) => void;
      }) => unknown;
      resetConsent: () => void;
      flushNow: () => Promise<void>;
      getAssessment: (articleId?: string) => Promise<unknown>;
      getSignals: () => unknown;
    };
    HumanOnlySDK?: { HumanOnly: unknown };
  }
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "humanonly-badge": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        article?: string;
        "site-id"?: string;
        theme?: string;
        endpoint?: string;
      };
    }
  }
}
