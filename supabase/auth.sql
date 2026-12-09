-- Subly: giriş sistemi və sərt RLS. schema.sql-dən SONRA işlət (SQL Editor-də bir dəfə).
-- DİQQƏT: köhnə (sahibsiz) sorğular silinir; sxem hələ deploy olunmayıb, itkisi yoxdur.

-- 1. Hamıya açıq olan köhnə siyasətlər. Siyasətlər OR ilə birləşir, qalsalar yeni məhdudiyyətlər işləməz.
drop policy if exists "bookings read" on bookings;
drop policy if exists "bookings insert" on bookings;
drop policy if exists "bookings update" on bookings;

delete from bookings;
alter table bookings drop column if exists phone;
alter table bookings add column if not exists team_id uuid not null references auth.users (id) on delete cascade;

-- 2. Profil: hər hesabın rolu (komanda / qapıçı). Rol qeydiyyatda seçilir və sonra dəyişdirilə bilməz.
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('team', 'keeper')),
  name text not null default '',
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;
drop policy if exists "profiles own read" on profiles;
create policy "profiles own read" on profiles for select to authenticated using (id = auth.uid());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, role, name)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'keeper' then 'keeper' else 'team' end,
    left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80)
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Qapıçı hesabı ↔ qapıçı sətri. Nümunə qapıçılar sahibsiz qalır (user_id boş).
alter table keepers add column if not exists user_id uuid unique references auth.users (id) on delete cascade;
alter table keepers alter column rating set default 0;

-- 4. Telefon ayrı cədvəldə: RLS sətirlə işləyir, sütunu gizlədə bilmir.
create table if not exists booking_contacts (
  booking_id uuid primary key references bookings (id) on delete cascade,
  phone text not null
);
alter table booking_contacts enable row level security;

-- 5. Sorğuları yalnız komanda (sahibi) və həmin qapıçının sahibi oxuyur. Yazmaq yalnız funksiyalarla.
create policy "bookings read own" on bookings for select to authenticated using (
  team_id = auth.uid()
  or exists (select 1 from keepers k where k.id = bookings.keeper_id and k.user_id = auth.uid())
);

-- Telefonu komanda həmişə, qapıçı isə yalnız sorğu qəbul ediləndən sonra görür.
drop policy if exists "contacts read" on booking_contacts;
create policy "contacts read" on booking_contacts for select to authenticated using (
  exists (
    select 1 from bookings b
    where b.id = booking_contacts.booking_id
      and (
        b.team_id = auth.uid()
        or (b.status = 'accepted'
            and exists (select 1 from keepers k where k.id = b.keeper_id and k.user_id = auth.uid()))
      )
  )
);

-- Birbaşa yazma qadağandır (siyasət də yoxdur, hüquq da alınır)
revoke insert, update, delete on bookings, booking_contacts, keepers, profiles from anon, authenticated;

-- 6. Köməkçi: cavab müddətinin bitməsi və oyunun başlanğıcı (Bakı vaxtı)
create or replace function public.booking_start(d date, t text) returns timestamptz
language sql stable set search_path = '' as $$
  select (d + t::time) at time zone 'Asia/Baku'
$$;

create or replace function public.booking_deadline(created timestamptz, d date, t text) returns timestamptz
language sql stable set search_path = '' as $$
  select least(created + interval '30 minutes', public.booking_start(d, t))
$$;

-- 7. Sorğu göndər (yalnız komanda). Qiymət serverdə qapıçıdan götürülür.
create or replace function public.create_booking(
  p_keeper_id text, p_date date, p_time text, p_team text, p_pitch text, p_phone text
) returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  k public.keepers;
  b public.bookings;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid and role = 'team') then
    raise exception 'Sorğunu yalnız komanda hesabı göndərə bilər' using errcode = '42501';
  end if;
  if p_time !~ '^([01][0-9]|2[0-3]):00$'
     or btrim(coalesce(p_team, '')) = '' or btrim(coalesce(p_pitch, '')) = '' or btrim(coalesce(p_phone, '')) = '' then
    raise exception 'Yanlış məlumat' using errcode = '22023';
  end if;

  select * into k from public.keepers where id = p_keeper_id;
  if not found then
    raise exception 'Qapıçı tapılmadı' using errcode = '22023';
  end if;
  if public.booking_start(p_date, p_time) <= now()
     or not (coalesce(k.schedule -> extract(dow from p_date)::int::text, '[]'::jsonb) ? p_time) then
    raise exception 'Bu saat təklif olunmur' using errcode = '22023';
  end if;

  -- Vaxtı bitmiş gözləyən sorğu saatı tutmasın
  update public.bookings x set status = 'cancelled'
  where x.keeper_id = p_keeper_id and x.date = p_date and x.time = p_time and x.status = 'pending'
    and now() >= public.booking_deadline(x.created_at, x.date, x.time);

  -- Saat tutulubsa unikal indeks 23505 qaytarır
  insert into public.bookings (keeper_id, date, time, team, pitch, price, team_id)
  values (p_keeper_id, p_date, p_time, btrim(p_team), btrim(p_pitch), k.price, uid)
  returning * into b;
  insert into public.booking_contacts (booking_id, phone) values (b.id, btrim(p_phone));
  return b;
