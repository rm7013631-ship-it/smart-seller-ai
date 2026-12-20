import { useEffect, useState } from "react";
import { Clock, Film, Package, Share2, Trash2 } from "lucide-react";
import type { GenerationRecord, ToolId } from "../types";
import {
  formatRecordForCopy,
  formatRelativeTime,
  TOOL_META,
} from "../utils/sellerLogic";
import { CopyButton } from "./CopyButton";
import {
  ListingResultView,
  MediaResultView,
  SocialResultView,
} from "./ResultViews";

interface HistoryViewProps {
  items: GenerationRecord[];
  onCopied: (message: string) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onStartTool: (tool: ToolId) => void;
}

function getToolIcon(tool: ToolId) {
  if (tool === "listing") return Package;
  if (tool === "social") return Share2;
  return Film;
}

export function HistoryView({
  items,
  onCopied,
  onDeleteItem,
  onClearAll,
  onStartTool,
}: HistoryViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (items.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !items.some((item) => item.id === selectedId)) {
      setSelectedId(items[0].id);
    }
  }, [items, selectedId]);

  if (items.length === 0) {
    return (
      <div className="mx-auto rounded-2xl bg-white border border-dashed border-slate-300 p-8 sm:p-10 text-center max-w-xl my-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-800 mb-4">
          <Clock className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          No saved results yet
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
          Your last 5 generated listings, social media posts, and AI prompts are saved automatically in this browser so you can revisit and copy them anytime.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onStartTool("listing")}
            className="min-h-[42px] rounded-xl bg-indigo-800 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-900 transition-colors whitespace-nowrap"
          >
            Create First Listing
          </button>
        </div>
      </div>
    );
  }

  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Generations ({items.length} / 5)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved locally in your browser
            </p>
          </div>
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
          >
            Clear All
          </button>
        </div>

        <ul className="divide-y divide-slate-100">
          {items.map((item) => {
            const Icon = getToolIcon(item.tool);
            const selected = item.id === activeItem.id;
            return (
              <li
                key={item.id}
                className={`flex items-stretch transition-colors ${
                  selected ? "bg-indigo-50/70" : "hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="flex-1 min-w-0 flex items-start gap-3 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600"
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      selected
                        ? "bg-indigo-800 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 block">
                    <span className="block text-sm font-semibold text-slate-900 truncate">
                      {item.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>{TOOL_META[item.tool].shortName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.metaLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </span>
                  </span>
                </button>

                <div className="flex items-center pr-3 gap-1 shrink-0">
                  <CopyButton
                    text={formatRecordForCopy(item)}
                    label=""
                    copiedLabel=""
                    variant="ghost"
                    ariaLabel={`Copy saved result: ${item.title}`}
                    onCopied={() => onCopied("Copied!")}
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete saved result: ${item.title}`}
                    className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="xl:col-span-7">
        {activeItem.tool === "listing" && (
          <ListingResultView
            result={activeItem.result}
            metaLabel={`${activeItem.metaLabel} · Saved ${formatRelativeTime(activeItem.createdAt)}`}
            onCopied={onCopied}
          />
        )}
        {activeItem.tool === "social" && (
          <SocialResultView
            result={activeItem.result}
            metaLabel={`${activeItem.metaLabel} · Saved ${formatRelativeTime(activeItem.createdAt)}`}
            onCopied={onCopied}
          />
        )}
        {activeItem.tool === "media" && (
          <MediaResultView
            result={activeItem.result}
            metaLabel={`${activeItem.metaLabel} · Saved ${formatRelativeTime(activeItem.createdAt)}`}
            onCopied={onCopied}
          />
        )}
      </div>
    </div>
  );
}
