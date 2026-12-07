import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, Eye, EyeOff, FileText, ShieldCheck, Loader2, X, Unlock, AlertCircle } from "lucide-react";

export interface PendingLockedPdf {
  id: string;
  file: File;
  name: string;
  size: number;
  buffer: ArrayBuffer;
}

interface PdfPasswordUnlockModalProps {
  lockedQueue: PendingLockedPdf[];
  onUnlock: (item: PendingLockedPdf, password: string) => Promise<void>;
  onSkip: (item: PendingLockedPdf) => void;
  onCancelAll: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export function PdfPasswordUnlockModal({
  lockedQueue,
  onUnlock,
  onSkip,
  onCancelAll,
}: PdfPasswordUnlockModalProps) {
  const currentItem = lockedQueue[0] || null;
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset input & focus whenever active locked file changes
  useEffect(() => {
    if (!currentItem) return;
    setPassword("");
    setShowPassword(false);
    setErrorMsg(null);
    setSubmitting(false);
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [currentItem?.id]);

  // Escape key closes/skips when not submitting
  useEffect(() => {
    if (!currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onCancelAll();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentItem, submitting, onCancelAll]);

  if (!currentItem || typeof document === "undefined") return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg("Please enter the PDF password to continue.");
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onUnlock(currentItem, password);
    } catch (err: any) {
      setErrorMsg(err?.message || "Incorrect password. Please try again.");
      setSubmitting(false);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 30);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-unlock-dialog-title"
    >
      <div className="relative w-full max-w-md rounded-3xl border-2 border-border bg-card text-foreground shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-200">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#ff5500] via-amber-500 to-[#ff5500]" />

        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ff5500]/12 text-[#ff5500] border border-[#ff5500]/25 shadow-xs">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 id="pdf-unlock-dialog-title" className="font-display text-base sm:text-lg font-black leading-tight">
                    Password Protected PDF
                  </h3>
                  {lockedQueue.length > 1 && (
                    <span className="rounded-full bg-[#ff5500]/15 text-[#ff5500] px-2 py-0.5 text-[10px] font-black">
                      1 of {lockedQueue.length}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">
                  Enter the password to unlock and continue editing this PDF.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={onCancelAll}
              className="rounded-xl p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer disabled:opacity-40"
              title="Close"
              aria-label="Close password dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Locked File Info Pill */}
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/45 px-3.5 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background border border-border text-[#ff5500]">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-foreground truncate" title={currentItem.name}>
                {currentItem.name}
              </p>
              <p className="text-[11px] font-mono text-muted-foreground">
                {formatBytes(currentItem.size)} • Encrypted PDF
              </p>
            </div>
          </div>

          {/* Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="pdf-upload-password-input"
                className="text-xs font-bold text-foreground block"
              >
                Document Password
              </label>
              <div className="relative">
                <input
                  id="pdf-upload-password-input"
                  ref={inputRef}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  disabled={submitting}
                  placeholder="Enter PDF password..."
                  autoComplete="off"
                  className={`w-full rounded-2xl border-2 bg-background px-4 py-3 pr-11 text-sm font-mono font-bold text-foreground placeholder:text-muted-foreground/70 focus:outline-none transition-colors ${
                    errorMsg
                      ? "border-red-500 focus:border-red-500"
                      : "border-border focus:border-[#ff5500]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-1.5 rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400 animate-in fade-in duration-150">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => onSkip(currentItem)}
                className="rounded-2xl border border-border bg-secondary/60 hover:bg-secondary px-4 py-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-40"
              >
                {lockedQueue.length > 1 ? "Skip File" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={submitting || !password.trim()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff5500] hover:bg-[#e64d00] px-5 py-3 text-xs sm:text-sm font-black text-white shadow-lg shadow-[#ff5500]/25 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Unlocking PDF...</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-4 w-4" />
                    <span>Unlock &amp; Continue</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Local Privacy Footnote */}
          <div className="flex items-center justify-center gap-1.5 pt-2 border-t border-border/60 text-[11px] font-semibold text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>Decrypted locally in your browser · Password is never uploaded</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
