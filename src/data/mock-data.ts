import type {
  SocietyInfo,
  LeaderMember,
  SocietyDetail,
  Tab,
} from './types'

// ─── Constants ───
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officio deserunt mollit anim id est laborum.'

// ─── Societies ───
export const SOCIETIES: SocietyInfo[] = [
  { id: 'gdg', name: 'GDG', abbreviation: 'GDG', iconColor: '#4285F4' },
  { id: 'ccs', name: 'CCS', abbreviation: 'CCS', iconColor: '#00bfa5' },
]

// ─── People ───
const LEADERSHIP: LeaderMember[] = [
  { role: 'Faculty President', name: 'Dr. Anil' },
  { role: 'Faculty Vice President', name: 'Dr. Ashima' },
  { role: 'General Secretary', name: 'Yuvaan Mutreja' },
  { role: 'General Secretary', name: 'Rumani Dadyala' },
  { role: 'General Secretary', name: 'Lavanya Vats' },
  { role: 'Projects Head', name: 'Sanket Mehrok' },
  { role: 'App Dev Head', name: 'Aarav Gupta' },
  { role: 'Externals Head', name: 'Aakriti Gupta' },
  { role: 'DSA Head', name: 'Samriddhi Bhardwaj' },
]

const CORE_MEMBERS: LeaderMember[] = [
  { role: 'Projects Head', name: 'Sanket Mehrok' },
  { role: 'App Dev Head', name: 'Aarav Gupta' },
  { role: 'Externals Head', name: 'Aakriti Gupta' },
  { role: 'DSA Head', name: 'Samriddhi Bhardwaj' },
]

