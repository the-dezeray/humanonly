"use client";

import { useCallback, useEffect, useState } from "react";
import { CodeBlock } from "./code-block";

const ENDPOINT =
  "/api/v1/articles/the-quiet-web-is-being-rebuilt-by-hand/attestation";

interface Receipt {
  status: number;
  signature: string | null;
  version: string | null;
  body: unknown;
}

export function ReceiptClient() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(ENDPOINT, { headers: { accept: "application/json" } });
      const body = await response.json();
      setReceipt({
        status: response.status,
        signature: response.headers.get("x-humanonly-signature"),
        version: response.headers.get("x-humanonly-version"),
        body,
      });
    } catch {
      setError("The attestation could not be fetched from this deployment.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const json = receipt ? JSON.stringify(receipt.body, null, 2) : "";

  return (
    <div className="receipt">
      <div className="receipt-bar">
        <span className="receipt-endpoint mono">GET {ENDPOINT}</span>
        <button type="button" className="btn btn-outline btn-small" onClick={() => void load()}>
          Fetch again
        </button>
      </div>

      <div className="receipt-stats">
        <div>
          <span className="mono">Status</span>
          <b>{loading ? "…" : receipt?.status ?? "—"}</b>
        </div>
        <div>
          <span className="mono">Protocol</span>
          <b>{receipt?.version ?? "v1"}</b>
        </div>
        <div className="receipt-signature">
          <span className="mono">x-humanonly-signature</span>
          <b className="mono">{receipt?.signature ?? (loading ? "…" : "—")}</b>
        </div>
      </div>

      {error ? (
        <p className="receipt-error">{error}</p>
      ) : (
        <CodeBlock
          code={loading ? "// fetching the signed attestation…" : json}
          filename="attestation.json"
        />
      )}

      <p className="receipt-note">
        This is the exact payload and the response headers this browser received. The
        signature is an HMAC over the record: it lets a reader confirm that the payload
        was produced by the server that holds the key. It does not prove that a reader was
        human, and it is not a certificate of authorship.
      </p>
    </div>
  );
}
