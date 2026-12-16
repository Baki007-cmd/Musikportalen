begin;
create or replace function public.okarina_board_grant_pending(p_user uuid)
returns void language plpgsql security definer set search_path=''
as $$ begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 if p_user=(select auth.uid()) then raise exception 'Ägaren har redan full behörighet.'; end if;
 insert into okarina_private.board_access(user_id,email)
 select u.id,pg_catalog.lower(u.email)
 from auth.users u join public.portal_users p on p.id=u.id
 where u.id=p_user and p.role='pending' and u.email_confirmed_at is not null
   and u.email is not null and pg_catalog.lower(u.email)=pg_catalog.lower(p.email)
 on conflict (user_id) do update set email=excluded.email
 where okarina_private.board_access.email is distinct from excluded.email;
 if not found and not exists(
  select 1 from okarina_private.board_access b
  join auth.users u on u.id=b.user_id join public.portal_users p on p.id=u.id
  where b.user_id=p_user and p.role='pending' and u.email_confirmed_at is not null
    and pg_catalog.lower(u.email)=b.email and pg_catalog.lower(p.email)=b.email
 ) then raise exception 'Kontot måste vänta på godkännande och ha en bekräftad e-postadress.'; end if;
end $$;
revoke all on function public.okarina_board_grant_pending(uuid) from public, anon, authenticated;
grant execute on function public.okarina_board_grant_pending(uuid) to authenticated;
commit;
