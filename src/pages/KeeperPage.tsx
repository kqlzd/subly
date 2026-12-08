import { useState, type InputHTMLAttributes, type SubmitEvent } from 'react'
import { Avatar } from '../components/Avatar'
import { DayPicker } from '../components/DayPicker'
import type { Keeper } from '../data/keepers'
import { addBooking, freeSlots, useBookings } from '../lib/bookings'
import { dayLabel, formatDate, nextDays } from '../lib/dates'
import { useNow } from '../lib/useNow'

type Errors = Partial<Record<'slot' | 'team' | 'pitch' | 'phone', string>>

const isPhone = (value: string) =>
  /^(\+994|0)(10|50|51|55|60|70|77|99)\d{7}$/.test(value.replace(/[\s()-]/g, ''))

export function KeeperPage({ keeper, date, time }: { keeper: Keeper; date?: string; time?: string }) {
  const bookings = useBookings()
  const now = useNow()
  const days = nextDays(7)
    .map((day) => ({ date: day, slots: freeSlots(keeper, day, bookings, now) }))
    .filter((day) => day.slots.length > 0)

  const [slot, setSlot] = useState(date && time ? `${date} ${time}` : '')
  const [pickedDay, setDay] = useState(date ?? '')
  const day = days.find((d) => d.date === pickedDay) ?? days[0]
  const [form, setForm] = useState({ team: '', pitch: '', phone: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [done, setDone] = useState('')
  const [doneDate, doneTime] = done.split(' ')

  const available = days.some((day) => day.slots.some((t) => `${day.date} ${t}` === slot))

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const next: Errors = {}
    if (!available) next.slot = 'Boş saatlardan birini seçin.'
    if (!form.team.trim()) next.team = 'Komandanın adını yazın.'
    if (!form.pitch.trim()) next.pitch = 'Meydanın adını və ya ünvanını yazın.'
    if (!isPhone(form.phone)) next.phone = 'Nömrəni bu formada yazın: 050 123 45 67'

    if (Object.keys(next).length === 0) {
      const [slotDate, slotTime] = slot.split(' ')
      const ok = addBooking({
        keeperId: keeper.id, date: slotDate, time: slotTime, price: keeper.price,
        team: form.team.trim(), pitch: form.pitch.trim(), phone: form.phone.trim(),
      })
      if (ok) setDone(slot)
      else next.slot = 'Bu saat artıq tutulub. Başqa saat seçin.'
    }
    setErrors(next)
  }

  const field = (name: keyof typeof form, label: string, props: InputHTMLAttributes<HTMLInputElement>) => (
    <label className="field">
      {label}
      <input
        {...props}
        value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })}
        aria-invalid={!!errors[name]}
      />
      {errors[name] && <span className="error" role="alert">{errors[name]}</span>}
    </label>
  )

  return (
    <div data-level={keeper.level}>
      <div className="band">
        <div className="wrap">
          <a href="#/" className="back">Bütün qapıçılar</a>
          <div className="identity">
            <Avatar name={keeper.name} />
            <div>
              <h1>{keeper.name}</h1>
              <span className="badge">{keeper.level}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="wrap profile">
        <section>
          <p className="about">{keeper.about}</p>
          <ul className="facts">
            {[
              ['Səviyyə', keeper.level],
              ['Rayon', keeper.district],
              ['Yaş', keeper.age],
              ['Boy', `${keeper.height} sm`],
              ['Reytinq', keeper.rating.toFixed(1)],
              ['Oyun sayı', keeper.matches],
            ].map(([label, value]) => (
              <li key={label}><span>{label}</span><strong>{value}</strong></li>
            ))}
          </ul>
        </section>

        <section className="panel">
          {done ? (
            <div role="status">
              <h2>Sorğu göndərildi</h2>
              <p>
                {keeper.name}, {formatDate(doneDate)}, saat {doneTime}.
                Qapıçı 30\u00a0dəqiqə ərzində cavab verməlidir. Statusu sifarişlərinizdə görəcəksiniz.
              </p>
              <a className="button" href="#/sifarisler">Sifarişlərimə bax</a>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2>{`Saatlıq ${keeper.price} ₼`}</h2>
              {day ? (
                <>
                  <DayPicker
                    legend="Oyun günü"
                    value={day.date}
                    onChange={(next) => {
                      setDay(next)
                      // Başqa günə keçəndə görünməyən saat seçili qalmasın
                      if (!slot.startsWith(next)) setSlot('')
                    }}
                    isDisabled={(iso) => !days.some((d) => d.date === iso)}
                  />
                  <fieldset>
                    <legend>{`Boş saatlar, ${dayLabel(day.date).toLocaleLowerCase('az')}`}</legend>
                    <div className="slots">
                      {day.slots.map((t) => (
                        <label className="choice" key={t}>
                          <input
                            type="radio"
                            name="slot"
                            checked={slot === `${day.date} ${t}`}
                            onChange={() => setSlot(`${day.date} ${t}`)}
                            aria-label={`${dayLabel(day.date)}, ${t}`}
                          />
                          <span className="slot">{t}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              ) : (
                <p>Yaxın 7 gündə boş saat yoxdur.</p>
              )}
              {errors.slot && <p className="error" role="alert">{errors.slot}</p>}
              {field('team', 'Komandanın adı', { autoComplete: 'organization' })}
              {field('pitch', 'Meydan', { placeholder: 'Məsələn, Gənclik arenası' })}
              {field('phone', 'Telefon', { type: 'tel', autoComplete: 'tel', placeholder: '050 123 45 67' })}
              {available && (
                <p className="chosen">
                  Seçdiyiniz vaxt: <strong>{formatDate(slot.split(' ')[0])}, {slot.split(' ')[1]}</strong>
                </p>
              )}
              <button className="button wide" disabled={days.length === 0}>Sorğu göndər</button>
              <p className="note">Ödəniş oyundan sonra birbaşa qapıçıya edilir.</p>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
