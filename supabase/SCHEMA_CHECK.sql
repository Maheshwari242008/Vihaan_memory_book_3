-- NON-DESTRUCTIVE schema inspection only. Run in Supabase SQL Editor.
-- This does not create, alter, rename, or delete anything.
select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in ('allowed_creators','monthly_chapters','photos','website_settings','birthday_settings')
order by table_name, ordinal_position;

select routine_name, routine_type
from information_schema.routines
where specific_schema = 'public' and routine_name = 'is_creator';

select publication_name, table_name
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename in ('monthly_chapters','photos')
order by table_name;
