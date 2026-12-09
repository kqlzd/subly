import { freeSlots, useBookings } from '../lib/bookings'
import { dayLabel, nextDays } from '../lib/dates'
import { useKeepers } from '../lib/keepers'
import { useNow } from '../lib/useNow'
import { Avatar } from './Avatar'

/** Ən yaxın boş saat; eyni saatda bir neçə qapıçı varsa, reytinqi yüksək olan */
export function Featured() {
  const bookings = useBookings()
  const { keepers } = useKeepers()
  const now = useNow()

  for (const date of nextDays(7)) {
    const [first] = keepers
      .flatMap((keeper) => freeSlots(keeper, date, bookings, now).map((time) => ({ keeper, time })))
      .sort((a, b) => a.time.localeCompare(b.time) || b.keeper.rating - a.keeper.rating)
    if (first) {
      const { keeper, time } = first
      return (
        <aside className="featured" data-level={keeper.level}>
          <p>Ən yaxın boş vaxt</p>
          <div className="featured-who">
            <Avatar name={keeper.name} />
            <div>
              <strong>{keeper.name}</strong>
              <span>{keeper.level}, {keeper.district}</span>
            </div>
          </div>
          <p className="featured-time">{dayLabel(date)}, {time}</p>
          <a className="button wide" href={`#/qapici/${keeper.id}/${date}/${time}`}>
            {`${keeper.price}\u00a0₼ ilə sorğu göndər`}
          </a>
        </aside>
      )
    }
  }
  return null
}
