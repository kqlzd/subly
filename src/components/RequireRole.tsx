import { useEffect, type ReactNode } from 'react'
import { useAuth, type Role } from '../lib/auth'

/** Səhifəni yalnız uyğun rollu hesaba göstərir; daxil olmayanı giriş səhifəsinə yönləndirir */
export function RequireRole({ role, next, children }: { role: Role; next: string; children: ReactNode }) {
  const auth = useAuth()

  useEffect(() => {
    if (auth.status === 'out') window.location.hash = `#/giris/${next}`
  }, [auth.status, next])

  if (auth.status !== 'in') return <div className="wrap page"><p className="muted">Yüklənir…</p></div>
  if (!auth.profile) return <div className="wrap page"><p className="error" role="alert">Profil tapılmadı. Çıxıb yenidən daxil olun.</p></div>
  if (auth.profile.role !== role) {
    return (
      <div className="wrap page empty">
        <p>{role === 'team' ? 'Bu səhifə komanda hesabları üçündür.' : 'Bu səhifə qapıçı hesabları üçündür.'}</p>
        <a className="button" href="#/">Ana səhifə</a>
      </div>
    )
  }
  return <>{children}</>
}
