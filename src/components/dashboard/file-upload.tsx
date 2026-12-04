import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { UploadIcon } from '../icons'

const MAX_BYTES = 10 * 1024 * 1024 // matches the API's upload limit
// What the API accepts (backend/src/routes/misc.js) — checked here so the user is told straight away
const API_EXTS = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'webp', 'gif']

function fmtSize(n: number) {
  return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Dashed "Upload ..." button that shows the chosen file's name (and an image preview).
 * The real <input type="file" name=...> stays in the form, so FormData / uploadFile() work as before.
 */
export function FileUpload({ name, accept, label }: { name: string; accept: string; label: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null
    if (f && !API_EXTS.includes((f.name.split('.').pop() || '').toLowerCase())) {
      toast.error('Unsupported file. Please choose a PDF, Word document (DOC/DOCX) or an image (PNG, JPG, WEBP, GIF).')
      e.target.value = ''
      setFile(null)
      return
    }
    if (f && f.size > MAX_BYTES) {
      toast.error('File is too large (max 10 MB)')
      e.target.value = ''
      setFile(null)
      return
    }
    setFile(f)
  }

  const clear = () => {
    if (inputRef.current) inputRef.current.value = ''
    setFile(null)
  }

  return (
    <div className="sd-upload-wrap">
      <label className="sd-form-upload">
        <UploadIcon />
        <span>{file ? 'Change file' : label}</span>
        <input ref={inputRef} type="file" name={name} accept={accept} onChange={onChange} />
      </label>
      {file && (
        <div className="sd-upload-chosen">
          {preview && <img src={preview} alt="Selected file preview" className="sd-upload-thumb" />}
          <span className="sd-upload-name" title={file.name}>
            {file.name} <span className="sd-upload-size">({fmtSize(file.size)})</span>
          </span>
          <button type="button" className="sd-upload-remove" onClick={clear} aria-label="Remove file">
            ×
          </button>
        </div>
      )}
    </div>
  )
}
