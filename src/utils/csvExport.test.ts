/**
 * @jest-environment jsdom
 */

import { act } from '@testing-library/react'
import { exportToCSV } from './csvExport'
import type { Order } from '../types'

const makeOrder = (o: Partial<Order> & Pick<Order, 'id'>): Order => ({
  id: o.id,
  sku: o.sku ?? 'SKU001',
  status: o.status ?? 'pending',
  warehouse: o.warehouse ?? 'Warehouse A',
  qty: o.qty ?? 1,
  createdAt: o.createdAt ?? new Date('2025-01-02T03:04:05.000Z').toISOString(),
})

// Read Blob text robustly in jsdom
const readBlobText = async (arg: unknown) => {
  const blob = arg as Blob
  return await new Response(blob).text()
}

// Strip optional BOM
const stripBOM = (s: string) => (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s)

describe('exportToCSV', () => {
  let alertSpy: jest.SpyInstance
  let appendSpy: jest.SpyInstance
  let removeSpy: jest.SpyInstance
  let createElSpy: jest.SpyInstance
  let originalCreateElement: typeof document.createElement

  beforeEach(() => {
    window.history.replaceState({}, '', '/')

    // Ensure URL APIs are spyable/present
    if (typeof URL.createObjectURL !== 'function' || typeof URL.revokeObjectURL !== 'function') {
      Object.defineProperty(global, 'URL', {
        value: {
          ...URL,
          createObjectURL: jest.fn(() => 'blob:mock-url'),
          revokeObjectURL: jest.fn(() => {}),
        },
        writable: true,
      })
    } else {
      jest.spyOn(URL, 'createObjectURL').mockImplementation(() => 'blob:mock-url')
      jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    }

    alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})
    appendSpy = jest.spyOn(document.body, 'appendChild')
    removeSpy = jest.spyOn(document.body, 'removeChild')

    // Use a real <a> Node and spy on its click
    originalCreateElement = document.createElement.bind(document)
    createElSpy = jest.spyOn(document, 'createElement').mockImplementation((tag: any) => {
      const el = originalCreateElement(tag)
      if (tag === 'a') {
        el.click = jest.fn()
      }
      return el
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('alerts and exits when orders array is empty', () => {
    act(() => {
      exportToCSV([], 'empty.csv')
    })

    expect(alertSpy).toHaveBeenCalledWith('No orders to export')
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    expect(appendSpy).not.toHaveBeenCalled()
    expect(removeSpy).not.toHaveBeenCalled()
  })

  it('creates a CSV Blob, triggers download, and cleans up', async () => {
    const orders: Order[] = [
      makeOrder({ id: 1, sku: 'SKU001', status: 'pending', warehouse: 'Warehouse A', qty: 2, createdAt: '2025-01-02T03:04:05.000Z' }),
      makeOrder({ id: 2, sku: 'SKU,"002"', status: 'shipped', warehouse: 'Warehouse B', qty: 3, createdAt: '2025-02-03T04:05:06.000Z' }),
      makeOrder({ id: 3, sku: 'SKU003\nmulti-line', status: 'cancelled', warehouse: 'Warehouse, C', qty: 4, createdAt: '2025-03-04T05:06:07.000Z' }),
      makeOrder({ id: 4, sku: '=SUM(1,1)', status: 'pending', warehouse: '@Home', qty: 5, createdAt: '2025-04-05T06:07:08.000Z' }),
    ]

    act(() => {
      exportToCSV(orders, 'orders.csv')
    })

    // DOM & URL interactions happened
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(document.body.appendChild).toHaveBeenCalledTimes(1)
    expect(document.body.removeChild).toHaveBeenCalledTimes(1)

    const anchor = createElSpy.mock.results[0].value as HTMLAnchorElement & { click: jest.Mock }
    expect(anchor.download).toBe('orders.csv')
    expect(anchor.click).toHaveBeenCalledTimes(1)

    // Validate CSV content
    const blobArg = (URL.createObjectURL as unknown as jest.Mock).mock.calls[0][0]
    const csvWithBOM = await readBlobText(blobArg)
    const csv = stripBOM(csvWithBOM)
    const lines = csv.split('\r\n')

    expect(lines.length).toBe(1 + orders.length)
    expect(lines[0]).toBe('ID,SKU,Status,Warehouse,Quantity,Created At')
    expect(lines[1]).toBe('1,SKU001,pending,Warehouse A,2,2025-01-02T03:04:05.000Z')
    expect(lines[2]).toBe('2,"SKU,""002""",shipped,Warehouse B,3,2025-02-03T04:05:06.000Z')
    expect(lines[3]).toBe('3,"SKU003\nmulti-line",cancelled,"Warehouse, C",4,2025-03-04T05:06:07.000Z')
    // Injection-guarded SKU is prefixed with a single quote and then quoted due to comma
    expect(lines[4]).toBe(`4,"'=SUM(1,1)",pending,'@Home,5,2025-04-05T06:07:08.000Z`)
  })

  it('is a no-op in SSR-like environment', () => {
    const win = (global as any).window
    const doc = (global as any).document

    // Simulate SSR (no window/document)
    ;(global as any).window = undefined
    ;(global as any).document = undefined

    expect(() => exportToCSV([makeOrder({ id: 1 })], 'ssr.csv')).not.toThrow()

    // Restore globals
    ;(global as any).window = win
    ;(global as any).document = doc
  })
})
