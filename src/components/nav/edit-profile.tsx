import React, { useEffect, useRef, useState } from 'react'
import secureLocalStorage from 'react-secure-storage'
import Cropper from 'react-cropper'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { ChangeEvent, FormEvent } from 'react'
import type { ReactCropperElement } from 'react-cropper'
import 'cropperjs/dist/cropper.css'

import { MdDone, MdOutlineEdit } from 'react-icons/md'
import { Button } from '@/components/ui/button'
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

import { authService } from '@/services'

interface EditProfileProps {
  isOpen: boolean
  onClose: () => void
}

const DEFAULT_AVATAR_URL =
  'https://res.cloudinary.com/dy0nzogyx/image/upload/v1713407234/anon_aqpjbq.png'

const EditProfile: React.FC<EditProfileProps> = ({ isOpen, onClose }) => {
  const imgInputRef = useRef<HTMLInputElement>(null)
  const cropperRef = useRef<ReactCropperElement>(null)

  const [formData, setFormData] = useState({
    logo: DEFAULT_AVATAR_URL,
    shortname: '',
    name: '',
  })
  const [tempData, setTempData] = useState({
    logo: DEFAULT_AVATAR_URL,
    shortname: '',
    name: '',
  })

  const [logoImgFile, setLogoImgFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string>(DEFAULT_AVATAR_URL)
  const [showCropper, setShowCropper] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      const prev_logo = secureLocalStorage.getItem('logo') as string | null
      const prev_shortname = secureLocalStorage.getItem('shortname') as
        | string
        | null
      const prev_name = secureLocalStorage.getItem('name') as string | null

      const initialData = {
        logo:
          !prev_logo || prev_logo.includes('anon.9c289d9b.jpeg')
            ? DEFAULT_AVATAR_URL
            : prev_logo,
        shortname: prev_shortname || '',
        name: prev_name || '',
      }

      setFormData(initialData)
      setTempData(initialData)
      setLogoPreview(initialData.logo)
      setLogoImgFile(null)
      setIsDirty(false)
      setError(null)
      setShowCropper(false)
    }
  }, [isOpen])

  useEffect(() => {
    const hasChanged =
      logoImgFile !== null ||
      formData.shortname !== tempData.shortname ||
      formData.name !== tempData.name
    setIsDirty(hasChanged)
  }, [formData, tempData, logoImgFile])

  const handleImageClick = () => {
    if (imgInputRef.current) {
      imgInputRef.current.click()
    }
  }

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        if (reader.readyState === 2) {
          setLogoPreview(reader.result as string)
          setShowCropper(true)
          setError(null)
        }
      }
      reader.readAsDataURL(file)
    }
    if (event.target) {
      event.target.value = ''
    }
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }))
    setError(null)
  }

  const onDoneCrop = () => {
    const cropper = cropperRef.current?.cropper
    if (cropper) {
      const croppedCanvas = cropper.getCroppedCanvas({})
      croppedCanvas.toBlob(
        (blob: Blob | null) => {
          if (blob) {
            const croppedFile = new File([blob], 'cropped_logo.jpeg', {
              type: 'image/jpeg',
            })
            setLogoImgFile(croppedFile)

            const reader = new FileReader()
            reader.onloadend = () => {
              setLogoPreview(reader.result as string)
            }
            reader.readAsDataURL(croppedFile)
          } else {
            console.error('Cropping failed to produce a blob.')
            setError('Could not process the cropped image. Please try again.')
          }
          setShowCropper(false)
        },
        'image/jpeg',
        0.9,
      )
    }
  }

  const onCancelCrop = () => {
    setShowCropper(false)
    setLogoPreview(formData.logo)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isDirty) return

    setIsLoading(true)
    setError(null)
    let uploadedLogoUrl = formData.logo

    try {
      if (logoImgFile) {
        const cloudinaryUploadPreset = 'soc-permi'
        const cloudinaryCloudName = 'dy0nzogyx'
        const uploadFormData = new FormData()
        uploadFormData.append('file', logoImgFile)
        uploadFormData.append('upload_preset', cloudinaryUploadPreset)

        console.log('Uploading to Cloudinary...')
        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`,
          {
            method: 'POST',
            body: uploadFormData,
          },
        )

        if (!res.ok) {
          throw new Error('Cloudinary upload failed')
        }
        const logoUploadResponse = await res.json()
        uploadedLogoUrl = logoUploadResponse.secure_url
        console.log('Cloudinary URL:', uploadedLogoUrl)
      }

      const updatePayload = {
        logo: uploadedLogoUrl,
        shortname: formData.shortname.trim(),
        name: formData.name.trim(),
      }

      console.log('Updating backend profile:', updatePayload)
      const response = await authService.updateProfile(updatePayload)
      console.log('Backend update response:', response)

      secureLocalStorage.setItem('logo', updatePayload.logo)
      secureLocalStorage.setItem('shortname', updatePayload.shortname)
      secureLocalStorage.setItem('name', updatePayload.name)

      setTempData(updatePayload)
      setLogoImgFile(null)
      setIsDirty(false)

      toast.success('Profile Updated', {
        description: 'Your profile information has been saved.',
      })
      onClose()
    } catch (err: any) {
      console.error('Error updating profile:', err)
      let errorMessage = 'Failed to update profile. Please try again.'

      if (err.response?.data) {
        const errors = err.response.data
        if (typeof errors === 'string') {
          errorMessage = errors
        } else if (typeof errors === 'object') {
          errorMessage = Object.values(errors).flat().join(' ')
        }
      } else if (err.message) {
        errorMessage = err.message
      }
      setError(errorMessage)
      toast.error('Update Failed', {
        description: errorMessage,
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      if (showCropper) {
        onCancelCrop()
      }
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-[525px] p-0"
        onPointerDownOutside={(e) => {
          const target = e.target as HTMLElement
          if (target.closest('.cropper-container')) {
            e.preventDefault()
          }
        }}
      >
        {showCropper ? (
          <>
            <DialogHeader className="p-6 pb-0">
              <DialogTitle>Crop Image</DialogTitle>
            </DialogHeader>
            <div className="p-6 pt-2 pb-4 h-[400px]">
              <Cropper
                src={logoPreview}
                style={{ height: '100%', width: '100%' }}
                aspectRatio={1 / 1}
                viewMode={1}
                guides={true}
                zoomable={true}
                background={false}
                responsive={true}
                ref={cropperRef}
                checkOrientation={false}
                autoCropArea={0.9}
              />
            </div>
            <DialogFooter className="p-6 pt-0 flex justify-end gap-2">
              <Button variant="outline" onClick={onCancelCrop}>
                Cancel
              </Button>
              <Button onClick={onDoneCrop}>
                <MdDone className="mr-2 h-4 w-4" /> Done Cropping
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="p-6 pb-4">
              <DialogTitle>Edit Profile</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="px-6 pb-6 grid gap-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative group">
                    <Avatar className="h-24 w-24 ring-1 ring-border">
                      <AvatarImage src={logoPreview} alt="Society Logo" />
                      <AvatarFallback>
                        {formData.shortname?.substring(0, 2).toUpperCase() ||
                          '??'}
                      </AvatarFallback>
                    </Avatar>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="absolute bottom-0 right-0 rounded-full opacity-80 group-hover:opacity-100 transition-opacity"
                      onClick={handleImageClick}
                      aria-label="Change profile picture"
                    >
                      <MdOutlineEdit className="h-5 w-5" />
                    </Button>
                  </div>
                  <Input
                    ref={imgInputRef}
                    type="file"
                    name="logo"
                    accept="image/png, image/jpeg, image/jpg"
                    onChange={handleImageChange}
                    className="hidden"
                    disabled={isLoading}
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="grid gap-3">
                  <Label htmlFor="shortname">Society Short Name</Label>
                  <Input
                    id="shortname"
                    name="shortname"
                    value={formData.shortname}
                    onChange={handleChange}
                    maxLength={10}
                    disabled={isLoading}
                  />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="name">Society Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    maxLength={100}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <DialogFooter className="p-6 pt-4 bg-muted/40 rounded-b-lg">
                <DialogClose asChild>
                  <Button type="button" variant="outline" disabled={isLoading}>
                    Close
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={!isDirty || isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{' '}
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default EditProfile
