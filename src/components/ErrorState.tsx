import React from 'react'

interface ErrorStateProps {
  error: string
  onRetry: () => void
}

export const ErrorState: React.FC<ErrorStateProps> = ({ error, onRetry }) => {
  return (
    <div className="error">
      <h3>Something went wrong</h3>
      <p>{error}</p>
      <button onClick={onRetry}>
        Try Again
      </button>
    </div>
  )
}
