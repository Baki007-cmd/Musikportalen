-- Kör först setup.sql. Byt DIN_EPOST mot din befintliga, verifierade kontoadress.
-- Endast exakt en ägare tillåts. Ägaren kan inte ändras via appen.
begin;
do $$
declare chosen uuid;
begin
 select id into chosen from auth.users
 where lower(email)=lower('DIN_EPOST') and email_confirmed_at is not null;
 if chosen is null then raise exception 'Ingen verifierad användare hittades. Kontrollera e-postadressen.'; end if;
 if not exists(select 1 from public.portal_users where id=chosen and role='admin') then
  raise exception 'Kontot måste vara administratör i Lärarverktyget.';
 end if;
 if exists(select 1 from okarina_private.app_owner where user_id<>chosen) then
  raise exception 'En annan ägare är redan registrerad. Ingen ändring har gjorts.';
 end if;
 insert into okarina_private.app_owner(singleton,user_id) values(true,chosen) on conflict do nothing;
end $$;
commit;
