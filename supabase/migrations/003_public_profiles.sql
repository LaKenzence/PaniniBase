-- PaniniBase — migration 003 : profil public et comparaison de collections
-- À exécuter après 000, 001 (et 002 si présente). Idempotente.
--
-- Principe : un collectionneur rend son profil public (opt-in, désactivé par
-- défaut). Sa page /u/pseudo montre alors sa progression par album, et
-- n'importe qui peut comparer sa propre collection avec la sienne.
-- La table `collection` garde sa RLS « propriétaire seulement » : seule la
-- fonction get_public_collection (security definer) lit la collection d'un
-- profil, et uniquement s'il est public.

begin;

alter table public.profiles add column if not exists is_public boolean not null default false;

-- Recherche par pseudo insensible à la casse. Index unique seulement si aucun
-- pseudo n'existe déjà en double à la casse près (sinon index simple + avertissement).
do $$
begin
  if exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'profiles_username_lower_idx') then
    return;
  end if;
  if exists (select lower(username) from public.profiles where username is not null group by 1 having count(*) > 1) then
    raise warning 'Pseudos en double (casse ignorée) : index non unique créé, à dédoublonner';
    create index profiles_username_lower_idx on public.profiles (lower(username));
  else
    create unique index profiles_username_lower_idx on public.profiles (lower(username));
  end if;
end $$;

create or replace function public.get_public_collection(uname text)
returns table (
  username     text,
  member_since timestamptz,
  stickers     jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  select p.username,
         p.created_at,
         coalesce((
           select jsonb_agg(jsonb_build_array(c.edition_id, c.sticker_number, c.duplicates) order by c.edition_id, c.sticker_number)
           from public.collection c
           where c.user_id = p.id and c.owned
         ), '[]'::jsonb)
  from public.profiles p
  where p.is_public and lower(p.username) = lower(trim(uname))
  limit 1;
$$;
revoke all on function public.get_public_collection(text) from public;
grant execute on function public.get_public_collection(text) to anon, authenticated;

-- Vérifie qu'un pseudo est libre avant l'inscription
create or replace function public.username_available(uname text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(trim(uname)));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Le trigger d'inscription ne doit jamais faire échouer la création du compte :
-- si le pseudo est pris entre-temps, le profil est créé sans pseudo.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    insert into public.profiles (id, username)
    values (new.id, nullif(trim(new.raw_user_meta_data ->> 'username'), ''))
    on conflict (id) do nothing;
  exception when unique_violation then
    insert into public.profiles (id, username) values (new.id, null) on conflict (id) do nothing;
  end;
  return new;
end;
$$;

commit;
