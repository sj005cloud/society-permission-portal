import { createFileRoute } from '@tanstack/react-router'
import { apiFetch } from '@/data/api'
import { getStoredAuth } from '@/data/auth'
import { useCallback, useEffect, useState } from 'react'
import { Bell, CheckCheck, LoaderCircle, RefreshCw } from 'lucide-react'

import { BackButton } from '@/components/my/back-button'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const Route = createFileRoute('/notifications')({
  component: NotificationsPage,
})

type NotificationId = string

type PortalNotification = {
  id: NotificationId
  type: string
  title: string
  body: string
  permissionId: string | null
  eventId: string | null
  societyId: string | null
  readAt: string | null
  createdAt: string
}

type NotificationResponse = {
  data: PortalNotification[]
}

type ActiveAction =
  | { kind: 'notification'; id: NotificationId }
  | { kind: 'all' }
  | null

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseEntityId(value: unknown): string | null {
  if (typeof value === 'string' && value.length > 0) return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}

function parseNotificationResponse(value: unknown): NotificationResponse {
  if (!isRecord(value) || !Array.isArray(value.data)) {
    throw new Error(
      'The notifications response was not in the expected format.',
    )
  }

  const data = value.data.map((entry): PortalNotification => {
    const id = isRecord(entry) ? parseEntityId(entry.id) : null
    if (
      !isRecord(entry) ||
      id === null ||
      typeof entry.type !== 'string' ||
      typeof entry.title !== 'string' ||
      (entry.body !== null && entry.body !== undefined && typeof entry.body !== 'string') ||
      typeof entry.createdAt !== 'string' ||
      (entry.readAt !== null &&
        entry.readAt !== undefined &&
        typeof entry.readAt !== 'string')
    ) {
      throw new Error('A notification was missing required information.')
    }

    return {
      id,
      type: entry.type,
      title: entry.title,
      body: typeof entry.body === 'string' ? entry.body : '',
      permissionId: parseEntityId(entry.permissionId),
      eventId: parseEntityId(entry.eventId),
      societyId: parseEntityId(entry.societyId),
      readAt: typeof entry.readAt === 'string' ? entry.readAt : null,
      createdAt: entry.createdAt,
    }
  })

  return { data }
}

async function responseError(response: Response, fallback: string) {
  try {
    const payload: unknown = await response.json()
    if (isRecord(payload)) {
      if (typeof payload.message === 'string') return new Error(payload.message)
      if (typeof payload.error === 'string') return new Error(payload.error)
    }
  } catch {
    // Use the local fallback when the server has no readable error body.
  }
  return new Error(fallback)
}

async function fetchNotifications(signal?: AbortSignal) {
  const response = await apiFetch('/notifications', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  })

  if (!response.ok) {
    throw await responseError(response, 'Could not load notifications.')
  }

  const payload: unknown = await response.json()
  return parseNotificationResponse(payload).data
}

// Open the permission inside the dashboard, on the tab that fits the signed-in role.
function notificationHref(notification: PortalNotification) {
  if (notification.permissionId === null) return null
  const role = getStoredAuth()?.role
  const params = new URLSearchParams({
    tab: role === 'faculty' ? 'all' : role === 'gen_sec' ? 'permissions' : 'my-permissions',
    permission: notification.permissionId,
  })
  if (notification.societyId) params.set('society', notification.societyId)
  return `/dashboard?${params.toString()}`
}

