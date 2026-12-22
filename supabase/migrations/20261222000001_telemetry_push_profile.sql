-- NEXO · registro de errores y de uso, avisos push y escaparate del perfil

-- 1) Registro de errores y uso. Cada jugador solo puede escribir sus propias filas y no puede leer ninguna:
--    las consulta el autor del juego desde el panel de Supabase.
create table if not exists public.client_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('error', 'event')),
  name text not null check (char_length(name) between 1 and 60),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4000),
  ver text check (char_length(ver) <= 40),
  ua text check (char_length(ua) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists client_log_kind_name on public.client_log (kind, name, created_at desc);
alter table public.client_log enable row level security;
create policy "escribir registro propio" on public.client_log for insert to authenticated with check (user_id = (select auth.uid()));

create or replace function public.client_log_rate() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.client_log where user_id = new.user_id and created_at > now() - interval '1 minute') >= 40 then
    return null; -- se descarta sin error: el registro nunca debe molestar al jugador
  end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists client_log_rate on public.client_log;
create trigger client_log_rate before insert on public.client_log for each row execute function public.client_log_rate();

-- Resúmenes para el autor (solo con la clave de servicio o desde el panel)
create or replace view public.log_errors_7d with (security_invoker = true) as
  select name, data->>'msg' as msg, count(*) as veces, count(distinct user_id) as jugadores, max(created_at) as ultima
  from public.client_log where kind = 'error' and created_at > now() - interval '7 days'
  group by 1, 2 order by veces desc;
create or replace view public.log_funnel_7d with (security_invoker = true) as
  select name, data->>'w' as mundo, count(*) as veces, count(distinct user_id) as jugadores
  from public.client_log where kind = 'event' and created_at > now() - interval '7 days'
  group by 1, 2 order by 1, 2;
revoke all on public.log_errors_7d, public.log_funnel_7d from anon, authenticated;

-- 2) Avisos push: una suscripción por navegador. Las claves del navegador son públicas por diseño;
--    la clave privada VAPID vive solo como secreto de las Edge Functions.
create table if not exists public.push_subs (
  endpoint text primary key check (char_length(endpoint) < 800),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) < 200),
  auth text not null check (char_length(auth) < 100),
  prefs jsonb not null default '{"daily":true,"invites":true,"event":true}'::jsonb,
  lang text not null default 'es' check (lang in ('es', 'en')),
  tz text check (char_length(tz) <= 60),
  created_at timestamptz not null default now(),
  last_daily text
);
alter table public.push_subs enable row level security;
create policy "ver mis suscripciones" on public.push_subs for select to authenticated using (user_id = (select auth.uid()));
create policy "crear mi suscripcion" on public.push_subs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "editar mi suscripcion" on public.push_subs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "borrar mi suscripcion" on public.push_subs for delete to authenticated using (user_id = (select auth.uid()));
alter table public.push_subs add column if not exists last_event text;

-- 3) Secretos del servidor (clave privada VAPID y secreto de los disparadores). Sin políticas: nadie del cliente los ve.
create table if not exists public.app_secrets (k text primary key, v text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;
insert into public.app_secrets (k, v) values ('hook', encode(extensions.gen_random_bytes(32), 'hex')) on conflict (k) do nothing;

-- 4) Disparadores de avisos: invitación nueva → Edge Function «push»; cada hora → recordatorios del diario y del evento
create extension if not exists pg_net;
create extension if not exists pg_cron;
create or replace function public.push_call(body jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://uypqzzonoptuknmfizst.supabase.co/functions/v1/push',
    body := body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', (select v from public.app_secrets where k = 'hook'))
  );
end $$;
revoke all on function public.push_call(jsonb) from public, anon, authenticated;
create or replace function public.invite_push() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.push_call(jsonb_build_object('hook', 'invite', 'id', new.id));
  return new;
end $$;
drop trigger if exists invite_push on public.invites;
create trigger invite_push after insert on public.invites for each row execute function public.invite_push();
select cron.schedule('nexo-push-hourly', '2 * * * *', $$select public.push_call('{"hook":"cron"}'::jsonb)$$);
alter table public.push_subs add column if not exists last_event text;
-- las funciones de los disparadores no se llaman desde la API
revoke execute on function public.client_log_rate() from public, anon, authenticated;
revoke execute on function public.invite_push() from public, anon, authenticated;
