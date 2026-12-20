import test from "node:test";
import assert from "node:assert/strict";
import {
  addHistoryRecord,
  formatListingForCopy,
  formatMediaForCopy,
  formatRelativeTime,
  formatSocialForCopy,
  maskApiKey,
  MAX_HISTORY_ITEMS,
  normalizeListingResult,
  normalizeMediaResult,
  normalizeSocialResult,
  parseStoredHistory,
  validateApiKeyInput,
  validateListingForm,
  validateMediaForm,
  validateSocialForm,
} from "./sellerLogic";
import type { GenerationRecord } from "../types";

test("validateApiKeyInput rejects empty, spaced, and short values", () => {
  assert.equal(validateApiKeyInput("   ").valid, false);
  assert.equal(validateApiKeyInput("AIza1234 56789012345").valid, false);
  assert.equal(validateApiKeyInput("short").valid, false);
  const ok = validateApiKeyInput("  AIzaSyDemoKeyValueForUnitTest1234  ");
  assert.equal(ok.valid, true);
  assert.equal(ok.cleaned, "AIzaSyDemoKeyValueForUnitTest1234");
});

test("maskApiKey hides secret middle characters cleanly", () => {
  assert.equal(maskApiKey(""), "");
  assert.equal(maskApiKey("short"), "••••••••");
  assert.equal(maskApiKey("AIzaSyDemoKey1234"), "AIzaSy••••1234");
});

test("form validators catch blank inputs and accept valid inputs", () => {
  const listingErrs = validateListingForm({
    productName: " ",
    features: "",
    targetAudience: "",
    language: "English",
  });
  assert.equal(Object.keys(listingErrs).length, 3);
  assert.deepEqual(
    validateListingForm({
      productName: "Cotton Kurti",
      features: "Breathable fabric",
      targetAudience: "Office women",
      language: "Bengali",
    }),
    {}
  );

  assert.equal(
    Boolean(
      validateSocialForm({
        productName: "",
        platform: "Instagram",
        tone: "Exciting",
        details: "",
      }).productName
    ),
    true
  );

  assert.equal(
    Boolean(validateMediaForm({ idea: "mug", format: "Image" }).idea),
    true
  );
  assert.deepEqual(
    validateMediaForm({ idea: "Ceramic mug on wooden table", format: "Both" }),
    {}
  );
});

test("normalizers sanitize API payloads and prepend hashtags", () => {
  assert.equal(normalizeListingResult(null), null);
  const listing = normalizeListingResult({
    title: " Cotton Kurti ",
    bulletPoints: ["Point 1", " ", "Point 2"],
    description: " Soft daily wear ",
    keywords: ["kurti", "cotton"],
  });
  assert.equal(listing?.title, "Cotton Kurti");
  assert.deepEqual(listing?.bulletPoints, ["Point 1", "Point 2"]);

  const social = normalizeSocialResult({
    hook: "Stop scrolling!",
    caption: "Big sale live now",
    cta: "Tap link in bio",
    hashtags: ["sale", "#fashion"],
  });
  assert.deepEqual(social?.hashtags, ["#sale", "#fashion"]);

  const media = normalizeMediaResult({
    prompts: [
      {
        title: "Hero Shot",
        format: "video reel",
        aspectRatio: "9:16",
        prompt: "Slow zoom on amber bottle",
        bestFor: "Instagram Reels",
      },
      { title: "Empty", prompt: "   " },
    ],
  });
  assert.equal(media?.prompts.length, 1);
  assert.equal(media?.prompts[0].format, "Video");
});

test("copy formatters output complete labeled sections", () => {
  const listingText = formatListingForCopy({
    title: "Pure Cotton Kurti",
    bulletPoints: ["Breathable", "Colorfast"],
    description: "Comfortable daily wear.",
    keywords: ["kurti", "cotton kurti"],
  });
  assert.match(listingText, /PRODUCT TITLE:/);
  assert.match(listingText, /• Breathable/);
  assert.match(listingText, /kurti, cotton kurti/);

  const socialText = formatSocialForCopy({
    hook: "Flash deal!",
    caption: "40% off today.",
    cta: "Order now.",
    hashtags: ["#sale", "#india"],
  });
  assert.match(socialText, /Flash deal!/);
  assert.match(socialText, /#sale #india/);

  const mediaText = formatMediaForCopy({
    prompts: [
      {
        title: "Studio Hero",
        format: "Image",
        aspectRatio: "1:1",
        prompt: "Crisp lighting on white marble",
        bestFor: "Amazon main image",
      },
    ],
  });
  assert.match(mediaText, /Studio Hero \(Image · 1:1\)/);
  assert.match(mediaText, /Crisp lighting on white marble/);
});

test("history keeps newest entries first and caps at MAX_HISTORY_ITEMS (5)", () => {
  let list: GenerationRecord[] = [];
  for (let i = 1; i <= 7; i++) {
    list = addHistoryRecord(list, {
      id: `id-${i}`,
      tool: "listing",
      title: `Item ${i}`,
      metaLabel: "English",
      createdAt: "2026-12-20T00:00:00.000Z",
      input: {
        productName: `Item ${i}`,
        features: "Features",
        targetAudience: "Buyers",
        language: "English",
      },
      result: {
        title: `Item ${i}`,
        bulletPoints: ["One"],
        description: "Desc",
        keywords: ["tag"],
      },
    });
  }
  assert.equal(list.length, MAX_HISTORY_ITEMS);
  assert.equal(list[0].id, "id-7");
  assert.equal(list[4].id, "id-3");

  assert.deepEqual(parseStoredHistory("{not valid json"), []);
  assert.equal(parseStoredHistory(JSON.stringify(list)).length, 5);
});

test("formatRelativeTime returns readable labels", () => {
  const base = Date.parse("2026-12-20T12:00:00.000Z");
  assert.equal(formatRelativeTime("2026-12-20T11:59:40.000Z", base), "Just now");
  assert.equal(formatRelativeTime("2026-12-20T11:55:00.000Z", base), "5m ago");
  assert.equal(formatRelativeTime("2026-12-20T09:00:00.000Z", base), "3h ago");
  assert.equal(formatRelativeTime("2026-12-18T12:00:00.000Z", base), "2d ago");
});
