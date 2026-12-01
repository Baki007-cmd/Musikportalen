-- Kör hela filen i Supabase SQL Editor för projektet som driver Lärarverktyget.
begin;

create table if not exists public.word_clouds (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 question text not null check (char_length(question) between 1 and 200),
 accepting boolean not null default true,
 showing boolean not null default false,
 expires_at timestamptz not null default now() + interval '2 hours'
);
create index if not exists word_clouds_expiry_idx on public.word_clouds(expires_at);

create table if not exists public.word_cloud_answers (
 cloud_id uuid not null references public.word_clouds(id) on delete cascade,
 participant uuid not null,
 word text not null check (char_length(word) between 1 and 30),
 visible boolean not null default true,
 primary key (cloud_id, participant)
);

alter table public.word_clouds enable row level security;
alter table public.word_cloud_answers enable row level security;
revoke all on public.word_clouds, public.word_cloud_answers from public, anon, authenticated;

create or replace function public.word_cloud_action(p_action text, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 room public.word_clouds%rowtype;
 room_id uuid;
 member_id uuid;
 word_value text;
 result jsonb;
 is_owner boolean;
begin
 if p_action = 'create' then
  if not exists (
   select 1 from public.portal_users p
   where p.id = auth.uid() and p.role in ('teacher', 'admin')
  ) then raise exception 'Du behöver godkänd lärarbehörighet.'; end if;
  delete from public.word_clouds where expires_at <= now();
  word_value := btrim(p_data->>'question');
  if coalesce(char_length(word_value), 0) not between 1 and 200 then
   raise exception 'Skriv en fråga med högst 200 tecken.';
  end if;
  insert into public.word_clouds(owner_id, question)
  values (auth.uid(), word_value) returning * into room;
  return jsonb_build_object('id', room.id);
 end if;

 room_id := (p_data->>'id')::uuid;
 -- Lås rummet vid skrivning så att stängning och svar inte hinner förbi varandra.
 if p_action in ('answer', 'collect', 'show', 'remove', 'delete') then
  select * into room from public.word_clouds
  where id = room_id and expires_at > now() for update;
 else
  select * into room from public.word_clouds
  where id = room_id and expires_at > now();
 end if;
 if not found then raise exception 'Det här ordmolnet har avslutats eller gått ut.'; end if;

 if p_action = 'join' then
  return jsonb_build_object('question', room.question, 'accepting', room.accepting);
 end if;

 if p_action = 'answer' then
  if not room.accepting then raise exception 'Läraren har stängt insamlingen.'; end if;
  member_id := (p_data->>'participant')::uuid;
  word_value := btrim(p_data->>'word');
  if member_id is null or coalesce(char_length(word_value), 0) not between 1 and 30
     or word_value !~ '^[[:alpha:]][[:alpha:]0-9-]*$' then
   raise exception 'Skriv ett ord med högst 30 tecken.';
  end if;
  if exists (select 1 from public.word_cloud_answers where cloud_id = room.id and participant = member_id) then
   return jsonb_build_object('ok', true);
  end if;
  if (select count(*) from public.word_cloud_answers where cloud_id = room.id) >= 300 then
   raise exception 'Ordmolnet kan ta emot högst 300 svar.';
  end if;
  word_value := lower(word_value);
  insert into public.word_cloud_answers(cloud_id, participant, word, visible)
  values (room.id, member_id, word_value, not exists (
   select 1 from public.word_cloud_answers
   where cloud_id = room.id and word = word_value and not visible
  ));
  return jsonb_build_object('ok', true);
 end if;

 is_owner := room.owner_id = auth.uid();
 if is_owner is not true then raise exception 'Du har inte tillgång till ordmolnet.'; end if;

 case p_action
  when 'collect' then
   update public.word_clouds set accepting = (p_data->>'enabled')::boolean
   where id = room.id returning * into room;
  when 'show' then
   update public.word_clouds set showing = (p_data->>'enabled')::boolean
   where id = room.id returning * into room;
  when 'remove' then
   update public.word_cloud_answers set visible = false
   where cloud_id = room.id and word = p_data->>'word';
  when 'delete' then
   delete from public.word_clouds where id = room.id;
   return jsonb_build_object('ok', true);
  when 'host' then null;
  else raise exception 'Okänd åtgärd.';
 end case;

 select coalesce(jsonb_agg(jsonb_build_object('word', word, 'count', total) order by total desc, word), '[]'::jsonb)
 into result from (
  select word, count(*) as total from public.word_cloud_answers
  where cloud_id = room.id and visible group by word
 ) as counts;
 return jsonb_build_object(
  'question', room.question, 'accepting', room.accepting, 'showing', room.showing, 'words', result
 );
end;
$$;

revoke all on function public.word_cloud_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.word_cloud_action(text,jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
