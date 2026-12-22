import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** A change of this value (e.g. the current path) clears the error */
  resetKey?: string
}
type State = { failed: boolean; resetKey?: string }

/** Keeps the rest of the app usable when one page crashes. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="flex min-h-[320px] flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-base font-semibold text-slate-800">This page could not be shown</p>
        <p className="max-w-sm text-sm text-slate-500">
          Reload the page. If it happens again, contact your administrator.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-9 rounded-lg bg-[#043793] px-4 text-sm font-medium text-white"
        >
          Reload
        </button>
      </div>
    )
  }
}
