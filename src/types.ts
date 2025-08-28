export interface Order {
  id: number
  sku: string
  status: 'pending' | 'shipped' | 'cancelled'
  warehouse: string
  qty: number
  createdAt: string
}

export interface OrdersParams {
  q?: string
  status?: string
  warehouse?: string
  page?: number
  pageSize?: number
}

export interface OrdersResponse {
  data: Order[]
  total: number
  loading: boolean
  error: string | null
  filteredOrders: Order[]
}

export interface DashboardStats {
  totalOrders: number
  pendingOrders: number
  shippedOrders: number
  cancelledOrders: number
}
