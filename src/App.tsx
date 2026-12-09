import { useEffect, useState, useSyncExternalStore } from 'react'
import { RequireRole } from './components/RequireRole'
import { signOut, useAuth } from './lib/auth'
import { holdsSlot, statusOf, useMyBookings } from './lib/bookings'
import { useKeepers } from './lib/keepers'
import { isPast } from './lib/dates'
import { defaultSearch } from './lib/search'
import { useNow } from './lib/useNow'
import { Auth } from './pages/Auth'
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
  const { keepers, status } = useKeepers()
  const auth = useAuth()
  const role = auth.profile?.role
  const mine = useMyBookings()
  // Komandada: aktiv sifarişlər. Qapıçıda: cavab gözləyən yeni sorğular
  const count = mine.filter((b) =>
    role === 'keeper' ? statusOf(b, now) === 'pending' : holdsSlot(b, now) && !isPast(b.date, b.time),
  ).length
  const next = [id, date, time].filter(Boolean).join('/')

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
            <a href="#/" aria-current={!keeper && page !== 'sifarisler' && page !== 'kabinet' && page !== 'giris' && page !== 'qeydiyyat' ? 'page' : undefined}>Qapıçılar</a>
            {role === 'team' && (
              <a href="#/sifarisler" aria-current={page === 'sifarisler' ? 'page' : undefined}>
                Sifarişlərim{count > 0 && <span className="count">{count}</span>}
              </a>
            )}
            {role === 'keeper' && (
              <a href="#/kabinet" aria-current={page === 'kabinet' ? 'page' : undefined}>
                Kabinet{count > 0 && <span className="count">{count}</span>}
              </a>
            )}
            {auth.status === 'out' && (
              <a href="#/giris" aria-current={page === 'giris' || page === 'qeydiyyat' ? 'page' : undefined}>Daxil ol</a>
            )}
            {auth.status === 'in' && (
              <button className="nav-out" onClick={() => { void signOut(); window.location.hash = '#/' }}>
                {auth.profile?.name ? `${auth.profile.name}, çıx` : 'Çıx'}
              </button>
            )}
          </nav>
        </div>
      </header>

      <main>
        {page === 'qapici' && !keeper && status !== 'ready' ? (
          <div className="wrap page"><p className="muted">{status === 'error' ? 'Məlumat yüklənmədi. Səhifəni yeniləyin.' : 'Yüklənir…'}</p></div>
        ) : keeper ? (
          <KeeperPage key={hash} keeper={keeper} date={date} time={time} />
        ) : page === 'giris' || page === 'qeydiyyat' ? (
          <Auth key={page} mode={page} next={next} />
        ) : page === 'sifarisler' ? (
          <RequireRole role="team" next="sifarisler"><Bookings /></RequireRole>
        ) : page === 'kabinet' ? (
          <RequireRole role="keeper" next="kabinet"><Cabinet /></RequireRole>
        ) : (
          <Home search={search} onSearch={setSearch} />
        )}
      </main>

      <footer>
        <div className="wrap">
          <p>Demo versiya: nümunə qapıçılar və reytinqlər uydurmadır.</p>
        </div>
      </footer>
    </>
  )
}
