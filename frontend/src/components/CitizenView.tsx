import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Clock,
  FileSearch,
  History,
  RefreshCw,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { AnswerCard } from "@/components/AnswerCard";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { ThinkingLoader } from "@/components/ui/thinking-loader-clean";
import { fetchHealth, queryCivic, RateLimitError } from "@/lib/api";
import { UI_STRINGS } from "@/lib/i18n";
import { SAMPLE_QUESTIONS } from "@/lib/mockData";
import { cn } from "@/lib/utils";
import type { Citation, LangCode, QueryResponse, QueryStatus } from "@/types/api";

interface CitizenViewProps {
  lang: LangCode;
  onLangChange: (lang: LangCode) => void;
  onCitationsChange: (citations: Citation[]) => void;
  onOpenCitation: (index: number, triggerEl?: HTMLElement | null) => void;
}

interface RecentQueryItem {
  id: string;
  question: string;
  lang: LangCode;
  status: QueryStatus;
  response: QueryResponse;
  timestamp: number;
}

const LANGUAGES: LangCode[] = ["EN", "TE", "HI", "TA", "KN"];
const RECENT_STORAGE_KEY = "cv-recent-queries";
const MAX_RECENT = 6;
const DAILY_LIMIT = 10;
const MAX_QUERY_LEN = 2000;

function isValidQueryResponse(val: unknown): val is QueryResponse {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.answer === "string" &&
    (obj.status === "verified" ||
      obj.status === "amended" ||
      obj.status === "insufficient_evidence") &&
    typeof obj.action_step === "string" &&
    Array.isArray(obj.follow_ups) &&
    Array.isArray(obj.citations)
  );
}

function loadRecentQueries(): RecentQueryItem[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: RecentQueryItem[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.question === "string" &&
        LANGUAGES.includes(item.lang) &&
        isValidQueryResponse(item.response)
      ) {
        valid.push({
          id: item.id,
          question: item.question,
          lang: item.lang,
          status: item.response.status,
          response: item.response,
          timestamp: typeof item.timestamp === "number" ? item.timestamp : Date.now(),
        });
      }
    }
    return valid.slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function saveRecentQueries(items: RecentQueryItem[]): void {
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or restriction errors
  }
}

