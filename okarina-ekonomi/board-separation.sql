begin;
alter table okarina_private.board_access add column if not exists can_view_finance boolean not null default false;
create or replace function okarina_private.clear_finance_on_email_change()
returns trigger language plpgsql set search_path=''
as $$ begin
 if old.email is distinct from new.email then new.can_view_finance:=false; end if;
 return new;
end $$;
revoke all on function okarina_private.clear_finance_on_email_change() from public, anon, authenticated;
drop trigger if exists okarina_board_email_changed on okarina_private.board_access;
create trigger okarina_board_email_changed before update of email on okarina_private.board_access
 for each row execute function okarina_private.clear_finance_on_email_change();

create or replace function public.okarina_board_role()
returns text language sql stable security definer set search_path=''
as $$
 select case when okarina_private.is_owner() then 'owner'
 else coalesce((
  select case when b.can_view_finance then 'finance' else 'member' end
  from okarina_private.board_access b join auth.users u on u.id=b.user_id
  where b.user_id=(select auth.uid()) and u.email_confirmed_at is not null and pg_catalog.lower(u.email)=b.email
 ),'none') end
$$;

create or replace function public.okarina_board_permissions()
returns table(user_id uuid,email text,can_view_finance boolean)
language plpgsql stable security definer set search_path=''
as $$ begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 return query select b.user_id,b.email,b.can_view_finance from okarina_private.board_access b order by b.email;
end $$;

create or replace function public.okarina_board_finance(p_user uuid,p_allowed boolean)
returns void language plpgsql security definer set search_path=''
as $$ begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 if p_allowed is null then raise exception 'Välj om läsrätt ska ges eller tas bort.'; end if;
 update okarina_private.board_access b set can_view_finance=p_allowed
 where b.user_id=p_user and (not p_allowed or exists(
  select 1 from auth.users u where u.id=b.user_id and u.email_confirmed_at is not null and pg_catalog.lower(u.email)=b.email
 ));
 if not found then raise exception 'Kontot saknas eller e-postadressen behöver bekräftas på nytt.'; end if;
end $$;

create or replace function public.okarina_board_overview()
returns table(year_label text, start_date date, end_date date, incoming numeric, outgoing numeric, closing numeric)
language plpgsql stable security definer set search_path=''
as $$ begin
 if public.okarina_board_role() not in ('owner','finance') then
  raise exception 'Du saknar behörighet till Okarinas ekonomi.' using errcode='42501';
 end if;
 return query
 select y.name,y.start_date,y.end_date,s.inc,s.outg,y.opening_balance+s.inc-s.outg
 from public.okarina_years y
 cross join lateral (
  select coalesce(sum(e.amount) filter(where e.direction='in'),0) inc,
         coalesce(sum(e.amount) filter(where e.direction='out'),0) outg
  from public.okarina_entries e where e.year_id=y.id
 ) s order by y.start_date desc;
end $$;
revoke all on function public.okarina_board_role(), public.okarina_board_permissions(),
 public.okarina_board_finance(uuid,boolean), public.okarina_board_overview() from public, anon, authenticated;
grant execute on function public.okarina_board_role(), public.okarina_board_permissions(),
 public.okarina_board_finance(uuid,boolean), public.okarina_board_overview() to authenticated;
commit;
