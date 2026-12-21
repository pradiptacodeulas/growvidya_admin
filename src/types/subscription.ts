import type { CatalogCounts, PaginationMeta } from "@/types/pagination"

export type BillingCycle = string

export interface BillingCycleMeta {
  id?: number
  code: string
  label: string
  short_label: string
  shortLabel?: string
  suffix: string
  duration_type: string
  duration_value: number
  months: number
  rank: number
  status: number
  default_duration_text?: string
}

export interface SubscriptionItem {
  id?: number
  sub_id?: number
  item_name: string
  item_code?: string | null
  item_type?: "module" | "feature" | string
  description?: string | null
  status: 1 | 2
  created_at?: string
  updated_at?: string
}

export interface SubscriptionPackage {
  id: number
  plan_name: string
  plan_code: string
  plan_group?: string | null
  tier_rank?: number
  description: string
  price: number | string
  original_price?: number | string | null
  discount_amount?: number
  discount_percent?: number
  billing_cycle: BillingCycle
  free_trial_days?: number
  max_students: number
  max_teachers?: number
  max_branches?: number
  included_storage_gb?: number
  included_sms_credits?: number
  is_popular?: 0 | 1 | boolean
  status: 1 | 2
  subscriber_count?: number
  items_count?: number
  features?: Record<string, boolean>
  cycle_meta?: {
    id?: number | null
    key?: string
    cycle?: string
    code?: string
    label: string
    short_label?: string
    shortLabel?: string
    suffix?: string
    duration_type?: string
    duration_value?: number
    months: number
    days?: number
    duration_text?: string
    durationText?: string
  } | null
  items: SubscriptionItem[]
  created_at: string
  updated_at?: string
}

export interface CreatePackagePayload {
  plan_name: string
  plan_code: string
  plan_group?: string
  tier_rank?: number
  description?: string
  price: number | string
  original_price?: number | string | null
  billing_cycle: BillingCycle
  free_trial_days?: number
  max_students: number
  included_storage_gb?: number
  included_sms_credits?: number
  is_popular?: 0 | 1
  status?: 1 | 2
  items?: SubscriptionItem[]
}

export interface UpdatePackagePayload {
  plan_name?: string
  plan_code?: string
  plan_group?: string
  tier_rank?: number
  description?: string
  price?: number | string
  original_price?: number | string | null
  billing_cycle?: BillingCycle
  free_trial_days?: number
  max_students?: number
  included_storage_gb?: number
  included_sms_credits?: number
  is_popular?: 0 | 1
  status?: 1 | 2
  items?: SubscriptionItem[]
}

export interface CreateItemPayload {
  item_name: string
  item_code?: string | null
  item_type?: "module" | "feature" | string
  description?: string | null
  status?: 1 | 2
}

export interface PackagesApiResponse {
  success: boolean
  message: string
  data: SubscriptionPackage[]
}

/** Global (unfiltered) package catalog totals, plus subscription item totals. */
export interface PackageCounts extends CatalogCounts {
  total_items: number
  active_items: number
}

/** Paginated response of GET /packages */
export interface PackagesListResult {
  packages: SubscriptionPackage[]
  pagination: PaginationMeta
  counts: PackageCounts
  meta?: {
    billing_cycles?: BillingCycleMeta[]
  }
}

/** Query params accepted by GET /packages */
export interface PackagesListParams {
  search?: string
  status?: number | string
  billing_cycle?: string
  page?: number
  limit?: number
}

export interface SinglePackageApiResponse {
  success: boolean
  message: string
  data: SubscriptionPackage
}

export interface PackageItemsApiResponse {
  success: boolean
  message: string
  data: SubscriptionItem[]
}

export interface SingleItemApiResponse {
  success: boolean
  message: string
  data: SubscriptionItem
}

export type SchoolSubscriptionStatus =
  | "pending"
  | "active"
  | "trial"
  | "expired"
  | "suspended"
  | "rejected"
  | "superseded"

export type SchoolPaymentStatus = "completed" | "pending" | "failed"

export interface OrderInvoiceLineItem {
  category: string
  title: string
  description?: string
  quantity: number
  unit_price: number
  total?: number
  total_price?: number
}

