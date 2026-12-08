import type { ReactNode } from 'react'
import type { Level } from '../data/keepers'
import { statusOf, type Booking } from '../lib/bookings'
import { formatDate, isPast } from '../lib/dates'

const labels = {
  pending: 'Cavab gözləyir',
  accepted: 'Qəbul edildi',
  rejected: 'Rədd edildi',
  expired: 'Cavab vaxtı bitdi',
  cancelled: 'Ləğv edildi',
  played: 'Vaxtı keçib',
}

interface Props {
  booking: Booking
  now: number
  level: Level
  title: string
  details: string
  children?: ReactNode
}

export function BookingTicket({ booking, now, level, title, details, children }: Props) {
  const current = statusOf(booking, now)
  const status = current === 'accepted' && isPast(booking.date, booking.time) ? 'played' : current
  const [day, month] = formatDate(booking.date).split(/[ ,]+/)
  const closed = status !== 'pending' && status !== 'accepted'

  return (
    <li data-level={level} className={closed ? 'closed' : undefined}>
      <p className="stub"><strong>{day}</strong>{month}</p>
      <div className="who">
        <h3>{title}</h3>
        <p>{formatDate(booking.date)}, saat {booking.time}</p>
        <p>{details}</p>
        <span className="status" data-status={status}>{labels[status]}</span>
      </div>
      <div className="actions">{children}</div>
      <p className="price"><strong>{`${booking.price}\u00a0₼`}</strong></p>
    </li>
  )
}
