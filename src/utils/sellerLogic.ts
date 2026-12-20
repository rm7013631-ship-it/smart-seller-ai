import type {
  GenerationRecord,
  ListingFormInput,
  ListingResult,
  MediaFormInput,
  MediaPromptItem,
  MediaResult,
  SocialFormInput,
  SocialResult,
  ToolId,
  ValidationErrors,
} from "../types";

export const API_KEY_STORAGE_KEY = "smart_seller_ai_api_key";
export const HISTORY_STORAGE_KEY = "smart_seller_ai_history";
export const MAX_HISTORY_ITEMS = 5;
export const GEMINI_KEY_GUIDE_URL = "https://aistudio.google.com/app/apikey";

export const TOOL_META: Record<ToolId, { name: string; shortName: string; description: string }> = {
  listing: {
    name: "Product Listing Generator",
    shortName: "Listing",
    description: "SEO-ready titles, 5 selling bullets, descriptions, and search tags for Meesho, Flipkart & Amazon.",
  },
  social: {
    name: "Social Post & Ad Copywriter",
    shortName: "Social Ad",
    description: "Platform-native hooks, emoji captions, CTAs, and trending hashtags tailored to your audience.",
  },
  media: {
    name: "AI Image & Video Prompts",
    shortName: "Prompts",
    description: "Studio photography and short-video prompt blueprints ready to paste into AI generators.",
  },
};

export const LISTING_PRESETS: Array<{ label: string; values: ListingFormInput }> = [
  {
    label: "Cotton Kurti",
    values: {
      productName: "Floral Printed Pure Cotton Straight Kurti",
      features: "100% breathable Jaipur cotton, 3/4 sleeves, side slits, colorfast print, machine washable, sizes S to XXL",
      targetAudience: "Working women and college students looking for comfortable daily wear",
      language: "English",
    },
  },
  {
    label: "TWS Earbuds",
    values: {
      productName: "BassPro Wireless Bluetooth Earbuds",
      features: "Bluetooth 5.3, 40 hours playtime, environmental noise cancellation, IPX5 sweat resistant, fast Type-C charging",
      targetAudience: "Daily commuters, gym enthusiasts, and budget smartphone users in India",
      language: "Hindi",
    },
  },
  {
    label: "Brass Diya Set",
    values: {
      productName: "Handcrafted Solid Brass Peacock Diya Set (Pack of 2)",
      features: "Heavy pure brass, antique gold finish, stable wide base, easy to clean, reusable for festivals",
      targetAudience: "Homeowners buying festive decor and housewarming gifts",
      language: "Bengali",
    },
  },
];

export const SOCIAL_PRESETS: Array<{ label: string; values: SocialFormInput }> = [
  {
    label: "Festive Flash Sale",
    values: {
      productName: "Silk Blend Banarasi Saree Collection",
      platform: "Instagram",
      tone: "Urgent/Offer",
      details: "Flat 40% off for the first 100 orders plus free shipping across India",
    },
  },
  {
    label: "App Launch",
    values: {
      productName: "QuickBill GST Invoice App",
      platform: "YouTube Shorts",
      tone: "Exciting",
      details: "Create GST bills in 10 seconds from any Android phone",
    },
  },
  {
    label: "Telegram Deal",
    values: {
      productName: "Stainless Steel Vacuum Water Bottle 1L",
      platform: "Telegram",
      tone: "Professional",
      details: "Keeps drinks cold for 24 hours, leak-proof cap, Rs 399 limited deal",
    },
  },
];

export const MEDIA_PRESETS: Array<{ label: string; idea: string }> = [
  {
    label: "Perfume Bottle",
    idea: "Luxury amber glass men's perfume bottle resting on wet dark slate rock with subtle mist and warm golden rim light",
  },
  {
    label: "Kitchen Mixer",
    idea: "Compact matte black cordless vegetable chopper on a bright modern Indian kitchen counter with fresh tomatoes and herbs",
  },
  {
    label: "Sneaker Reel",
    idea: "Lightweight white and indigo running shoes splashing through shallow rainwater on a clean urban running track in slow motion",
  },
];

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) return "••••••••";
  return `${trimmed.slice(0, 6)}••••${trimmed.slice(-4)}`;
}

export function validateApiKeyInput(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim();
  if (!cleaned) {
    return { valid: false, cleaned: "", error: "Please paste your Gemini API key before saving." };
  }
  if (/\s/.test(cleaned)) {
    return { valid: false, cleaned: "", error: "API keys cannot contain spaces." };
  }
  if (cleaned.length < 15 || cleaned.length > 256) {
    return { valid: false, cleaned: "", error: "That key looks too short or invalid. Copy the full key from Google AI Studio." };
  }
  return { valid: true, cleaned };
}

