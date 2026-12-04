import { createFileRoute, redirect } from '@tanstack/react-router'

// Compatibility alias: Member Signup now lives at /login.
export const Route = createFileRoute('/signup')({
  beforeLoad: () => {
    throw redirect({ to: '/login', replace: true })
  },
})
