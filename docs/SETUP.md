# Setup: GitHub Pages and Supabase

The site is plain HTML, CSS and JavaScript. GitHub Pages hosts it; Supabase (free tier is enough for a pilot) adds real accounts, invites and shared progress. Without Supabase the site runs in **demo mode**.

## 1. Publish on GitHub Pages

1. In the repository go to **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Push to `main` (or run **Actions > Deploy to GitHub Pages > Run workflow**).
3. The site appears at `https://<org>.github.io/<repo>/`, for this repository `https://dataied-systems.github.io/lss-white-belt-lms/`.

> GitHub Pages on a **private** repository needs a paid GitHub plan for the organization (Team or Enterprise). On the Free plan, make the repository public or host the `_site` folder elsewhere. With Enterprise Cloud you can also make the Pages site itself private to organization members.

The workflow writes `assets/js/config.js` from repository variables (**Settings > Secrets and variables > Actions > Variables**):

| Variable | Example | Purpose |
|---|---|---|
| `ORG_NAME` | `DATAIED Systems` | Shown on the sign-in page and certificate |
| `SUPABASE_URL` | `https://abcd1234.supabase.co` | Turns on real accounts |
| `SUPABASE_ANON_KEY` | `sb_publishable_...` (or the legacy `anon` key) | Public client key; safe in the browser because row level security protects the data |
| `SUPPORT_EMAIL` | `training@company.com` | Optional contact |

Never put the Supabase **secret** or **service_role** key in the site or in these variables.

## 2. Connect Supabase (real accounts)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and run it. It is safe to run again after updates.
3. Edit `supabase/bootstrap-admin.sql` with your own email and name, and run it. This creates the first admin invite.
4. **Authentication > URL Configuration**: set **Site URL** to your Pages address, and add it to **Redirect URLs**.
5. **Authentication > Sign In / Providers > Email**: keep email enabled. For more than a handful of emails per hour, add your company SMTP under **Authentication > Emails > SMTP Settings**; the built-in sender is rate limited.
6. **Project Settings > API Keys**: copy the project URL and the **publishable** key into the repository variables above, then re-run the deploy workflow.
7. Open the site, enter your admin email, click the link in your inbox. You are now the administrator. Invite everyone else from **Admin > Invite learners**.

### How the security works

- **Invite-only:** a database trigger refuses any sign-up whose email is not in `invitations`. The sign-in page checks first and says so kindly.
- **Role and tier are admin-only:** a trigger keeps learners from changing their own role, tier, coach, department or active flag.
- **Row level security:** learners read and write only their own progress; coaches read their team; admins read everything. Invitations, settings changes and the activity log are admin-only.
- The checks in `tests/sql/rls-test.sql` run in CI against a real Postgres on every push.

**Known limit:** games and the final check are scored in the browser, so a determined learner could edit their own XP. That is normal for an awareness course; if the final check becomes a formal certification, move scoring into a Supabase Edge Function.

## 3. Run locally

```
python3 -m http.server 8000
# open http://localhost:8000
```

Demo mode stores everything in the browser’s localStorage. **Reset demo data** on the sign-in page starts over.

## 4. Put it inside an internal LMS instead

The course also works as content inside an existing LMS (Moodle, TalentLMS, Docebo, SAP SuccessFactors and similar):

- Link or embed the Pages URL as an external activity, and keep this site’s sign-in, or
- Package `index.html` and `assets/` as a SCORM 1.2 / 2004 package with a SCORM wrapper that reports completion when the final check is passed. The configuration your LMS needs (completion rules, attempts, reporting) is in [LEARNING_DESIGN.md](LEARNING_DESIGN.md).
