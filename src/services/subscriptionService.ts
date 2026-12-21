import { API_BASE_URL, SERVER_BASE_URL } from "@/config/api"
import { encodeParam } from "@/utils/idHelper"
import {
  openPdfLoadingTab,
  openSubscriptionTaxInvoiceInTab,
} from "@/pdf/subscriptionTaxInvoicePdf"
import type {
  SubscriptionPackage,
  SubscriptionItem,
  CreatePackagePayload,
  UpdatePackagePayload,
  CreateItemPayload,
  SchoolSubscription,
  SubscriptionsListResult,
  AssignSubscriptionOptionsResult,
  PackagesListResult,
  PackagesListParams,
  ApproveSubscriptionPayload,
  RejectSubscriptionPayload,
  ManualAssignSubscriptionPayload,
  OrderInvoiceDetails,
  SchoolLookupItem,
} from "@/types/subscription"

/**
 * Return current YYYY-MM-DD date string in Asia/Kolkata (IST) with zero UTC offset shift
 */
export function getTodayDateIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

/**
 * Normalize a MySQL DATE / DATETIME / ISO string into YYYY-MM-DD in Asia/Kolkata (IST)
 */
export function normalizeDateStrIST(dateInput?: string | Date | null): string | null {
  if (!dateInput) return null
  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim()
    const directMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s|$)/)
    if (directMatch) {
      return `${directMatch[1]}-${directMatch[2]}-${directMatch[3]}`
    }
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (isNaN(d.getTime())) return typeof dateInput === "string" ? dateInput : null
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d)
}

/**
 * Compute end date dynamically from billing_cycle_master metadata (duration_type & duration_value)
 * and plan free_trial_days using pure integer calendar math (zero hardcoded cycles or trial days).
 */
export function computeDynamicCycleEndDate(
  startStr: string,
  cycleMeta?: {
    code?: string
    duration_type?: string
    duration_value?: number
    months?: number
  } | null,
  freeTrialDays?: number | null
): string {
  const cleanStart = normalizeDateStrIST(startStr) || getTodayDateIST()
  const match = cleanStart.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return cleanStart

  const year = parseInt(match[1], 10)
  const month = parseInt(match[2], 10)
  const day = parseInt(match[3], 10)

  const code = String(cycleMeta?.code || "").toLowerCase()
  const durType = String(
    cycleMeta?.duration_type || (code === "trial" ? "days" : "months")
  ).toLowerCase()

  if (durType === "days" || code === "trial") {
    const customDays = Number(freeTrialDays)
    const daysToAdd =
      !isNaN(customDays) && customDays > 0
        ? Math.floor(customDays)
        : Math.max(0, Number(cycleMeta?.duration_value) || 0)
    const utc = new Date(Date.UTC(year, month - 1, day))
    utc.setUTCDate(utc.getUTCDate() + daysToAdd)
    return utc.toISOString().slice(0, 10)
  }

  const monthsToAdd = Math.max(
    0,
    Number(cycleMeta?.duration_value ?? cycleMeta?.months) || 0
  )
  const totalMonths = year * 12 + (month - 1) + monthsToAdd
  const targetYear = Math.floor(totalMonths / 12)
  const targetMonthIndex = totalMonths % 12
  const maxDayInTargetMonth = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate()
  const targetDay = Math.min(day, maxDayInTargetMonth)

  const y = String(targetYear).padStart(4, "0")
  const m = String(targetMonthIndex + 1).padStart(2, "0")
  const dStr = String(targetDay).padStart(2, "0")
  return `${y}-${m}-${dStr}`
}

/**
 * Format billing cycle label dynamically from cycle_meta without static hardcoded switch statements
 */
export function formatDynamicCycleLabel(
  cycle?: string | null,
  cycleMeta?: { label?: string; short_label?: string; shortLabel?: string } | null
): string {
  if (cycleMeta?.label) return cycleMeta.label
  if (cycleMeta?.short_label) return cycleMeta.short_label
  if (cycleMeta?.shortLabel) return cycleMeta.shortLabel
  if (!cycle) return "—"
  return cycle
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

/**
 * Compute exact calendar days remaining in IST relative to today
 */
export function getDaysRemainingIST(endDateStr?: string | null): number | null {
  const cleanEnd = normalizeDateStrIST(endDateStr)
  if (!cleanEnd) return null
  const cleanToday = getTodayDateIST()
  const [ey, em, ed] = cleanEnd.split("-").map(Number)
  const [ty, tm, td] = cleanToday.split("-").map(Number)
  if (!ey || !ty) return null
  const endUtc = Date.UTC(ey, em - 1, ed)
  const todayUtc = Date.UTC(ty, tm - 1, td)
  return Math.round((endUtc - todayUtc) / (1000 * 60 * 60 * 24))
}

function getAuthHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }
  if (token) {
    const cleanToken = token.startsWith("Bearer ") ? token.slice(7) : token
    headers["Authorization"] = `Bearer ${cleanToken}`
  }
  return headers
}

