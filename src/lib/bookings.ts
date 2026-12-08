import { useSyncExternalStore } from 'react'
import type { Keeper } from '../data/keepers'
import { fromISO, isPast } from './dates'

export interface Booking {
  id: string
  keeperId: string
  date: string
  time: string
  team: string
  pitch: string
  phone: string
  price: number
}

const KEY = 'subly.bookings'
const listeners = new Set<() => void>()
const notifyAll = () => listeners.forEach((notify) => notify())

function read(): Booking[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? (value as Booking[]) : []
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
export function addBooking(booking: Omit<Booking, 'id'>) {
  const taken = cache.some(
    (b) => b.keeperId === booking.keeperId && b.date === booking.date && b.time === booking.time,
  )
  if (taken || isPast(booking.date, booking.time)) return false
  // randomUUID yalnız https/localhost-da var; telefondan yerli şəbəkə ilə test üçün yaramır
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  write([...cache, { ...booking, id }])
  return true
}

export const cancelBooking = (id: string) => write(cache.filter((b) => b.id !== id))

export function freeSlots(keeper: Keeper, date: string, bookings: Booking[]) {
  return (keeper.schedule[fromISO(date).getDay()] ?? []).filter(
    (time) =>
      !isPast(date, time) &&
      !bookings.some((b) => b.keeperId === keeper.id && b.date === date && b.time === time),
  )
}
