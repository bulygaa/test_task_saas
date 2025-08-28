import { useEffect, useMemo, useState } from 'react'
import { Order, OrdersParams, OrdersResponse } from '../types'

/** Keep deterministic fixtures generated once per module load */
const warehouses = ['Warehouse A', 'Warehouse B', 'Warehouse C'] as const
const statuses: Order['status'][] = ['pending', 'shipped', 'cancelled']

const generateMockOrders = (): Order[] => {
  // NOTE: generate once and reuse to avoid flickering data across re-renders
  return Array.from({ length: 1000 }, (_, index) => ({
    id: index + 1,
    sku: `SKU${String(index + 1).padStart(3, '0')}`,
    status: statuses[Math.floor(Math.random() * statuses.length)],
    warehouse: warehouses[Math.floor(Math.random() * warehouses.length)],
    qty: Math.floor(Math.random() * 50) + 1,
    createdAt: new Date(
      Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000
    ).toISOString(),
  }))
}

/** Narrow data source behind a function (could be env/flag later) */
const getDataSource = (): 'generated' | 'file' => 'generated'

/** Fetch helper with AbortController to avoid setState after unmount/race */
const loadFromFile = async (signal: AbortSignal): Promise<Order[]> => {
  try {
    const res = await fetch('/orders.json', { signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as Order[]
  } catch (err) {
    // NOTE: fall back to generated data if file fetch fails/cancelled
    console.error('Failed to load orders.json, using generated data instead', err)
    return generateMockOrders()
  }
}

/** Pre-generate once to avoid re-generation on each hook usage */
const MOCK_ORDERS = generateMockOrders()

export const useOrders = (params: OrdersParams = {}): OrdersResponse => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [allOrders, setAllOrders] = useState<Order[]>([])

  useEffect(() => {
    // NOTE: guard against race conditions when params change quickly/unmount
    const ac = new AbortController()
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        // Simulate latency for demo; safe to remove in prod
        await new Promise((r) => setTimeout(r, 500))

        const source = getDataSource()
        if (source === 'file') {
          const fileData = await loadFromFile(ac.signal)
          if (!ac.signal.aborted) setAllOrders(fileData)
        } else {
          setAllOrders(MOCK_ORDERS)
        }
      } catch (e) {
        // NOTE: only set error if not aborted
        if (!ac.signal.aborted) setError('Failed to load orders')
      } finally {
        if (!ac.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => ac.abort()
  }, [])

  // NOTE: normalize and freeze params to keep memos small & stable
  const normalized = useMemo(() => {
    const q = (params.q ?? '').trim().toLowerCase()
    const status = params.status ?? null
    const warehouse = params.warehouse ?? null

    // Clamp pagination to valid numbers
    const pageSize = Math.max(1, Math.floor(params.pageSize ?? 20))
    const page = Math.max(1, Math.floor(params.page ?? 1))

    return { q, status, warehouse, page, pageSize }
  }, [params.q, params.status, params.warehouse, params.page, params.pageSize])

  /**
   * Filter exactly once. Both `data` (paged) and `filteredOrders` (full list)
   * will reuse this result to avoid duplicate O(n) work.
   */
  const filtered = useMemo(() => {
    if (loading || error) return [] as Order[]

    // Apply filters without copying if not needed
    let out = allOrders

    if (normalized.q) {
      out = out.filter((o) => o.sku.toLowerCase().includes(normalized.q))
    }
    if (normalized.status) {
      out = out.filter((o) => o.status === normalized.status)
    }
    if (normalized.warehouse) {
      out = out.filter((o) => o.warehouse === normalized.warehouse)
    }

    return out
  }, [
    allOrders,
    loading,
    error,
    normalized.q,
    normalized.status,
    normalized.warehouse,
  ])

  /** Compute pagination on top of `filtered` for O(1) slicing */
  const { data, total } = useMemo(() => {
    const total = filtered.length
    if (total === 0) return { data: [] as Order[], total }

    const start = (normalized.page - 1) * normalized.pageSize
    const end = start + normalized.pageSize

    // NOTE: slice bounds are safe; out-of-range returns empty array gracefully
    const pageData = filtered.slice(start, end)
    return { data: pageData, total }
  }, [filtered, normalized.page, normalized.pageSize])

  return {
    data,
    total,
    loading,
    error,
    // NOTE: keep the same field name to avoid breaking consumers
    filteredOrders: filtered,
  }
}