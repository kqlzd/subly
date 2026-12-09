import { useState, type SubmitEvent } from 'react'
import { districts, type Keeper, type KeeperInput, type Level } from '../data/keepers'
import { shortWeekdays } from '../lib/dates'
import { saveKeeper } from '../lib/keepers'

const levels: Level[] = ['Həvəskar', 'Təcrübəli', 'Peşəkar']
const hours = Array.from({ length: 16 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`)
// Həftə bazar ertəsindən başlayır; saxlanılan nömrə isə həftənin günüdür (0 = bazar)
const week = [1, 2, 3, 4, 5, 6, 0]
const dayNames = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə']

/** Qapıçının profili və həftəlik cədvəli: ilk dəfə doldurmaq və sonradan redaktə üçün */
export function KeeperForm({ keeper, name }: { keeper?: Keeper; name: string }) {
  const [form, setForm] = useState({
    name: keeper?.name ?? name,
    age: String(keeper?.age ?? ''),
    height: String(keeper?.height ?? ''),
    district: keeper?.district ?? districts[0],
    level: keeper?.level ?? levels[0],
    price: String(keeper?.price ?? ''),
    about: keeper?.about ?? '',
  })
  const [schedule, setSchedule] = useState<Record<number, string[]>>(keeper?.schedule ?? {})
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [sending, setSending] = useState(false)

  const toggle = (day: number, hour: string) => {
    setSaved(false)
    const current = schedule[day] ?? []
    const next = current.includes(hour) ? current.filter((h) => h !== hour) : [...current, hour].sort()
    setSchedule({ ...schedule, [day]: next })
  }

  const update = (patch: Partial<typeof form>) => {
    setSaved(false)
    setForm({ ...form, ...patch })
  }

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending) return
    const age = Number(form.age)
    const height = Number(form.height)
    const price = Number(form.price)
    if (!form.name.trim()) return setError('Adınızı yazın.')
    if (!Number.isInteger(age) || age < 14 || age > 70) return setError('Yaşı 14 ilə 70 arasında yazın.')
    if (!Number.isInteger(height) || height < 120 || height > 230) return setError('Boyu santimetrlə yazın (120–230).')
    if (!Number.isInteger(price) || price < 1 || price > 500) return setError('Qiyməti 1 ilə 500 ₼ arasında yazın.')
    const days = Object.fromEntries(Object.entries(schedule).filter(([, times]) => times.length > 0))
    if (Object.keys(days).length === 0) return setError('Ən azı bir boş saat seçin, yoxsa sizi tapa bilməyəcəklər.')

    const input: KeeperInput = {
      name: form.name.trim(), age, height, district: form.district, level: form.level as Level,
      price, about: form.about.trim(), schedule: days,
    }
    setError('')
    setSending(true)
    const ok = await saveKeeper(input)
    setSending(false)
    if (ok) setSaved(true)
    else setError('Saxlanmadı. İnterneti yoxlayıb yenidən cəhd edin.')
  }

  return (
    <form onSubmit={submit} noValidate className="keeper-form" data-level={form.level}>
      <div className="form-grid">
        <label className="field">Ad və soyad<input value={form.name} onChange={(e) => update({ name: e.target.value })} /></label>
        <label className="field">
          Rayon
          <select value={form.district} onChange={(e) => update({ district: e.target.value })}>
            {districts.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="field">Yaş<input inputMode="numeric" value={form.age} onChange={(e) => update({ age: e.target.value })} /></label>
        <label className="field">Boy, sm<input inputMode="numeric" value={form.height} onChange={(e) => update({ height: e.target.value })} /></label>
        <label className="field">
          Səviyyə
          <select value={form.level} onChange={(e) => update({ level: e.target.value as Level })}>
            {levels.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="field">Saatlıq qiymət, ₼<input inputMode="numeric" value={form.price} onChange={(e) => update({ price: e.target.value })} /></label>
      </div>
      <label className="field">
        Özünüz haqqında
        <textarea rows={3} maxLength={300} value={form.about} onChange={(e) => update({ about: e.target.value })} />
      </label>

      <fieldset className="schedule">
        <legend>Həftəlik boş saatlar</legend>
        {week.map((day) => (
          <div className="schedule-day" key={day}>
            <span title={dayNames[day]}>{shortWeekdays[day]}</span>
            <div className="slots">
              {hours.map((hour) => (
                <label className="choice" key={hour}>
                  <input
                    type="checkbox"
                    checked={(schedule[day] ?? []).includes(hour)}
                    onChange={() => toggle(day, hour)}
                    aria-label={`${dayNames[day]}, ${hour}`}
                  />
                  <span className="slot">{hour}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>

      {error && <p className="error" role="alert">{error}</p>}
      {saved && <p className="saved" role="status">Saxlanıldı.</p>}
      <button className="button" disabled={sending}>{keeper ? 'Saxla' : 'Profili yarat'}</button>
    </form>
  )
}
