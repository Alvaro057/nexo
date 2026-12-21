-- NEXO · The Multiverse Restorer · esquema de Supabase
-- Todas las tablas con RLS. El cliente solo usa la clave publicable; las escrituras sensibles
-- (partidas verificadas, clasificación, resultados de carreras) las hacen las Edge Functions.

-- ---------- perfiles públicos ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text check (char_length(name) <= 24),
  card jsonb not null default '{}'::jsonb check (pg_column_size(card) < 4000),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "perfiles visibles para jugadores" on public.profiles for select to authenticated using (true);
create policy "cada uno crea su perfil" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "cada uno edita su perfil" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- progreso privado (sincronización entre dispositivos) ----------
create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null check (pg_column_size(data) < 600000),
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "progreso propio: leer" on public.progress for select to authenticated using (user_id = (select auth.uid()));
create policy "progreso propio: crear" on public.progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy "progreso propio: editar" on public.progress for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- partidas (solo las escriben las Edge Functions) ----------
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  puzzle text not null check (char_length(puzzle) <= 120),
  pieces int not null check (pieces between 4 and 1200),
  mode text not null check (char_length(mode) <= 20),
  daily text check (daily is null or daily ~ '^\d{4}-\d{2}-\d{2}$'),
  room text check (room is null or room ~ '^[a-z0-9]{4,8}$'),
  token_hash text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  server_ms int,
  client_ms int,
  moves int,
  verified boolean not null default false,
  points int not null default 0
);
create index if not exists runs_user_idx on public.runs (user_id, started_at desc);
alter table public.runs enable row level security;
create policy "partidas propias: leer" on public.runs for select to authenticated using (user_id = (select auth.uid()));

-- ---------- clasificación (periodo 'all', 'w2026-12-21' o 'd2026-12-21') ----------
create table if not exists public.leaderboard (
  user_id uuid not null references auth.users (id) on delete cascade,
  period text not null check (period ~ '^(all|w\d{4}-\d{2}-\d{2}|d\d{4}-\d{2}-\d{2})$'),
  points int not null default 0,
  runs int not null default 0,
  best_ms int,
  best jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, period)
);
create index if not exists leaderboard_period_idx on public.leaderboard (period, points desc);
alter table public.leaderboard enable row level security;
create policy "clasificación pública para jugadores" on public.leaderboard for select to authenticated using (true);

create or replace function public.week_key(t timestamptz default now()) returns text language sql immutable set search_path = '' as
$$ select 'w' || to_char(date_trunc('week', t at time zone 'utc'), 'YYYY-MM-DD') $$;

create or replace view public.board_all with (security_invoker = true) as
  select l.user_id, p.name, (p.card->>'lvl')::int as lvl, l.points, l.runs, l.best
  from public.leaderboard l left join public.profiles p on p.id = l.user_id
  where l.period = 'all' order by l.points desc;
create or replace view public.board_week with (security_invoker = true) as
  select l.user_id, p.name, (p.card->>'lvl')::int as lvl, l.points, l.runs, l.best
  from public.leaderboard l left join public.profiles p on p.id = l.user_id
  where l.period = public.week_key() order by l.points desc;
create or replace view public.board_daily with (security_invoker = true) as
  select l.user_id, p.name, substr(l.period, 2) as day, l.best_ms as ms
  from public.leaderboard l left join public.profiles p on p.id = l.user_id
  where l.period like 'd%' and l.period >= 'd' || to_char(now() - interval '14 days', 'YYYY-MM-DD');

