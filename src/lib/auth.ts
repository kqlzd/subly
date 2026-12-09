import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

export type Role = 'team' | 'keeper'

export interface Profile {
  id: string
  role: Role
  name: string
}

interface AuthState {
  /** loading: sessiya və profil yoxlanılır; out: daxil olmayıb; in: daxil olub (profil tapılmaya da bilər) */
  status: 'loading' | 'out' | 'in'
  userId: string | null
  profile: Profile | null
}

let state: AuthState = { status: 'loading', userId: null, profile: null }
const listeners = new Set<() => void>()

function set(next: AuthState) {
  state = next
  listeners.forEach((notify) => notify())
}

async function loadProfile(userId: string) {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  // Bu arada başqa hesaba keçilibsə, köhnə cavabı atırıq
  if (state.userId === userId) set({ status: 'in', userId, profile: (data as Profile | null) ?? null })
}

supabase.auth.onAuthStateChange((_event, session) => {
  const id = session?.user.id ?? null
  if (!id) return set({ status: 'out', userId: null, profile: null })
  // Token yenilənəndə profil təzədən yüklənməsin
  if (id === state.userId) return
  set({ status: 'loading', userId: id, profile: null })
  // Callback daxilində birbaşa Supabase çağırmaq olmaz (kilidlənmə riski)
  setTimeout(() => void loadProfile(id), 0)
})

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useAuth = () => useSyncExternalStore(subscribe, () => state)

/** Supabase xətalarını istifadəçiyə başa düşülən dildə qaytarır */
function message(error: { message: string; code?: string }) {
  const text = error.message.toLowerCase()
  if (text.includes('invalid login')) return 'E-poçt və ya parol səhvdir.'
  if (text.includes('already registered') || error.code === 'user_already_exists') return 'Bu e-poçt artıq qeydiyyatdan keçib. Daxil olun.'
  if (text.includes('not confirmed')) return 'E-poçtunuz təsdiqlənməyib. Poçtunuza göndərilən linkə baxın.'
  if (text.includes('password')) return 'Parol ən azı 6 simvol olmalıdır.'
  if (text.includes('rate limit') || error.code === 'over_email_send_rate_limit') return 'Çox cəhd edildi. Bir az sonra yenidən yoxlayın.'
  return 'Alınmadı. İnterneti yoxlayıb yenidən cəhd edin.'
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? message(error) : ''
}

/** confirm: e-poçt təsdiqi tələb olunur, hələ daxil olmayıb */
export async function signUp(email: string, password: string, role: Role, name: string) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { role, name } } })
  if (error) return { error: message(error), confirm: false }
  // E-poçt artıq qeydiyyatdadırsa Supabase xəta əvəzinə boş identities qaytarır (hesabı gizlətmək üçün)
  if (data.user && data.user.identities?.length === 0) return { error: message({ message: 'already registered' }), confirm: false }
  return { error: '', confirm: !data.session }
}

export const signOut = () => supabase.auth.signOut()