async function handleResponse<T>(res: Response, fallbackMessage: string): Promise<T> {
  if (!res.ok) {
    let errorMessage = `Request failed with status ${res.status}`
    try {
      const errJson = await res.json()
      if (errJson.message) {
        errorMessage = errJson.message
      }
    } catch {
      // Ignore JSON parse error
    }
    const error = new Error(errorMessage) as Error & { status?: number }
    error.status = res.status
    throw error
  }

  const json = await res.json()
  if (json.success === false) {
    throw new Error(json.message || fallbackMessage)
  }
  return json.data as T
}

/**
 * List packages (server-paginated) with optional search, filters, page and limit
 */
export async function fetchPackagesApi(
  token: string,
  params?: PackagesListParams
): Promise<PackagesListResult> {
  const query = new URLSearchParams()
  if (params?.search && params.search.trim()) {
    query.set("search", params.search.trim())
  }
  if (params?.status !== undefined && params.status !== "" && params.status !== "all") {
    query.set("status", String(params.status))
  }
  if (params?.billing_cycle && params.billing_cycle !== "all") {
    query.set("billing_cycle", params.billing_cycle)
  }
  if (params?.page) {
    query.set("page", String(params.page))
  }
  if (params?.limit) {
    query.set("limit", String(params.limit))
  }

  const queryString = query.toString() ? `?${query.toString()}` : ""
  const response = await fetch(`${API_BASE_URL}/packages${queryString}`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })

  return handleResponse<PackagesListResult>(response, "Failed to retrieve subscription packages.")
}

/**
 * Get details of a single package with all items
 */
export async function fetchPackageByIdApi(
  token: string,
  id: number
): Promise<SubscriptionPackage> {
  const response = await fetch(`${API_BASE_URL}/packages/${id}`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })

  return handleResponse<SubscriptionPackage>(response, "Failed to retrieve package details.")
}

/**
 * Create a new package with nested items
 */