end $$;

-- 8. Qapıçı cavab verir; müddət serverdə yoxlanılır
create or replace function public.answer_booking(p_id uuid, p_answer text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_answer not in ('accepted', 'rejected') then
    raise exception 'Yanlış cavab' using errcode = '22023';
  end if;
  update public.bookings b set status = p_answer
  where b.id = p_id and b.status = 'pending'
    and now() < public.booking_deadline(b.created_at, b.date, b.time)
    and exists (select 1 from public.keepers k where k.id = b.keeper_id and k.user_id = auth.uid());
  return found;
end $$;

-- 9. Komanda öz sorğusunu ləğv edir (oyun başlamayıbsa)
create or replace function public.cancel_booking(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.bookings b set status = 'cancelled'
  where b.id = p_id and b.team_id = auth.uid() and b.status in ('pending', 'accepted')
    and now() < public.booking_start(b.date, b.time);
  return found;
end $$;

-- 10. Qapıçı öz profilini yaradır / yeniləyir (reytinq və oyun sayı burada dəyişmir)
create or replace function public.save_keeper(
  p_name text, p_age int, p_height int, p_district text, p_level text, p_price int, p_about text, p_schedule jsonb
) returns public.keepers
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  k public.keepers;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid and role = 'keeper') then
    raise exception 'Yalnız qapıçı hesabı' using errcode = '42501';
  end if;
  if btrim(coalesce(p_name, '')) = '' or btrim(coalesce(p_district, '')) = ''
     or p_age not between 14 and 70 or p_height not between 120 and 230 or p_price not between 1 and 500
     or p_level not in ('Həvəskar', 'Təcrübəli', 'Peşəkar') then
    raise exception 'Yanlış məlumat' using errcode = '22023';
  end if;
  if p_schedule is null or jsonb_typeof(p_schedule) <> 'object' or exists (
    select 1 from jsonb_each(p_schedule) as e (key, value)
    where e.key !~ '^[0-6]$' or jsonb_typeof(e.value) <> 'array'
       or exists (
         select 1 from jsonb_array_elements(e.value) as t (v)
         where jsonb_typeof(t.v) <> 'string' or (t.v #>> '{}') !~ '^([01][0-9]|2[0-3]):00$'
       )
  ) then
    raise exception 'Yanlış cədvəl' using errcode = '22023';
  end if;

  insert into public.keepers (id, user_id, name, age, height, district, level, price, about, schedule)
  values (uid::text, uid, btrim(p_name), p_age, p_height, btrim(p_district), p_level, p_price, btrim(coalesce(p_about, '')), p_schedule)
  on conflict (user_id) do update set
    name = excluded.name, age = excluded.age, height = excluded.height, district = excluded.district,
    level = excluded.level, price = excluded.price, about = excluded.about, schedule = excluded.schedule
  returning * into k;
  return k;
end $$;

-- 11. Tutulmuş saatlar: kimin tutduğunu göstərmədən hamıya açıq (qonaqlar da boş saatları görür)
create or replace function public.held_slots()
returns table (keeper_id text, slot_date date, slot_time text, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.keeper_id, b.date, b.time, b.status, b.created_at
  from public.bookings b
  where b.status in ('pending', 'accepted') and b.date >= current_date - 1
$$;

-- 12. İcazələr: Supabase funksiyalara anon-a da icazə verir, ona görə açıq-aşkar geri alırıq
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.create_booking(text, date, text, text, text, text) from public, anon;
revoke execute on function public.answer_booking(uuid, text) from public, anon;
revoke execute on function public.cancel_booking(uuid) from public, anon;
revoke execute on function public.save_keeper(text, int, int, text, text, int, text, jsonb) from public, anon;
grant execute on function public.create_booking(text, date, text, text, text, text) to authenticated;
grant execute on function public.answer_booking(uuid, text) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.save_keeper(text, int, int, text, text, int, text, jsonb) to authenticated;
grant execute on function public.held_slots() to anon, authenticated;
