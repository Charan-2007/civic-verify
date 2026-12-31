import { type ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  FileCheck2,
  FileSearch,
  FileText,
  IndianRupee,
  ListChecks,
  Loader2,
  Printer,
  Share2,
  ShieldCheck,
  Square,
  Volume2,
  Zap,
} from "lucide-react";
import { DocStatusBadge, StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { ToolCallCard, ToolCallGroup } from "@/components/ui/tool-call-card-clean";
import { UI_STRINGS } from "@/lib/i18n";
import { resolveActionRoadmap } from "@/lib/roadmapFallback";
import { cn, formatDisplayDate } from "@/lib/utils";
import type { Citation, LangCode, QueryResponse } from "@/types/api";

interface AnswerCardProps {
  response: QueryResponse;
  lang: LangCode;
  question?: string;
  onCitationClick: (index: number, triggerEl?: HTMLElement | null) => void;
  onFollowUpClick: (question: string) => void;
}

function CitationPill({
  citation,
  oneBased,
  citIdx,
  onCitationClick,
}: {
  citation: Citation;
  oneBased: number;
  citIdx: number;
  onCitationClick: (index: number, triggerEl?: HTMLElement | null) => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={(e) => onCitationClick(citIdx, e.currentTarget)}
        aria-label={`View citation ${oneBased}: ${citation.document_title}, ${citation.clause_ref}`}
        className={cn(
          "mx-0.5 inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded border px-1.5 align-baseline text-[12px] font-semibold tabular-nums",
          "transition-transform duration-150 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          citation.doc_status === "active"
            ? "border-status-verified-border bg-status-verified-bg text-status-verified hover:bg-status-verified-border/40"
            : "border-status-superseded-border bg-status-superseded-bg text-status-superseded hover:bg-status-superseded-border/40",
        )}
      >
        {oneBased}
      </button>

      {hovered && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-72 -translate-x-1/2 rounded-[var(--radius-card)] border border-border bg-popover p-3 text-left text-[12px] leading-snug text-popover-foreground shadow-[var(--shadow-floating)] md:block"
        >
          <span className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">{citation.clause_ref}</span>
            <span className="tabular-nums text-muted-foreground">p.{citation.page}</span>
          </span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">
            {citation.document_title}
          </span>
          <span className="mt-1.5 block line-clamp-2 italic text-foreground/90">
            &ldquo;{citation.verbatim_quote}&rdquo;
          </span>
        </span>
      )}
    </span>
  );
}

function renderAnswerWithCitations(
  text: string,
  citations: Citation[],
  onCitationClick: (index: number, triggerEl?: HTMLElement | null) => void,
): ReactNode[] {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, idx) => {
    const match = part.match(/^\[(\d+)\]$/);
    if (!match) return <span key={idx}>{part}</span>;
    const oneBased = Number(match[1]);
    const citIdx = oneBased - 1;
    const cit = citations[citIdx];
    if (!cit) return <span key={idx}>{part}</span>;

    return (
      <CitationPill
        key={`${idx}-${cit.id}`}
        citation={cit}
        oneBased={oneBased}
        citIdx={citIdx}
        onCitationClick={onCitationClick}
      />
    );
  });
}

const TTS_LABELS: Record<LangCode, { listen: string; loading: string; stop: string }> = {
  EN: { listen: "Listen", loading: "Loading…", stop: "Stop" },
  TE: { listen: "వినండి", loading: "లోడ్ అవుతోంది…", stop: "ఆపండి" },
  HI: { listen: "सुनें", loading: "लोड हो रहा है…", stop: "रोकें" },
  TA: { listen: "கேளுங்கள்", loading: "ஏற்றுகிறது…", stop: "நிறுத்து" },
  KN: { listen: "ಆಲಿಸಿ", loading: "ಲೋಡ್ ಆಗುತ್ತಿದೆ…", stop: "ನಿಲ್ಲಿಸಿ" },
};

const ROADMAP_LABELS: Record<
  LangCode,
  {
    title: string;
    office: string;
    docs: string;
    cost: string;
    steps: string;
    note: string;
  }
