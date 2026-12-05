-- Versão de portfólio: junta a migration original da biblioteca de guias com a
-- correção do regex do UUID (o último bloco do UUID tem 12 hexadecimais).
-- Depende de public.profiles, public.is_admin() e public.tem_acesso(text[]),
-- que NÃO estão incluídos neste repositório de vitrine.

-- Biblioteca interna de guias em PDF (tela /guias).
-- Só aditiva: cria a tabela public.guias e o bucket privado "guias".
-- Não altera tabelas, funções, policies nem buckets existentes.
-- Idempotente (if not exists / drop policy if exists / on conflict).
--
-- Acesso:
--   Leitura da tabela e do arquivo: usuário autenticado com a chave de página
--   "guias" (admin passa em tem_acesso). Membro sem a chave não vê linha nem
--   arquivo. Anon não tem grant e as policies são TO authenticated.
--   Quem não é admin só lê guias com ativo = true.
--   Escrita (insert/update/delete) e upload no Storage: só admin, via
--   public.is_admin() (SECURITY DEFINER + row_security off), para não
--   reentrar nas policies de profiles.
--
-- Nada disto entra no link público do cliente (/view/:token, get_shared_kickoff).

create table if not exists public.guias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  slug text not null,
  categoria text not null,
  descricao text not null default '',
  arquivo_path text not null,
  mime text not null default 'application/pdf',
  tamanho_bytes bigint,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint guias_titulo_nao_vazio check (length(btrim(titulo)) > 0),
  constraint guias_slug_nao_vazio check (length(btrim(slug)) > 0),
  constraint guias_categoria_nao_vazia check (length(btrim(categoria)) > 0),
  constraint guias_mime_pdf check (mime = 'application/pdf'),
  constraint guias_tamanho_ok check (
    tamanho_bytes is null or (tamanho_bytes > 0 and tamanho_bytes <= 10485760)
  ),
  constraint guias_arquivo_path_ok check (
    arquivo_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9._-]+\.pdf$'
  )
);

create unique index if not exists guias_slug_unique on public.guias (slug);
create index if not exists guias_categoria_idx on public.guias (categoria);
create index if not exists guias_ativo_idx on public.guias (ativo);

comment on table public.guias is
  'Biblioteca interna de guias em PDF. Leitura: chave de página guias. Escrita: admin. Arquivos no bucket privado guias, servidos por signed URL.';

comment on column public.guias.arquivo_path is
  'Caminho no bucket guias, no formato {uuid}/{arquivo}.pdf (uuid = id da linha).';

comment on column public.guias.ativo is
  'false = desativado (some da lista de quem não é admin; o arquivo deixa de ser legível por membro).';

alter table public.guias enable row level security;
alter table public.guias force row level security;

revoke all on table public.guias from public, anon;
grant select, insert, update, delete on table public.guias to authenticated;

-- Leitura: tem a chave "guias" (ou é admin). Membro só vê ativos.
drop policy if exists guias_select on public.guias;
create policy guias_select
  on public.guias
  for select
  to authenticated
  using (
    public.tem_acesso(array['guias']::text[])
    and (ativo = true or public.is_admin())
  );

-- Escrita só admin. UPDATE com USING e WITH CHECK (não reassignar fora do admin).
drop policy if exists guias_insert on public.guias;
create policy guias_insert
  on public.guias
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists guias_update on public.guias;
create policy guias_update
  on public.guias
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists guias_delete on public.guias;
create policy guias_delete
  on public.guias
  for delete
  to authenticated
  using (public.is_admin());

-- Arquivo no Storage: membro com a chave só lê se o guia estiver ativo.
-- Admin lê qualquer arquivo do bucket (pré-visualização no upload, desativados).
create or replace function public.pode_ler_arquivo_guia(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select
    public.is_admin()
    or (
      public.tem_acesso(array['guias']::text[])
      and exists (
        select 1
        from public.guias g
        where g.arquivo_path = p_name
          and g.ativo = true
      )
    );
$$;

revoke all on function public.pode_ler_arquivo_guia(text) from public, anon;
grant execute on function public.pode_ler_arquivo_guia(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'guias',
  'guias',
  false,
  10485760,
  array['application/pdf']::text[]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists guias_storage_select on storage.objects;
create policy guias_storage_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'guias'
    and public.pode_ler_arquivo_guia(name)
  );

drop policy if exists guias_storage_insert on storage.objects;
create policy guias_storage_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'guias'
    and public.is_admin()
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9._-]+\.pdf$'
  );

-- Upsert de arquivo exige SELECT + INSERT + UPDATE.
drop policy if exists guias_storage_update on storage.objects;
create policy guias_storage_update
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'guias' and public.is_admin())
  with check (
    bucket_id = 'guias'
    and public.is_admin()
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9._-]+\.pdf$'
  );

drop policy if exists guias_storage_delete on storage.objects;
create policy guias_storage_delete
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'guias' and public.is_admin());
