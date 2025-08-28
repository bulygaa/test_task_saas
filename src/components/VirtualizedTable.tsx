import React, { useMemo, useCallback } from 'react'
import { FixedSizeList as List, areEqual, ListChildComponentProps } from 'react-window'
import { Order } from '../types'

interface VirtualizedTableProps {
  orders: Order[]
  height: number
  itemHeight: number
}

/** Keep a single date formatter to avoid recreating on every render */
const dateFormatter = new Intl.DateTimeFormat(undefined)

/** Row data passed to react-window to keep props minimal and stable */
type RowData = {
  orders: Order[]
  formattedDates: string[]
}

/** Memoized row renderer; `areEqual` prevents unnecessary re-renders on scroll */
const TableRow = React.memo<ListChildComponentProps<RowData>>(
  ({ index, style, data }) => {
    const order = data.orders[index]
    if (!order) return null // defensive guard (react-window can probe indices)

    return (
      <div
        className="table-row"
        style={style}
        role="row"
        aria-rowindex={index + 2 /* +1 header, aria is 1-based */}
      >
        <div role="cell">{order.id}</div>
        <div role="cell">{order.sku}</div>
        <div role="cell">
          <span className={`status ${order.status}`}>{order.status}</span>
        </div>
        <div role="cell">{order.warehouse}</div>
        <div role="cell">{order.qty}</div>
        <div role="cell">{data.formattedDates[index]}</div>
      </div>
    )
  },
  areEqual
)

export const VirtualizedTable: React.FC<VirtualizedTableProps> = ({
  orders,
  height,
  itemHeight
}) => {
  // Guard against invalid sizes to avoid runtime errors in react-window
  const safeHeight = Math.max(1, Math.floor(height || 0))
  const safeItemHeight = Math.max(1, Math.floor(itemHeight || 0))

  // Precompute date strings once per `orders` reference to avoid Date work per row render
  const formattedDates = useMemo(
    () => orders.map(o => dateFormatter.format(new Date(o.createdAt))),
    [orders]
  )

  // Keep itemData referentially stable to avoid re-renders of all rows
  const itemData = useMemo<RowData>(() => ({ orders, formattedDates }), [orders, formattedDates])

  // Stable key preserves row state/focus across updates
  const itemKey = useCallback((index: number, data: RowData) => {
    return data.orders[index]?.id ?? index
  }, [])

  // Dynamic overscan tuned to viewport size for smoother scrolling without heavy over-render
  const overscanCount = useMemo(() => {
    // Render a couple of screens ahead, but cap it to keep DOM light
    const screensAhead = Math.ceil(safeHeight / safeItemHeight) + 2
    return Math.max(4, Math.min(screensAhead, 20))
  }, [safeHeight, safeItemHeight])

  return (
    <div className="table-container" role="table" aria-rowcount={orders.length + 1}>
      <div className="table-header" role="row">
        <div role="columnheader">ID</div>
        <div role="columnheader">SKU</div>
        <div role="columnheader">Status</div>
        <div role="columnheader">Warehouse</div>
        <div role="columnheader">Qty</div>
        <div role="columnheader">Created</div>
      </div>

      {orders.length === 0 ? (
        <div className="table-empty" role="row">
          <div role="cell" style={{ padding: 12, gridColumn: '1 / -1' }}>
            No orders found
          </div>
        </div>
      ) : (
        <List
          height={safeHeight}
          width="100%"
          itemCount={orders.length}
          itemSize={safeItemHeight}
          itemData={itemData}
          itemKey={itemKey}
          overscanCount={overscanCount}
        >
          {TableRow}
        </List>
      )}
    </div>
  )
}
