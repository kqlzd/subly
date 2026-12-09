import { Avatar } from '../components/Avatar'
import { DayPicker } from '../components/DayPicker'
import { Featured } from '../components/Featured'
import { districts } from '../data/keepers'
import { freeSlots, useBookings } from '../lib/bookings'
import { dayLabel } from '../lib/dates'
import { useKeepers } from '../lib/keepers'
import { useNow } from '../lib/useNow'
import type { Search, Sort } from '../lib/search'

const startHours = ['10:00', '16:00', '18:00', '20:00', '22:00']

export function Home({ search, onSearch }: { search: Search; onSearch: (s: Search) => void }) {
  const bookings = useBookings()
  const { keepers, status } = useKeepers()
  const now = useNow()
  const set = (patch: Partial<Search>) => onSearch({ ...search, ...patch })

  const results = keepers
    .filter((k) => !search.district || k.district === search.district)
    .map((keeper) => ({
      keeper,
      slots: freeSlots(keeper, search.date, bookings, now).filter((t) => t >= search.from),
    }))
    .filter((r) => r.slots.length > 0)
    .sort((a, b) =>
      search.sort === 'price' ? a.keeper.price - b.keeper.price : b.keeper.rating - a.keeper.rating,
    )

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Qapınız boş qalmasın</h1>
            <p>Oyun günü və saatını seçin, boş olan qapıçıya sorğu göndərin.</p>
          </div>
          <Featured />
        </div>
      </section>

      <div className="wrap filters">
        <DayPicker legend="Gün" value={search.date} onChange={(date) => set({ date })} />
        <label>
          Saat
          <select value={search.from} onChange={(e) => set({ from: e.target.value })}>
            <option value="">İstənilən</option>
            {startHours.map((h) => <option key={h} value={h}>{h} və sonra</option>)}
          </select>
        </label>
        <label>
          Rayon
          <select value={search.district} onChange={(e) => set({ district: e.target.value })}>
            <option value="">Bütün Bakı</option>
            {districts.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>

      <section className="wrap results">
        <div className="results-head">
          <h2 aria-live="polite">{dayLabel(search.date)}: {results.length} boş qapıçı</h2>
          <label className="sort">
            Sıralama
            <select value={search.sort} onChange={(e) => set({ sort: e.target.value as Sort })}>
              <option value="rating">Reytinqə görə</option>
              <option value="price">Əvvəlcə ucuz</option>
            </select>
          </label>
        </div>

        {status !== 'ready' ? (
          <div className="empty">
            <p>{status === 'error' ? 'Qapıçılar yüklənmədi. Səhifəni yeniləyin.' : 'Yüklənir…'}</p>
          </div>
        ) : results.length === 0 ? (
          <div className="empty">
            <p>Bu seçimə uyğun boş qapıçı yoxdur. Başqa gün, saat və ya rayon seçin.</p>
            <button className="button" onClick={() => set({ district: '', from: '' })}>
              Saat və rayon filtrini sil
            </button>
          </div>
        ) : (
          <ul className="squad cards">
            {results.map(({ keeper, slots }) => (
              <li key={keeper.id} data-level={keeper.level}>
                <div className="cover">
                  <span className="badge">{keeper.level}</span>
                  <span className="rating"><span className="star" aria-hidden="true">★</span>{keeper.matches > 0 ? keeper.rating.toFixed(1) : 'Yeni'}</span>
                </div>
                <div className="body">
                  <Avatar name={keeper.name} />
                  <h3><a href={`#/qapici/${keeper.id}`}>{keeper.name}</a></h3>
                  <p className="meta">{keeper.district}, {`${keeper.height}\u00a0sm`}, {`${keeper.matches}\u00a0oyun`}</p>
                  <div className="slots">
                    {slots.map((time) => (
                      <a
                        key={time}
                        className="slot"
                        href={`#/qapici/${keeper.id}/${search.date}/${time}`}
                        aria-label={`${keeper.name}, saat ${time}`}
                      >
                        {time}
                      </a>
                    ))}
                  </div>
                  <div className="card-foot">
                    <p className="price"><strong>{`${keeper.price}\u00a0₼`}</strong> saatlıq</p>
                    <a className="button ghost" href={`#/qapici/${keeper.id}`}>Profilə bax</a>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="wrap how">
        <h2>Necə işləyir</h2>
        <ol>
          <li><h3>Vaxtı seçin</h3><p>Oyununuzun gününə və saatına uyğun boş qapıçıları görün.</p></li>
          <li><h3>Sorğu göndərin</h3><p>Qapıçı 30\u00a0dəqiqə ərzində qəbul və ya rədd edir.</p></li>
          <li><h3>Meydanda görüşün</h3><p>Ödənişi oyundan sonra birbaşa qapıçıya edin.</p></li>
        </ol>
      </section>
    </>
  )
}
