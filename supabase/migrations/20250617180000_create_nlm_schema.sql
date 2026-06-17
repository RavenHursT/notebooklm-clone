create extension if not exists vector with schema extensions;

create schema if not exists nlm;

grant usage on schema nlm to postgres, anon, authenticated, service_role;
grant all on schema nlm to postgres, service_role;
grant usage on schema nlm to anon, authenticated;

create type nlm.document_status as enum (
  'pending',
  'processing',
  'ready',
  'failed'
);

create type nlm.artifact_type as enum (
  'summary',
  'mindmap',
  'quiz',
  'flashcards',
  'report'
);

create type nlm.job_status as enum (
  'pending',
  'processing',
  'ready',
  'failed'
);

create table nlm.notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table nlm.documents (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references nlm.notebooks (id) on delete cascade,
  name text not null,
  mime_type text not null,
  storage_path text not null,
  status nlm.document_status not null default 'pending',
  summary text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table nlm.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references nlm.documents (id) on delete cascade,
  content text not null,
  embedding extensions.vector (2048),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table nlm.chat_threads (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references nlm.notebooks (id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now()
);

create table nlm.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references nlm.chat_threads (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table nlm.artifacts (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references nlm.notebooks (id) on delete cascade,
  type nlm.artifact_type not null,
  status nlm.job_status not null default 'pending',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index notebooks_user_id_idx on nlm.notebooks (user_id);
create index documents_notebook_id_idx on nlm.documents (notebook_id);
create index document_chunks_document_id_idx on nlm.document_chunks (document_id);
create index chat_threads_notebook_id_idx on nlm.chat_threads (notebook_id);
create index chat_messages_thread_id_idx on nlm.chat_messages (thread_id);
create index artifacts_notebook_id_idx on nlm.artifacts (notebook_id);

grant select, insert, update, delete on all tables in schema nlm to anon, authenticated, service_role;
grant usage, select on all sequences in schema nlm to anon, authenticated, service_role;

alter table nlm.notebooks enable row level security;
alter table nlm.documents enable row level security;
alter table nlm.document_chunks enable row level security;
alter table nlm.chat_threads enable row level security;
alter table nlm.chat_messages enable row level security;
alter table nlm.artifacts enable row level security;

create policy notebooks_select_own on nlm.notebooks
  for select to authenticated
  using (user_id = auth.uid());

create policy notebooks_insert_own on nlm.notebooks
  for insert to authenticated
  with check (user_id = auth.uid());

create policy notebooks_update_own on nlm.notebooks
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy notebooks_delete_own on nlm.notebooks
  for delete to authenticated
  using (user_id = auth.uid());

create policy documents_all_own on nlm.documents
  for all to authenticated
  using (
    exists (
      select 1
      from nlm.notebooks n
      where n.id = documents.notebook_id
        and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from nlm.notebooks n
      where n.id = documents.notebook_id
        and n.user_id = auth.uid()
    )
  );

create policy document_chunks_all_own on nlm.document_chunks
  for all to authenticated
  using (
    exists (
      select 1
      from nlm.documents d
      join nlm.notebooks n on n.id = d.notebook_id
      where d.id = document_chunks.document_id
        and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from nlm.documents d
      join nlm.notebooks n on n.id = d.notebook_id
      where d.id = document_chunks.document_id
        and n.user_id = auth.uid()
    )
  );

create policy chat_threads_all_own on nlm.chat_threads
  for all to authenticated
  using (
    exists (
      select 1
      from nlm.notebooks n
      where n.id = chat_threads.notebook_id
        and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from nlm.notebooks n
      where n.id = chat_threads.notebook_id
        and n.user_id = auth.uid()
    )
  );

create policy chat_messages_all_own on nlm.chat_messages
  for all to authenticated
  using (
    exists (
      select 1
      from nlm.chat_threads t
      join nlm.notebooks n on n.id = t.notebook_id
      where t.id = chat_messages.thread_id
        and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from nlm.chat_threads t
      join nlm.notebooks n on n.id = t.notebook_id
      where t.id = chat_messages.thread_id
        and n.user_id = auth.uid()
    )
  );

create policy artifacts_all_own on nlm.artifacts
  for all to authenticated
  using (
    exists (
      select 1
      from nlm.notebooks n
      where n.id = artifacts.notebook_id
        and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from nlm.notebooks n
      where n.id = artifacts.notebook_id
        and n.user_id = auth.uid()
    )
  );

create or replace function nlm.match_document_chunks(
  query_embedding extensions.vector(2048),
  p_notebook_id uuid,
  match_count int default 5,
  match_threshold float default 0.0
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  metadata jsonb,
  document_name text,
  similarity float
)
language sql
stable
security invoker
set search_path = nlm, extensions, public
as $$
  select
    dc.id,
    dc.document_id,
    dc.content,
    dc.metadata,
    d.name as document_name,
    1 - (dc.embedding <=> query_embedding) as similarity
  from nlm.document_chunks dc
  join nlm.documents d on d.id = dc.document_id
  where d.notebook_id = p_notebook_id
    and dc.embedding is not null
    and 1 - (dc.embedding <=> query_embedding) > match_threshold
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;

grant execute on function nlm.match_document_chunks(
  extensions.vector,
  uuid,
  int,
  float
) to authenticated, service_role;

insert into storage.buckets (id, name, public)
values ('nlm-documents', 'nlm-documents', false)
on conflict (id) do nothing;

create policy nlm_documents_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'nlm-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy nlm_documents_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'nlm-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy nlm_documents_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'nlm-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'nlm-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy nlm_documents_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'nlm-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

alter role authenticator set pgrst.db_schemas = 'public, storage, graphql_public, nlm';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
