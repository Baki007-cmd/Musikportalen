-- Okarina: installation och aktivering för samma ägare som Rrjeti.
-- Kör hela filen i Lärarverktygets Supabase-projekt (fytdlbvddkwvoihvyxkf).
-- Transaktionen avbryts helt om den verifierade Rrjeti-ägaren saknas.
-- Okarina – Ekonomi. Kör hela filen i Lärarverktygets Supabase SQL Editor.
-- Installerar separata tabeller. Ingen användare får tillgång innan owner.sql har körts.
begin;
create schema if not exists okarina_private;
revoke all on schema okarina_private from public,anon,authenticated;
grant usage on schema okarina_private to authenticated;
create table if not exists okarina_private.app_owner (
 singleton boolean primary key default true check(singleton),
 user_id uuid not null unique references auth.users(id) on delete restrict
);
revoke all on okarina_private.app_owner from public,anon,authenticated;
alter table okarina_private.app_owner enable row level security;
create or replace function okarina_private.is_owner()
returns boolean language sql stable security definer set search_path=''
as $$ select (select auth.uid()) is not null and exists(
 select 1 from okarina_private.app_owner o where o.singleton and o.user_id=(select auth.uid())
) $$;
revoke all on function okarina_private.is_owner() from public,anon,authenticated;
grant execute on function okarina_private.is_owner() to authenticated;
create or replace function public.okarina_has_access()
returns boolean language sql stable security invoker set search_path=''
as $$ select okarina_private.is_owner() $$;
revoke all on function public.okarina_has_access() from public,anon,authenticated;
grant execute on function public.okarina_has_access() to authenticated;

