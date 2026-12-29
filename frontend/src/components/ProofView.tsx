import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  GitBranch,
  HelpCircle,
  Quote,
  ShieldCheck,
} from "lucide-react";
import { fetchEvalMetrics } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { EvalMetrics, QueryStatus } from "@/types/api";

interface ProofViewProps {
  onNavigateAsk: () => void;
}

interface SampleBenchmarkCase {
  id: string;
  query: string;
  domain: string;
  expectedStatus: QueryStatus;
  quoteVerified: string;
  passed: boolean;
}

const PILLARS = [
  {
    title: "Amendment-aware retrieval",
    description:
      "Every search traverses active and superseded circular edges so revised rates (e.g., 2026 Property Tax Circular) are prioritized over older 2025 clauses.",
    icon: GitBranch,
  },
  {
    title: "Deterministic substring quote check",
    description:
      "Displayed verbatim quotes must exist character-for-character inside the indexed PDF clause text. Any paraphrased or drifted quote is dropped before rendering.",
    icon: Quote,
  },
  {
    title: "Strict refusal on missing evidence",
    description:
      "Out-of-scope questions (weather, passport renewal, unindexed rules) return Insufficient Evidence instead of guessing from pretraining knowledge.",
    icon: ShieldCheck,
  },
] as const;

const SAMPLE_CASES: SampleBenchmarkCase[] = [
  {
    id: "Q-04",
    query: "What is the residential borewell permit fee and deposit?",
    domain: "Water & Borewell",
    expectedStatus: "verified",
    quoteVerified: "Exact match (p.1)",
    passed: true,
  },
  {
    id: "Q-11",
    query: "What is the current property tax early-bird rebate for 2026?",
    domain: "Property Tax",
    expectedStatus: "amended",
    quoteVerified: "2026 + 2025 pair",
    passed: true,
  },
  {
    id: "Q-19",
    query: "When is rainwater harvesting mandatory for new buildings?",
    domain: "Water & Borewell",
    expectedStatus: "verified",
    quoteVerified: "Exact match (p.2)",
    passed: true,
  },
  {
    id: "Q-27",
    query: "Did the late payment penalty drop from 2% to 1.5% per month?",
    domain: "Property Tax",
    expectedStatus: "amended",
    quoteVerified: "Exact match (p.1)",
    passed: true,
  },
  {
    id: "Q-43",
    query: "How do I renew my international passport or check weather?",
    domain: "Out of Scope",
    expectedStatus: "insufficient_evidence",
    quoteVerified: "Abstained safely",
    passed: true,
  },
];

const STATUS_STYLE: Record<
  QueryStatus,
  { label: string; icon: typeof CheckCircle2; className: string }
> = {
  verified: {
    label: "Verified",
    icon: CheckCircle2,
    className:
      "border-status-verified-border bg-status-verified-bg text-status-verified",
  },
  amended: {
    label: "Amended",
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
};

function formatUpdatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ProofView({ onNavigateAsk }: ProofViewProps) {
  const [metrics, setMetrics] = useState<EvalMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchEvalMetrics()
      .then((data) => {
        if (!cancelled) setMetrics(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load evaluation metrics.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = metrics
    ? [
        {
          label: "Top-3 Retrieval",
          value: metrics.top3_retrieval,
          note: "Correct source clause retrieved in the top 3 matches.",
          icon: FileSearch,
        },
        {
          label: "Claim Faithfulness",
          value: metrics.claim_faithfulness,
          note: "Generated statements directly supported by cited text.",
          icon: CheckCircle2,
        },
        {
          label: "Exact Quote Match",
          value: metrics.exact_quote_match,
          note: "Displayed quotes verified as exact substrings of the PDF.",
          icon: Quote,
        },
      ]
    : [];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-3 py-6 sm:px-6 sm:py-9">
      {/* Top back link + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onNavigateAsk}
            className={cn(
              "inline-flex w-fit items-center gap-1 rounded-md text-xs font-medium text-muted-foreground",
              "transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Ask</span>
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Verification Benchmark
          </h1>
          <p className="text-sm text-muted-foreground">
            Accuracy across active circulars, amendments, and refusals.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateAsk}
          className={cn(
            "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground",
            "transition-transform duration-150 hover:opacity-90 active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <span>Try Live Query</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-status-superseded-border bg-status-superseded-bg p-4 text-xs text-status-superseded"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* 3 KPI Cards with thin progress bars */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5">
              <div className="cv-skeleton h-4 w-28 rounded bg-muted" />
              <div className="cv-skeleton mt-4 h-9 w-24 rounded bg-muted" />
              <div className="cv-skeleton mt-3 h-1.5 w-full rounded-full bg-muted" />
              <div className="cv-skeleton mt-3 h-3 w-full rounded bg-muted/70" />
            </div>
          ))}
        </div>
      ) : (
        metrics && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {cards.map((card, i) => {
                const Icon = card.icon;
                const clamped = Math.max(0, Math.min(100, card.value)) / 100;
                return (
                  <div
                    key={card.label}
                    className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {card.label}
                      </span>
                      <Icon
                        className="h-4 w-4 shrink-0 text-status-verified"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                      {card.value.toFixed(1)}%
                    </div>
                    <div
                      className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      aria-hidden="true"
                    >
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: clamped }}
                        transition={{
                          duration: 0.45,
                          delay: i * 0.06,
                          ease: [0.23, 1, 0.32, 1],
                        }}
                        style={{ transformOrigin: "left" }}
                        className="h-full w-full rounded-full bg-status-verified"
                      />
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                      {card.note}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Methodology & Trust Breakdown */}
            <section className="rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
                <h2 className="text-sm font-semibold text-foreground">
                  Methodology &amp; Trust Breakdown
                </h2>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  Evaluated on {metrics.total_questions} questions · {formatUpdatedAt(metrics.updated_at)}
                </span>
              </div>

              <div className="divide-y divide-border">
                {PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="flex items-start gap-3.5 px-4 py-3.5 sm:px-5"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-status-verified">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs font-semibold text-foreground sm:text-sm">
                          {pillar.title}
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Sample benchmark test-case table */}
            <section className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Sample Evaluation Cases
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Seeded sample breakdown illustrating how the {metrics.total_questions}-question score is audited.
                  </p>
                </div>
                <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Sample Data
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-2.5 sm:px-5">Case</th>
                      <th className="px-4 py-2.5">Query</th>
                      <th className="px-4 py-2.5">Expected</th>
                      <th className="px-4 py-2.5">Quote Audit</th>
                      <th className="px-4 py-2.5 text-right sm:px-5">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {SAMPLE_CASES.map((row) => {
                      const st = STATUS_STYLE[row.expectedStatus];
                      const StIcon = st.icon;
                      return (
                        <tr
                          key={row.id}
                          className="transition-colors hover:bg-muted/25"
                        >
                          <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground sm:px-5">
                            {row.id}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-foreground">
                              {row.query}
                            </div>
                            <div className="mt-0.5 text-[11px] text-muted-foreground">
                              {row.domain}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                st.className,
                              )}
                            >
                              <StIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {st.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {row.quoteVerified}
                          </td>
                          <td className="px-4 py-3 text-right sm:px-5">
                            <span className="inline-flex items-center gap-1 rounded-md border border-status-verified-border bg-status-verified-bg px-2 py-0.5 text-[11px] font-semibold text-status-verified">
                              {row.passed ? "Pass" : "Fail"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
