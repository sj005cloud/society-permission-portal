import * as React from 'react'
import { Clock } from 'lucide-react'
import {
  format,
  setHours as setDateHours,
  setMinutes as setDateMinutes,
} from 'date-fns'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface TimePickerProps {
  time: Date | undefined
  setTime: (time: Date) => void
  className?: string
  disabled?: boolean
}

export function TimePicker({
  time,
  setTime,
  className,
  disabled = false,
}: TimePickerProps) {
  const [hours, setHours] = React.useState<string>(() =>
    time ? format(time, 'hh') : '12',
  )
  const [minutes, setMinutes] = React.useState<string>(() =>
    time ? format(time, 'mm') : '00',
  )
  const [period, setPeriod] = React.useState<'AM' | 'PM'>(() =>
    time ? (format(time, 'a') as 'AM' | 'PM') : 'AM',
  )

  React.useEffect(() => {
    if (time) {
      const newHours = format(time, 'hh')
      const newMinutes = format(time, 'mm')
      const newPeriod = format(time, 'a') as 'AM' | 'PM'

      if (newHours !== hours) setHours(newHours)
      if (newMinutes !== minutes) setMinutes(newMinutes)
      if (newPeriod !== period) setPeriod(newPeriod)
    }
  }, [time])

  React.useEffect(() => {
    const parsedHour = parseInt(hours, 10)
    const parsedMinute = parseInt(minutes, 10)

    if (
      isNaN(parsedHour) ||
      isNaN(parsedMinute) ||
      parsedHour < 1 ||
      parsedHour > 12 ||
      parsedMinute < 0 ||
      parsedMinute > 59
    ) {
      console.error('Invalid time state:', { hours, minutes, period })
      return
    }

    let hour24 = parsedHour
    if (period === 'PM' && parsedHour !== 12) {
      hour24 += 12
    } else if (period === 'AM' && parsedHour === 12) {
      hour24 = 0
    }

    const baseDate = time ? new Date(time) : new Date()
    let newDate = setDateHours(baseDate, hour24)
    newDate = setDateMinutes(newDate, parsedMinute)
    newDate.setSeconds(0, 0)

    if (!time || newDate.getTime() !== time.getTime()) {
      setTime(newDate)
    }
  }, [hours, minutes, period, setTime, time])

  const hourOptions = React.useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0')),
    [],
  )
  const minuteOptions = React.useMemo(
    () => Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0')),
    [],
  )

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'w-[280px] justify-start text-left font-normal',
            !time && 'text-muted-foreground',
            className,
          )}
          disabled={disabled}
        >
          <Clock className="mr-2 h-4 w-4" />
          {time ? format(time, 'h:mm a') : <span>Pick a time</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-4">
        <div className="flex items-center space-x-2">
          <Select value={hours} onValueChange={setHours} disabled={disabled}>
            <SelectTrigger className="w-[70px]">
              <SelectValue placeholder="HH" />
            </SelectTrigger>
            <SelectContent>
              {hourOptions.map((hourOpt) => (
                <SelectItem key={hourOpt} value={hourOpt}>
                  {hourOpt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <span className="font-semibold">:</span>

          <Select
            value={minutes}
            onValueChange={setMinutes}
            disabled={disabled}
          >
            <SelectTrigger className="w-[70px]">
              <SelectValue placeholder="MM" />
            </SelectTrigger>
            <SelectContent>
              {minuteOptions.map((minuteOpt) => (
                <SelectItem key={minuteOpt} value={minuteOpt}>
                  {minuteOpt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={period}
            onValueChange={(value) => setPeriod(value as 'AM' | 'PM')}
            disabled={disabled}
          >
            <SelectTrigger className="w-[70px]">
              <SelectValue placeholder="AM/PM" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AM">AM</SelectItem>
              <SelectItem value="PM">PM</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </PopoverContent>
    </Popover>
  )
}
