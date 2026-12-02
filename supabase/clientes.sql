-- Doces da Chrys: tabelas do cadastro de clientes/cupons e das campanhas.
-- Rode no Supabase: painel do projeto > SQL Editor > New query > colar tudo > Run.
-- Pode rodar mais de uma vez; não apaga dados.

create table if not exists public.leads (
  token        text primary key,
  codigo       text not null,
  email        text not null,
  whatsapp_key text not null,
  cpf_hash     text,
  criado_em    timestamptz not null default now(),
  optout       boolean not null default false,
  dados        jsonb not null
);

-- Impedem cadastro repetido e código de cupom repetido.
create unique index if not exists leads_codigo_key   on public.leads (codigo);
create unique index if not exists leads_email_key    on public.leads (email);
create unique index if not exists leads_whatsapp_key on public.leads (whatsapp_key);
create unique index if not exists leads_cpf_key      on public.leads (cpf_hash);

create table if not exists public.campanhas (
  id        text primary key,
  criado_em timestamptz not null default now(),
  dados     jsonb not null
);

-- Segurança: sem políticas, só o servidor (chave service_role) acessa.
alter table public.leads     enable row level security;
alter table public.campanhas enable row level security;

-- Faz a API do Supabase enxergar as tabelas na hora.
notify pgrst, 'reload schema';
