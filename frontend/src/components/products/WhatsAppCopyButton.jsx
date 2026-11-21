import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import clsx from 'clsx'
import { copyText } from '../../lib/clipboard'
import { buildWhatsAppMessage } from '../../lib/whatsapp'
import { strings } from '../../lib/strings'
import { useToast } from '../ui/useToast'

const copy = strings.products.whatsapp

export function WhatsAppCopyButton({ product, className }) {
  const { push } = useToast()
  const [copied, setCopied] = useState(false)
  const resetTimer = useRef(null)

  useEffect(
    () => () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current)
    },
    [],
  )

  const handleCopy = async () => {
    try {
      await copyText(buildWhatsAppMessage(product))
      setCopied(true)
      push({
        title: copy.copiedTitle,
        description: copy.copiedDescription(product.name),
        tone: 'success',
      })

      if (resetTimer.current) window.clearTimeout(resetTimer.current)
      resetTimer.current = window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
      push({
        title: copy.errorTitle,
        description: copy.errorDescription,
        tone: 'error',
      })
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={clsx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-inset px-0 text-[11px] font-semibold text-muted transition-colors',
        'hover:border-line-strong hover:bg-raised hover:text-cream active:bg-raised',
        'md:h-8 md:w-auto md:justify-start md:gap-2 md:px-3.5',
        copied && 'border-jade/30 bg-jade/10 text-jade hover:text-jade',
        className,
      )}
      aria-label={copy.copyLabel(product.name)}
      title={copy.copy}
    >
      {copied ? (
        <Check
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        />
      ) : (
        <Copy
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        />
      )}
      <span className="hidden md:inline">{copy.copy}</span>
    </button>
  )
}
