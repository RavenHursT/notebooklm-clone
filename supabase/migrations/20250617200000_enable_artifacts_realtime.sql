alter table nlm.artifacts replica identity full;

alter publication supabase_realtime add table nlm.artifacts;
