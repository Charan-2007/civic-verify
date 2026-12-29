import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Citation } from "@/types/api";

interface EvidencePanelProps {
  citations: Citation[];
  activeIndex: number | null;
  onSelectIndex: (index: number | null) => void;
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return isDesktop;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function EvidencePanel({
  citations,
  activeIndex,
  onSelectIndex,
}: EvidencePanelProps) {
  const isDesktop = useIsDesktop();
  const [copied, setCopied] = useState(false);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < citations.length;
  const citation = isOpen ? citations[activeIndex] : null;
  const hasMultiple = citations.length > 1;

  useEffect(() => {
    setCopied(false);
  }, [citation?.id]);

  const handleCopy = async () => {
    if (!citation) return;
    try {
      await navigator.clipboard.writeText(citation.verbatim_quote);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handlePrev = () => {
    if (activeIndex === null || !hasMultiple) return;
    onSelectIndex((activeIndex - 1 + citations.length) % citations.length);
  };

  const handleNext = () => {
    if (activeIndex === null || !hasMultiple) return;
    onSelectIndex((activeIndex + 1) % citations.length);
  };

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onSelectIndex(null);
      }}
    >
      <AnimatePresence>
        {isOpen && citation && activeIndex !== null && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px]"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild forceMount>
              <motion.aside
                aria-label="Source evidence"
                initial={isDesktop ? { x: "100%", opacity: 0.96 } : { y: "100%", opacity: 0.98 }}
                animate={isDesktop ? { x: 0, opacity: 1 } : { y: 0, opacity: 1 }}
                exit={isDesktop ? { x: "100%", opacity: 0.96 } : { y: "100%", opacity: 0.98 }}
                transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                className={cn(
                  "fixed z-50 flex flex-col border-border bg-card text-card-foreground focus:outline-none",
                  "inset-x-0 bottom-0 max-h-[86dvh] rounded-t-2xl border-t",
                  "md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-full md:max-w-[440px] md:rounded-none md:border-l md:border-t-0",
                )}
              >
                {/* Mobile drag handle indicator */}
                <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
                  <span className="h-1 w-9 rounded-full bg-border" />
                </div>

                {/* Drawer header */}
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border bg-muted text-[11px] font-semibold tabular-nums text-foreground">
                      {activeIndex + 1}
                    </span>
                    <Dialog.Title className="truncate text-sm font-semibold text-foreground">
                      Source Evidence
                    </Dialog.Title>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {hasMultiple && (
                      <div className="mr-1 flex items-center gap-0.5 rounded-md border border-border bg-muted/50 p-0.5">
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label="Previous citation"
                          className="inline-flex h-8 w-8 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-card hover:text-foreground active:scale-[0.96]"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="px-1.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                          {activeIndex + 1}/{citations.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label="Next citation"
                          className="inline-flex h-8 w-8 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-card hover:text-foreground active:scale-[0.96]"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close evidence panel"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                {/* Drawer body */}
                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
                  <Dialog.Description className="sr-only">
                    Verbatim excerpt and metadata from the cited municipal circular.
                  </Dialog.Description>

                  {/* Document title + status badge */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <FileText
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <h3 className="text-sm font-medium leading-snug text-foreground">
                          {citation.document_title}
                        </h3>
                      </div>

                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                          citation.doc_status === "active"
                            ? "border-status-verified-border bg-status-verified-bg text-status-verified"
                            : "border-status-superseded-border bg-status-superseded-bg text-status-superseded",
                        )}
                      >
                        {citation.doc_status === "active" ? "Active" : "Superseded"}
                      </span>
                    </div>

                    {/* Metadata grid */}
                    <dl className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs">
                      <div className="min-w-0">
                        <dt className="text-[11px] text-muted-foreground">Clause</dt>
                        <dd className="mt-0.5 truncate font-medium text-foreground">
                          {citation.clause_ref}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] text-muted-foreground">Page</dt>
                        <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                          p. {citation.page}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] text-muted-foreground">Effective</dt>
                        <dd className="mt-0.5 truncate font-medium tabular-nums text-foreground">
                          {formatDate(citation.effective_date)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Superseded advisory */}
                  {citation.doc_status === "superseded" && (
                    <div className="mt-3 rounded-lg border border-status-superseded-border bg-status-superseded-bg px-3 py-2 text-xs leading-relaxed text-status-superseded">
                      This circular has been superseded by a newer amendment. Shown strictly for comparison.
                    </div>
                  )}

                  {/* Verbatim quote block */}
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Verbatim PDF Quote
                      </span>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className={cn(
                          "inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground",
                          "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.98]",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        )}
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-status-verified" aria-hidden="true" />
                            <span className="text-foreground">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <blockquote
                      key={citation.id}
                      className={cn(
                        "cv-quote-flash rounded-lg border border-border border-l-2 bg-muted/30 px-4 py-3.5 text-sm leading-relaxed text-foreground",
                        citation.doc_status === "active"
                          ? "border-l-status-verified"
                          : "border-l-status-superseded",
                      )}
                    >
                      &ldquo;{citation.verbatim_quote}&rdquo;
                    </blockquote>
                  </div>

                  {/* Quick jump across citations when multiple exist */}
                  {hasMultiple && (
                    <div className="mt-5 border-t border-border pt-4">
                      <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        All Cited Clauses
                      </span>
                      <div className="flex flex-col gap-1.5">
                        {citations.map((item, idx) => {
                          const selected = idx === activeIndex;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onSelectIndex(idx)}
                              className={cn(
                                "flex min-h-[42px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                                "active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selected
                                  ? "border-ring bg-secondary text-foreground"
                                  : "border-border bg-background/60 text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-card text-[10px] font-semibold tabular-nums">
                                  {idx + 1}
                                </span>
                                <span className="shrink-0 font-medium text-foreground">
                                  {item.clause_ref}
                                </span>
                                <span className="hidden min-w-0 truncate text-muted-foreground sm:inline">
                                  · {item.document_title}
                                </span>
                              </span>
                              <span
                                className={cn(
                                  "shrink-0 text-[10px] font-medium uppercase",
                                  item.doc_status === "active"
                                    ? "text-status-verified"
                                    : "text-status-superseded",
                                )}
                              >
                                {item.doc_status}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
