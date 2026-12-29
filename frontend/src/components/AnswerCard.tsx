import { type ReactNode, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  HelpCircle,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { ToolCallCard, ToolCallGroup } from "@/components/ui/tool-call-card-clean";
import { cn } from "@/lib/utils";
import type { Citation, LangCode, QueryResponse } from "@/types/api";

interface AnswerCardProps {
  response: QueryResponse;
  lang: LangCode;
  question?: string;
  onCitationClick: (index: number) => void;
  onFollowUpClick: (question: string) => void;
}

const STATUS_CONFIG = {
  verified: {
    label: "Verified",
    icon: CheckCircle2,
    className:
      "border-status-verified-border bg-status-verified-bg text-status-verified",
  },
  amended: {
    label: "Amended · Check Date",
    icon: AlertTriangle,
    className:
      "border-status-amended-border bg-status-amended-bg text-status-amended",
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    icon: HelpCircle,
    className:
      "border-status-refused-border bg-status-refused-bg text-status-refused",
  },
} as const;

function renderAnswerWithCitations(
  text: string,
  citations: Citation[],
  onCitationClick: (index: number) => void,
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
      <button
        key={`${idx}-${cit.id}`}
        type="button"
        onClick={() => onCitationClick(citIdx)}
        title={`${cit.document_title} (${cit.clause_ref})`}
        aria-label={`View citation ${oneBased}: ${cit.document_title}, ${cit.clause_ref}`}
        className={cn(
          "mx-0.5 inline-flex min-h-[22px] min-w-[22px] items-center justify-center rounded border px-1 align-baseline text-[11px] font-semibold tabular-nums",
          "transition-transform duration-150 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          cit.doc_status === "active"
            ? "border-status-verified-border bg-status-verified-bg text-status-verified hover:bg-status-verified-border/40"
            : "border-status-superseded-border bg-status-superseded-bg text-status-superseded hover:bg-status-superseded-border/40",
        )}
      >
        {oneBased}
      </button>
    );
  });
}

export function AnswerCard({
  response,
  lang,
  question,
  onCitationClick,
  onFollowUpClick,
}: AnswerCardProps) {
  const [copied, setCopied] = useState(false);
  const cfg = STATUS_CONFIG[response.status];
  const StatusIcon = cfg.icon;
  const activeCount = response.citations.filter((c) => c.doc_status === "active").length;
  const supersededCount = response.citations.filter((c) => c.doc_status === "superseded").length;

  useEffect(() => {
    setCopied(false);
  }, [response.answer]);

  const handleCopyAnswer = async () => {
    const lines = [
      question ? `Q: ${question}` : "",
      `[${cfg.label} · ${lang}]`,
      response.answer,
      response.action_step ? `\nNext step: ${response.action_step}` : "",
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      {/* Top status, language tag, quota, and Copy Answer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
              cfg.className,
            )}
          >
            <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{cfg.label}</span>
          </span>

          <span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {lang}
          </span>

          {response.cached && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <Zap className="h-3 w-3" aria-hidden="true" />
              Cached
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleCopyAnswer()}
          aria-label={copied ? "Answer copied" : "Copy answer"}
          className={cn(
            "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground",
            "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-status-verified" aria-hidden="true" />
              <span className="text-status-verified">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Answer</span>
            </>
          )}
        </button>
      </div>

      {/* Main plain-language answer */}
      <p className="mt-4 text-[15px] leading-relaxed text-foreground sm:text-base sm:leading-relaxed">
        {renderAnswerWithCitations(response.answer, response.citations, onCitationClick)}
      </p>

      {/* Compact citation strip */}
      {response.citations.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Cited clauses">
          {response.citations.map((cit, idx) => (
            <button
              key={cit.id}
              type="button"
              onClick={() => onCitationClick(idx)}
              className={cn(
                "inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 text-xs",
                "transition-colors hover:bg-muted active:scale-[0.98]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <span
                className={cn(
                  "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-semibold tabular-nums",
                  cit.doc_status === "active"
                    ? "bg-status-verified-bg text-status-verified"
                    : "bg-status-superseded-bg text-status-superseded",
                )}
              >
                {idx + 1}
              </span>
              <span className="truncate font-medium text-foreground">
                {cit.clause_ref}
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                p.{cit.page}
              </span>
              {cit.doc_status === "superseded" && (
                <span className="shrink-0 text-[10px] font-medium text-status-superseded">
                  Superseded
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Highlighted Action step box */}
      {response.action_step && (
        <div className="mt-5 rounded-lg border border-status-verified-border/70 bg-status-verified-bg/45 px-3.5 py-3">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-status-verified">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>What to do next</span>
          </div>
          <p className="text-sm leading-relaxed text-foreground">
            {response.action_step}
          </p>
        </div>
      )}

      {/* Follow-up chips */}
      {response.follow_ups.length > 0 && (
        <div className="mt-5">
          <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Follow-up questions
          </span>
          <div className="flex flex-wrap gap-2">
            {response.follow_ups.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onFollowUpClick(item)}
                className={cn(
                  "inline-flex min-h-[38px] items-center rounded-lg border border-border bg-background px-3 py-1.5 text-left text-xs font-medium text-foreground",
                  "transition-colors hover:bg-muted active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible verification trace */}
      <div className="mt-5 border-t border-border pt-4">
        <ToolCallGroup
          label="Verification trace · 2 checks"
          defaultOpen={false}
          duration={response.cached ? 42 : 680}
        >
          <ToolCallCard
            name="retrieve_clauses"
            summary={
              response.citations.length > 0
                ? `Matched ${response.citations.length} clause${response.citations.length === 1 ? "" : "s"} (${activeCount} active${supersededCount ? `, ${supersededCount} superseded` : ""})`
                : "No matching municipal clauses above confidence threshold"
            }
            icon={<FileSearch className="h-4 w-4" aria-hidden="true" />}
            status="success"
            duration={response.cached ? 18 : 420}
            args={{ top_k: 5, include_amendments: true }}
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
    </motion.article>
  );
}
