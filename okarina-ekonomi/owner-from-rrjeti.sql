-- Återanvänd enbart Rrjetis redan verifierade ägare. Kopierar inga medlems- eller ekonomiuppgifter.
begin;
do $$
declare chosen uuid;
begin
 if to_regclass('rrjeti_private.app_owner') is null then
  raise exception 'Rrjetis ägare saknas. Kör owner.sql med ditt verifierade administratörskonto i stället.';
 end if;
 select o.user_id into chosen from rrjeti_private.app_owner o
 join auth.users u on u.id=o.user_id
 join public.portal_users p on p.id=o.user_id
 where o.singleton and u.email_confirmed_at is not null and p.role='admin';
 if chosen is null then raise exception 'Rrjetis ägare måste vara en verifierad administratör i Lärarverktyget.'; end if;
 if exists(select 1 from okarina_private.app_owner where user_id<>chosen) then
  raise exception 'Okarina har redan en annan ägare. Ingen ändring har gjorts.';
 end if;
 insert into okarina_private.app_owner(singleton,user_id) values(true,chosen) on conflict do nothing;
end $$;
commit;