export async function createPackageApi(
  token: string,
  payload: CreatePackagePayload
): Promise<SubscriptionPackage> {
  const response = await fetch(`${API_BASE_URL}/packages`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<SubscriptionPackage>(response, "Failed to create subscription package.")
}

/**
 * Update package and synchronize items
 */
export async function updatePackageApi(
  token: string,
  id: number,
  payload: UpdatePackagePayload
): Promise<SubscriptionPackage> {
  const response = await fetch(`${API_BASE_URL}/packages/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<SubscriptionPackage>(response, "Failed to update subscription package.")
}

/**
 * Delete package (soft-deactivates if referenced by schools, hard-deletes otherwise)
 */
export async function deletePackageApi(
  token: string,
  id: number
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/packages/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(token),
  })

  if (!response.ok) {
    let errorMessage = `Failed to delete package (status ${response.status})`
    try {
      const errJson = await response.json()
      if (errJson.message) errorMessage = errJson.message
    } catch {
      // Ignore
    }
    throw new Error(errorMessage)
  }

  const json = await response.json()
  return { success: true, message: json.message || "Package deleted successfully." }
}

/**
 * Toggle package status (1 = Active, 2 = Inactive)
 */
export async function togglePackageStatusApi(
  token: string,
  id: number,
  status: 1 | 2
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/packages/${id}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(token),
    body: JSON.stringify({ status }),
  })

  if (!response.ok) {
    let errorMessage = `Failed to toggle package status (status ${response.status})`
    try {
      const errJson = await response.json()
      if (errJson.message) errorMessage = errJson.message
    } catch {
      // Ignore
    }
    throw new Error(errorMessage)
  }

  const json = await response.json()
  return { success: true, message: json.message || "Status updated successfully." }
}

/**
 * Get items of a specific package
 */
export async function fetchPackageItemsApi(
  token: string,
  packageId: number
): Promise<SubscriptionItem[]> {
  const response = await fetch(`${API_BASE_URL}/packages/${packageId}/items`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })

  return handleResponse<SubscriptionItem[]>(response, "Failed to fetch package items.")
}

/**
 * Add an individual child item to a package
 */
export async function addItemToPackageApi(
  token: string,
  packageId: number,
  item: CreateItemPayload
): Promise<SubscriptionItem> {
  const response = await fetch(`${API_BASE_URL}/packages/${packageId}/items`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(item),
  })

  return handleResponse<SubscriptionItem>(response, "Failed to add item to package.")
}

/**
 * Update an existing child item
 */
export async function updateItemApi(
  token: string,
  itemId: number,
  item: Partial<CreateItemPayload>
): Promise<SubscriptionItem> {
  const response = await fetch(`${API_BASE_URL}/packages/items/${itemId}`, {
    method: "PUT",
    headers: getAuthHeaders(token),
    body: JSON.stringify(item),
  })

  return handleResponse<SubscriptionItem>(response, "Failed to update item.")
}

/**
 * Delete a child item
 */
export async function deleteItemApi(
  token: string,
  itemId: number
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/packages/items/${itemId}`, {
    method: "DELETE",
    headers: getAuthHeaders(token),
  })

  if (!response.ok) {
    let errorMessage = `Failed to delete item (status ${response.status})`
    try {
      const errJson = await response.json()
      if (errJson.message) errorMessage = errJson.message
    } catch {
      // Ignore
    }
    throw new Error(errorMessage)
  }

  const json = await response.json()
  return { success: true, message: json.message || "Item deleted successfully." }
}

/**
 * Toggle child item status (1 = Active, 2 = Inactive)
 */
export async function toggleItemStatusApi(
  token: string,
  itemId: number,
  status: 1 | 2
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/packages/items/${itemId}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(token),
    body: JSON.stringify({ status }),
  })

  if (!response.ok) {
    let errorMessage = `Failed to toggle item status (status ${response.status})`
    try {
      const errJson = await response.json()
      if (errJson.message) errorMessage = errJson.message
    } catch {
      // Ignore
    }
    throw new Error(errorMessage)
  }

  const json = await response.json()
  return { success: true, message: json.message || "Item status updated." }
}

/**
 * Public plans listing from school/public endpoint
 */
export async function fetchPublicPlansApi(): Promise<SubscriptionPackage[]> {
  const response = await fetch(`${SERVER_BASE_URL}/api/v1/saas/plans`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  })

  return handleResponse<SubscriptionPackage[]>(response, "Failed to retrieve public subscription plans.")
}

/**
 * Fetch schools, active packages, and billing cycles for Manual Plan Assignment
 * Accessible to admins with subscriptions OR schools permissions (avoids 403 on /packages or /schools)
 */
export async function fetchAssignSubscriptionOptionsApi(
  token: string,
  search = ""
): Promise<AssignSubscriptionOptionsResult> {
  const query = new URLSearchParams()
  if (search.trim()) query.set("search", search.trim())
  const qs = query.toString() ? `?${query.toString()}` : ""
  const response = await fetch(`${API_BASE_URL}/subscriptions/assign-options${qs}`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })
  return handleResponse<AssignSubscriptionOptionsResult>(
    response,
    "Failed to retrieve manual assignment options."
  )
}

/**
 * Fetch schools lookup for Manual Plan Assignment
 */
export async function fetchSchoolsLookupApi(
  token: string,
  search = ""
): Promise<SchoolLookupItem[]> {
  const res = await fetchAssignSubscriptionOptionsApi(token, search)
  return res?.schools || []
}

/**
 * Super Admin: Manual Plan Assignment / Enterprise Override (Audit-logged)
 */
