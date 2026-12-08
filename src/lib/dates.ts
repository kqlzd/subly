const weekdays = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə']
export const shortWeekdays = ['B.', 'B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.']
const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr']

const pad = (n: number) => String(n).padStart(2, '0')

/** Yerli vaxta görə YYYY-MM-DD */
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromISO = (iso: string) => {
  const [y, m, day] = iso.split('-').map(Number)
  return new Date(y, m - 1, day)
}

export const nextDays = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() + i)
    return toISO(date)
  })

export const isPast = (date: string, time: string) => new Date(`${date}T${time}:00`) <= new Date()

export const formatDate = (iso: string) => {
  const date = fromISO(iso)
  return `${date.getDate()} ${months[date.getMonth()]}, ${weekdays[date.getDay()].toLocaleLowerCase('az')}`
}

export const dayLabel = (iso: string) => {
  const [today, tomorrow] = nextDays(2)
  if (iso === today) return 'Bu gün'
  if (iso === tomorrow) return 'Sabah'
  return formatDate(iso)
}
