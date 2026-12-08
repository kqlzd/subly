import { useEffect, useState, useSyncExternalStore } from 'react'
import { keepers } from './data/keepers'
import { useBookings } from './lib/bookings'
import { defaultSearch } from './lib/search'
import { Bookings } from './pages/Bookings'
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
  const count = useBookings().length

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
            <a href="#/" aria-current={!keeper && page !== 'sifarisler' ? 'page' : undefined}>Qapıçılar</a>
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
        ) : (
          <Home search={search} onSearch={setSearch} />
        )}
      </main>

      <footer>
        <div className="wrap">Demo versiya: qapıçılar və reytinqlər nümunə məlumatdır.</div>
      </footer>
    </>
  )
}
