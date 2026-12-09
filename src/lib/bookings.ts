import { useSyncExternalStore } from 'react'
import type { Keeper } from '../data/keepers'
import { fromISO, isPast } from './dates'
import { supabase } from './supabase'

/** Qapıçının cavab müddəti */
export const RESPONSE_MS = 30 * 60 * 1000

/** Saatın tutulduğunu bilmək üçün lazım olan hissə: kimin tutduğu görünmür */
export interface Slot {
  keeperId: string
  date: string
  time: string
  /** Saxlanılan status; vaxtın bitməsi statusOf() ilə hesablanır */
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  createdAt: number
}

export interface Booking extends Slot {
  id: string
  team: string
  pitch: string
  /** Qapıçıya yalnız sorğu qəbul ediləndən sonra gəlir (serverdə RLS ilə) */
  phone?: string
  price: number
}

export type Status = Slot['status'] | 'expired'

/** Cavab gözləyən sorğunun bitmə anı: 30 dəqiqə, amma oyunun başlanğıcından gec deyil */
export const deadline = (b: Slot) =>
  Math.min(b.createdAt + RESPONSE_MS, new Date(`${b.date}T${b.time}:00`).getTime())

export const statusOf = (b: Slot, now: number): Status =>
  b.status === 'pending' && now >= deadline(b) ? 'expired' : b.status

/** Gözləyən və qəbul edilmiş sorğular saatı tutur */
export const holdsSlot = (b: Slot, now: number) => {
  const status = statusOf(b, now)
  return status === 'pending' || status === 'accepted'
}

interface Row {
  id: string
  keeper_id: string
  date: string
  time: string
  team: string
  pitch: string
  price: number
  status: Slot['status']
  created_at: string
  booking_contacts: { phone: string } | { phone: string }[] | null
}

interface SlotRow {
  keeper_id: string
  slot_date: string
  slot_time: string
  status: Slot['status']
  created_at: string
}

const fromRow = (r: Row): Booking => {
  const contact = Array.isArray(r.booking_contacts) ? r.booking_contacts[0] : r.booking_contacts
  return {
    id: r.id, keeperId: r.keeper_id, date: r.date, time: r.time, team: r.team, pitch: r.pitch,
    phone: contact?.phone, price: r.price, status: r.status, createdAt: new Date(r.created_at).getTime(),
  }
}

const fromSlotRow = (r: SlotRow): Slot => ({
  keeperId: r.keeper_id, date: r.slot_date, time: r.slot_time, status: r.status, createdAt: new Date(r.created_at).getTime(),
})

// slots: hamıya görünən tutulmuş saatlar. mine: giriş edənin RLS ilə görə bildiyi sorğular
// (komanda üçün öz sorğuları, qapıçı üçün özünə gələnlər).
let slots: Slot[] = []
let mine: Booking[] = []
// Hesab dəyişəndə köhnə sorğunun gec gələn cavabı yeni istifadəçinin məlumatını əzməsin
let epoch = 0
let userId: string | null | undefined
const listeners = new Set<() => void>()
const notifyAll = () => listeners.forEach((notify) => notify())

async function refresh() {
  const current = epoch
  const [slotsResult, mineResult] = await Promise.all([
    supabase.rpc('held_slots'),
    userId ? supabase.from('bookings').select('*, booking_contacts(phone)') : Promise.resolve(null),
  ])
  if (current !== epoch) return
  if (!slotsResult.error && slotsResult.data) slots = (slotsResult.data as SlotRow[]).map(fromSlotRow)
  if (mineResult && !mineResult.error && mineResult.data) mine = (mineResult.data as unknown as Row[]).map(fromRow)
  notifyAll()
}

// Giriş, çıxış və ya hesab dəyişəndə əvvəlki istifadəçinin sorğuları yaddaşdan silinir
supabase.auth.onAuthStateChange((event, session) => {
  const id = session?.user.id ?? null
  if (event !== 'INITIAL_SESSION' && id === userId) return
  userId = id
  epoch++
  mine = []
  notifyAll()
  // Callback daxilində birbaşa Supabase çağırmaq olmaz (kilidlənmə riski)
  setTimeout(() => void refresh(), 0)
})

// Başqa istifadəçilərin dəyişiklikləri. Realtime yalnız özümüzə aid sətirləri göndərir,
// başqalarının tutduğu saatlar üçün fokusda və 30 saniyədən bir yenilənir.
supabase.channel('bookings').on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => void refresh()).subscribe()
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void refresh()
})
setInterval(() => {
  if (!document.hidden) void refresh()
}, 30_000)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Tutulmuş saatlar (boş saatları hesablamaq üçün) */
export const useBookings = () => useSyncExternalStore(subscribe, () => slots)

/** Giriş edən istifadəçinin görə bildiyi sorğular */
export const useMyBookings = () => useSyncExternalStore(subscribe, () => mine)

type AddResult = 'ok' | 'taken' | 'error'

const TAKEN = '23505' // unikal indeks pozuntusu: saat artıq tutulub

/** Qiyməti server qapıçıdan götürür, vaxtı bitmiş gözləyən sorğunu da orada ləğv edir. */
export async function addBooking(booking: { keeperId: string; date: string; time: string; team: string; pitch: string; phone: string }): Promise<AddResult> {
  if (isPast(booking.date, booking.time)) return 'taken'
  const { error } = await supabase.rpc('create_booking', {
    p_keeper_id: booking.keeperId, p_date: booking.date, p_time: booking.time,
    p_team: booking.team, p_pitch: booking.pitch, p_phone: booking.phone,
  })
  await refresh()
  if (error?.code === TAKEN) return 'taken'
  return error ? 'error' : 'ok'
}

/** Yalnız hələ cavab gözləyən sorğuya cavab vermək olar (müddəti server də yoxlayır). */
export async function answerBooking(id: string, answer: 'accepted' | 'rejected') {
  const { data, error } = await supabase.rpc('answer_booking', { p_id: id, p_answer: answer })
  await refresh()
  return !error && data === true
}

export async function cancelBooking(id: string) {
  await supabase.rpc('cancel_booking', { p_id: id })
  await refresh()
}

export function freeSlots(keeper: Keeper, date: string, bookings: Slot[], now: number) {
  return (keeper.schedule[fromISO(date).getDay()] ?? []).filter(
    (time) =>
      !isPast(date, time) &&
      !bookings.some((b) => holdsSlot(b, now) && b.keeperId === keeper.id && b.date === date && b.time === time),
  )
}
