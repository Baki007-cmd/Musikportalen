begin;
do $$ begin
 if not exists (select 1 from okarina_private.app_owner where singleton) then
  raise exception 'Okarina must already have an owner';
 end if;
end $$;

create table if not exists okarina_private.board_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text not null,
 granted_at timestamptz not null default now()
);
alter table okarina_private.board_access enable row level security;
revoke all on okarina_private.board_access from public, anon, authenticated;

create or replace function public.okarina_board_list()
returns table(user_id uuid,email text,granted_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 return query select b.user_id,b.email,b.granted_at from okarina_private.board_access b order by b.email;
end $$;

create or replace function public.okarina_board_grant(p_email text)
returns void language plpgsql security definer set search_path=''
as $$
declare target uuid; normalized text:=pg_catalog.lower(pg_catalog.btrim(p_email));
begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 if normalized is null or pg_catalog.length(normalized) not between 3 and 254 or pg_catalog.strpos(normalized,'@')=0 then
  raise exception 'Ange en giltig e-postadress.';
 end if;
 select case when count(*)=1 then (array_agg(u.id))[1] end into target
 from auth.users u where pg_catalog.lower(u.email)=normalized and u.email_confirmed_at is not null;
 if target is null then raise exception 'Kontot saknas eller e-postadressen är inte bekräftad.'; end if;
 if target=(select auth.uid()) then raise exception 'Ägaren har redan full behörighet.'; end if;
 insert into okarina_private.board_access(user_id,email) values(target,normalized)
 on conflict (user_id) do update set email=excluded.email,granted_at=pg_catalog.now();
end $$;

create or replace function public.okarina_board_revoke(p_user uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 delete from okarina_private.board_access b where b.user_id=p_user;
end $$;

create or replace function public.okarina_board_overview()
returns table(year_label text, start_date date, end_date date, incoming numeric, outgoing numeric, closing numeric)
language plpgsql stable security definer set search_path=''
as $$
begin
 if not okarina_private.is_owner() and not exists(
  select 1 from okarina_private.board_access b join auth.users u on u.id=b.user_id
  where b.user_id=(select auth.uid()) and u.email_confirmed_at is not null and pg_catalog.lower(u.email)=b.email
 ) then raise exception 'Du saknar behörighet till Okarinas styrelsesida.' using errcode='42501'; end if;
 return query
 select y.name,y.start_date,y.end_date,s.inc,s.outg,y.opening_balance+s.inc-s.outg
 from public.okarina_years y
 cross join lateral (
  select coalesce(sum(e.amount) filter(where e.direction='in'),0) inc,
         coalesce(sum(e.amount) filter(where e.direction='out'),0) outg
  from public.okarina_entries e where e.year_id=y.id
 ) s order by y.start_date desc;
end $$;

revoke all on function public.okarina_board_list(), public.okarina_board_grant(text),
 public.okarina_board_revoke(uuid), public.okarina_board_overview() from public, anon, authenticated;
grant execute on function public.okarina_board_list(), public.okarina_board_grant(text),
 public.okarina_board_revoke(uuid), public.okarina_board_overview() to authenticated;
commit;
