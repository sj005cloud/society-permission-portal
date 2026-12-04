// Backend calls + adapters. The adapters turn API responses into the same shapes
// (SocietyDetail, GSEventInfo, …) the existing screens already render, so the UI itself did not need redesigning.
import { format, parseISO } from 'date-fns'
import { apiClient } from '@/services/api.client'
import { URL as API_BASE } from '@/config'
import type {
  AuthUser,
  GSEventInfo,
  PermissionItem,
  RoomInfo,
  SocietyDetail,
  SocietyInfo,
  TimelineStep,
} from './types'

const API = API_BASE.replace(/\/$/, '')

export const errMsg = (e: any, fallback = 'Something went wrong') =>
  e?.response?.data?.message ||
  e?.response?.data?.error ||
  (e?.code === 'ECONNABORTED'
    ? 'The server is waking up, please try again in a moment'
    : !e?.response && e?.code === 'ERR_NETWORK'
      ? `Cannot reach the API at ${API_BASE}. Check that the backend is running and VITE_API_URL is correct.`
      : e?.message) ||
  fallback

// ─── formatting ───
export function fmtDate(v?: string | null): string {
  if (!v) return 'TBD'
  try {
    return format(parseISO(v), 'dd-MMMM-yyyy')
  } catch {
    return v
  }
}
export const toDay = (d = new Date()) => format(d, 'yyyy-MM-dd')
export const fmtTime = (t?: string | null) => (t ? t.slice(0, 5) : '')

export const logoSrc = (url?: string | null) => (url ? `${API}${url}` : undefined)

// ─── societies ───
export async function fetchSocieties(): Promise<Array<SocietyInfo>> {
  const rows = await apiClient.get<Array<any>>('/societies')
  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    abbreviation: s.abbreviation || s.name,
    iconColor: s.iconColor || '#4285F4',
    logoUrl: s.logoUrl || undefined,
  }))
}

const stepOut = (t: any): TimelineStep => ({
  label: t.label,
  date: t.date === 'TBD' ? 'TBD' : fmtDate(t.date),
  subtext: t.subtext,
  status: t.status,
})

export function adaptEvent(e: any): GSEventInfo {
  const today = toDay()
  const category = e.dateTo < today ? 'past' : e.dateFrom <= today ? 'ongoing' : 'future'
  const approvalStatus =
    e.status === 'DRAFT' ? 'Draft' : e.status === 'REJECTED' ? 'Rejected' : e.approvalStatus
  return {
    id: e.id,
    name: e.name,
    category,
    logoUrl: logoSrc(e.logoUrl),
    startDate: fmtDate(e.dateFrom),
    endDate: fmtDate(e.dateTo),
    expectedParticipation: e.expectedParticipation ?? 0,
    description: e.description || '',
    approvalStatus,
    timeline: (e.timeline || []).map(stepOut),
    flagReason: e.feedback ? `Flagged - ${e.name}` : undefined,
    status: e.status,
    feedback: e.feedback,
    permissionId: e.permissionId,
    eventCategory: e.category,
    rawStartDate: e.dateFrom,
    rawEndDate: e.dateTo,
    rawEndTime: e.timeTo,
    budget: e.tentativeBudget,
    // keep venue for the member "upcoming events" card
    ...({ venue: e.venue } as object),
  } as GSEventInfo
}

export async function fetchSocietyDetail(societyId: string): Promise<SocietyDetail> {
  const [s, ev, perms] = await Promise.all([
    apiClient.get<any>(`/societies/${societyId}`),
    apiClient.get<{ data: Array<any> }>('/events', { params: { societyId, limit: 100 } }),
    apiClient.get<{ data: Array<any> }>('/permissions', { params: { societyId, limit: 100 } }),
  ])
  const today = toDay()
  const events = ev.data.map(adaptEvent)
  const upcoming = ev.data.filter((e) => e.status === 'CONFIRMED' && e.dateTo >= today)
  const me = s.me || { role: 'Member', joinedOn: null, nightIntime: 'No', membershipRole: 'MEMBER' }
  const profile = { role: me.role, joinedOn: fmtDate(me.joinedOn), nightIntime: me.nightIntime }

  return {
    societyId,
    myMembershipRole: me.membershipRole,
    memberCount: s.memberCount,
    activeRoomBooking: s.activeRoomBooking,
    nightIntimeExtension: s.nightIntimeExtension,
    memberProfile: profile,
    gsProfile: profile,
    leadership: s.leadership,
    coreMembers: s.coreMembers,
    executiveCommittee: s.executiveCommittee,
    regularMembers: s.regularMembers,
    members: s.members,
    hasFacultyPresidentAccount: s.hasFacultyPresidentAccount,
    events: upcoming.map((e) => ({
      id: e.id,
      name: e.name,
      startDate: fmtDate(e.dateFrom),
      endDate: fmtDate(e.dateTo),
      venue: e.venue || 'TBD',
      description: e.description || '',
    })),
    gsEvents: events,
    eventStats: {
      active: events.filter((e) => e.category === 'ongoing').length,
      pending: events.filter((e) => e.approvalStatus === 'Pending').length,
      past: events.filter((e) => e.category === 'past').length,
    },
    permissions: [],
    // everything except the per-event approval requests (those live in the Events tab)
    permissionList: perms.data.filter((p) => p.type !== 'EVENT'),
  }
}

// ─── permissions ───
export async function fetchRooms(): Promise<Array<RoomInfo>> {
  return apiClient.get('/rooms')
}

