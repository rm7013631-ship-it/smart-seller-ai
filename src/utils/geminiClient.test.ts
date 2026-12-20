import test from "node:test";
import assert from "node:assert/strict";
import {
  buildListingSpec,
  buildMediaPromptSpec,
  buildSocialSpec,
  classifyGeminiError,
  generateWithGemini,
  MODEL_NAME,
  stripJsonCodeFence,
} from "./geminiClient";

test("uses gemini-3.5-flash-lite model constant", () => {
  assert.equal(MODEL_NAME, "gemini-3.5-flash-lite");
});

test("buildListingSpec validates required fields and includes chosen language", () => {
  const err = buildListingSpec({ productName: "", features: "", targetAudience: "" });
  assert.ok("error" in err);

  const spec = buildListingSpec({
    productName: "Cotton Kurti",
    features: "Breathable fabric",
    targetAudience: "Office women",
    language: "Bengali",
  });
  assert.ok(!("error" in spec));
  assert.match(spec.prompt, /Bengali/);
  assert.match(spec.prompt, /Cotton Kurti/);
});

test("buildSocialSpec validates product name and includes platform and tone", () => {
  assert.ok("error" in buildSocialSpec({ productName: "   " }));

  const spec = buildSocialSpec({
    productName: "Smart Watch",
    platform: "YouTube Shorts",
    tone: "Urgent/Offer",
    details: "50% off today",
  });
  assert.ok(!("error" in spec));
  assert.match(spec.prompt, /YouTube Shorts/);
  assert.match(spec.prompt, /Urgent\/Offer/);
});

test("buildMediaPromptSpec enforces idea and adjusts count guidance by format", () => {
  assert.ok("error" in buildMediaPromptSpec({ idea: "" }));

  const imgSpec = buildMediaPromptSpec({ idea: "Perfume bottle on slate", format: "Image" });
  assert.ok(!("error" in imgSpec));
  assert.match(imgSpec.prompt, /3 distinct AI IMAGE/);

  const bothSpec = buildMediaPromptSpec({ idea: "Perfume bottle on slate", format: "Both" });
  assert.ok(!("error" in bothSpec));
  assert.match(bothSpec.prompt, /4 distinct prompts/);
});

test("stripJsonCodeFence removes markdown code fences cleanly", () => {
  assert.equal(stripJsonCodeFence('```json\n{"a":1}\n```'), '{"a":1}');
  assert.equal(stripJsonCodeFence('{"a":2}'), '{"a":2}');
});

test("classifyGeminiError maps common API and network failures", () => {
  assert.equal(classifyGeminiError(new Error("API_KEY_INVALID")).code, "INVALID_API_KEY");
  assert.equal(classifyGeminiError(new Error("RESOURCE_EXHAUSTED 429")).code, "RATE_LIMITED");
  assert.equal(classifyGeminiError(new Error("Failed to fetch")).code, "NETWORK_ERROR");
  assert.equal(classifyGeminiError(new Error("model NOT_FOUND")).code, "MODEL_NOT_FOUND");
});

test("generateWithGemini rejects missing or malformed keys before network call", async () => {
  await assert.rejects(
    () => generateWithGemini("social", { productName: "Test" }, ""),
    (err: unknown) =>
      err instanceof Error && "code" in err && err.code === "MISSING_API_KEY"
  );

  await assert.rejects(
    () => generateWithGemini("social", { productName: "Test" }, "short key"),
    (err: unknown) =>
      err instanceof Error && "code" in err && err.code === "INVALID_API_KEY"
  );
});
