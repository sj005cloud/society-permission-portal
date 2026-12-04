import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Loader2,
  MapPin,
  Send,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import type { Event } from '@/services'
import { eventService } from '@/services'
import { useAuth } from '@/hooks/use-auth'
import { getFileUrl } from '@/lib/utils'

import { Button } from '@/components/ui/button'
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
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'

export const Route = createFileRoute('/events/$eventId')({
  component: EventDetailPage,
})

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A'
  try {
    return format(new Date(dateString), 'PPP')
  } catch {
    return 'Invalid Date'
  }
}

function formatTime(timeString: string | null | undefined): string {
  if (!timeString) return ''
  try {
    const [hours, minutes] = timeString.split(':')
    const date = new Date()
    date.setHours(parseInt(hours, 10))
    date.setMinutes(parseInt(minutes, 10))
    return format(date, 'h:mm a')
  } catch {
    return ''
  }
}

const StatusBadge = ({ status }: { status: Event['status'] }) => {
  switch (status) {
    case 'APPROVED':
      return (
        <Badge variant="success" className="text-sm">
          <CheckCircle className="w-4 h-4 mr-1" /> Approved
        </Badge>
      )
    case 'REJECTED':
      return (
        <Badge variant="destructive" className="text-sm">
          <XCircle className="w-4 h-4 mr-1" /> Rejected
        </Badge>
      )
    case 'WAITING_FOR_FINAL_APPROVAL':
      return (
        <Badge variant="warning" className="text-sm">
          <Clock className="w-4 h-4 mr-1" /> Waiting for DOSA
        </Badge>
      )
    case 'PENDING':
      return (
        <Badge variant="outline" className="text-sm">
          <Clock className="w-4 h-4 mr-1" /> Pending Approval
        </Badge>
      )
    case 'DRAFT':
    default:
      return (
        <Badge variant="secondary" className="text-sm">
          <FileText className="w-4 h-4 mr-1" /> Draft
        </Badge>
      )
  }
}

