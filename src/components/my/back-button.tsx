import { useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'

/**
 * "Back" control for the Profile and Notifications pages.
 * Goes to the page the user came from (browser history, tracked by the router so it also survives a refresh);
 * when there is nothing to go back to (page opened directly, new tab, shared link) it goes to the dashboard instead.
 */
export function BackButton({ label = 'Back' }: { label?: string }) {
  const router = useRouter()
  const navigate = useNavigate()

  const goBack = () => {
    if (router.history.canGoBack()) router.history.back()
    else void navigate({ to: '/dashboard' })
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={goBack}
      className="-ml-3 mb-4 min-h-11 gap-1.5 px-3 text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft aria-hidden="true" />
      {label}
    </Button>
  )
}
