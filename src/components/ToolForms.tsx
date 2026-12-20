import { type FormEvent } from "react";
import { Loader2, Send } from "lucide-react";
import type {
  ListingFormInput,
  ListingLanguage,
  MediaFormInput,
  MediaPromptFormat,
  SocialFormInput,
  SocialPlatform,
  SocialTone,
  ValidationErrors,
} from "../types";
import {
  LISTING_PRESETS,
  MEDIA_PRESETS,
  SOCIAL_PRESETS,
} from "../utils/sellerLogic";

const LANGUAGES: ListingLanguage[] = ["English", "Bengali", "Hindi"];
const PLATFORMS: SocialPlatform[] = [
  "Facebook",
  "Instagram",
  "YouTube Shorts",
  "Telegram",
];
const TONES: SocialTone[] = ["Exciting", "Professional", "Urgent/Offer"];
const PROMPT_FORMATS: Array<{ id: MediaPromptFormat; label: string }> = [
  { id: "Both", label: "Image & Video" },
  { id: "Image", label: "Image Only" },
  { id: "Video", label: "Video Only" },
];

const INPUT_BASE =
  "w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-colors";

function inputClass(hasError: boolean): string {
  return `${INPUT_BASE} ${
    hasError
      ? "border-red-300 focus:border-red-500 focus:ring-red-100"
      : "border-slate-200 focus:border-indigo-700 focus:ring-indigo-100"
  }`;
}

