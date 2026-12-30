import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-brand-hover disabled:bg-muted disabled:text-muted-foreground disabled:border disabled:border-border",
  secondary:
    "bg-secondary text-secondary-foreground border border-border hover:bg-accent disabled:opacity-50",
  outline:
    "border border-border bg-card text-foreground hover:bg-muted disabled:opacity-50",
  ghost:
    "text-muted-foreground hover:bg-muted/70 hover:text-foreground disabled:opacity-50",
  destructive:
    "bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] rounded-[var(--radius-control)] px-3 text-[13px] font-medium",
  md: "min-h-[44px] rounded-[var(--radius-control)] px-4 text-[13px] font-semibold",
  lg: "min-h-[48px] rounded-[var(--radius-control)] px-5 text-[15px] font-semibold",
  icon: "h-11 w-11 shrink-0 rounded-[var(--radius-control)]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap",
          "transition-[background-color,color,opacity,border-color,transform] duration-150 ease-[var(--ease-out)]",
          "active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
