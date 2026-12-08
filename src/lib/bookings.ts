import { useSyncExternalStore } from 'react'
import type { Keeper } from '../data/keepers'
import { fromISO, isPast } from './dates'

/** Qapıçının cavab müddəti */
export const RESPONSE_MS = 30 * 60 * 1000

export interface Booking {
  id: string
  keeperId: string
  date: string
  time: string
  team: string
  pitch: string
  phone: string
  price: number
  /** Saxlanılan status; vaxtın bitməsi statusOf() ilə hesablanır */
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  createdAt: number
}

export type Status = Booking['status'] | 'expired'

/** Cavab gözləyən sorğunun bitmə anı: 30 dəqiqə, amma oyunun başlanğıcından gec deyil */
export const deadline = (b: Booking) =>
  Math.min(b.createdAt + RESPONSE_MS, new Date(`${b.date}T${b.time}:00`).getTime())

export const statusOf = (b: Booking, now: number): Status =>
  b.status === 'pending' && now >= deadline(b) ? 'expired' : b.status

/** Gözləyən və qəbul edilmiş sorğular saatı tutur */
export const holdsSlot = (b: Booking, now: number) => {
  const status = statusOf(b, now)
  return status === 'pending' || status === 'accepted'
}

const KEY = 'subly.bookings'
const listeners = new Set<() => void>()
const notifyAll = () => listeners.forEach((notify) => notify())

function read(): Booking[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    // Status əlavə olunmazdan əvvəlki sifarişlər təsdiqlənmiş sayılır
    return (value as Booking[]).map((b) => ({ ...b, status: b.status ?? 'accepted', createdAt: b.createdAt ?? 0 }))
  } catch {
    return []
  }
}

let cache = read()

function write(next: Booking[]) {
  localStorage.setItem(KEY, JSON.stringify(next))
  cache = next
  notifyAll()
}

// Başqa tabda edilən dəyişikliklər
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  cache = read()
  notifyAll()
})

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useBookings = () => useSyncExternalStore(subscribe, () => cache)

/** Saat tutulubsa və ya keçibsə false qaytarır. */
export function addBooking(booking: Omit<Booking, 'id' | 'status' | 'createdAt'>) {
  const now = Date.now()
  const taken = cache.some(
    (b) => holdsSlot(b, now) && b.keeperId === booking.keeperId && b.date === booking.date && b.time === booking.time,
  )
  if (taken || isPast(booking.date, booking.time)) return false
  // randomUUID yalnız https/localhost-da var; telefondan yerli şəbəkə ilə test üçün yaramır
  const id = `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  write([...cache, { ...booking, id, status: 'pending', createdAt: now }])
  return true
}

const setStatus = (id: string, status: Booking['status']) =>
  write(cache.map((b) => (b.id === id ? { ...b, status } : b)))

/** Yalnız hələ cavab gözləyən sorğuya cavab vermək olar. */
export function answerBooking(id: string, answer: 'accepted' | 'rejected') {
  const booking = cache.find((b) => b.id === id)
  if (!booking || statusOf(booking, Date.now()) !== 'pending') return false
  setStatus(id, answer)
  return true
}

export function cancelBooking(id: string) {
  const booking = cache.find((b) => b.id === id)
  if (booking && holdsSlot(booking, Date.now()) && !isPast(booking.date, booking.time)) setStatus(id, 'cancelled')
}

export function freeSlots(keeper: Keeper, date: string, bookings: Booking[], now: number) {
  return (keeper.schedule[fromISO(date).getDay()] ?? []).filter(
    (time) =>
      !isPast(date, time) &&
      !bookings.some((b) => holdsSlot(b, now) && b.keeperId === keeper.id && b.date === date && b.time === time),
  )
}
