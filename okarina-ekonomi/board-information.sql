begin;
create table if not exists okarina_private.board_information (
 singleton boolean primary key default true check(singleton),
 announcements text not null default '' check(char_length(announcements)<=4000),
 meetings text not null default '' check(char_length(meetings)<=4000),
 materials text not null default '' check(char_length(materials)<=4000)
);
alter table okarina_private.board_information enable row level security;
revoke all on okarina_private.board_information from public, anon, authenticated;

create or replace function public.okarina_board_information()
returns table(announcements text,meetings text,materials text)
language plpgsql stable security definer set search_path=''
as $$ begin
 if public.okarina_board_role() not in ('owner','member','finance') then
  raise exception 'Du saknar behörighet.' using errcode='42501';
 end if;
 return query select i.announcements,i.meetings,i.materials from okarina_private.board_information i where i.singleton;
end $$;

create or replace function public.okarina_board_save_info(p_announcements text,p_meetings text,p_materials text)
returns void language plpgsql security definer set search_path=''
as $$ begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 insert into okarina_private.board_information(singleton,announcements,meetings,materials)
 values(true,coalesce(pg_catalog.btrim(p_announcements),''),coalesce(pg_catalog.btrim(p_meetings),''),coalesce(pg_catalog.btrim(p_materials),''))
 on conflict(singleton) do update set announcements=excluded.announcements,meetings=excluded.meetings,materials=excluded.materials;
end $$;

revoke all on function public.okarina_board_information(), public.okarina_board_save_info(text,text,text) from public, anon, authenticated;
grant execute on function public.okarina_board_information(), public.okarina_board_save_info(text,text,text) to authenticated;
commit;
