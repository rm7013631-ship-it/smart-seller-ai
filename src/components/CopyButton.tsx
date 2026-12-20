import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  ariaLabel?: string;
  onCopied?: (label: string) => void;
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe clipboard permissions
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied!",
  variant = "secondary",
  size = "sm",
  ariaLabel,
  onCopied,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopied(true);
      onCopied?.(copiedLabel);
    }
  }

  const activeLabel = copied ? copiedLabel : label;
  const isIconOnly = activeLabel.length === 0;

  const sizeClass = isIconOnly
    ? "h-[34px] w-[34px] p-0"
    : size === "md"
      ? "min-h-[40px] px-4 py-2 text-sm gap-2"
      : "min-h-[34px] px-3 py-1.5 text-xs gap-1.5";

  const variantClass = copied
    ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
    : variant === "primary"
      ? "bg-indigo-800 text-white border-indigo-800 hover:bg-indigo-900 shadow-xs"
      : variant === "ghost"
        ? "bg-transparent text-slate-500 border-transparent hover:bg-slate-100 hover:text-slate-900"
        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300";

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel ?? (label || "Copy")}
      className={`inline-flex items-center justify-center rounded-lg border font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 ${sizeClass} ${variantClass}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      {!isIconOnly && <span>{activeLabel}</span>}
    </button>
  );
}