export async function uploadFile(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const r = await apiClient.post<{ id: string }>('/files', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  return r.id
}

/** Open a stored document (auth header required, so fetch as blob rather than a bare link). */
export async function openDocument(url: string) {
  const blob = await apiClient.get<Blob>(url, { responseType: 'blob' })
  const href = window.URL.createObjectURL(blob)
  window.open(href, '_blank')
}

export const permissionApi = {
  detail: (id: string) => apiClient.get<any>(`/permissions/${id}`),
  create: (body: object) => apiClient.post<any>('/permissions', body),
  update: (id: string, body: object) => apiClient.patch<any>(`/permissions/${id}`, body),
  submit: (id: string) => apiClient.post<any>(`/permissions/${id}/submit`),
  decide: (id: string, toStatus: string, comment?: string) =>
    apiClient.post<any>(`/permissions/${id}/approval`, { toStatus, comment }),
  recreate: (id: string) => apiClient.post<any>(`/permissions/${id}/recreate`),
  list: (params: object) => apiClient.get<{ data: Array<PermissionItem>; meta: any }>('/permissions', { params }),
}

export const eventApi = {
  create: (body: object) => apiClient.post<any>('/events', body),
  update: (id: string, body: object) => apiClient.patch<any>(`/events/${id}`, body),
  submit: (id: string) => apiClient.post<any>(`/events/${id}/submit`),
  recreate: (id: string) => apiClient.post<any>(`/events/${id}/recreate`),
  list: (params: object) => apiClient.get<{ data: Array<any> }>('/events', { params }),
}

export interface ProvisionResult {
  message: string
  provisioned: boolean
  activationUrl?: string
  expiresAt?: string
}

export interface PersonProfile { userId: string; name: string; rollNumber: string | null; hostel: string | null; email: string }
export interface SocietyBudget {
  societyId: string
  sanctioned: number
  utilised: number
  remaining: number
  overBudgetBy: number
  warnings: Array<{ code: string; message: string }>
}

export const societyApi = {
  budget: (id: string) => apiClient.get<SocietyBudget>(`/societies/${id}/budget`),
  person: (id: string, userId: string) => apiClient.get<PersonProfile>(`/societies/${id}/people/${userId}`),
  leave: (id: string) => apiClient.delete(`/societies/${id}/leave`),
  addMember: (id: string, body: { name: string; email: string; role: string; title?: string }) =>
    apiClient.post<ProvisionResult>(`/societies/${id}/members`, body),
  addGeneralSecretary: (id: string, body: { name: string; email: string }) =>
    apiClient.post<ProvisionResult>(`/societies/${id}/general-secretaries`, body),
}

/** Team info only (faculty viewing a society, or anyone who just needs the people list). */
export async function fetchSocietyTeam(societyId: string): Promise<SocietyDetail> {
  const s = await apiClient.get<any>(`/societies/${societyId}`)
  const empty = { role: '', joinedOn: '', nightIntime: '' }
  return {
    societyId,
    myMembershipRole: s.me?.membershipRole,
    memberCount: s.memberCount,
    activeRoomBooking: s.activeRoomBooking,
    nightIntimeExtension: s.nightIntimeExtension,
    memberProfile: empty,
    gsProfile: empty,
    leadership: s.leadership,
    coreMembers: s.coreMembers,
    executiveCommittee: s.executiveCommittee,
    regularMembers: s.regularMembers,
    members: s.members,
    hasFacultyPresidentAccount: s.hasFacultyPresidentAccount,
    events: [],
    gsEvents: [],
    eventStats: { active: 0, pending: 0, past: 0 },
    permissions: [],
  }
}

// ─── uploaded images served by the API (avatars) ───
export const assetSrc = (url?: string | null) => (url && url.startsWith('/public/') ? `${API}${url}` : url || undefined)

/** fetch() against the API with the signed-in user's bearer token (for pages that use fetch directly). */
export function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  const token = typeof window !== 'undefined' ? window.sessionStorage.getItem('student_token') : null
  if (token) headers.set('Authorization', `Bearer ${token}`)
  return fetch(`${API}${path}`, { ...init, headers, credentials: 'include' })
}

// ─── notifications ───
export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string | null
  permissionId: string | null
  eventId: string | null
  societyId: string | null
  readAt: string | null
  createdAt: string
}
export const notificationApi = {
  list: () => apiClient.get<{ data: Array<NotificationItem>; unreadCount: number }>('/notifications'),
}

// ─── account activation ───
export const activationApi = {
  check: (token: string) => apiClient.get<{ name: string; email: string; society?: string; role?: string }>(`/auth/activation/${encodeURIComponent(token)}`),
  activate: (token: string, password: string) => apiClient.post<{ token: string; user: any }>('/auth/activate', { token, password }),
}

// ─── official permission document (PDF) ───
export async function openOfficialDocument(permissionId: string, download = false) {
  const blob = await apiClient.get<Blob>(`/permissions/${permissionId}/official-document`, {
    responseType: 'blob',
    params: download ? { download: 'true' } : {},
  })
  const href = window.URL.createObjectURL(blob)
  if (download) {
    const a = document.createElement('a')
    a.href = href
    a.download = `permission-${permissionId}.pdf`
    a.click()
  } else window.open(href, '_blank')
  setTimeout(() => window.URL.revokeObjectURL(href), 60_000)
}
export const regenerateOfficialDocument = (permissionId: string) =>
  apiClient.post(`/permissions/${permissionId}/official-document/regenerate`)

export type { AuthUser }
