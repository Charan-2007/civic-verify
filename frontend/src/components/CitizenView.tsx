import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUp,
  Clock,
  History,
  Trash2,
  X,
} from "lucide-react";
import { AnswerCard } from "@/components/AnswerCard";
import { ThinkingLoader } from "@/components/ui/thinking-loader-clean";
import { queryCivic, RateLimitError } from "@/lib/api";
import { LANG_META, SAMPLE_QUESTIONS } from "@/lib/mockData";
import { cn } from "@/lib/utils";
import type { Citation, LangCode, QueryResponse, QueryStatus } from "@/types/api";

interface CitizenViewProps {
  lang: LangCode;
  onLangChange: (lang: LangCode) => void;
  onCitationsChange: (citations: Citation[]) => void;
  onOpenCitation: (index: number) => void;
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

const LOADER_PHASES = [
  "Searching municipal circulars",
  "Checking amendments",
  "Verifying verbatim quotes",
];

const SAMPLE_BADGE_META: Record<
  QueryStatus,
  { label: string; dot: string; badge: string }
> = {
  verified: {
    label: "Verified",
    dot: "bg-status-verified",
    badge:
      "border-status-verified-border bg-status-verified-bg text-status-verified",
  },
  amended: {
    label: "Amended",
    dot: "bg-status-amended",
    badge:
      "border-status-amended-border bg-status-amended-bg text-status-amended",
  },
  insufficient_evidence: {
    label: "No Evidence",
    dot: "bg-status-refused",
    badge:
      "border-status-refused-border bg-status-refused-bg text-status-refused",
  },
};

function loadRecentQueries(): RecentQueryItem[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_RECENT);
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
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [responseLang, setResponseLang] = useState<LangCode>(lang);
  const [remainingQuota, setRemainingQuota] = useState<number>(DAILY_LIMIT);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState<string | null>(null);
  const [submittedQuestion, setSubmittedQuestion] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentQueryItem[]>(() =>
    typeof window !== "undefined" ? loadRecentQueries() : [],
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const meta = LANG_META[lang];
  const samples = SAMPLE_QUESTIONS[lang];

  // Auto-grow textarea lightly without causing page jump
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [question]);

  const submitQuery = async (raw: string, queryLang: LangCode = lang) => {
    const trimmed = raw.trim();
    if (!trimmed || loading) return;

    setQuestion(trimmed);
    setSubmittedQuestion(trimmed);
    setError(null);
    setRateLimited(null);
    setLoading(true);
    setResponse(null);
    onCitationsChange([]);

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
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while verifying your question.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuery(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitQuery(question);
    }
  };

  const handleClear = () => {
    setQuestion("");
    setError(null);
    setRateLimited(null);
    inputRef.current?.focus();
  };

