-- ============================================================
-- MOODLINK - SCHEMA SUPABASE
-- Execute no SQL Editor (ou salve como migration).
-- ============================================================

-- ---------- Tipos ----------
do $$ begin
  create type couple_status as enum ('pending', 'active', 'archived');
exception when duplicate_object then null; end $$;
do $$ begin
  create type mood_type as enum ('emoji', 'text', 'drawing', 'mixed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type reaction_type as enum ('heart', 'hug', 'kiss', 'wave', 'thinking');
exception when duplicate_object then null; end $$;
do $$ begin
  create type theme_mode as enum ('light', 'dark', 'system');
exception when duplicate_object then null; end $$;

-- ---------- Utilidades ----------
create or replace function public.update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 1 and 40),
  avatar_emoji  text not null default '👤',
  avatar_color  text not null default 'avatar-gradient-1',
  push_enabled  boolean not null default true,
  -- JSON da PushSubscription (Web Push) ou token nativo (FCM/APNs)
  push_token    text,
  theme         theme_mode not null default 'system',
  language      text not null default 'pt-BR',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.update_updated_at_column();

-- Cria o perfil automaticamente no primeiro login
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1), 'Usuário')
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- couples ----------
create table if not exists public.couples (
  id                      uuid primary key default gen_random_uuid(),
  user_a_id               uuid not null references public.profiles(id) on delete cascade,
  user_b_id               uuid references public.profiles(id) on delete cascade,
  invite_code             text not null unique,
  invite_code_expires_at  timestamptz default (now() + interval '7 days'),
  status                  couple_status not null default 'pending',
  paired_at               timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint couples_distinct_users check (user_b_id is null or user_a_id <> user_b_id),
  constraint couples_active_has_both check (status <> 'active' or user_b_id is not null)
);
-- Cada pessoa participa de no máximo um casal ativo
create unique index if not exists couples_one_active_a on public.couples(user_a_id) where status = 'active';
create unique index if not exists couples_one_active_b on public.couples(user_b_id) where status = 'active';
create index if not exists couples_user_b_idx on public.couples(user_b_id);
create trigger trg_couples_updated before update on public.couples
  for each row execute function public.update_updated_at_column();

-- Código de convite: 6 dígitos únicos entre convites pendentes
create or replace function public.generate_invite_code()
returns text language plpgsql as $$
declare c text;
begin
  loop
    c := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.couples where invite_code = c);
  end loop;
  return c;
end $$;

create or replace function public.set_invite_code()
returns trigger language plpgsql as $$
begin
  if new.invite_code is null or new.invite_code = '' then
    new.invite_code := public.generate_invite_code();
  end if;
  return new;
end $$;
-- (BEFORE INSERT roda antes da checagem NOT NULL, então o código é gerado a tempo)
drop trigger if exists trg_couples_invite on public.couples;
create trigger trg_couples_invite before insert on public.couples
  for each row execute function public.set_invite_code();

-- Cria ou reaproveita o convite pendente de quem chama
create or replace function public.create_invite()
returns public.couples language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.couples;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from couples where status = 'active' and (user_a_id = uid or user_b_id = uid)) then
    raise exception 'already_paired';
  end if;

  select * into c from couples
   where user_a_id = uid and status = 'pending' and invite_code_expires_at > now()
   order by created_at desc limit 1;
  if found then return c; end if;

  update couples set status = 'archived' where user_a_id = uid and status = 'pending';
  insert into couples (user_a_id) values (uid) returning * into c;
  return c;
end $$;

-- Aceita o convite: quem aceita ainda não é membro, por isso SECURITY DEFINER
create or replace function public.accept_invite(p_code text)
returns public.couples language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.couples;
begin
  if uid is null then raise exception 'not_authenticated'; end if;

  select * into c from couples
   where invite_code = p_code and status = 'pending'
     and (invite_code_expires_at is null or invite_code_expires_at > now())
   for update;
  if not found then raise exception 'invalid_invite'; end if;
  if c.user_a_id = uid then raise exception 'invalid_invite'; end if;
  if exists (select 1 from couples
              where status = 'active' and (user_a_id in (uid, c.user_a_id) or user_b_id in (uid, c.user_a_id))) then
    raise exception 'already_paired';
  end if;

  -- descarta convites pendentes que quem aceitou tinha criado
  update couples set status = 'archived' where user_a_id = uid and status = 'pending';

  update couples
     set user_b_id = uid, status = 'active', paired_at = now()
   where id = c.id
   returning * into c;
  return c;
