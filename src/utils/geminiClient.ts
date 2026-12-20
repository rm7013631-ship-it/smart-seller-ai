import type { ToolId } from "../types";

export const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-helium",
  "gemini-3.6-flash",
] as const;

export const MODEL_NAME = MODEL_CANDIDATES[0];

export class GeminiClientError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "GeminiClientError";
    this.code = code;
  }
}

export async function generateWithGemini(
  tool: ToolId,
  payload: Record<string, unknown>,
  fetchImpl: typeof fetch = fetch
): Promise<{ result: unknown; generatedAt: string; modelUsed: string }> {
  let response: Response;
  try {
    response = await fetchImpl("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tool, payload }),
    });
  } catch {
    throw new GeminiClientError(
      "NETWORK_ERROR",
      "Could not reach the server. Check your internet connection and try again."
    );
  }

  const json = (await response.json().catch(() => null)) as
    | {
        code?: string;
        error?: string;
        result?: unknown;
        generatedAt?: string;
        modelUsed?: string;
      }
    | null;

  if (!response.ok) {
    throw new GeminiClientError(
      json?.code || "GENERATION_FAILED",
      json?.error || "Failed to generate content. Please try again."
    );
  }

  return {
    result: json?.result,
    generatedAt: json?.generatedAt ?? new Date().toISOString(),
    modelUsed: json?.modelUsed ?? MODEL_NAME,
  };
}
