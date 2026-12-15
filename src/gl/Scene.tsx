import { Component, Suspense, type ReactNode } from 'react'

// Keep navigation and contact links usable if WebGL or a GLB fails to load.
export default class Scene extends Component<{ children: ReactNode; fallback?: ReactNode; onError?: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError?.() }

  render() {
    const { children, fallback = null } = this.props
    return this.state.failed ? fallback : <Suspense fallback={fallback}>{children}</Suspense>
  }
}