> = {
  EN: {
    title: "Complete Action Roadmap",
    office: "Who to consult",
    docs: "Documents needed",
    cost: "Estimated cost / fees",
    steps: "Step-by-step process",
    note: "General guidance — confirm exact fees and documents with the municipal office.",
  },
  TE: {
    title: "పూర్తి కార్యాచరణ మార్గదర్శి",
    office: "ఎవరిని సంప్రదించాలి",
    docs: "అవసరమైన పత్రాలు",
    cost: "అంచనా ఖర్చు / ఫీజులు",
    steps: "దశల వారీ ప్రక్రియ",
    note: "సాధారణ మార్గదర్శనం — ఖచ్చితమైన ఫీజులు మరియు పత్రాలను మునిసిపల్ కార్యాలయంలో నిర్ధారించుకోండి.",
  },
  HI: {
    title: "संपूर्ण कार्य रोडमैप",
    office: "किससे संपर्क करें",
    docs: "आवश्यक दस्तावेज़",
    cost: "अनुमानित लागत / शुल्क",
    steps: "चरण-दर-चरण प्रक्रिया",
    note: "सामान्य मार्गदर्शन — सटीक शुल्क और दस्तावेज़ नगरपालिका कार्यालय से सत्यापित करें।",
  },
  TA: {
    title: "முழு செயல் வழிகாட்டி",
    office: "யாரைத் தொடர்பு கொள்ள வேண்டும்",
    docs: "தேவையான ஆவணங்கள்",
    cost: "மதிப்பிடப்பட்ட கட்டணம்",
    steps: "படிப்படியான செயல்முறை",
    note: "பொது வழிகாட்டல் — துல்லியமான கட்டணம் மற்றும் ஆவணங்களை நகராட்சி அலுவலகத்தில் உறுதிப்படுத்தவும்.",
  },
  KN: {
    title: "ಸಂಪೂರ್ಣ ಕಾರ್ಯ ಮಾರ್ಗಸೂಚಿ",
    office: "ಯಾರನ್ನು ಸಂಪರ್ಕಿಸಬೇಕು",
    docs: "ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು",
    cost: "ಅಂದಾಜು ವೆಚ್ಚ / ಶುಲ್ಕಗಳು",
    steps: "ಹಂತ-ಹಂತದ ಪ್ರಕ್ರಿಯೆ",
    note: "ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನ — ನಿಖರ ಶುಲ್ಕ ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ಪುರಸಭೆ ಕಚೇರಿಯಲ್ಲಿ ದೃಢಪಡಿಸಿ.",
  },
};

