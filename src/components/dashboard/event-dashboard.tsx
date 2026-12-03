import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { format } from 'date-fns'
import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  Loader2,
  Plus,
  Search,
  X,
  XCircle,
} from 'lucide-react'
import type { AxiosError } from 'axios'
import type { Event, EventStatus } from '@/services/types'
import { eventService } from '@/services'
import { getFileUrl } from '@/lib/utils'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type EventStatusFilter = EventStatus | 'all'
type SortableEventColumn =
  | 'name'
  | 'createdAt'
  | 'dateFrom'
  | 'dateTo'
  | 'status'
type SortDirection = 'asc' | 'desc'

function formatDateHelper(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A'
  try {
    return format(new Date(dateString), 'dd MMM yy')
  } catch {
    return 'Invalid Date'
  }
}

function formatTimeHelper(timeString: string | null | undefined): string {
  if (!timeString) return ''
  try {
    const [hours, minutes] = timeString.split(':')
    const date = new Date()
    date.setHours(parseInt(hours, 10))
    date.setMinutes(parseInt(minutes, 10))
    return format(date, 'h:mm a')
  } catch {
    return 'Invalid Time'
  }
}

const StatusBadge = ({ status }: { status: EventStatus }) => {
  switch (status) {
    case 'APPROVED':
      return (
        <Badge
          variant="success"
          className="text-xs px-1.5 py-0.5 whitespace-nowrap"
        >
          <CheckCircle className="w-3 h-3 mr-1" /> Approved
        </Badge>
      )
    case 'REJECTED':
      return (
        <Badge
          variant="destructive"
          className="text-xs px-1.5 py-0.5 whitespace-nowrap"
        >
          <XCircle className="w-3 h-3 mr-1" /> Rejected
        </Badge>
      )
    case 'WAITING_FOR_FINAL_APPROVAL':
      return (
        <Badge
          variant="warning"
          className="text-xs px-1.5 py-0.5 whitespace-nowrap"
        >
          <Clock className="w-3 h-3 mr-1" /> Waiting DOSA
        </Badge>
      )
    case 'PENDING':
      return (
        <Badge
          variant="outline"
          className="text-xs px-1.5 py-0.5 whitespace-nowrap"
        >
          <Clock className="w-3 h-3 mr-1" /> Pending
        </Badge>
      )
    case 'DRAFT':
    default:
      return (
        <Badge
          variant="secondary"
          className="text-xs px-1.5 py-0.5 whitespace-nowrap"
        >
          <FileText className="w-3 h-3 mr-1" /> Draft
        </Badge>
      )
  }
}

