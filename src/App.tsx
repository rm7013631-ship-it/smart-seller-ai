/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  Clock,
  Film,
  KeyRound,
  Package,
  Share2,
  ShoppingBag,
} from "lucide-react";
import type {
  ApiErrorState,
  GenerationRecord,
  ListingFormInput,
  ListingResult,
  MediaFormInput,
  MediaResult,
  SocialFormInput,
  SocialResult,
  ToolId,
  ValidationErrors,
  ViewId,
} from "./types";
import {
  addHistoryRecord,
  API_KEY_STORAGE_KEY,
  HISTORY_STORAGE_KEY,
  MAX_HISTORY_ITEMS,
  normalizeListingResult,
  normalizeMediaResult,
  normalizeSocialResult,
  parseStoredHistory,
  TOOL_META,
  validateListingForm,
  validateMediaForm,
  validateSocialForm,
} from "./utils/sellerLogic";
import { ApiKeyModal } from "./components/ApiKeyModal";
import { HistoryView } from "./components/HistoryView";
import {
  GenerationErrorCard,
  GenerationLoadingCard,
  ListingResultView,
  MediaResultView,
  ResultEmptyState,
  SocialResultView,
} from "./components/ResultViews";
import { Toast } from "./components/Toast";
import { ListingForm, MediaForm, SocialForm } from "./components/ToolForms";

