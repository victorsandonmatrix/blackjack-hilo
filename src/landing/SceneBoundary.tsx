'use client';

import { Component } from 'react';
import type { ReactNode } from 'react';

/** Si WebGL no está disponible o falla, muestra el abanico en CSS. */
export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
