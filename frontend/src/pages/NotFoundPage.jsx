import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { buttonClasses } from '../components/ui/buttonStyles'
import { Logo } from '../components/ui/Logo'
import { strings } from '../lib/strings'
import { usePageTitle } from '../hooks/usePageTitle'

const copy = strings.notFound

export function NotFoundPage() {
  usePageTitle(copy.pageTitle)
  const { isAuthenticated } = useAuth()

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-6 py-14">
      <div className="woven-strip absolute inset-x-0 top-0 h-1.5 opacity-90" />
      <div className="relative w-full max-w-md text-center">
        <Link to="/" className="inline-flex" aria-label={strings.app.homeLink}>
          <Logo />
        </Link>
        <p className="mt-14 font-display text-[92px] leading-none tracking-[-0.06em] text-accent">
          404
        </p>
        <h1 className="mt-4 text-3xl">{copy.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {copy.description}
        </p>
        <Link
          to={isAuthenticated ? '/' : '/login'}
          className={buttonClasses({ className: 'mt-8' })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isAuthenticated ? copy.backDashboard : copy.backSignIn}
        </Link>
      </div>
    </main>
  )
}