-- ---------- salas ----------
create table if not exists public.rooms (
  code text primary key check (code ~ '^[a-z0-9]{4,8}$'),
  kind text not null check (kind in ('coop', 'race')),
  cfg jsonb not null check (pg_column_size(cfg) < 4000),
  state jsonb check (state is null or pg_column_size(state) < 400000),
  rev int not null default 0,
  start_at timestamptz,
  results jsonb not null default '{}'::jsonb,
  host uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists rooms_created_idx on public.rooms (created_at desc);
alter table public.rooms enable row level security;
create policy "salas visibles" on public.rooms for select to authenticated using (true);
create policy "crear sala propia" on public.rooms for insert to authenticated with check (host = (select auth.uid()));
create policy "jugadores actualizan la sala" on public.rooms for update to authenticated using (true) with check (true);

-- Solo el anfitrión cambia tipo, puzle, salida o reinicia resultados. Nadie escribe resultados desde el cliente.
create or replace function public.rooms_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.role() = 'service_role' then return new; end if;
  if new.code <> old.code or new.host <> old.host then raise exception 'campo protegido'; end if;
  if (new.kind, new.cfg, new.start_at) is distinct from (old.kind, old.cfg, old.start_at) and old.host <> auth.uid() then
    raise exception 'solo el anfitrión puede cambiar la sala';
  end if;
  if new.results is distinct from old.results then
    if new.results = '{}'::jsonb and old.host = auth.uid() then null; -- revancha
    else raise exception 'los resultados los registra el servidor'; end if;
  end if;
  if new.start_at is not null and new.start_at is distinct from old.start_at and (new.start_at < now() or new.start_at > now() + interval '30 seconds') then
    raise exception 'hora de salida no válida';
  end if;
  return new;
end $$;
drop trigger if exists rooms_guard on public.rooms;
create trigger rooms_guard before update on public.rooms for each row execute function public.rooms_guard();

-- límite de creación de salas: 20 por hora y jugador
create or replace function public.rooms_rate() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.rooms where host = new.host and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'demasiadas salas creadas; espera un poco';
  end if;
  return new;
end $$;
drop trigger if exists rooms_rate on public.rooms;
create trigger rooms_rate before insert on public.rooms for each row execute function public.rooms_rate();

-- ---------- chat moderado ----------
create table if not exists public.room_messages (
  id bigint generated always as identity primary key,
  room text not null references public.rooms (code) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text check (char_length(name) <= 24),
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists room_messages_room_idx on public.room_messages (room, created_at desc);
alter table public.room_messages enable row level security;
create policy "leer chat" on public.room_messages for select to authenticated using (true);
create policy "escribir como uno mismo" on public.room_messages for insert to authenticated with check (user_id = (select auth.uid()));

create or replace function public.moderate_message() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  w text;
  bad text[] := array['puta','puto','gilipollas','cabron','cabrón','maricon','maricón','zorra','subnormal','imbecil','imbécil','idiota','mierda','joder','coño','polla','retrasado','fuck','shit','bitch','asshole','cunt','dick','retard','faggot','nigger','nigga','whore','slut','bastard'];
begin
  if (select count(*) from public.room_messages where user_id = new.user_id and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'demasiados mensajes; espera un momento';
  end if;
  new.body := btrim(regexp_replace(regexp_replace(new.body, '[[:cntrl:]]', '', 'g'), '[\u200b-\u200f\u2028-\u202e]', '', 'g'));
  new.body := regexp_replace(new.body, '(https?://\S+|www\.\S+)', '[enlace]', 'gi');
  foreach w in array bad loop
    new.body := regexp_replace(new.body, '(^|[^[:alpha:]])(' || w || ')(?=$|[^[:alpha:]])', '\1' || repeat('•', char_length(w)), 'gi');
  end loop;
  new.body := left(new.body, 200);
  if new.body = '' then raise exception 'mensaje vacío'; end if;
  new.name := left(coalesce((select name from public.profiles where id = new.user_id), new.name), 24);
  new.created_at := now();
  return new;
end $$;
drop trigger if exists moderate_message on public.room_messages;
create trigger moderate_message before insert on public.room_messages for each row execute function public.moderate_message();

-- ---------- denuncias (solo el propietario del proyecto las lee, desde el panel) ----------
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target uuid,
  room text,
  body text check (char_length(body) <= 300),
  reason text check (char_length(reason) <= 40),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "denunciar como uno mismo" on public.reports for insert to authenticated with check (reporter = (select auth.uid()));

-- ---------- amistades e invitaciones ----------
create table if not exists public.friendships (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friendships_friend_idx on public.friendships (friend_id);
alter table public.friendships enable row level security;
create policy "ver mis amistades" on public.friendships for select to authenticated using ((select auth.uid()) in (user_id, friend_id));
create policy "añadir amigo" on public.friendships for insert to authenticated with check (user_id = (select auth.uid()));
create policy "quitar amigo" on public.friendships for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.invites (
  id bigint generated always as identity primary key,
  from_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  room text not null check (room ~ '^[a-z0-9]{4,8}$'),
  kind text not null check (kind in ('coop', 'race')),
  created_at timestamptz not null default now()
);
create index if not exists invites_to_idx on public.invites (to_id, created_at desc);
create index if not exists invites_from_idx on public.invites (from_id);
alter table public.invites enable row level security;
create policy "ver mis invitaciones" on public.invites for select to authenticated using ((select auth.uid()) in (from_id, to_id));
create policy "invitar como uno mismo (solo a amigos que me han añadido)" on public.invites for insert to authenticated with check (
  from_id = (select auth.uid()) and exists (select 1 from public.friendships f where f.user_id = to_id and f.friend_id = (select auth.uid()))
);
create policy "borrar mis invitaciones" on public.invites for delete to authenticated using ((select auth.uid()) in (from_id, to_id));

-- ---------- tiempo real ----------
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.room_messages;
