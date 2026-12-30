import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, HelpCircle, Moon, Search, Shield, Sun } from "lucide-react";
import pkg from "../../package.json";
import { GUIDE_STRINGS } from "@/lib/guideData";
import { cn } from "@/lib/utils";
import type { LangCode } from "@/types/api";

export type AppTab = "ask" | "proof" | "admin";

interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  lang: LangCode;
  onOpenGuide: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  href: string;
  icon: typeof Search;
}> = [
  { id: "ask", label: "Ask", href: "/", icon: Search },
  { id: "proof", label: "Proof", href: "/proof", icon: BarChart3 },
  { id: "admin", label: "Admin", href: "/admin", icon: Shield },
];

const NAV_LABELS: Record<LangCode, Record<AppTab, string>> = {
  EN: { ask: "Ask", proof: "Proof", admin: "Admin" },
  TE: { ask: "అడగండి", proof: "ఆధారాలు", admin: "అడ్మిన్" },
  HI: { ask: "पूछें", proof: "प्रमाण", admin: "एडमिन" },
  TA: { ask: "கேள்", proof: "ஆதாரம்", admin: "நிர்வாகம்" },
  KN: { ask: "ಕೇಳಿ", proof: "ಪುರಾವೆ", admin: "ಆಡಳಿತ" },
};

const FONT_SCALES = [14, 16, 18, 20] as const;
const FONT_SCALE_KEY = "cv-font-scale";

export function Header({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  lang,
  onOpenGuide,
}: HeaderProps) {
  const [fontScaleIdx, setFontScaleIdx] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(FONT_SCALE_KEY));
      if (Number.isInteger(saved) && saved >= 0 && saved < FONT_SCALES.length) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 1; // 16px default
  });

  useEffect(() => {
    const px = FONT_SCALES[fontScaleIdx];
    document.documentElement.style.fontSize = `${px}px`;
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, String(fontScaleIdx));
    } catch {
      // Ignore storage errors
    }
  }, [fontScaleIdx]);

  const guideLabel = GUIDE_STRINGS[lang].guideButton;
  const navLabels = NAV_LABELS[lang];
  return (
    <>
      <header className="cv-glass-nav sticky top-0 z-30 h-14 border-b border-border/80">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          {/* Brand mark + wordmark — always navigates back to Ask */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onTabChange("ask");
            }}
            className={cn(
              "flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-[var(--radius-control)] px-1 text-left",
              "transition-transform duration-150 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
            aria-label="CivicVerify home"
          >
            <img
              src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-[var(--radius-control)] object-cover"
            />
            <span className="text-[15px] font-semibold tracking-tight text-foreground">
              CivicVerify
            </span>
            <span
              className="hidden rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-muted-foreground sm:inline-block"
              title={`Build version ${pkg.version}`}
            >
              v{pkg.version}
            </span>
          </a>

          {/* Desktop 3-tab navigation with sliding indicator */}
          <nav
            aria-label="Primary"
            className="hidden items-center rounded-[var(--radius-control)] border border-border bg-muted/60 p-0.5 md:flex"
          >
            {NAV_ITEMS.map(({ id, href, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <a
                  key={id}
                  href={href}
                  data-tour={id === "ask" ? undefined : id}
                  onClick={(e) => {
                    e.preventDefault();
                    onTabChange(id);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[calc(var(--radius-control)-2px)] px-2.5 text-[13px] font-medium lg:px-3.5",
                    "transition-colors duration-150 active:scale-[0.98]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cv-nav-pill"
                      transition={{ type: "spring", stiffness: 520, damping: 38 }}
                      className="absolute inset-0 rounded-[calc(var(--radius-control)-2px)] border border-border bg-card"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-3.5 w-3.5 shrink-0",
                      active ? "text-brand" : "text-current",
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{navLabels[id]}</span>
                </a>
              );
            })}
          </nav>

          {/* Right actions: A-/A/A+ font size + ? Guide + Theme toggle */}
          <div className="flex shrink-0 items-center gap-1">
            <div
              role="group"
              aria-label="Text size"
              className="hidden items-center rounded-[var(--radius-control)] border border-border bg-muted/50 p-0.5 sm:flex"
            >
              <button
                type="button"
                disabled={fontScaleIdx === 0}
                onClick={() => setFontScaleIdx((i) => Math.max(0, i - 1))}
                aria-label="Decrease text size"
                title="Smaller text"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-35"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontScaleIdx(1)}
                aria-label="Reset text size"
                title="Default text size"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[12px] font-semibold text-foreground transition-colors hover:bg-background"
              >
                A
              </button>
              <button
                type="button"
                disabled={fontScaleIdx === FONT_SCALES.length - 1}
                onClick={() => setFontScaleIdx((i) => Math.min(FONT_SCALES.length - 1, i + 1))}
                aria-label="Increase text size"
                title="Larger text"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-35"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenGuide}
              aria-label={guideLabel}
              title={guideLabel}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-transparent px-2.5 text-[13px] font-medium text-muted-foreground",
                "transition-[background-color,border-color,color,transform] duration-150 hover:border-border hover:bg-muted/70 hover:text-foreground",
                "active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{guideLabel}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className={cn(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-transparent text-muted-foreground",
                "transition-[background-color,border-color,color,transform] duration-150 hover:border-border hover:bg-muted/70 hover:text-foreground",
                "active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar with safe-area padding */}
      <nav
        aria-label="Mobile navigation"
        className="cv-glass-nav fixed inset-x-0 bottom-0 z-30 border-t border-border/80 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          {NAV_ITEMS.map(({ id, href, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <a
                key={id}
                href={href}
                data-tour={id === "ask" ? undefined : id}
                onClick={(e) => {
                  e.preventDefault();
                  onTabChange(id);
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-[12px] font-medium",
                  "transition-colors duration-150 active:scale-[0.96]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active ? "text-brand" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cv-mobile-nav-indicator"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="absolute inset-x-6 top-0 h-[2px] rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{navLabels[id]}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