create table if not exists public.okarina_settings (
 singleton boolean primary key default true check(singleton),
 organization_name text not null default 'Albansk-svenska kulturcentret Okarina' check(length(organization_name) between 1 and 200),
 organization_number text not null default '' check(length(organization_number)<=30),
 bankgiro text not null default '' check(length(bankgiro)<=30),
 bank_name text not null default '' check(length(bank_name)<=120),
 treasurer text not null default '' check(length(treasurer)<=120)
);
insert into public.okarina_settings(singleton) values(true) on conflict do nothing;
create table if not exists public.okarina_years (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 1 and 80),
 start_date date not null, end_date date not null,
 default_fee numeric(12,2) check(default_fee>=0),
 opening_balance numeric(12,2), verified_balance numeric(12,2),
 created_at timestamptz not null default now(),
 constraint okarina_calendar_year check(start_date=make_date(extract(year from start_date)::int,1,1) and end_date=make_date(extract(year from start_date)::int,12,31)),
 unique(start_date,end_date)
);
create table if not exists public.okarina_members (
 id uuid primary key default gen_random_uuid(),
 member_number text not null unique check(length(member_number) between 1 and 40),
 name text not null check(length(name) between 1 and 180),
 organization_number text not null default '' check(length(organization_number)<=30),
 contact_name text not null default '' check(length(contact_name)<=120),
 email text not null default '' check(length(email)<=254),
 created_at timestamptz not null default now()
);
create table if not exists public.okarina_memberships (
 member_id uuid not null references public.okarina_members(id) on delete restrict,
 year_id uuid not null references public.okarina_years(id) on delete restrict,
 fee_override numeric(12,2) check(fee_override>=0),
 primary key(member_id,year_id)
);
create table if not exists public.okarina_entries (
 id uuid primary key default gen_random_uuid(),
 year_id uuid not null references public.okarina_years(id) on delete restrict,
 voucher_number text not null,
 paid_on date not null,
 description text not null check(length(description) between 1 and 500),
 category text not null check(category in ('Medlemsavgifter','Sponsring','Bidrag','Gåvor','Aktivitetsintäkter','Övriga inbetalningar','Lokalhyra','Resor','Material','Marknadsföring','Bankavgifter','Övriga utbetalningar')),
 member_id uuid references public.okarina_members(id) on delete restrict,
 direction text not null check(direction in ('in','out')),
 amount numeric(12,2) not null check(amount>0),
 payment_method text not null check(payment_method in ('Bank','Swish','Kontant')),
 approved_by text not null default '' check(length(approved_by)<=120),
 receipt_reference text not null default '' check(length(receipt_reference)<=180),
 correction_of uuid unique references public.okarina_entries(id) on delete restrict,
 created_at timestamptz not null default now(),
 unique(year_id,voucher_number)
);
create index if not exists okarina_entries_year_date_idx on public.okarina_entries(year_id,paid_on);
create index if not exists okarina_entries_member_idx on public.okarina_entries(member_id);
create index if not exists okarina_memberships_year_idx on public.okarina_memberships(year_id);
create table if not exists public.okarina_budgets (
 year_id uuid not null references public.okarina_years(id) on delete restrict,
 category text not null check(category in ('Medlemsavgifter','Sponsring','Bidrag','Gåvor','Aktivitetsintäkter','Övriga inbetalningar','Lokalhyra','Resor','Material','Marknadsföring','Bankavgifter','Övriga utbetalningar')),
 amount numeric(12,2) not null check(amount>=0),
 primary key(year_id,category)
);
create table if not exists public.okarina_claims (
 id uuid primary key default gen_random_uuid(),
 year_id uuid not null references public.okarina_years(id) on delete restrict,
 claimed_on date not null,
 claimant text not null check(length(claimant) between 1 and 120),
 description text not null check(length(description) between 1 and 500),
 bank_account text not null default '' check(length(bank_account)<=80),
 amount numeric(12,2) not null check(amount>0),
 paid_entry_id uuid unique references public.okarina_entries(id) on delete restrict,
 created_at timestamptz not null default now()
);
create index if not exists okarina_claims_year_idx on public.okarina_claims(year_id);
create table if not exists public.okarina_receipts (
 id uuid primary key default gen_random_uuid(),
 entry_id uuid references public.okarina_entries(id) on delete restrict,
 claim_id uuid references public.okarina_claims(id) on delete restrict,
 storage_path text not null unique check(length(storage_path)<=200),
 original_name text not null check(length(original_name) between 1 and 180),
 created_at timestamptz not null default now(),
 check(num_nonnulls(entry_id,claim_id)=1)
);
create index if not exists okarina_receipts_entry_idx on public.okarina_receipts(entry_id);
create index if not exists okarina_receipts_claim_idx on public.okarina_receipts(claim_id);
create table if not exists public.okarina_audit_log (
 id bigint generated always as identity primary key,
 actor_id uuid not null,
 action text not null,
 entity_id text not null,
 snapshot jsonb not null,
 created_at timestamptz not null default now()
);
create table if not exists okarina_private.counters (
 year_id uuid primary key references public.okarina_years(id), sequence_number integer not null check(sequence_number>0)
);
revoke all on okarina_private.counters from public,anon,authenticated;
alter table okarina_private.counters enable row level security;
create table if not exists okarina_private.requests (
 request_id uuid primary key, action text not null, payload jsonb not null, result jsonb not null,
 created_at timestamptz not null default now()
);
revoke all on okarina_private.requests from public,anon,authenticated;
alter table okarina_private.requests enable row level security;

