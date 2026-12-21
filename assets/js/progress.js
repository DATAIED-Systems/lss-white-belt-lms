/* Pure progress maths shared by the course player, the dashboards and the reports. */
window.Progress = (function () {
  var C = window.COURSE;

  function blank() {
    return { done: {}, stars: {}, bonus: {}, notes: {}, ws: {}, name: "", attempts: 0, finalPassed: false, finalScore: null, days: [], started: null, last: null };
  }
  function normalize(s) { var b = blank(); if (s) for (var k in s) b[k] = s[k]; return b; }

  function gameXp(st) { return st ? C.xp.game[st - 1] : 0; }
  function xp(S) {
    var x = S.done.welcome ? C.xp.welcome : 0;
    C.chapters.forEach(function (c) {
      if (S.done["c" + c.n + "-video"]) x += C.xp.video;
      if (S.done["c" + c.n + "-reading"]) x += C.xp.reading;
      if (S.done["c" + c.n + "-practice"]) x += C.xp.practice;
      x += gameXp(S.stars[c.n]);
      if (S.bonus && S.bonus[c.n]) x += C.xp.bonus || 15;
    });
    if (S.finalPassed) x += C.xp.final;
    return x;
  }
  function level(x) {
    var cur = C.levels[0], next = null;
    C.levels.forEach(function (l) { if (x >= l[2]) cur = l; });
    C.levels.forEach(function (l) { if (!next && l[2] > x) next = l; });
    return { cur: cur, next: next, pct: next ? (x - cur[2]) / (next[2] - cur[2]) : 1 };
  }
  function chaptersDone(S) { return C.chapters.filter(function (c) { return S.stars[c.n]; }).length; }
  function badges(S) { return chaptersDone(S) + (S.finalPassed ? 1 : 0); }
  function streak(S) {
    var days = (S.days || []).slice().sort(), n = 0, d = new Date();
    for (;;) {
      var key = d.toISOString().slice(0, 10);
      if (days.indexOf(key) >= 0) { n++; d.setDate(d.getDate() - 1); }
      else if (n === 0 && key === new Date().toISOString().slice(0, 10)) { d.setDate(d.getDate() - 1); }
      else break;
    }
    return n;
  }
  function percent(S) {
    var total = C.chapters.length + 1, got = chaptersDone(S) + (S.finalPassed ? 1 : 0);
    return Math.round(got / total * 100);
  }
  function status(S) {
    if (S.finalPassed) return "Completed";
    if (xp(S) === 0) return "Not started";
    return "In progress";
  }
  function summary(S) {
    var x = xp(S);
    return {
      xp: x, level: level(x).cur[1], badges: badges(S), chapters_done: chaptersDone(S),
      final_passed: !!S.finalPassed, final_score: S.finalScore, attempts: S.attempts || 0,
      percent: percent(S), status: status(S), streak: streak(S), last: S.last
    };
  }
  return { blank: blank, normalize: normalize, xp: xp, level: level, badges: badges, chaptersDone: chaptersDone, streak: streak, percent: percent, summary: summary };
})();
