import { createFileRoute } from '@tanstack/react-router'
import { apiFetch, assetSrc } from '@/data/api'
import { getStoredAuth, setStoredAuth } from '@/data/auth'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { LoaderCircle, RefreshCw, Save } from 'lucide-react'

import { BackButton } from '@/components/my/back-button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
})

type Gender = 'male' | 'female'
type GenderSelection = Gender | ''

type ProfileUser = {
  id: string | number
  name: string
  email: string
  avatar: string | null
  gender: Gender | null
  hostel: string | null
  // 'STUDENT' for society members and General Secretaries; faculty / ADOSA / DOSA / admin accounts have no roll number
  role: string
  rollNumber: string | null
}

type ProfileResponse = {
  user: ProfileUser
}

type ProfileUpdate = {
  name: string
  gender: Gender
  hostel: string
  rollNumber?: string
}

const ROLL_NUMBER_PATTERN = /^[A-Za-z0-9/-]{0,20}$/

const HOSTELS_BY_GENDER: Record<Gender, readonly string[]> = {
  male: [
    'Agira',
    'Amritam',
    'Prithvi',
    'Neeram',
    'Vyan',
    'Tejas',
    'Ambaram',
    'Viyat',
    'Anantam',
    'Vyom',
    'FRF/G',
    'Day-Scholar',
  ],
  female: [
    'Vasudha',
    'Vashudha',
    'Ira',
    'Ananta',
    'Dhriti',
    'Vahni',
    'Pavani',
    'Day-Scholar',
  ],
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseGender(value: unknown): Gender | null {
  if (typeof value !== 'string') return null
  const normalized = value.toLowerCase()
  return normalized === 'male' || normalized === 'female' ? normalized : null
}

function parseProfileResponse(value: unknown): ProfileResponse {
  if (!isRecord(value) || !isRecord(value.user)) {
    throw new Error('The profile response was not in the expected format.')
  }

  const rawUser = value.user
  if (
    (typeof rawUser.id !== 'string' && typeof rawUser.id !== 'number') ||
    typeof rawUser.name !== 'string' ||
    typeof rawUser.email !== 'string'
  ) {
    throw new Error('The profile response was missing required information.')
  }

  const gender = parseGender(rawUser.gender)
  const rawHostel = typeof rawUser.hostel === 'string' ? rawUser.hostel : null
  const hostel =
    gender && rawHostel && HOSTELS_BY_GENDER[gender].includes(rawHostel)
      ? rawHostel
      : null

  return {
    user: {
      id: rawUser.id,
      name: rawUser.name,
      email: rawUser.email,
      avatar: typeof rawUser.avatar === 'string' ? rawUser.avatar : null,
      gender,
      hostel,
      role: typeof rawUser.role === 'string' ? rawUser.role : '',
      rollNumber: typeof rawUser.rollNumber === 'string' ? rawUser.rollNumber : null,
    },
  }
}

async function responseError(response: Response, fallback: string) {
  try {
    const payload: unknown = await response.json()
    if (isRecord(payload)) {
      if (typeof payload.message === 'string') return new Error(payload.message)
      if (typeof payload.error === 'string') return new Error(payload.error)
    }
  } catch {
    // Use the local fallback when the server has no readable error body.
  }
  return new Error(fallback)
}

async function fetchProfile(signal?: AbortSignal): Promise<ProfileUser> {
  const response = await apiFetch('/auth/me', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  })

  if (!response.ok) {
    throw await responseError(response, 'Could not load your profile.')
  }

  const payload: unknown = await response.json()
  return parseProfileResponse(payload).user
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() || 'SP'
  )
}

