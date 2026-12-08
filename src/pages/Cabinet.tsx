import { useState } from 'react'
import { BookingTicket } from '../components/BookingTicket'
import { keepers, type Keeper } from '../data/keepers'
import { answerBooking, deadline, statusOf, useBookings, type Booking } from '../lib/bookings'
import { isPast } from '../lib/dates'
import { useNow } from '../lib/useNow'

/** Müvəqqəti sınaq səhifəsi: giriş sistemi gələnə qədər qapıçı siyahıdan seçilir */
export function Cabinet({ keeper }: { keeper: Keeper }) {
  const now = useNow()
  const all = useBookings()
  const [error, setError] = useState('')

  const mine = all
    .filter((b) => b.keeperId === keeper.id)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const pending = mine.filter((b) => statusOf(b, now) === 'pending')
  const upcoming = mine.filter((b) => statusOf(b, now) === 'accepted' && !isPast(b.date, b.time))
  const history = mine.filter((b) => !pending.includes(b) && !upcoming.includes(b))

  const answer = (b: Booking, value: 'accepted' | 'rejected') =>
    setError(answerBooking(b.id, value) ? '' : 'Bu sorğuya artıq cavab vermək olmur.')

  const list = (title: string, items: Booking[], empty?: string) => (
    <section className="group">
      <h2>{title}</h2>
      {items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="squad tickets">
          {items.map((b) => {
            const status = statusOf(b, now)
            const minutes = Math.min(30, Math.max(1, Math.ceil((deadline(b) - now) / 60_000)))
            return (
              <BookingTicket
                key={b.id}
                booking={b}
                now={now}
                level={keeper.level}
                title={b.team}
                details={status === 'accepted' ? `${b.pitch}, ${b.phone}` : b.pitch}
              >
                {status === 'pending' && (
                  <>
                    <span>{`${minutes}\u00a0dəq qalıb`}</span>
                    <div className="answer">
                      <button className="button" onClick={() => answer(b, 'accepted')}>Qəbul et</button>
                      <button className="button ghost" onClick={() => answer(b, 'rejected')}>Rədd et</button>
                    </div>
                  </>
                )}
              </BookingTicket>
            )
          })}
        </ul>
      )}
    </section>
  )

  return (
    <>
      <div className="band">
        <div className="wrap"><h1>Qapıçı kabineti</h1></div>
      </div>
      <div className="wrap page">
        <div className="picker">
          <label>
            Qapıçı (sınaq üçün seçim)
            <select value={keeper.id} onChange={(e) => { window.location.hash = `#/kabinet/${e.target.value}` }}>
              {keepers.map((k) => {
                const count = all.filter((b) => b.keeperId === k.id && statusOf(b, now) === 'pending').length
                return <option key={k.id} value={k.id}>{count ? `${k.name} (${count} yeni)` : k.name}</option>
              })}
            </select>
          </label>
          <p className="muted">Komandanın telefon nömrəsi sorğunu qəbul edəndən sonra görünür.</p>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {list('Yeni sorğular', pending, 'Yeni sorğu yoxdur.')}
        {list('Qəbul edilmiş oyunlar', upcoming, 'Qarşıda təsdiqlənmiş oyun yoxdur.')}
        {history.length > 0 && list('Tarixçə', history)}
      </div>
    </>
  )
}
