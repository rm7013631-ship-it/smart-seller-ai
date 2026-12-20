import {
  AlertCircle,
  Film,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Package,
  Share2,
  Video,
} from "lucide-react";
import type {
  ApiErrorState,
  ListingResult,
  MediaResult,
  SocialResult,
  ToolId,
} from "../types";
import {
  formatListingForCopy,
  formatMediaForCopy,
  formatSocialForCopy,
} from "../utils/sellerLogic";
import { CopyButton } from "./CopyButton";

interface ResultCopyProp {
  onCopied: (message: string) => void;
}

export function GenerationLoadingCard({ tool }: { tool: ToolId }) {
  const label =
    tool === "listing"
      ? "Crafting SEO listing with Gemini 3.5 Flash Lite..."
      : tool === "social"
        ? "Writing platform-ready social copy..."
        : "Designing high-converting image & video prompts...";

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-5"
    >
      <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
        <Loader2 className="w-5 h-5 text-indigo-700 animate-spin shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Usually finishes in a few seconds
          </p>
        </div>
      </div>

      <div className="space-y-4 animate-pulse" aria-hidden="true">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-slate-200" />
          <div className="h-5 w-11/12 rounded bg-slate-200" />
        </div>
        <div className="space-y-2.5 pt-2">
          <div className="h-3 w-36 rounded bg-slate-200" />
          <div className="h-3.5 w-full rounded bg-slate-100" />
          <div className="h-3.5 w-5/6 rounded bg-slate-100" />
          <div className="h-3.5 w-4/5 rounded bg-slate-100" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3 w-32 rounded bg-slate-200" />
          <div className="h-16 w-full rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export function GenerationErrorCard({
  error,
  onOpenSettings,
}: {
  error: ApiErrorState;
  onOpenSettings: () => void;
}) {
  const isKeyError =
    error.code === "MISSING_API_KEY" || error.code === "INVALID_API_KEY";

  return (
    <div
      role="alert"
      className="rounded-2xl bg-red-50 border border-red-200 p-5 sm:p-6 animate-panel-in"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-3 min-w-0">
          <div>
            <h3 className="text-sm font-semibold text-red-900">
              {isKeyError ? "Gemini API Key Needed" : "Generation Could Not Complete"}
            </h3>
            <p className="mt-1 text-sm text-red-800/90 leading-relaxed">
              {error.message}
            </p>
          </div>
          {isKeyError && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Open API Key Settings
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ResultEmptyState({ tool }: { tool: ToolId }) {
  const config =
    tool === "listing"
      ? {
          icon: Package,
          title: "Your product listing will appear here",
          subtitle:
            "Enter your product name, key features, and target buyers to generate an SEO title, 5 bullet points, description, and search tags.",
          items: [
            "Marketplace-ready title",
            "5 benefit-driven bullets",
            "Detailed description",
            "High-intent search keywords",
          ],
        }
      : tool === "social"
        ? {
            icon: Share2,
            title: "Your social media copy will appear here",
            subtitle:
              "Choose your platform and tone to get a scroll-stopping hook, engaging caption, clear CTA, and trending hashtags.",
            items: [
              "Attention-grabbing hook",
              "Emoji-formatted caption",
              "Conversion-focused CTA",
              "Trending hashtag set",
            ],
          }
        : {
            icon: Film,
            title: "Your AI prompt pack will appear here",
            subtitle:
              "Describe your product or scene idea to generate richly detailed prompts ready for AI image and video generators.",
            items: [
              "Commercial lighting cues",
              "Camera angle & lens details",
              "Aspect ratio recommendations",
              "Image & video variants",
            ],
          };

  const Icon = config.icon;

  return (
    <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-6 sm:p-10 flex flex-col justify-center min-h-[340px] xl:min-h-[468px]">
      <div className="max-w-md">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-800 mb-4">
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">{config.title}</h3>
        <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{config.subtitle}</p>
        <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-600">
          {config.items.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ListingResultView({
  result,
  metaLabel,
  onCopied,
}: {
  result: ListingResult;
  metaLabel?: string;
} & ResultCopyProp) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/60">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">Generated Product Listing</h3>
          {metaLabel && <p className="text-xs text-slate-500 mt-0.5">{metaLabel}</p>}
        </div>
        <CopyButton
          text={formatListingForCopy(result)}
          label="Copy Full Listing"
          variant="primary"
          size="sm"
          onCopied={onCopied}
        />
      </div>

      <div className="divide-y divide-slate-100">
        <section className="px-5 sm:px-6 py-5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">SEO Product Title</h4>
            <CopyButton text={result.title} label="Copy" onCopied={onCopied} />
          </div>
          <p className="text-base font-semibold text-slate-900 leading-snug">{result.title}</p>
        </section>

        <section className="px-5 sm:px-6 py-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">
              Key Highlights ({result.bulletPoints.length})
            </h4>
            <CopyButton
              text={result.bulletPoints.map((b) => `• ${b}`).join("\n")}
              label="Copy Bullets"
              onCopied={onCopied}
            />
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            {result.bulletPoints.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-0.5 font-mono text-xs font-medium text-indigo-700 tabular-nums shrink-0 w-4">
                  {idx + 1}.
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-5 sm:px-6 py-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">Product Description</h4>
            <CopyButton text={result.description} label="Copy" onCopied={onCopied} />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {result.description}
          </p>
        </section>

        <section className="px-5 sm:px-6 py-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">
              Search Keywords &amp; Tags ({result.keywords.length})
            </h4>
            <CopyButton
              text={result.keywords.join(", ")}
              label="Copy Tags"
              onCopied={onCopied}
            />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {result.keywords.join(" · ")}
          </p>
        </section>
      </div>
    </div>
  );
}

export function SocialResultView({
  result,
  metaLabel,
  onCopied,
}: {
  result: SocialResult;
  metaLabel?: string;
} & ResultCopyProp) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/60">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">Generated Social Copy</h3>
          {metaLabel && <p className="text-xs text-slate-500 mt-0.5">{metaLabel}</p>}
        </div>
        <CopyButton
          text={formatSocialForCopy(result)}
          label="Copy Full Post"
          variant="primary"
          size="sm"
          onCopied={onCopied}
        />
      </div>

      <div className="divide-y divide-slate-100">
        <section className="px-5 sm:px-6 py-5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">Catchy Hook</h4>
            <CopyButton text={result.hook} label="Copy" onCopied={onCopied} />
          </div>
          <p className="text-base font-semibold text-slate-900 leading-snug">{result.hook}</p>
        </section>

        <section className="px-5 sm:px-6 py-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">Engaging Caption</h4>
            <CopyButton text={result.caption} label="Copy" onCopied={onCopied} />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {result.caption}
          </p>
        </section>

        <section className="px-5 sm:px-6 py-5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">Call-to-Action (CTA)</h4>
            <CopyButton text={result.cta} label="Copy" onCopied={onCopied} />
          </div>
          <p className="text-sm font-semibold text-indigo-900 leading-relaxed">{result.cta}</p>
        </section>

        <section className="px-5 sm:px-6 py-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-xs font-semibold text-slate-500">
              Trending Hashtags ({result.hashtags.length})
            </h4>
            <CopyButton
              text={result.hashtags.join(" ")}
              label="Copy Hashtags"
              onCopied={onCopied}
            />
          </div>
          <p className="text-sm font-medium text-indigo-800 leading-relaxed break-words">
            {result.hashtags.join(" ")}
          </p>
        </section>
      </div>
    </div>
  );
}

export function MediaResultView({
  result,
  metaLabel,
  onCopied,
}: {
  result: MediaResult;
  metaLabel?: string;
} & ResultCopyProp) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/60">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">
            Generated AI Prompts ({result.prompts.length})
          </h3>
          {metaLabel && <p className="text-xs text-slate-500 mt-0.5">{metaLabel}</p>}
        </div>
        <CopyButton
          text={formatMediaForCopy(result)}
          label="Copy All Prompts"
          variant="primary"
          size="sm"
          onCopied={onCopied}
        />
      </div>

      <div className="divide-y divide-slate-100">
        {result.prompts.map((item, index) => (
          <section key={index} className="px-5 sm:px-6 py-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-indigo-800">
                    {item.format === "Video" ? (
                      <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {item.format}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.aspectRatio}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.bestFor}</span>
                </div>
              </div>
              <CopyButton
                text={item.prompt}
                label="Copy Prompt"
                ariaLabel={`Copy prompt: ${item.title}`}
                onCopied={onCopied}
              />
            </div>

            <p className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {item.prompt}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
