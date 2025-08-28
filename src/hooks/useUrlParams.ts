import { useState, useEffect, useCallback } from 'react'

interface UrlParams {
  q?: string
  status?: string
  warehouse?: string
  page?: string
}

const isBrowser = typeof window !== 'undefined'

/** Read current URL params safely (idempotent) */
const readParams = (): UrlParams => {
  if (!isBrowser) return {}
  const usp = new URLSearchParams(window.location.search)

  // NOTE: use nullish coalescing to avoid setting empty strings accidentally
  const q = usp.get('q') ?? undefined
  const status = usp.get('status') ?? undefined
  const warehouse = usp.get('warehouse') ?? undefined
  const page = usp.get('page') ?? undefined

  return { q, status, warehouse, page }
}

/** Build a search string from the current URLSearchParams object */
const buildSearch = (usp: URLSearchParams): string => {
  const s = usp.toString()
  // NOTE: avoid trailing '?' when there are no params
  return s ? `?${s}` : ''
}

export const useUrlParams = () => {
  // NOTE: lazy init prevents an extra effect tick and is SSR-safe
  const [params, setParams] = useState<UrlParams>(() => readParams())

  useEffect(() => {
    if (!isBrowser) return

    // Handle user navigation with Back/Forward so state stays in sync
    const onPopState = () => {
      const next = readParams()
      // NOTE: avoid setState if nothing actually changed
      setParams(prev => {
        // shallow equality is enough because UrlParams is flat
        if (
          prev.q === next.q &&
          prev.status === next.status &&
          prev.warehouse === next.warehouse &&
          prev.page === next.page
        ) {
          return prev
        }
        return next
      })
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const updateParams = useCallback((newParams: Partial<UrlParams>) => {
    if (!isBrowser) return

    const usp = new URLSearchParams(window.location.search)

    // Apply incoming changes; delete keys with empty/undefined/null values
    Object.entries(newParams).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        usp.delete(key)
      } else {
        usp.set(key, String(value))
      }
    })

    // Construct the new URL and avoid pushState if no-op
    const nextSearch = buildSearch(usp)
    const currSearch = window.location.search

    if (nextSearch === currSearch) {
      // NOTE: nothing changed in the address bar; skip state update
      return
    }

    const nextUrl = `${window.location.pathname}${nextSearch}`
    window.history.pushState({}, '', nextUrl)

    // Keep React state in sync with URL (read back from URL for single source of truth)
    setParams(readParams())
  }, [])

  return { params, updateParams }
}