// ─── Society detail data ───
export const SOCIETY_DATA: Record<string, SocietyDetail> = {
  gdg: {
    memberCount: 58,
    activeRoomBooking: 'N/A',
    nightIntimeExtension: 'No',
    memberProfile: {
      role: 'Member',
      joinedOn: '12 August 2025',
      nightIntime: 'No',
    },
    gsProfile: {
      role: 'General Secretary',
      joinedOn: '12 August 2025',
      nightIntime: 'No',
    },
    leadership: LEADERSHIP,
    coreMembers: CORE_MEMBERS,
    regularMembers: CORE_MEMBERS,
    events: [
      {
        id: 'e1',
        name: 'DevFest 2026',
        startDate: '12-September-2026',
        endDate: '19-September-2026',
        venue: 'C-Hall',
        description: LOREM,
      },
    ],
    gsEvents: [
      {
        id: 'gse1',
        name: 'DevFest 2026',
        category: 'ongoing',
        logoUrl: '/devfest.png', /* Just a placeholder */
        startDate: '12-September-2026',
        endDate: '19-September-2026',
        expectedParticipation: 400,
        description: LOREM,
        approvalStatus: 'Approved',
        timeline: [
          { label: 'Event Created', date: '25-August-2026', subtext: 'Created by Yuvaan', status: 'completed' },
          { label: 'Approved by Faculty President', date: '26-August-2026', subtext: 'Approved by Dr. Anil', status: 'completed' },
          { label: 'Approved by ADOSA', date: '27-August-2026', subtext: 'Approved by Dr. Sumit', status: 'completed' },
          { label: 'Approved by DOSA', date: '28-August-2026', subtext: 'Created by Dr.Meenakshi', status: 'completed' },
        ],
      },
      {
        id: 'gse2',
        name: 'Beyond the Code',
        category: 'future',
        startDate: '01-October-2026',
        endDate: '01-October-2026',
        expectedParticipation: 100,
        description: LOREM,
        approvalStatus: 'Flagged',
        flagReason: 'Flagged - Beyond the Code',
        timeline: [
          { label: 'Event Created', date: '01-September-2026', subtext: 'Created by Yuvaan', status: 'completed' },
          { label: 'Approved by Faculty President', date: '02-September-2026', subtext: 'Approved by Dr. Anil', status: 'completed' },
          { label: 'Flagged by ADOSA', date: '03-September-2026', subtext: 'Flagged by Dr. Sumit', status: 'flagged' },
          { label: 'Approved by DOSA', date: '28-August-2026', subtext: 'Created by Dr.Meenakshi', status: 'pending' },
        ],
      },
    ],
    eventStats: { active: 1, pending: 1, past: 2 },
    permissions: [
      {
        id: 'p1',
        type: 'room_booking',
        title: 'Room Booking',
        details: [
          { label: 'Booking Start Date :', value: '12-September-2026' },
          { label: 'Booking End Date :', value: '19-September-2026' },
          { label: 'Building', value: 'C-Block' },
          { label: 'Room Number', value: 'Conference Hall' },
          { label: 'Purpose of use', value: LOREM },
        ],
        downloadLabel: 'Download Room Booking PDF',
      },
      {
        id: 'p2',
        type: 'night_intime',
        title: 'Night Intime Extension',
        details: [
          { label: 'Entry Time', value: '23:30' },
          { label: 'Start Date', value: '12-September-2026' },
          { label: 'End Date', value: '19-September-2026' },
        ],
        downloadLabel: 'Download Night Intime Extension PDF',
      },
    ],
  },
  ccs: {
    memberCount: 42,
    activeRoomBooking: 'N/A',
    nightIntimeExtension: 'No',
    memberProfile: {
      role: 'Member',
      joinedOn: '5 September 2025',
      nightIntime: 'No',
    },
    gsProfile: {
      role: 'General Secretary',
      joinedOn: '5 September 2025',
      nightIntime: 'No',
    },
    leadership: LEADERSHIP,
    coreMembers: CORE_MEMBERS,
    regularMembers: CORE_MEMBERS,
    events: [
      {
        id: 'e2',
        name: 'HackOverflow 2026',
        startDate: '5-October-2026',
        endDate: '7-October-2026',
        venue: 'LT-Hall',
        description: LOREM,
      },
    ],
    gsEvents: [
      {
        id: 'gse3',
        name: 'HackOverflow 2026',
        category: 'future',
        startDate: '5-October-2026',
        endDate: '7-October-2026',
        expectedParticipation: 500,
        description: LOREM,
        approvalStatus: 'Pending',
        timeline: [
          { label: 'Event Created', date: '10-September-2026', subtext: 'Created by Aarav', status: 'completed' },
          { label: 'Approved by Faculty President', date: '11-September-2026', subtext: 'Pending', status: 'current' },
          { label: 'Approved by ADOSA', date: 'TBD', subtext: 'Waiting', status: 'pending' },
          { label: 'Approved by DOSA', date: 'TBD', subtext: 'Waiting', status: 'pending' },
        ],
      }
    ],
    eventStats: { active: 1, pending: 0, past: 1 },
    permissions: [
      {
        id: 'p3',
        type: 'room_booking',
        title: 'Room Booking',
        details: [
          { label: 'Booking Start Date :', value: '5-October-2026' },
          { label: 'Booking End Date :', value: '7-October-2026' },
          { label: 'Building', value: 'E-Block' },
          { label: 'Room Number', value: 'Seminar Hall' },
          { label: 'Purpose of use', value: LOREM },
        ],
        downloadLabel: 'Download Room Booking PDF',
      },
    ],
  },
}

// ─── Tab definitions per role ───
export const MEMBER_TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'upcoming-events', label: 'Upcoming Events' },
  { id: 'my-permissions', label: 'My Permissions' },
]

export const GS_TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'team-info', label: 'Society Info' },
  { id: 'events', label: 'Events' },
  { id: 'permissions', label: 'Permissions' },
]

// Faculty (Faculty President / ADOSA / DOSA) see the approval queue instead of society pages
export const FACULTY_TABS: { id: Tab; label: string }[] = [
  { id: 'pending', label: 'Pending Approvals' },
  { id: 'all', label: 'All Permissions' },
  { id: 'team-info', label: 'Society Info' },
]
