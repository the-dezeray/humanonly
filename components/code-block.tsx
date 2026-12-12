"use client";

import { useState } from "react";

export function CodeBlock({
  code,
  label = "terminal",
  filename,
  className,
}: {
  code: string;
  label?: string;
  filename?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={`code-block ${className ?? ""}`}>
      <div className="code-block-bar">
        <span className="code-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="code-label">{filename ?? label}</span>
        <button type="button" onClick={copy} className="code-copy">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code>
          {code.split("\n").map((line, index) => (
            <span className="code-line" key={index}>
              <span className="code-line-no">{String(index + 1).padStart(2, "0")}</span>
              <span className="code-line-text">{line || " "}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
