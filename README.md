# The Kaizen Trail: gamified Lean Six Sigma White Belt LMS

A small learning platform for the **Lean Six Sigma White Belt** course. Learners walk an 8-stop trail where every chapter is **Watch → Read → Answer → Play → Reflect**, earn XP, levels and badges, and finish with a final check and certificate. Every idea is told first as a simple story (Mia’s Lemonade Stand) that a 7-year-old can follow, then as a work example.

Administrators **invite** learners, give each one a **role** (what they can see and do) and an **experience tier** (how their learning path behaves), and follow progress in reports.

| | |
|---|---|
| Hosting | GitHub Pages (static files, no build step) |
| Sign-in and data | Supabase: magic-link email sign-in, invite-only sign-up, Postgres with row level security |
| Without a database | **Demo mode**: runs fully in the browser with demo people for every role and tier |
| Content | `assets/js/course-data.js` (one file for text, questions, games and video scripts) |

## Roles and experience tiers

**Roles**

| Role | Can do |
|---|---|
| Learner | Take the course, earn XP, badges and the certificate |
| Kaizen Coach (manager) | Everything a learner can, plus see their team’s progress and preview all chapters |
| Administrator | Everything, plus invite people, set role and tier, reset attempts, change tier rules and video links, export reports, read the activity log |

**Experience tiers** (picked when inviting; suggested from years of experience and background)

| Tier | Experience | Learning path |
|---|---|---|
| Newbie / New Hire | 0 to 1 year | Guided: every step required, Mia’s tip before every game, one chapter at a time, 4 weeks |
| Career Shifter | New to this field | Bridge: every step required, tips on, work examples as the bridge, 3 weeks |
| Novice | 1 to 3 years | Standard: video and reading optional, quick check, game and reflection required, 2 weeks |
| Experienced | 3 to 7 years | Fast track: go straight to the game, timed challenge with bonus XP, 2 weeks |
| Tenured / Expert | 7+ years | Express: all chapters open, games in any order, can be made a Kaizen Coach, 1 week |

Admins can change every rule in **Admin > Tier rules and videos**.

## Quick start

1. **Try it locally:** open a terminal in this folder, run `python3 -m http.server 8000`, and visit http://localhost:8000. With no database configured it starts in demo mode: pick a demo person on the sign-in page.
2. **Publish on GitHub Pages:** repository **Settings > Pages > Source: GitHub Actions**. Every push to `main` deploys. See [docs/SETUP.md](docs/SETUP.md).
3. **Go live with real accounts:** create a free Supabase project, run `supabase/schema.sql`, add your admin email with `supabase/bootstrap-admin.sql`, and set the repository variables `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Step by step in [docs/SETUP.md](docs/SETUP.md).

## Repository map

```
index.html                  App shell
assets/css/course.css       Course styles (from the original Kaizen Trail page)
assets/css/app.css          Platform styles: sign-in, dashboards, admin
assets/js/course-data.js    All course content: chapters, stories, video scripts, games, quizzes
assets/js/platform.js       Tiers, roles and the access matrix
assets/js/progress.js       XP, levels, badges, streaks, completion
assets/js/store.js          Data layer: demo (localStorage) or Supabase
assets/js/app.js            Router, course player, game engine, team and admin screens
supabase/schema.sql         Tables, invite-only sign-up trigger, row level security
supabase/bootstrap-admin.sql  Creates the first administrator invite
tests/sql/                  Row level security tests run in CI
scripts/                    Content checks, docs generator, config writer
docs/                       Setup, admin guide, design, video scripts, course content
```

## Documentation

- [docs/SETUP.md](docs/SETUP.md): deploy to GitHub Pages and connect Supabase
- [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md): inviting people, roles, tiers, reports, videos
- [docs/LEARNING_DESIGN.md](docs/LEARNING_DESIGN.md): instructional design, gamification and LMS configuration
- [docs/VIDEO_SCRIPTS.md](docs/VIDEO_SCRIPTS.md): production scripts for the welcome trailer and all 8 chapter videos
- [docs/COURSE_CONTENT.md](docs/COURSE_CONTENT.md): every chapter’s story, reading, questions and game in one file

## Editing content

Edit `assets/js/course-data.js`, then run:

```
node scripts/check-course.mjs   # catches broken questions, games and links
node scripts/build-docs.mjs     # refreshes docs/VIDEO_SCRIPTS.md and docs/COURSE_CONTENT.md
```

CI runs both, plus the database row level security tests, on every push.

## Sources

Course content follows the White Belt level of the Council for Six Sigma Certification (Lean Six Sigma Master Black Belt Training Manual, 2018), ASQ Quality Resources ([DMAIC](https://asq.org/quality-resources/dmaic), [Quality Tools](https://asq.org/quality-resources/quality-tools)) and the topic order of the LinkedIn Learning path [Become a Six Sigma Yellow Belt](https://www.linkedin.com/learning/paths/become-a-six-sigma-yellow-belt), at an introductory depth.
