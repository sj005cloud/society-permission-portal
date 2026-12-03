import { useEffect, useState } from 'react'
import {
  Activity,
  Building2,
  Calendar,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

import type {
  ActivityLog,
  AuthUser,
  DashboardStats,
  Role,
  Society,
} from '@/services/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { adminService } from '@/services'

// =============================================================================
// Admin Dashboard Component
// =============================================================================

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Admin Dashboard</h2>
        <p className="text-muted-foreground">
          Manage users, societies, and view system activity
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="societies">Societies</TabsTrigger>
          <TabsTrigger value="logs">Activity Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab />
        </TabsContent>
        <TabsContent value="users">
          <UsersTab />
        </TabsContent>
        <TabsContent value="societies">
          <SocietiesTab />
        </TabsContent>
        <TabsContent value="logs">
          <ActivityLogsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// =============================================================================
// Overview Tab
// =============================================================================

function OverviewTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    setLoading(true)
    try {
      const data = await adminService.getDashboardStats()
      setStats(data)
    } catch (error: any) {
      toast.error('Failed to load stats')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!stats) return null

  return (
    <div className="space-y-6 mt-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Societies
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSocieties}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Events</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEvents}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Approval
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingEvents}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Event Status Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span>Approved</span>
                <Badge variant="default">{stats.approvedEvents}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Pending</span>
                <Badge variant="secondary">{stats.pendingEvents}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Rejected</span>
                <Badge variant="destructive">{stats.rejectedEvents}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// =============================================================================
// Users Tab
// =============================================================================

