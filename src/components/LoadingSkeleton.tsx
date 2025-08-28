import React from 'react'

// Static column labels reused for header and skeleton cells
const COLUMNS = ['ID', 'SKU', 'Status', 'Warehouse', 'Qty', 'Created'] as const

// Precomputed row indices to avoid creating arrays per render
const ROW_COUNT = 10
const ROW_INDEXES = Array.from({ length: ROW_COUNT }, (_, i) => i)

/** Memoized row to avoid unnecessary re-renders */
const SkeletonRow: React.FC = React.memo(() => {
  return (
    <div className="table-row" role="row" aria-hidden="true">
      {COLUMNS.map((_, idx) => (
        <div key={idx} role="cell">
          <div className="skeleton skeleton-row" />
        </div>
      ))}
    </div>
  )
})

export const LoadingSkeleton: React.FC = React.memo(() => {
  return (
    <div
      className="table-container"
      role="table"
      aria-label="Loading orders"
      aria-busy="true"
      aria-rowcount={ROW_COUNT + 1 /* header + rows */}
      aria-colcount={COLUMNS.length}
    >
      <div className="table-header" role="row">
        {COLUMNS.map((label) => (
          <div key={label} role="columnheader">
            {label}
          </div>
        ))}
      </div>

      {ROW_INDEXES.map((i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  )
})
