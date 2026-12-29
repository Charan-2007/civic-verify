import { motion } from "framer-motion";
import { BarChart3, Moon, Search, Shield, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export type AppTab = "ask" | "proof" | "admin";

interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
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

export function Header({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Brand mark + wordmark — always navigates back to Ask */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onTabChange("ask");
          }}
          className={cn(
            "flex min-h-[40px] shrink-0 items-center gap-2 rounded-md px-1 text-left transition-transform duration-150",
            "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          aria-label="CivicVerify home"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-status-verified-border bg-status-verified-bg text-status-verified">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M10 2.25 4 4.75v4.65c0 3.7 2.55 7.12 6 8.35 3.45-1.23 6-4.65 6-8.35V4.75L10 2.25Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="m7.25 10.1 1.9 1.9 3.6-4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="hidden text-sm font-semibold tracking-tight text-foreground sm:inline">
            CivicVerify
          </span>
        </a>

        {/* Unified 3-tab navigation bar */}
        <nav
          aria-label="Primary"
          className="flex items-center rounded-lg border border-border bg-muted/60 p-0.5"
        >
          {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <a
                key={id}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onTabChange(id);
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 sm:px-3.5",
                  "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cv-nav-pill"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="absolute inset-0 rounded-md border border-border bg-card shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="relative z-10">{label}</span>
              </a>
            );
          })}
        </nav>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground",
            "transition-colors duration-150 hover:border-border hover:bg-muted/70 hover:text-foreground",
            "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
