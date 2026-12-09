import { useEffect, useState, type SubmitEvent } from 'react'
import { signIn, signUp, useAuth, type Role } from '../lib/auth'

interface Props {
  mode: 'giris' | 'qeydiyyat'
  /** Girişdən sonra qayıdılacaq hash yolu (məsələn, qapici/tural) */
  next: string
}

const roles: { value: Role; title: string; hint: string }[] = [
  { value: 'team', title: 'Komandayam', hint: 'Qapıçı axtarıb sorğu göndərirəm' },
  { value: 'keeper', title: 'Qapıçıyam', hint: 'Profil açıb sorğulara cavab verirəm' },
]

export function Auth({ mode, next }: Props) {
  const auth = useAuth()
  const register = mode === 'qeydiyyat'
  const [role, setRole] = useState<Role>('team')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [confirm, setConfirm] = useState(false)

  // Daxil olandan sonra (və ya artıq daxil olubsa) uyğun səhifəyə keçid
  useEffect(() => {
    if (!auth.profile) return
    window.location.hash = next ? `#/${next}` : auth.profile.role === 'keeper' ? '#/kabinet' : '#/'
  }, [auth.profile, next])

  const switchTo = (to: Props['mode']) => `#/${to}${next ? `/${next}` : ''}`

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending) return
    const email = form.email.trim()
    if (register && !form.name.trim()) return setError(role === 'team' ? 'Komandanın adını yazın.' : 'Adınızı yazın.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('E-poçtu düzgün yazın.')
    if (form.password.length < 6) return setError('Parol ən azı 6 simvol olmalıdır.')

    setError('')
    setSending(true)
    if (register) {
      const result = await signUp(email, form.password, role, form.name.trim())
      setError(result.error)
      setConfirm(result.confirm)
    } else {
      setError(await signIn(email, form.password))
    }
    setSending(false)
  }

  if (confirm) {
    return (
      <div className="wrap page">
        <section className="panel auth" role="status">
          <h2>E-poçtunuzu təsdiqləyin</h2>
          <p>{form.email.trim()} ünvanına təsdiq linki göndərdik. Linkə basandan sonra daxil ola bilərsiniz.</p>
          <a className="button" href={switchTo('giris')}>Daxil ol</a>
        </section>
      </div>
    )
  }

  return (
    <>
      <div className="band">
        <div className="wrap"><h1>{register ? 'Qeydiyyat' : 'Daxil ol'}</h1></div>
      </div>
      <div className="wrap page">
        <section className="panel auth">
          <form onSubmit={submit} noValidate>
            {register && (
              <fieldset>
                <legend>Hesab növü</legend>
                <div className="roles">
                  {roles.map((r) => (
                    <label className="choice" key={r.value}>
                      <input type="radio" name="role" checked={role === r.value} onChange={() => setRole(r.value)} />
                      <span className="role"><strong>{r.title}</strong>{r.hint}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {register && (
              <label className="field">
                {role === 'team' ? 'Komandanın adı' : 'Ad və soyad'}
                <input
                  value={form.name}
                  autoComplete={role === 'team' ? 'organization' : 'name'}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
            )}
            <label className="field">
              E-poçt
              <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="field">
              Parol
              <input
                type="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="button wide" disabled={sending}>{register ? 'Qeydiyyatdan keç' : 'Daxil ol'}</button>
            <p className="note">
              {register ? 'Hesabınız var? ' : 'Hesabınız yoxdur? '}
              <a href={switchTo(register ? 'giris' : 'qeydiyyat')}>{register ? 'Daxil olun' : 'Qeydiyyatdan keçin'}</a>
            </p>
          </form>
        </section>
      </div>
    </>
  )
}
