import type { CartWarning } from "@/types/cart"

export type PaymentMethod = "COD" | "STRIPE"

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_FOR_DELIVERY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"

export type OrderPaymentStatus =
  | "UNPAID"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "REFUND_FAILED"

export type StockState = "RESERVED" | "DEDUCTED" | "FINALIZED" | "RESTORED"

export type StripeCreationState =
  | "CREATING"
  | "CREATED"
  | "FAILED"
  | "RECOVERY_REQUIRED"

export interface ActiveCheckoutRef {
  checkoutId: string
  orderId: string
}

export interface DeliveryAddress {
  name: string
  phone: string
  address: string
}

export interface OrderItemSnapshot {
  productId: string
  name: string
  imageUrl: string
  unit: string
  qty: number
  unitPriceMinor: number
  discountPriceMinor: number | null
  lineTotalMinor: number
  cartItemAddedAt: string
}

export interface OrderRecord {
  id: string
  checkoutId: string
  orderNumber: string
  storeId: string
  storeName: string
  items: OrderItemSnapshot[]
  delivery: DeliveryAddress
  subtotalMinor: number
  discountMinor: number
  deliveryFeeMinor: number
  totalMinor: number
  currency: string
  paymentMethod: PaymentMethod
  paymentStatus: OrderPaymentStatus
  orderStatus: OrderStatus
  stockState: StockState
  reservationExpiresAt?: string | null
  stripeSessionId?: string | null
  stripeCreationState?: StripeCreationState | null
  createdAt: string
  updatedAt: string
}

export interface CheckoutSummary {
  subtotalMinor: number
  discountMinor: number
  deliveryFeeMinor: number
  totalMinor: number
}

export interface CreateOrderPayload {
  delivery: DeliveryAddress
  paymentMethod: PaymentMethod
  expectedTotalMinor: number
  idempotencyKey: string
}

export interface CreateOrderResponseData {
  checkoutId: string
  orders: OrderRecord[]
  totalMinor: number
  checkoutUrl?: string
  recoveryRequired?: boolean
}

export interface CreateOrderApiResponse {
  success?: boolean
  message?: string
  code?: string
  warnings?: CartWarning[]
  summary?: CheckoutSummary
  activeCheckout?: ActiveCheckoutRef
  data?: CreateOrderResponseData
}

export interface PaymentStatusData {
  checkoutId: string
  orders: OrderRecord[]
  orderStatus: OrderStatus
  paymentStatus: OrderPaymentStatus
  stockState: StockState
  stripeSessionId: string | null
  stripeCreationState: StripeCreationState | null
  transactionId: string | null
  paidAt: string | null
  checkoutUrl?: string
  recoveryRequired?: boolean
}

export interface PaymentStatusApiResponse {
  success?: boolean
  message?: string
  code?: string
  data?: PaymentStatusData
}

export interface ScopedOrderItem {
  productId: string
  name: string
  imageUrl: string
  unit: string
  qty: number
  unitPriceMinor: number
  discountPriceMinor: number | null
  lineTotalMinor: number
}

export interface SafePaymentSummary {
  provider: PaymentMethod
  status: string
  amountMinor: number
  currency: "BDT"
  transactionId: string | null
  recordedAt: string
  updatedAt: string
}

export interface SafeRefundSummary {
  status: string
  amountMinor: number
  currency: "BDT"
  transactionId: string | null
  failureReason: string
  recordedAt: string
  updatedAt: string
}

export interface CustomerOrderListItem {
  id: string
  checkoutId: string
  orderNumber: string
  storeId: string
  storeName: string
  items: ScopedOrderItem[]
  itemCount: number
  subtotalMinor: number
  discountMinor: number
  deliveryFeeMinor: number
  totalMinor: number
  currency: "BDT"
  paymentMethod: PaymentMethod
  paymentStatus: OrderPaymentStatus
  orderStatus: OrderStatus
  stockState: StockState
  createdAt: string
  updatedAt: string
}

export interface ManagerOrderListItem extends CustomerOrderListItem {
  customerName: string
}

export interface ScopedOrderDetail extends CustomerOrderListItem {
  customerName?: string
  delivery: {
    name: string
    phone: string
    address: string
  }
  paymentSummary: SafePaymentSummary | null
  refundSummary: SafeRefundSummary | null
}

export interface OrderListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}
