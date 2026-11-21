import { useEffect } from 'react'
import { strings } from '../lib/strings'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title
      ? `${title} · ${strings.app.name}`
      : strings.app.name
  }, [title])
}
