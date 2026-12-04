import { useLocation } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { AppSidebar } from '@/components/my/app-sidebar'
import { SiteHeader } from '@/components/my/site-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { Toaster } from '@/components/ui/sonner'

const STANDALONE_PATHS = ['/', '/login', '/signup', '/signin', '/activate', '/dashboard']

export default function LayoutShell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const pathname = location.pathname
  // Auth screens and the dashboard render their own full-page chrome.
  const isStandalonePage = STANDALONE_PATHS.includes(pathname)

  if (isStandalonePage) {
    return (
      <>
        {children}
        <Toaster />
      </>
    )
  }

  return (
    <SidebarProvider
      defaultOpen={true}
      style={
        {
          '--sidebar-width': 'calc(var(--spacing) * 72)',
        } as React.CSSProperties
      }
    >
      <div className="flex flex-1">
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col">
            {children}
            <Toaster />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
