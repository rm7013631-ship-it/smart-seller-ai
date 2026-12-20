import { GoogleGenAI } from "@google/genai";
import type { ToolId } from "../types";

export const MODEL_NAME = "gemini-3.5-flash-lite";
const MAX_FIELD_LEN = 1200;

const ALLOWED_LANGUAGES = new Set(["English", "Bengali", "Hindi"]);
const ALLOWED_PLATFORMS = new Set(["Facebook", "Instagram", "YouTube Shorts", "Telegram"]);
const ALLOWED_TONES = new Set(["Exciting", "Professional", "Urgent/Offer"]);
const ALLOWED_PROMPT_FORMATS = new Set(["Both", "Image", "Video"]);

export interface GenerationSpec {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}

export class GeminiClientError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "GeminiClientError";
    this.code = code;
  }
}

function sanitizeText(value: unknown, maxLen = MAX_FIELD_LEN): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export function buildListingSpec(
  payload: Record<string, unknown>
): GenerationSpec | { error: string } {
  const productName = sanitizeText(payload.productName, 200);
  const features = sanitizeText(payload.features, MAX_FIELD_LEN);
  const targetAudience = sanitizeText(payload.targetAudience, 300);
  const languageRaw = sanitizeText(payload.language, 40);
  const language = ALLOWED_LANGUAGES.has(languageRaw) ? languageRaw : "English";

  if (!productName || !features || !targetAudience) {
    return {
      error: "Please fill in Product Name, Key Features/Material, and Target Audience.",
    };
  }

  const systemInstruction =
    "You are an expert e-commerce listing strategist specializing in Meesho, Flipkart, Amazon India, and D2C marketplaces. Write accurate, high-converting, policy-compliant product listings with natural keyword density and zero fabricated certifications or medical claims.";

  const prompt = [
    `Generate a complete e-commerce product listing strictly in ${language}.`,
    `Product Name: ${productName}`,
    `Key Features / Material: ${features}`,
    `Target Audience: ${targetAudience}`,
    "",
    "Requirements:",
    "- title: SEO-friendly product title (under 180 characters, clear brand-free keyword ordering).",
    "- bulletPoints: Exactly 5 concise, benefit-driven bullet points highlighting material, comfort/usage, value, and fit for the audience.",
    "- description: Detailed, persuasive product description in 2-3 clear paragraphs.",
    "- keywords: 10 to 14 high-intent search keywords/tags buyers search on Meesho, Flipkart, and Amazon.",
    `All text fields must be written naturally in ${language}.`,
  ].join("\n");

  const schema = {
    type: "object",
    properties: {
      title: { type: "string", description: "SEO-friendly product title" },
      bulletPoints: {
        type: "array",
        items: { type: "string" },
        description: "Exactly 5 attractive, benefit-driven bullet points",
      },
      description: {
        type: "string",
        description: "Detailed multi-paragraph product description",
      },
      keywords: {
        type: "array",
        items: { type: "string" },
        description: "10 to 14 relevant search keywords and tags",
      },
    },
    required: ["title", "bulletPoints", "description", "keywords"],
  };

  return { systemInstruction, prompt, schema };
}

export function buildSocialSpec(
  payload: Record<string, unknown>
): GenerationSpec | { error: string } {
  const productName = sanitizeText(payload.productName, 200);
  const platformRaw = sanitizeText(payload.platform, 40);
  const toneRaw = sanitizeText(payload.tone, 40);
  const details = sanitizeText(payload.details, 600);

  const platform = ALLOWED_PLATFORMS.has(platformRaw) ? platformRaw : "Instagram";
  const tone = ALLOWED_TONES.has(toneRaw) ? toneRaw : "Exciting";

  if (!productName) {
    return { error: "Please enter a Product or App Name." };
  }

  const systemInstruction =
    "You are a senior social media copywriter and performance marketer. You write scroll-stopping, native-feeling posts tailored to each platform's pacing and format without spammy claims.";

  const prompt = [
    `Write a high-converting ${platform} post for the following product/app:`,
    `Product / App Name: ${productName}`,
    `Platform: ${platform}`,
    `Tone: ${tone}`,
    details ? `Additional Context / Offer: ${details}` : "",
    "",
    "Requirements:",
    "- hook: One punchy, scroll-stopping opening line tailored to the platform and tone.",
    "- caption: Engaging body caption with natural, tasteful emojis and scannable line breaks.",
    "- cta: Clear, action-oriented call-to-action matching the platform (e.g., link in bio, comment, subscribe, join channel).",
    "- hashtags: 8 to 12 relevant, trending hashtags including the `#` prefix.",
  ]
    .filter(Boolean)
    .join("\n");

  const schema = {
    type: "object",
    properties: {
      hook: { type: "string", description: "Scroll-stopping opening hook" },
      caption: { type: "string", description: "Engaging caption with emojis" },
      cta: { type: "string", description: "Clear call-to-action" },
      hashtags: {
        type: "array",
        items: { type: "string" },
        description: "8 to 12 trending hashtags starting with #",
      },
    },
    required: ["hook", "caption", "cta", "hashtags"],
  };

  return { systemInstruction, prompt, schema };
}

