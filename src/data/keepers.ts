// Qapıçı tipləri və rayonlar. Qapıçıların özü Supabase-dədir (src/lib/keepers.ts).
export type Level = 'Həvəskar' | 'Təcrübəli' | 'Peşəkar'

export interface Keeper {
  id: string
  name: string
  age: number
  height: number
  district: string
  level: Level
  rating: number
  matches: number
  /** 1 saatlıq oyun üçün qiymət, AZN */
  price: number
  about: string
  /** Həftənin günü (0 = bazar) → boş saatlar */
  schedule: Record<number, string[]>
  /** Qapıçının hesabı; nümunə qapıçılarda boşdur */
  user_id: string | null
}

/** Qapıçının özünün dəyişə bildiyi sahələr (reytinq və oyun sayı serverdə qalır) */
export type KeeperInput = Pick<Keeper, 'name' | 'age' | 'height' | 'district' | 'level' | 'price' | 'about' | 'schedule'>

export const districts = ['Nəsimi', 'Yasamal', 'Nərimanov', 'Xətai', 'Binəqədi', 'Səbail']
