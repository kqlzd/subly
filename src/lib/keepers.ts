import { useSyncExternalStore } from 'react'
import type { Keeper, KeeperInput } from '../data/keepers'
import { supabase } from './supabase'

interface State {
  keepers: Keeper[]
  status: 'loading' | 'ready' | 'error'
}

let state: State = { keepers: [], status: 'loading' }
const listeners = new Set<() => void>()

export async function loadKeepers() {
  // Artıq yüklənibsə yenidən "yüklənir" göstərmirik: açıq formalar sıfırlanmasın
  if (state.status !== 'ready') {
    state = { ...state, status: 'loading' }
    listeners.forEach((notify) => notify())
  }
  const { data, error } = await supabase.from('keepers').select('*')
  state = error || !data ? { keepers: [], status: 'error' } : { keepers: data as Keeper[], status: 'ready' }
  listeners.forEach((notify) => notify())
}

void loadKeepers()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useKeepers = () => useSyncExternalStore(subscribe, () => state)

/** Qapıçı öz profilini və cədvəlini saxlayır */
export async function saveKeeper(input: KeeperInput) {
  const { error } = await supabase.rpc('save_keeper', {
    p_name: input.name, p_age: input.age, p_height: input.height, p_district: input.district,
    p_level: input.level, p_price: input.price, p_about: input.about, p_schedule: input.schedule,
  })
  if (error) return false
  await loadKeepers()
  return true
}
