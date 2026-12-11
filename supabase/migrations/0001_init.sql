-- Multi-tenant core: org -> projects -> prompts -> runs (one answer per prompt x engine x day).

create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan text not null default 'trial',
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create table org_members (
  org_id uuid not null references orgs on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  primary key (org_id, user_id)
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs on delete cascade,
  name text not null,
  brand text not null,
  domain text not null,
  aliases text[] not null default '{}',
  country text not null default 'US',
  created_at timestamptz not null default now()
);

create table competitors (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects on delete cascade,
  name text not null,
  domain text,
  aliases text[] not null default '{}'
);

create table prompts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects on delete cascade,
  text text not null,
  topic text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects on delete cascade,
  prompt_id uuid not null references prompts on delete cascade,
  engine text not null,
  model text,
  answer text,
  error text,
  created_at timestamptz not null default now()
);
create index runs_project_created on runs (project_id, created_at desc);

-- One row per tracked brand (own or competitor) found in an answer.
create table mentions (
  run_id uuid not null references runs on delete cascade,
  brand text not null,
  is_own boolean not null,
  position int not null,          -- 1 = first brand named in the answer
  sentiment int,                  -- 0-100, null until scored
  primary key (run_id, brand)
);

create table citations (
  run_id uuid not null references runs on delete cascade,
  url text not null,
  domain text not null,
  primary key (run_id, url)
);
create index citations_domain on citations (domain);

-- Row-level security: a user sees only rows of orgs they belong to.
create function is_org_member(o uuid) returns boolean
  language sql security definer stable set search_path = public
  as $$ select exists (select 1 from org_members where org_id = o and user_id = auth.uid()) $$;

create function project_org(p uuid) returns uuid
  language sql security definer stable set search_path = public
  as $$ select org_id from projects where id = p $$;

alter table orgs enable row level security;
alter table org_members enable row level security;
alter table projects enable row level security;
alter table competitors enable row level security;
alter table prompts enable row level security;
alter table runs enable row level security;
alter table mentions enable row level security;
alter table citations enable row level security;

create policy member_read on orgs for select using (is_org_member(id));
create policy member_read on org_members for select using (is_org_member(org_id));
create policy member_all on projects for all using (is_org_member(org_id)) with check (is_org_member(org_id));
create policy member_all on competitors for all using (is_org_member(project_org(project_id))) with check (is_org_member(project_org(project_id)));
create policy member_all on prompts for all using (is_org_member(project_org(project_id))) with check (is_org_member(project_org(project_id)));
-- Runs, mentions and citations are written only by the worker (service role), read by members.
create policy member_read on runs for select using (is_org_member(project_org(project_id)));
create policy member_read on mentions for select using (exists (select 1 from runs r where r.id = run_id and is_org_member(project_org(r.project_id))));
create policy member_read on citations for select using (exists (select 1 from runs r where r.id = run_id and is_org_member(project_org(r.project_id))));
