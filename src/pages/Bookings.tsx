import { keepers } from '../data/keepers'
import { cancelBooking, useBookings, type Booking } from '../lib/bookings'
import { formatDate, isPast } from '../lib/dates'

export function Bookings() {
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
              const [day, month] = formatDate(b.date).split(/[ ,]+/)
              const past = isPast(b.date, b.time)
              return (
                <li key={b.id} data-level={keeper.level} className={past ? 'past' : undefined}>
                  <p className="stub"><strong>{day}</strong>{month}</p>
                  <div className="who">
                    <h3>{keeper.name}</h3>
                    <p>{formatDate(b.date)}, saat {b.time}</p>
                    <p>{b.team}, {b.pitch}, {b.phone}</p>
                  </div>
                  <div>
                    {past ? (
                      'Vaxtı keçib'
                    ) : (
                      <button className="link-button" onClick={() => cancel(b, keeper.name)}>Sifarişi ləğv et</button>
                    )}
                  </div>
                  <p className="price"><strong>{`${b.price}\u00a0₼`}</strong></p>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
