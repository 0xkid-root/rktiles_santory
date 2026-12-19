import type { Metadata } from 'next'
import { DealerOrderDetail } from '@/components/dealer-order-detail'

export const metadata: Metadata = {
  title: 'Order Details | RK Tiles & Sanitary',
  description: 'View dealer order details.',
}

export default async function DealerOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  return <DealerOrderDetail orderId={orderId} />
}
