import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("relative p-3", className)}
      classNames={{
        months: "flex flex-col gap-3",
        month: "flex flex-col gap-3",
        month_caption: "flex h-8 items-center justify-center px-9",
        caption_label: "text-sm font-semibold tracking-tight text-foreground",
        nav: "pointer-events-none absolute inset-x-3 top-3 z-10 flex h-8 items-center justify-between",
        button_previous: cn(
          "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground",
          "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.96]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        ),
        button_next: cn(
          "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground",
          "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.96]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        ),
        month_grid: "w-full border-collapse",
        weekdays: "grid grid-cols-7",
        weekday:
          "flex h-8 w-9 items-center justify-center text-[11px] font-medium text-muted-foreground",
        week: "mt-1 grid grid-cols-7",
        day: "relative flex h-9 w-9 items-center justify-center p-0 text-center text-xs tabular-nums",
        day_button: cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-lg font-medium text-foreground",
          "transition-colors hover:bg-accent hover:text-accent-foreground active:scale-[0.96]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        ),
        selected:
          "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground",
        today:
          "[&>button]:border [&>button]:border-status-verified-border [&>button]:text-status-verified",
        outside: "[&>button]:text-muted-foreground/45",
        disabled: "[&>button]:pointer-events-none [&>button]:opacity-35",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ),
      }}
      {...props}
    />
  );
}
