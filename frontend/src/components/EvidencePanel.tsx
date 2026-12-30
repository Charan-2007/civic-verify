import { useEffect, useState, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  X,
} from "lucide-react";
import { DocStatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { UI_STRINGS } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Citation, LangCode } from "@/types/api";

interface EvidencePanelProps {
  citations: Citation[];
  activeIndex: number | null;
  onSelectIndex: (index: number | null) => void;
  lang?: LangCode;
  returnFocusRef?: RefObject<HTMLElement | null>;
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
  lang = "EN",
  returnFocusRef,
}: EvidencePanelProps) {
  const isDesktop = useIsDesktop();
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const t = UI_STRINGS[lang];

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
      showToast(t.copied, "success");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast("Copy unavailable in this browser context", "error");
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

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isDesktop && (info.offset.y > 90 || info.velocity.y > 500)) {
      onSelectIndex(null);
    }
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
                className="fixed inset-0 z-40 bg-background/60 backdrop-blur-[2px]"
              />
            </Dialog.Overlay>

            <Dialog.Content
              asChild
              forceMount
              onCloseAutoFocus={(event) => {
                if (returnFocusRef?.current) {
                  event.preventDefault();
                  returnFocusRef.current.focus();
                }
              }}
            >
              <motion.aside
                aria-label={t.evidenceTitle}
                drag={isDesktop ? false : "y"}
                dragConstraints={{ top: 0, bottom: 320 }}
                dragElastic={{ top: 0, bottom: 0.25 }}
                onDragEnd={handleDragEnd}
                initial={isDesktop ? { x: "100%", opacity: 0.96 } : { y: "100%", opacity: 0.98 }}
                animate={isDesktop ? { x: 0, opacity: 1 } : { y: 0, opacity: 1 }}
                exit={isDesktop ? { x: "100%", opacity: 0.96 } : { y: "100%", opacity: 0.98 }}
                transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                className={cn(
                  "fixed z-50 flex flex-col border-border bg-card text-card-foreground shadow-[var(--shadow-floating)] focus:outline-none",
                  "inset-x-0 bottom-0 max-h-[86dvh] rounded-t-[20px] border-t pb-[env(safe-area-inset-bottom)]",
                  "md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-full md:max-w-[460px] md:rounded-none md:border-l md:border-t-0 md:pb-0",
                )}
              >
                {/* Mobile drag handle */}
                <div
                  className="flex cursor-grab justify-center pt-2.5 pb-1 active:cursor-grabbing md:hidden"
                  aria-hidden="true"
                >
                  <span className="h-1 w-10 rounded-full bg-border" />
                </div>

                {/* Drawer header */}
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-brand-border bg-brand-muted text-[12px] font-semibold tabular-nums text-brand">
                      {activeIndex + 1}
                    </span>
                    <Dialog.Title className="truncate text-[15px] font-semibold text-foreground">
                      {t.evidenceTitle}
                    </Dialog.Title>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {hasMultiple && (
                      <div className="mr-1 flex items-center gap-0.5 rounded-[var(--radius-control)] border border-border bg-muted/60 p-0.5">
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label={t.prevCitation}
                          className="inline-flex h-9 w-9 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-card hover:text-foreground active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="px-1.5 text-[12px] font-medium tabular-nums text-muted-foreground">
                          {activeIndex + 1}/{citations.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label={t.nextCitation}
                          className="inline-flex h-9 w-9 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-card hover:text-foreground active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label={t.closePanel}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                {/* Drawer body */}
                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
                  <Dialog.Description className="sr-only">
                    Exact verbatim excerpt and metadata from the cited municipal circular.
                  </Dialog.Description>

                  {/* Document title + status badge */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <FileText
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <h3 className="text-[15px] font-semibold leading-snug text-foreground">
                          {citation.document_title}
                        </h3>
                      </div>

                      <DocStatusBadge
                        status={citation.doc_status}
                        label={citation.doc_status === "active" ? t.activeLabel : t.supersededLabel}
                      />
                    </div>

                    {/* Metadata grid — no premature truncation */}
                    <dl className="grid grid-cols-1 gap-2 rounded-[var(--radius-card)] border border-border bg-muted/40 p-3 text-[13px] sm:grid-cols-[1.4fr_0.6fr_1fr]">
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted-foreground">
                          {t.clauseLabel}
                        </dt>
                        <dd className="mt-0.5 break-words font-medium text-foreground">
                          {citation.clause_ref}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted-foreground">
                          {t.pageLabel}
                        </dt>
                        <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                          p. {citation.page}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted-foreground">
                          {t.effectiveLabel}
                        </dt>
                        <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                          {formatDate(citation.effective_date)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Superseded advisory */}
                  {citation.doc_status === "superseded" && (
                    <div className="mt-3 rounded-[var(--radius-control)] border border-status-superseded-border bg-status-superseded-bg px-3 py-2 text-[13px] leading-relaxed text-status-superseded">
                      {t.supersededNote}
                    </div>
                  )}

                  {/* Highlighted exact quote block in original wording */}
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t.originalQuoteLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy()}
                        className={cn(
                          "inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-background px-2.5 text-[12px] font-medium text-muted-foreground",
                          "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.98]",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        )}
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-status-verified" aria-hidden="true" />
                            <span className="text-foreground">{t.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.copyQuote}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <blockquote
                      key={citation.id}
                      lang="en"
                      className={cn(
                        "cv-quote-flash rounded-[var(--radius-card)] border px-4 py-3.5 text-[15px] leading-relaxed text-foreground",
                        citation.doc_status === "active"
                          ? "border-status-verified-border bg-status-verified-bg/35"
                          : "border-status-superseded-border bg-status-superseded-bg/35",
                      )}
                    >
                      &ldquo;{citation.verbatim_quote}&rdquo;
                    </blockquote>
                  </div>

                  {/* Quick jump across all cited clauses — readable wrapped titles */}
                  {hasMultiple && (
                    <div className="mt-5 border-t border-border pt-4">
                      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t.allClausesLabel}
                      </span>
                      <div className="flex flex-col gap-2">
                        {citations.map((item, idx) => {
                          const selected = idx === activeIndex;
                          return (
                            <button
                              key={`${item.id}-${idx}`}
                              type="button"
                              onClick={() => onSelectIndex(idx)}
                              className={cn(
                                "flex min-h-[44px] w-full items-start justify-between gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 text-left text-[13px] transition-colors",
                                "active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selected
                                  ? "border-brand-border bg-brand-muted/60 text-foreground"
                                  : "border-border bg-background/60 text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                              )}
                            >
                              <span className="flex min-w-0 items-start gap-2.5">
                                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-card text-[11px] font-semibold tabular-nums text-foreground">
                                  {idx + 1}
                                </span>
                                <span className="min-w-0">
                                  <span className="block font-medium text-foreground">
                                    {item.clause_ref}
                                    <span className="ml-1.5 font-normal tabular-nums text-muted-foreground">
                                      p.{item.page}
                                    </span>
                                  </span>
                                  <span className="block text-[12px] leading-snug text-muted-foreground">
                                    {item.document_title}
                                  </span>
                                </span>
                              </span>
                              <DocStatusBadge
                                status={item.doc_status}
                                label={item.doc_status === "active" ? t.activeLabel : t.supersededLabel}
                              />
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
