"use client";

import React from "react";

interface GuardProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface GuardState {
  hasError: boolean;
}

export class WebGLGuard extends React.Component<GuardProps, GuardState> {
  state: GuardState = { hasError: false };

  static getDerivedStateFromError(): GuardState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Graceful fallback rendered automatically
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}
