import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react'
import { useOrders } from './hooks/useOrders'
import { useUrlParams } from './hooks/useUrlParams'
import { Filters } from './components/Filters'
import { VirtualizedTable } from './components/VirtualizedTable'
import { Pagination } from './components/Pagination'
import { Dashboard } from './components/Dashboard'
import { LoadingSkeleton } from './components/LoadingSkeleton'
import { ErrorState } from './components/ErrorState'
import { EmptyState } from './components/EmptyState'
import { exportToCSV } from './utils/csvExport'
import { calculateStats } from './utils/statsCalculator'
import { useDebouncedValue } from './hooks/useDebouncedValue'

const PAGE_SIZE = 20
const TABLE_HEIGHT = 400
const ROW_HEIGHT = 50
const SEARCH_DEBOUNCE_MS = 300

/** Parse "page" safely from URL-ish values */
function safePage(v: unknown): number {
  const n = Number.parseInt(String(v ?? '1'), 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

type ChangeSource = 'user' | 'url' | null

function App() {
  const { params, updateParams } = useUrlParams()

  // ---- Local UI state (initialized from URL) ----
  const [currentPage, setCurrentPage] = useState<number>(() => safePage(params.page))
  const [searchValue, setSearchValue] = useState(params.q ?? '')
  const [statusValue, setStatusValue] = useState(params.status ?? '')
  const [warehouseValue, setWarehouseValue] = useState(params.warehouse ?? '')

  // Debounce the search text so we don't fetch/filter on every keystroke
  const debouncedSearch = useDebouncedValue(searchValue, SEARCH_DEBOUNCE_MS)

  // Track who triggered the latest change (user vs URL) to avoid unwanted resets
  const changeSourceRef = useRef<ChangeSource>(null)
  const mountedRef = useRef(false)

  // ---- URL -> State (supports back/forward and direct reloads) ----
  useEffect(() => {
    const nextPage = safePage(params.page)
    const nextQ = params.q ?? ''
    const nextStatus = params.status ?? ''
    const nextWarehouse = params.warehouse ?? ''

    const differs =
      nextPage !== currentPage ||
      nextQ !== searchValue ||
      nextStatus !== statusValue ||
      nextWarehouse !== warehouseValue

    if (differs) {
      // Mark as URL-driven to prevent "reset page to 1" side effects
      changeSourceRef.current = 'url'
      if (nextPage !== currentPage) setCurrentPage(nextPage)
      if (nextQ !== searchValue) setSearchValue(nextQ)
      if (nextStatus !== statusValue) setStatusValue(nextStatus)
      if (nextWarehouse !== warehouseValue) setWarehouseValue(nextWarehouse)
    }
  }, [params.page, params.q, params.status, params.warehouse])

  // ---- State -> URL (skip no-ops to avoid extra history entries) ----
  useEffect(() => {
    const next = {
      q: searchValue || undefined,
      status: statusValue || undefined,
      warehouse: warehouseValue || undefined,
      page: String(currentPage),
    }

    const same =
      (params.q ?? undefined) === next.q &&
      (params.status ?? undefined) === next.status &&
      (params.warehouse ?? undefined) === next.warehouse &&
      String(params.page ?? '1') === next.page

    if (!same) {
      updateParams(next)
    }
  }, [
    searchValue,
    statusValue,
    warehouseValue,
    currentPage,
    updateParams,
    params.q,
    params.status,
    params.warehouse,
    params.page,
  ])

  // ---- Reset page ONLY when filters changed by the user (not by URL sync) ----
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    if (changeSourceRef.current === 'user') {
      setCurrentPage(1)
    }
    changeSourceRef.current = null
  }, [searchValue, statusValue, warehouseValue])

  // ---- Data fetching based on debounced search ----
  const { data: orders, total, loading, error, filteredOrders } = useOrders({
    q: debouncedSearch,
    status: statusValue,
    warehouse: warehouseValue,
    page: currentPage,
    pageSize: PAGE_SIZE,
  })

  // ---- Pagination bounds clamp ----
  const totalPages = useMemo(
    () => Math.max(0, Math.ceil(total / PAGE_SIZE)),
    [total]
  )

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages)
    } else if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1)
    }
  }, [totalPages, currentPage])

  // ---- Derived data ----
  const stats = useMemo(() => calculateStats(filteredOrders), [filteredOrders])

  const exportFileName = useMemo(
    () => `orders-${new Date().toISOString().split('T')[0]}.csv`,
    []
  )

  const summaryText = useMemo(() => {
    const fmt = (n: number) => n.toLocaleString()
    return `Showing ${fmt(orders.length)} of ${fmt(total)} orders`
  }, [orders.length, total])

  // ---- Handlers (mark source as "user" before updating state) ----
  const handlePageChange = useCallback((page: number) => {
    changeSourceRef.current = 'user'
    setCurrentPage(page)
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    changeSourceRef.current = 'user'
    setSearchValue(value)
  }, [])

  const handleStatusChange = useCallback((value: string) => {
    changeSourceRef.current = 'user'
    setStatusValue(value)
  }, [])

  const handleWarehouseChange = useCallback((value: string) => {
    changeSourceRef.current = 'user'
    setWarehouseValue(value)
  }, [])

  const handleExport = useCallback(() => {
    exportToCSV(orders, exportFileName)
  }, [orders, exportFileName])

  const handleRetry = useCallback(() => {
    window.location.reload()
  }, [])

  return (
    <div className="container">
      <div className="header">
        <h1>Key Space - Orders Management</h1>
      </div>

      <Dashboard stats={stats} />

      <Filters
        searchValue={searchValue}
        statusValue={statusValue}
        warehouseValue={warehouseValue}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
        onWarehouseChange={handleWarehouseChange}
      />

      {loading && <LoadingSkeleton />}

      {!loading && error && <ErrorState error={error} onRetry={handleRetry} />}

      {!loading && !error && orders.length === 0 && <EmptyState />}

      {!loading && !error && orders.length > 0 && (
        <>
          <div
            className="table-toolbar"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <span aria-live="polite">{summaryText}</span>
            <button className="export-button" onClick={handleExport}>
              Export to CSV
            </button>
          </div>

          <VirtualizedTable
            orders={orders}
            height={TABLE_HEIGHT}
            itemHeight={ROW_HEIGHT}
          />

          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}
    </div>
  )
}

export default React.memo(App)
