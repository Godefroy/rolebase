alter table "public"."meeting_recurring" alter column "scope" set default '{"members":[],"circles":[]}';

update "public"."meeting_recurring"
set "scope" = '{"members":[],"circles":[]}'
where json_typeof("scope") <> 'object';
