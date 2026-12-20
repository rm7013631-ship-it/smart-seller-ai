import test from "node:test";
import assert from "node:assert/strict";
import {
  generateWithGemini,
  MODEL_CANDIDATES,
  MODEL_NAME,
} from "./geminiClient";

function makeJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("uses gemini-3.5-flash-lite primary with fallback chain", () => {
  assert.equal(MODEL_NAME, "gemini-3.5-flash-lite");
  assert.deepEqual(MODEL_CANDIDATES, [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-helium",
    "gemini-3.6-flash",
  ]);
});

test("generateWithGemini posts to server /api/generate proxy", async () => {
  let seenUrl = "";
  let seenBody = "";
  const fakeFetch: typeof fetch = async (input, init) => {
    seenUrl = String(input);
    seenBody = typeof init?.body === "string" ? init.body : "";
    return makeJsonResponse(200, {
      tool: "social",
      modelUsed: "gemini-3.8-flash",
      generatedAt: "2026-12-20T00:00:00.000Z",
      result: { hook: "Hi", caption: "Cap", cta: "Buy", hashtags: ["#hi"] },
    });
  };

  const out = await generateWithGemini("social", { productName: "Lamp" }, fakeFetch);
  assert.equal(seenUrl, "/api/generate");
  assert.deepEqual(JSON.parse(seenBody), {
    tool: "social",
    payload: { productName: "Lamp" },
  });
  assert.equal(out.modelUsed, "gemini-3.8-flash");
});

test("generateWithGemini surfaces server error responses cleanly", async () => {
  const fakeFetch: typeof fetch = async () =>
    makeJsonResponse(503, {
      code: "SERVER_KEY_MISSING",
      error: "The server Gemini API key is not configured yet.",
    });

  await assert.rejects(
    () => generateWithGemini("listing", { productName: "Kurti" }, fakeFetch),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      err.code === "SERVER_KEY_MISSING" &&
      err.message.includes("not configured")
  );
});

test("generateWithGemini maps fetch rejection to NETWORK_ERROR", async () => {
  const fakeFetch: typeof fetch = async () => {
    throw new Error("Failed to fetch");
  };

  await assert.rejects(
    () => generateWithGemini("media", { idea: "Mug" }, fakeFetch),
    (err: unknown) =>
      err instanceof Error && "code" in err && err.code === "NETWORK_ERROR"
  );
});
