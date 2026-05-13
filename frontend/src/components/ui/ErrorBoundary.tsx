"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="p-6 h-full flex flex-col items-center justify-center bg-[var(--bg-root)] text-center">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">System Rendering Error</h2>
          <p className="text-[var(--text-secondary)] mb-6 max-w-md">
            The user interface encountered an unexpected runtime exception.
          </p>
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded p-4 text-left w-full max-w-2xl mb-6 overflow-auto">
            <code className="text-sm text-red-400 font-mono">
              {this.state.error?.message || "Unknown Error"}
            </code>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
          >
            <RefreshCw size={16} /> Reload Interface
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
