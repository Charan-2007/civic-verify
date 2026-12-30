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

export function Header({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  lang,
  onOpenGuide,
}: HeaderProps) {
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
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] border border-brand-border bg-brand-muted text-brand">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M12 2.5 4.5 5.6v5.9c0 4.6 3.2 8.9 7.5 10.5 4.3-1.6 7.5-5.9 7.5-10.5V5.6L12 2.5Z"
                  fill="currentColor"
                  fillOpacity="0.14"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <path
                  d="m8.7 12.1 2.2 2.2 4.6-4.8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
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

          {/* Right actions: ? Guide + Theme toggle */}
          <div className="flex shrink-0 items-center gap-1">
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