export interface OrderInvoiceDetails {
  id: number
  order_no: string
  invoice_no?: string | null
  school_id?: number | null
  school_name?: string | null
  school_code?: string | null
  school_email?: string | null
  school_phone?: string | null
  school_address?: string | null
  order_type: string
  action_type: string
  plan_id?: number | null
  plan_name?: string | null
  billing_cycle?: string | null
  plan_amount: number
  storage_amount?: number
  machines_amount?: number
  rfid_amount?: number
  notifications_amount?: number
  addons_amount?: number
  subtotal_amount: number
  coupon_code?: string | null
  discount_amount: number
  taxable_amount?: number
  tax_type?: "none" | "intra_state" | "inter_state" | string
  billing_state_id?: number | null
  billing_state_name?: string | null
  cgst_percentage?: number
  cgst_amount?: number
  sgst_percentage?: number
  sgst_amount?: number
  igst_percentage?: number
  igst_amount?: number
  tax_percentage?: number
  tax_amount: number
  grand_total: number
  currency: string
  payment_method: string
  razorpay_order_id?: string | null
  razorpay_payment_id?: string | null
  utr_number?: string | null
  bank_account_id?: number | null
  company_bank_account?: {
    id?: number | null
    account_title?: string | null
    beneficiary_name?: string | null
    account_number?: string | null
    bank_name?: string | null
    branch_name?: string | null
    ifsc_code?: string | null
    upi_id?: string | null
  } | null
  shipping_address?: string | null
  status: string
  failure_code?: string | null
  failure_reason?: string | null
  subscription_id?: number | null
  start_date?: string | null
  end_date?: string | null
  subscription_status?: string | null
  verification_notes?: string | null
  paid_at?: string | null
  created_at?: string | null
  line_items: OrderInvoiceLineItem[]
}

export interface SubscriptionAuditLog {
  id: number
  school_id: number
  subscription_id?: number | null
  payment_order_id?: number | null
  action: string
  actor_type: string
  actor_id?: number | null
  old_plan_id?: number | null
  new_plan_id?: number | null
  old_status?: string | null
  new_status?: string | null
  old_end_date?: string | null
  new_end_date?: string | null
  amount?: number | string | null
  notes?: string | null
  reason?: string | null
  previous_state_json?: string | Record<string, unknown> | null
  new_state_json?: string | Record<string, unknown> | null
  created_at: string
}

export interface SubscriptionBranchUsage {
  id: number
  branch_name: string
  branch_code: string
  is_main_branch: number
  status: number
  principal_name?: string | null
  head_name?: string | null
  head_email?: string | null
  head_phone?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  created_at?: string | null
  student_count: number
  active_students: number
  teacher_count: number
  active_teachers: number
  staff_count: number
  active_staff: number
  class_count: number
  active_classes: number
  used_storage_bytes: number
  used_storage_formatted: string
  used_storage_mb_formatted: string
  files_count: number
  materials_count: number
  documents_count: number
}

export interface SubscriptionStorageAddon {
  order_id: number
  order_no: string
  plan_name: string
  quantity: number
  capacity_mb: number
  capacity_gb: number
  end_date?: string | null
}

export interface SubscriptionStorageCategory {
  category: string
  label: string
  bytes: number
  fileCount: number
  mb: number
  mbFormatted: string
  formatted: string
}

export interface SubscriptionSchoolAdmin {
  id: number
  name: string
  email?: string | null
  phone?: string | null
  status: number
}

export interface SubscriptionRenewalRecord {
  id: number
  plan_id: number
  plan_name: string | null
  plan_code: string | null
  billing_cycle: BillingCycle | null
  status: SchoolSubscriptionStatus
  payment_status: SchoolPaymentStatus
  amount_paid: number | string
  start_date: string | null
  end_date: string | null
  invoice_no: string | null
  payment_gateway: string | null
  renewed_at: string | null
  created_at: string | null
}

export interface SubscriptionRenewalSummary {
  renewal_count: number
  pending_renewal_count: number
  last_renewed_at: string | null
  renewals: SubscriptionRenewalRecord[]
}

export interface SubscriptionHistoryEntry {
  id: number
  plan_id: number
  plan_name: string | null
  plan_code: string | null
  billing_cycle: BillingCycle | null
  action_type: string | null
  renewal_number: number | null
  status: SchoolSubscriptionStatus
  payment_status: SchoolPaymentStatus
  plan_amount?: number | string | null
  addons_amount?: number | string | null
  amount_paid: number | string
  original_amount?: number | string | null
  discount_amount?: number | string | null
  coupon_code?: string | null
  payment_gateway?: string | null
  payment_transaction_id?: string | null
  invoice_no?: string | null
  order_no?: string | null
  company_bank_name?: string | null
  company_account_number?: string | null
  company_ifsc_code?: string | null
  start_date: string | null
  end_date: string | null
  purchase_date: string | null
  renewal_date: string | null
  verified_at: string | null
  created_at: string | null
}

