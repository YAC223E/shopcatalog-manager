import { LoaderCircle } from 'lucide-react'
import clsx from 'clsx'
import { LogoMark } from './Logo'
import { strings } from '../../lib/strings'

export function Spinner({ className }) {
  return (
    <LoaderCircle
      className={clsx('h-5 w-5 animate-spin text-accent', className)}
      aria-hidden="true"
    />
  )
}

export function FullPageLoader({ label = strings.ui.fullPageLoader }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-6">
      <div className="flex flex-col items-center text-center" role="status">
        <LogoMark className="h-12 w-12" />
        <LoaderCircle className="mt-6 h-5 w-5 animate-spin text-accent" aria-hidden="true" />
        <p className="mt-3 text-sm text-muted">{label}</p>
      </div>
    </div>
  )
}
