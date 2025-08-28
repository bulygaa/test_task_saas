import React, { useMemo } from 'react'
import { DashboardStats } from '../types'

interface DashboardProps {
  stats: DashboardStats
}

// Single shared formatter to avoid recreating Intl.NumberFormat per render
const numberFormatter = new Intl.NumberFormat(undefined)

/** Memoized card to avoid rerendering when the value doesn't change */
const StatsCard: React.FC<{ label: string; value: number }> = React.memo(({ label, value }) => {
  // Format once per value change; guard against non-finite numbers
  const formatted = useMemo(
    () => (Number.isFinite(value) ? numberFormatter.format(value) : '—'),
    [value]
  )

  return (
    <div className="dashboard-card" role="group" aria-label={label}>
      <h3>{label}</h3>
      <div className="value" title={formatted}>{formatted}</div>
    </div>
  )
})

export const Dashboard: React.FC<DashboardProps> = React.memo(({ stats }) => {
  // Build render model with primitives so children memoization is effective
  const items = useMemo(
    () => [
      { key: 'total', label: 'Total Orders', value: stats.totalOrders },
      { key: 'pending', label: 'Pending Orders', value: stats.pendingOrders },
      { key: 'shipped', label: 'Shipped Orders', value: stats.shippedOrders },
      { key: 'cancelled', label: 'Cancelled Orders', value: stats.cancelledOrders },
    ],
    [
      stats.totalOrders,
      stats.pendingOrders,
      stats.shippedOrders,
      stats.cancelledOrders,
    ]
  )

  return (
    <div className="dashboard" role="region" aria-label="Orders dashboard">
      {items.map(item => (
        <StatsCard key={item.key} label={item.label} value={item.value} />
      ))}
    </div>
  )
})
