-- Every new user gets their own workspace (org) as owner.
create function handle_new_user() returns trigger
  language plpgsql security definer set search_path = public
  as $$
declare new_org uuid;
begin
  insert into orgs (name) values (coalesce(split_part(new.email, '@', 1), 'My') || '''s workspace') returning id into new_org;
  insert into org_members (org_id, user_id, role) values (new_org, new.id, 'owner');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
