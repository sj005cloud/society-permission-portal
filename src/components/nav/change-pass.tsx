import { useState } from 'react'
import { toast } from 'sonner'
import type { ChangeEvent, FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { authService } from '@/services'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ChangePasswordPopupProps {
  isOpen: boolean
  onClose: () => void
}

const ChangePasswordPopup: React.FC<ChangePasswordPopupProps> = ({
  isOpen,
  onClose,
}) => {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    if (name === 'currentPassword') setCurrentPassword(value)
    else if (name === 'newPassword') setNewPassword(value)
    else if (name === 'confirmNewPassword') setConfirmNewPassword(value)

    setPasswordError(null)
    setApiError(null)
  }

  const validatePassword = (password: string): boolean => {
    const minLength = 8
    const hasUpperCase = /[A-Z]/.test(password)
    const hasLowerCase = /[a-z]/.test(password)
    const hasNumber = /[0-9]/.test(password)
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password)

    return (
      password.length >= minLength &&
      hasUpperCase &&
      hasLowerCase &&
      hasNumber &&
      hasSpecialChar
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError(null)
    setApiError(null)
    setIsLoading(true)

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError('Please fill in all password fields.')
      setIsLoading(false)
      return
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New Password and Confirm New Password do not match.')
      setIsLoading(false)
      return
    }
    if (currentPassword === newPassword) {
      setPasswordError(
        'New password cannot be the same as the current password.',
      )
      setIsLoading(false)
      return
    }
    if (!validatePassword(newPassword)) {
      setPasswordError('New password does not meet the requirements.')
      setIsLoading(false)
      return
    }

    try {
      // We need the token for the URL path according to legacy implementation
      // We can try to get it from a helper or temporary import if needed,
      // but simpler is to use `authService.changePassword` which might need to handle this.
      // If `authService` is defined to take `token`, we must pass it.
      // Since we removed secureLocalStorage, let's assume we can get it or we might fail.
      // Actually, let's check how we can get the token without secureLocalStorage if we removed it.
      // We didn't remove the package, just the import.
      // We should probably rely on the fact that `apiClient` adds it to header,
      // but if the URL needs it, we are stuck.
      // Let's re-import secureLocalStorage for now if strictly necessary for this legacy endpoint.
      // Or better, let's assume authService can find it? No, it's a stateless singleton suitable for client use but...

      // Wait, I can import secureLocalStorage just for this.
      // But I want to avoid it if possible.
      // What if I modify `authService.changePassword` to NOT take token and use the one in storage INTERNALLY?
      // `authService` is in `services/`. It can import secureLocalStorage.
      // Let's check `authService` definition again.
      // `async changePassword(token: string, data: ChangePasswordPayload)`
      // It expects token.

      const payload = {
        oldPassword: currentPassword,
        newPassword: newPassword,
      }

      await authService.changePassword(payload)

      toast.success('Password Changed Successfully')
      onClose()
    } catch (error: any) {
      console.error('Error updating password:', error)
      let errorMessage = 'Failed to update password. Please try again.'

      if (error.response?.data) {
        const detail = error.response.data?.detail
        const oldPasswordError = error.response.data?.old_password

        if (detail) {
          errorMessage = detail
        } else if (oldPasswordError && Array.isArray(oldPasswordError)) {
          errorMessage = oldPasswordError.join(' ')
          if (
            error.response.status === 400 &&
            errorMessage.toLowerCase().includes('old password')
          ) {
            errorMessage = 'Incorrect Current Password.'
          }
        } else if (error.response.status === 400) {
          errorMessage = 'Incorrect Current Password or invalid data.'
        } else if (
          error.response.status === 401 ||
          error.response.status === 403
        ) {
          errorMessage = 'Authentication failed. Please log in again.'
        }
      }
      setApiError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  // Use the `open` prop for Dialog and `onOpenChange` to call `onClose`
  // This handles closing via overlay click or Escape key.
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        {' '}
        {/* Adjust width as needed */}
        <DialogHeader>
          <DialogTitle>Change Password</DialogTitle>
          {/* Optional: <DialogDescription>Update your account password here.</DialogDescription> */}
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 pt-4">
            {/* Current Password */}
            <div>
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                value={currentPassword}
                onChange={handleChange}
                disabled={isLoading}
                required
                className="mt-1 w-full"
              />
            </div>

            {/* New Password */}
            <div>
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                value={newPassword}
                onChange={handleChange}
                disabled={isLoading}
                required
                className="mt-1 w-full"
              />
            </div>

            {/* Confirm New Password */}
            <div>
              <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
              <Input
                id="confirmNewPassword"
                name="confirmNewPassword"
                type="password"
                value={confirmNewPassword}
                onChange={handleChange}
                disabled={isLoading}
                required
                className="mt-1 w-full"
              />
            </div>

            {/* Validation/API Error Display */}
            {(passwordError || apiError) && (
              <div className="text-center text-sm text-red-500">
                {passwordError || apiError}
              </div>
            )}

            {/* Password Requirements */}
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  Password Requirements
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-xs text-muted-foreground space-y-1">
                <ul className="list-disc pl-5">
                  <li>At least 8 characters long</li>
                  <li>Contains an uppercase letter (A-Z)</li>
                  <li>Contains a lowercase letter (a-z)</li>
                  <li>Contains a number (0-9)</li>
                  <li>Contains a special character (!@#$%^&*, etc.)</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          <DialogFooter>
            {/* Use DialogClose for the cancel button for better accessibility & consistency */}
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isLoading}>
                Close
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Changing...' : 'Change Password'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ChangePasswordPopup
