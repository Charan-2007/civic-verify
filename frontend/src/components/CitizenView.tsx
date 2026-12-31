import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Clock,
  CloudRain,
  Droplets,
  FileSearch,
  FileText,
  History,
  Landmark,
  Mic,
  MicOff,
  ReceiptText,
  RefreshCw,
  WifiOff,
  X,
} from "lucide-react";
import { AnswerCard } from "@/components/AnswerCard";
import { HoldClearButton } from "@/components/HoldClearButton";
import { DocStatusBadge, StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ThinkingLoader } from "@/components/ui/thinking-loader-clean";
import { fetchHealth, fetchQuota, queryCivic, RateLimitError } from "@/lib/api";
import {
  CIVIC_SERVICES,
  GUIDE_STRINGS,
  LOADED_CIRCULARS,
  type LoadedCircularMeta,
} from "@/lib/guideData";
import { UI_STRINGS } from "@/lib/i18n";
import { SAMPLE_QUESTIONS } from "@/lib/mockData";
import { recordUserQueryStat } from "@/lib/userStats";
import { cn, formatDisplayDate } from "@/lib/utils";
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

const CIRCULAR_TITLES_BY_CODE: Record<string, Partial<Record<LangCode, string>>> = {
  "MC/PT/2026-03": {
    EN: "Property Tax Amendment Circular 2026",
    TE: "ఆస్తి పన్ను సవరణ సర్క్యులర్ 2026",
    HI: "संपत्ति कर संशोधन परिपत्र 2026",
    TA: "சொத்து வரி திருத்தச் சுற்றறிக்கை 2026",
    KN: "ಆಸ್ತಿ ತೆರಿಗೆ ತಿದ್ದುಪಡಿ ಸುತ್ತೋಲೆ 2026",
  },
  "MC/WS/2026-05": {
    EN: "Borewell Licensing Amendment Circular 2026",
    TE: "బోర్‌వెల్ లైసెన్సింగ్ సవరణ సర్క్యులర్ 2026",
    HI: "बोरवेल लाइसेंसिंग संशोधन परिपत्र 2026",
    TA: "ஆழ்துளை கிணறு உரிமத் திருத்தச் சுற்றறிக்கை 2026",
    KN: "ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ತಿದ್ದುಪಡಿ ಸುತ್ತೋಲೆ 2026",
  },
  "MC/PT/2025-14": {
    EN: "Municipal Property Tax Circular 2025",
    TE: "పురపాలక ఆస్తి పన్ను సర్క్యులర్ 2025",
    HI: "नगरपालिका संपत्ति कर परिपत्र 2025",
    TA: "நகராட்சி சொத்து வரி சுற்றறிக்கை 2025",
    KN: "ಪುರಸಭೆ ಆಸ್ತಿ ತೆರಿಗೆ ಸುತ್ತೋಲೆ 2025",
  },
  "MC/WS/2025-08": {
    EN: "Water Supply & Borewell Guidelines 2025",
    TE: "నీటి సరఫరా మరియు బోర్‌వెల్ మార్గదర్శకాలు 2025",
    HI: "जल आपूर्ति एवं बोरवेल दिशानिर्देश 2025",
    TA: "குடிநீர் வழங்கல் மற்றும் ஆழ்துளை கிணறு வழிகாட்டுதல்கள் 2025",
    KN: "ನೀರು ಸರಬರಾಜು ಮತ್ತು ಬೋರ್‌ವೆಲ್ ಮಾರ್ಗಸೂಚಿಗಳು 2025",
  },
};

function getLocalizedCircularTitle(code: string, fallback: string, lang: LangCode): string {
  return CIRCULAR_TITLES_BY_CODE[code]?.[lang] ?? fallback;
}

const CIRCULAR_ACTION_LABELS: Record<
  LangCode,
  {
    viewCircular: string;
    askAboutThis: string;
    compareWithActive: string;
    close: string;
    demoData: string;
  }
