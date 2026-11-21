import { useCallback, useMemo, useState } from 'react'
import { ToastViewport } from './ToastViewport'
import { ToastContext } from './useToast'

let nextToastId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback((toast) => {
    const normalized = typeof toast === 'string' ? { title: toast } : toast
    const id = ++nextToastId
    const duration = normalized.duration ?? 4500
    setToasts((current) => [
      ...current.slice(-2),
      { tone: 'success', ...normalized, id },
    ])
    if (duration) {
      window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== id))
      }, duration)
    }
    return id
  }, [])

  const value = useMemo(() => ({ push, dismiss }), [push, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  )
}