function ProfilePage() {
  const [profile, setProfile] = useState<ProfileUser | null>(null)
  const [name, setName] = useState('')
  const [gender, setGender] = useState<GenderSelection>('')
  const [hostel, setHostel] = useState('')
  const [rollNumber, setRollNumber] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [savingStage, setSavingStage] = useState<
    'idle' | 'uploading' | 'saving'
  >('idle')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)
  const isSaving = savingStage !== 'idle'

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)

    void fetchProfile(controller.signal)
      .then((user) => {
        setProfile(user)
        setName(user.name)
        setGender(user.gender ?? '')
        setHostel(user.hostel ?? '')
        setRollNumber(user.rollNumber ?? '')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Could not load your profile.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    [],
  )

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0] ?? null
    setSaveError(null)
    setSavedMessage(null)

    if (file && !file.type.startsWith('image/')) {
      setAvatarError('Choose an image file for your profile photo.')
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
      setAvatarFile(null)
      setAvatarPreview(null)
      event.currentTarget.value = ''
      return
    }

    setAvatarError(null)
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const nextPreview = file ? URL.createObjectURL(file) : null
    previewUrlRef.current = nextPreview
    setAvatarFile(file)
    setAvatarPreview(nextPreview)
  }

  const handleGenderChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const selectedGender = parseGender(event.currentTarget.value) ?? ''
    setGender(selectedGender)
    setHostel('')
    setSaveError(null)
    setSavedMessage(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile || isSaving) return

    setSaveError(null)
    setSavedMessage(null)
    if (!gender || !HOSTELS_BY_GENDER[gender].includes(hostel)) {
      setSaveError('Choose a gender and a matching hostel before saving.')
      return
    }

    // Roll number exists for students only (society members and General Secretaries)
    const isStudent = profile.role === 'STUDENT'
    if (isStudent && !ROLL_NUMBER_PATTERN.test(rollNumber.trim())) {
      setSaveError('Roll number can only contain letters, digits, "-" and "/" (up to 20 characters).')
      return
    }

    let photoUploaded = false

    try {
      if (avatarFile) {
        setSavingStage('uploading')
        const formData = new FormData()
        formData.append('avatar', avatarFile)
        const uploadResponse = await apiFetch('/profile/avatar', {
          method: 'POST',
          credentials: 'same-origin',
          body: formData,
        })

        if (!uploadResponse.ok) {
          throw await responseError(
            uploadResponse,
            'Could not upload your profile photo.',
          )
        }
        photoUploaded = true
      }

      setSavingStage('saving')
      const update: ProfileUpdate = {
        name: name.trim(),
        gender,
        hostel,
        ...(isStudent ? { rollNumber: rollNumber.trim() } : {}),
      }
      const response = await apiFetch('/auth/profile', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update),
      })

      if (!response.ok) {
        throw await responseError(response, 'Could not save your profile.')
      }

      const saved = parseProfileResponse(await response.json()).user
      setProfile(saved)
      // reflect the new name/photo everywhere else in the app (navbar, greetings)
      const stored = getStoredAuth()
      if (stored) {
        setStoredAuth({
          ...stored,
          name: saved.name,
          shortName: saved.name.trim().split(/\s+/)[0] || saved.name,
          avatar: saved.avatar ?? stored.avatar,
        })
      }
      setName(update.name)
      setRollNumber(saved.rollNumber ?? '')
      setAvatarFile(null)
      setAvatarError(null)
      if (avatarInputRef.current) avatarInputRef.current.value = ''
      setSavedMessage('Your profile changes have been saved.')
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Could not save your profile.'
      setSaveError(
        photoUploaded
          ? `Your photo was uploaded, but the rest of your profile was not saved. ${message}`
          : message,
      )
    } finally {
      setSavingStage('idle')
    }
  }

  const hostelOptions = gender ? HOSTELS_BY_GENDER[gender] : []
  const displayedAvatar = avatarPreview ?? assetSrc(profile?.avatar)

  return (
    <main className="container mx-auto w-full max-w-5xl px-4 py-8 md:px-6">
      <BackButton />
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Account</p>
          <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Keep your contact and residence details up to date.
          </p>
        </div>
        {loadError && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setReloadKey((current) => current + 1)}
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            Try again
          </Button>
        )}
      </header>

      {loading && (
        <Card>
          <CardContent className="py-8">
            <p role="status" className="text-sm text-muted-foreground">
              Loading your profile…
            </p>
          </CardContent>
        </Card>
      )}

      {!loading && loadError && (
        <Card>
          <CardContent className="py-8">
            <div role="alert" className="space-y-2">
              <p className="font-medium">We couldn’t load your profile.</p>
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <a
                href="/signin"
                className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Sign in again
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && !loadError && profile && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle>
              <h2 className="text-lg">Personal details</h2>
            </CardTitle>
            <CardDescription>
              Your email is managed by your account and can’t be changed here.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-8">
              <section
                aria-labelledby="profile-photo-heading"
                className="flex flex-col gap-4 sm:flex-row sm:items-center"
              >
                <Avatar className="size-20 border">
                  <AvatarImage
                    src={displayedAvatar}
                    alt={`${profile.name}'s profile photo`}
                  />
                  <AvatarFallback className="text-xl font-semibold">
                    {getInitials(name || profile.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 space-y-2">
                  <h3 id="profile-photo-heading" className="font-medium">
                    Profile photo
                  </h3>
                  <p id="avatar-help" className="text-sm text-muted-foreground">
                    Choose an image file. Your photo is uploaded when you save.
                  </p>
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="avatar">Choose a photo</Label>
                      <Input
                        ref={avatarInputRef}
                        id="avatar"
                        name="avatar"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        aria-describedby={
                          avatarError
                            ? 'avatar-help avatar-error'
                            : 'avatar-help'
                        }
                        aria-invalid={avatarError ? true : undefined}
                        disabled={isSaving}
                        className="min-h-11 max-w-sm cursor-pointer file:mr-3 file:cursor-pointer"
                      />
                    </div>
                    {avatarFile && (
                      <span className="max-w-full truncate text-sm text-muted-foreground">
                        Selected: {avatarFile.name}
                      </span>
                    )}
                  </div>
                  {avatarError && (
                    <p
                      id="avatar-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {avatarError}
                    </p>
                  )}
                </div>
              </section>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">
                    Full name <span aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="profile-name"
                    name="name"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => {
                      setName(event.currentTarget.value)
                      setSaveError(null)
                      setSavedMessage(null)
                    }}
                    disabled={isSaving}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-email">Email address</Label>
                  <Input
                    id="profile-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={profile.email}
                    readOnly
                    aria-describedby="email-help"
                    className="bg-muted text-muted-foreground"
                  />
                  <p id="email-help" className="text-xs text-muted-foreground">
                    Email is display-only.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-gender">
                    Gender <span aria-hidden="true">*</span>
                  </Label>
                  <select
                    id="profile-gender"
                    name="gender"
                    autoComplete="sex"
                    required
                    value={gender}
                    onChange={handleGenderChange}
                    disabled={isSaving}
                    className="border-input bg-background focus-visible:ring-ring/50 min-h-11 w-full rounded-md border px-3 text-base shadow-xs outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="" disabled>
                      Choose a gender
                    </option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-hostel">
                    Hostel <span aria-hidden="true">*</span>
                  </Label>
                  <select
                    id="profile-hostel"
                    name="hostel"
                    required
                    value={hostel}
                    onChange={(event) => {
                      setHostel(event.currentTarget.value)
                      setSaveError(null)
                      setSavedMessage(null)
                    }}
                    disabled={!gender || isSaving}
                    aria-describedby="hostel-help"
                    className="border-input bg-background focus-visible:ring-ring/50 min-h-11 w-full rounded-md border px-3 text-base shadow-xs outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="" disabled>
                      {gender ? 'Choose a hostel' : 'Choose gender first'}
                    </option>
                    {hostelOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <p id="hostel-help" className="text-xs text-muted-foreground">
                    {gender
                      ? 'Hostel options match the selected gender.'
                      : 'Hostel options appear after you choose a gender.'}
                  </p>
                </div>

                {profile.role === 'STUDENT' && (
                  <div className="space-y-2">
                    <Label htmlFor="profile-roll-number">Roll number</Label>
                    <Input
                      id="profile-roll-number"
                      name="rollNumber"
                      autoComplete="off"
                      inputMode="text"
                      maxLength={20}
                      value={rollNumber}
                      onChange={(event) => {
                        setRollNumber(event.currentTarget.value)
                        setSaveError(null)
                        setSavedMessage(null)
                      }}
                      disabled={isSaving}
                      aria-describedby="roll-number-help"
                    />
                    <p id="roll-number-help" className="text-xs text-muted-foreground">
                      Your university roll number.
                    </p>
                  </div>
                )}
              </div>

              {saveError && (
                <p
                  id="profile-save-error"
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  {saveError}
                </p>
              )}
              {savedMessage && (
                <p
                  role="status"
                  className="rounded-md border border-border bg-muted/50 p-3 text-sm"
                >
                  {savedMessage}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="min-h-11 sm:min-w-36"
                >
                  {isSaving ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  {savingStage === 'uploading'
                    ? 'Uploading photo…'
                    : savingStage === 'saving'
                      ? 'Saving…'
                      : 'Save changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </main>
  )
}
