-- Two private tenants and their members.
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.organizations (id,ref,name,kind,is_demo) values ('10000000-0000-0000-0000-00000000000a','org-ta','Tenant A','employer',false),('10000000-0000-0000-0000-00000000000b','org-tb','Tenant B','institution',false);
insert into public.organization_memberships (organization_id,user_id,role) values ('10000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000a','employer_rep'),('10000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000b','institution_admin'),('10000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000c','auditor');
insert into public.employers (id,ref,organization_id,industry_id,name,division,size_band,description) select '20000000-0000-0000-0000-00000000000a','emp-ta','10000000-0000-0000-0000-00000000000a',id,'Private A','Dhaka','1','x' from public.industries limit 1;
insert into public.job_signals (id,ref,organization_id,employer_id,occupation_id,source_id,division,signal_type,vacancies,observed_on) select '30000000-0000-0000-0000-00000000000a','js-ta','10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-00000000000a',o.id,s.id,'Dhaka','vacancy_posting',1,'2026-01-01' from public.occupations o, public.data_sources s limit 1;
insert into public.institutions (id,ref,organization_id,name,type,division) values ('40000000-0000-0000-0000-00000000000b','inst-tb','10000000-0000-0000-0000-00000000000b','Private B','College','Dhaka');
insert into private.server_tokens values ('audit', encode(sha256('right-token'::bytea),'hex'));

create function pg_temp.report(ok boolean, name text) returns text language sql as $$ select case when ok then 'PASS|' else 'FAIL|' end || name $$;
create function pg_temp.denied(q text) returns boolean language plpgsql as $$ declare n int; begin execute q; get diagnostics n = row_count; return n = 0; exception when insufficient_privilege then return true; end $$;
grant usage on schema public to anon, authenticated;

select pg_temp.report((select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relkind='r'), 'Row level security is on for every table');
select pg_temp.report((select count(*)>=25 from pg_tables where schemaname='public'), 'All required tables exist');

set role anon;
select pg_temp.report((select count(*) from public.employers)=8, 'Anonymous visitors see demonstration employers only');
select pg_temp.report((select count(*) from public.institutions)=6, 'Anonymous visitors cannot see a private institution');
select pg_temp.report(pg_temp.denied('delete from public.employer_requirements'), 'Anonymous visitors cannot delete records');
select pg_temp.report(pg_temp.denied('update public.programs set name=''x'''), 'Anonymous visitors cannot change records');
select pg_temp.report(pg_temp.denied('select * from public.audit_events'), 'Anonymous visitors cannot read the change log');
select pg_temp.report(pg_temp.denied('select * from public.organization_memberships'), 'Anonymous visitors cannot read memberships');
select pg_temp.report(pg_temp.denied('select * from private.server_tokens'), 'Server token hashes are not readable');
select pg_temp.report(pg_temp.denied($$select public.record_demo_run('wrong-token','{}')$$), 'AI run writes need the server token');
select pg_temp.report(public.record_demo_run('right-token', '{"id":"50000000-0000-0000-0000-000000000001","agent":"career","provider":"deterministic","isFallback":true,"confidence":0.5}'), 'AI run writes succeed with the server token');
select pg_temp.report(pg_temp.denied('delete from public.ai_evaluations'), 'AI run records cannot be deleted by visitors');
reset role;

set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select pg_temp.report((select count(*) from public.employers)=9 and (select count(*) from public.institutions)=6, 'A member of tenant A sees tenant A but not tenant B');
insert into public.employer_requirements (organization_id,employer_id,occupation_id,skill_id,job_signal_id,source_id,original_text,required_level,necessity,observed_on) select '10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-00000000000a',o.id,s.id,'30000000-0000-0000-0000-00000000000a',d.id,'Python scripting',3,'mandatory','2026-01-01' from public.occupations o, public.skills s, public.data_sources d limit 1;
select pg_temp.report((select count(*) from public.employer_requirements where organization_id='10000000-0000-0000-0000-00000000000a')=1, 'An employer representative can add a requirement for their own tenant');
select pg_temp.report(pg_temp.denied('delete from public.employer_requirements where organization_id <> ''10000000-0000-0000-0000-00000000000a'''), 'An employer representative cannot delete demonstration records');
select pg_temp.report(pg_temp.denied('insert into public.institutions (ref,organization_id,name,type,division) values (''x'',''10000000-0000-0000-0000-00000000000b'',''x'',''x'',''Dhaka'')'), 'Writing into another tenant is refused');
select pg_temp.report(pg_temp.denied('insert into public.organization_memberships (organization_id,user_id,role) values (''10000000-0000-0000-0000-00000000000b'',''00000000-0000-0000-0000-00000000000a'',''platform_admin'')'), 'A user cannot grant themselves a role');
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
select pg_temp.report((select count(*) from public.institutions)=7 and pg_temp.denied('update public.institutions set name=''x'' where ref=''inst-tb'''), 'An auditor can read their tenant but cannot change it');
reset role;
select pg_temp.report((select count(*)=1 from public.audit_events where table_name='employer_requirements' and action='insert'), 'The change was written to the audit trail');
