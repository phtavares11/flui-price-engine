-- FLUI — Fase B: schema do Supabase (login real + dados no servidor)
--
-- Como usar: no painel do Supabase, abra SQL Editor → New query, cole este
-- arquivo inteiro e clique em Run. Pode rodar de novo sem duplicar nada
-- (tudo é "if not exists" / "drop policy if exists" antes de criar).
--
-- Segurança: RLS ligado em todas as tabelas e grants explícitos, porque a
-- concessão automática de acesso à API foi desmarcada na criação do projeto.
-- A chave pública (anon/publishable) pode ficar no site: quem protege os
-- dados são estas regras. A chave secreta (service_role) nunca vai ao site.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles: um registro por conta, criado no cadastro
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  papel text check (papel in ('contratante', 'prestador')),
  consentimento_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- projects: estimativas salvas, vinculadas ao dono
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null default 'Meu projeto',
  entrada jsonb not null,
  resultado jsonb not null,
  modelo_versao text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists projects_user_id_criado_em_idx
  on public.projects (user_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- reports: relatos de preço real (privados: só o dono e a FLUI pelo painel)
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  preco_real numeric(12, 2) not null check (preco_real > 0),
  comentario text,
  entrada jsonb not null,
  resultado jsonb,
  modelo_versao text not null,
  criado_em timestamptz not null default now()
);
create index if not exists reports_user_id_criado_em_idx
  on public.reports (user_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- waitlist: lista de espera (visitante cadastra, ninguém lê pelo site)
-- ---------------------------------------------------------------------------
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  papel text not null check (papel in ('contratante', 'prestador')),
  consentimento_em timestamptz not null,
  criado_em timestamptz not null default now()
);
create unique index if not exists waitlist_email_lower_idx
  on public.waitlist (lower(email));

-- ---------------------------------------------------------------------------
-- atualizado_em automático
-- ---------------------------------------------------------------------------
create or replace function public.flui_set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

drop trigger if exists profiles_atualizado_em on public.profiles;
create trigger profiles_atualizado_em
  before update on public.profiles
  for each row execute function public.flui_set_atualizado_em();

drop trigger if exists projects_atualizado_em on public.projects;
create trigger projects_atualizado_em
  before update on public.projects
  for each row execute function public.flui_set_atualizado_em();

-- ---------------------------------------------------------------------------
-- Profile automático no cadastro: copia nome, papel e consentimento que o
-- site envia nos metadados do signUp. Se algo falhar aqui, o site também faz
-- upsert do profile após o login (cinto e suspensório).
-- ---------------------------------------------------------------------------
create or replace function public.flui_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, papel, consentimento_em)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'nome', ''),
    case
      when new.raw_user_meta_data ->> 'papel' in ('contratante', 'prestador')
        then new.raw_user_meta_data ->> 'papel'
      else null
    end,
    case
      when new.raw_user_meta_data ->> 'consentimento_em' is not null
        then (new.raw_user_meta_data ->> 'consentimento_em')::timestamptz
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.flui_handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS + grants explícitos
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.reports enable row level security;
alter table public.waitlist enable row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.projects from anon, authenticated;
revoke all on public.reports from anon, authenticated;
revoke all on public.waitlist from anon, authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
-- Waitlist: visitante e usuário logado só inserem. Ninguém lê pelo site;
-- a FLUI lê pelo painel do Supabase.
grant insert on public.waitlist to anon, authenticated;

-- profiles: cada pessoa só vê e edita o próprio
drop policy if exists "profiles: dono lê" on public.profiles;
create policy "profiles: dono lê" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "profiles: dono cria" on public.profiles;
create policy "profiles: dono cria" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "profiles: dono edita" on public.profiles;
create policy "profiles: dono edita" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles: dono apaga" on public.profiles;
create policy "profiles: dono apaga" on public.profiles
  for delete to authenticated using (auth.uid() = id);

-- projects: CRUD só do dono
drop policy if exists "projects: dono lê" on public.projects;
create policy "projects: dono lê" on public.projects
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "projects: dono cria" on public.projects;
create policy "projects: dono cria" on public.projects
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "projects: dono edita" on public.projects;
create policy "projects: dono edita" on public.projects
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "projects: dono apaga" on public.projects;
create policy "projects: dono apaga" on public.projects
  for delete to authenticated using (auth.uid() = user_id);

-- reports: privados — só o dono lê/edita/apaga; sem leitura pública
drop policy if exists "reports: dono lê" on public.reports;
create policy "reports: dono lê" on public.reports
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "reports: dono cria" on public.reports;
create policy "reports: dono cria" on public.reports
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "reports: dono edita" on public.reports;
create policy "reports: dono edita" on public.reports
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "reports: dono apaga" on public.reports;
create policy "reports: dono apaga" on public.reports
  for delete to authenticated using (auth.uid() = user_id);

-- waitlist: insert público com consentimento registrado; sem select
drop policy if exists "waitlist: cadastro público com consentimento" on public.waitlist;
create policy "waitlist: cadastro público com consentimento" on public.waitlist
  for insert to anon, authenticated
  with check (
    consentimento_em is not null
    and papel in ('contratante', 'prestador')
    and position('@' in email) > 1
  );

-- Contagem pública da lista de espera: só o número, nunca os e-mails.
create or replace function public.waitlist_count()
returns bigint
language sql
security definer
set search_path = public
as $$
  select count(*) from public.waitlist;
$$;
revoke all on function public.waitlist_count() from public;
grant execute on function public.waitlist_count() to anon, authenticated;
