// Validates the course content so a bad edit fails CI instead of breaking the site.
import { load } from "./load-course.mjs";
const { C, PL } = load();
const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };
const TYPES = ["sort", "match", "quiz", "order", "branch"];
need(C.chapters.length >= 1, "course needs chapters");
C.chapters.forEach((c, i) => {
  const at = `chapter ${c.n}`;
  need(c.n === i + 1, `${at}: chapters must be numbered 1..n in order`);
  for (const k of ["title", "short", "intro", "body", "tryIt"]) need(typeof c[k] === "string" && c[k].length, `${at}: missing ${k}`);
  need(c.kid && c.kid.story.length >= 3, `${at}: kid story needs 3+ lines`);
  need(c.video && c.video.scenes.length >= 3, `${at}: video needs 3+ scenes`);
  (c.video?.scenes || []).forEach((s, j) => need(s.length === 3 && s.every(Boolean), `${at}: scene ${j + 1} needs [name, on screen, narration]`));
  need(c.practice.length >= 1, `${at}: needs practice questions`);
  c.practice.forEach((q, j) => need(q.a >= 0 && q.a < q.o.length && q.why, `${at}: practice ${j + 1} answer out of range or no explanation`));
  const g = c.game;
  need(TYPES.includes(g.type), `${at}: unknown game type ${g.type}`);
  need(g.name && g.badge && g.how, `${at}: game needs name, badge and how`);
  if (g.type === "sort") g.items.forEach(it => need(it[1] >= 0 && it[1] < g.buckets.length, `${at}: sort item "${it[0]}" points to a missing bucket`));
  if (g.type === "quiz") g.questions.forEach(q => need(q.a >= 0 && q.a < q.o.length, `${at}: quiz answer out of range: ${q.q}`));
  if (g.type === "match") need(g.pairs.every(p => p.length === 2), `${at}: match pairs need 2 sides`);
  if (g.type === "branch") {
    need(g.nodes[g.start], `${at}: branch start node missing`);
    need(Object.values(g.nodes).some(n => n.end === "win"), `${at}: branch needs a win node`);
    Object.entries(g.nodes).forEach(([id, n]) => (n.c || []).forEach(ch => need(g.nodes[ch[1]], `${at}: branch node ${id} links to missing ${ch[1]}`)));
  }
});
need(C.quiz.length >= 12, "final check needs 12+ questions");
C.quiz.forEach((q, i) => need(q.a >= 0 && q.a < q.o.length && q.why, `final question ${i + 1} invalid`));
const tierIds = PL.tiers.map(t => t.id);
need(JSON.stringify(tierIds) === JSON.stringify(["newbie", "shifter", "novice", "experienced", "tenured"]), "tier ids must match the database enum");
PL.tiers.forEach(t => need(t.required.includes("game"), `tier ${t.id}: game must be required (it unlocks chapters)`));
need(JSON.stringify(PL.roles.map(r => r.id)) === JSON.stringify(["learner", "coach", "admin"]), "role ids must match the database enum");
if (errors.length) { console.error("Course check failed:\n - " + errors.join("\n - ")); process.exit(1); }
console.log(`Course check passed: ${C.chapters.length} chapters, ${C.quiz.length} final questions, ${PL.tiers.length} tiers, ${PL.roles.length} roles.`);
