// Nümunə data. Backend qoşulanda bu fayl API sorğusu ilə əvəz olunacaq.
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
}

const everyDay = (days: number[], hours: string[]) =>
  Object.fromEntries(days.map((d) => [d, hours]))

export const districts = ['Nəsimi', 'Yasamal', 'Nərimanov', 'Xətai', 'Binəqədi', 'Səbail']

export const keepers: Keeper[] = [
  {
    id: 'tural', name: 'Tural Məmmədov', age: 27, height: 188, district: 'Nərimanov',
    level: 'Peşəkar', rating: 4.9, matches: 132, price: 30,
    about: 'Gənclər liqasında 6 il oynamışam. Müdafiəni səslə idarə edirəm, penaltidə güclüyəm.',
    schedule: { ...everyDay([1, 2, 3, 4, 5], ['20:00', '21:00', '22:00']), ...everyDay([6, 0], ['11:00', '18:00']) },
  },
  {
    id: 'elvin', name: 'Elvin Həsənov', age: 22, height: 182, district: 'Yasamal',
    level: 'Təcrübəli', rating: 4.7, matches: 64, price: 20,
    about: 'Universitet komandasının qapıçısıyam. Ayaqla oyunum yaxşıdır, 5x5 formatına öyrəşmişəm.',
    schedule: everyDay([0, 1, 3, 5, 6], ['18:00', '19:00', '21:00']),
  },
  {
    id: 'rauf', name: 'Rauf Əliyev', age: 31, height: 185, district: 'Xətai',
    level: 'Təcrübəli', rating: 4.8, matches: 211, price: 25,
    about: 'On ildir həvəskar liqalarda oynayıram. Vaxtında gəlirəm, əlcəyim və formam özümlədir.',
    schedule: everyDay([0, 1, 2, 3, 4, 5, 6], ['21:00', '22:00', '23:00']),
  },
  {
    id: 'nicat', name: 'Nicat Quliyev', age: 19, height: 179, district: 'Binəqədi',
    level: 'Həvəskar', rating: 4.4, matches: 18, price: 12,
    about: 'Yeni başlamışam, reaksiyam sürətlidir. Dostluq oyunları üçün uyğunam.',
    schedule: everyDay([2, 4, 6, 0], ['16:00', '17:00', '19:00', '20:00']),
  },
  {
    id: 'kamran', name: 'Kamran İsmayılov', age: 29, height: 192, district: 'Nəsimi',
    level: 'Peşəkar', rating: 4.8, matches: 97, price: 35,
    about: 'Mini-futbol çempionatlarında oynayıram. Turnir və korporativ oyunlara gəlirəm.',
    schedule: everyDay([1, 3, 5, 6], ['19:00', '20:00', '22:00']),
  },
  {
    id: 'orxan', name: 'Orxan Vəliyev', age: 24, height: 184, district: 'Səbail',
    level: 'Təcrübəli', rating: 4.6, matches: 53, price: 18,
    about: 'Həftə sonları tam boşam. Açıq və qapalı meydanlarda oynayıram.',
    schedule: { ...everyDay([6, 0], ['10:00', '12:00', '15:00', '18:00', '20:00']), ...everyDay([2, 4], ['21:00']) },
  },
]