end $$;

-- Funções auxiliares usadas por RLS (SECURITY DEFINER evita recursão de policies)
create or replace function public.is_couple_member(p_couple uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from couples
     where id = p_couple and (user_a_id = auth.uid() or user_b_id = auth.uid())
  );
$$;

create or replace function public.is_active_couple_member(p_couple uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from couples
     where id = p_couple and status = 'active' and (user_a_id = auth.uid() or user_b_id = auth.uid())
  );
$$;

create or replace function public.get_partner_id(p_user_id uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select case when user_a_id = p_user_id then user_b_id else user_a_id end
    from couples
   where status = 'active' and (user_a_id = p_user_id or user_b_id = p_user_id)
   limit 1;
$$;

-- ---------- mood_status ----------
create table if not exists public.mood_status (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  couple_id      uuid not null references public.couples(id) on delete cascade,
  emoji          text not null default '😊',
  message        text check (message is null or char_length(message) <= 100),
  drawing_data   text check (drawing_data is null or char_length(drawing_data) <= 800000),
  drawing_thumb  text check (drawing_thumb is null or char_length(drawing_thumb) <= 100000),
  mood_type      mood_type not null default 'emoji',
  sequence       bigint generated always as identity,
  created_at     timestamptz not null default now()
);
create index if not exists mood_status_couple_idx on public.mood_status(couple_id, created_at desc);
create index if not exists mood_status_user_idx on public.mood_status(user_id, created_at desc);

-- Último status do parceiro (usado no card "Meu Parceiro Agora")
create or replace function public.get_latest_partner_status(p_user_id uuid)
returns table (
  id uuid, emoji text, message text, drawing_data text, drawing_thumb text,
  mood_type mood_type, created_at timestamptz,
  partner_name text, partner_avatar_emoji text, partner_avatar_color text
) language sql stable security definer set search_path = public as $$
  select m.id, m.emoji, m.message, m.drawing_data, m.drawing_thumb, m.mood_type, m.created_at,
         p.display_name, p.avatar_emoji, p.avatar_color
    from mood_status m
    join profiles p on p.id = m.user_id
   where p_user_id = auth.uid()
     and m.user_id = get_partner_id(p_user_id)
     and m.couple_id = (select id from couples
                         where status = 'active' and (user_a_id = p_user_id or user_b_id = p_user_id) limit 1)
   order by m.created_at desc
   limit 1;
$$;

-- ---------- reactions ----------
create table if not exists public.reactions (
  id             uuid primary key default gen_random_uuid(),
  couple_id      uuid not null references public.couples(id) on delete cascade,
  from_user_id   uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  to_user_id     uuid not null references public.profiles(id) on delete cascade,
  reaction_type  reaction_type not null,
  created_at     timestamptz not null default now()
);
create index if not exists reactions_couple_idx on public.reactions(couple_id, created_at desc);

-- ---------- push_notifications (log) ----------
create table if not exists public.push_notifications (
  id            uuid primary key default gen_random_uuid(),
  couple_id     uuid not null references public.couples(id) on delete cascade,
  to_user_id    uuid not null references public.profiles(id) on delete cascade,
  title         text not null,
  body          text not null,
  data          jsonb,
  sent_at       timestamptz not null default now(),
  delivered_at  timestamptz,
  clicked_at    timestamptz
);

-- ============================================================
-- RLS
-- ============================================================
alter table public.profiles           enable row level security;
alter table public.couples            enable row level security;
alter table public.mood_status        enable row level security;
alter table public.reactions          enable row level security;
alter table public.push_notifications enable row level security;

-- profiles: o próprio usuário e o parceiro ativo
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = auth.uid() or id = public.get_partner_id(auth.uid()));
create policy "profiles_insert" on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete" on public.profiles for delete to authenticated
  using (id = auth.uid());

-- couples: membros leem; criar/aceitar convite é feito pelas RPCs; membros podem arquivar
create policy "couples_select" on public.couples for select to authenticated
  using (user_a_id = auth.uid() or user_b_id = auth.uid());
