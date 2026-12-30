import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("CivicVerify UI ErrorBoundary:", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background p-6 text-foreground">
        <div className="w-full max-w-md rounded-[var(--radius-card)] border border-border bg-card p-6 text-center shadow-[var(--shadow-floating)]">
          <h1 className="text-[20px] font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-[14px] text-muted-foreground">
            CivicVerify hit an unexpected error. Reload to return to a clean session.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-[var(--radius-control)] border border-border bg-muted/50 px-3 py-2 font-mono text-[12px] text-muted-foreground">
              {this.state.message}
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-hover"
          >
            Reload CivicVerify
          </button>
        </div>
      </div>
    );
  }
}