export function buildMediaPromptSpec(
  payload: Record<string, unknown>
): GenerationSpec | { error: string } {
  const idea = sanitizeText(payload.idea, MAX_FIELD_LEN);
  const formatRaw = sanitizeText(payload.format, 40);
  const format = ALLOWED_PROMPT_FORMATS.has(formatRaw) ? formatRaw : "Both";

  if (!idea) {
    return { error: "Please describe your product or scene idea." };
  }

  const formatGuidance =
    format === "Image"
      ? "Return 3 distinct AI IMAGE generation prompts (hero studio shot, lifestyle context shot, detail/macro shot)."
      : format === "Video"
        ? "Return 3 distinct AI VIDEO generation prompts (product reveal, lifestyle usage reel, energetic offer transition)."
        : "Return 4 distinct prompts: 2 AI IMAGE prompts (hero studio shot, lifestyle context shot) and 2 AI VIDEO prompts (product reveal motion shot, short vertical ad reel).";

  const systemInstruction =
    "You are an expert commercial art director and AI prompt engineer. You craft vivid, richly detailed, production-ready prompts optimized for modern AI image and video generators (camera lens, lighting, surface texture, composition, color grading, and motion cues for video).";

  const prompt = [
    "Create high-converting AI image/video generation prompts for the following idea:",
    `Product / Scene Idea: ${idea}`,
    formatGuidance,
    "",
    "For each prompt object include:",
    "- title: Short descriptive title (e.g. 'Minimalist Marble Studio Hero')",
    "- format: Either 'Image' or 'Video'",
    "- aspectRatio: Recommended ratio such as '1:1', '4:5', '9:16', or '16:9'",
    "- prompt: Full ready-to-paste detailed prompt describing subject, environment, lighting, lens/camera movement, textures, and mood.",
    "- bestFor: Short phrase describing where to use it (e.g. 'Meesho & Amazon main image' or 'Instagram Reels ad hook').",
  ].join("\n");

  const schema = {
    type: "object",
    properties: {
      prompts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            format: { type: "string" },
            aspectRatio: { type: "string" },
            prompt: { type: "string" },
            bestFor: { type: "string" },
          },
          required: ["title", "format", "aspectRatio", "prompt", "bestFor"],
        },
      },
    },
    required: ["prompts"],
  };

  return { systemInstruction, prompt, schema };
}

export function classifyGeminiError(err: unknown): { code: string; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? "Unknown error");
  const upper = rawMessage.toUpperCase();
  const statusHint =
    typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
      ? err.status
      : undefined;

  if (
    upper.includes("API_KEY_INVALID") ||
    upper.includes("INVALID API KEY") ||
    upper.includes("API KEY NOT VALID") ||
    statusHint === 401 ||
    (statusHint === 400 && upper.includes("API_KEY"))
  ) {
    return {
      code: "INVALID_API_KEY",
      message:
        "Your Gemini API key appears invalid. Double-check the key in API Key Settings and try again.",
    };
  }

  if (upper.includes("PERMISSION_DENIED") || statusHint === 403) {
    return {
      code: "INVALID_API_KEY",
      message:
        "Access was denied for this Gemini API key. Verify it is active and has Gemini API access enabled.",
    };
  }

  if (upper.includes("RESOURCE_EXHAUSTED") || statusHint === 429) {
    return {
      code: "RATE_LIMITED",
      message:
        "Gemini API quota or rate limit reached for this key. Wait a moment or check your Google AI Studio quota.",
    };
  }

  if (upper.includes("NOT_FOUND") || statusHint === 404) {
    return {
      code: "MODEL_NOT_FOUND",
      message: `The requested model (${MODEL_NAME}) was not found for this API key. Check your key permissions in Google AI Studio.`,
    };
  }

  if (upper.includes("FAILED TO FETCH") || upper.includes("NETWORK")) {
    return {
      code: "NETWORK_ERROR",
      message:
        "Could not reach the Gemini API. Check your internet connection or browser extensions blocking googleapis.com, then try again.",
    };
  }

  return {
    code: "GENERATION_FAILED",
    message:
      "Failed to generate content from Gemini. Please check your connection and API key, then try again.",
  };
}

export function stripJsonCodeFence(rawText: string): string {
  return rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

export async function generateWithGemini(
  tool: ToolId,
  payload: Record<string, unknown>,
  rawApiKey: string
): Promise<{ result: unknown; generatedAt: string }> {
  const apiKey = rawApiKey.trim();

  if (!apiKey) {
    throw new GeminiClientError(
      "MISSING_API_KEY",
      "Your Gemini API key is missing. Open API Key Settings to add your free key."
    );
  }

  if (apiKey.length < 15 || apiKey.length > 256 || /\s/.test(apiKey)) {
    throw new GeminiClientError(
      "INVALID_API_KEY",
      "The saved Gemini API key format looks invalid. Paste your full key from Google AI Studio."
    );
  }

  let spec: GenerationSpec | { error: string };
  if (tool === "listing") {
    spec = buildListingSpec(payload);
  } else if (tool === "social") {
    spec = buildSocialSpec(payload);
  } else {
    spec = buildMediaPromptSpec(payload);
  }

  if ("error" in spec) {
    throw new GeminiClientError("VALIDATION_ERROR", spec.error);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: spec.prompt,
      system_instruction: spec.systemInstruction,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: spec.schema,
      },
    });

    const rawText = interaction.output_text?.trim() ?? "";
    if (!rawText) {
      throw new GeminiClientError(
        "EMPTY_RESPONSE",
        "Gemini returned an empty response. Please try again with more descriptive input."
      );
    }

    const cleaned = stripJsonCodeFence(rawText);
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new GeminiClientError(
        "PARSE_ERROR",
        "Gemini returned an unexpected format. Please click Generate again."
      );
    }

    return {
      result: parsed,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof GeminiClientError) {
      throw err;
    }
    const mapped = classifyGeminiError(err);
    throw new GeminiClientError(mapped.code, mapped.message);
  }
}
