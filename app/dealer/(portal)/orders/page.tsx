import type { Metadata } from 'next'
import { DealerOrders } from '@/components/dealer-orders'

export const metadata: Metadata = {
  title: 'My Orders | RK Tiles & Sanitary',
  description: 'View your dealer orders and order details.',
}

export default function DealerOrdersPage() {
  return <DealerOrders />
}
