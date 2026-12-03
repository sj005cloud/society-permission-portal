// =====================
// Core Types for Events-Only System
// =====================

// Roles
export type Role = 'ADMIN' | 'EBOARD_MEMBER' | 'ADOAA' | 'DOAA'

// Event Status - follows EB → ADOSA → DOSA workflow
export type EventStatus =
  | 'DRAFT'
  | 'PENDING' // Submitted by EB, waiting for ADOSA
  | 'WAITING_FOR_FINAL_APPROVAL' // Approved by ADOSA, waiting for DOSA
  | 'APPROVED' // Final approval by DOSA
  | 'REJECTED' // Rejected at any stage

// Pagination
export interface PaginatedResponse<T> {
  data: Array<T>
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// =====================
// Auth Types
// =====================

export interface AuthUser {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  societyId?: string | null
  society?: Society | null
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  message: string
  user: AuthUser
}

// =====================
// Society Types
// =====================

export interface Society {
  id: string
  name: string
  abbreviation?: string
  createdAt: string
  updatedAt: string
}

// =====================
// Event Types
// =====================

export interface CreateEventRequest {
  name: string
  description?: string
  venue?: string
  dateFrom: string
  dateTo: string
  timeFrom?: string
  timeTo?: string
  tentativeBudget?: number
}

export interface UpdateEventRequest {
  name?: string
  description?: string
  venue?: string
  dateFrom?: string
  dateTo?: string
  timeFrom?: string
  timeTo?: string
  tentativeBudget?: number
}

export interface Event {
  id: string
  name: string
  description?: string | null
  venue?: string | null
  dateFrom: string
  dateTo: string
  timeFrom?: string | null
  timeTo?: string | null
  tentativeBudget?: number | null
  status: EventStatus
  permissionDocUrl?: string | null
  permissionDocName?: string | null
  eventReportUrl?: string | null
  eventReportName?: string | null
  adosaComment?: string | null
  dosaComment?: string | null
  rejectedAt?: string | null
  rejectionReason?: string | null
  societyId: string
  society?: Society
  createdByUserId: string
  createdBy?: AuthUser
  approvedByAdosaId?: string | null
  approvedByAdosa?: AuthUser | null
  approvedByDosaId?: string | null
  approvedByDosa?: AuthUser | null
  createdAt: string
  updatedAt: string
}

export type PagedEventsResponse = PaginatedResponse<Event>

// =====================
// Admin Types
// =====================

export interface CreateUserRequest {
  name: string
  email: string
  password: string
  role: Role
  societyId?: string
}

export interface UpdateUserRequest {
  name?: string
  email?: string
  role?: Role
  societyId?: string | null
  isActive?: boolean
}

export interface CreateSocietyRequest {
  name: string
  abbreviation?: string
}

export interface UpdateSocietyRequest {
  name?: string
  abbreviation?: string
}

export interface ActivityLog {
  id: string
  action: string
  entityType: string
  entityId: string
  userId: string
  user?: AuthUser
  details?: Record<string, unknown>
  createdAt: string
}

export interface DashboardStats {
  totalEvents: number
  pendingEvents: number
  approvedEvents: number
  rejectedEvents: number
  totalUsers: number
  totalSocieties: number
}
