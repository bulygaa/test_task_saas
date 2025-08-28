# Key Space Frontend Trial

A React + TypeScript application for warehouse and inventory optimization, built as part of a technical interview process.

## Features

### Core Requirements ✅

- [x] Custom hook (`useOrders`) for loading/filtering/paginating data
- [x] Filter + search UI (SKU search, status filter, warehouse filter)
- [x] Paginated orders table
- [x] Virtualized table for performance (smooth scrolling on 1k+ rows)
- [x] Loading skeletons, error states, and empty states
- [x] URL persistence for filters (refresh restores state)

### Bonus Features ✅

- [x] Export filtered results to CSV
- [x] Dashboard cards (Total Orders, Pending Orders, Shipped Orders, Cancelled Orders)
- [x] Unit tests for useOrders hook and CSV export utility

## Tech Stack

- **React 18.2.0** - UI framework
- **TypeScript 4.4.4** - Type safety
- **react-window 1.8.8** - Virtualization for performance
- **CSS Grid/Flexbox** - Modern styling
- **Mock Data** - Simulated API responses

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Clone or download the project
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

### Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm eject` - Eject from Create React App

## Project Structure

```
src/
├── components/          # React components
│   ├── Dashboard.tsx
│   ├── ErrorState.tsx
│   ├── Filters.tsx
│   ├── LoadingSkeleton.tsx
│   ├── Pagination.tsx
│   ├── VirtualizedTable.tsx
│   └── EmptyState.tsx
├── hooks/              # Custom React hooks
│   ├── useOrders.ts
│   └── useUrlParams.ts
├── utils/              # Utility functions
│   ├── csvExport.ts
│   └── statsCalculator.ts
├── types.ts            # TypeScript type definitions
├── App.tsx             # Main application component
├── index.tsx           # Application entry point
└── index.css           # Global styles
```

## Key Components

### useOrders Hook

Custom hook that handles:

- Data loading with loading states
- Error handling
- Filtering by SKU, status, and warehouse
- Pagination
- Mock API simulation

### VirtualizedTable

High-performance table component using `react-window`:

- Only renders visible rows
- Smooth scrolling for large datasets
- Fixed row heights for optimal performance

### URL Persistence

Filters and pagination state are synced with URL parameters:

- Shareable links
- Browser back/forward support
- State restoration on page refresh

## Performance Features

1. **Virtualization**: Only renders visible table rows
2. **Memoization**: Expensive calculations are memoized
3. **Efficient Filtering**: Client-side filtering with optimized algorithms
4. **Lazy Loading**: Could be extended with infinite scroll

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Notes

- This is a demo application using mock data
- In production, replace mock data with real API calls
- Add proper error boundaries and loading states
- Implement comprehensive testing
- Consider server-side pagination for very large datasets

## License

This project is created for technical interview purposes.
