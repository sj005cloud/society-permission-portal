import { apiClient } from './api.client'
import type { AuthUser, LoginRequest, LoginResponse } from './types'

export const authService = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    return apiClient.post('/auth/login', data)
  },

  async logout(): Promise<void> {
    return apiClient.post('/auth/logout')
  },

  async getCurrentUser(): Promise<{ user: AuthUser }> {
    return apiClient.get('/auth/me')
  },

  async updateProfile(data: { name?: string; email?: string }): Promise<any> {
    return apiClient.patch('/auth/update', data)
  },

  async changePassword(data: {
    oldPassword: string
    newPassword: string
  }): Promise<any> {
    return apiClient.patch('/auth/change-password', data)
  },
}
