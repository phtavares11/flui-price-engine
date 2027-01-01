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

-- ---------------------------------------------------------------------------
-- Unificação lista × conta (2027-01-01): mesmo conteúdo da migration
-- 20270101150000_unificacao_lista_conta.sql, para schema novo nascer completo.
-- ---------------------------------------------------------------------------
-- 1. No painel do Supabase do projeto flui-price-engine, abra
--    SQL Editor → New query.
-- 2. Cole este arquivo inteiro e clique em Run.
-- 3. Confira a mensagem de sucesso. O script é idempotente: pode rodar de
--    novo sem duplicar colunas, índices ou funções.
--
-- Segurança: nenhuma função aceita e-mail como parâmetro. O vínculo só
-- acontece para a conta autenticada e com e-mail confirmado. E-mails da
-- lista continuam invisíveis pelo site; o contador público devolve só o
-- número.

alter table public.waitlist
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists origem text not null default 'lista',
  add column if not exists atualizado_em timestamptz not null default now();

update public.waitlist
set origem = 'lista'
where origem is null or origem not in ('lista', 'cadastro', 'conta', 'logado');

update public.waitlist
set atualizado_em = criado_em
where atualizado_em is null;

alter table public.waitlist
  alter column origem set default 'lista',
  alter column origem set not null,
  alter column atualizado_em set default now(),
  alter column atualizado_em set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'waitlist_origem_check'
      and conrelid = 'public.waitlist'::regclass
  ) then
    alter table public.waitlist
      add constraint waitlist_origem_check
      check (origem in ('lista', 'cadastro', 'conta', 'logado'));
  end if;
end
$$;

create unique index if not exists waitlist_email_lower_idx
  on public.waitlist (lower(email));
create unique index if not exists waitlist_user_id_unique_idx
  on public.waitlist (user_id)
  where user_id is not null;
create index if not exists waitlist_user_id_idx
  on public.waitlist (user_id);

drop trigger if exists waitlist_atualizado_em on public.waitlist;
create trigger waitlist_atualizado_em
  before update on public.waitlist
  for each row execute function public.flui_set_atualizado_em();

-- Insert público continua existindo para o formulário da lista, mas não pode
-- forjar vínculo nem origem de conta/logado. Entradas vinculadas nascem só
-- pelas funções autenticadas abaixo.
revoke all on public.waitlist from anon, authenticated;
grant insert on public.waitlist to anon, authenticated;
drop policy if exists "waitlist: cadastro público com consentimento" on public.waitlist;
create policy "waitlist: cadastro público com consentimento" on public.waitlist
  for insert to anon, authenticated
  with check (
    user_id is null
    and origem = 'lista'
    and consentimento_em is not null
    and papel in ('contratante', 'prestador')
    and position('@' in email) > 1
  );

-- Sincroniza a identidade autenticada com a lista:
-- 1) se já há registro vinculado, devolve ele;
-- 2) se há registro sem vínculo com o mesmo e-mail confirmado, vincula;
-- 3) se o cadastro aceitou a lista nos metadados, conclui a entrada.
-- Sem e-mail confirmado, não vincula nem conclui opt-in.
create or replace function public.sincronizar_minha_waitlist()
returns table (
  email text,
  papel text,
  criado_em timestamptz,
  origem text,
  resultado text
)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_confirmado boolean;
  v_meta jsonb;
  v_papel text;
  v_consentimento timestamptz;
  v_row public.waitlist%rowtype;
begin
  if v_user_id is null then
    raise exception 'autenticacao_necessaria' using errcode = '42501';
  end if;

  select lower(u.email), u.email_confirmed_at is not null, coalesce(u.raw_user_meta_data, '{}'::jsonb)
    into v_email, v_confirmado, v_meta
  from auth.users u
  where u.id = v_user_id;

  if v_email is null or not v_confirmado then
    return;
  end if;

  select w.* into v_row
  from public.waitlist w
  where w.user_id = v_user_id
  limit 1;
  if found then
    return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'ja_vinculado'::text;
    return;
  end if;

  update public.waitlist w
  set user_id = v_user_id
  where lower(w.email) = v_email
    and w.user_id is null
  returning w.* into v_row;
  if found then
    return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'vinculado'::text;
    return;
  end if;

  if coalesce((v_meta ->> 'waitlist_optin')::boolean, false) then
    v_papel := case
      when v_meta ->> 'waitlist_papel' in ('contratante', 'prestador')
        then v_meta ->> 'waitlist_papel'
      when v_meta ->> 'papel' in ('contratante', 'prestador')
        then v_meta ->> 'papel'
      else 'contratante'
    end;
    begin
      v_consentimento := nullif(v_meta ->> 'waitlist_consentimento_em', '')::timestamptz;
    exception when others then
      v_consentimento := null;
    end;
    if v_consentimento is not null then
      insert into public.waitlist (email, papel, consentimento_em, user_id, origem)
      values (v_email, v_papel, v_consentimento, v_user_id, 'cadastro')
      on conflict do nothing
      returning * into v_row;
      if found then
        return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'criado'::text;
        return;
      end if;
      -- Corrida com outro cadastro: tenta vincular o registro recém-criado.
      update public.waitlist w
      set user_id = v_user_id
      where lower(w.email) = v_email and w.user_id is null
      returning w.* into v_row;
      if found then
        return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'vinculado'::text;
        return;
      end if;
    end if;
  end if;

  return;
