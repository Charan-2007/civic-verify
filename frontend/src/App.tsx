import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CitizenView } from "@/components/CitizenView";
import { EvidencePanel } from "@/components/EvidencePanel";
import { Header, type AppTab } from "@/components/Header";
import { OnboardingGuide } from "@/components/OnboardingGuide";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastProvider } from "@/components/ui/toast";
import type { Citation, LangCode } from "@/types/api";

const ProofView = lazy(() =>
  import("@/components/ProofView").then((m) => ({ default: m.ProofView })),
);
const AdminView = lazy(() =>
  import("@/components/AdminView").then((m) => ({ default: m.AdminView })),
);

function RouteFallback() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8 sm:px-6">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-72" />
      <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  );
}

function getInitialTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function tabFromPathname(pathname: string): AppTab {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/proof") return "proof";
  if (clean === "/admin") return "admin";
  return "ask";
}

function pathnameForTab(tab: AppTab): string {
  if (tab === "proof") return "/proof";
  if (tab === "admin") return "/admin";
  return "/";
}

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    typeof window !== "undefined" ? tabFromPathname(window.location.pathname) : "ask",
  );
  const [lang, setLang] = useState<LangCode>("EN");
  const [theme, setTheme] = useState<"dark" | "light">(getInitialTheme);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [activeCitationIdx, setActiveCitationIdx] = useState<number | null>(null);
  const [guideOpen, setGuideOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("cv-guide-seen") !== "1";
    } catch {
      return false;
    }
  });
  const citationTriggerRef = useRef<HTMLElement | null>(null);

  const handleGuideChange = useCallback((open: boolean) => {
    setGuideOpen(open);
    if (!open) {
      try {
        window.localStorage.setItem("cv-guide-seen", "1");
      } catch {
        // Ignore storage restrictions
      }
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem("cv-theme", theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  // Sync browser Back / Forward with activeTab
  useEffect(() => {
    const onPopState = () => {
      const next = tabFromPathname(window.location.pathname);
      setActiveTab(next);
      if (next !== "ask") {
        setActiveCitationIdx(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleTabChange = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== "ask") {
      setActiveCitationIdx(null);
    }
    const targetPath = pathnameForTab(tab);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ tab }, "", targetPath);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <div className="cv-ambient-bg flex min-h-[100dvh] flex-col bg-background text-foreground">
          <Header
            activeTab={activeTab}
            onTabChange={handleTabChange}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            lang={lang}
            onOpenGuide={() => handleGuideChange(true)}
          />

          <main className="flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
          <AnimatePresence mode="wait">
            {activeTab === "ask" && (
              <motion.div
                key="ask"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              >
                <CitizenView
                  lang={lang}
                  onLangChange={setLang}
                  onCitationsChange={(next) => {
                    setCitations(next);
                    setActiveCitationIdx(null);
                  }}
                  onOpenCitation={(idx, triggerEl) => {
                    if (triggerEl) citationTriggerRef.current = triggerEl;
                    setActiveCitationIdx(idx);
                  }}
                />
              </motion.div>
            )}

            {activeTab === "proof" && (
              <motion.div
                key="proof"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              >
                <Suspense fallback={<RouteFallback />}>
                  <ProofView lang={lang} onNavigateAsk={() => handleTabChange("ask")} />
                </Suspense>
              </motion.div>
            )}

            {activeTab === "admin" && (
              <motion.div
                key="admin"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              >
                <Suspense fallback={<RouteFallback />}>
                  <AdminView onNavigateAsk={() => handleTabChange("ask")} />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

          <EvidencePanel
            citations={citations}
            activeIndex={activeCitationIdx}
            onSelectIndex={setActiveCitationIdx}
            lang={lang}
            returnFocusRef={citationTriggerRef}
          />

          <OnboardingGuide
            open={guideOpen}
            onOpenChange={handleGuideChange}
            lang={lang}
            onLangChange={setLang}
          />
        </div>
      </ToastProvider>
    </MotionConfig>
  );
}

export default App;