create policy "couples_update_member" on public.couples for update to authenticated
  using (user_a_id = auth.uid() or user_b_id = auth.uid())
  with check (user_a_id = auth.uid() or user_b_id = auth.uid());
-- (sem policy de INSERT/DELETE: use create_invite() / exclusão em cascata do perfil)
-- Membros só podem alterar `status` (ex.: arquivar o vínculo), nenhuma outra coluna
revoke update on public.couples from authenticated, anon;
grant update (status) on public.couples to authenticated;

-- mood_status: só em casal ativo, e só como autor
create policy "mood_select" on public.mood_status for select to authenticated
  using (public.is_couple_member(couple_id));
create policy "mood_insert" on public.mood_status for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_couple_member(couple_id));
create policy "mood_delete" on public.mood_status for delete to authenticated
  using (user_id = auth.uid());

-- reactions: remetente é o usuário; destino é o parceiro
create policy "reactions_select" on public.reactions for select to authenticated
  using (public.is_couple_member(couple_id));
create policy "reactions_insert" on public.reactions for insert to authenticated
  with check (
    from_user_id = auth.uid()
    and to_user_id = public.get_partner_id(auth.uid())
    and public.is_active_couple_member(couple_id)
  );

-- push_notifications: o destinatário lê/atualiza (entrega/clique); inserção é feita pela Edge Function (service role)
create policy "push_select" on public.push_notifications for select to authenticated
  using (to_user_id = auth.uid());
create policy "push_update" on public.push_notifications for update to authenticated
  using (to_user_id = auth.uid()) with check (to_user_id = auth.uid());

-- ============================================================
-- REALTIME
-- ============================================================
alter table public.couples replica identity full;  -- necessário para payload.old.status
alter publication supabase_realtime add table public.mood_status;
alter publication supabase_realtime add table public.reactions;
alter publication supabase_realtime add table public.couples;

-- ============================================================
-- STORAGE (desenhos em alta resolução - opcional)
-- Caminho: {couple_id}/{user_id}/arquivo.png
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mood-drawings', 'mood-drawings', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "drawings_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'mood-drawings'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_active_couple_member(((storage.foldername(name))[1])::uuid)
  );
create policy "drawings_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'mood-drawings' and (storage.foldername(name))[2] = auth.uid()::text);
-- Leitura pública por URL (bucket público, caminhos com UUID). Para privado: public=false + policy de select por membro.

-- ============================================================
-- PUSH: dispara a Edge Function `send-push` a cada novo status/reação.
-- Opção 1 (recomendada): Dashboard > Database > Webhooks > criar para
--   mood_status (INSERT) e reactions (INSERT) -> Edge Function `send-push`.
-- Opção 2: SQL abaixo (troque <PROJECT_REF> e use um secret próprio).
-- ============================================================
-- create extension if not exists pg_net;
-- create or replace function public.notify_send_push() returns trigger
-- language plpgsql security definer as $$
-- begin
--   perform net.http_post(
--     url := 'https://<PROJECT_REF>.supabase.co/functions/v1/send-push',
--     headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret','<WEBHOOK_SECRET>'),
--     body := jsonb_build_object('table', TG_TABLE_NAME, 'type', TG_OP, 'record', to_jsonb(new))
--   );
--   return new;
-- end $$;
-- create trigger trg_push_mood after insert on public.mood_status for each row execute function public.notify_send_push();
-- create trigger trg_push_reaction after insert on public.reactions for each row execute function public.notify_send_push();

-- ============================================================
-- Hardening: funções SECURITY DEFINER não devem ser chamáveis por anônimos
-- ============================================================
revoke execute on function public.create_invite() from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.get_partner_id(uuid) from public, anon;
revoke execute on function public.get_latest_partner_status(uuid) from public, anon;
revoke execute on function public.is_couple_member(uuid) from public, anon;
revoke execute on function public.is_active_couple_member(uuid) from public, anon;
grant execute on function public.create_invite() to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.get_partner_id(uuid) to authenticated;
grant execute on function public.get_latest_partner_status(uuid) to authenticated;
grant execute on function public.is_couple_member(uuid) to authenticated;
grant execute on function public.is_active_couple_member(uuid) to authenticated;
