-- 함께 쓰는 크리스마스 카드: Supabase 스키마
-- Supabase 대시보드 > SQL Editor에 그대로 붙여 넣고 실행해 주세요.

-- 1. 카드: 카드 주인과 마감 여부
create table if not exists public.cards (
  id         text primary key,
  owner_id   uuid not null references auth.users (id) on delete cascade,
  locked     boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.cards enable row level security;

create policy "cards: 누구나 읽기" on public.cards
  for select using (true);
create policy "cards: 주인만 수정" on public.cards
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- 2. 메시지: 한 사람당 한 개, 한 칸당 한 개
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  card_id    text not null references public.cards (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  door       smallint not null check (door between 0 and 24),
  text       text not null check (char_length(text) between 1 and 240),
  name       text not null check (char_length(name) between 1 and 24),
  ink        text not null check (ink in ('#26305e', '#c8202e', '#11743f', '#7a3a14')),
  font       text not null check (char_length(font) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (card_id, user_id)
);
-- 같은 칸을 두 사람이 동시에 골라도 먼저 저장한 한 명만 들어가요. 0번(꼬리표)은 제외.
create unique index if not exists messages_one_per_door
  on public.messages (card_id, door) where door > 0;

alter table public.messages enable row level security;

create or replace function public.is_card_owner(c text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from cards where id = c and owner_id = auth.uid());
$$;

create or replace function public.card_is_open(c text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from cards where id = c and not locked);
$$;

-- 내용은 쓴 사람과 카드 주인만 읽을 수 있어요.
create policy "messages: 본인과 주인만 읽기" on public.messages
  for select using (user_id = auth.uid() or public.is_card_owner(card_id));
create policy "messages: 본인만 쓰기(마감 전)" on public.messages
  for insert with check (user_id = auth.uid() and public.card_is_open(card_id));
create policy "messages: 본인만 고치기(마감 전)" on public.messages
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.card_is_open(card_id));
create policy "messages: 본인 또는 주인이 지우기" on public.messages
  for delete using (user_id = auth.uid() or public.is_card_owner(card_id));

-- 수정할 때 작성자와 작성 시각은 바뀌지 않게 하고 수정 시각만 갱신해요.
create or replace function public.messages_touch()
returns trigger language plpgsql as $$
begin
  new.user_id    := old.user_id;
  new.card_id    := old.card_id;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists messages_touch on public.messages;
create trigger messages_touch before update on public.messages
  for each row execute function public.messages_touch();

-- 3. 어느 칸이 찼는지는 모두에게 보여 줘요. 내용과 작성자 계정은 빼고 돌려줘요.
create or replace function public.card_doors(c text)
returns table (id uuid, door smallint, created_at timestamptz, updated_at timestamptz, mine boolean)
language sql stable security definer set search_path = public as $$
  select id, door, created_at, updated_at, (user_id = auth.uid()) as mine
  from messages where card_id = c;
$$;
grant execute on function public.card_doors(text) to anon, authenticated;

-- 4. 마지막으로 열어 본 시각: 다른 기기에서 들어와도 새 메시지를 표시하려고 저장해요.
create table if not exists public.card_seen (
  card_id text not null references public.cards (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (card_id, user_id)
);
alter table public.card_seen enable row level security;
create policy "card_seen: 본인만" on public.card_seen
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 5. 실시간 반영 (RLS를 따르므로 친구는 자기 메시지, 주인은 전체 변경만 받아요)
alter publication supabase_realtime add table public.messages;

-- 6. 카드 만들기: 카드 주인이 사이트에서 한 번 로그인한 뒤 실행해 주세요.
--    Authentication > Users에서 내 계정의 UID를 복사해 아래에 넣어 주세요.
-- insert into public.cards (id, owner_id) values ('christmas-2026', '여기에-내-UID');
