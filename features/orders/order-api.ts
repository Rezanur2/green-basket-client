import type {
  CustomerOrderListItem,
  ManagerOrderListItem,
  OrderListMeta,
  OrderStatus,
  ScopedOrderDetail,
} from "@/types/order"

interface ApiResponse<T> {
  success?: boolean
  message?: string
  data?: T
  meta?: OrderListMeta
}

async function parseJsonResponse<T>(
  response: Response,
  fallbackMessage: string
): Promise<ApiResponse<T>> {
  const body = (await response.json().catch(() => ({}))) as ApiResponse<T>
  if (!response.ok || body.success === false) {
    throw new Error(body.message || fallbackMessage)
  }
  return body
}

export async function fetchMyOrders(params: {
  page: number
  limit: number
  status?: "" | OrderStatus
  search?: string
  signal?: AbortSignal
}): Promise<{ orders: CustomerOrderListItem[]; meta: OrderListMeta }> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.status) {
    query.set("status", params.status)
  }
  if (params.search) {
    query.set("search", params.search)
  }

  const response = await fetch(`/api/v1/orders/me?${query.toString()}`, {
    credentials: "include",
    cache: "no-store",
    signal: params.signal,
  })
  const body = await parseJsonResponse<CustomerOrderListItem[]>(
    response,
    "Unable to load your orders."
  )

  return {
    orders: Array.isArray(body.data) ? body.data : [],
    meta: body.meta ?? {
      page: params.page,
      limit: params.limit,
      total: 0,
      totalPages: 1,
    },
  }
}

export async function fetchManagerOrders(params: {
  page: number
  limit: number
  status?: "" | OrderStatus
  search?: string
  signal?: AbortSignal
}): Promise<{ orders: ManagerOrderListItem[]; meta: OrderListMeta }> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.status) {
    query.set("status", params.status)
  }
  if (params.search) {
    query.set("search", params.search)
  }

  const response = await fetch(`/api/v1/manager/orders?${query.toString()}`, {
    credentials: "include",
    cache: "no-store",
    signal: params.signal,
  })
  const body = await parseJsonResponse<ManagerOrderListItem[]>(
    response,
    "Unable to load store orders."
  )

  return {
    orders: Array.isArray(body.data) ? body.data : [],
    meta: body.meta ?? {
      page: params.page,
      limit: params.limit,
      total: 0,
      totalPages: 1,
    },
  }
}

export async function fetchOrderDetail(
  orderId: string
): Promise<ScopedOrderDetail> {
  const response = await fetch(`/api/v1/orders/${encodeURIComponent(orderId)}`, {
    credentials: "include",
    cache: "no-store",
  })
  const body = await parseJsonResponse<ScopedOrderDetail>(
    response,
    "Unable to load order details."
  )
  if (!body.data) {
    throw new Error("Order details were not returned.")
  }
  return body.data
}

export async function cancelCustomerOrder(
  orderId: string
): Promise<ScopedOrderDetail> {
  const response = await fetch(
    `/api/v1/orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: "POST",
      credentials: "include",
    }
  )
  const body = await parseJsonResponse<ScopedOrderDetail>(
    response,
    "Unable to cancel this order."
  )
  if (!body.data) {
    throw new Error("Updated order details were not returned.")
  }
  return body.data
}

export async function updateManagerOrderStatus(
  orderId: string,
  payload: { nextStatus: OrderStatus; codCollected?: boolean }
): Promise<ScopedOrderDetail> {
  const response = await fetch(
    `/api/v1/manager/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  )
  const body = await parseJsonResponse<ScopedOrderDetail>(
    response,
    "Unable to update order status."
  )
  if (!body.data) {
    throw new Error("Updated order details were not returned.")
  }
  return body.data
}