export async function manualAssignSubscriptionApi(
  token: string,
  payload: ManualAssignSubscriptionPayload
): Promise<SchoolSubscription> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/manual-assign`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })
  return handleResponse<SchoolSubscription>(
    response,
    "Failed to manually assign subscription plan."
  )
}

/**
 * Super Admin: Fetch Printable Invoice by Order No / Invoice No
 */
export async function fetchSubscriptionInvoiceApi(
  token: string,
  orderNo: string | number
): Promise<OrderInvoiceDetails> {
  const response = await fetch(
    `${API_BASE_URL}/subscriptions/orders/${encodeURIComponent(String(orderNo))}/invoice`,
    {
      method: "GET",
      headers: getAuthHeaders(token),
    }
  )
  return handleResponse<OrderInvoiceDetails>(response, "Failed to retrieve order invoice details.")
}

/**
 * Super Admin: Open Backend-Generated Tax Invoice PDF in a Separate Browser Tab
 */
export async function openSubscriptionInvoicePdfInNewTab(
  token: string,
  orderNo: string | number
): Promise<void> {
  const cleanToken = token.startsWith("Bearer ") ? token.slice(7) : token
  const viewerTab = openPdfLoadingTab(`Tax Invoice - ${orderNo}`)
  try {
    const response = await fetch(
      `${API_BASE_URL}/subscriptions/orders/${encodeURIComponent(String(orderNo))}/invoice-pdf?format=json`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${cleanToken}`,
        },
      }
    )

    if (!response.ok) {
      let errorMessage = `Failed to load invoice data (status ${response.status})`
      try {
        const errJson = await response.json()
        if (errJson.message) errorMessage = errJson.message
      } catch {
        // Ignore parse error
      }
      throw new Error(errorMessage)
    }

    const json = await response.json()
    const payload = json?.data || json
    await openSubscriptionTaxInvoiceInTab(payload, viewerTab)
  } catch (err) {
    if (viewerTab && !viewerTab.closed) viewerTab.close()
    throw err
  }
}

/**
 * Fetch all school subscriptions with filters (search, status, paymentStatus, page, limit)
 */
export async function fetchSubscriptionsApi(
  token: string,
  params?: {
    search?: string
    status?: string
    paymentStatus?: string
    planId?: number | string
    page?: number
    limit?: number
  }
): Promise<SubscriptionsListResult> {
  const query = new URLSearchParams()
  if (params?.search && params.search.trim()) {
    query.set("search", params.search.trim())
  }
  if (params?.status && params.status !== "all") {
    query.set("status", params.status)
  }
  if (params?.paymentStatus && params.paymentStatus !== "all") {
    query.set("paymentStatus", params.paymentStatus)
  }
  if (params?.planId && params.planId !== "all") {
    query.set("planId", String(params.planId))
  }
  if (params?.page) {
    query.set("page", String(params.page))
  }
  if (params?.limit) {
    query.set("limit", String(params.limit))
  }

  const queryString = query.toString() ? `?${query.toString()}` : ""
  const response = await fetch(`${API_BASE_URL}/subscriptions${queryString}`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })

  return handleResponse<SubscriptionsListResult>(response, "Failed to retrieve school subscriptions.")
}

/**
 * Get details of a single school subscription
 */
export async function fetchSubscriptionByIdApi(
  token: string,
  id: number | string
): Promise<SchoolSubscription> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/${encodeURIComponent(encodeParam(id))}`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })

  return handleResponse<SchoolSubscription>(response, "Failed to retrieve subscription details.")
}

/**
 * Super Admin: Approve a pending subscription plan
 */
export async function approveSubscriptionApi(
  token: string,
  id: number,
  payload: ApproveSubscriptionPayload = {}
): Promise<SchoolSubscription> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/${encodeURIComponent(encodeParam(id))}/approve`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<SchoolSubscription>(response, "Failed to approve subscription plan.")
}

/**
 * Super Admin: Reject a pending subscription plan
 */
export async function rejectSubscriptionApi(
  token: string,
  id: number,
  payload: RejectSubscriptionPayload = {}
): Promise<SchoolSubscription> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/${encodeURIComponent(encodeParam(id))}/reject`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<SchoolSubscription>(response, "Failed to reject subscription request.")
}

/**
 * Super Admin: Verify / update subscription status
 */
export async function verifySubscriptionApi(
  token: string,
  id: number,
  payload: {
    paymentStatus: string
    status: string
    verificationNotes?: string
    startDate?: string
    endDate?: string
  }
): Promise<SchoolSubscription> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/${encodeURIComponent(encodeParam(id))}/verify`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<SchoolSubscription>(response, "Failed to verify subscription.")
}

/**
 * Super Admin: Extend subscription
 */
