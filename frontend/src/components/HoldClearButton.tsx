import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface HoldClearButtonProps {
  label: string;
  onConfirm: () => void;
  durationMs?: number;
  className?: string;
}

/**
 * Destructive press-and-hold button (~1.5s) with a smooth left-to-right red fill.
 * Supports mouse & touch via pointer events. Releasing early cancels and resets.
 */
export function HoldClearButton({
  label,
  onConfirm,
  durationMs = 1500,
  className,
}: HoldClearButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const confirmedRef = useRef(false);

  const stopHold = (reset = true) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startRef.current = null;
    setHolding(false);
    if (reset) setProgress(0);
  };

  useEffect(() => {
    return () => stopHold(false);
  }, []);

  const handlePointerDown = () => {
    confirmedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      if (startRef.current === null) return;
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        confirmedRef.current = true;
        stopHold(true);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerUpOrLeave = () => {
    if (!confirmedRef.current) {
      stopHold(true);
    }
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUpOrLeave}
      onPointerLeave={handlePointerUpOrLeave}
      onPointerCancel={handlePointerUpOrLeave}
      aria-label={label}
      title={`${label} (hold 1.5s)`}
      className={cn(
        "relative inline-flex min-h-[34px] select-none items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-md border border-status-superseded-border px-2.5 py-1 text-[12px] font-medium",
        "touch-none transition-colors duration-150 hover:bg-status-superseded-bg/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        progress > 0.35 ? "text-white border-red-500" : "text-status-superseded",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-red-600/85 transition-[width] duration-75 ease-linear"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
      <Trash2 className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="relative z-10 inline-grid place-items-center">
        <span className="invisible col-start-1 row-start-1" aria-hidden="true">
          {label}
        </span>
        <span className="col-start-1 row-start-1 tabular-nums">
          {holding ? `${Math.round(progress * 100)}%` : label}
        </span>
      </span>
    </button>
  );
}
