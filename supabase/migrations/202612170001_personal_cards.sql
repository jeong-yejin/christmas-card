-- 인증된 이메일 계정마다 카드 하나를 만들고 기존 카드는 그대로 사용해요.
create unique index if not exists cards_one_per_owner on public.cards(owner_id);

alter policy "cards: 누구나 읽기" on public.cards using (owner_id = auth.uid());
alter policy "cards: 누구나 읽기" on public.cards rename to "cards: 본인 카드만 조회";

create or replace function public.my_advent_card()
returns table (id text, locked boolean)
language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
begin
  if not exists (select 1 from auth.users u where u.id = account
    and not u.is_anonymous and u.email_confirmed_at is not null and u.email is not null)
  then
    raise exception 'Verified email required' using errcode = '42501';
  end if;
  insert into public.cards (id, owner_id) values (gen_random_uuid()::text, account)
    on conflict (owner_id) do nothing;
  return query select c.id, c.locked from public.cards c where c.owner_id = account;
end;
$$;
revoke all on function public.my_advent_card() from public, anon;
grant execute on function public.my_advent_card() to authenticated;

create or replace function public.shared_advent_card(card text)
returns table (id text, locked boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.locked from public.cards c where c.id = card;
$$;
revoke all on function public.shared_advent_card(text) from public;
grant execute on function public.shared_advent_card(text) to anon, authenticated;
