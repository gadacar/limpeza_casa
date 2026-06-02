-- ==========================================================================
--  Limpeza da Casa — schema do banco
--  Cole TODO este conteúdo no Supabase > SQL Editor > New query > Run.
-- ==========================================================================

-- 1) Tabela de conclusões de limpeza por semana ---------------------------
create table if not exists public.conclusoes (
  semana       text        not null,   -- ex: '2026-W23'
  comodo       text        not null,   -- Sala / Cozinha / Banheiro
  concluido    boolean     not null default false,
  concluido_em timestamptz,
  primary key (semana, comodo)
);

-- 2) Tabela de advertências (louça suja) ----------------------------------
create table if not exists public.advertencias (
  id         bigint generated always as identity primary key,
  pessoa     text,
  descricao  text,
  foto_url   text,
  resolvido  boolean      not null default false,
  criado_em  timestamptz  not null default now()
);

-- 3) Segurança (RLS) -------------------------------------------------------
-- App de uso doméstico, sem login: liberamos leitura/escrita públicas
-- usando apenas a chave anon. (Os dados não são sensíveis.)
alter table public.conclusoes  enable row level security;
alter table public.advertencias enable row level security;

drop policy if exists "acesso_publico_conclusoes" on public.conclusoes;
create policy "acesso_publico_conclusoes" on public.conclusoes
  for all using (true) with check (true);

drop policy if exists "acesso_publico_advertencias" on public.advertencias;
create policy "acesso_publico_advertencias" on public.advertencias
  for all using (true) with check (true);

-- 4) Realtime (atualização ao vivo entre os celulares) --------------------
alter publication supabase_realtime add table public.conclusoes;
alter publication supabase_realtime add table public.advertencias;

-- 5) Bucket de fotos -------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos-louca', 'fotos-louca', true)
on conflict (id) do nothing;

-- Políticas do bucket: leitura pública + upload/exclusão via chave anon
drop policy if exists "fotos_leitura"  on storage.objects;
create policy "fotos_leitura" on storage.objects
  for select using (bucket_id = 'fotos-louca');

drop policy if exists "fotos_upload"   on storage.objects;
create policy "fotos_upload" on storage.objects
  for insert with check (bucket_id = 'fotos-louca');

drop policy if exists "fotos_excluir"  on storage.objects;
create policy "fotos_excluir" on storage.objects
  for delete using (bucket_id = 'fotos-louca');