> = {
  EN: {
    viewCircular: "View circular",
    askAboutThis: "Ask about this",
    compareWithActive: "Compare with active rule",
    close: "Close",
    demoData: "Demo data",
  },
  TE: {
    viewCircular: "సర్క్యులర్ చూడండి",
    askAboutThis: "దీని గురించి అడగండి",
    compareWithActive: "ప్రస్తుత నియమంతో పోల్చండి",
    close: "మూసివేయండి",
    demoData: "డెమో డేటా",
  },
  HI: {
    viewCircular: "परिपत्र देखें",
    askAboutThis: "इसके बारे में पूछें",
    compareWithActive: "सक्रिय नियम से तुलना करें",
    close: "बंद करें",
    demoData: "डेमो डेटा",
  },
  TA: {
    viewCircular: "சுற்றறிக்கையைக் காண்க",
    askAboutThis: "இதைப் பற்றி கேளுங்கள்",
    compareWithActive: "நடப்பு விதியுடன் ஒப்பிடுக",
    close: "மூடுக",
    demoData: "டெமோ தரவு",
  },
  KN: {
    viewCircular: "ಸುತ್ತೋಲೆ ವೀಕ್ಷಿಸಿ",
    askAboutThis: "ಇದರ ಬಗ್ಗೆ ಕೇಳಿ",
    compareWithActive: "ಸಕ್ರಿಯ ನಿಯಮದೊಂದಿಗೆ ಹೋಲಿಸಿ",
    close: "ಮುಚ್ಚಿ",
    demoData: "ಡೆಮೊ ಡೇಟಾ",
  },
};

