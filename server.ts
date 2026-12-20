import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-helium",
  "gemini-3.6-flash",
] as const;

const MODEL_TIMEOUT_MS = 15000;
const PORT = Number(process.env.PORT) || 3000;
const MAX_FIELD_LEN = 1200;

const ALLOWED_LANGUAGES = new Set(["English", "Bengali", "Hindi"]);
const ALLOWED_PLATFORMS = new Set(["Facebook", "Instagram", "YouTube Shorts", "Telegram"]);
const ALLOWED_TONES = new Set(["Exciting", "Professional", "Urgent/Offer"]);
const ALLOWED_PROMPT_FORMATS = new Set(["Both", "Image", "Video"]);

let sharedAiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return sharedAiClient;
}

function sanitizeText(value: unknown, maxLen = MAX_FIELD_LEN): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function buildListingRequest(payload: Record<string, unknown>) {
  const productName = sanitizeText(payload.productName, 200);
  const features = sanitizeText(payload.features, MAX_FIELD_LEN);
  const targetAudience = sanitizeText(payload.targetAudience, 300);
  const languageRaw = sanitizeText(payload.language, 40);
  const language = ALLOWED_LANGUAGES.has(languageRaw) ? languageRaw : "English";

  if (!productName || !features || !targetAudience) {
    return { error: "Please fill in Product Name, Key Features/Material, and Target Audience." };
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
      description: { type: "string", description: "Detailed multi-paragraph product description" },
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

function buildSocialRequest(payload: Record<string, unknown>) {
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

function buildMediaPromptRequest(payload: Record<string, unknown>) {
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

function isRetryableModelError(err: unknown): boolean {
  const rawMessage = err instanceof Error ? err.message : String(err ?? "");
  const upper = rawMessage.toUpperCase();
  const statusHint =
    typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
      ? err.status
      : undefined;
  return (
    statusHint === 404 ||
    statusHint === 429 ||
    statusHint === 500 ||
    statusHint === 502 ||
    statusHint === 503 ||
    statusHint === 504 ||
    upper.includes("NOT_FOUND") ||
    upper.includes("IS NOT FOUND") ||
    upper.includes("HIGH DEMAND") ||
    upper.includes("UNAVAILABLE") ||
    upper.includes("OVERLOADED") ||
    upper.includes("TIMEOUT") ||
    upper.includes("DEADLINE_EXCEEDED") ||
    upper.includes("RESOURCE_EXHAUSTED")
  );
}

function withTimeout<T>(promise: Promise<T>, ms: number, model: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT waiting for ${model} after ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function classifyGeminiError(err: unknown): { status: number; code: string; message: string } {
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
    upper.includes("PERMISSION_DENIED") ||
    statusHint === 401 ||
    statusHint === 403 ||
    (statusHint === 400 && upper.includes("API_KEY"))
  ) {
    return {
      status: statusHint === 403 ? 403 : 401,
      code: "INVALID_API_KEY",
      message:
        "The server's Gemini API key could not authenticate. Check Settings > Secrets in AI Studio.",
    };
  }

  if (upper.includes("RESOURCE_EXHAUSTED") || statusHint === 429) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message:
        "Gemini API quota or rate limit was reached. Please wait a moment or check the billing tier in Settings > Secrets.",
    };
  }

  if (upper.includes("NOT_FOUND") || statusHint === 404) {
    return {
      status: 404,
      code: "MODEL_NOT_FOUND",
      message: `None of the configured models (${MODEL_CANDIDATES.join(", ")}) were available for this request.`,
    };
  }

  return {
    status: 502,
    code: "GENERATION_FAILED",
    message: "Failed to generate content from Gemini. Please try again in a moment.",
  };
}

function stripJsonCodeFence(rawText: string): string {
  return rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, model: MODEL_CANDIDATES[0] });
  });

  app.post("/api/generate", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: "SERVER_KEY_MISSING",
        error:
          "The server Gemini API key is not configured yet. Please check Settings > Secrets in AI Studio.",
      });
      return;
    }

    const body =
      req.body && typeof req.body === "object"
        ? (req.body as Record<string, unknown>)
        : {};
    const tool = typeof body.tool === "string" ? body.tool : "";
    const payload =
      body.payload && typeof body.payload === "object"
        ? (body.payload as Record<string, unknown>)
        : {};

    let spec:
      | { error: string }
      | { systemInstruction: string; prompt: string; schema: Record<string, unknown> };

    if (tool === "listing") {
      spec = buildListingRequest(payload);
    } else if (tool === "social") {
      spec = buildSocialRequest(payload);
    } else if (tool === "media") {
      spec = buildMediaPromptRequest(payload);
    } else {
      res.status(400).json({ code: "INVALID_TOOL", error: "Unknown generator tool selected." });
      return;
    }

    if ("error" in spec) {
      res.status(400).json({ code: "VALIDATION_ERROR", error: spec.error });
      return;
    }

    const triedModels: string[] = [];
    let lastErr: unknown = null;

    for (const model of MODEL_CANDIDATES) {
      try {
        const interaction = await withTimeout(
          ai.interactions.create({
            model,
            input: spec.prompt,
            system_instruction: spec.systemInstruction,
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: spec.schema,
            },
          }),
          MODEL_TIMEOUT_MS,
          model
        );

        const rawText = interaction.output_text?.trim() ?? "";
        if (!rawText) {
          triedModels.push(model);
          continue;
        }

        const cleaned = stripJsonCodeFence(rawText);
        let parsed: unknown;
        try {
          parsed = JSON.parse(cleaned);
        } catch {
          triedModels.push(model);
          continue;
        }

        res.json({
          tool,
          modelUsed: model,
          result: parsed,
          generatedAt: new Date().toISOString(),
        });
        return;
      } catch (err) {
        lastErr = err;
        if (isRetryableModelError(err)) {
          triedModels.push(model);
          console.warn(
            `Model ${model} unavailable (${err instanceof Error ? err.message.slice(0, 120) : "retryable error"}), trying fallback...`
          );
          continue;
        }
        const mapped = classifyGeminiError(err);
        res.status(mapped.status).json({
          code: mapped.code,
          error: mapped.message,
        });
        return;
      }
    }

    const mapped = classifyGeminiError(lastErr);
    res.status(mapped.status).json({
      code: mapped.code,
      error: `${mapped.message} (Tried: ${triedModels.join(", ")})`,
    });
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname, "dist");

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Seller AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