-- Allt är stängt utom läsning för den särskilt utsedda ägaren.
do $$ declare t text; begin
 foreach t in array array['okarina_settings','okarina_years','okarina_members','okarina_memberships','okarina_entries','okarina_budgets','okarina_claims','okarina_receipts','okarina_audit_log'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('drop policy if exists okarina_owner_read on public.%I',t);
  execute format('create policy okarina_owner_read on public.%I for select to authenticated using ((select okarina_private.is_owner()))',t);
 end loop;
end $$;

-- En enda, ägarkontrollerad skrivväg ger atomiska verifikationer och historik.
create or replace function okarina_private.mutate(action text,payload jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 y public.okarina_years%rowtype;
 old_entry public.okarina_entries%rowtype;
 claim public.okarina_claims%rowtype;
 result jsonb;
 entity uuid;
 member uuid;
 entry_id uuid;
 day date;
 category text;
 direction text;
 sequence_number integer;
 voucher text;
 amount numeric;
 request uuid;
 previous okarina_private.requests%rowtype;
begin
 if not okarina_private.is_owner() then raise exception 'Du saknar behörighet.' using errcode='42501'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' then raise exception 'Ogiltiga uppgifter.'; end if;
 request=(payload->>'request_id')::uuid;
 if request is null then raise exception 'Begäran saknar identifierare.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(request::text,0));
 select * into previous from okarina_private.requests where request_id=request;
 if found then
  if previous.action<>action or previous.payload<>payload then raise exception 'Begäran har redan använts med andra uppgifter.'; end if;
  return previous.result;
 end if;
 if action='settings' then
  update public.okarina_settings set
   organization_name=btrim(payload->>'organization_name'),
   organization_number=btrim(coalesce(payload->>'organization_number','')),
   bankgiro=btrim(coalesce(payload->>'bankgiro','')),
   bank_name=btrim(coalesce(payload->>'bank_name','')),
   treasurer=btrim(coalesce(payload->>'treasurer',''))
  where singleton returning to_jsonb(okarina_settings.*) into result;
  entity=null;
 elsif action='year' then
  if nullif(payload->>'id','') is not null then
   update public.okarina_years set default_fee=nullif(payload->>'default_fee','')::numeric,
    opening_balance=nullif(payload->>'opening_balance','')::numeric,
    verified_balance=nullif(payload->>'verified_balance','')::numeric
   where id=(payload->>'id')::uuid returning to_jsonb(okarina_years.*) into result;
  else
   perform pg_advisory_xact_lock(72418353);
   if exists(select 1 from public.okarina_years where start_date<=(payload->>'end_date')::date and end_date>=(payload->>'start_date')::date) then
    raise exception 'Perioden överlappar ett befintligt räkenskapsår.';
   end if;
   insert into public.okarina_years(name,start_date,end_date,default_fee,opening_balance)
   values(btrim(payload->>'name'),(payload->>'start_date')::date,(payload->>'end_date')::date,nullif(payload->>'default_fee','')::numeric,nullif(payload->>'opening_balance','')::numeric)
   returning to_jsonb(okarina_years.*) into result;
  end if;
  entity=(result->>'id')::uuid;
 elsif action in ('member','enrol') then
  select * into strict y from public.okarina_years where id=(payload->>'year_id')::uuid;
  member=nullif(payload->>'id','')::uuid;
  if action='member' then
   if member is null then
    insert into public.okarina_members(member_number,name,organization_number,contact_name,email)
    values(btrim(payload->>'member_number'),btrim(payload->>'name'),btrim(coalesce(payload->>'organization_number','')),btrim(coalesce(payload->>'contact_name','')),btrim(coalesce(payload->>'email','')))
    returning id into member;
   else
    update public.okarina_members set member_number=btrim(payload->>'member_number'),name=btrim(payload->>'name'),
     organization_number=btrim(coalesce(payload->>'organization_number','')),contact_name=btrim(coalesce(payload->>'contact_name','')),email=btrim(coalesce(payload->>'email',''))
    where id=member;
    if not found then raise exception 'Medlemmen finns inte.'; end if;
   end if;
  end if;
  insert into public.okarina_memberships(member_id,year_id,fee_override)
  values(member,y.id,nullif(payload->>'fee_override','')::numeric)
  on conflict(member_id,year_id) do update set fee_override=excluded.fee_override;
  select to_jsonb(m.*)||jsonb_build_object('year_id',y.id,'fee_override',nullif(payload->>'fee_override','')::numeric) into result from public.okarina_members m where m.id=member;
  entity=member;
 elsif action in ('entry','reverse') then
  if action='reverse' then
   select * into strict old_entry from public.okarina_entries where id=(payload->>'id')::uuid for update;
   if old_entry.correction_of is not null then raise exception 'En återföring kan inte återföras. Registrera en ny korrekt betalning.'; end if;
   if exists(select 1 from public.okarina_entries where correction_of=old_entry.id) then raise exception 'Verifikationen är redan återförd.'; end if;
   select * into strict y from public.okarina_years where id=old_entry.year_id for update;
   category=old_entry.category;direction=case old_entry.direction when 'in' then 'out' else 'in' end;
   amount=old_entry.amount;member=old_entry.member_id;
   if length(btrim(coalesce(payload->>'description','')))=0 then raise exception 'Ange varför betalningen återförs.'; end if;
  else
   select * into strict y from public.okarina_years where id=(payload->>'year_id')::uuid for update;
   category=payload->>'category';direction=payload->>'direction';amount=(payload->>'amount')::numeric;member=nullif(payload->>'member_id','')::uuid;
   if direction is distinct from (case when category in ('Medlemsavgifter','Sponsring','Bidrag','Gåvor','Aktivitetsintäkter','Övriga inbetalningar') then 'in' else 'out' end) then raise exception 'Kategorin stämmer inte med in- eller utbetalningen.'; end if;
   if category='Medlemsavgifter' and not exists(select 1 from public.okarina_memberships where member_id=member and year_id=y.id) then raise exception 'Välj en medlem som är registrerad för räkenskapsåret.'; end if;
   if direction='out' and length(btrim(coalesce(payload->>'approved_by','')))=0 then raise exception 'Ange vem som attesterat utbetalningen.'; end if;
  end if;
  day=(payload->>'paid_on')::date;
  if day is null or day<y.start_date or day>y.end_date then raise exception 'Betaldatum måste ligga inom räkenskapsåret.'; end if;
  if amount is null or amount<=0 or amount<>round(amount,2) then raise exception 'Ange ett positivt belopp med högst två decimaler.'; end if;
  insert into okarina_private.counters as counter(year_id,sequence_number) values(y.id,1)
  on conflict(year_id) do update set sequence_number=counter.sequence_number+1 returning counter.sequence_number into sequence_number;
  voucher=extract(year from y.start_date)::text||'-'||lpad(sequence_number::text,greatest(4,length(sequence_number::text)),'0');
  insert into public.okarina_entries(year_id,voucher_number,paid_on,description,category,member_id,direction,amount,payment_method,approved_by,receipt_reference,correction_of)
  values(y.id,voucher,day,btrim(payload->>'description'),category,member,direction,amount,
   case when action='reverse' then old_entry.payment_method else payload->>'payment_method' end,
   btrim(coalesce(payload->>'approved_by','')),btrim(coalesce(payload->>'receipt_reference','')),
   case when action='reverse' then old_entry.id else null end)
  returning to_jsonb(okarina_entries.*) into result;
  entity=(result->>'id')::uuid;
 elsif action='budget' then
  insert into public.okarina_budgets(year_id,category,amount)
  values((payload->>'year_id')::uuid,payload->>'category',(payload->>'amount')::numeric)
  on conflict(year_id,category) do update set amount=excluded.amount returning to_jsonb(okarina_budgets.*) into result;
  entity=(payload->>'year_id')::uuid;
 elsif action='claim' then
  select * into strict y from public.okarina_years where id=(payload->>'year_id')::uuid;
  day=(payload->>'claimed_on')::date;
  if day is null or day<y.start_date or day>y.end_date then raise exception 'Datum måste ligga inom räkenskapsåret.'; end if;
  amount=(payload->>'amount')::numeric;
  if amount is null or amount<=0 or amount<>round(amount,2) then raise exception 'Ange ett positivt belopp med högst två decimaler.'; end if;
  insert into public.okarina_claims(year_id,claimed_on,claimant,description,bank_account,amount)
  values(y.id,day,btrim(payload->>'claimant'),btrim(payload->>'description'),btrim(coalesce(payload->>'bank_account','')),amount)
  returning to_jsonb(okarina_claims.*) into result;
  entity=(result->>'id')::uuid;
 elsif action='pay_claim' then
  select * into strict claim from public.okarina_claims where id=(payload->>'id')::uuid for update;
  if claim.paid_entry_id is not null and not exists(select 1 from public.okarina_entries where correction_of=claim.paid_entry_id) then raise exception 'Utlägget är redan registrerat som utbetalt.'; end if;
  if (payload->>'category') not in ('Lokalhyra','Resor','Material','Marknadsföring','Bankavgifter','Övriga utbetalningar') then raise exception 'Välj en utgiftskategori.'; end if;
  result=okarina_private.mutate('entry',payload||jsonb_build_object('request_id',gen_random_uuid(),'year_id',claim.year_id,'direction','out','amount',claim.amount,'description','Utlägg: '||claim.claimant||'. '||claim.description));
  entry_id=(result->>'id')::uuid;
  update public.okarina_claims set paid_entry_id=entry_id where id=claim.id returning to_jsonb(okarina_claims.*) into result;
  entity=claim.id;
 elsif action='receipt' then
  if split_part(payload->>'storage_path','/',1)<>(select auth.uid())::text or not exists(select 1 from storage.objects where bucket_id='okarina-receipts' and name=payload->>'storage_path') then raise exception 'Underlaget saknas eller tillhör inte ditt konto.'; end if;
  insert into public.okarina_receipts(entry_id,claim_id,storage_path,original_name)
  values(nullif(payload->>'entry_id','')::uuid,nullif(payload->>'claim_id','')::uuid,payload->>'storage_path',payload->>'original_name')
  returning to_jsonb(okarina_receipts.*) into result;
  entity=(result->>'id')::uuid;
 else raise exception 'Åtgärden stöds inte.';
 end if;
 if result is null then raise exception 'Posten kunde inte hittas.'; end if;
 insert into public.okarina_audit_log(actor_id,action,entity_id,snapshot)
 values((select auth.uid()),action,coalesce(entity::text,'organization'),result);
 insert into okarina_private.requests(request_id,action,payload,result) values(request,action,payload,result);
 return result;
end $$;
revoke all on function okarina_private.mutate(text,jsonb) from public,anon,authenticated;
grant execute on function okarina_private.mutate(text,jsonb) to authenticated;
create or replace function public.okarina_mutate(action text,payload jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select okarina_private.mutate(action,payload) $$;
revoke all on function public.okarina_mutate(text,jsonb) from public,anon,authenticated;
grant execute on function public.okarina_mutate(text,jsonb) to authenticated;

-- Privat lagring. Kvitton som har kopplats till en post kan inte raderas av klienten.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('okarina-receipts','okarina-receipts',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
-- Restriktiva regler skyddar även om projektet redan har bredare lagringspolicyer.
drop policy if exists okarina_storage_owner_boundary on storage.objects;
create policy okarina_storage_owner_boundary on storage.objects as restrictive for all to authenticated
using(bucket_id<>'okarina-receipts' or ((select okarina_private.is_owner()) and (storage.foldername(name))[1]=(select auth.uid())::text))
with check(bucket_id<>'okarina-receipts' or ((select okarina_private.is_owner()) and (storage.foldername(name))[1]=(select auth.uid())::text));
drop policy if exists okarina_storage_anonymous_boundary on storage.objects;
create policy okarina_storage_anonymous_boundary on storage.objects as restrictive for all to anon
using(bucket_id<>'okarina-receipts') with check(bucket_id<>'okarina-receipts');
drop policy if exists okarina_storage_no_overwrite on storage.objects;
create policy okarina_storage_no_overwrite on storage.objects as restrictive for update to authenticated
using(bucket_id<>'okarina-receipts') with check(bucket_id<>'okarina-receipts');
drop policy if exists okarina_storage_keep_linked on storage.objects;
create policy okarina_storage_keep_linked on storage.objects as restrictive for delete to authenticated
using(bucket_id<>'okarina-receipts' or not exists(select 1 from public.okarina_receipts r where r.storage_path=name));
drop policy if exists okarina_receipts_read on storage.objects;
create policy okarina_receipts_read on storage.objects for select to authenticated
using(bucket_id='okarina-receipts' and (select okarina_private.is_owner()) and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists okarina_receipts_upload on storage.objects;
create policy okarina_receipts_upload on storage.objects for insert to authenticated
with check(bucket_id='okarina-receipts' and (select okarina_private.is_owner()) and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists okarina_receipts_cleanup on storage.objects;
create policy okarina_receipts_cleanup on storage.objects for delete to authenticated
using(bucket_id='okarina-receipts' and (select okarina_private.is_owner()) and (storage.foldername(name))[1]=(select auth.uid())::text and not exists(select 1 from public.okarina_receipts r where r.storage_path=name));
-- Återanvänd enbart Rrjetis redan verifierade ägare. Kopierar inga medlems- eller ekonomiuppgifter.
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
