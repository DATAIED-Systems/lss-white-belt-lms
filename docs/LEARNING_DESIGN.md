# Learning design and LMS configuration

## Design goals

1. **Start from zero.** Nobody needs to know anything first. Every idea is a short story a 7-year-old can follow (Mia’s Lemonade Stand), then the same idea at work.
2. **Small bites.** Lessons of 2 to 8 minutes, one idea at a time, progress saved automatically.
3. **Learn by doing.** Questions after every reading and a game after every chapter. The game unlocks the next chapter.
4. **Meet people where they are.** The learner’s experience tier sets how much guidance and freedom they get.
5. **Visible progress.** XP, levels, badges, streaks, a trail map and a progress ring.

The layout follows the Coursera and LinkedIn Learning pattern: a course landing page with “What you’ll learn”, “Skills you’ll gain” and a syllabus of modules; inside a module, a left menu of lessons with ticks; a player area; Back and Next at the bottom.

## Phases and the learning loop

| Phase | Content | Time |
|---|---|---|
| Welcome | Trailer video with Mia, how the course works | 5 min |
| Chapters 1 to 8 | Each: Watch, Read, Answer, Play, Reflect | 20 to 30 min each |
| Final check | 12 questions, pass 10 of 12, attempts set per tier | 15 min |
| Certificate | Printable White Belt Awareness certificate | 2 min |

| Step | Activity | Reward |
|---|---|---|
| Watch | 2 to 3 min animated video with captions and transcript | +10 XP |
| Read | Mia’s story, word cards, the work example, “Remember” | +10 XP |
| Answer | 2 quick-check questions with instant, kind feedback | +20 XP |
| Play | Chapter game; wins a badge and unlocks the next chapter | 20 / 35 / 50 XP for 1 to 3 stars |
| Reflect | “Try it at work” note saved to the learner’s worksheet | Completes the chapter |

## Chapter map

| # | Chapter | Story | Game (mechanic) | Badge |
|---|---|---|---|---|
| 1 | What is Lean Six Sigma? | Fast and right | Speedy or Steady? (sort) | Trailblazer |
| 2 | The Customer and Quality | Listen to your customer | Match the Need (match) | Good Listener |
| 3 | Processes and SIPOC | Steps in order | Build the SIPOC (sort) | Process Mapper |
| 4 | Lean: Waste and 5S | Find the waste | Waste Hunt (quiz) | Waste Hunter |
| 5 | Variation and Data | Same every time | Biggest First (order) | Data Detective |
| 6 | DMAIC Roadmap | Five steps to fix a problem | Phase Sorter (sort) | Roadmap Runner |
| 7 | Basic Quality Tools | Tools that help you think | Tool Picker (quiz) | Tool Master |
| 8 | Roles and Your Part | Everyone can help | Idea Quest (branching story) | Kaizen Champion |
| Final | Final check | | 12 questions | White Belt |

The branching story in chapter 8 is the **navigation scheme**: the learner chooses a path through a work situation, sees where each choice leads, and goes back to choose again when a path does not work out.

## Gamification

- **XP:** see the table above; +15 bonus XP for beating the challenge timer (Experienced and Tenured paths).
- **Levels:** Explorer (0), Spotter (150), Fixer (350), Improver (550), Kaizen Champion (750).
- **Stars:** 0 to 1 mistakes = 3 stars, 2 to 3 = 2 stars, more = 1 star. Replays keep the best score.
- **Badges:** one per chapter game, plus White Belt for passing the final check.
- **Streaks:** days in a row with at least one completed step.
- **Trail map:** 8 stops light up as games are won.

## Learner tiers

| Tier | Who | Chapter order | Required | Support |
|---|---|---|---|---|
| Newbie / New Hire | First job or new to the company, zero knowledge | One at a time | All 5 steps | Mia’s tips, no timers, 4 weeks |
| Career Shifter | Experienced elsewhere, new to this field | One at a time | All 5 steps | Mia’s tips, work examples as the bridge, 3 weeks |
| Novice | 1 to 3 years, heard the words | One at a time | Answer, Play, Reflect | 2 weeks |
| Experienced | 3 to 7 years, has used some tools | One at a time | Play, Reflect | Challenge timer and bonus XP, 2 weeks |
| Tenured / Expert | 7+ years, process owners | All open | Play | Challenge timer, 1 week, can coach |

## LMS configuration

| Setting | Configuration |
|---|---|
| Course type | Self-paced, always open; target completion window per tier |
| Enrolment | Invite-only. Admin sets role, tier, department and coach on invite |
| Sequencing | Per tier: linear (game unlocks next chapter) or open |
| Lesson completion | Video: marked watched. Reading: marked read. Quick check: all answered. Game: finished with any score. Reflection: saved |
| Course completion | All 8 games won and final check passed |
| Quick checks | Ungraded, unlimited, instant feedback |
| Final check | 12 questions, randomized order, pass 10 of 12, attempts per tier (default 3), admin can reset |
| Certificate | Printable with name, date, score and control number |
| Roles | Learner; Kaizen Coach (team progress); Administrator (people, settings, reports) |
| Reporting | Completion, average score, chapter funnel, by tier and department, CSV export |
| Audit | Admin actions logged |
| Accessibility | Captions and transcripts, keyboard navigation, 44 px tap targets, light and dark themes, reduced motion respected |
| Devices | Phone, tablet and desktop |

## Evaluation (Kirkpatrick)

| Level | Measure |
|---|---|
| 1 Reaction | Two-question survey after the certificate: easy to follow? fun? |
| 2 Learning | Final check score; item analysis of weak questions |
| 3 Behavior | Improvement ideas submitted within 30 and 60 days |
| 4 Results | Trend in rework and corrections in areas with high completion |

## Rollout

Pilot with one department (10 to 15 learners) → fix confusing items → launch to all departments → add to new-hire onboarding and a yearly refresher.
