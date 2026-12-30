import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Languages, X } from "lucide-react";
import { GUIDE_STRINGS } from "@/lib/guideData";
import { cn } from "@/lib/utils";
import type { LangCode } from "@/types/api";

interface OnboardingGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lang: LangCode;
  onLangChange: (lang: LangCode) => void;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const LANG_OPTIONS: Array<{ code: LangCode; label: string }> = [
  { code: "EN", label: "English" },
  { code: "TE", label: "తెలుగు" },
  { code: "HI", label: "हिन्दी" },
  { code: "TA", label: "தமிழ்" },
  { code: "KN", label: "ಕನ್ನಡ" },
];

function findVisibleTarget(targetName: string): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-tour="${targetName}"]`),
  );
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

export function OnboardingGuide({
  open,
  onOpenChange,
  lang,
  onLangChange,
}: OnboardingGuideProps) {
  // 0 = Language picker, 1..3 = Spotlight steps
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });

  const copy = GUIDE_STRINGS[lang];
  const isLangStep = step === 0;
  const spotlightIdx = step - 1;
  const currentStep = !isLangStep ? copy.steps[spotlightIdx] : null;
  const isLast = step === copy.steps.length;

  const closeTour = useCallback(() => {
    setStep(0);
    setRect(null);
    onOpenChange(false);
  }, [onOpenChange]);

  // Escape closes the tour cleanly + Tab focus trap
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeTour();
        return;
      }
      if (e.key === "Tab") {
        const container = document.querySelector<HTMLElement>('[data-tour-dialog="true"]');
        if (!container) return;
        const focusable = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeTour]);

  // Measure active spotlight target
  useEffect(() => {
    if (!open || !currentStep) {
      setRect(null);
      return;
    }

    const measure = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const el = findVisibleTarget(currentStep.target);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const pad = 6;
      setRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: Math.min(window.innerWidth - 8, r.width + pad * 2),
        height: r.height + pad * 2,
      });
    };

    const el = findVisibleTarget(currentStep.target);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }

    measure();
    const t = window.setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, currentStep]);

  if (typeof document === "undefined") return null;

  // Smart floating tooltip position (clamped cleanly within viewport)
  const tooltipW = Math.min(320, viewport.w - 24);
  let tooltipStyle: React.CSSProperties = {
    width: tooltipW,
    left: Math.max(12, (viewport.w - tooltipW) / 2),
    top: Math.max(16, viewport.h / 2 - 90),
  };

  if (rect) {
    const centerLeft = rect.left + rect.width / 2 - tooltipW / 2;
    const clampedLeft = Math.max(12, Math.min(viewport.w - tooltipW - 12, centerLeft));
    const spaceBelow = viewport.h - (rect.top + rect.height);
    const placeBelow = spaceBelow >= 176;

    tooltipStyle = placeBelow
      ? {
          width: tooltipW,
          left: clampedLeft,
          top: rect.top + rect.height + 12,
        }
      : {
          width: tooltipW,
          left: clampedLeft,
          bottom: Math.max(12, viewport.h - rect.top + 12),
        };
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label={isLangStep ? copy.pickLangTitle : currentStep?.title}
        >
          {/* Dimmed glass overlay on Step 0; lighter tint during spotlight steps */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            onClick={closeTour}
            className={cn(
              "fixed inset-0",
              isLangStep
                ? "bg-background/50 backdrop-blur-lg"
                : "bg-background/35 backdrop-blur-[2px]",
            )}
          />

          {/* Step 0: Language-First Picker Card */}
          {isLangStep && (
            <motion.div
              data-tour-dialog="true"
              key="step-lang"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className={cn(
                "cv-glass fixed left-1/2 top-1/2 z-10 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2",
                "rounded-[var(--radius-composer)] border border-brand-border/50 p-5 text-foreground shadow-[var(--shadow-floating)] sm:p-6",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-muted/70 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                  {copy.badge}
                </span>
                <button
                  type="button"
                  onClick={closeTour}
                  aria-label={copy.skip}
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground",
                    "transition-[background-color,color] duration-200 hover:bg-muted/80 hover:text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <h2 className="mt-4 text-[20px] font-semibold tracking-tight text-foreground">
                {copy.pickLangTitle}
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                {copy.pickLangSubtitle}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LANG_OPTIONS.map((opt) => {
                  const active = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        onLangChange(opt.code);
                        setStep(1);
                      }}
                      className={cn(
                        "flex min-h-[46px] items-center justify-center rounded-[var(--radius-card)] border px-3 text-[14px] font-semibold",
                        "transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand hover:bg-brand-muted/70 hover:text-brand active:translate-y-0 active:scale-[0.97]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-brand bg-brand-muted/70 text-brand"
                          : "border-border bg-card/70 text-foreground",
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-end border-t border-border/60 pt-3.5">
                <button
                  type="button"
                  onClick={closeTour}
                  className={cn(
                    "min-h-[34px] rounded-[var(--radius-control)] px-3 text-[13px] font-medium text-muted-foreground",
                    "transition-[background-color,color] duration-200 hover:bg-muted/70 hover:text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  {copy.skip}
                </button>
              </div>
            </motion.div>
          )}

          {/* Steps 1-3: Spotlight highlight ring + floating tooltip */}
          {!isLangStep && currentStep && (
            <>
              {rect && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none fixed z-10 rounded-xl border-2 border-brand shadow-[0_0_0_9999px_oklch(0.08_0.015_248/0.58)] transition-[top,left,width,height] duration-200 ease-out"
                  style={{
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    height: rect.height,
                  }}
                />
              )}

              <motion.div
                data-tour-dialog="true"
                key={`spotlight-${lang}-${step}`}
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                style={tooltipStyle}
                className="cv-glass fixed z-20 rounded-[var(--radius-card)] border border-brand-border/60 p-4 text-foreground shadow-[var(--shadow-floating)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand tabular-nums">
                    {step} / {copy.steps.length}
                  </span>
                  <button
                    type="button"
                    onClick={closeTour}
                    aria-label={copy.skip}
                    className={cn(
                      "inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground",
                      "transition-[background-color,color] duration-200 hover:bg-muted/80 hover:text-foreground",
                    )}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-2 text-[16px] font-semibold leading-snug text-foreground">
                  {currentStep.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {currentStep.body}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <button
                    type="button"
                    onClick={closeTour}
                    className="min-h-[32px] rounded-[var(--radius-control)] px-2 text-[12px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
                  >
                    {copy.skip}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.max(0, s - 1))}
                      className="min-h-[34px] rounded-[var(--radius-control)] border border-border bg-card/80 px-3 text-[12px] font-medium text-foreground transition-[background-color,transform] duration-200 hover:bg-muted active:scale-[0.97]"
                    >
                      {copy.back}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isLast) closeTour();
                        else setStep((s) => s + 1);
                      }}
                      className="min-h-[34px] rounded-[var(--radius-control)] bg-brand px-3.5 text-[12px] font-semibold text-brand-foreground transition-[background-color,transform] duration-200 hover:bg-brand-hover active:scale-[0.97]"
                    >
                      {isLast ? copy.done : copy.next}
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
