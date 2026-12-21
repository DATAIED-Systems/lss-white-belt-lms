# Administrator guide

Sign in with an admin account and click **Admin** in the top bar.

## Invite learners

**Admin > Invite learners**

1. Enter the work email, full name and department.
2. Enter **years of work experience** and **background**. The form suggests a tier:

   | Years | Background | Suggested tier |
   |---|---|---|
   | under 1 | same field | Newbie / New Hire |
   | any | shifting from another career | Career Shifter |
   | 1 to 3 | same field | Novice |
   | 3 to 7 | same field | Experienced |
   | 7 or more | same field | Tenured / Expert |

   You can override it. When in doubt, pick the lower tier: it gives more support.
3. Pick the **role** (Learner, Kaizen Coach, Administrator) and the person’s **Kaizen Coach**.
4. Click **Send invite**, then **Email invite** (opens your mail app with a ready message) or **Copy message** to paste into chat.

Many people at once: open **Invite many people at once (CSV)** and paste one line per person:

```
email, full name, department, years, role, background
maria@company.com, Maria Santos, Payroll, 0.5
jun@company.com, Jun Cruz, Tax, 4, learner
lea@company.com, Lea Reyes, HR, 6, learner, shifter
```

Pending invites can be revoked until the person signs in.

## People and roles

**Admin > People and roles** lists everyone. Change role, tier, department or coach from the drop-downs; it saves at once and is written to the activity log.

- **Reset attempts** gives a learner fresh final-check attempts.
- **Deactivate** blocks sign-in but keeps their progress. **Reactivate** restores access.
- You cannot change your own role, so the platform always keeps at least one admin.

## Tier rules and videos

**Admin > Tier rules and videos**

For each tier set: chapter order (one at a time or all open), which steps are required, Mia’s tips, the challenge timer, final-check attempts and the target number of weeks. Games are always required because they unlock chapters and award badges.

When a video is produced, paste its link (YouTube, Vimeo, SharePoint/Stream embed or a direct MP4) next to the chapter. For MP4, upload a `.vtt` captions file with the same name next to it. Empty links show the script with a “coming soon” player, so the course works before videos exist.

## Reports

**Admin > Reports** shows enrolment, started, completed and average final score; the **chapter funnel** (where learners stop); and progress by tier and by department. **Export learner progress (CSV)** downloads everything for Excel or Power BI.

Coaches see the same progress table for their own team under **My team**.

## Activity log

**Admin > Activity log** lists the last 200 admin actions: invites, revokes, role and tier changes, attempt resets and settings changes.

## Preview the course

Admins and coaches can tick **Preview mode (unlock everything)** at the bottom of the course menu to check any chapter without playing through.