const LANGUAGES: LangCode[] = ["EN", "TE", "HI", "TA", "KN"];
const SPEECH_LANG_MAP: Record<LangCode, string> = {
  EN: "en-IN",
  TE: "te-IN",
  HI: "hi-IN",
  TA: "ta-IN",
  KN: "kn-IN",
};
const RECENT_STORAGE_KEY = "cv-recent-queries";
const MAX_RECENT = 6;
const DAILY_LIMIT = 50;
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
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [responseLang, setResponseLang] = useState<LangCode>(lang);
  const [quotaLimit, setQuotaLimit] = useState<number>(DAILY_LIMIT);
  const [remainingQuota, setRemainingQuota] = useState<number>(DAILY_LIMIT);
  const [resetAt, setResetAt] = useState<string | null>(null);
  const [viewingCircular, setViewingCircular] = useState<LoadedCircularMeta | null>(null);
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

  // Fetch real coverage circular count & server-driven quota on mount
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
    fetchQuota()
      .then((q) => {
        if (!cancelled) {
          setQuotaLimit(q.limit);
          setRemainingQuota(q.remaining);
          setResetAt(q.reset_at);
        }
      })
      .catch(() => {
        // Keep graceful fallback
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
    const maxHeight = 220;
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(68, nextHeight)}px`;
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
      const startedAt = performance.now();
      const result = await queryCivic(trimmed, queryLang);
      recordUserQueryStat(result, performance.now() - startedAt);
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
        if (err.resetAt) setResetAt(err.resetAt);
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

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const handleToggleVoice = () => {
    setSpeechNotice(null);
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        maxAlternatives: number;
        onstart: (() => void) | null;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        maxAlternatives: number;
        onstart: (() => void) | null;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechNotice("Voice input works best in Chrome or Edge.");
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LANG_MAP[lang];
      rec.interimResults = false;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setIsListening(true);
        setSpeechNotice(null);
      };

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
          inputRef.current?.focus();
        }
      };

      rec.onerror = (event) => {
        const code = event?.error;
        if (code === "not-allowed" || code === "service-not-allowed") {
          setSpeechNotice("Microphone permission denied. Allow mic access in your browser settings.");
        } else if (code === "no-speech") {
          setSpeechNotice("No speech detected. Tap the mic and try again.");
        } else if (code !== "aborted") {
          setSpeechNotice("Could not capture voice input. Please try again.");
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setIsListening(false);
      setSpeechNotice("Could not start voice input. Please try again.");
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

  const handleLanguageSwitch = (nextLang: LangCode) => {
    onLangChange(nextLang);
    if (submittedQuestion && response && !loading && nextLang !== responseLang) {
      void submitQuery(submittedQuestion, nextLang);
    }
  };

  const handleClearHistory = () => {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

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
        data-tour="composer"
        onSubmit={handleSubmit}
        className={cn(
          "cv-glass overflow-hidden rounded-[var(--radius-composer)] border border-input/90 shadow-[var(--shadow-composer)]",
          "transition-[border-color,box-shadow] duration-200 hover:border-muted-foreground/45 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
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
            className="min-h-[72px] sm:min-h-[68px] max-h-40 flex-1 resize-none overflow-hidden bg-transparent px-2.5 py-2.5 text-[15px] leading-[1.65] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          <div className="flex shrink-0 items-center gap-1 pb-0.5">
            <button
              type="button"
              onClick={handleToggleVoice}
              disabled={loading}
              aria-pressed={isListening}
              aria-label={isListening ? "Stop voice input" : `Voice input (${SPEECH_LANG_MAP[lang]})`}
              title={isListening ? "Listening... click to stop" : `Speak in ${SPEECH_LANG_MAP[lang]}`}
              className={cn(
                "inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)]",
                "transition-colors duration-150 active:scale-[0.96]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isListening
                  ? "border border-status-superseded-border bg-status-superseded-bg text-status-superseded animate-pulse"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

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
        {(isListening || speechNotice) && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "flex items-center justify-between gap-2 border-t border-border/70 px-3.5 py-2 text-[12px]",
              isListening
                ? "bg-status-superseded-bg/60 text-status-superseded"
                : "bg-muted/50 text-muted-foreground",
            )}
          >
            <span>
              {isListening
                ? `Listening (${SPEECH_LANG_MAP[lang]})… speak clearly, then tap the mic to stop.`
                : speechNotice}
            </span>
            {speechNotice && !isListening && (
              <button
                type="button"
                onClick={() => setSpeechNotice(null)}
                aria-label="Dismiss voice notice"
                className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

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
                  onClick={() => handleLanguageSwitch(code)}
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
            <span className="hidden font-mono text-[11px] opacity-80 sm:inline">Ctrl+Enter · /</span>
            <div className="flex items-center gap-2" aria-label={t.quotaLabel(remainingQuota, quotaLimit)}>
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-border" aria-hidden="true">
                <div
                  className={cn(
                    "h-full rounded-full transition-transform duration-300 origin-left",
                    remainingQuota > 2 ? "bg-brand" : "bg-status-amended",
                  )}
                  style={{ transform: `scaleX(${quotaLimit > 0 ? Math.max(0, Math.min(1, remainingQuota / quotaLimit)) : 0})` }}
                />
              </div>
              <span className="tabular-nums font-medium text-foreground">
                {t.quotaLabel(remainingQuota, quotaLimit)}
              </span>
            </div>
          </div>
        </div>
      </form>

      {/* Three typed sample cards — staggered fade-in & tactile hover lift */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" aria-label={t.samplesLabel}>
        {samples.map((sample, idx) => (
          <motion.button
            key={`${lang}-${sample.kind}`}
            type="button"
            disabled={loading}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.23, 1, 0.32, 1] }}
            onClick={() => void submitQuery(sample.question)}
            className={cn(
              "cv-glass flex min-h-[96px] flex-col items-start justify-between gap-2.5 rounded-[var(--radius-card)] border border-border p-3.5 text-left",
              "transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-border hover:bg-muted/60 active:translate-y-0 active:scale-[0.985]",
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
          </motion.button>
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
              className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-card)] border border-status-amended-border bg-status-amended-bg p-4 text-[13px] text-status-amended"
            >
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">{t.rateLimitTitle(quotaLimit)}</span>
                  <span className="leading-relaxed opacity-90">
                    {rateLimited}
                    {resetAt ? ` (Resets ${new Date(resetAt).toLocaleString()})` : ""}
                  </span>
                </div>
              </div>
              {submittedQuestion && (
                <button
                  type="button"
                  onClick={() => void submitQuery(submittedQuestion)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] border border-status-amended-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.retry}</span>
                </button>
              )}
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

      {/* Browse civic services + Loaded Circulars (empty state) */}
      {showEmptyHero && (
        <div className="flex flex-col gap-6 pt-2">
          {/* Browse civic services */}
          <section aria-label={GUIDE_STRINGS[lang].browseTitle} className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                {GUIDE_STRINGS[lang].browseTitle}
              </h2>
              <p className="text-[13px] text-muted-foreground">
                {GUIDE_STRINGS[lang].browseSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CIVIC_SERVICES[lang].map((svc, idx) => {
                const SvcIcon =
                  svc.id === "property_tax"
                    ? Landmark
                    : svc.id === "water_borewell"
                      ? Droplets
                      : svc.id === "rainwater"
                        ? CloudRain
                        : ReceiptText;
                return (
                  <motion.button
                    key={`${lang}-${svc.id}`}
                    type="button"
                    disabled={loading}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: 0.08 + idx * 0.04,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    onClick={() => void submitQuery(svc.query)}
                    className={cn(
                      "cv-glass group flex min-h-[74px] items-start gap-3 rounded-[var(--radius-card)] border border-border p-3.5 text-left",
                      "transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-border hover:bg-muted/55 active:translate-y-0 active:scale-[0.99]",
                      "disabled:cursor-not-allowed disabled:opacity-50",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    )}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-brand-border/70 bg-brand-muted/60 text-brand transition-colors duration-200 group-hover:bg-brand-muted">
                      <SvcIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold text-foreground">
                        {svc.title}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-muted-foreground">
                        {svc.subtitle}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Loaded Circulars & Policy Updates strip */}
          <section
            aria-label={GUIDE_STRINGS[lang].circularsTitle}
            className="cv-glass rounded-[var(--radius-card)] border border-border p-3.5 sm:p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
                  <FileText className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span>{GUIDE_STRINGS[lang].circularsTitle}</span>
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  {GUIDE_STRINGS[lang].circularsSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {CIRCULAR_ACTION_LABELS[lang].demoData}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                  <FileSearch className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  <span>{GUIDE_STRINGS[lang].circularCountLabel(docCount ?? LOADED_CIRCULARS.length)}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {LOADED_CIRCULARS.map((c) => (
                <div
                  key={c.code}
                  className="flex flex-col justify-between gap-2 rounded-[var(--radius-control)] border border-border/60 bg-muted/35 p-3 transition-colors duration-200 hover:bg-muted/55"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex w-full items-center justify-between gap-2">
                      <code className="font-mono text-[11px] font-medium text-brand">
                        {c.code}
                      </code>
                      <DocStatusBadge
                        status={c.status}
                        label={c.status === "active" ? t.activeLabel : t.supersededLabel}
                      />
                    </div>
                    <p className="text-[13px] font-semibold leading-snug text-foreground">
                      {getLocalizedCircularTitle(c.code, c.title, lang)}
                    </p>
                    <p className="text-[12px] leading-relaxed text-muted-foreground">
                      {c.summary[lang]}
                    </p>
                    <span className="text-[11px] tabular-nums text-muted-foreground/85">
                      {GUIDE_STRINGS[lang].effectivePrefix} {formatDisplayDate(c.effectiveDate)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border/50 pt-2">
                    <button
                      type="button"
                      onClick={() => setViewingCircular(c)}
                      className="min-h-[32px] rounded-[var(--radius-control)] border border-border bg-card/80 px-2.5 text-[12px] font-medium text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98]"
                    >
                      {CIRCULAR_ACTION_LABELS[lang].viewCircular}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void submitQuery(c.query[lang])}
                      className="min-h-[32px] rounded-[var(--radius-control)] px-2.5 text-[12px] font-medium text-brand transition-[background-color,transform] duration-150 hover:bg-brand-muted/70 active:scale-[0.98] disabled:opacity-50"
                    >
                      {c.status === "superseded"
                        ? CIRCULAR_ACTION_LABELS[lang].compareWithActive
                        : CIRCULAR_ACTION_LABELS[lang].askAboutThis}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* F2: Circular detail modal */}
            <Dialog.Root
              open={viewingCircular !== null}
              onOpenChange={(open) => {
                if (!open) setViewingCircular(null);
              }}
            >
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-background/50 backdrop-blur-md" />
                <Dialog.Content className="cv-glass fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-composer)] border border-border p-5 text-foreground shadow-[var(--shadow-floating)] focus:outline-none">
                  {viewingCircular && (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-mono text-[12px] font-medium text-brand">
                          {viewingCircular.code}
                        </code>
                        <button
                          type="button"
                          onClick={() => setViewingCircular(null)}
                          aria-label="Close circular details"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <Dialog.Title className="mt-2 text-[17px] font-semibold text-foreground">
                        {getLocalizedCircularTitle(viewingCircular.code, viewingCircular.title, lang)}
                      </Dialog.Title>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                        <DocStatusBadge
                          status={viewingCircular.status}
                          label={viewingCircular.status === "active" ? t.activeLabel : t.supersededLabel}
                        />
                        <span className="tabular-nums">
                          {GUIDE_STRINGS[lang].effectivePrefix} {formatDisplayDate(viewingCircular.effectiveDate)}
                        </span>
                        <span className="rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[11px]">
                          {CIRCULAR_ACTION_LABELS[lang].demoData}
                        </span>
                      </div>
                      <Dialog.Description className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
                        {viewingCircular.summary[lang]}
                      </Dialog.Description>
                      <div className="mt-5 flex items-center justify-end gap-2 border-t border-border/60 pt-3.5">
                        <button
                          type="button"
                          onClick={() => setViewingCircular(null)}
                          className="min-h-[36px] rounded-[var(--radius-control)] border border-border bg-card px-3 text-[13px] font-medium text-foreground hover:bg-muted"
                        >
                          {CIRCULAR_ACTION_LABELS[lang].close}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const q = viewingCircular.query[lang];
                            setViewingCircular(null);
                            void submitQuery(q);
                          }}
                          className="min-h-[36px] rounded-[var(--radius-control)] bg-brand px-3.5 text-[13px] font-semibold text-brand-foreground hover:bg-brand-hover"
                        >
                          {viewingCircular.status === "superseded"
                            ? CIRCULAR_ACTION_LABELS[lang].compareWithActive
                            : CIRCULAR_ACTION_LABELS[lang].askAboutThis}
                        </button>
                      </div>
                    </>
                  )}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </section>

          {/* How we verify strip */}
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

            <HoldClearButton
              label={t.clearHistory}
              onConfirm={handleClearHistory}
            />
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
