import { useEffect, useState, useSyncExternalStore } from 'react'
import { keepers } from './data/keepers'
import { holdsSlot, useBookings } from './lib/bookings'
import { isPast } from './lib/dates'
import { defaultSearch } from './lib/search'
import { useNow } from './lib/useNow'
import { Bookings } from './pages/Bookings'
import { Cabinet } from './pages/Cabinet'
import { Home } from './pages/Home'
import { KeeperPage } from './pages/KeeperPage'

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [, page, id, date, time] = hash.split('/')
  const [search, setSearch] = useState(defaultSearch)
  const now = useNow()
  const count = useBookings().filter((b) => holdsSlot(b, now) && !isPast(b.date, b.time)).length

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [hash])

  const keeper = page === 'qapici' ? keepers.find((k) => k.id === id) : undefined

  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <a href="#/" className="brand">
            <img src="/favicon.svg" alt="" width="32" height="32" />
            subly
          </a>
          <nav>
            <a href="#/" aria-current={!keeper && page !== 'sifarisler' && page !== 'kabinet' ? 'page' : undefined}>Qapıçılar</a>
            <a href="#/sifarisler" aria-current={page === 'sifarisler' ? 'page' : undefined}>
              Sifarişlərim{count > 0 && <span className="count">{count}</span>}
            </a>
          </nav>
        </div>
      </header>

      <main>
        {keeper ? (
          <KeeperPage key={hash} keeper={keeper} date={date} time={time} />
        ) : page === 'sifarisler' ? (
          <Bookings />
        ) : page === 'kabinet' ? (
          <Cabinet key={id} keeper={keepers.find((k) => k.id === id) ?? keepers[0]} />
        ) : (
          <Home search={search} onSearch={setSearch} />
        )}
      </main>

      <footer>
        <div className="wrap">
          <p>Demo versiya: qapıçılar və reytinqlər nümunə məlumatdır.</p>
          <a href="#/kabinet">Qapıçı kabineti</a>
        </div>
      </footer>
    </>
  )
}
