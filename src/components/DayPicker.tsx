import { useId } from 'react'
import { dayLabel, fromISO, nextDays, shortWeekdays } from '../lib/dates'

interface Props {
  legend: string
  value: string
  onChange: (date: string) => void
  isDisabled?: (date: string) => boolean
}

export function DayPicker({ legend, value, onChange, isDisabled }: Props) {
  const name = useId()
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="days">
        {nextDays(7).map((day) => (
          <label className="choice" key={day}>
            <input
              type="radio"
              name={name}
              checked={value === day}
              disabled={isDisabled?.(day)}
              onChange={() => onChange(day)}
              aria-label={dayLabel(day)}
            />
            <span className="day">
              <small>{shortWeekdays[fromISO(day).getDay()]}</small>
              {fromISO(day).getDate()}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
