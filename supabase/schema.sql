-- Subly: ilkin sxem. Supabase Dashboard → SQL Editor-də işlət.

create table if not exists keepers (
  id text primary key,
  name text not null,
  age int not null,
  height int not null,
  district text not null,
  level text not null check (level in ('Həvəskar', 'Təcrübəli', 'Peşəkar')),
  rating numeric(2,1) not null,
  matches int not null default 0,
  price int not null,           -- 1 saatlıq oyun, AZN
  about text not null default '',
  schedule jsonb not null default '{}'  -- həftənin günü (0 = bazar) → saatlar
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  keeper_id text not null references keepers(id),
  date date not null,
  time text not null check (time ~ '^\d\d:00$'),
  team text not null,
  pitch text not null,
  phone text not null,
  price int not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz not null default now()
);

-- Eyni saatı iki aktiv sorğu tuta bilməz.
-- Qeyd: vaxtı bitmiş (expired) pending sorğu hələ pending saxlanıldığı üçün saatı bloklayır;
-- bunu sonra funksiya/cron ilə həll edəcəyik.
create unique index if not exists bookings_active_slot
  on bookings (keeper_id, date, time)
  where status in ('pending', 'accepted');

alter table keepers enable row level security;
alter table bookings enable row level security;

-- MVP (giriş yoxdur): hamı oxuya və yarada bilər.
-- DİQQƏT: telefonlar hamıya açıqdır. Auth əlavə olunanda bu siyasətlər sərtləşdirilməlidir.
create policy "keepers read" on keepers for select using (true);
create policy "bookings read" on bookings for select using (true);
create policy "bookings insert" on bookings for insert with check (status = 'pending');
create policy "bookings update" on bookings for update using (true) with check (true);

insert into keepers (id, name, age, height, district, level, rating, matches, price, about, schedule) values
('tural', 'Tural Məmmədov', 27, 188, 'Nərimanov', 'Peşəkar', 4.9, 132, 30,
 'Gənclər liqasında 6 il oynamışam. Müdafiəni səslə idarə edirəm, penaltidə güclüyəm.',
 '{"1":["20:00","21:00","22:00"],"2":["20:00","21:00","22:00"],"3":["20:00","21:00","22:00"],"4":["20:00","21:00","22:00"],"5":["20:00","21:00","22:00"],"6":["11:00","18:00"],"0":["11:00","18:00"]}'),
('elvin', 'Elvin Həsənov', 22, 182, 'Yasamal', 'Təcrübəli', 4.7, 64, 20,
 'Universitet komandasının qapıçısıyam. Ayaqla oyunum yaxşıdır, 5x5 formatına öyrəşmişəm.',
 '{"0":["18:00","19:00","21:00"],"1":["18:00","19:00","21:00"],"3":["18:00","19:00","21:00"],"5":["18:00","19:00","21:00"],"6":["18:00","19:00","21:00"]}'),
('rauf', 'Rauf Əliyev', 31, 185, 'Xətai', 'Təcrübəli', 4.8, 211, 25,
 'On ildir həvəskar liqalarda oynayıram. Vaxtında gəlirəm, əlcəyim və formam özümlədir.',
 '{"0":["21:00","22:00","23:00"],"1":["21:00","22:00","23:00"],"2":["21:00","22:00","23:00"],"3":["21:00","22:00","23:00"],"4":["21:00","22:00","23:00"],"5":["21:00","22:00","23:00"],"6":["21:00","22:00","23:00"]}'),
('nicat', 'Nicat Quliyev', 19, 179, 'Binəqədi', 'Həvəskar', 4.4, 18, 12,
 'Yeni başlamışam, reaksiyam sürətlidir. Dostluq oyunları üçün uyğunam.',
 '{"2":["16:00","17:00","19:00","20:00"],"4":["16:00","17:00","19:00","20:00"],"6":["16:00","17:00","19:00","20:00"],"0":["16:00","17:00","19:00","20:00"]}'),
('kamran', 'Kamran İsmayılov', 29, 192, 'Nəsimi', 'Peşəkar', 4.8, 97, 35,
 'Mini-futbol çempionatlarında oynayıram. Turnir və korporativ oyunlara gəlirəm.',
 '{"1":["19:00","20:00","22:00"],"3":["19:00","20:00","22:00"],"5":["19:00","20:00","22:00"],"6":["19:00","20:00","22:00"]}'),
('orxan', 'Orxan Vəliyev', 24, 184, 'Səbail', 'Təcrübəli', 4.6, 53, 18,
 'Həftə sonları tam boşam. Açıq və qapalı meydanlarda oynayıram.',
 '{"6":["10:00","12:00","15:00","18:00","20:00"],"0":["10:00","12:00","15:00","18:00","20:00"],"2":["21:00"],"4":["21:00"]}')
on conflict (id) do nothing;