// EB Member Dashboard
export function EBMemberDashboard() {
  const navigate = useNavigate()
  const [currentList, setCurrentList] = useState<EventStatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [allEvents, setAllEvents] = useState<Array<Event>>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortableEventColumn>('createdAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  const fetchEvents = useCallback(async () => {
    setIsLoading(true)
    try {
      const events = await eventService.getMyEvents()
      setAllEvents(events)
    } catch (error) {
      console.error('Error fetching events:', error)
      toast.error(`Failed to load events: ${(error as AxiosError).message}`)
      setAllEvents([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const filteredEvents = useMemo(() => {
    let events = allEvents

    // Filter by status
    if (currentList !== 'all') {
      events = events.filter((e) => e.status === currentList)
    }

    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      events = events.filter(
        (e) =>
          e.name.toLowerCase().includes(query) ||
          e.description?.toLowerCase().includes(query) ||
          e.venue?.toLowerCase().includes(query),
      )
    }

    return events
  }, [allEvents, currentList, searchQuery])

  const sortedEvents = useMemo(() => {
    return [...filteredEvents].sort((a, b) => {
      const valA = a[sortBy as keyof Event]
      const valB = b[sortBy as keyof Event]

      if (valA === null || valA === undefined)
        return sortDirection === 'asc' ? 1 : -1
      if (valB === null || valB === undefined)
        return sortDirection === 'asc' ? -1 : 1

      if (['dateFrom', 'dateTo', 'createdAt'].includes(sortBy)) {
        const dateA = new Date(valA as string).getTime()
        const dateB = new Date(valB as string).getTime()
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA
      }

      const strA = String(valA).toLowerCase()
      const strB = String(valB).toLowerCase()
      return sortDirection === 'asc'
        ? strA.localeCompare(strB)
        : strB.localeCompare(strA)
    })
  }, [filteredEvents, sortBy, sortDirection])

  const handleSort = (column: SortableEventColumn) => {
    const isAsc = sortBy === column && sortDirection === 'asc'
    setSortBy(column)
    setSortDirection(isAsc ? 'desc' : 'asc')
  }

  const renderSortIcon = (column: SortableEventColumn) => {
    if (sortBy !== column) {
      return (
        <ArrowUpDown className="ml-1 h-3 w-3 text-muted-foreground/70 inline-block" />
      )
    }
    return sortDirection === 'desc' ? (
      <ArrowDown className="ml-1 h-3 w-3 inline-block" />
    ) : (
      <ArrowUp className="ml-1 h-3 w-3 inline-block" />
    )
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="px-4 md:px-6 border-b">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg md:text-xl font-semibold">
              My Events
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Create and manage your society events.
            </CardDescription>
          </div>
          <Button onClick={() => navigate({ to: '/create-an-event' })}>
            <Plus className="w-4 h-4 mr-2" /> New Event
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search Events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-10 text-sm h-9 rounded-md"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
              onClick={() => setSearchQuery('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <Tabs
          value={currentList}
          onValueChange={(value) => setCurrentList(value as EventStatusFilter)}
        >
          <TabsList className="grid w-full grid-cols-6 text-sm h-9 rounded-md bg-muted">
            <TabsTrigger value="all" className="rounded-sm">
              All
            </TabsTrigger>
            <TabsTrigger value="DRAFT" className="rounded-sm">
              Draft
            </TabsTrigger>
            <TabsTrigger value="PENDING" className="rounded-sm">
              Pending
            </TabsTrigger>
            <TabsTrigger
              value="WAITING_FOR_FINAL_APPROVAL"
              className="rounded-sm text-xs"
            >
              Waiting
            </TabsTrigger>
            <TabsTrigger value="APPROVED" className="rounded-sm">
              Approved
            </TabsTrigger>
            <TabsTrigger value="REJECTED" className="rounded-sm">
              Rejected
            </TabsTrigger>
          </TabsList>

          <TabsContent value={currentList} className="mt-4">
            <ScrollArea className="h-[60vh] md:h-[65vh] w-full border rounded-lg">
              <Table className="relative text-sm">
                <TableHeader className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 border-b">
                  <TableRow>
                    <TableHead className="px-3 py-2.5 whitespace-nowrap font-medium text-muted-foreground">
                      <button
                        onClick={() => handleSort('name')}
                        className="flex items-center hover:text-foreground transition-colors"
                      >
                        Event {renderSortIcon('name')}
                      </button>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 whitespace-nowrap font-medium text-muted-foreground">
                      <button
                        onClick={() => handleSort('createdAt')}
                        className="flex items-center hover:text-foreground transition-colors"
                      >
                        Created {renderSortIcon('createdAt')}
                      </button>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 whitespace-nowrap font-medium text-muted-foreground">
                      <button
                        onClick={() => handleSort('dateFrom')}
                        className="flex items-center hover:text-foreground transition-colors"
                      >
                        Starts {renderSortIcon('dateFrom')}
                      </button>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 whitespace-nowrap font-medium text-muted-foreground">
                      <button
                        onClick={() => handleSort('dateTo')}
                        className="flex items-center hover:text-foreground transition-colors"
                      >
                        Ends {renderSortIcon('dateTo')}
                      </button>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 whitespace-nowrap font-medium text-muted-foreground text-center">
                      <button
                        onClick={() => handleSort('status')}
                        className="inline-flex items-center hover:text-foreground transition-colors"
                      >
                        Status {renderSortIcon('status')}
                      </button>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 whitespace-nowrap font-medium text-muted-foreground text-center">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-40 text-center">
                        <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                      </TableCell>
                    </TableRow>
                  ) : sortedEvents.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-40 text-center text-muted-foreground"
                      >
                        No events found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    sortedEvents.map((event) => (
                      <TableRow
                        key={event.id}
                        className="hover:bg-muted/50 transition-colors border-b"
                      >
                        <TableCell className="font-medium px-3 py-2 whitespace-nowrap">
                          <span
                            className="truncate max-w-[150px] sm:max-w-[250px]"
                            title={event.name}
                          >
                            {event.name}
                          </span>
                        </TableCell>
                        <TableCell className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                          {formatDateHelper(event.createdAt)}
                        </TableCell>
                        <TableCell className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                          <div>{formatDateHelper(event.dateFrom)}</div>
                          <div className="text-[11px]">
                            {formatTimeHelper(event.timeFrom)}
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                          <div>{formatDateHelper(event.dateTo)}</div>
                          <div className="text-[11px]">
                            {formatTimeHelper(event.timeTo)}
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-2 text-center">
                          <StatusBadge status={event.status} />
                        </TableCell>
                        <TableCell className="px-3 py-2 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              navigate({ to: `/events/${event.id}` })
                            }
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

// ADOSA Dashboard
export function ADOSADashboard() {
  const navigate = useNavigate()
  const [pendingEvents, setPendingEvents] = useState<Array<Event>>([])
  const [isLoading, setIsLoading] = useState(true)
  const [actionEvent, setActionEvent] = useState<Event | null>(null)
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve')
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchPendingEvents = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await eventService.getAdosaPendingEvents()
      setPendingEvents(response.events || [])
    } catch (error) {
      console.error('Error fetching pending events:', error)
      toast.error('Failed to load pending events')
      setPendingEvents([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPendingEvents()
  }, [fetchPendingEvents])

  const handleAction = async () => {
    if (!actionEvent) return

    setIsSubmitting(true)
    try {
      if (actionType === 'approve') {
        await eventService.approveAsAdosa(actionEvent.id, comment)
        toast.success('Event approved successfully')
      } else {
        await eventService.rejectAsAdosa(actionEvent.id, comment)
        toast.success('Event rejected')
      }
      setActionEvent(null)
      setComment('')
      fetchPendingEvents()
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || `Failed to ${actionType} event`
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Card className="shadow-sm">
        <CardHeader className="px-4 md:px-6 border-b">
          <CardTitle className="text-lg md:text-xl font-semibold">
            Pending Approvals (ADOSA)
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Review and approve or reject event requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <ScrollArea className="h-[60vh] md:h-[65vh] w-full border rounded-lg">
            <Table className="relative text-sm">
              <TableHeader className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 border-b">
                <TableRow>
                  <TableHead className="px-3 py-2.5">Event</TableHead>
                  <TableHead className="px-3 py-2.5">Society</TableHead>
                  <TableHead className="px-3 py-2.5">Date</TableHead>
                  <TableHead className="px-3 py-2.5">Venue</TableHead>
                  <TableHead className="px-3 py-2.5">Permission Doc</TableHead>
                  <TableHead className="px-3 py-2.5 text-center">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                    </TableCell>
                  </TableRow>
                ) : pendingEvents.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-40 text-center text-muted-foreground"
                    >
                      No pending events to review.
                    </TableCell>
                  </TableRow>
                ) : (
                  pendingEvents.map((event) => (
                    <TableRow
                      key={event.id}
                      className="hover:bg-muted/50 transition-colors border-b"
                    >
                      <TableCell className="font-medium px-3 py-2">
                        <span
                          className="truncate max-w-[150px]"
                          title={event.name}
                        >
                          {event.name}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {event.society?.name || 'N/A'}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {formatDateHelper(event.dateFrom)}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {event.venue || 'N/A'}
                      </TableCell>
                      <TableCell className="px-3 py-2">
                        {event.permissionDocUrl ? (
                          <a
                            href={getFileUrl(event.permissionDocUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <FileText className="w-4 h-4" /> View
                          </a>
                        ) : (
                          <span className="text-muted-foreground">
                            No document
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-center">
                        <div className="flex gap-2 justify-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              navigate({ to: `/events/${event.id}` })
                            }
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              setActionEvent(event)
                              setActionType('approve')
                            }}
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setActionEvent(event)
                              setActionType('reject')
                            }}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog
        open={!!actionEvent}
        onOpenChange={(open) => !open && setActionEvent(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' ? 'Approve Event' : 'Reject Event'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve'
                ? 'Are you sure you want to approve this event? It will be forwarded to DOSA for final approval.'
                : 'Are you sure you want to reject this event?'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="comment">
              {actionType === 'approve'
                ? 'Comment (optional)'
                : 'Reason for rejection'}
            </Label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                actionType === 'approve'
                  ? 'Add a comment...'
                  : 'Enter the reason for rejection...'
              }
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionEvent(null)}>
              Cancel
            </Button>
            <Button
              variant={actionType === 'approve' ? 'default' : 'destructive'}
              onClick={handleAction}
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {actionType === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// DOSA Dashboard
export function DOSADashboard() {
  const navigate = useNavigate()
  const [pendingEvents, setPendingEvents] = useState<Array<Event>>([])
  const [isLoading, setIsLoading] = useState(true)
  const [actionEvent, setActionEvent] = useState<Event | null>(null)
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve')
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchPendingEvents = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await eventService.getDosaPendingEvents()
      setPendingEvents(response.events || [])
    } catch (error) {
      console.error('Error fetching pending events:', error)
      toast.error('Failed to load pending events')
      setPendingEvents([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPendingEvents()
  }, [fetchPendingEvents])

  const handleAction = async () => {
    if (!actionEvent) return

    setIsSubmitting(true)
    try {
      if (actionType === 'approve') {
        await eventService.approveAsDosa(actionEvent.id, comment)
        toast.success('Event approved successfully')
      } else {
        await eventService.rejectAsDosa(actionEvent.id, comment)
        toast.success('Event rejected')
      }
      setActionEvent(null)
      setComment('')
      fetchPendingEvents()
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || `Failed to ${actionType} event`
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Card className="shadow-sm">
        <CardHeader className="px-4 md:px-6 border-b">
          <CardTitle className="text-lg md:text-xl font-semibold">
            Pending Final Approvals (DOSA)
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Final review and approval for events already approved by ADOSA.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <ScrollArea className="h-[60vh] md:h-[65vh] w-full border rounded-lg">
            <Table className="relative text-sm">
              <TableHeader className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 border-b">
                <TableRow>
                  <TableHead className="px-3 py-2.5">Event</TableHead>
                  <TableHead className="px-3 py-2.5">Society</TableHead>
                  <TableHead className="px-3 py-2.5">Date</TableHead>
                  <TableHead className="px-3 py-2.5">ADOSA Comment</TableHead>
                  <TableHead className="px-3 py-2.5">Permission Doc</TableHead>
                  <TableHead className="px-3 py-2.5 text-center">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                    </TableCell>
                  </TableRow>
                ) : pendingEvents.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-40 text-center text-muted-foreground"
                    >
                      No events waiting for final approval.
                    </TableCell>
                  </TableRow>
                ) : (
                  pendingEvents.map((event) => (
                    <TableRow
                      key={event.id}
                      className="hover:bg-muted/50 transition-colors border-b"
                    >
                      <TableCell className="font-medium px-3 py-2">
                        <span
                          className="truncate max-w-[150px]"
                          title={event.name}
                        >
                          {event.name}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {event.society?.name || 'N/A'}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {formatDateHelper(event.dateFrom)}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {event.adosaComment || 'No comment'}
                      </TableCell>
                      <TableCell className="px-3 py-2">
                        {event.permissionDocUrl ? (
                          <a
                            href={getFileUrl(event.permissionDocUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <FileText className="w-4 h-4" /> View
                          </a>
                        ) : (
                          <span className="text-muted-foreground">
                            No document
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-center">
                        <div className="flex gap-2 justify-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              navigate({ to: `/events/${event.id}` })
                            }
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              setActionEvent(event)
                              setActionType('approve')
                            }}
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setActionEvent(event)
                              setActionType('reject')
                            }}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog
        open={!!actionEvent}
        onOpenChange={(open) => !open && setActionEvent(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve'
                ? 'Give Final Approval'
                : 'Reject Event'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve'
                ? 'This is the final approval. The event will be marked as approved after this.'
                : 'Are you sure you want to reject this event?'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="comment">
              {actionType === 'approve'
                ? 'Comment (optional)'
                : 'Reason for rejection'}
            </Label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                actionType === 'approve'
                  ? 'Add a comment...'
                  : 'Enter the reason for rejection...'
              }
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionEvent(null)}>
              Cancel
            </Button>
            <Button
              variant={actionType === 'approve' ? 'default' : 'destructive'}
              onClick={handleAction}
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {actionType === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default EBMemberDashboard
