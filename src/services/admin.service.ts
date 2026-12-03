import { apiClient } from './api.client'
import type {
  ActivityLog,
  AuthUser,
  CreateSocietyRequest,
  CreateUserRequest,
  DashboardStats,
  Society,
  UpdateSocietyRequest,
  UpdateUserRequest,
} from './types'

export const adminService = {
  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    return apiClient.get('/admin/stats')
  },

  // User management
  async getUsers(): Promise<Array<AuthUser>> {
    return apiClient.get('/admin/users')
  },

  async getUserById(id: string): Promise<AuthUser> {
    return apiClient.get(`/admin/users/${id}`)
  },

  async createUser(data: CreateUserRequest): Promise<AuthUser> {
    return apiClient.post('/admin/users', data)
  },

  async updateUser(id: string, data: UpdateUserRequest): Promise<AuthUser> {
    return apiClient.patch(`/admin/users/${id}`, data)
  },

  async deleteUser(id: string): Promise<void> {
    return apiClient.delete(`/admin/users/${id}`)
  },

  async toggleUserStatus(id: string): Promise<AuthUser> {
    return apiClient.patch(`/admin/users/${id}/toggle-status`)
  },

  async resetPassword(id: string, newPassword: string): Promise<void> {
    return apiClient.patch(`/admin/users/${id}/reset-password`, { newPassword })
  },

  // Society management
  async getSocieties(): Promise<Array<Society>> {
    return apiClient.get('/admin/societies')
  },

  async getSocietyById(id: string): Promise<Society> {
    return apiClient.get(`/admin/societies/${id}`)
  },

  async createSociety(data: CreateSocietyRequest): Promise<Society> {
    return apiClient.post('/admin/societies', data)
  },

  async updateSociety(
    id: string,
    data: UpdateSocietyRequest,
  ): Promise<Society> {
    return apiClient.patch(`/admin/societies/${id}`, data)
  },

  async deleteSociety(id: string): Promise<void> {
    return apiClient.delete(`/admin/societies/${id}`)
  },

  async updateSocietyBudget(
    id: string,
    data: { currentBudget?: number; totalBudget?: number },
  ): Promise<{ society: Society }> {
    return apiClient.patch(`/admin/societies/${id}/budget`, data)
  },

  // Activity logs
  async getActivityLogs(params?: {
    page?: number
    limit?: number
    userId?: string
    action?: string
    entityType?: string
  }): Promise<{
    data: Array<ActivityLog>
    meta: { page: number; limit: number; total: number }
  }> {
    return apiClient.get('/admin/activity-logs', { params })
  },
}

// Re-export types
export type {
  AuthUser,
  Society,
  ActivityLog,
  DashboardStats,
  CreateUserRequest,
  UpdateUserRequest,
}
