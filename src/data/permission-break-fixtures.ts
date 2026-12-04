import type { PermissionInfo } from './types'

export type PermissionDataMode = 'demo' | 'worst' | 'empty' | 'one' | '1000'

const worstCasePermissions: PermissionInfo[] = [
  {
    id: 'stress-room',
    type: 'room_booking',
    title:
      'Room booking for the Society Annual Technology Showcase and Freshers’ Orientation',
    details: [
      { label: 'Booking Start Date :', value: '12-September-2026' },
      { label: 'Booking End Date :', value: '19-September-2026' },
      {
        label: 'Building and Room',
        value:
          'Learning Centre — Main Conference Hall, North Wing, second floor',
      },
      {
        label: 'Purpose of use',
        value:
          'Stage setup, technical rehearsals, accessibility checks, society stalls, and the two-day showcase for students, faculty, alumni, and invited guests from partner societies.',
      },
    ],
    downloadLabel: 'Download Room Booking Permission and Venue Approval PDF',
  },
  {
    id: 'stress-night',
    type: 'night_intime',
    title:
      'Night Intime Extension for the Inter-Society Robotics Workshop and Build Session',
    details: [
      { label: 'Entry Time', value: '23:30' },
      { label: 'Start Date', value: '12-September-2026' },
      { label: 'End Date', value: '19-September-2026' },
      { label: 'Purpose', value: '' },
    ],
    downloadLabel: 'Download Night Intime Extension Permission PDF',
  },
  {
    id: 'stress-hall',
    type: 'room_booking',
    title:
      'Room booking for the Faculty-Approved Community Hackathon Planning Committee',
    details: [
      { label: 'Booking Start Date :', value: '5-October-2026' },
      { label: 'Booking End Date :', value: '7-October-2026' },
      { label: 'Building', value: 'E-Block' },
      { label: 'Room Number', value: 'Seminar Hall' },
      {
        label: 'Purpose of use',
        value:
          'Planning, volunteer briefing, accessibility review, and coordination with the faculty team.',
      },
    ],
    downloadLabel: 'Download Room Booking PDF',
  },
]

export function getPermissionFixture(
  mode: PermissionDataMode,
  demoPermissions: PermissionInfo[],
): PermissionInfo[] {
  if (mode === 'empty') return []
  if (mode === 'one') return demoPermissions.slice(0, 1)
  if (mode === 'worst') return worstCasePermissions
  if (mode === '1000') {
    return Array.from({ length: 1000 }, (_, index) => {
      const permission =
        worstCasePermissions[index % worstCasePermissions.length]
      return {
        ...permission,
        id: `stress-${index + 1}`,
        title: `${permission.title} — request ${index + 1}`,
      }
    })
  }

  return demoPermissions
}
