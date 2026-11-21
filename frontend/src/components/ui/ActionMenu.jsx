import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { MoreHorizontal } from 'lucide-react'
import { strings } from '../../lib/strings'

/**
 * A compact three-dot menu rendered in a portal so it is never clipped by a
 * list container. Supports Escape, outside clicks and arrow-key navigation.
 */
export function ActionMenu({ label = strings.products.menu.defaultLabel, items }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const placeMenu = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const width = 208
    const estimatedHeight = Math.min(items.length * 43 + 12, 280)
    const top =
      rect.bottom + 6 + estimatedHeight > window.innerHeight - 12
        ? Math.max(12, rect.top - estimatedHeight - 6)
        : rect.bottom + 6
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12))
    setPosition({ top, left })
  }, [items.length])

  useEffect(() => {
    if (!open) return undefined

    placeMenu()
    const onPointerDown = (event) => {
      if (
        !triggerRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    const onViewportChange = () => setOpen(false)
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open, placeMenu])

  useLayoutEffect(() => {
    if (!open || !menuRef.current) return
    const rect = menuRef.current.getBoundingClientRect()
    if (rect.bottom > window.innerHeight - 12) {
      setPosition((current) => ({
        ...current,
        top: Math.max(12, window.innerHeight - rect.height - 12),
      }))
    }
    menuRef.current.querySelector('[role="menuitem"]')?.focus()
  }, [open])

  const handleMenuKeyDown = (event) => {
    const nodes = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])
    if (nodes.length === 0) return
    const currentIndex = nodes.indexOf(document.activeElement)

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      nodes[(currentIndex + 1) % nodes.length].focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      nodes[(currentIndex - 1 + nodes.length) % nodes.length].focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      nodes[0].focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      nodes[nodes.length - 1].focus()
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
          }
        }}
        className={clsx(
          'grid h-9 w-9 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream',
          open && 'bg-raised text-cream',
        )}
        aria-label={strings.products.menu.open(label)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={strings.products.menu.open(label)}
              onKeyDown={handleMenuKeyDown}
              style={{ top: position.top, left: position.left }}
              className="fixed z-50 w-52 rounded-2xl border border-line-strong bg-raised p-1.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)]"
            >
              {items.map((item, index) => {
                const Icon = item.icon
                const needsDivider = item.danger && index > 0
                return (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false)
                      item.onClick?.()
                    }}
                    className={clsx(
                      'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors md:text-[13px]',
                      needsDivider && 'mt-1 border-t border-line pt-3.5',
                      item.danger
                        ? 'text-coral hover:bg-coral/10'
                        : 'text-cream hover:bg-panel',
                    )}
                  >
                    {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                    {item.label}
                    {item.hint ? (
                      <span className="ml-auto text-[11px] text-faint">{item.hint}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