export function ListingForm({
  values,
  errors,
  isLoading,
  onChange,
  onSubmit,
  onPreset,
}: {
  values: ListingFormInput;
  errors: ValidationErrors;
  isLoading: boolean;
  onChange: (next: ListingFormInput) => void;
  onSubmit: (e: FormEvent) => void;
  onPreset: (preset: ListingFormInput) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-2">
        <span className="text-xs font-medium text-slate-500">Quick sample</span>
        <div className="flex flex-wrap gap-1.5">
          {LISTING_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onPreset(preset.values)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 hover:border-indigo-200 transition-colors whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="listing-product-name"
          className="block text-sm font-medium text-slate-800"
        >
          Product Name
        </label>
        <input
          id="listing-product-name"
          type="text"
          value={values.productName}
          onChange={(e) => onChange({ ...values, productName: e.target.value })}
          placeholder="e.g., Floral Printed Pure Cotton Kurti"
          className={inputClass(Boolean(errors.productName))}
          aria-invalid={Boolean(errors.productName)}
          aria-describedby={errors.productName ? "listing-product-error" : undefined}
        />
        {errors.productName && (
          <p id="listing-product-error" className="text-xs font-medium text-red-700">
            {errors.productName}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="listing-features"
          className="block text-sm font-medium text-slate-800"
        >
          Key Features / Material
        </label>
        <textarea
          id="listing-features"
          rows={3}
          value={values.features}
          onChange={(e) => onChange({ ...values, features: e.target.value })}
          placeholder="e.g., 100% breathable cotton, 3/4 sleeves, machine washable, colorfast print"
          className={`${inputClass(Boolean(errors.features))} resize-y min-h-[92px]`}
          aria-invalid={Boolean(errors.features)}
          aria-describedby={errors.features ? "listing-features-error" : undefined}
        />
        {errors.features && (
          <p id="listing-features-error" className="text-xs font-medium text-red-700">
            {errors.features}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="listing-audience"
          className="block text-sm font-medium text-slate-800"
        >
          Target Audience
        </label>
        <input
          id="listing-audience"
          type="text"
          value={values.targetAudience}
          onChange={(e) => onChange({ ...values, targetAudience: e.target.value })}
          placeholder="e.g., College students and office-going women"
          className={inputClass(Boolean(errors.targetAudience))}
          aria-invalid={Boolean(errors.targetAudience)}
          aria-describedby={errors.targetAudience ? "listing-audience-error" : undefined}
        />
        {errors.targetAudience && (
          <p id="listing-audience-error" className="text-xs font-medium text-red-700">
            {errors.targetAudience}
          </p>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-800">Output Language</legend>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
          {LANGUAGES.map((lang) => {
            const active = values.language === lang;
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...values, language: lang })}
                className={`min-h-[40px] rounded-lg px-2 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  active
                    ? "bg-white text-indigo-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900 active:scale-[0.99] disabled:opacity-65 disabled:cursor-not-allowed transition-all shadow-sm shadow-indigo-900/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            <span>Generating Listing...</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Generate Product Listing</span>
          </>
        )}
      </button>
    </form>
  );
}

export function SocialForm({
  values,
  errors,
  isLoading,
  onChange,
  onSubmit,
  onPreset,
}: {
  values: SocialFormInput;
  errors: ValidationErrors;
  isLoading: boolean;
  onChange: (next: SocialFormInput) => void;
  onSubmit: (e: FormEvent) => void;
  onPreset: (preset: SocialFormInput) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-2">
        <span className="text-xs font-medium text-slate-500">Quick sample</span>
        <div className="flex flex-wrap gap-1.5">
          {SOCIAL_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onPreset(preset.values)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 hover:border-indigo-200 transition-colors whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="social-product-name"
          className="block text-sm font-medium text-slate-800"
        >
          Product / App Name
        </label>
        <input
          id="social-product-name"
          type="text"
          value={values.productName}
          onChange={(e) => onChange({ ...values, productName: e.target.value })}
          placeholder="e.g., Silk Blend Banarasi Saree Collection"
          className={inputClass(Boolean(errors.productName))}
          aria-invalid={Boolean(errors.productName)}
          aria-describedby={errors.productName ? "social-product-error" : undefined}
        />
        {errors.productName && (
          <p id="social-product-error" className="text-xs font-medium text-red-700">
            {errors.productName}
          </p>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-800">Platform</legend>
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
          {PLATFORMS.map((platform) => {
            const active = values.platform === platform;
            return (
              <button
                key={platform}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...values, platform })}
                className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  active
                    ? "bg-white text-indigo-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {platform}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-800">Tone</legend>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
          {TONES.map((tone) => {
            const active = values.tone === tone;
            return (
              <button
                key={tone}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...values, tone })}
                className={`min-h-[40px] rounded-lg px-2 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  active
                    ? "bg-white text-indigo-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tone}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label
          htmlFor="social-details"
          className="block text-sm font-medium text-slate-800"
        >
          Offer or Key Angle <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="social-details"
          rows={2}
          value={values.details}
          onChange={(e) => onChange({ ...values, details: e.target.value })}
          placeholder="e.g., Flat 40% off for first 100 buyers + free COD shipping"
          className={`${inputClass(false)} resize-y min-h-[76px]`}
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900 active:scale-[0.99] disabled:opacity-65 disabled:cursor-not-allowed transition-all shadow-sm shadow-indigo-900/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            <span>Writing Post Copy...</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Generate Social Post</span>
          </>
        )}
      </button>
    </form>
  );
}

export function MediaForm({
  values,
  errors,
  isLoading,
  onChange,
  onSubmit,
  onPreset,
}: {
  values: MediaFormInput;
  errors: ValidationErrors;
  isLoading: boolean;
  onChange: (next: MediaFormInput) => void;
  onSubmit: (e: FormEvent) => void;
  onPreset: (idea: string) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-2">
        <span className="text-xs font-medium text-slate-500">Quick sample</span>
        <div className="flex flex-wrap gap-1.5">
          {MEDIA_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onPreset(preset.idea)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 hover:border-indigo-200 transition-colors whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="media-idea"
          className="block text-sm font-medium text-slate-800"
        >
          Product or Scene Idea
        </label>
        <textarea
          id="media-idea"
          rows={5}
          value={values.idea}
          onChange={(e) => onChange({ ...values, idea: e.target.value })}
          placeholder="e.g., Luxury amber glass perfume bottle on wet dark slate with soft mist and warm golden rim light..."
          className={`${inputClass(Boolean(errors.idea))} resize-y min-h-[132px]`}
          aria-invalid={Boolean(errors.idea)}
          aria-describedby={errors.idea ? "media-idea-error" : undefined}
        />
        {errors.idea && (
          <p id="media-idea-error" className="text-xs font-medium text-red-700">
            {errors.idea}
          </p>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-800">Prompt Format</legend>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
          {PROMPT_FORMATS.map((fmt) => {
            const active = values.format === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...values, format: fmt.id })}
                className={`min-h-[40px] rounded-lg px-2 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  active
                    ? "bg-white text-indigo-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900 active:scale-[0.99] disabled:opacity-65 disabled:cursor-not-allowed transition-all shadow-sm shadow-indigo-900/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            <span>Building Prompts...</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Generate Prompts</span>
          </>
        )}
      </button>
    </form>
  );
}
