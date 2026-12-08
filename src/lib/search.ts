import { isPast, nextDays } from './dates'

export type Sort = 'rating' | 'price'

export interface Search {
  date: string
  district: string
  from: string
  sort: Sort
}

export const defaultSearch = (): Search => {
  const [today, tomorrow] = nextDays(2)
  // Bu gün üçün saat qalmayıbsa sabahdan başla
  const date = isPast(today, '22:00') ? tomorrow : today
  return { date, district: '', from: '', sort: 'rating' }
}
