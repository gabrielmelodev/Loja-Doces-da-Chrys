-- Rode no Supabase: SQL Editor > New query > Run
create table if not exists catalogo (
  id int primary key,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

create table if not exists pedidos (
  token text primary key,
  codigo text not null,
  status text not null default 'novo',
  criado_em timestamptz not null default now(),
  dados jsonb not null
);
create index if not exists pedidos_criado_em_idx on pedidos (criado_em desc);

-- Sem políticas = ninguém acessa pelo navegador (anon). Só o servidor, com a service_role key.
alter table catalogo enable row level security;
alter table pedidos enable row level security;

-- Bucket público para as fotos dos produtos
insert into storage.buckets (id, name, public) values ('produtos', 'produtos', true)
on conflict (id) do nothing;

-- Painel de uso do admin (rode também se você já tinha rodado o arquivo antes)
create or replace function public.uso_supabase() returns json
language sql security definer set search_path = public, storage as $$
  select json_build_object(
    'banco_bytes', pg_database_size(current_database()),
    'storage_bytes', coalesce((select sum((metadata->>'size')::bigint) from storage.objects), 0),
    'storage_arquivos', (select count(*) from storage.objects),
    'pedidos', (select count(*) from public.pedidos)
  );
$$;
revoke all on function public.uso_supabase() from public, anon, authenticated;
grant execute on function public.uso_supabase() to service_role;

-- ============================================================
-- Clientes do cadastro de boas-vindas, cupons e campanhas de ofertas
-- (rode este trecho no SQL Editor; é seguro rodar mais de uma vez)
-- ============================================================
create table if not exists leads (
  token text primary key,
  codigo text not null,
  email text not null,
  whatsapp_key text not null,
  cpf_hash text,
  criado_em timestamptz not null default now(),
  optout boolean not null default false,
  dados jsonb not null
);
-- Garante, no próprio banco, que o mesmo e-mail / celular / CPF não ganhe dois cupons (mesmo com cliques simultâneos).
create unique index if not exists leads_codigo_key on leads (codigo);
create unique index if not exists leads_email_key on leads (email);
create unique index if not exists leads_whatsapp_key on leads (whatsapp_key);
create unique index if not exists leads_cpf_hash_key on leads (cpf_hash) where cpf_hash is not null;
create index if not exists leads_criado_em_idx on leads (criado_em desc);

create table if not exists campanhas (
  id text primary key,
  criado_em timestamptz not null default now(),
  dados jsonb not null
);

-- Sem políticas = ninguém acessa pelo navegador (anon). Só o servidor, com a service_role key.
alter table leads enable row level security;
alter table campanhas enable row level security;
