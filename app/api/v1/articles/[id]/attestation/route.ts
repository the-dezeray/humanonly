import { apiError, json } from "@/lib/api";
import { attestationFor } from "@/lib/attestation";
import { preflight, readCorsHeaders } from "@/lib/cors";

export async function OPTIONS(request: Request) {
  return preflight(request, "read");
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const attestation = attestationFor(decodeURIComponent(id));
  if (!attestation) {
    return apiError("No published article found for that id.", 404);
  }
  return json(attestation, 200, {
    headers: {
      ...readCorsHeaders(),
      "x-humanonly-signature": attestation.signature,
      "x-humanonly-version": "v1",
    },
  });
}