export function CitizenView({
  lang,
  onLangChange,
  onCitationsChange,
  onOpenCitation,
}: CitizenViewProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [responseLang, setResponseLang] = useState<LangCode>(lang);
  const [remainingQuota, setRemainingQuota] = useState<number>(DAILY_LIMIT);
  const [docCount, setDocCount] = useState<number | null>(null);
  const [errorKind, setErrorKind] = useState<"server" | "offline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState<string | null>(null);
  const [submittedQuestion, setSubmittedQuestion] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentQueryItem[]>(() =>
    typeof window !== "undefined" ? loadRecentQueries() : [],
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const submittingRef = useRef(false);

  const t = UI_STRINGS[lang];
  const samples = SAMPLE_QUESTIONS[lang];

  // Fetch real coverage circular count from /api/health
  useEffect(() => {
    let cancelled = false;
    fetchHealth()
      .then((health) => {
        if (!cancelled && typeof health.doc_count === "number") {
          setDocCount(health.doc_count);
        }
      })
      .catch(() => {
        // Keep graceful null fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Global "/" shortcut focuses composer when not typing in another field
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

  // Auto-grow textarea cleanly without showing an empty scrollbar track
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = 144;
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(48, nextHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [question]);

  // Show gentle note if a request takes longer than 8 seconds
  useEffect(() => {
    if (!loading) {
      setIsSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setIsSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const submitQuery = async (raw: string, queryLang: LangCode = lang) => {
    const trimmed = raw.trim().slice(0, MAX_QUERY_LEN);
    if (!trimmed || submittingRef.current) return;

    submittingRef.current = true;
    setQuestion(trimmed);
    setSubmittedQuestion(trimmed);
    setError(null);
    setErrorKind(null);
    setRateLimited(null);
    setLoading(true);
    setResponse(null);
    onCitationsChange([]);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setErrorKind("offline");
      setError(UI_STRINGS[queryLang].offlineBody);
      setLoading(false);
      submittingRef.current = false;
      return;
    }

    try {
      const result = await queryCivic(trimmed, queryLang);
      setResponse(result);
      setResponseLang(queryLang);
      setRemainingQuota(result.remaining_quota);
      onCitationsChange(result.citations);

      const entry: RecentQueryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: trimmed,
        lang: queryLang,
        status: result.status,
        response: result,
        timestamp: Date.now(),
      };
      setRecent((prev) => {
        const deduped = prev.filter(
          (item) =>
            !(
              item.question.toLowerCase() === trimmed.toLowerCase() &&
              item.lang === queryLang
            ),
        );
        const next = [entry, ...deduped].slice(0, MAX_RECENT);
        saveRecentQueries(next);
        return next;
      });
    } catch (err) {
      if (err instanceof RateLimitError) {
        setRemainingQuota(err.remainingQuota);
        setRateLimited(err.message);
      } else if (err instanceof TypeError) {
        setErrorKind("offline");
        setError(UI_STRINGS[queryLang].offlineBody);
      } else {
        setErrorKind("server");
        setError(
          err instanceof Error && err.message
            ? err.message
            : UI_STRINGS[queryLang].serverErrorBody,
        );
      }
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuery(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.key === "Enter" && (e.ctrlKey || e.metaKey)) || (e.key === "Enter" && !e.shiftKey)) {
      e.preventDefault();
      void submitQuery(question);
    }
  };

  const handleClear = () => {
    setQuestion("");
    setError(null);
    setErrorKind(null);
    setRateLimited(null);
    inputRef.current?.focus();
  };

  const handleRestoreRecent = (item: RecentQueryItem) => {
    setError(null);
    setErrorKind(null);
    setRateLimited(null);
    setQuestion(item.question);
    setSubmittedQuestion(item.question);
    setResponse(item.response);
    setResponseLang(item.lang);
    onLangChange(item.lang);
    onCitationsChange(item.response.citations);
  };

  const handleClearHistory = () => {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const quotaRatio = Math.max(0, Math.min(1, remainingQuota / DAILY_LIMIT));
  const showEmptyHero = !response && !loading && !error && !rateLimited;

  return (
    <div
      data-lang={lang}
      lang={t.bcp47}
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 sm:px-6",
        showEmptyHero ? "py-8 sm:py-14" : "py-6 sm:py-8",
      )}
    >
      {/* Headline & subtitle */}
      <div className={cn("flex flex-col gap-2", showEmptyHero && "items-center text-center")}>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-foreground sm:text-[36px]">
          {t.headline}
        </h1>
        <p className="max-w-xl text-[15px] text-muted-foreground">
          {t.subtitle}
        </p>
      </div>

      {/* Centered Composer (20px radius) */}
      <form
        onSubmit={handleSubmit}
        className={cn(
          "overflow-hidden rounded-[var(--radius-composer)] border border-input bg-card shadow-[var(--shadow-composer)] transition-colors",
          "hover:border-muted-foreground/45 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
        )}
      >
        <div className="flex items-end gap-2 p-2.5 sm:p-3">
          <textarea
            ref={inputRef}
            rows={1}
            maxLength={MAX_QUERY_LEN}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            className="min-h-[64px] sm:min-h-[52px] max-h-36 flex-1 resize-none overflow-hidden bg-transparent px-2.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          <div className="flex shrink-0 items-center gap-1 pb-0.5">
            {question.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={t.clear}
                title={t.clear}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] text-muted-foreground",
                  "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.96]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="submit"
              disabled={!question.trim() || loading}
              aria-label={t.verify}
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-4 text-[13px] font-semibold",
                "transition-[background-color,color,opacity,transform] duration-150 active:scale-[0.97]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                question.trim() && !loading
                  ? "bg-primary text-primary-foreground hover:bg-brand-hover"
                  : "cursor-not-allowed border border-border bg-muted text-muted-foreground",
              )}
            >
              <span>{t.verify}</span>
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Composer footer: native-script language switcher + shortcut hint + quota meter */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/80 bg-muted/30 px-3 py-2">
          <nav
            aria-label="Language"
            className="flex flex-wrap items-center gap-0.5 rounded-[var(--radius-control)] border border-border bg-background/70 p-0.5"
          >
            {LANGUAGES.map((code) => {
              const active = code === lang;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangChange(code)}
                  aria-pressed={active}
                  className={cn(
                    "relative min-h-[34px] rounded-[calc(var(--radius-control)-2px)] px-2.5 text-[12px] font-medium transition-colors duration-150",
                    "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cv-lang-pill"
                      transition={{ type: "spring", stiffness: 520, damping: 38 }}
                      className="absolute inset-0 rounded-[calc(var(--radius-control)-2px)] border border-border bg-card"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{UI_STRINGS[code].nativeName}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
            <span className="hidden sm:inline">{t.shortcutHint}</span>
            <div className="flex items-center gap-2" aria-label={t.quotaLabel(remainingQuota, DAILY_LIMIT)}>
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-border" aria-hidden="true">
                <div
                  className={cn(
                    "h-full rounded-full transition-transform duration-300 origin-left",
                    remainingQuota > 2 ? "bg-brand" : "bg-status-amended",
                  )}
                  style={{ transform: `scaleX(${quotaRatio})` }}
                />
              </div>
              <span className="tabular-nums font-medium text-foreground">
                {t.quotaLabel(remainingQuota, DAILY_LIMIT)}
              </span>
            </div>
          </div>
        </div>
      </form>

      {/* Three typed sample cards — full text visible (no truncation) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" aria-label={t.samplesLabel}>
        {samples.map((sample) => (
          <button
            key={`${lang}-${sample.kind}`}
            type="button"
            disabled={loading}
            onClick={() => void submitQuery(sample.question)}
            className={cn(
              "flex min-h-[96px] flex-col items-start justify-between gap-2.5 rounded-[var(--radius-card)] border border-border bg-card/85 p-3.5 text-left",
              "transition-colors hover:border-brand-border hover:bg-muted/60 active:scale-[0.98]",
              "disabled:cursor-not-allowed disabled:opacity-50",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <StatusBadge
              status={sample.kind}
              label={t.sampleBadges[sample.kind]}
              size="sm"
            />
            <span className="text-[13px] leading-snug text-foreground">
              {sample.question}
            </span>
          </button>
        ))}
      </div>

      {/* Results / Loading / Error states */}
      <div className={cn((loading || rateLimited || error || response) && "min-h-[180px]")}>
        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ThinkingLoader
                  phases={t.loadingPhases}
                  interval={1100}
                  variant="pill"
                  size="md"
                />
                {submittedQuestion && (
                  <span className="max-w-[260px] truncate text-[12px] text-muted-foreground">
                    {submittedQuestion}
                  </span>
                )}
              </div>

              {isSlow && (
                <p className="text-[13px] text-muted-foreground" role="status">
                  {t.loadingSlowNote}
                </p>
              )}

              <div className="space-y-2.5 pt-1">
                <Skeleton className="h-4 w-[92%]" />
                <Skeleton className="h-4 w-[84%]" />
                <Skeleton className="h-4 w-[62%]" />
              </div>

              <Skeleton className="h-16 w-full" />
            </motion.div>
          )}

          {!loading && rateLimited && (
            <motion.div
              key="rate-limit"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              role="alert"
              className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-amended-border bg-status-amended-bg p-4 text-[13px] text-status-amended"
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <span className="font-semibold">{t.rateLimitTitle(DAILY_LIMIT)}</span>
                <span className="leading-relaxed opacity-90">{rateLimited}</span>
              </div>
            </motion.div>
          )}

          {!loading && !rateLimited && error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              role="alert"
              className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-status-superseded-border bg-status-superseded-bg p-4 text-[13px] text-status-superseded sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                {errorKind === "offline" ? (
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold">
                    {errorKind === "offline" ? t.offlineTitle : t.errorTitle}
                  </span>
                  <span className="leading-relaxed opacity-90">{error}</span>
                </div>
              </div>

              {submittedQuestion && (
                <button
                  type="button"
                  onClick={() => void submitQuery(submittedQuestion)}
                  className={cn(
                    "inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-status-superseded-border bg-card px-3 text-[13px] font-medium text-foreground",
                    "transition-colors hover:bg-muted active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.retry}</span>
                </button>
              )}
            </motion.div>
          )}

          {!loading && !rateLimited && !error && response && (
            <AnswerCard
              key={`${submittedQuestion ?? "answer"}-${responseLang}`}
              response={response}
              lang={responseLang}
              question={submittedQuestion ?? undefined}
              onCitationClick={onOpenCitation}
              onFollowUpClick={(q) => void submitQuery(q)}
            />
          )}
        </AnimatePresence>
      </div>

      {/* How we verify strip + Coverage note (empty state) */}
      {showEmptyHero && (
        <div className="flex flex-col gap-3 pt-1">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{t.howWeVerifyTitle}:</span>
            {t.steps.map((step, idx) => (
              <span key={step} className="inline-flex items-center gap-2">
                <span>{step}</span>
                {idx < t.steps.length - 1 && (
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
                )}
              </span>
            ))}
          </div>

          <p className="flex items-center justify-center gap-1.5 text-center text-[13px] text-muted-foreground">
            <FileSearch className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <strong className="font-medium text-foreground">{t.coverageTitle}:</strong>{" "}
              {t.coverageBody(docCount)}
            </span>
          </p>
        </div>
      )}

      {/* Recent questions saved in localStorage */}
      {recent.length > 0 && (
        <section
          aria-label={t.recentTitle}
          className="rounded-[var(--radius-card)] border border-border bg-card p-3.5 sm:p-4"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
              <History className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span>{t.recentTitle}</span>
              <span className="tabular-nums text-muted-foreground">({recent.length})</span>
            </h2>

            <button
              type="button"
              onClick={handleClearHistory}
              className={cn(
                "inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-control)] px-2.5 text-[12px] font-medium text-muted-foreground",
                "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.98]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.clearHistory}</span>
            </button>
          </div>

          <div className="flex flex-col divide-y divide-border/70">
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleRestoreRecent(item)}
                className={cn(
                  "flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--radius-control)] px-2 py-2 text-left text-[13px]",
                  "transition-colors hover:bg-muted/50 active:scale-[0.99]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="min-w-0 truncate text-foreground">{item.question}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {UI_STRINGS[item.lang].nativeName}
                  </span>
                  <StatusBadge
                    status={item.status}
                    label={t.sampleBadges[item.status]}
                    size="sm"
                    className="hidden sm:inline-flex"
                  />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
