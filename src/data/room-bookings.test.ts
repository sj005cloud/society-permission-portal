import { describe, expect, it } from 'vitest'
import {
  findRoomBookingClashes,
  getSampleRoomBookings,
  isValidRoomBookingWindow,
} from './room-bookings'

const sampleDate = '2026-12-05'
const request = {
  building: 'C Block',
  room: 'C-Hall',
  startDate: sampleDate,
  endDate: sampleDate,
  startTime: '11:00',
  endTime: '12:30',
}
const bookings = [
  {
    id: 'c-hall',
    title: 'Workshop',
    building: 'C Block',
    room: 'C-Hall',
    startDate: sampleDate,
    endDate: sampleDate,
    startTime: '10:00',
    endTime: '12:00',
  },
]

describe('room booking clash preview', () => {
  it('finds an overlapping booking in the same room', () => {
    expect(findRoomBookingClashes(request, bookings)).toEqual(bookings)
  })

  it('treats bookings that touch at the boundary as non-overlapping', () => {
    expect(
      findRoomBookingClashes(
        { ...request, startTime: '12:00', endTime: '13:00' },
        bookings,
      ),
    ).toEqual([])
  })

  it('ignores bookings in another room or building', () => {
    expect(
      findRoomBookingClashes({ ...request, building: 'TAN' }, bookings),
    ).toEqual([])
    expect(
      findRoomBookingClashes({ ...request, room: 'Seminar Hall' }, bookings),
    ).toEqual([])
  })

  it('rejects invalid and non-positive booking windows', () => {
    expect(isValidRoomBookingWindow({ ...request, startTime: '13:00' })).toBe(
      false,
    )
    expect(
      isValidRoomBookingWindow({ ...request, startDate: '2026-02-30' }),
    ).toBe(false)
    expect(
      isValidRoomBookingWindow({ ...request, endTime: 'not-a-time' }),
    ).toBe(false)
    expect(
      findRoomBookingClashes({ ...request, endTime: '11:00' }, bookings),
    ).toEqual([])
  })

  it('creates readable sample slots for the day after the reference date', () => {
    expect(
      getSampleRoomBookings(new Date(2026, 11, 4)).map((booking) => [
        booking.building,
        booking.room,
        booking.startDate,
      ]),
    ).toEqual([
      ['C Block', 'C-Hall', '2026-12-05'],
      ['TAN', 'Room 201', '2026-12-05'],
    ])
  })
})
