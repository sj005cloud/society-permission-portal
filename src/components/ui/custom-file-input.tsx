import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface CustomFileInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value'
> {
  value?: File | null
  buttonText?: string
  placeholder?: string
}

const CustomFileInput = React.forwardRef<
  HTMLInputElement,
  CustomFileInputProps
>(
  (
    {
      className,
      value,
      onChange,
      buttonText = 'Choose File',
      placeholder = 'No file selected',
      disabled,
      ...props
    },
    ref,
  ) => {
    const internalRef = React.useRef<HTMLInputElement>(null)
    const [fileName, setFileName] = React.useState<string>(placeholder)

    React.useEffect(() => {
      setFileName(value?.name || placeholder)
    }, [value, placeholder])

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      setFileName(file?.name || placeholder)
      onChange?.(e)
    }

    const handleButtonClick = () => {
      internalRef.current?.click()
    }

    React.useImperativeHandle(
      ref,
      () => internalRef.current as HTMLInputElement,
    )

    return (
      <div className={cn('flex items-center space-x-2', className)}>
        <Input
          type="file"
          ref={internalRef}
          className="hidden"
          onChange={handleFileChange}
          disabled={disabled}
          {...props}
        />
        <Button
          type="button"
          variant="outline"
          onClick={handleButtonClick}
          disabled={disabled}
          className="shrink-0"
        >
          {buttonText}
        </Button>
        <div
          className={cn(
            'flex h-10 w-full items-center rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background',
            'file:border-0 file:bg-transparent file:text-sm file:font-medium',
            'placeholder:text-muted-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            !value && 'text-muted-foreground',
          )}
        >
          <span className="truncate">{fileName}</span>
        </div>
      </div>
    )
  },
)

CustomFileInput.displayName = 'CustomFileInput'

export { CustomFileInput }
