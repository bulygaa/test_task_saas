import React, { useCallback, useId, useMemo } from 'react'

interface FiltersProps {
  searchValue: string
  statusValue: string
  warehouseValue: string
  onSearchChange: (value: string) => void
  onStatusChange: (value: string) => void
  onWarehouseChange: (value: string) => void
}

// Static option sources (stable references, not recreated per render)
const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'cancelled', label: 'Cancelled' },
]

const WAREHOUSE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All Warehouses' },
  { value: 'Warehouse A', label: 'Warehouse A' },
  { value: 'Warehouse B', label: 'Warehouse B' },
  { value: 'Warehouse C', label: 'Warehouse C' },
]

export const Filters: React.FC<FiltersProps> = React.memo(
  ({
    searchValue,
    statusValue,
    warehouseValue,
    onSearchChange,
    onStatusChange,
    onWarehouseChange,
  }) => {
    // Use unique ids to avoid collisions when multiple Filters are on the page
    const searchId = useId()
    const statusId = useId()
    const warehouseId = useId()

    // Stable handlers to avoid re-creating lambdas on every render
    const handleSearch = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onSearchChange(e.currentTarget.value)
      },
      [onSearchChange]
    )

    const handleStatus = useCallback(
      (e: React.ChangeEvent<HTMLSelectElement>) => {
        onStatusChange(e.currentTarget.value)
      },
      [onStatusChange]
    )

    const handleWarehouse = useCallback(
      (e: React.ChangeEvent<HTMLSelectElement>) => {
        onWarehouseChange(e.currentTarget.value)
      },
      [onWarehouseChange]
    )

    // Memoize rendered option elements (pure mapping of static arrays)
    const statusOptions = useMemo(
      () =>
        STATUS_OPTIONS.map(opt => (
          <option key={opt.value || 'all'} value={opt.value}>
            {opt.label}
          </option>
        )),
      []
    )

    const warehouseOptions = useMemo(
      () =>
        WAREHOUSE_OPTIONS.map(opt => (
          <option key={opt.value || 'all'} value={opt.value}>
            {opt.label}
          </option>
        )),
      []
    )

    return (
      <div className="filters" role="group" aria-label="Filters">
        <div className="filter-group">
          <label htmlFor={searchId}>Search by SKU</label>
          <input
            id={searchId}
            type="search"
            placeholder="Enter SKU..."
            value={searchValue}
            onChange={handleSearch}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
          />
        </div>

        <div className="filter-group">
          <label htmlFor={statusId}>Status</label>
          <select id={statusId} value={statusValue} onChange={handleStatus}>
            {statusOptions}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor={warehouseId}>Warehouse</label>
          <select id={warehouseId} value={warehouseValue} onChange={handleWarehouse}>
            {warehouseOptions}
          </select>
        </div>
      </div>
    )
  }
)