export function validateListingForm(input: ListingFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.productName.trim()) {
    errors.productName = "Product name is required.";
  }
  if (!input.features.trim()) {
    errors.features = "Add key features or material details.";
  }
  if (!input.targetAudience.trim()) {
    errors.targetAudience = "Describe your target audience.";
  }
  return errors;
}

export function validateSocialForm(input: SocialFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.productName.trim()) {
    errors.productName = "Product or app name is required.";
  }
  return errors;
}

export function validateMediaForm(input: MediaFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.idea.trim() || input.idea.trim().length < 6) {
    errors.idea = "Enter a short product or scene idea (at least 6 characters).";
  }
  return errors;
}

export function normalizeListingResult(raw: unknown): ListingResult | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  const description = typeof obj.description === "string" ? obj.description.trim() : "";
  const bulletPoints = Array.isArray(obj.bulletPoints)
    ? obj.bulletPoints.map((b) => String(b).trim()).filter(Boolean).slice(0, 7)
    : [];
  const keywords = Array.isArray(obj.keywords)
    ? obj.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 20)
    : [];

  if (!title && bulletPoints.length === 0 && !description) return null;
  return { title, bulletPoints, description, keywords };
}

export function normalizeSocialResult(raw: unknown): SocialResult | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const hook = typeof obj.hook === "string" ? obj.hook.trim() : "";
  const caption = typeof obj.caption === "string" ? obj.caption.trim() : "";
  const cta = typeof obj.cta === "string" ? obj.cta.trim() : "";
  const hashtags = Array.isArray(obj.hashtags)
    ? obj.hashtags
        .map((h) => String(h).trim())
        .filter(Boolean)
        .map((h) => (h.startsWith("#") ? h : `#${h.replace(/\s+/g, "")}`))
        .slice(0, 18)
    : [];

  if (!hook && !caption && !cta) return null;
  return { hook, caption, cta, hashtags };
}

export function normalizeMediaResult(raw: unknown): MediaResult | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.prompts)) return null;

  const prompts: MediaPromptItem[] = obj.prompts
    .map((item, idx) => {
      if (!item || typeof item !== "object") return null;
      const p = item as Record<string, unknown>;
      const prompt = typeof p.prompt === "string" ? p.prompt.trim() : "";
      if (!prompt) return null;
      const formatRaw = typeof p.format === "string" ? p.format.toLowerCase() : "image";
      const format: "Image" | "Video" = formatRaw.includes("video") ? "Video" : "Image";
      return {
        title: typeof p.title === "string" && p.title.trim() ? p.title.trim() : `Prompt ${idx + 1}`,
        format,
        aspectRatio: typeof p.aspectRatio === "string" && p.aspectRatio.trim() ? p.aspectRatio.trim() : "1:1",
        prompt,
        bestFor: typeof p.bestFor === "string" && p.bestFor.trim() ? p.bestFor.trim() : "Social & storefront visuals",
      };
    })
    .filter((item): item is MediaPromptItem => item !== null);

  if (prompts.length === 0) return null;
  return { prompts };
}

export function formatListingForCopy(result: ListingResult): string {
  const bullets = result.bulletPoints.map((b) => `• ${b}`).join("\n");
  const keywords = result.keywords.join(", ");
  return [
    `PRODUCT TITLE:\n${result.title}`,
    `KEY HIGHLIGHTS:\n${bullets}`,
    `PRODUCT DESCRIPTION:\n${result.description}`,
    `SEARCH KEYWORDS:\n${keywords}`,
  ].join("\n\n");
}

export function formatSocialForCopy(result: SocialResult): string {
  const hashtags = result.hashtags.join(" ");
  return [result.hook, result.caption, result.cta, hashtags].filter(Boolean).join("\n\n");
}

export function formatMediaForCopy(result: MediaResult): string {
  return result.prompts
    .map(
      (item, index) =>
        `${index + 1}. ${item.title} (${item.format} · ${item.aspectRatio})\nBest for: ${item.bestFor}\n${item.prompt}`
    )
    .join("\n\n---\n\n");
}

export function formatRecordForCopy(record: GenerationRecord): string {
  if (record.tool === "listing") return formatListingForCopy(record.result);
  if (record.tool === "social") return formatSocialForCopy(record.result);
  return formatMediaForCopy(record.result);
}

export function addHistoryRecord(
  existing: GenerationRecord[],
  entry: GenerationRecord,
  limit = MAX_HISTORY_ITEMS
): GenerationRecord[] {
  const filtered = existing.filter((item) => item.id !== entry.id);
  return [entry, ...filtered].slice(0, limit);
}

export function parseStoredHistory(raw: string | null): GenerationRecord[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is GenerationRecord => {
        return (
          item !== null &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          (item.tool === "listing" || item.tool === "social" || item.tool === "media") &&
          typeof item.title === "string" &&
          typeof item.createdAt === "string" &&
          item.result !== null &&
          typeof item.result === "object"
        );
      })
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function formatRelativeTime(isoString: string, nowMs = Date.now()): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return "Just now";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
