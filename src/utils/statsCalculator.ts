import { Order, DashboardStats } from '../types'

export const calculateStats = (orders: Order[]): DashboardStats => {
  const totalOrders = orders.length
  const pendingOrders = orders.filter(order => order.status === 'pending').length
  const shippedOrders = orders.filter(order => order.status === 'shipped').length
  const cancelledOrders = orders.filter(order => order.status === 'cancelled').length

  return {
    totalOrders,
    pendingOrders,
    shippedOrders,
    cancelledOrders
  }
}
