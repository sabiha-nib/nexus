-- Tenant isolation. Every table has RLS on. The default is no access.
create function private.is_demo_org(org uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.organizations o where o.id = org and o.is_demo) $$;
create function private.is_platform_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.organization_memberships m where m.user_id = (select auth.uid()) and m.role = 'platform_admin') $$;
create function private.has_role(org uuid, roles public.member_role[]) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.organization_memberships m where m.organization_id = org and m.user_id = (select auth.uid()) and m.role = any(roles)) $$;
create function private.owns_graduate(grad uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.graduate_profiles g where g.id = grad and g.user_id = (select auth.uid())) $$;
revoke all on all functions in schema private from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_demo_org(uuid), private.is_platform_admin(), private.has_role(uuid, public.member_role[]), private.owns_graduate(uuid) to anon, authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;

  -- Shared reference data: readable by everyone, changed by platform administrators only.
  foreach t in array array['data_sources','industries','occupations','skills','skill_relationships','career_pathways','learning_recommendations'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "reference read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "platform insert" on public.%I for insert to authenticated with check ((select private.is_platform_admin()))', t);
    execute format('create policy "platform update" on public.%I for update to authenticated using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()))', t);
    execute format('create policy "platform delete" on public.%I for delete to authenticated using ((select private.is_platform_admin()))', t);
  end loop;

  -- Organisation-owned records. Demonstration tenants are world-readable; every other tenant needs a membership.
  foreach t in array array['institutions','employers','job_signals','employer_requirements','programs','courses','learning_outcomes','curriculum_skill_mappings','intervention_plans','assessments'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "tenant read" on public.%I for select to anon, authenticated using (private.is_demo_org(organization_id) or private.has_role(organization_id, array[''platform_admin'',''institution_admin'',''institution_analyst'',''educator'',''employer_rep'',''auditor'']::public.member_role[]))', t);
  end loop;
  foreach t in array array['institutions','programs','courses','learning_outcomes','curriculum_skill_mappings','intervention_plans','assessments'] loop
    execute format('create policy "tenant insert" on public.%I for insert to authenticated with check (private.has_role(organization_id, array[''institution_admin'',''educator'']::public.member_role[]))', t);
    execute format('create policy "tenant update" on public.%I for update to authenticated using (private.has_role(organization_id, array[''institution_admin'',''educator'']::public.member_role[])) with check (private.has_role(organization_id, array[''institution_admin'',''educator'']::public.member_role[]))', t);
    execute format('create policy "tenant delete" on public.%I for delete to authenticated using (private.has_role(organization_id, array[''institution_admin'']::public.member_role[]))', t);
  end loop;
  foreach t in array array['employers','job_signals','employer_requirements'] loop
    execute format('create policy "tenant insert" on public.%I for insert to authenticated with check (private.has_role(organization_id, array[''employer_rep'']::public.member_role[]))', t);
    execute format('create policy "tenant update" on public.%I for update to authenticated using (private.has_role(organization_id, array[''employer_rep'']::public.member_role[])) with check (private.has_role(organization_id, array[''employer_rep'']::public.member_role[]))', t);
    execute format('create policy "tenant delete" on public.%I for delete to authenticated using (private.has_role(organization_id, array[''employer_rep'']::public.member_role[]))', t);
  end loop;

  -- Graduate records: institution staff only. Employers never see them.
  foreach t in array array['graduate_cohorts','graduate_profiles','graduate_skill_evidence','graduate_outcomes'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "graduate staff read" on public.%I for select to anon, authenticated using (private.is_demo_org(organization_id) or private.has_role(organization_id, array[''institution_admin'',''institution_analyst'']::public.member_role[]))', t);
    execute format('create policy "graduate staff insert" on public.%I for insert to authenticated with check (private.has_role(organization_id, array[''institution_admin'']::public.member_role[]))', t);
    execute format('create policy "graduate staff update" on public.%I for update to authenticated using (private.has_role(organization_id, array[''institution_admin'']::public.member_role[])) with check (private.has_role(organization_id, array[''institution_admin'']::public.member_role[]))', t);
    execute format('create policy "graduate staff delete" on public.%I for delete to authenticated using (private.has_role(organization_id, array[''institution_admin'']::public.member_role[]))', t);
  end loop;
end $$;
-- A graduate can read their own record.
create policy "own profile read" on public.graduate_profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "own evidence read" on public.graduate_skill_evidence for select to authenticated using (private.owns_graduate(graduate_id));
create policy "own outcome read" on public.graduate_outcomes for select to authenticated using (private.owns_graduate(graduate_id));

grant select on public.organizations, public.ai_evaluations to anon;
create policy "org read" on public.organizations for select to anon, authenticated using (is_demo or private.has_role(id, enum_range(null::public.member_role)));
create policy "own user read" on public.users for select to authenticated using (id = (select auth.uid()));
create policy "own membership read" on public.organization_memberships for select to authenticated using (user_id = (select auth.uid()));
create policy "audit read" on public.audit_events for select to authenticated using (private.has_role(organization_id, array['platform_admin','institution_admin','auditor']::public.member_role[]));
create policy "evaluation read" on public.ai_evaluations for select to anon, authenticated using (private.is_demo_org(organization_id) or private.has_role(organization_id, array['platform_admin','institution_admin','auditor']::public.member_role[]));
-- No insert, update or delete grant exists on audit_events or ai_evaluations: they are append-only through the functions below.

-- Rows must stay inside one tenant: a requirement cannot attach itself to another organisation's employer.
create function private.check_requirement_tenant() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.employers e where e.id = new.employer_id and e.organization_id = new.organization_id)
  or not exists (select 1 from public.job_signals j where j.id = new.job_signal_id and j.organization_id = new.organization_id) then
    raise exception 'Record references another organisation' using errcode = '42501';
  end if; return new;
end $$;
create trigger requirement_tenant before insert or update on public.employer_requirements for each row execute function private.check_requirement_tenant();

-- Audit trail. Stores who, what and which record. Never the changed values.
create function private.write_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare rec jsonb := to_jsonb(coalesce(new, old));
begin
  if (select auth.uid()) is not null then
    insert into public.audit_events (organization_id, actor_id, action, table_name, record_ref)
    values ((rec->>'organization_id')::uuid, (select auth.uid()), lower(tg_op), tg_table_name, rec->>'ref');
  end if; return coalesce(new, old);
end $$;
create function private.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['institutions','employers','job_signals','employer_requirements','programs','courses','learning_outcomes','curriculum_skill_mappings','intervention_plans','assessments','graduate_cohorts','graduate_profiles','graduate_skill_evidence','graduate_outcomes'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function private.write_audit()', t);
  end loop;
  for t in select table_name from information_schema.columns where table_schema = 'public' and column_name = 'updated_at' loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t);
  end loop;
end $$;

-- Demonstration AI runs are written by the server only. The caller proves itself with a token whose hash is held here.
create table private.server_tokens (name text primary key, token_sha256 text not null);
create function public.record_demo_run(token text, payload jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare demo uuid;
begin
  if not exists (select 1 from private.server_tokens s where s.name = 'audit' and s.token_sha256 = encode(sha256(convert_to(token, 'UTF8')), 'hex')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select id into demo from public.organizations where ref = 'org-platform' and is_demo;
  insert into public.ai_evaluations (id, organization_id, agent, provider, is_fallback, confidence, run)
  values ((payload->>'id')::uuid, demo, payload->>'agent', payload->>'provider', (payload->>'isFallback')::boolean, (payload->>'confidence')::numeric, payload);
  -- Retention: the public demonstration keeps its newest 500 runs.
  delete from public.ai_evaluations where organization_id = demo and id in (select id from public.ai_evaluations where organization_id = demo order by created_at desc offset 500);
  return true;
end $$;
revoke all on function public.record_demo_run(text, jsonb) from public, authenticated;
grant execute on function public.record_demo_run(text, jsonb) to anon;
alter default privileges in schema private revoke execute on functions from public;
