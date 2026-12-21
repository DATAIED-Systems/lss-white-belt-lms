-- Checks the invite-only sign-up, role guard and row level security.
-- Each check raises an exception if the rule is broken.
\set ON_ERROR_STOP 1
insert into public.invitations(email,full_name,role,tier) values ('boss@x.com','Boss','admin','tenured');
insert into auth.users(id,email) values ('00000000-0000-0000-0000-00000000000a','boss@x.com');

do $$ begin
  begin insert into auth.users(email) values ('stranger@x.com'); raise exception 'FAIL: uninvited sign-up allowed';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
insert into public.invitations(email,full_name,role,tier) values ('coach@x.com','Coach','coach','tenured'),('lea@x.com','Lea','learner','newbie'),('bob@x.com','Bob','learner','novice');
reset role;
select set_config('request.jwt.claim.sub','',false);
insert into auth.users(id,email) values ('00000000-0000-0000-0000-00000000000c','coach@x.com'),('00000000-0000-0000-0000-00000000000b','lea@x.com'),('00000000-0000-0000-0000-00000000000d','bob@x.com');

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
update public.profiles set coach_id='00000000-0000-0000-0000-00000000000c' where email='lea@x.com';
do $$ begin if (select count(*) from public.profiles) <> 4 then raise exception 'FAIL: admin should see 4 profiles'; end if; end $$;

-- learner
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
update public.profiles set role='admin', tier='tenured' where email='lea@x.com';
update public.progress set xp=999 where user_id='00000000-0000-0000-0000-00000000000d';
update public.settings set data='{"hacked":true}';
do $$ begin
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: learner sees other profiles'; end if;
  if (select role from public.profiles where email='lea@x.com') <> 'learner' then raise exception 'FAIL: learner changed own role'; end if;
  if (select count(*) from public.invitations) <> 0 then raise exception 'FAIL: learner sees invitations'; end if;
  if (select count(*) from public.audit_log) <> 0 then raise exception 'FAIL: learner sees audit log'; end if;
  begin perform public.reset_attempts('00000000-0000-0000-0000-00000000000b'); raise exception 'FAIL: learner reset attempts';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
end $$;

-- coach
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c',false);
do $$ begin
  if (select count(*) from public.progress) <> 2 then raise exception 'FAIL: coach should see own + 1 team progress row'; end if;
  if exists (select 1 from public.profiles where email='bob@x.com') then raise exception 'FAIL: coach sees learner outside team'; end if;
end $$;

-- admin
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
do $$ begin
  if (select xp from public.progress where user_id='00000000-0000-0000-0000-00000000000d') <> 0 then raise exception 'FAIL: learner wrote another learner''s progress'; end if;
  if (select data from public.settings) ? 'hacked' then raise exception 'FAIL: learner changed settings'; end if;
  begin update public.profiles set role='learner' where email='boss@x.com'; raise exception 'FAIL: admin removed own admin role';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
end $$;
reset role;
select 'ALL RLS CHECKS PASSED';
