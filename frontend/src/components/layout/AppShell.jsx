import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import {
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  ShoppingBasket,
} from 'lucide-react'
import { useAuth } from '../../auth/useAuth'
import { useToast } from '../ui/useToast'
import { Logo, LogoMark } from '../ui/Logo'
import { buttonClasses } from '../ui/buttonStyles'
import { initials } from '../../lib/format'
import { strings } from '../../lib/strings'

const navItems = [
  { to: '/', end: true, label: strings.nav.dashboard, icon: LayoutDashboard },
  { to: '/products', end: false, label: strings.nav.products, icon: Package },
]

function ShopAvatar({ name, className }) {
  return (
    <span
      className={clsx(
        'grid shrink-0 place-items-center rounded-full border border-accent/25 bg-accent/10 font-display font-semibold text-accent',
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

function SidebarLink({ to, end, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors',
          isActive
            ? 'bg-accent/10 text-cream'
            : 'text-muted hover:bg-raised/70 hover:text-cream',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={clsx(
              'h-[18px] w-[18px] transition-colors',
              isActive ? 'text-accent' : 'text-faint group-hover:text-muted',
            )}
            aria-hidden="true"
          />
          {label}
          {isActive ? (
            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          ) : null}
        </>
      )}
    </NavLink>
  )
}

function DesktopSidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { push } = useToast()
  const [signingOut, setSigningOut] = useState(false)

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    await logout()
    push({
      title: strings.nav.signedOutTitle,
      description: strings.nav.signedOutDescription,
      tone: 'info',
    })
    navigate('/login', { replace: true })
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-line bg-canvas-soft/95 px-4 pb-5 pt-7 lg:flex">
      <div className="woven-strip absolute inset-x-0 top-0 h-1 opacity-80" aria-hidden="true" />

      <div className="px-2">
        <Link to="/" className="inline-flex" aria-label={strings.app.homeLink}>
          <Logo showTag />
        </Link>
      </div>

      <nav className="mt-10 space-y-1" aria-label={strings.nav.main}>
        {navItems.map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
      </nav>

      <Link
        to="/products?new=1"
        className={buttonClasses({ className: 'mt-6 w-full', size: 'md' })}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {strings.nav.addProduct}
      </Link>

      <div className="mt-auto">
        <div className="rounded-[24px] border border-line bg-panel p-3.5">
          <div className="flex items-center gap-3">
            <ShopAvatar name={user?.shop_name} className="h-10 w-10 text-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-cream">{user?.shop_name}</p>
              <p className="truncate text-[11px] text-faint">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border-t border-line/80 px-2 pt-3 text-xs font-medium text-muted transition-colors hover:text-cream disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? strings.nav.signingOut : strings.nav.signOut}
          </button>
        </div>
        <p className="mt-3 px-1 text-[10px] leading-relaxed text-faint">
          {strings.app.name} · {strings.app.version}
        </p>
      </div>
    </aside>
  )
}

function MobileTopbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { push } = useToast()
  const [signingOut, setSigningOut] = useState(false)

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    await logout()
    push({ title: strings.nav.signedOutTitle, tone: 'info' })
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/90 backdrop-blur-xl lg:hidden">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5"
          aria-label={strings.nav.dashboard}
        >
          <LogoMark className="h-8 w-8" />
          <span className="font-display text-[17px] font-semibold tracking-[-0.03em] text-cream">
            ShopCatalog
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <div className="flex max-w-[150px] items-center gap-2 rounded-full border border-line bg-panel/80 py-1 pl-1 pr-3">
            <ShopAvatar name={user?.shop_name} className="h-7 w-7 text-[10px]" />
            <span className="truncate text-[11px] font-medium text-muted">
              {user?.shop_name}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="grid h-10 w-10 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream disabled:opacity-50"
            aria-label={strings.nav.signOut}
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  )
}

function MobileBottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas-soft/95 backdrop-blur-xl lg:hidden"
      aria-label={strings.nav.main}
    >
      <div className="safe-bottom mx-auto grid max-w-md grid-cols-3 items-end px-2 pt-1.5">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            clsx(
              'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium transition-colors',
              isActive ? 'text-accent' : 'text-faint hover:text-muted',
            )
          }
        >
          <LayoutDashboard className="h-[21px] w-[21px]" aria-hidden="true" />
          {strings.nav.dashboard}
        </NavLink>

        <Link
          to="/products?new=1"
          className="flex flex-col items-center justify-end gap-1 pb-0.5 text-[10px] font-semibold text-accent"
        >
          <span className="grid h-12 w-12 -translate-y-2.5 place-items-center rounded-full bg-accent text-[#22160a] shadow-[0_10px_28px_-8px_rgba(240,182,74,0.7)] transition-transform active:scale-95">
            <Plus className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
          </span>
          {strings.nav.add}
        </Link>

        <NavLink
          to="/products"
          className={({ isActive }) =>
            clsx(
              'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium transition-colors',
              isActive ? 'text-accent' : 'text-faint hover:text-muted',
            )
          }
        >
          <ShoppingBasket className="h-[21px] w-[21px]" aria-hidden="true" />
          {strings.nav.products}
        </NavLink>
      </div>
    </nav>
  )
}

export function AppShell() {
  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#22160a]"
      >
        {strings.app.skipToContent}
      </a>

      <DesktopSidebar />

      <div className="lg:pl-[272px]">
        <MobileTopbar />
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1180px] px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:px-10 lg:pb-14 lg:pt-10"
        >
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />
    </div>
  )
}
