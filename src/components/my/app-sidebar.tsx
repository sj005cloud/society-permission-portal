import * as React from 'react'
import { IconDashboard, IconPlus } from '@tabler/icons-react'

import { NavMain } from './nav-main'
import { NavSecondary } from './nav-secondary'
import { NavUser } from './nav-user'
import { useAuth } from '@/hooks/use-auth'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()

  const getNavItems = () => {
    const items = [
      {
        title: 'Dashboard',
        url: '/dashboard',
        icon: IconDashboard,
      },
    ]

    if (user?.role === 'EBOARD_MEMBER') {
      items.push({
        title: 'Create Event',
        url: '/create-an-event',
        icon: IconPlus,
      })
    }

    return items
  }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="/dashboard">
                <img
                  src="/tietlogo.png"
                  alt="TI"
                  width={20}
                  height={20}
                  className="!size-5"
                />
                <span className="text-base font-semibold">
                  Society Permissions Portal
                </span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={getNavItems()} />
        <NavSecondary items={[]} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
