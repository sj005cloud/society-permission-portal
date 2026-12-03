import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ClassValue } from 'clsx'

export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs))
}

// Backend URL for file downloads (same base as the API client)
import { URL as API_BASE } from '@/config'
const BACKEND_URL = API_BASE.replace(/\/$/, '')

/**
 * Convert a relative file path from the backend to a full URL
 * @param path - The relative path (e.g., /uploads/permissions/file.pdf)
 * @returns The full URL to the file
 */
export function getFileUrl(path: string | null | undefined): string {
  if (!path) return ''
  // If it's already a full URL, return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  // Otherwise prepend the backend URL
  return `${BACKEND_URL}${path}`
}
