import { useId, useMemo, useState } from 'react'
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import type { EventInfo, SocietyDetail } from '../../data/types'

type MemberEvent = Omit<EventInfo, 'startDate' | 'endDate'> & {
  start: Date | null
  end: Date | null
}

type ActiveEventPanel = {
  eventId: string
  view: 'details' | 'form'
  status: string
}

function parseLocalDate(value: string): Date | null {
  try {
    const date = parse(value, 'd-MMMM-yyyy', new Date())
    return isValid(date) ? date : null
  } catch {
    return null
  }
}

function getLastCalendarDate(event: MemberEvent): Date | null {
  if (!event.start) return null
  return event.end && !isBefore(event.end, event.start)
    ? event.end
    : event.start
}

function formatEventDate(date: Date | null): string {
  return date ? format(date, 'd MMMM yyyy') : 'Date unavailable'
}

export function MemberEventsTab({ data }: { data: SocietyDetail }) {
  const idPrefix = useId()
  const events = useMemo<MemberEvent[]>(
    () =>
      data.events.map((event) => ({
        id: event.id,
        name: event.name,
        start: parseLocalDate(event.startDate),
        end: parseLocalDate(event.endDate),
        venue: event.venue,
        description: event.description,
      })),
    [data.events],
  )
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(new Date()),
  )
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [activePanel, setActivePanel] = useState<ActiveEventPanel | null>(null)

  const monthStart = startOfMonth(visibleMonth)
  const monthEnd = endOfMonth(visibleMonth)
  const calendarDays = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(monthEnd),
  })
  const weeks = Array.from({ length: calendarDays.length / 7 }, (_, index) =>
    calendarDays.slice(index * 7, index * 7 + 7),
  )
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    format(addDays(startOfWeek(monthStart), index), 'EEE'),
  )
  const today = new Date()
  const hasEventsInMonth = events.some((event) => {
    const lastDate = getLastCalendarDate(event)
    return Boolean(
      event.start &&
      lastDate &&
      !isAfter(event.start, monthEnd) &&
      !isBefore(lastDate, monthStart),
    )
  })
  const activeEvent = activePanel
    ? events.find((event) => event.id === activePanel.eventId)
    : undefined

  function showEventDetails(eventId: string) {
    setActivePanel({ eventId, view: 'details', status: '' })
  }

  function eventsForDay(day: Date) {
    return events.filter((event) => {
      const lastDate = getLastCalendarDate(event)
      return Boolean(
        event.start &&
        lastDate &&
        !isBefore(day, event.start) &&
        !isAfter(day, lastDate),
      )
    })
  }

  return (
    <div className="sd-tab-content">
      <h2 className="sd-page-title">Events calendar</h2>
      {events.length === 0 ? (
        <div className="sd-student-events-empty-state">
          <h3>No society events yet</h3>
          <p>Events will appear here when they are available.</p>
        </div>
      ) : (
        <>
          <div className="sd-student-events-controls">
            <div
              className="sd-student-events-view-toggle"
              role="group"
              aria-label="Choose events view"
            >
              <button
                type="button"
                aria-pressed={view === 'calendar'}
                onClick={() => setView('calendar')}
              >
                Calendar
              </button>
              <button
                type="button"
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
              >
                List
              </button>
            </div>

            {view === 'calendar' && (
              <nav
                className="sd-student-events-month-navigation"
                aria-label="Calendar month navigation"
              >
                <button
                  type="button"
                  onClick={() =>
                    setVisibleMonth((month) => subMonths(month, 1))
                  }
                >
                  Previous month
                </button>
                <h3 aria-live="polite" aria-atomic="true">
                  {format(visibleMonth, 'MMMM yyyy')}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setVisibleMonth((month) => addMonths(month, 1))
                  }
                >
                  Next month
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleMonth(startOfMonth(new Date()))}
                >
                  Current month
                </button>
              </nav>
            )}
          </div>

          {view === 'calendar' ? (
            <div className="sd-student-events-calendar">
              <table className="sd-student-events-calendar-table">
                <caption className="sd-student-events-calendar-caption">
                  Events calendar for {format(visibleMonth, 'MMMM yyyy')}
                </caption>
                <thead>
                  <tr>
                    {weekdays.map((weekday) => (
                      <th scope="col" key={weekday}>
                        {weekday}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((week) => (
                    <tr key={format(week[0], 'yyyy-MM-dd')}>
                      {week.map((day) => (
                        <td
                          className={
                            isSameMonth(day, visibleMonth)
                              ? 'sd-student-events-calendar-day'
                              : 'sd-student-events-calendar-day sd-student-events-calendar-day-outside-month'
                          }
                          key={format(day, 'yyyy-MM-dd')}
                        >
                          <time
                            className="sd-student-events-calendar-date"
                            dateTime={format(day, 'yyyy-MM-dd')}
                            aria-current={
                              isSameDay(day, today) ? 'date' : undefined
                            }
                          >
                            {format(day, 'd')}
                          </time>
                          <ul className="sd-student-events-calendar-day-events">
                            {eventsForDay(day).map((event) => (
                              <li key={event.id}>
                                <button
                                  className="sd-student-events-event-select"
                                  type="button"
                                  aria-label={`View ${event.name} on ${format(day, 'MMMM d, yyyy')}`}
                                  aria-pressed={
                                    activePanel?.eventId === event.id
                                  }
                                  onClick={() => showEventDetails(event.id)}
                                >
                                  {event.name}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!hasEventsInMonth && (
                <p className="sd-student-events-calendar-empty-month">
                  No dated events this month. Switch to list view to browse all
                  society events.
                </p>
              )}
            </div>
          ) : (
            <ul className="sd-student-events-list">
              {events.map((event) => (
                <li className="sd-student-events-list-item" key={event.id}>
                  <button
                    className="sd-student-events-event-select"
                    type="button"
                    aria-pressed={activePanel?.eventId === event.id}
                    onClick={() => showEventDetails(event.id)}
                  >
                    <span>{event.name}</span>
                    <span>
                      {formatEventDate(event.start)}
                      {event.end ? ` – ${formatEventDate(event.end)}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {activePanel && activeEvent && (
            <section
              className="sd-student-events-event-details"
              aria-labelledby={`${idPrefix}-selected-event-title`}
              aria-live="polite"
              aria-atomic="true"
            >
              <h3 id={`${idPrefix}-selected-event-title`}>
                {activeEvent.name}
              </h3>
              <dl className="sd-student-events-event-details-list">
                <div className="sd-student-events-event-detail">
                  <dt>Start date</dt>
                  <dd>{formatEventDate(activeEvent.start)}</dd>
                </div>
                <div className="sd-student-events-event-detail">
                  <dt>End date</dt>
                  <dd>{formatEventDate(activeEvent.end)}</dd>
                </div>
                <div className="sd-student-events-event-detail">
                  <dt>Venue</dt>
                  <dd>{activeEvent.venue}</dd>
                </div>
                <div className="sd-student-events-event-detail">
                  <dt>Description</dt>
                  <dd>{activeEvent.description}</dd>
                </div>
              </dl>

              {activePanel.view === 'details' ? (
                <button
                  className="sd-student-events-register-button"
                  type="button"
                  onClick={() =>
                    setActivePanel({ ...activePanel, view: 'form', status: '' })
                  }
                >
                  Register for {activeEvent.name}
                </button>
              ) : (
                <div
                  className="sd-student-events-registration"
                  id={`${idPrefix}-registration`}
                >
                  <h4 id={`${idPrefix}-registration-title`}>
                    Registration preview
                  </h4>
                  <p className="sd-student-events-preview-notice">
                    Preview only. Nothing will be sent or saved; event
                    registration API integration is pending.
                  </p>
                  <form
                    className="sd-student-events-registration-form"
                    aria-labelledby={`${idPrefix}-registration-title`}
                    onSubmit={(event) => {
                      event.preventDefault()
                      setActivePanel((current) =>
                        current
                          ? {
                              ...current,
                              status:
                                'Preview only. Nothing was sent or saved because API integration is pending.',
                            }
                          : current,
                      )
                    }}
                  >
                    <div className="sd-student-events-form-field">
                      <label htmlFor={`${idPrefix}-full-name`}>
                        Full name (required)
                      </label>
                      <input
                        id={`${idPrefix}-full-name`}
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        required
                      />
                    </div>
                    <div className="sd-student-events-form-field">
                      <label htmlFor={`${idPrefix}-student-email`}>
                        Student email (required)
                      </label>
                      <input
                        id={`${idPrefix}-student-email`}
                        name="studentEmail"
                        type="email"
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div className="sd-student-events-form-field">
                      <label htmlFor={`${idPrefix}-roll-number`}>
                        Roll number (required)
                      </label>
                      <input
                        id={`${idPrefix}-roll-number`}
                        name="rollNumber"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        required
                      />
                    </div>
                    <div className="sd-student-events-form-field">
                      <label htmlFor={`${idPrefix}-year`}>
                        Year of study (required)
                      </label>
                      <input
                        id={`${idPrefix}-year`}
                        name="year"
                        type="text"
                        autoComplete="off"
                        required
                      />
                    </div>
                    <div className="sd-student-events-form-actions">
                      <button type="submit">Preview registration</button>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePanel({
                            eventId: activeEvent.id,
                            view: 'details',
                            status: '',
                          })
                        }
                      >
                        Back to event details
                      </button>
                    </div>
                  </form>
                  {activePanel.status && (
                    <p
                      className="sd-student-events-preview-status"
                      role="status"
                    >
                      {activePanel.status}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}