end;
$$;

-- Nome explícito do desenho para o primeiro login confirmado.
create or replace function public.vincular_minha_waitlist()
returns table (email text, papel text, criado_em timestamptz, origem text, resultado text)
language sql
security definer
set search_path = public, auth
as $$
  select * from public.sincronizar_minha_waitlist();
$$;

create or replace function public.concluir_optin_cadastro()
returns table (email text, papel text, criado_em timestamptz, origem text, resultado text)
language sql
security definer
set search_path = public, auth
as $$
  select * from public.sincronizar_minha_waitlist();
$$;

-- Leitura estrita do próprio estado. Não sincroniza nem aceita e-mail.
create or replace function public.minha_waitlist()
returns table (email text, papel text, criado_em timestamptz, origem text, resultado text)
language sql
security definer
set search_path = public, auth
as $$
  select w.email, w.papel, w.criado_em, w.origem, 'ja_vinculado'::text
  from public.waitlist w
  where w.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.entrar_lista_logado(
  p_papel text,
  p_consentimento_em timestamptz,
  p_origem text default 'logado'
)
returns table (email text, papel text, criado_em timestamptz, origem text, resultado text)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_confirmado boolean;
  v_row public.waitlist%rowtype;
begin
  if v_user_id is null then
    raise exception 'autenticacao_necessaria' using errcode = '42501';
  end if;
  if p_papel not in ('contratante', 'prestador') or p_consentimento_em is null then
    raise exception 'consentimento_necessario' using errcode = '22023';
  end if;
  if p_origem not in ('conta', 'logado', 'cadastro') then
    p_origem := 'logado';
  end if;

  select lower(u.email), u.email_confirmed_at is not null
    into v_email, v_confirmado
  from auth.users u
  where u.id = v_user_id;
  if v_email is null or not v_confirmado then
    raise exception 'email_nao_confirmado' using errcode = '42501';
  end if;

  select w.* into v_row from public.waitlist w where w.user_id = v_user_id limit 1;
  if found then
    return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'ja_vinculado'::text;
    return;
  end if;

  insert into public.waitlist (email, papel, consentimento_em, user_id, origem)
  values (v_email, p_papel, p_consentimento_em, v_user_id, p_origem)
  on conflict do nothing
  returning * into v_row;
  if found then
    return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'criado'::text;
    return;
  end if;

  update public.waitlist w
  set user_id = v_user_id
  where lower(w.email) = v_email and w.user_id is null
  returning w.* into v_row;
  if found then
    return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'vinculado'::text;
    return;
  end if;

  -- Registro do mesmo e-mail vinculado a outra conta: não rouba nem revela.
  return query select v_email, p_papel, null::timestamptz, p_origem, 'conflito'::text;
end;
$$;

create or replace function public.trocar_papel_lista(p_papel text)
returns table (email text, papel text, criado_em timestamptz, origem text, resultado text)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_row public.waitlist%rowtype;
begin
  if auth.uid() is null then
    raise exception 'autenticacao_necessaria' using errcode = '42501';
  end if;
  if p_papel not in ('contratante', 'prestador') then
    raise exception 'papel_invalido' using errcode = '22023';
  end if;
  update public.waitlist w
  set papel = p_papel
  where w.user_id = auth.uid()
  returning w.* into v_row;
  if not found then
    return;
  end if;
  return query select v_row.email, v_row.papel, v_row.criado_em, v_row.origem, 'atualizado'::text;
end;
$$;

-- Sair apaga a linha vinculada. Não guarda e-mail revogado.
create or replace function public.sair_da_lista()
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_apagadas integer;
begin
  if auth.uid() is null then
    raise exception 'autenticacao_necessaria' using errcode = '42501';
  end if;
  delete from public.waitlist where user_id = auth.uid();
  get diagnostics v_apagadas = row_count;
  return v_apagadas > 0;
end;
$$;

revoke all on function public.sincronizar_minha_waitlist() from public, anon;
revoke all on function public.vincular_minha_waitlist() from public, anon;
revoke all on function public.concluir_optin_cadastro() from public, anon;
revoke all on function public.minha_waitlist() from public, anon;
revoke all on function public.entrar_lista_logado(text, timestamptz, text) from public, anon;
revoke all on function public.trocar_papel_lista(text) from public, anon;
revoke all on function public.sair_da_lista() from public, anon;

grant execute on function public.sincronizar_minha_waitlist() to authenticated;
grant execute on function public.vincular_minha_waitlist() to authenticated;
grant execute on function public.concluir_optin_cadastro() to authenticated;
grant execute on function public.minha_waitlist() to authenticated;
grant execute on function public.entrar_lista_logado(text, timestamptz, text) to authenticated;
grant execute on function public.trocar_papel_lista(text) to authenticated;
grant execute on function public.sair_da_lista() to authenticated;

-- Contador continua só número; vínculo não cria linha, sair diminui.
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
