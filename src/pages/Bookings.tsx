import { BookingTicket } from '../components/BookingTicket'
import { keepers } from '../data/keepers'
import { cancelBooking, deadline, holdsSlot, statusOf, useBookings, type Booking } from '../lib/bookings'
import { formatDate, isPast } from '../lib/dates'
import { useNow } from '../lib/useNow'

const minutesLeft = (b: Booking, now: number) => Math.min(30, Math.max(1, Math.ceil((deadline(b) - now) / 60_000)))

export function Bookings() {
  const now = useNow()
  const bookings = [...useBookings()].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))

  const cancel = (b: Booking, name: string) => {
    if (confirm(`${name} ilə ${formatDate(b.date)}, ${b.time} sifarişi ləğv edilsin?`)) cancelBooking(b.id)
  }

  return (
    <>
      <div className="band">
        <div className="wrap"><h1>Sifarişlərim</h1></div>
      </div>
      <div className="wrap page">
        {bookings.length === 0 ? (
          <div className="empty">
            <p>Hələ sifarişiniz yoxdur. Növbəti oyununuz üçün qapıçı seçin.</p>
            <a className="button" href="#/">Qapıçı tap</a>
          </div>
        ) : (
          <ul className="squad tickets">
            {bookings.map((b) => {
              const keeper = keepers.find((k) => k.id === b.keeperId)
              if (!keeper) return null
              const status = statusOf(b, now)
              return (
                <BookingTicket
                  key={b.id}
                  booking={b}
                  now={now}
                  level={keeper.level}
                  title={keeper.name}
                  details={`${b.team}, ${b.pitch}, ${b.phone}`}
                >
                  {status === 'pending' && (
                    <>
                      <span>{`Cavab üçün ${minutesLeft(b, now)}\u00a0dəq qalıb`}</span>
                      <a href={`#/kabinet/${keeper.id}`}>Sınaq: qapıçı kimi cavab ver</a>
                    </>
                  )}
                  {(status === 'rejected' || status === 'expired') && <a href="#/">Başqa qapıçı tap</a>}
                  {holdsSlot(b, now) && !isPast(b.date, b.time) && (
                    <button className="link-button" onClick={() => cancel(b, keeper.name)}>Sifarişi ləğv et</button>
                  )}
                </BookingTicket>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
