export type ToolId = "listing" | "social" | "media";

export type ViewId = ToolId | "history";

export type ListingLanguage = "English" | "Bengali" | "Hindi";

export type SocialPlatform = "Facebook" | "Instagram" | "YouTube Shorts" | "Telegram";

export type SocialTone = "Exciting" | "Professional" | "Urgent/Offer";

export type MediaPromptFormat = "Both" | "Image" | "Video";

export interface ListingFormInput {
  productName: string;
  features: string;
  targetAudience: string;
  language: ListingLanguage;
}

export interface ListingResult {
  title: string;
  bulletPoints: string[];
  description: string;
  keywords: string[];
}

export interface SocialFormInput {
  productName: string;
  platform: SocialPlatform;
  tone: SocialTone;
  details: string;
}

export interface SocialResult {
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
}

export interface MediaFormInput {
  idea: string;
  format: MediaPromptFormat;
}

export interface MediaPromptItem {
  title: string;
  format: "Image" | "Video";
  aspectRatio: string;
  prompt: string;
  bestFor: string;
}

export interface MediaResult {
  prompts: MediaPromptItem[];
}

export type GenerationRecord =
  | {
      id: string;
      tool: "listing";
      title: string;
      metaLabel: string;
      createdAt: string;
      input: ListingFormInput;
      result: ListingResult;
    }
  | {
      id: string;
      tool: "social";
      title: string;
      metaLabel: string;
      createdAt: string;
      input: SocialFormInput;
      result: SocialResult;
    }
  | {
      id: string;
      tool: "media";
      title: string;
      metaLabel: string;
      createdAt: string;
      input: MediaFormInput;
      result: MediaResult;
    };

export interface ApiErrorState {
  code?: string;
  message: string;
}

export interface ValidationErrors {
  [field: string]: string;
}