export interface SubscriptionUsageSummary {
  registration_type: "single" | "multiple" | string
  branches: {
    total_count: number
    active_count: number
    inactive_count: number
    items: SubscriptionBranchUsage[]
  }
  storage: {
    base_storage_gb: number
    addon_storage_gb: number
    addon_storage_mb: number
    allocated_gb: number
    allocated_bytes: number
    allocated_formatted: string
    used_bytes: number
    used_formatted: string
    used_mb_formatted: string
    remaining_bytes: number
    remaining_formatted: string
    usage_percent: number
    is_over_limit: boolean
    total_files_count: number
    active_addons: SubscriptionStorageAddon[]
    categories_breakdown: SubscriptionStorageCategory[]
    school_wide_usage: {
      bytes: number
      formatted: string
      mb_formatted: string
      files_count: number
      materials_count: number
      documents_count: number
    }
  }
  students: {
    registered_count: number
    active_count: number
    inactive_count: number
    max_limit: number
    is_unlimited: boolean
    remaining_slots: number | null
    usage_percent: number | null
    is_over_limit: boolean
  }
  teachers: {
    total_count: number
    active_count: number
  }
  staff: {
    total_count: number
    active_count: number
  }
  classes: {
    total_count: number
    active_count: number
  }
  parents: {
    total_count: number
    active_count: number
  }
  sms_wallet: {
    sms_balance: number
    total_sms_purchased: number
    total_sms_used: number
  }
}

export interface SchoolSubscription {
  id: number
  school_id: number
  school_name: string
  school_code: string
  school_email?: string | null
  school_phone?: string | null
  school_address?: string | null
  registration_type?: "single" | "multiple" | string | null
  school_status?: number | null
  school_website?: string | null
  school_type?: string | null
  affiliation_board?: string | null
  medium_of_instruction?: string | null
  established_year?: number | string | null
  school_created_at?: string | null
  school_admin?: SubscriptionSchoolAdmin | null
  usage_summary?: SubscriptionUsageSummary | null
  plan_id: number
  plan_name: string
  plan_code?: string
  tier_rank?: number
  included_storage_gb?: number
  plan_price: number | string
  billing_cycle: BillingCycle
  free_trial_days?: number
  cycle_meta?: SubscriptionPackage["cycle_meta"] | BillingCycleMeta | null
  max_students?: number
  max_teachers?: number
  action_type?: string
  plan_amount?: number | string | null
  addons_amount?: number | string | null
  amount_paid: number | string
  original_amount?: number | string | null
  discount_amount?: number | string
  coupon_id?: number | null
  coupon_code?: string | null
  payment_gateway?: string
  payment_transaction_id?: string | null
  payment_order_id?: number | null
  order_no?: string | null
  utr_number?: string | null
  bank_account_id?: number | null
  company_bank_name?: string | null
  company_bank_title?: string | null
  company_bank_beneficiary?: string | null
  company_account_number?: string | null
  company_ifsc_code?: string | null
  invoice_no?: string | null
  payment_status: SchoolPaymentStatus
  status: SchoolSubscriptionStatus
  start_date: string
  end_date: string
  verification_notes?: string | null
  verified_by?: number | null
  verified_by_name?: string | null
  verified_at?: string | null
  rejection_reason?: string | null
  order_details?: OrderInvoiceDetails | null
  audit_logs?: SubscriptionAuditLog[]
  renewal_count?: number
  renewal_summary?: SubscriptionRenewalSummary
  subscription_history?: SubscriptionHistoryEntry[]
  created_at: string
  updated_at?: string | null
}

export interface SubscriptionCounts {
  total: number
  pending: number
  active: number
  expired: number
  suspended: number
  trial: number
  rejected?: number
}

export interface SubscriptionsPagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface SubscriptionsListResult {
  subscriptions: SchoolSubscription[]
  pagination: SubscriptionsPagination
  counts: SubscriptionCounts
  meta?: {
    billing_cycles?: BillingCycleMeta[]
  }
}

export interface AssignSubscriptionOptionsResult {
  schools: SchoolLookupItem[]
  packages: SubscriptionPackage[]
  billing_cycles: BillingCycleMeta[]
}

export interface ApproveSubscriptionPayload {
  verificationNotes?: string
  startDate?: string
  endDate?: string
}

export interface RejectSubscriptionPayload {
  rejectionReason?: string
}

export interface ManualAssignSubscriptionPayload {
  school_id: number
  plan_id: number
  custom_end_date?: string | null
  amount_paid?: number
  reason: string
}

export interface SchoolLookupItem {
  id: number
  school_name: string
  school_code: string
  email?: string | null
  phone_number?: string | null
  plan_name?: string | null
  subscription_status?: string | null
  student_count?: number
  active_students?: number
  teacher_count?: number
  active_teachers?: number
  staff_count?: number
  active_staff?: number
  branch_count?: number
  active_branches?: number
}
