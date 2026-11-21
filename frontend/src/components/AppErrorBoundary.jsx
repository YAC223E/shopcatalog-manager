import { Component } from 'react'
import { Logo } from './ui/Logo'
import { Button } from './ui/Button'
import { strings } from '../lib/strings'

/**
 * Last-resort UI for unexpected render errors. Query and API failures are
 * handled inline; this catches programming errors that would blank the app.
 */
export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Keep a useful breadcrumb in the browser console for local debugging.
    console.error('Unexpected UI error', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="grid min-h-dvh place-items-center px-6 py-14">
        <div className="w-full max-w-md text-center">
          <Logo className="justify-center" />
          <h1 className="mt-12 text-3xl">{strings.ui.errorBoundaryTitle}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {strings.ui.errorBoundaryDescription}
          </p>
          <Button className="mt-8" onClick={() => window.location.reload()}>
            {strings.ui.reload}
          </Button>
        </div>
      </main>
    )
  }
}
