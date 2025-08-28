// useOrders.jest.test.tsx
import { renderHook, waitFor, act } from '@testing-library/react'
import { useOrders } from './useOrders'
import type { OrdersParams } from '../types'

// IMPORTANT: use fake timers to skip the hook's artificial 500ms latency
beforeEach(() => {
  jest.useFakeTimers()
})

afterEach(() => {
  // Flush any pending timers to avoid leakage between tests
  jest.runOnlyPendingTimers()
  jest.useRealTimers()
  jest.restoreAllMocks()
})

/** Helper: fast-forward the artificial 500ms latency in the hook */
const fastForwardLoad = async () => {
  await act(async () => {
    jest.advanceTimersByTime(500)
  })
}

describe('useOrders (generated data source)', () => {
  test('exposes initial loading state', () => {
    const { result } = renderHook(() => useOrders())

    expect(result.current.loading).toBe(true)
    expect(result.current.error).toBeNull()
    expect(result.current.data).toEqual([])
    expect(result.current.total).toBe(0)
    expect(result.current.filteredOrders).toEqual([])
  })

  test('loads data and returns paginated results (defaults page=1, pageSize=20)', async () => {
    const { result } = renderHook(() => useOrders())

    await fastForwardLoad()
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBeNull()
    expect(result.current.total).toBeGreaterThan(0)

    // Default first page should contain up to 20 items
    expect(result.current.data.length).toBeGreaterThan(0)
    expect(result.current.data.length).toBeLessThanOrEqual(20)

    // filteredOrders holds the full filtered list (no filters => all)
    expect(result.current.filteredOrders.length).toBe(result.current.total)
  })

  test('applies text filter `q` (case-insensitive substring over SKU)', async () => {
    const initial: OrdersParams = { q: 'sku00', page: 1, pageSize: 200 }
    const { result, rerender } = renderHook(({ p }) => useOrders(p), {
      initialProps: { p: initial },
    })

    await fastForwardLoad()
    await waitFor(() => expect(result.current.loading).toBe(false))

    const q1 = (initial.q ?? '').toLowerCase()
    expect(result.current.filteredOrders.length).toBeGreaterThan(0)
    expect(result.current.filteredOrders.every(o => o.sku.toLowerCase().includes(q1))).toBe(true)

    // Change query and ensure results recompute
    const next: OrdersParams = { ...initial, q: 'sku1' }
    rerender({ p: next })
    await waitFor(() => {
      const q2 = (next.q ?? '').toLowerCase()
      expect(result.current.filteredOrders.every(o => o.sku.toLowerCase().includes(q2))).toBe(true)
    })
  })

  test('filters by status', async () => {
    const p: OrdersParams = { status: 'pending', page: 1, pageSize: 1000 }
    const { result } = renderHook(() => useOrders(p))

    await fastForwardLoad()
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.filteredOrders.length).toBeGreaterThan(0)
    expect(result.current.filteredOrders.every(o => o.status === 'pending')).toBe(true)
  })

  test('filters by warehouse', async () => {
    const p: OrdersParams = { warehouse: 'Warehouse A', page: 1, pageSize: 1000 }
    const { result } = renderHook(() => useOrders(p))

    await fastForwardLoad()
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.filteredOrders.length).toBeGreaterThan(0)
    expect(result.current.filteredOrders.every(o => o.warehouse === 'Warehouse A')).toBe(true)
  })

  test('paginates filtered results and reports correct total', async () => {
    const p: OrdersParams = { q: 'sku0', page: 2, pageSize: 15 }
    const { result, rerender } = renderHook(({ params }) => useOrders(params), {
      initialProps: { params: p },
    })

    await fastForwardLoad()
    await waitFor(() => expect(result.current.loading).toBe(false))

    const total = result.current.total
    expect(total).toBeGreaterThan(0)
    expect(result.current.data.length).toBeLessThanOrEqual(15)

    // Move to page 1; if enough items exist the slice should change
    rerender({ params: { ...p, page: 1 } })
    await waitFor(() => {
      if (total > 15) {
        expect(result.current.data.length).toBeLessThanOrEqual(15)
      }
    })
  })

  test('keeps filteredOrders as full filtered list while data is the page slice', async () => {
    const p: OrdersParams = { q: 'sku', page: 3, pageSize: 10 }
    const { result } = renderHook(() => useOrders(p))

    await fastForwardLoad()
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.filteredOrders.length).toBe(result.current.total)
    expect(result.current.data.length).toBeLessThanOrEqual(10)

    // Out-of-range page gives empty slice but stable total
    const { result: r2 } = renderHook(() => useOrders({ ...p, page: 9999 }))
    await fastForwardLoad()
    await waitFor(() => expect(r2.current.loading).toBe(false))
    expect(r2.current.data.length).toBe(0)
    expect(r2.current.filteredOrders.length).toBe(r2.current.total)
  })

  test('does not set state after unmount (no console errors on late resolves)', async () => {
    // Spy to ensure React warnings are not produced
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

    const { unmount } = renderHook(() => useOrders())

    // Unmount before artificial delay completes
    unmount()

    // Settle timers so pending async resolves "after" unmount
    await act(async () => {
      jest.advanceTimersByTime(1000)
    })

    expect(errorSpy).not.toHaveBeenCalled()
  })
})