export async function extendSubscriptionApi(
  token: string,
  id: number,
  payload: { endDate: string; notes?: string }
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/${encodeURIComponent(encodeParam(id))}/extend`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<{ success: boolean; message: string }>(response, "Failed to extend subscription.")
}

/**
 * Super Admin: Update subscription status (Active, Inactive/Suspended, etc.)
 */
export async function updateSubscriptionStatusApi(
  token: string,
  id: number,
  payload: { status: "active" | "suspended" | "expired" | "trial" | "inactive"; notes?: string }
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/subscriptions/${encodeURIComponent(encodeParam(id))}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(token),
    body: JSON.stringify(payload),
  })

  return handleResponse<{ success: boolean; message: string }>(
    response,
    "Failed to update subscription status."
  )
}

/**
 * Super Admin: Verify & Approve an Offline UTR Payment Order (activates digital entitlements & approves pending hardware)
 */
export async function approvePaymentOrderApi(
  token: string,
  orderId: number,
  verificationNotes?: string
): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}/payment-orders/${orderId}/approve`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify({
      verification_notes: verificationNotes || "Offline UTR payment order verified by Super Admin",
    }),
  })
  return handleResponse<unknown>(response, "Failed to verify and approve payment order.")
}

/**
 * Super Admin: Reject an Offline UTR Payment Order
 */
export async function rejectPaymentOrderApi(
  token: string,
  orderId: number,
  rejectionReason?: string
): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}/payment-orders/${orderId}/reject`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: JSON.stringify({
      rejection_reason: rejectionReason || "Offline UTR payment order rejected by Super Admin",
    }),
  })
  return handleResponse<unknown>(response, "Failed to reject payment order.")
}

export interface DashboardStatsResponse {
  schools: {
    total: number
    active: number
    inactive: number
    thisMonth: number
  }
  subscriptions: {
    total: number
    active: number
    trial: number
    pending: number
    expired: number
    suspended: number
    pendingPayments: number
    totalRevenue: number
    thisMonthRevenue: number
    totalDiscount: number
  }
  revenueSummary: {
    totalPlatformRevenue: number
    thisMonthPlatformRevenue: number
    subscriptionRevenue: number
    addonRevenue: number
    storageRevenue: number
    machineRevenue: number
    rfidRevenue: number
    notificationRevenue?: number
  }
  addonBuyers: {
    storage: {
      totalOrders: number
      totalQuantity: number
      totalRevenue: number
      pendingCount: number
      activeCount: number
      expiredCount: number
      cancelledCount: number
    }
    attendanceMachines: {
      totalOrders: number
      totalQuantity: number
      totalRevenue: number
      pendingCount: number
      approvedCount: number
      dispatchedCount: number
      deliveredCount: number
      cancelledCount: number
    }
    rfidCards: {
      totalOrders: number
      totalQuantity: number
      totalRevenue: number
      pendingCount: number
      approvedCount: number
      dispatchedCount: number
      deliveredCount: number
      cancelledCount: number
    }
  }
  supportTickets: {
    total: number
    open: number
    inProgress: number
    resolved: number
    closed: number
    urgentOpen: number
    priorities: {
      urgent: number
      high: number
      medium: number
      low: number
    }
  }
  planDistribution: Array<{
    id: number
    plan_name: string
    plan_code: string
    billing_cycle: string
    tier_rank?: number
    price: number
    total_subscribers: number
    active_subscribers: number
    total_revenue: number
  }>
  monthlyTrends: Array<{
    monthKey: string
    label: string
    subscriptionRevenue: number
    addonRevenue: number
    totalRevenue: number
    newSchools: number
    newSubscriptions: number
  }>
  packages: {
    total: number
    active: number
  }
  coupons: {
    total: number
    active: number
    totalUsages: number
  }
  storagePlans: {
    total: number
    active: number
  }
  attendanceMachines: {
    total: number
    active: number
  }
  rfidCards: {
    total: number
    active: number
  }
  bankAccounts: {
    total: number
    active: number
  }
  recentSchools: Array<{
    id: number
    school_name: string
    school_code: string
    email: string
    phone_number: string
    status: number
    created_at: string
    subscription_status?: string
    payment_status?: string
    plan_name?: string
  }>
  pendingSubscriptions: Array<{
    id: number
    school_id: number
    plan_id: number
    school_name: string
    school_code?: string
    school_email: string
    plan_name: string
    plan_price: string | number
    amount_paid: string | number
    status: string
    payment_status: string
    created_at: string
  }>
  recentTickets: Array<{
    id: number
    ticket_number: string
    subject: string
    category: string
    priority: string
    status: string
    created_at: string
    school_name?: string
    school_code?: string
  }>
}

/**
 * Super Admin: Fetch Dashboard Overview Stats
 */
export async function fetchDashboardStatsApi(token: string): Promise<DashboardStatsResponse> {
  const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
    method: "GET",
    headers: getAuthHeaders(token),
  })

  return handleResponse<DashboardStatsResponse>(
    response,
    "Failed to retrieve dashboard statistics."
  )
}
