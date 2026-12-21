-- Create the first administrator. Replace the email and name, run once,
-- then open the site and sign in with that email to receive a magic link.
insert into public.invitations (email, full_name, role, tier, department)
values ('you@your-company.com', 'Your Name', 'admin', 'tenured', 'Training and Development')
on conflict (email) do update set role = 'admin';
