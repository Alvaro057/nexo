-- NEXO · salas de Supervivencia
alter table public.rooms drop constraint rooms_kind_check;
alter table public.rooms add constraint rooms_kind_check check (kind = any (array['coop'::text, 'race'::text, 'surv'::text]));
