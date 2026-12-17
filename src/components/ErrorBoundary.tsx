import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "Terjadi kendala tak terduga pada tampilan studio.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0C] px-6 text-center text-[#F4F4F5]">
          <div className="max-w-md rounded-2xl border border-white/10 bg-[#121216] p-6 shadow-xl">
            <h1 className="font-ui-display text-lg font-bold text-white">
              Studio Mengalami Kendala
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-[#eab308]"
            >
              Muat Ulang Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
