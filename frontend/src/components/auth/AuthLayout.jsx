import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Logo } from '../ui/Logo'
import { strings } from '../../lib/strings'

function BasketArcs() {
  return (
    <svg
      viewBox="0 0 900 900"
      className="pointer-events-none absolute -bottom-40 -right-44 h-[760px] w-[760px] opacity-[0.24]"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" strokeLinecap="round">
        <path
          d="M80 870V500c0-232 188-420 420-420s420 188 420 420v370"
          stroke="#F0B64A"
          strokeWidth="2.5"
        />
        <path
          d="M160 870V510c0-188 152-340 340-340s340 152 340 340v360"
          stroke="#B9673F"
          strokeWidth="2.5"
        />
        <path
          d="M240 870V520c0-144 116-260 260-260s260 116 260 260v350"
          stroke="#3D7C61"
          strokeWidth="2.5"
        />
        <path
          d="M320 870V530c0-100 80-180 180-180s180 80 180 180v340"
          stroke="#E9DDC8"
          strokeWidth="1.5"
          opacity="0.7"
        />
      </g>
      <g stroke="#F0B64A" strokeWidth="1.5" opacity="0.4">
        <path d="M80 700h740M110 610h680M170 520h560" />
      </g>
    </svg>
  )
}

export function AuthLayout({ children }) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="woven-strip absolute inset-x-0 top-0 z-10 h-1.5 opacity-90" />

      <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
        {/* Brand story — desktop only, so the mobile form gets the full screen. */}
        <section className="relative hidden overflow-hidden border-r border-line bg-[#100d0a] p-10 lg:flex lg:flex-col xl:p-14">
          <div className="absolute inset-0 bg-[radial-gradient(900px_620px_at_15%_0%,rgba(240,182,74,0.10),transparent_65%)]" />
          <div className="auth-grid absolute inset-0 opacity-70" />
          <BasketArcs />

          <div className="relative z-10">
            <Link to="/" aria-label={strings.app.homeLink} className="inline-flex">
              <Logo showTag />
            </Link>
          </div>

          <div className="relative z-10 my-auto max-w-[560px] py-14">
            <h2 className="text-[clamp(3.2rem,5.4vw,4.6rem)] leading-[0.96] tracking-[-0.045em] text-cream">
              {strings.auth.brand.headline}
            </h2>
            <p className="mt-6 max-w-[43ch] text-[16px] leading-relaxed text-muted">
              {strings.auth.brand.paragraph}
            </p>

            <ul className="mt-9 space-y-3.5">
              {strings.auth.brand.features.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-cream/80">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-accent/25 bg-accent/10 text-accent">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="max-w-[48ch] leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-line/80 pt-5">
            <p className="text-xs text-faint">{strings.auth.brand.footer}</p>
            <p className="text-xs text-faint">{strings.app.version}</p>
          </div>
        </section>

        {/* Form column */}
        <section className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-12 lg:py-8">
          <div className="absolute inset-0 bg-[radial-gradient(700px_480px_at_100%_0%,rgba(240,182,74,0.05),transparent_65%)] lg:hidden" />
          <div className="relative z-10 flex items-center justify-between lg:justify-end">
            <Link to="/" className="lg:hidden" aria-label={strings.app.homeLink}>
              <Logo />
            </Link>
            <p className="hidden text-xs text-faint lg:block">
              {strings.app.yourShopYourData}
            </p>
          </div>

          <main className="relative z-10 flex flex-1 items-center justify-center py-8 sm:py-12">
            <div className="w-full max-w-[420px] animate-fade-up">{children}</div>
          </main>

          <div className="relative z-10 pb-[env(safe-area-inset-bottom)] text-center lg:text-right">
            <p className="text-[11px] text-faint">{strings.app.name}</p>
          </div>
        </section>
      </div>
    </div>
  )
}