  const handleRestoreRecent = (item: RecentQueryItem) => {
    setError(null);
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

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-3 py-6 sm:px-6 sm:py-9">
      {/* Workspace header with inline language selector & quota badge */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Verify a municipal rule
          </h1>
          <p className="text-sm text-muted-foreground">
            Answers grounded in active circulars and verbatim PDF quotes.
          </p>
        </div>

        {/* Language selector lives strictly inside Ask workspace */}
        <nav
          aria-label="Language"
          className="inline-flex self-start rounded-lg border border-border bg-muted/60 p-0.5 sm:self-auto"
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
                  "relative min-h-[32px] min-w-[38px] rounded-md px-2 text-xs font-medium transition-colors duration-150",
                  "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cv-lang-pill"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="absolute inset-0 rounded-md border border-border bg-card shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{code}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Spotlight-style search composer */}
      <form
        onSubmit={handleSubmit}
        className={cn(
          "overflow-hidden rounded-xl border border-input bg-card shadow-xs transition-colors",
          "hover:border-muted-foreground/40 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
        )}
      >
        <div className="flex items-end gap-2 p-2 sm:p-2.5">
          <textarea
            ref={inputRef}
            rows={1}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={meta.placeholder}
            aria-label="Ask a civic question"
            className={cn(
              "max-h-32 min-h-[60px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-sm leading-relaxed text-foreground sm:min-h-[44px]",
              "placeholder:text-muted-foreground focus:outline-none sm:text-[15px]",
            )}
          />

          <div className="flex shrink-0 items-center gap-1 pb-0.5">
            {question.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={meta.clearLabel}
                title={meta.clearLabel}
                className={cn(
                  "inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground",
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
              aria-label={meta.submitLabel}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold",
                "transition-[background-color,color,opacity,transform] duration-150 active:scale-[0.97]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                question.trim() && !loading
                  ? "bg-primary text-primary-foreground shadow-xs hover:opacity-90"
                  : "cursor-not-allowed border border-border bg-muted text-muted-foreground",
              )}
            >
              <span className="hidden sm:inline">{meta.submitLabel}</span>
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Composer footer bar: hint + live Remaining Quota badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/25 px-3.5 py-2 text-[11px] text-muted-foreground">
          <span>Enter to verify · Repeats are free</span>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 font-medium tabular-nums",
              remainingQuota > 2
                ? "border-border bg-card text-foreground"
                : "border-status-amended-border bg-status-amended-bg text-status-amended",
            )}
          >
            {remainingQuota}/{DAILY_LIMIT} left today
          </span>
        </div>
      </form>

      {/* 3 clickable sample chips explicitly labeled by type */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="Sample questions">
        {samples.map((sample) => {
          const badge = SAMPLE_BADGE_META[sample.kind];
          return (
            <button
              key={`${lang}-${sample.kind}`}
              type="button"
              disabled={loading}
              onClick={() => void submitQuery(sample.question)}
              className={cn(
                "flex min-h-[68px] flex-col items-start justify-between gap-2 rounded-xl border border-border bg-card/70 p-3 text-left",
                "transition-colors hover:bg-muted/70 active:scale-[0.98]",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                  badge.badge,
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", badge.dot)} aria-hidden="true" />
                {badge.label}
              </span>
              <span className="line-clamp-2 text-xs leading-snug text-foreground">
                {sample.question}
              </span>
            </button>
          );
        })}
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
              className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <ThinkingLoader
                  phases={LOADER_PHASES}
                  interval={1100}
                  variant="pill"
                  size="md"
                />
                {submittedQuestion && (
                  <span className="hidden max-w-[260px] truncate text-xs text-muted-foreground sm:inline">
                    {submittedQuestion}
                  </span>
                )}
              </div>

              <div className="space-y-2.5 pt-2" aria-hidden="true">
                <div className="cv-skeleton h-4 w-[92%] rounded bg-muted" />
                <div className="cv-skeleton h-4 w-[84%] rounded bg-muted" />
                <div className="cv-skeleton h-4 w-[62%] rounded bg-muted" />
              </div>

              <div className="cv-skeleton mt-1 h-16 w-full rounded-lg bg-muted/70" aria-hidden="true" />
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
              className="flex items-start gap-3 rounded-xl border border-status-amended-border bg-status-amended-bg p-4 text-sm text-status-amended"
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold">Daily limit reached (0/{DAILY_LIMIT} left)</span>
                <span className="text-xs leading-relaxed opacity-90">
                  {rateLimited}
                </span>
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
              className="flex items-start gap-3 rounded-xl border border-status-superseded-border bg-status-superseded-bg p-4 text-sm text-status-superseded"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold">Verification unavailable</span>
                <span className="text-xs leading-relaxed opacity-90">
                  {error}
                </span>
              </div>
            </motion.div>
          )}

          {!loading && !rateLimited && !error && response && (
            <AnswerCard
              key={submittedQuestion ?? "answer"}
              response={response}
              lang={responseLang}
              question={submittedQuestion ?? undefined}
              onCitationClick={onOpenCitation}
              onFollowUpClick={(q) => void submitQuery(q)}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Recent Queries strip saved in localStorage */}
      {recent.length > 0 && (
        <section
          aria-label="Recent queries"
          className="rounded-xl border border-border bg-card p-3.5 sm:p-4"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <History className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Recent Queries</span>
              <span className="tabular-nums text-muted-foreground">
                ({recent.length})
              </span>
            </h2>

            <button
              type="button"
              onClick={handleClearHistory}
              className={cn(
                "inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 text-[11px] font-medium text-muted-foreground",
                "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.98]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          </div>

          <div className="flex flex-col divide-y divide-border/70">
            {recent.map((item) => {
              const badge = SAMPLE_BADGE_META[item.status];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRestoreRecent(item)}
                  className={cn(
                    "flex min-h-[40px] w-full items-center justify-between gap-3 py-2 text-left text-xs",
                    "transition-colors hover:bg-muted/40 active:scale-[0.99]",
                    "rounded-md px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn("h-2 w-2 shrink-0 rounded-full", badge.dot)}
                      aria-hidden="true"
                    />
                    <span className="truncate text-foreground">{item.question}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="rounded border border-border bg-muted/60 px-1.5 py-0.5 font-medium">
                      {item.lang}
                    </span>
                    <span className="hidden sm:inline">{badge.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
