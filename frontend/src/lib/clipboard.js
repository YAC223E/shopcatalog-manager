/**
 * Clipboard helper with an insecure-context fallback.
 *
 * The async Clipboard API only exists in secure contexts (HTTPS or
 * localhost). A shop owner testing over plain HTTP on a phone still needs
 * copy to work, so fall back to a temporary textarea + execCommand.
 */

import { strings } from './strings'

export async function copyText(text) {
  if (!text) throw new Error(strings.errors.nothingToCopy)

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Permission denied or insecure context: try the legacy path below.
    }
  }

  legacyCopy(text)
}

function legacyCopy(text) {
  if (typeof document === 'undefined') {
    throw new Error('La copie n’est pas disponible dans cet environnement.')
  }

  const previouslyFocused = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.setAttribute('aria-hidden', 'true')
  textarea.style.cssText =
    'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;outline:none;opacity:0;'

  document.body.appendChild(textarea)
  textarea.focus({ preventScroll: true })
  textarea.select()
  textarea.setSelectionRange(0, textarea.value.length)

  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    // execCommand can throw in browsers that removed the legacy API.
  }

  document.body.removeChild(textarea)
  if (previouslyFocused instanceof HTMLElement) {
    previouslyFocused.focus({ preventScroll: true })
  }

  if (!copied) {
    throw new Error(strings.errors.clipboardUnavailable)
  }
}
