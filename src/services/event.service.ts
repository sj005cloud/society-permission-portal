import { apiClient } from './api.client'
import type {
  CreateEventRequest,
  Event,
  PagedEventsResponse,
  UpdateEventRequest,
} from './types'

export const eventService = {
  // Common endpoints
  async getEvents(params?: {
    page?: number
    limit?: number
    status?: string
    societyId?: string
  }): Promise<PagedEventsResponse> {
    return apiClient.get('/events', { params })
  },

  async getEventById(id: string): Promise<Event> {
    return apiClient.get(`/events/${id}`)
  },

  async getEventStats(): Promise<any> {
    return apiClient.get('/events/stats/overview')
  },

  // EB Member endpoints
  async getMyEvents(): Promise<Array<Event>> {
    return apiClient.get('/events/eboard/my-events')
  },

  async createDraftEvent(data: CreateEventRequest): Promise<{ event: Event }> {
    return apiClient.post('/events/eboard/draft', data)
  },

  async updateDraftEvent(
    id: string,
    data: UpdateEventRequest,
  ): Promise<{ event: Event }> {
    return apiClient.put(`/events/eboard/${id}`, data)
  },

  async uploadPermissionDoc(
    eventId: string,
    file: File,
  ): Promise<{ event: Event }> {
    const formData = new FormData()
    formData.append('permissionDoc', file)
    return apiClient.post(
      `/events/eboard/${eventId}/permission-doc`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    )
  },

  async submitForApproval(
    eventId: string,
  ): Promise<{ event: Event; warning?: string }> {
    return apiClient.post(`/events/eboard/${eventId}/submit`)
  },

  async uploadEventReport(
    eventId: string,
    file: File,
  ): Promise<{ event: Event }> {
    const formData = new FormData()
    formData.append('eventReport', file)
    return apiClient.post(`/events/eboard/${eventId}/event-report`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  async deleteDraftEvent(eventId: string): Promise<void> {
    return apiClient.delete(`/events/eboard/${eventId}`)
  },

  // Download approved event report as PDF
  async downloadEventReportPDF(
    eventId: string,
    eventName: string,
  ): Promise<void> {
    const response = await fetch(
      `http://localhost:3001/events/eboard/${eventId}/report-pdf`,
      {
        method: 'GET',
        credentials: 'include',
      },
    )

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to download PDF')
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Event_Report_${eventName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  },

  // ADOSA endpoints
  async getAdosaPendingEvents(): Promise<{ events: Array<Event> }> {
    return apiClient.get('/events/adosa/pending')
  },

  async approveAsAdosa(
    eventId: string,
    comment?: string,
  ): Promise<{ event: Event }> {
    return apiClient.post('/events/adosa/approve', { eventId, comment })
  },

  async rejectAsAdosa(
    eventId: string,
    reason: string,
  ): Promise<{ event: Event }> {
    return apiClient.post('/events/adosa/reject', { eventId, reason })
  },

  // DOSA endpoints
  async getDosaPendingEvents(): Promise<{ events: Array<Event> }> {
    return apiClient.get('/events/dosa/pending')
  },

  async approveAsDosa(
    eventId: string,
    comment?: string,
  ): Promise<{ event: Event }> {
    return apiClient.post('/events/dosa/approve', { eventId, comment })
  },

  async rejectAsDosa(
    eventId: string,
    reason: string,
  ): Promise<{ event: Event }> {
    return apiClient.post('/events/dosa/reject', { eventId, reason })
  },
}

// Re-export types for convenience
export type {
  Event,
  CreateEventRequest,
  UpdateEventRequest,
  PagedEventsResponse,
}