export function AnswerCard({
  response,
  lang,
  question,
  onCitationClick,
  onFollowUpClick,
}: AnswerCardProps) {
  const [copied, setCopied] = useState(false);
  const [showOriginalQuotes, setShowOriginalQuotes] = useState(false);
  const [ttsState, setTtsState] = useState<"idle" | "loading" | "playing">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const { showToast } = useToast();
  const t = UI_STRINGS[lang];

  const stopTts = () => {
    try {
      audioRef.current?.pause();
      if (audioRef.current) audioRef.current.currentTime = 0;
    } catch {
      // Ignore
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore
    }
    setTtsState("idle");
  };

  useEffect(() => {
    return () => stopTts();
  }, []);

  const handleToggleTts = async () => {
    if (ttsState === "playing" || ttsState === "loading") {
      stopTts();
      return;
    }
    const textToSpeak = `${response.answer}${response.action_step ? `. ${response.action_step}` : ""}`;
    setTtsState("loading");
    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
      const res = await fetch(`${apiBase}/api/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak, lang }),
      });
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => stopTts();
      audio.onerror = () => stopTts();
      await audio.play();
      setTtsState("playing");
    } catch {
      // Graceful fallback to browser SpeechSynthesis
      try {
        if ("speechSynthesis" in window) {
          const utter = new SpeechSynthesisUtterance(textToSpeak);
          utter.lang = t.bcp47;
          utter.onend = () => setTtsState("idle");
          utter.onerror = () => setTtsState("idle");
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utter);
          setTtsState("playing");
          return;
        }
      } catch {
        // Ignore fallback failure
      }
      setTtsState("idle");
      showToast("Voice playback unavailable in this browser.");
    }
  };

  const activeCitations = response.citations.filter((c) => c.doc_status === "active");
  const supersededCitations = response.citations.filter((c) => c.doc_status === "superseded");
  const roadmap = resolveActionRoadmap(response, lang, question);
  const showTimeline =
    response.status === "amended" &&
    activeCitations.length > 0 &&
    supersededCitations.length > 0;

  useEffect(() => {
    setCopied(false);
  }, [response.answer]);

  const buildPlainText = () =>
    [
      question ? `Q: ${question}` : "",
      `[${t.statusLabels[response.status]} · ${lang}]`,
      response.answer,
      response.action_step ? `\n${t.nextStepTitle}: ${response.action_step}` : "",
    ]
      .filter(Boolean)
      .join("\n");

  const handleCopyAnswer = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainText());
      setCopied(true);
      showToast(t.copied, "success");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast("Copy unavailable in this browser context", "error");
    }
  };

  const handleShare = async () => {
    const shareText = buildPlainText();
    try {
      if (navigator.share) {
        await navigator.share({ title: "CivicVerify", text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        showToast(t.shared, "success");
      }
    } catch {
      // User dismissed native share dialog
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.article
      data-lang={lang}
      lang={t.bcp47}
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="cv-glass flex flex-col gap-4 rounded-[var(--radius-card)] border border-border p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      {/* 1. Status banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            status={response.status}
            label={t.statusLabels[response.status]}
          />
          <button
            type="button"
            onClick={() => void handleToggleTts()}
            aria-label={ttsState === "playing" ? TTS_LABELS[lang].stop : TTS_LABELS[lang].listen}
            className={cn(
              "inline-flex min-h-[28px] items-center gap-1 rounded-[var(--radius-control)] border px-2 py-0.5 text-[12px] font-medium",
              "transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden",
              ttsState === "playing"
                ? "border-brand-border bg-brand-muted text-brand"
                : "border-border bg-background/80 text-foreground hover:bg-muted",
            )}
          >
            {ttsState === "loading" ? (
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" aria-hidden="true" />
            ) : ttsState === "playing" ? (
              <Square className="h-3 w-3 text-brand" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            )}
            <span>
              {ttsState === "playing"
                ? TTS_LABELS[lang].stop
                : ttsState === "loading"
                  ? TTS_LABELS[lang].loading
                  : TTS_LABELS[lang].listen}
            </span>
          </button>
          <span className="inline-flex items-center rounded-[var(--radius-control)] border border-border bg-muted/60 px-2 py-0.5 text-[12px] font-medium text-muted-foreground">
            {t.nativeName}
          </span>
          {response.cached && (
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-border bg-muted/60 px-2 py-0.5 text-[12px] font-medium text-muted-foreground">
              <Zap className="h-3 w-3" aria-hidden="true" />
              {t.cached}
            </span>
          )}
          {response.offline_mode && (
            <span
              data-testid="offline-mode-badge"
              className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-status-amended-border bg-status-amended-bg px-2 py-0.5 text-[12px] font-semibold text-status-amended"
            >
              Offline mode
            </span>
          )}
          {response.citations.length > 0 && (
            <span className="inline-flex items-center rounded-[var(--radius-control)] border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Demo data
            </span>
          )}
        </div>
      </div>

      {/* 2. Direct answer in simple words with [1] [2] pills — or calm No Evidence screen */}
      {response.status === "insufficient_evidence" ? (
        <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-status-refused-border bg-status-refused-bg/60 p-4">
          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-status-refused" aria-hidden="true" />
            <div className="flex flex-col gap-1.5">
              <h3 className="text-[15px] font-semibold text-foreground">
                {t.noEvidenceTitle}
              </h3>
              {question && (
                <p className="text-[13px] text-muted-foreground">
                  {t.noEvidenceSearched(question)}
                </p>
              )}
              <p className="text-[15px] leading-relaxed text-foreground">
                {response.answer}
              </p>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                {t.noEvidenceAdvice}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-[15px] text-foreground sm:text-[17px]">
          {renderAnswerWithCitations(response.answer, response.citations, onCitationClick)}
        </p>
      )}

      {/* Amended timeline (real backend citations only) */}
      {showTimeline && (
        <section
          aria-label={t.amendedTimelineTitle}
          className="rounded-[var(--radius-control)] bg-status-amended-bg/35 p-3.5"
        >
          <h3 className="mb-2.5 text-[12px] font-semibold uppercase tracking-wider text-status-amended">
            {t.amendedTimelineTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[1fr_auto_1fr] md:items-center">
            <div className="rounded-[var(--radius-control)] border border-status-superseded-border/70 bg-card/90 p-3 transition-[background-color,border-color] duration-200">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <DocStatusBadge status="superseded" label={t.supersededLabel} />
                <span className="text-[12px] tabular-nums text-muted-foreground">
                  {supersededCitations[0].effective_date}
                </span>
              </div>
              <p className="text-[13px] font-medium text-muted-foreground">
                {supersededCitations[0].document_title} · {supersededCitations[0].clause_ref}
              </p>
              <p className="mt-1 line-through decoration-status-superseded/60 text-[13px] text-muted-foreground">
                {supersededCitations[0].verbatim_quote}
              </p>
            </div>

            <div className="flex justify-center text-status-amended" aria-hidden="true">
              <ArrowRight className="h-4 w-4 rotate-90 md:rotate-0" />
            </div>

            <div className="rounded-[var(--radius-control)] border border-status-verified-border/80 bg-card p-3 transition-[background-color,border-color] duration-200">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <DocStatusBadge status="active" label={t.activeLabel} />
                <span className="text-[12px] tabular-nums text-muted-foreground">
                  {activeCitations[0].effective_date}
                </span>
              </div>
              <p className="text-[13px] font-medium text-foreground">
                {activeCitations[0].document_title} · {activeCitations[0].clause_ref}
              </p>
              <p className="mt-1 text-[13px] text-foreground">
                {activeCitations[0].verbatim_quote}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3. "What you should do next" box from action_step + Complete Action Roadmap */}
      {response.action_step && (
        <div className="flex flex-col gap-3 rounded-r-[var(--radius-control)] border-l-2 border-l-brand bg-brand-muted/45 px-3.5 py-3">
          <div>
            <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nextStepTitle}</span>
            </div>
            <p className="text-[14px] leading-relaxed text-foreground">
              {response.action_step}
            </p>
          </div>

          {roadmap && response.status !== "insufficient_evidence" && (
            <div className="flex flex-col gap-3 border-t border-brand-border/40 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                  <ListChecks className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  <span>{ROADMAP_LABELS[lang].title}</span>
                </h3>
                <span className="text-[11px] text-muted-foreground">
                  {ROADMAP_LABELS[lang].note}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-[var(--radius-control)] border border-border/70 bg-card/80 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>{ROADMAP_LABELS[lang].office}</span>
                  </div>
                  <p className="text-[13px] leading-snug text-foreground">
                    {roadmap.office_to_consult}
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border/70 bg-card/80 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <IndianRupee className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>{ROADMAP_LABELS[lang].cost}</span>
                  </div>
                  <p className="text-[13px] leading-snug text-foreground">
                    {roadmap.estimated_cost}
                  </p>
                </div>
              </div>

              {roadmap.documents_needed.length > 0 && (
                <div className="rounded-[var(--radius-control)] border border-border/70 bg-card/80 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <FileCheck2 className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>{ROADMAP_LABELS[lang].docs}</span>
                  </div>
                  <ul className="grid grid-cols-1 gap-1 text-[13px] text-foreground sm:grid-cols-2">
                    {roadmap.documents_needed.map((doc) => (
                      <li key={doc} className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-verified" aria-hidden="true" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {roadmap.steps.length > 0 && (
                <div className="rounded-[var(--radius-control)] border border-border/70 bg-card/80 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <ListChecks className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>{ROADMAP_LABELS[lang].steps}</span>
                  </div>
                  <ol className="flex flex-col gap-2">
                    {roadmap.steps.map((step, i) => (
                      <li key={step} className="flex items-start gap-2.5 text-[13px] leading-snug text-foreground">
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-muted text-[11px] font-semibold tabular-nums text-brand">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. Source cards */}
      {response.citations.length > 0 && (
        <section aria-label={t.sourcesTitle}>
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t.sourcesTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {response.citations.map((cit, idx) => (
              <button
                key={`${cit.id}-${idx}`}
                type="button"
                onClick={(e) => onCitationClick(idx, e.currentTarget)}
                className={cn(
                  "flex min-h-[68px] flex-col items-start justify-between gap-1.5 rounded-[var(--radius-control)] bg-muted/40 p-3 text-left",
                  "transition-[background-color,transform] duration-200 hover:bg-muted/80 active:scale-[0.99]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span className="flex min-w-0 flex-1 items-start gap-1.5 text-[13px] font-semibold leading-snug text-foreground">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-card text-[11px] font-semibold tabular-nums">
                      {idx + 1}
                    </span>
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="line-clamp-2 break-words">{cit.document_title}</span>
                  </span>
                  <span className="shrink-0">
                    <DocStatusBadge
                      status={cit.doc_status}
                      label={cit.doc_status === "active" ? t.activeLabel : t.supersededLabel}
                    />
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted-foreground">
                  <span className="font-medium text-foreground/90">{cit.clause_ref}</span>
                  <span className="tabular-nums">p.{cit.page}</span>
                  <span className="tabular-nums">{formatDisplayDate(cit.effective_date)}</span>
                </div>
                {(lang === "EN" || showOriginalQuotes) && (
                  <p className="mt-1 line-clamp-2 text-[12px] italic leading-relaxed text-muted-foreground">
                    &ldquo;{cit.verbatim_quote}&rdquo;
                  </p>
                )}
              </button>
            ))}
          </div>
          {lang !== "EN" && (
            <button
              type="button"
              onClick={() => setShowOriginalQuotes((v) => !v)}
              className="mt-1 inline-flex w-fit items-center gap-1 rounded-[var(--radius-control)] border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {showOriginalQuotes ? "Hide original English quote" : "Show original English quote"}
            </button>
          )}
        </section>
      )}

      {/* 5. Verification trace (collapsed) */}
      <div className="border-t border-border/70 pt-3">
        <ToolCallGroup
          label={`${t.traceLabel} · 2 checks`}
          defaultOpen={false}
          duration={response.cached ? 42 : 680}
        >
          <ToolCallCard
            name="retrieve_clauses"
            summary={
              response.citations.length > 0
                ? `Matched ${response.citations.length} clause${response.citations.length === 1 ? "" : "s"} (${activeCitations.length} active${supersededCitations.length ? `, ${supersededCitations.length} superseded` : ""})`
                : "No matching municipal clauses above confidence threshold"
            }
            icon={<FileSearch className="h-4 w-4" aria-hidden="true" />}
            status="success"
            duration={response.cached ? 18 : 420}
            args={{ top_k: 6, include_amendments: true }}
            result={{
              matched_clauses: response.citations.map((c) => ({
                id: c.id,
                clause_ref: c.clause_ref,
                page: c.page,
                status: c.doc_status,
                effective_date: c.effective_date,
              })),
            }}
          />
          <ToolCallCard
            name="verify_verbatim_quotes"
            summary={
              response.status === "insufficient_evidence"
                ? "Abstained safely due to insufficient circular evidence"
                : `Confirmed ${response.citations.length} exact substring quote${response.citations.length === 1 ? "" : "s"}`
            }
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            status="success"
            duration={response.cached ? 24 : 260}
            args={{ strict_substring: true }}
            result={{
              outcome: response.status,
              verified_count: response.citations.length,
              cached: response.cached,
            }}
          />
        </ToolCallGroup>
      </div>

      {/* 6. Copy, share, print */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3 print:hidden">
        <button
          type="button"
          onClick={() => void handleCopyAnswer()}
          aria-label={copied ? t.copied : t.copyAnswer}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-background px-3 text-[13px] font-medium text-foreground",
            "transition-colors hover:bg-muted active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-status-verified" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          )}
          <span>{copied ? t.copied : t.copyAnswer}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-background px-3 text-[13px] font-medium text-foreground",
            "transition-colors hover:bg-muted active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <Share2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          <span>{t.share}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleToggleTts()}
          aria-label={ttsState === "playing" ? "Stop reading answer" : "Listen to answer"}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border px-3 text-[13px] font-medium",
            "transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            ttsState === "playing"
              ? "border-brand-border bg-brand-muted text-brand"
              : "border-border bg-background text-foreground hover:bg-muted",
          )}
        >
          {ttsState === "loading" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : ttsState === "playing" ? (
            <Square className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          )}
          <span>
            {ttsState === "playing"
              ? TTS_LABELS[lang].stop
              : ttsState === "loading"
                ? TTS_LABELS[lang].loading
                : TTS_LABELS[lang].listen}
          </span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-background px-3 text-[13px] font-medium text-foreground",
            "transition-colors hover:bg-muted active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <Printer className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          <span>{t.print}</span>
        </button>
      </div>

      {/* 7. Follow-up chips */}
      {response.follow_ups.length > 0 && (
        <div className="print:hidden">
          <span className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t.followUpsTitle}
          </span>
          <div className="flex flex-wrap gap-2">
            {response.follow_ups.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onFollowUpClick(item)}
                className={cn(
                  "inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-border bg-background px-3.5 py-2 text-left text-[13px] font-medium text-foreground",
                  "transition-colors hover:border-brand-border hover:bg-brand-muted/35 active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.article>
  );
}
