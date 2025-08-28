import React from 'react'

export const EmptyState: React.FC = () => {
  return (
    <div className="empty">
      <h3>No orders found</h3>
      <p>Try adjusting your filters to see more results.</p>
    </div>
  )
}