function formatTimestamp(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function NotificationsPage() {
  const [notifications, setNotifications] = useState<
    PortalNotification[] | null
  >(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<ActiveAction>(null)

  const refreshNotifications = useCallback(
    async (initial = false): Promise<boolean> => {
      if (initial) setLoading(true)
      else setRefreshing(true)
      setLoadError(null)

      try {
        const data = await fetchNotifications()
        setNotifications(data)
        return true
      } catch (error: unknown) {
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Could not load notifications.',
        )
        return false
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [],
  )

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)

    void fetchNotifications(controller.signal)
      .then(setNotifications)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Could not load notifications.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const markOneRead = async (notificationId: NotificationId) => {
    setActiveAction({ kind: 'notification', id: notificationId })
    setActionError(null)
    setStatusMessage(null)

    try {
      const response = await apiFetch(
        `/notifications/${encodeURIComponent(notificationId)}/read`,
        { method: 'PATCH', credentials: 'same-origin' },
      )
      if (!response.ok) {
        throw await responseError(
          response,
          'Could not mark this notification as read.',
        )
      }

      setNotifications(
        (current) =>
          current?.map((notification) =>
            notification.id === notificationId
              ? {
                  ...notification,
                  readAt: notification.readAt ?? new Date().toISOString(),
                }
              : notification,
          ) ?? null,
      )
      const refreshed = await refreshNotifications()
      setStatusMessage(
        refreshed
          ? 'Notification marked as read.'
          : 'Notification marked as read. The list could not be refreshed.',
      )
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Could not mark this notification as read.',
      )
    } finally {
      setActiveAction(null)
    }
  }

  const markAllRead = async () => {
    setActiveAction({ kind: 'all' })
    setActionError(null)
    setStatusMessage(null)

    try {
      const response = await apiFetch('/notifications/read-all', {
        method: 'PATCH',
        credentials: 'same-origin',
      })
      if (!response.ok) {
        throw await responseError(
          response,
          'Could not mark notifications as read.',
        )
      }

      const readAt = new Date().toISOString()
      setNotifications(
        (current) =>
          current?.map((notification) => ({
            ...notification,
            readAt: notification.readAt ?? readAt,
          })) ?? null,
      )
      const refreshed = await refreshNotifications()
      setStatusMessage(
        refreshed
          ? 'All notifications marked as read.'
          : 'Notifications marked as read. The list could not be refreshed.',
      )
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Could not mark notifications as read.',
      )
    } finally {
      setActiveAction(null)
    }
  }

  const unreadCount =
    notifications?.filter((notification) => !notification.readAt).length ?? 0
  const controlsDisabled = loading || refreshing || activeAction !== null

  return (
    <main className="container mx-auto w-full max-w-5xl px-4 py-8 md:px-6">
      <BackButton />
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Updates</p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Recent updates about your events and permission requests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void refreshNotifications()}
            disabled={controlsDisabled}
            aria-label="Refresh notifications"
          >
            {refreshing ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            Refresh
          </Button>
          <Button
            type="button"
            onClick={() => void markAllRead()}
            disabled={controlsDisabled || unreadCount === 0}
            aria-label="Mark all notifications as read"
          >
            {activeAction?.kind === 'all' ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck aria-hidden="true" />
            )}
            Mark all read
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs">
                {unreadCount}
              </span>
            )}
          </Button>
        </div>
      </header>

      {loadError && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            <span className="font-medium">
              Notifications couldn’t be refreshed.
            </span>{' '}
            {loadError}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refreshNotifications()}
            disabled={controlsDisabled}
            className="shrink-0"
          >
            Try again
          </Button>
        </div>
      )}

      {actionError && (
        <p
          role="alert"
          className="mb-5 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {actionError}
        </p>
      )}
      {statusMessage && (
        <p
          role="status"
          className="mb-5 rounded-lg border bg-muted/50 p-4 text-sm"
        >
          {statusMessage}
        </p>
      )}

      {loading && (
        <Card>
          <CardContent className="flex items-center gap-3 py-8">
            <LoaderCircle
              className="size-4 animate-spin text-muted-foreground"
              aria-hidden="true"
            />
            <p role="status" className="text-sm text-muted-foreground">
              Loading notifications…
            </p>
          </CardContent>
        </Card>
      )}

      {!loading && notifications?.length === 0 && (
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Bell aria-hidden="true" />
            </span>
            <CardTitle>
              <h2 className="text-lg">You’re all caught up</h2>
            </CardTitle>
            <CardDescription>
              New event and permission updates will appear here.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!loading && notifications && notifications.length > 0 && (
        <ul className="space-y-3">
          {notifications.map((notification) => {
            const href = notificationHref(notification)
            const unread = !notification.readAt
            const actionInProgress =
              activeAction?.kind === 'notification' &&
              activeAction.id === notification.id

            return (
              <li key={notification.id}>
                <Card
                  className={
                    unread ? 'border-primary/20 bg-primary/[0.025]' : 'bg-card'
                  }
                >
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
                    <span
                      aria-hidden="true"
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                        unread
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <Bell className="size-4" />
                    </span>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                          {notification.type}
                        </span>
                        {unread ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                            <span
                              className="size-1.5 rounded-full bg-primary"
                              aria-hidden="true"
                            />
                            Unread
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Read
                          </span>
                        )}
                      </div>

                      <h2 className="text-base font-semibold leading-snug">
                        {href ? (
                          <a
                            href={href}
                            onClick={(event) => {
                              // keep the browser's own behaviour for "open in new tab" clicks and for already-read items
                              if (notification.readAt || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                              // Mark it read first, then open the permission, so the dashboard's unread count is already up to date.
                              event.preventDefault()
                              const open = () => window.location.assign(href)
                              void apiFetch(`/notifications/${encodeURIComponent(notification.id)}/read`, { method: 'PATCH', keepalive: true })
                                .catch(() => undefined)
                                .finally(open)
                            }}
                            className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                          >
                            {notification.title}
                          </a>
                        ) : (
                          notification.title
                        )}
                      </h2>
                      {notification.body && (
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                          {notification.body}
                        </p>
                      )}
                      <time
                        dateTime={notification.createdAt}
                        className="block text-xs text-muted-foreground"
                      >
                        {formatTimestamp(notification.createdAt)}
                      </time>
                    </div>

                    {unread && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void markOneRead(notification.id)}
                        disabled={controlsDisabled}
                        aria-label={`Mark “${notification.title}” as read`}
                        className="min-h-10 shrink-0 self-start"
                      >
                        {actionInProgress ? (
                          <LoaderCircle
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCheck aria-hidden="true" />
                        )}
                        Mark read
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
