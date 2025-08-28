import React, { useMemo, useCallback } from 'react'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

type PageItem =
  | { type: 'page'; value: number }
  | { type: 'ellipsis'; side: 'left' | 'right' }

export const Pagination: React.FC<PaginationProps> = React.memo(
  ({ currentPage, totalPages, onPageChange }) => {
    // Clamp helper to keep page in [1, totalPages]
    const clamp = useCallback(
      (p: number) => Math.max(1, Math.min(totalPages, p)),
      [totalPages]
    )

    // Centralized navigation that avoids redundant onPageChange calls
    const goTo = useCallback(
      (p: number) => {
        if (totalPages <= 0) return
        const next = clamp(p)
        if (next !== currentPage) onPageChange(next)
      },
      [clamp, currentPage, onPageChange, totalPages]
    )

    const handlePrev = useCallback(() => goTo(currentPage - 1), [goTo, currentPage])
    const handleNext = useCallback(() => goTo(currentPage + 1), [goTo, currentPage])

    // Compute visible items only when inputs change
    const items: PageItem[] = useMemo(() => {
      const pages: PageItem[] = []
      const maxVisible = 5

      if (totalPages <= 0) return pages

      if (totalPages <= maxVisible) {
        for (let i = 1; i <= totalPages; i++) pages.push({ type: 'page', value: i })
        return pages
      }

      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push({ type: 'page', value: i })
        pages.push({ type: 'ellipsis', side: 'right' })
        pages.push({ type: 'page', value: totalPages })
        return pages
      }

      if (currentPage >= totalPages - 2) {
        pages.push({ type: 'page', value: 1 })
        pages.push({ type: 'ellipsis', side: 'left' })
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push({ type: 'page', value: i })
        return pages
      }

      pages.push({ type: 'page', value: 1 })
      pages.push({ type: 'ellipsis', side: 'left' })
      for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push({ type: 'page', value: i })
      pages.push({ type: 'ellipsis', side: 'right' })
      pages.push({ type: 'page', value: totalPages })
      return pages
    }, [currentPage, totalPages])

    // Single click handler avoids per-item closures; reads page number from button value
    const onClickPage = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        const value = Number((e.currentTarget as HTMLButtonElement).value)
        if (!Number.isNaN(value)) goTo(value)
      },
      [goTo]
    )

    const isPrevDisabled = currentPage <= 1 || totalPages <= 0
    const isNextDisabled = currentPage >= totalPages || totalPages <= 0

    return (
      <div className="pagination" role="navigation" aria-label="Pagination">
        <button
          type="button"
          onClick={handlePrev}
          disabled={isPrevDisabled}
          aria-disabled={isPrevDisabled}
          aria-label="Go to previous page"
        >
          Previous
        </button>

        {items.map((item, idx) => {
          if (item.type === 'ellipsis') {
            const key = item.side === 'left' ? 'e-left' : 'e-right'
            return (
              <span key={key + '-' + idx} className="ellipsis" aria-hidden="true">
                …
              </span>
            )
          }

          const isActive = item.value === currentPage
          return (
            <button
              key={`p-${item.value}`}
              type="button"
              value={item.value}
              onClick={onClickPage}
              className={isActive ? 'active' : ''}
              aria-current={isActive ? 'page' : undefined}
            >
              {item.value}
            </button>
          )
        })}

        <button
          type="button"
          onClick={handleNext}
          disabled={isNextDisabled}
          aria-disabled={isNextDisabled}
          aria-label="Go to next page"
        >
          Next
        </button>

        <span className="pagination-info" aria-live="polite">
          Page {Math.max(1, Math.min(totalPages || 1, currentPage || 1))} of {Math.max(0, totalPages)}
        </span>
      </div>
    )
  }
)