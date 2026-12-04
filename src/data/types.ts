// ─── Shared Types ───

// 'faculty' covers Faculty President, ADOSA and DOSA (the three approval levels)
export type UserRole = 'member' | 'gen_sec' | 'faculty'
export type ApiRole = 'STUDENT' | 'FACULTY_PRESIDENT' | 'ADOSA' | 'DOSA' | 'ADMIN'

export interface AuthUser {
  name: string
  shortName: string
  email: string
  avatar: string
  role: UserRole
  // added by the backend integration
  id?: string
  apiRole?: ApiRole
}

export interface SocietyInfo {
  id: string
  name: string
  abbreviation: string
  iconColor: string
  // official logo (https URL stored with the society); undefined when none is on record
  logoUrl?: string
}

export interface LeaderMember {
  role: string
  name: string
  userId?: string
}

export interface EventInfo {
  id: string
  name: string
  startDate: string
  endDate: string
  venue: string
  description: string
}

export interface TimelineStep {
  label: string
  date: string
  subtext: string
  status: 'completed' | 'pending' | 'current' | 'flagged'
}

export interface GSEventInfo {
  id: string
  name: string
  category: 'ongoing' | 'future' | 'past'
  logoUrl?: string
  startDate: string
  endDate: string
  expectedParticipation: number
  description: string
  approvalStatus: 'Approved' | 'Pending' | 'Flagged' | 'Draft' | 'Rejected'
  timeline: TimelineStep[]
  flagReason?: string
  // added by the backend integration
  status?: ApprovalStatus
  feedback?: string | null
  permissionId?: string | null
  eventCategory?: string | null
  rawStartDate?: string
  rawEndDate?: string
  rawEndTime?: string | null
  budget?: number | null
}

export interface PermissionInfo {
  id: string
  type: 'room_booking' | 'night_intime'
  title: string
  details: { label: string; value: string }[]
  downloadLabel: string
}

export type ApprovalStatus =
  | 'DRAFT' | 'SUBMITTED' | 'FACULTY_APPROVED' | 'BUDGET_APPROVED' | 'CONFIRMED' | 'REJECTED' | 'REVISION_REQUIRED'

export interface PermissionItem {
  id: string
  type: string
  typeLabel: string
  title: string
  status: ApprovalStatus
  awaiting: string | null
  feedback: string | null
  venue: string | null
  dateFrom: string
  dateTo: string
  timeFrom: string | null
  timeTo: string | null
  details: Record<string, any>
  documentUrl: string | null
  society?: { id: string; name: string; abbreviation?: string }
  eventId: string | null
  updatedAt: string
  createdAt?: string
  submittedAt?: string | null
  event?: { id: string; name: string } | null
  officialDocument?: { available: boolean; generatedAt: string | null; error: string | null } | null
}

export interface RoomInfo { id: string; name: string; building: string | null; capacity: number | null; type: string | null }
export interface MemberInfo { userId: string; name: string; role: string; title?: string | null; gender?: string | null; hostel?: string | null; pendingActivation?: boolean }

export interface SocietyDetail {
  // added by the backend integration
  societyId?: string
  myMembershipRole?: string
  permissionList?: PermissionItem[]
  members?: MemberInfo[]
  memberCount: number
  activeRoomBooking: string
  nightIntimeExtension: string
  memberProfile: { role: string; joinedOn: string; nightIntime: string }
  gsProfile: { role: string; joinedOn: string; nightIntime: string }
  leadership: LeaderMember[]
  coreMembers: LeaderMember[]
  executiveCommittee?: LeaderMember[]
  hasFacultyPresidentAccount?: boolean
  regularMembers: LeaderMember[]
  events: EventInfo[]
  gsEvents: GSEventInfo[]
  eventStats: { active: number; pending: number; past: number }
  permissions: PermissionInfo[]
}

export type Tab =
  | 'pending'
  | 'all'
  | 'overview'
  | 'upcoming-events'
  | 'my-permissions'
  | 'team-info'
  | 'events'
  | 'permissions'