function EventDetailPage() {
  const navigate = useNavigate()
  const { eventId } = Route.useParams()
  const { user } = useAuth()

  const [event, setEvent] = useState<Event | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchEvent = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await eventService.getEventById(eventId)
      setEvent(response)
    } catch (error) {
      console.error('Error fetching event:', error)
      toast.error('Failed to load event details')
    } finally {
      setIsLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    fetchEvent()
  }, [fetchEvent])

  const handleUploadPermissionDoc = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file')
      return
    }

    try {
      await eventService.uploadPermissionDoc(eventId, file)
      toast.success('Permission document uploaded')
      fetchEvent()
    } catch (error) {
      toast.error('Failed to upload document')
    }
  }

  const handleUploadEventReport = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file')
      return
    }

    try {
      await eventService.uploadEventReport(eventId, file)
      toast.success('Event report uploaded')
      fetchEvent()
    } catch (error) {
      toast.error('Failed to upload report')
    }
  }

  const handleSubmitForApproval = async () => {
    setIsSubmitting(true)
    try {
      await eventService.submitForApproval(eventId)
      toast.success('Event submitted for approval')
      setShowSubmitDialog(false)
      fetchEvent()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to submit event')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    setIsSubmitting(true)
    try {
      await eventService.deleteDraftEvent(eventId)
      toast.success('Event deleted')
      navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete event')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    )
  }

  if (!event) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <p className="text-destructive">
          Event not found or could not be loaded.
        </p>
        <Button variant="outline" onClick={() => navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
      </div>
    )
  }

  const isOwner = user?.id === event.createdByUserId
  const canEdit = isOwner && event.status === 'DRAFT'
  const canSubmit =
    isOwner && event.status === 'DRAFT' && event.permissionDocUrl
  const canDelete = isOwner && event.status === 'DRAFT'
  const canUploadReport = isOwner && event.status === 'APPROVED'
  const canDownloadPDF = isOwner && event.status === 'APPROVED'

  const handleDownloadPDF = async () => {
    try {
      toast.loading('Generating PDF report...')
      await eventService.downloadEventReportPDF(eventId, event.name)
      toast.dismiss()
      toast.success('PDF report downloaded')
    } catch (error: any) {
      toast.dismiss()
      toast.error(error.message || 'Failed to download PDF report')
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
      </div>

      {/* Event Card */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{event.name}</CardTitle>
              <CardDescription className="mt-1">
                {event.society?.name || 'Society'}
              </CardDescription>
            </div>
            <StatusBadge status={event.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Event Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>
                  {formatDate(event.dateFrom)} - {formatDate(event.dateTo)}
                </span>
              </div>
              {(event.timeFrom || event.timeTo) && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>
                    {formatTime(event.timeFrom)} - {formatTime(event.timeTo)}
                  </span>
                </div>
              )}
              {event.venue && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>{event.venue}</span>
                </div>
              )}
            </div>
            {event.tentativeBudget && (
              <div>
                <p className="text-sm text-muted-foreground">
                  Tentative Budget
                </p>
                <p className="text-lg font-semibold">
                  ₹{event.tentativeBudget.toLocaleString()}
                </p>
              </div>
            )}
          </div>

          {event.description && (
            <>
              <Separator />
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {event.description}
                </p>
              </div>
            </>
          )}

          {/* Approval Comments */}
          {(event.adosaComment ||
            event.dosaComment ||
            event.rejectionReason) && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-semibold">Comments</h3>
                {event.adosaComment && (
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">
                      ADOSA Comment
                    </p>
                    <p>{event.adosaComment}</p>
                  </div>
                )}
                {event.dosaComment && (
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">
                      DOSA Comment
                    </p>
                    <p>{event.dosaComment}</p>
                  </div>
                )}
                {event.rejectionReason && (
                  <div className="p-3 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
                    <p className="text-xs text-red-600 dark:text-red-400 mb-1">
                      Rejection Reason
                    </p>
                    <p className="text-red-700 dark:text-red-300">
                      {event.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Documents Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Documents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Permission Document */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h4 className="font-medium">Permission Document</h4>
              <p className="text-sm text-muted-foreground">
                {event.permissionDocName ||
                  (event.permissionDocUrl
                    ? 'Document uploaded'
                    : 'No document uploaded')}
              </p>
            </div>
            <div className="flex gap-2">
              {event.permissionDocUrl ? (
                <Button variant="outline" size="sm" asChild>
                  <a
                    href={getFileUrl(event.permissionDocUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="w-4 h-4 mr-2" /> Download
                  </a>
                </Button>
              ) : canEdit ? (
                <>
                  <Input
                    type="file"
                    accept="application/pdf"
                    onChange={handleUploadPermissionDoc}
                    className="hidden"
                    id="permission-doc-upload"
                  />
                  <label htmlFor="permission-doc-upload">
                    <Button variant="outline" size="sm" asChild>
                      <span className="cursor-pointer">
                        <Upload className="w-4 h-4 mr-2" /> Upload
                      </span>
                    </Button>
                  </label>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Not uploaded
                </span>
              )}
            </div>
          </div>

          {/* Event Report */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h4 className="font-medium">Event Report</h4>
              <p className="text-sm text-muted-foreground">
                {event.eventReportName ||
                  (event.eventReportUrl
                    ? 'Report uploaded'
                    : 'No report uploaded')}
              </p>
            </div>
            <div className="flex gap-2">
              {event.eventReportUrl ? (
                <Button variant="outline" size="sm" asChild>
                  <a
                    href={getFileUrl(event.eventReportUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="w-4 h-4 mr-2" /> Download
                  </a>
                </Button>
              ) : canUploadReport ? (
                <>
                  <Input
                    type="file"
                    accept="application/pdf"
                    onChange={handleUploadEventReport}
                    className="hidden"
                    id="event-report-upload"
                  />
                  <label htmlFor="event-report-upload">
                    <Button variant="outline" size="sm" asChild>
                      <span className="cursor-pointer">
                        <Upload className="w-4 h-4 mr-2" /> Upload Report
                      </span>
                    </Button>
                  </label>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {event.status === 'APPROVED'
                    ? 'Pending upload'
                    : 'Available after approval'}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      {isOwner && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {canSubmit && (
                <Button onClick={() => setShowSubmitDialog(true)}>
                  <Send className="w-4 h-4 mr-2" /> Submit for Approval
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="destructive"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Delete Event
                </Button>
              )}
              {canDownloadPDF && (
                <Button variant="outline" onClick={handleDownloadPDF}>
                  <Download className="w-4 h-4 mr-2" /> Download Event Report
                  PDF
                </Button>
              )}
              {!canSubmit &&
                !canDelete &&
                !canUploadReport &&
                !canDownloadPDF && (
                  <p className="text-sm text-muted-foreground">
                    {event.status === 'DRAFT' && !event.permissionDocUrl
                      ? 'Upload a permission document to submit for approval.'
                      : 'No actions available at this stage.'}
                  </p>
                )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Submit Dialog */}
      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit for Approval</DialogTitle>
            <DialogDescription>
              Are you sure you want to submit this event for approval? Once
              submitted, you won't be able to edit it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowSubmitDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitForApproval} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Event</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this event? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
