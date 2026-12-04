export type RoomBookingRequest = {
  building: string
  room: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
}

export type RoomBookingSlot = RoomBookingRequest & {
  id: string
  title: string
}

function parseLocalDateTime(date: string, time: string): number | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time)
  if (!dateMatch || !timeMatch) return null

  const [, yearText, monthText, dayText] = dateMatch
  const [, hourText, minuteText] = timeMatch
  const year = Number(yearText)
  const month = Number(monthText) - 1
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const value = new Date(year, month, day, hour, minute)

  if (
    value.getFullYear() !== year ||
    value.getMonth() !== month ||
    value.getDate() !== day ||
    value.getHours() !== hour ||
    value.getMinutes() !== minute
  ) {
    return null
  }

  return value.getTime()
}

function normalizeRoomPart(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function isValidRoomBookingWindow(booking: RoomBookingRequest): boolean {
  const start = parseLocalDateTime(booking.startDate, booking.startTime)
  const end = parseLocalDateTime(booking.endDate, booking.endTime)

  return start !== null && end !== null && start < end
}

export function findRoomBookingClashes(
  request: RoomBookingRequest,
  bookings: RoomBookingSlot[],
): RoomBookingSlot[] {
  if (!isValidRoomBookingWindow(request)) return []

  const requestStart = parseLocalDateTime(request.startDate, request.startTime)
  const requestEnd = parseLocalDateTime(request.endDate, request.endTime)
  if (requestStart === null || requestEnd === null) return []

  const building = normalizeRoomPart(request.building)
  const room = normalizeRoomPart(request.room)
  if (!building || !room) return []

  return bookings.filter((booking) => {
    if (
      normalizeRoomPart(booking.building) !== building ||
      normalizeRoomPart(booking.room) !== room ||
      !isValidRoomBookingWindow(booking)
    ) {
      return false
    }

    const bookingStart = parseLocalDateTime(
      booking.startDate,
      booking.startTime,
    )
    const bookingEnd = parseLocalDateTime(booking.endDate, booking.endTime)

    return Boolean(
      bookingStart !== null &&
      bookingEnd !== null &&
      requestStart < bookingEnd &&
      bookingStart < requestEnd,
    )
  })
}

function toLocalDateString(value: Date): string {
  const year = String(value.getFullYear()).padStart(4, '0')
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getSampleRoomBookings(
  referenceDate: Date = new Date(),
): RoomBookingSlot[] {
  const sampleDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 1,
  )
  const date = toLocalDateString(sampleDate)

  return [
    {
      id: 'sample-c-hall',
      title: 'Society workshop (sample)',
      building: 'C Block',
      room: 'C-Hall',
      startDate: date,
      endDate: date,
      startTime: '10:00',
      endTime: '12:00',
    },
    {
      id: 'sample-tan-201',
      title: 'Study session (sample)',
      building: 'TAN',
      room: 'Room 201',
      startDate: date,
      endDate: date,
      startTime: '13:00',
      endTime: '15:00',
    },
  ]
}
