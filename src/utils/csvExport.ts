// utils/csvExport.ts
import type { Order } from '../types'

type Column<T> = { header: string; pick: (row: T) => unknown }
type CsvOptions<T> = {
  /** Custom column mapping; if omitted, defaults below are used */
  columns?: ReadonlyArray<Column<T>>
  /** Separator for CSV values */
  delimiter?: ',' | ';' | '\t'
  /** Line ending */
  eol?: '\r\n' | '\n'
  /** Add UTF-8 BOM for Excel */
  includeBOM?: boolean
  /** Called instead of alert when no rows */
  onEmpty?: () => void
}

const INJECTION_RE = /^[=+\-@]/ // Excel CSV injection guard
const NEEDS_QUOTE_RE = /[",\n]/

/** Escape value for CSV + guard against Excel formula injection */
function csvEscape(value: unknown): string {
  let s = value == null ? '' : String(value)

  // Normalize newlines
  if (s.indexOf('\r') >= 0) s = s.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  // Prevent formula injection
  if (INJECTION_RE.test(s)) s = `'${s}`

  // Quote if needed
  if (NEEDS_QUOTE_RE.test(s)) s = `"${s.replace(/"/g, '""')}"`
  return s
}

/** Default columns for Order */
const DEFAULT_ORDER_COLUMNS: ReadonlyArray<Column<Order>> = [
  { header: 'ID',        pick: o => o.id },
  { header: 'SKU',       pick: o => o.sku },
  { header: 'Status',    pick: o => o.status },
  { header: 'Warehouse', pick: o => o.warehouse },
  { header: 'Quantity',  pick: o => o.qty },
  {
    header: 'Created At',
    // ISO avoids locale surprises; adjust if you need local time
    pick: o => new Date(o.createdAt).toISOString(),
  },
]

/**
 * Client-side CSV export.
 * Backward compatible: you can keep calling exportToCSV(orders, filename).
 */
export function exportToCSV(
  orders: Order[],
  filename: string = `orders-${new Date().toISOString().slice(0, 10)}.csv`,
  opts: CsvOptions<Order> = {}
): void {
  // SSR guard
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  if (!Array.isArray(orders) || orders.length === 0) {
    if (opts.onEmpty) { opts.onEmpty(); return }
    alert('No orders to export')
    return
  }

  const delimiter = opts.delimiter ?? ','
  const eol = opts.eol ?? '\r\n'
  const columns = opts.columns ?? DEFAULT_ORDER_COLUMNS

  // Build header
  const header = columns.map(c => csvEscape(c.header)).join(delimiter)

  // Pre-size lines array (header + rows)
  const lines = new Array(orders.length + 1)
  lines[0] = header

  for (let i = 0; i < orders.length; i++) {
    const row = orders[i]
    // Map columns once per row
    const cells = new Array(columns.length)
    for (let j = 0; j < columns.length; j++) {
      cells[j] = csvEscape(columns[j].pick(row))
    }
    lines[i + 1] = cells.join(delimiter)
  }

  const csvBody = lines.join(eol)
  const bom = opts.includeBOM !== false ? '\uFEFF' : '' // default: include BOM for Excel
  const blob = new Blob([bom, csvBody], { type: 'text/csv;charset=utf-8;' })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    // Some browsers are pickier about programmatic clicks:
    link.click()
  } finally {
    if (link.parentNode) document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}
