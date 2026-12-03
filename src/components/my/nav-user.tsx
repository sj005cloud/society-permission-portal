// Using public path

import {
  IconDotsVertical,
  IconLogout,
  IconUserCircle,
} from '@tabler/icons-react'

import { useState } from 'react'
import ChangePasswordPopup from '../nav/change-pass'
import { useAuth } from '@/hooks/use-auth'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

const anon = { src: '/anon.jpeg' }

export function NavUser() {
  const { isMobile } = useSidebar()
  const { user, logout } = useAuth()

  const [showChangePasswordPopup, setShowChangePasswordPopup] = useState(false)

  const handleLogout = () => {
    logout()
  }

  const handleChangePassword = () => {
    setShowChangePasswordPopup(true)
  }

  const handleCloseChangePasswordPopup = () => {
    setShowChangePasswordPopup(false)
  }

  const getRoleLabel = () => {
    switch (user?.role) {
      case 'ADMIN':
        return 'Administrator'
      case 'DOAA':
        return 'DOSA'
      case 'ADOAA':
        return 'ADOSA'
      case 'EBOARD_MEMBER':
        return 'EB Member'
      default:
        return user?.role || ''
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg grayscale">
                <AvatarImage src={anon.src} alt="User" />
                <AvatarFallback className="rounded-lg">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user?.name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {user?.email}
                </span>
              </div>
              <IconDotsVertical className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? 'bottom' : 'right'}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={anon.src} alt="User" />
                  <AvatarFallback className="rounded-lg">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user?.name}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {getRoleLabel()}
                    {user?.society && ` • ${user.society.name}`}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={handleChangePassword}>
                <IconUserCircle />
                Change Password
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <IconLogout />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>

      <ChangePasswordPopup
        isOpen={showChangePasswordPopup}
        onClose={handleCloseChangePasswordPopup}
      />
    </SidebarMenu>
  )
}
