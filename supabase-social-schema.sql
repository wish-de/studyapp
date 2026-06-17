-- StudyNest social system: auth profiles, friends, online chat tables, and RLS.
-- Run this in Supabase SQL Editor after creating your Supabase project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  username text unique not null,
  display_name text not null default 'Study buddy',
  status text not null default 'Studying softly ✨',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (requester_id, receiver_id),
  check (requester_id <> receiver_id)
);

create table if not exists public.user_friends (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, friend_id),
  check (owner_id <> friend_id)
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  check (sender_id <> receiver_id)
);

alter table public.profiles enable row level security;
alter table public.friend_requests enable row level security;
alter table public.user_friends enable row level security;
alter table public.direct_messages enable row level security;

-- Profiles: signed-in users can find friends, but only edit their own profile.
drop policy if exists "Profiles are visible to authenticated users" on public.profiles;
create policy "Profiles are visible to authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can create own profile" on public.profiles;
create policy "Users can create own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Friend requests: only requester and receiver can see relevant requests.
drop policy if exists "Users can view their friend requests" on public.friend_requests;
create policy "Users can view their friend requests"
  on public.friend_requests for select
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = receiver_id);

drop policy if exists "Users can send friend requests" on public.friend_requests;
create policy "Users can send friend requests"
  on public.friend_requests for insert
  to authenticated
  with check (auth.uid() = requester_id);

drop policy if exists "Receivers can respond to friend requests" on public.friend_requests;
create policy "Receivers can respond to friend requests"
  on public.friend_requests for update
  to authenticated
  using (auth.uid() = receiver_id)
  with check (auth.uid() = receiver_id);

-- Friends: users can read their own friend list. Friend rows may only be created from an accepted request.
drop policy if exists "Users can view own friend list" on public.user_friends;
create policy "Users can view own friend list"
  on public.user_friends for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Accepted friends can be inserted" on public.user_friends;
create policy "Accepted friends can be inserted"
  on public.user_friends for insert
  to authenticated
  with check (
    exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
      and auth.uid() in (fr.requester_id, fr.receiver_id)
      and (
        (fr.requester_id = owner_id and fr.receiver_id = friend_id)
        or
        (fr.requester_id = friend_id and fr.receiver_id = owner_id)
      )
    )
  );

-- Direct messages: only friends can message; only sender/receiver can read.
drop policy if exists "Users can view their direct messages" on public.direct_messages;
create policy "Users can view their direct messages"
  on public.direct_messages for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists "Users can message friends" on public.direct_messages;
create policy "Users can message friends"
  on public.direct_messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.user_friends uf
      where uf.owner_id = sender_id
      and uf.friend_id = receiver_id
    )
  );

-- Enable realtime inserts for chat messages if it is not already enabled.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'direct_messages'
  ) then
    alter publication supabase_realtime add table public.direct_messages;
  end if;
end $$;