const NAV_ITEMS: Array<{
  id: ViewId;
  label: string;
  mobileLabel: string;
  icon: typeof Package;
}> = [
  { id: "listing", label: "Product Listing", mobileLabel: "Listing", icon: Package },
  { id: "social", label: "Social & Ad Copy", mobileLabel: "Social Ad", icon: Share2 },
  { id: "media", label: "Image & Video Prompts", mobileLabel: "Prompts", icon: Film },
  { id: "history", label: "Recent History", mobileLabel: "History", icon: Clock },
];

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `gen-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>("listing");
  const [apiKey, setApiKey] = useState<string>("");
  const [isKeyModalOpen, setIsKeyModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [history, setHistory] = useState<GenerationRecord[]>([]);

  const [listingForm, setListingForm] = useState<ListingFormInput>({
    productName: "",
    features: "",
    targetAudience: "",
    language: "English",
  });
  const [socialForm, setSocialForm] = useState<SocialFormInput>({
    productName: "",
    platform: "Instagram",
    tone: "Exciting",
    details: "",
  });
  const [mediaForm, setMediaForm] = useState<MediaFormInput>({
    idea: "",
    format: "Both",
  });

  const [formErrors, setFormErrors] = useState<Record<ToolId, ValidationErrors>>({
    listing: {},
    social: {},
    media: {},
  });

  const [loadingByTool, setLoadingByTool] = useState<Record<ToolId, boolean>>({
    listing: false,
    social: false,
    media: false,
  });

  const [apiErrorByTool, setApiErrorByTool] = useState<
    Record<ToolId, ApiErrorState | null>
  >({
    listing: null,
    social: null,
    media: null,
  });

  const [listingResult, setListingResult] = useState<{
    data: ListingResult;
    metaLabel: string;
  } | null>(null);
  const [socialResult, setSocialResult] = useState<{
    data: SocialResult;
    metaLabel: string;
  } | null>(null);
  const [mediaResult, setMediaResult] = useState<{
    data: MediaResult;
    metaLabel: string;
  } | null>(null);

  useEffect(() => {
    try {
      const savedKey = window.localStorage.getItem(API_KEY_STORAGE_KEY);
      if (savedKey) setApiKey(savedKey);
      const savedHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      setHistory(parseStoredHistory(savedHistory));
    } catch {
      // Ignore storage access errors in restricted privacy contexts
    }
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const persistHistory = useCallback((next: GenerationRecord[]) => {
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage quota or restricted context
    }
  }, []);

  const handleSaveApiKey = useCallback(
    (cleanedKey: string) => {
      setApiKey(cleanedKey);
      try {
        window.localStorage.setItem(API_KEY_STORAGE_KEY, cleanedKey);
      } catch {
        // Ignore storage write failure
      }
      setApiErrorByTool({ listing: null, social: null, media: null });
      showToast("API key saved");
    },
    [showToast]
  );

  const handleClearApiKey = useCallback(() => {
    setApiKey("");
    try {
      window.localStorage.removeItem(API_KEY_STORAGE_KEY);
    } catch {
      // Ignore storage remove failure
    }
    showToast("API key removed");
  }, [showToast]);

  const runGeneration = useCallback(
    async (tool: ToolId, payload: Record<string, unknown>) => {
      setLoadingByTool((prev) => ({ ...prev, [tool]: true }));
      setApiErrorByTool((prev) => ({ ...prev, [tool]: null }));

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (apiKey.trim()) {
          headers["x-gemini-api-key"] = apiKey.trim();
        }

        const response = await fetch("/api/generate", {
          method: "POST",
          headers,
          body: JSON.stringify({ tool, payload }),
        });

        const json = (await response.json().catch(() => null)) as
          | { code?: string; error?: string; result?: unknown; generatedAt?: string }
          | null;

        if (!response.ok) {
          setApiErrorByTool((prev) => ({
            ...prev,
            [tool]: {
              code: json?.code,
              message:
                json?.error ||
                "Something went wrong while calling Gemini. Please try again.",
            },
          }));
          return;
        }

        const createdAt = json?.generatedAt ?? new Date().toISOString();

        if (tool === "listing") {
          const normalized = normalizeListingResult(json?.result);
          if (!normalized) {
            setApiErrorByTool((prev) => ({
              ...prev,
              listing: {
                code: "PARSE_ERROR",
                message: "Received an incomplete listing response. Please generate again.",
              },
            }));
            return;
          }
          const input = payload as unknown as ListingFormInput;
          const metaLabel = `${input.language} · Meesho / Flipkart / Amazon`;
          setListingResult({ data: normalized, metaLabel });
          const record: GenerationRecord = {
            id: createId(),
            tool: "listing",
            title: normalized.title || input.productName,
            metaLabel: input.language,
            createdAt,
            input,
            result: normalized,
          };
          persistHistory(addHistoryRecord(history, record, MAX_HISTORY_ITEMS));
        } else if (tool === "social") {
          const normalized = normalizeSocialResult(json?.result);
          if (!normalized) {
            setApiErrorByTool((prev) => ({
              ...prev,
              social: {
                code: "PARSE_ERROR",
                message: "Received an incomplete social copy response. Please generate again.",
              },
            }));
            return;
          }
          const input = payload as unknown as SocialFormInput;
          const metaLabel = `${input.platform} · ${input.tone}`;
          setSocialResult({ data: normalized, metaLabel });
          const record: GenerationRecord = {
            id: createId(),
            tool: "social",
            title: input.productName,
            metaLabel,
            createdAt,
            input,
            result: normalized,
          };
          persistHistory(addHistoryRecord(history, record, MAX_HISTORY_ITEMS));
        } else {
          const normalized = normalizeMediaResult(json?.result);
          if (!normalized) {
            setApiErrorByTool((prev) => ({
              ...prev,
              media: {
                code: "PARSE_ERROR",
                message: "Received an incomplete prompt response. Please generate again.",
              },
            }));
            return;
          }
          const input = payload as unknown as MediaFormInput;
          const metaLabel =
            input.format === "Both" ? "Image & Video" : `${input.format} Only`;
          setMediaResult({ data: normalized, metaLabel });
          const record: GenerationRecord = {
            id: createId(),
            tool: "media",
            title: input.idea.slice(0, 60) + (input.idea.length > 60 ? "..." : ""),
            metaLabel,
            createdAt,
            input,
            result: normalized,
          };
          persistHistory(addHistoryRecord(history, record, MAX_HISTORY_ITEMS));
        }
      } catch {
        setApiErrorByTool((prev) => ({
          ...prev,
          [tool]: {
            code: "NETWORK_ERROR",
            message:
              "Could not reach the server. Check your internet connection and try again.",
          },
        }));
      } finally {
        setLoadingByTool((prev) => ({ ...prev, [tool]: false }));
      }
    },
    [apiKey, history, persistHistory]
  );

  function handleListingSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateListingForm(listingForm);
    setFormErrors((prev) => ({ ...prev, listing: errs }));
    if (Object.keys(errs).length > 0) return;
    void runGeneration("listing", { ...listingForm });
  }

  function handleSocialSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateSocialForm(socialForm);
    setFormErrors((prev) => ({ ...prev, social: errs }));
    if (Object.keys(errs).length > 0) return;
    void runGeneration("social", { ...socialForm });
  }

  function handleMediaSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateMediaForm(mediaForm);
    setFormErrors((prev) => ({ ...prev, media: errs }));
    if (Object.keys(errs).length > 0) return;
    void runGeneration("media", { ...mediaForm });
  }

  function handleDeleteHistoryItem(id: string) {
    persistHistory(history.filter((item) => item.id !== id));
    showToast("Removed from history");
  }

  function handleClearHistory() {
    persistHistory([]);
    showToast("History cleared");
  }

  const hasKey = apiKey.trim().length > 0;
  const pageTitle =
    activeView === "history" ? "Recent History" : TOOL_META[activeView].name;
  const pageDescription =
    activeView === "history"
      ? "Your last 5 generated listings, social posts, and AI prompts saved locally in this browser."
      : TOOL_META[activeView].description;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-slate-200">
        <div className="h-[60px] px-5 flex items-center gap-2.5 border-b border-slate-100">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-800 text-white">
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Smart Seller AI
          </span>
        </div>

        <nav aria-label="Tools navigation" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveView(item.id)}
                className={`w-full min-h-[42px] flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  active
                    ? "bg-indigo-50 text-indigo-900"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-indigo-800" : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === "history" && history.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {history.length}/{MAX_HISTORY_ITEMS}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setIsKeyModalOpen(true)}
            className={`w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
              hasKey
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50"
                : "border-indigo-200 bg-indigo-50/60 text-indigo-900 hover:bg-indigo-50"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold truncate">
                {hasKey ? "API Key Saved" : "Add API Key"}
              </span>
            </span>
            <span className="text-[11px] font-medium opacity-75 shrink-0">
              Edit
            </span>
          </button>
          <p className="mt-2.5 px-1 text-[11px] text-slate-500">
            Powered by gemini-3.5-flash-lite
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Sticky Top Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] flex items-center justify-between gap-4 px-4 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-800 text-white">
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 truncate whitespace-nowrap">
              Smart Seller AI
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsKeyModalOpen(true)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              hasKey
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-indigo-800 bg-indigo-800 text-white"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{hasKey ? "Key Saved" : "API Key"}</span>
          </button>
        </header>

        {/* Desktop Top Header (60px) — 3-zone contract */}
        <header className="hidden lg:flex h-[60px] items-center justify-between gap-8 px-8 bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
            <span className="text-slate-500">Workspace</span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="font-medium text-slate-900">
              {activeView === "history" ? "History" : TOOL_META[activeView].shortName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsKeyModalOpen(true)}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2 ${
              hasKey
                ? "border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                : "bg-indigo-800 text-white hover:bg-indigo-900"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{hasKey ? "API Key Settings" : "Set Gemini API Key"}</span>
          </button>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-7 space-y-6">
          {/* AD SCRIPT PLACEHOLDER - TOP: Paste your top banner ad script inside this <div> container */}
          <div
            id="ad-slot-top"
            data-ad-slot="top"
            aria-label="Top advertisement slot"
            className="empty:hidden"
          ></div>

          {/* Workspace Heading */}
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {pageTitle}
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              {pageDescription}
            </p>
          </div>

          {/* Active Tool or History View */}
          {activeView === "listing" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <ListingForm
                  values={listingForm}
                  errors={formErrors.listing}
                  isLoading={loadingByTool.listing}
                  onChange={(next) => {
                    setListingForm(next);
                    if (Object.keys(formErrors.listing).length > 0) {
                      setFormErrors((prev) => ({ ...prev, listing: {} }));
                    }
                  }}
                  onPreset={(preset) => {
                    setListingForm(preset);
                    setFormErrors((prev) => ({ ...prev, listing: {} }));
                  }}
                  onSubmit={handleListingSubmit}
                />
              </div>
              <div className="xl:col-span-7 space-y-4">
                {loadingByTool.listing ? (
                  <GenerationLoadingCard tool="listing" />
                ) : apiErrorByTool.listing ? (
                  <GenerationErrorCard
                    error={apiErrorByTool.listing}
                    onOpenSettings={() => setIsKeyModalOpen(true)}
                  />
                ) : listingResult ? (
                  <ListingResultView
                    result={listingResult.data}
                    metaLabel={listingResult.metaLabel}
                    onCopied={showToast}
                  />
                ) : (
                  <ResultEmptyState tool="listing" />
                )}
              </div>
            </div>
          )}

          {activeView === "social" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <SocialForm
                  values={socialForm}
                  errors={formErrors.social}
                  isLoading={loadingByTool.social}
                  onChange={(next) => {
                    setSocialForm(next);
                    if (Object.keys(formErrors.social).length > 0) {
                      setFormErrors((prev) => ({ ...prev, social: {} }));
                    }
                  }}
                  onPreset={(preset) => {
                    setSocialForm(preset);
                    setFormErrors((prev) => ({ ...prev, social: {} }));
                  }}
                  onSubmit={handleSocialSubmit}
                />
              </div>
              <div className="xl:col-span-7 space-y-4">
                {loadingByTool.social ? (
                  <GenerationLoadingCard tool="social" />
                ) : apiErrorByTool.social ? (
                  <GenerationErrorCard
                    error={apiErrorByTool.social}
                    onOpenSettings={() => setIsKeyModalOpen(true)}
                  />
                ) : socialResult ? (
                  <SocialResultView
                    result={socialResult.data}
                    metaLabel={socialResult.metaLabel}
                    onCopied={showToast}
                  />
                ) : (
                  <ResultEmptyState tool="social" />
                )}
              </div>
            </div>
          )}

          {activeView === "media" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <MediaForm
                  values={mediaForm}
                  errors={formErrors.media}
                  isLoading={loadingByTool.media}
                  onChange={(next) => {
                    setMediaForm(next);
                    if (Object.keys(formErrors.media).length > 0) {
                      setFormErrors((prev) => ({ ...prev, media: {} }));
                    }
                  }}
                  onPreset={(idea) => {
                    setMediaForm((prev) => ({ ...prev, idea }));
                    setFormErrors((prev) => ({ ...prev, media: {} }));
                  }}
                  onSubmit={handleMediaSubmit}
                />
              </div>
              <div className="xl:col-span-7 space-y-4">
                {loadingByTool.media ? (
                  <GenerationLoadingCard tool="media" />
                ) : apiErrorByTool.media ? (
                  <GenerationErrorCard
                    error={apiErrorByTool.media}
                    onOpenSettings={() => setIsKeyModalOpen(true)}
                  />
                ) : mediaResult ? (
                  <MediaResultView
                    result={mediaResult.data}
                    metaLabel={mediaResult.metaLabel}
                    onCopied={showToast}
                  />
                ) : (
                  <ResultEmptyState tool="media" />
                )}
              </div>
            </div>
          )}

          {activeView === "history" && (
            <HistoryView
              items={history}
              onCopied={showToast}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearHistory}
              onStartTool={(tool) => setActiveView(tool)}
            />
          )}

          {/* AD SCRIPT PLACEHOLDER - BOTTOM: Paste your bottom banner ad script inside this <div> container */}
          <div
            id="ad-slot-bottom"
            data-ad-slot="bottom"
            aria-label="Bottom advertisement slot"
            className="empty:hidden"
          ></div>
        </main>
      </div>

      {/* Mobile Native Bottom Tab Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 grid grid-cols-4 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => setActiveView(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 ${
                active ? "text-indigo-800" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        savedKey={apiKey}
        onClose={() => setIsKeyModalOpen(false)}
        onSave={handleSaveApiKey}
        onClear={handleClearApiKey}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
