import { AlertCircle, Info } from 'lucide-react'

export function FormAlert({ children, tone = 'error' }) {
  if (!children) return null
  const Icon = tone === 'info' ? Info : AlertCircle
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'flex items-start gap-2.5 rounded-2xl border border-coral/25 bg-coral/[0.07] px-4 py-3 text-sm leading-relaxed text-coral'
          : 'flex items-start gap-2.5 rounded-2xl border border-accent/25 bg-accent/[0.07] px-4 py-3 text-sm leading-relaxed text-accent'
      }
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}
