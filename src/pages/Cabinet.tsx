import { useState } from 'react'
import { BookingTicket } from '../components/BookingTicket'
import { KeeperForm } from '../components/KeeperForm'
import type { Keeper } from '../data/keepers'
import { useAuth } from '../lib/auth'
import { answerBooking, deadline, statusOf, useMyBookings, type Booking } from '../lib/bookings'
import { isPast } from '../lib/dates'
import { useKeepers } from '../lib/keepers'
import { useNow } from '../lib/useNow'

/** Qapıçı kabineti: profili hələ yoxdursa əvvəl onu doldurur */
export function Cabinet() {
  const { userId, profile } = useAuth()
  const { keepers, status } = useKeepers()
  const keeper = keepers.find((k) => k.user_id === userId)

  if (!keeper && status !== 'ready') {
    return <div className="wrap page"><p className="muted">{status === 'error' ? 'Məlumat yüklənmədi. Səhifəni yeniləyin.' : 'Yüklənir…'}</p></div>
  }
  if (!keeper) {
    return (
      <>
        <div className="band"><div className="wrap"><h1>Profilinizi tamamlayın</h1></div></div>
        <div className="wrap page">
          <section className="panel">
            <p className="muted intro">Komandalar sizi bu məlumatlara və boş saatlarınıza görə tapacaq.</p>
            <KeeperForm name={profile?.name ?? ''} />
          </section>
        </div>
      </>
    )
  }
  return <CabinetView keeper={keeper} />
}

function CabinetView({ keeper }: { keeper: Keeper }) {
  const now = useNow()
  // RLS: qapıçı yalnız özünə gələn sorğuları görür
  const all = useMyBookings()
  const [error, setError] = useState('')

  const mine = [...all]
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const pending = mine.filter((b) => statusOf(b, now) === 'pending')
  const upcoming = mine.filter((b) => statusOf(b, now) === 'accepted' && !isPast(b.date, b.time))
  const history = mine.filter((b) => !pending.includes(b) && !upcoming.includes(b))

  const answer = async (b: Booking, value: 'accepted' | 'rejected') =>
    setError((await answerBooking(b.id, value)) ? '' : 'Bu sorğuya artıq cavab vermək olmur.')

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
        <p className="muted">Komandanın telefon nömrəsi sorğunu qəbul edəndən sonra görünür.</p>
        {error && <p className="error" role="alert">{error}</p>}
        {list('Yeni sorğular', pending, 'Yeni sorğu yoxdur.')}
        {list('Qəbul edilmiş oyunlar', upcoming, 'Qarşıda təsdiqlənmiş oyun yoxdur.')}
        {history.length > 0 && list('Tarixçə', history)}
        <details className="group profile-edit">
          <summary>Profil və boş saatlar</summary>
          <section className="panel"><KeeperForm keeper={keeper} name={keeper.name} /></section>
        </details>
      </div>
    </>
  )
}
