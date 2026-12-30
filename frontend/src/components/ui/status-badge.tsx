import { AlertTriangle, CheckCircle2, FileCheck2, FileX2, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocStatus, QueryStatus } from "@/types/api";

interface StatusBadgeProps {
  status: QueryStatus;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

const QUERY_STATUS_META: Record<
  QueryStatus,
  { defaultLabel: string; icon: typeof CheckCircle2; classes: string }
> = {
  verified: {
    defaultLabel: "Verified",
    icon: CheckCircle2,
    classes:
      "border-status-verified-border bg-status-verified-bg text-status-verified",
  },
  amended: {
    defaultLabel: "Amended",
    icon: AlertTriangle,
    classes:
      "border-status-amended-border bg-status-amended-bg text-status-amended",
  },
  insufficient_evidence: {
    defaultLabel: "No Evidence",
    icon: HelpCircle,
    classes:
      "border-status-refused-border bg-status-refused-bg text-status-refused",
  },
};

export function StatusBadge({ status, label, size = "md", className }: StatusBadgeProps) {
  const meta = QUERY_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[13px]",
        meta.classes,
        className,
      )}
    >
      <Icon
        className={cn("shrink-0", size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5")}
        aria-hidden="true"
      />
      <span>{label ?? meta.defaultLabel}</span>
    </span>
  );
}

interface DocStatusBadgeProps {
  status: DocStatus;
  label?: string;
  className?: string;
}

export function DocStatusBadge({ status, label, className }: DocStatusBadgeProps) {
  const active = status === "active";
  const Icon = active ? FileCheck2 : FileX2;

  return (
    <span
      data-doc-status={status}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        active
          ? "border-status-verified-border bg-status-verified-bg text-status-verified"
          : "border-status-superseded-border bg-status-superseded-bg text-status-superseded",
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label ?? (active ? "Active" : "Superseded")}</span>
    </span>
  );
}