function UsersTab() {
  const [users, setUsers] = useState<Array<AuthUser>>([])
  const [societies, setSocieties] = useState<Array<Society>>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'EBOARD_MEMBER' as Role,
    societyId: '',
    isActive: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [usersData, societiesData] = await Promise.all([
        adminService.getUsers(),
        adminService.getSocieties(),
      ])
      setUsers(usersData)
      setSocieties(societiesData)
    } catch (error: any) {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'EBOARD_MEMBER',
      societyId: '',
      isActive: true,
    })
    setEditingUser(null)
  }

  const handleOpenCreate = () => {
    resetForm()
    setDialogOpen(true)
  }

  const handleOpenEdit = (user: AuthUser) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      societyId: user.societyId || '',
      isActive: user.isActive,
    })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    try {
      if (editingUser) {
        await adminService.updateUser(editingUser.id, {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          societyId: formData.societyId || undefined,
          isActive: formData.isActive,
        })
        toast.success('User updated')
      } else {
        await adminService.createUser({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          societyId: formData.societyId || undefined,
        })
        toast.success('User created')
      }
      setDialogOpen(false)
      loadData()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Operation failed')
    }
  }

  const handleToggleStatus = async (user: AuthUser) => {
    try {
      await adminService.toggleUserStatus(user.id)
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`)
      loadData()
    } catch (error: any) {
      toast.error('Failed to toggle status')
    }
  }

  const handleDelete = async (user: AuthUser) => {
    if (!confirm(`Delete user "${user.name}"?`)) return
    try {
      await adminService.deleteUser(user.id)
      toast.success('User deleted')
      loadData()
    } catch (error: any) {
      toast.error('Failed to delete user')
    }
  }

  const getRoleLabel = (role: Role) => {
    const labels: Record<Role, string> = {
      ADMIN: 'Administrator',
      EBOARD_MEMBER: 'EB Member',
      ADOAA: 'ADOSA',
      DOAA: 'DOSA',
    }
    return labels[role]
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">User Management</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw className="h-4 w-4 mr-1" /> Refresh
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="h-4 w-4 mr-1" /> Add User
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingUser ? 'Edit User' : 'Create User'}
                </DialogTitle>
                <DialogDescription>
                  {editingUser
                    ? 'Update user details'
                    : 'Add a new user to the system'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Full name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="user@example.com"
                  />
                </div>
                {!editingUser && (
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input
                      type="password"
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      placeholder="Password"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(v) =>
                      setFormData({ ...formData, role: v as Role })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Administrator</SelectItem>
                      <SelectItem value="EBOARD_MEMBER">EB Member</SelectItem>
                      <SelectItem value="ADOAA">ADOSA</SelectItem>
                      <SelectItem value="DOAA">DOSA</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {formData.role === 'EBOARD_MEMBER' && (
                  <div className="space-y-2">
                    <Label>Society</Label>
                    <Select
                      value={formData.societyId}
                      onValueChange={(v) =>
                        setFormData({ ...formData, societyId: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select society" />
                      </SelectTrigger>
                      <SelectContent>
                        {societies.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>
                  {editingUser ? 'Save Changes' : 'Create User'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Society</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant="outline">{getRoleLabel(user.role)}</Badge>
                </TableCell>
                <TableCell>{user.society?.name || '-'}</TableCell>
                <TableCell>
                  <Badge variant={user.isActive ? 'default' : 'secondary'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleStatus(user)}
                      title={user.isActive ? 'Deactivate' : 'Activate'}
                    >
                      {user.isActive ? (
                        <ToggleRight className="h-4 w-4" />
                      ) : (
                        <ToggleLeft className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(user)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(user)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}

// =============================================================================
// Societies Tab
// =============================================================================

function SocietiesTab() {
  const [societies, setSocieties] = useState<Array<Society>>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSociety, setEditingSociety] = useState<Society | null>(null)
  const [formData, setFormData] = useState({ name: '', abbreviation: '' })

  useEffect(() => {
    loadSocieties()
  }, [])

  const loadSocieties = async () => {
    setLoading(true)
    try {
      const data = await adminService.getSocieties()
      setSocieties(data)
    } catch (error: any) {
      toast.error('Failed to load societies')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenCreate = () => {
    setFormData({ name: '', abbreviation: '' })
    setEditingSociety(null)
    setDialogOpen(true)
  }

  const handleOpenEdit = (society: Society) => {
    setEditingSociety(society)
    setFormData({
      name: society.name,
      abbreviation: society.abbreviation || '',
    })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    try {
      if (editingSociety) {
        await adminService.updateSociety(editingSociety.id, formData)
        toast.success('Society updated')
      } else {
        await adminService.createSociety(formData)
        toast.success('Society created')
      }
      setDialogOpen(false)
      loadSocieties()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Operation failed')
    }
  }

  const handleDelete = async (society: Society) => {
    if (!confirm(`Delete society "${society.name}"?`)) return
    try {
      await adminService.deleteSociety(society.id)
      toast.success('Society deleted')
      loadSocieties()
    } catch (error: any) {
      toast.error('Failed to delete society')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Society Management</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadSocieties}>
            <RefreshCw className="h-4 w-4 mr-1" /> Refresh
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="h-4 w-4 mr-1" /> Add Society
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingSociety ? 'Edit Society' : 'Create Society'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Society name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Abbreviation</Label>
                  <Input
                    value={formData.abbreviation}
                    onChange={(e) =>
                      setFormData({ ...formData, abbreviation: e.target.value })
                    }
                    placeholder="e.g. CCS"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>
                  {editingSociety ? 'Save Changes' : 'Create Society'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Abbreviation</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {societies.map((society) => (
              <TableRow key={society.id}>
                <TableCell className="font-medium">{society.name}</TableCell>
                <TableCell>{society.abbreviation || '-'}</TableCell>
                <TableCell>
                  {new Date(society.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(society)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(society)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}

// =============================================================================
// Activity Logs Tab
// =============================================================================

function ActivityLogsTab() {
  const [logs, setLogs] = useState<Array<ActivityLog>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadLogs()
  }, [])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const response = await adminService.getActivityLogs({ limit: 100 })
      setLogs(response.data)
    } catch (error: any) {
      toast.error('Failed to load logs')
    } finally {
      setLoading(false)
    }
  }

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      USER_LOGIN: 'User Login',
      CREATE_EVENT: 'Event Created',
      UPDATE_EVENT: 'Event Updated',
      SUBMIT_EVENT: 'Event Submitted',
      APPROVE_EVENT: 'Event Approved',
      REJECT_EVENT: 'Event Rejected',
      CREATE_USER: 'User Created',
      UPDATE_USER: 'User Updated',
      DELETE_USER: 'User Deleted',
    }
    return labels[action] || action
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Activity Logs</h3>
        <Button variant="outline" size="sm" onClick={loadLogs}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="text-muted-foreground">
                  {new Date(log.createdAt).toLocaleString()}
                </TableCell>
                <TableCell>{log.user?.name || 'Unknown'}</TableCell>
                <TableCell>
                  <Badge variant="outline">{getActionLabel(log.action)}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {log.entityType}{' '}
                  {log.entityId ? `#${log.entityId.slice(0, 8)}` : ''}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
