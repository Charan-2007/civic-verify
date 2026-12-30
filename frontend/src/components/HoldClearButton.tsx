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
 * Destructive press-and-hold button (~1.5s) with a zero-lag left-to-right red fill.
 * Both the visual fill and percentage text are driven frame-for-frame from the same
 * requestAnimationFrame progress value (no competing CSS width transition).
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
    setProgress(0);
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

  const pct = progress * 100;
  const displayPct = Math.round(pct);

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
        "relative inline-flex min-h-[34px] select-none items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-md border px-2.5 py-1 text-[12px] font-medium",
        "touch-none transition-colors duration-150 hover:bg-status-superseded-bg/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        holding ? "border-red-500" : "border-status-superseded-border",
        className,
      )}
    >
      {/* Solid red fill — zero CSS transition so it stays 1:1 with displayPct */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-red-600/90"
        style={{ width: `${pct}%` }}
      />

      {/* Base layer (visible over uncovered button background) */}
      <span className="relative z-10 inline-flex items-center gap-1.5 text-status-superseded">
        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="inline-grid place-items-center">
          <span className="invisible col-start-1 row-start-1" aria-hidden="true">
            {label}
          </span>
          <span className="col-start-1 row-start-1 tabular-nums">
            {holding ? `${displayPct}%` : label}
          </span>
        </span>
      </span>

      {/* Crisp white overlay clipped precisely to the filled width */}
      {pct > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-white"
          style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="inline-grid place-items-center">
            <span className="invisible col-start-1 row-start-1" aria-hidden="true">
              {label}
            </span>
            <span className="col-start-1 row-start-1 tabular-nums">
              {holding ? `${displayPct}%` : label}
            </span>
          </span>
        </span>
      )}
    </button>
  );
}
