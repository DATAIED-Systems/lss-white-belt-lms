// Generates docs/VIDEO_SCRIPTS.md and docs/COURSE_CONTENT.md from the course data.
// Run: node scripts/build-docs.mjs   (CI checks that the committed docs are up to date)
import fs from "node:fs";
import path from "node:path";
import { load } from "./load-course.mjs";
const { C, PL, root } = load();
const WPM = 130;
const words = s => s.split(/\s+/).filter(Boolean).length;
const cell = s => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const strip = h => h.replace(/<li>/g, "\n- ").replace(/<\/(p|h4|div|ol|ul)>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim();

function scriptBlock(title, mins, scenes, extra) {
  const w = scenes.reduce((a, s) => a + words(s[2]), 0);
  let out = `**Target length:** ${mins} min · **Narration:** ${w} words ≈ ${Math.round(w / WPM * 60)} s at ${WPM} wpm, the rest is animation beats and pauses` + (extra ? ` · ${extra}` : "") + "\n\n";
  out += "| # | Scene | On screen (animation brief) | Narration (voice-over) |\n|---|---|---|---|\n";
  scenes.forEach((s, i) => { out += `| ${i + 1} | ${cell(s[0])} | ${cell(s[1])} | ${cell(s[2])} |\n`; });
  return out;
}

let v = `# Video scripts\n\n_Generated from \`assets/js/course-data.js\` by \`scripts/build-docs.mjs\`. Edit the course data, not this file._\n\n`;
v += "Every video follows one recipe so a 7-year-old can follow it: **hook** with Mia’s Lemonade Stand, **one idea** per scene, a **work example** right after the story, and a **call to action** that sends the learner to the next step.\n\n";
v += "## Production specification\n\n| Item | Specification |\n|---|---|\n" + C.lms.videoSpec.map(r => `| ${cell(r[0])} | ${cell(r[1])} |`).join("\n") + "\n\n";
v += "## Recording checklist\n\n- Read each narration line aloud once at a slow, friendly pace; cut any word a child would not know, or show it on a word card.\n- Show **keywords only** on screen, never the full sentence.\n- Keep Mia on screen in the story scenes; switch to the office setting for the work example.\n- Export MP4 1080p with a matching `.vtt` captions file, upload, then paste the link in **Admin > Tier rules and videos**.\n\n";
v += `## Welcome trailer: ${C.welcome.title}\n\n` + scriptBlock(C.welcome.title, C.welcome.mins, C.welcome.scenes) + "\n";
C.chapters.forEach(c => {
  v += `## Chapter ${c.n}: ${c.video.title}\n\n` + scriptBlock(c.video.title, c.video.mins, c.video.scenes, `Story: ${c.kid.title}`) + "\n";
  v += `**Word cards to animate:** ${c.kid.words.map(w => `${w[0]} (${w[1]})`).join("; ")}\n\n`;
});
fs.writeFileSync(path.join(root, "docs/VIDEO_SCRIPTS.md"), v);

let d = `# Course content: Lean Six Sigma White Belt, The Kaizen Trail\n\n_Generated from \`assets/js/course-data.js\` by \`scripts/build-docs.mjs\`._\n\n`;
d += `**Audience:** ${C.meta.audience}  \n**Time:** ${C.meta.duration}  \n**Pass mark:** ${C.meta.passMark}\n\n${C.meta.basis}\n\n`;
d += "## Learning outcomes\n\n" + C.outcomes.map(o => `- **${o.id}.** ${o.text}`).join("\n") + "\n\n";
d += "## Learning loop (every chapter)\n\n| Step | What the learner does | Time | Reward |\n|---|---|---|---|\n" + C.lms.loop.map(l => `| ${l.map(cell).join(" | ")} |`).join("\n") + "\n\n";
d += "## Learning paths by experience tier\n\n| Tier | Experience | Path | Chapter order | Required steps | Tips | Challenge timer | Target |\n|---|---|---|---|---|---|---|---|\n" +
  PL.tiers.map(t => `| ${t.label} | ${t.experience} | ${t.path} | ${t.sequence === "open" ? "All open" : "One at a time"} | ${t.required.join(", ")} | ${t.hints ? "Yes" : "No"} | ${t.challenge ? "Yes" : "No"} | ${t.weeks} wk |`).join("\n") + "\n\n";
C.chapters.forEach(c => {
  d += `## Chapter ${c.n}: ${c.title} (${c.mins} min)\n\n_Sources: ${c.src.join("; ")}_\n\n**Objectives**\n\n${c.objectives.map(o => "- " + o).join("\n")}\n\n`;
  d += `**The simple story: ${c.kid.title}**\n\n${c.kid.story.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n**Word cards:** ${c.kid.words.map(w => `*${w[0]}*: ${w[1]}`).join(" · ")}\n\n`;
  d += `**At work**\n\n${c.intro}\n\n${strip(c.body)}\n\n**Remember**\n\n${c.takeaways.map(t => "- " + t).join("\n")}\n\n`;
  d += `**Quick check**\n\n${c.practice.map((q, i) => `${i + 1}. ${q.q} _Answer: ${q.o[q.a]}._ ${q.why}`).join("\n")}\n\n`;
  d += `**Game: ${c.game.name}** (${c.game.type}) · Badge: ${c.game.badge}\n\n${c.game.how}${c.game.tip ? `\n\n> Mia’s tip (Newbie and Career Shifter paths): ${c.game.tip}` : ""}\n\n**Try it at work:** ${c.tryIt}\n\n`;
});
d += "## Final check (answer key)\n\n" + C.quiz.map((q, i) => `${i + 1}. ${q.q} _Answer: ${q.o[q.a]}._ ${q.why}`).join("\n") + "\n\n## Glossary\n\n" + C.glossary.map(g => `- **${g[0]}**: ${g[1]}`).join("\n") + "\n\n## References\n\n" + C.references.map(r => `- ${r[0]}${r[1] ? " " + r[1] : ""}`).join("\n") + "\n";
fs.writeFileSync(path.join(root, "docs/COURSE_CONTENT.md"), d);
console.log("Wrote docs/VIDEO_SCRIPTS.md and docs/COURSE_CONTENT.md");
