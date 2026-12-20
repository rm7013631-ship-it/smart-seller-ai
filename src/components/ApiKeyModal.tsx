import { type FormEvent, useEffect, useRef, useState } from "react";
import { ExternalLink, Eye, EyeOff, KeyRound, Trash2, X } from "lucide-react";
import {
  GEMINI_KEY_GUIDE_URL,
  maskApiKey,
  validateApiKeyInput,
} from "../utils/sellerLogic";

interface ApiKeyModalProps {
  isOpen: boolean;
  savedKey: string;
  onClose: () => void;
  onSave: (key: string) => void;
  onClear: () => void;
}

export function ApiKeyModal({
  isOpen,
  savedKey,
  onClose,
  onSave,
  onClear,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState(savedKey);
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(savedKey);
    setShowKey(false);
    setError(null);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen, savedKey]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateApiKeyInput(draft);
    if (!check.valid) {
      setError(check.error ?? "Invalid API key.");
      return;
    }
    onSave(check.cleaned);
    onClose();
  }

  function handleClear() {
    onClear();
    setDraft("");
    setError(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-key-modal-title"
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-panel-in"
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-800">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="api-key-modal-title"
                className="text-lg font-semibold text-slate-900 leading-tight"
              >
                Gemini API Key Settings
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Bring your own key to power all three seller tools with gemini-3.5-flash-lite.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API Key Settings"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="gemini-api-key-input"
                className="block text-sm font-medium text-slate-800"
              >
                Your Gemini API Key
              </label>
              {savedKey && (
                <span className="font-mono text-xs text-emerald-700 tabular-nums">
                  Saved: {maskApiKey(savedKey)}
                </span>
              )}
            </div>

            <div className="relative">
              <input
                ref={inputRef}
                id="gemini-api-key-input"
                type={showKey ? "text" : "password"}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste your AIza... key here"
                autoComplete="off"
                spellCheck={false}
                className={`w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 pr-12 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                  error
                    ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                    : "border-slate-200 focus:border-indigo-700 focus:ring-indigo-100"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 transition-colors"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <p className="text-xs text-slate-500 leading-relaxed">
              Stored locally in your browser&apos;s localStorage and sent directly from your browser to Google&apos;s Gemini API. Use a personal key on trusted devices.
            </p>
          </div>

          <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-4 space-y-2">
            <p className="text-sm font-semibold text-indigo-950">
              Need a free Gemini API key?
            </p>
            <ol className="text-xs text-indigo-900/80 space-y-1 list-decimal list-inside leading-relaxed">
              <li>Sign in to Google AI Studio with your Google account.</li>
              <li>Click &ldquo;Create API key&rdquo; and copy the generated key.</li>
              <li>Paste it above and click Save Key.</li>
            </ol>
            <div className="pt-1">
              <a
                href={GEMINI_KEY_GUIDE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-800 hover:text-indigo-950 underline underline-offset-2 whitespace-nowrap"
              >
                Get a free Gemini API key
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              {savedKey ? (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Remove Key
                </button>
              ) : (
                <span className="text-xs text-slate-400">No key saved yet</span>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-indigo-800 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-900 transition-colors shadow-xs whitespace-nowrap"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
