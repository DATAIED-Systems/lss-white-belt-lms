/* Kaizen Trail LMS: shell, router, course player, games, team and admin views. */
(function () {
  "use strict";
  var C = window.COURSE, CH = C.chapters, PL = window.PLATFORM, P = window.Progress, Store = window.Store, CFG = window.LMS_CONFIG || {};
  var LESSONS = [["video", "Watch"], ["reading", "Read"], ["practice", "Answer"], ["game", "Play"], ["reflect", "Reflect"]];
  var BADGE_FINAL = "White Belt";

  var ME = null, S = P.blank(), SET = {}, PREVIEW = false, USERS_CACHE = null;

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ch(n) { return CH[n - 1]; }
  function can(p) { var r = PL.roles.filter(function (x) { return ME && x.id === ME.role; })[0]; return !!(r && r.can.indexOf(p) >= 0); }
  function tierOf(id) {
    var base = PL.tiers.filter(function (t) { return t.id === id; })[0] || PL.tiers[0];
    var o = (SET.tiers && SET.tiers[base.id]) || {};
    return Object.assign({}, base, o);
  }
  function T() { return tierOf(ME && ME.tier); }
  function roleLabel(id) { var r = PL.roles.filter(function (x) { return x.id === id; })[0]; return r ? r.label : id; }
  function fmtDate(iso) { if (!iso) return "–"; var d = new Date(iso); return isNaN(d) ? "–" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); }
  function tierChip(id) { var t = tierOf(id); return '<span class="chip" style="--c:' + t.color + '">' + esc(t.short) + "</span>"; }
  function videoUrl(key) { return (SET.videos && SET.videos[key]) || (key === "welcome" ? C.welcome.url : ch(+key).video.url) || ""; }

  var ICON = {
    video: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>',
    reading: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6a2 2 0 012 2v12a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v12a2 2 0 012-2h6z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    practice: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .6-1.5 1.1-1.5 2.2M12 17h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    game: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 11v3M5.5 12.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="11.5" r="1.2" fill="currentColor"/><circle cx="18" cy="14" r="1.2" fill="currentColor"/></svg>',
    reflect: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    flag: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    doc: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z M14 3v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    users: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    mail: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    chart: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    gear: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    lock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    list: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  var MIA = '<svg viewBox="0 0 120 120" role="img" aria-label="Mia, your guide"><circle cx="60" cy="60" r="58" fill="#FBEFD2"/><circle cx="60" cy="26" r="13" fill="#5B3A29"/><path d="M30 64a30 30 0 0160 0v4H30z" fill="#5B3A29"/><circle cx="60" cy="68" r="25" fill="#E9BB8F"/><path d="M36 58a24 20 0 0148 0c-8-6-18-8-24-2-6-6-16-4-24 2z" fill="#5B3A29"/><circle cx="51" cy="68" r="3" fill="#1B2730"/><circle cx="69" cy="68" r="3" fill="#1B2730"/><path d="M50 78q10 8 20 0" fill="none" stroke="#1B2730" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="76" r="4" fill="#F29C8C" opacity=".6"/><circle cx="76" cy="76" r="4" fill="#F29C8C" opacity=".6"/><path d="M88 96h18l-3 20H91z" fill="#fff" stroke="#1B2730" stroke-width="2"/><rect x="90" y="100" width="14" height="6" fill="#E8A317"/><circle cx="104" cy="94" r="5" fill="#E8D44D" stroke="#1B2730" stroke-width="1.5"/></svg>';

  // ---------- state + saving ----------
  function stamp() {
    var now = new Date().toISOString(), day = now.slice(0, 10);
    S.last = now; if (!S.started) S.started = now;
    S.days = S.days || []; if (S.days.indexOf(day) < 0) S.days.push(day);
    if (S.days.length > 120) S.days = S.days.slice(-120);
  }
  function save() { if (ME) Store.saveProgress(ME.id, S); }

  // ---------- XP and levels ----------
  function xpTotal() { return P.xp(S); }
  function levelOf(x) { return P.level(x); }
  function badges() {
    var b = CH.map(function (c) { return { name: c.game.badge, ch: c.n, on: !!S.stars[c.n] }; });
    b.push({ name: BADGE_FINAL, ch: "W", on: !!S.finalPassed });
    return b;
  }
  function hud() {
    var on = !!ME && isLearnView(current());
    $("#hud").hidden = !on;
    if (!on) return;
    var x = xpTotal(), L = levelOf(x);
    $("#xpPill").textContent = x + " XP";
    $("#lvlName").textContent = "Level " + L.cur[0] + ": " + L.cur[1];
    $("#lvlBar").style.width = Math.round(L.pct * 100) + "%";
    var n = badges().filter(function (b) { return b.on; }).length;
    $("#badgePill").textContent = n + (n === 1 ? " badge" : " badges");
    var st = P.streak(S); $("#streakPill").textContent = "🔥 " + st + (st === 1 ? " day" : " days"); $("#streakPill").hidden = !st;
  }
  var toastT;
  function toast(html) { var t = $("#toast"); t.innerHTML = html; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  function award(key, label) {
    if (S.done[key]) return false;
    var before = xpTotal(), lvBefore = levelOf(before).cur[0];
    S.done[key] = true; stamp(); save();
    var after = xpTotal(), gain = after - before;
    hud(); renderSide();
    var lv = levelOf(after).cur;
    if (lv[0] > lvBefore) toast("Level up! You are now a <b>" + esc(lv[1]) + "</b>");
    else toast((gain ? "<b>+" + gain + " XP</b> " : "") + esc(label));
    return true;
  }

  // ---------- locks and order (driven by the learner's tier) ----------
  function preview() { return PREVIEW && can("preview"); }
  function chOpen(n) { return preview() || T().sequence === "open" || n === 1 || !!S.stars[n - 1]; }
  function finalOpen() { return preview() || CH.every(function (c) { return S.stars[c.n]; }); }
  function certOpen() { return preview() || S.finalPassed; }
  function required(step) { return T().required.indexOf(step) >= 0; }
  var SEQ = ["home", "welcome"];
  CH.forEach(function (c) { LESSONS.forEach(function (l) { SEQ.push("c" + c.n + "-" + l[0]); }); });
  SEQ.push("final", "worksheet", "cert");
  function viewOpen(v) {
    var m = /^c(\d)-/.exec(v);
    if (m) return chOpen(+m[1]);
    if (v === "final") return finalOpen();
    if (v === "cert") return certOpen();
    return true;
  }
  function isDone(v) {
    var m = /^c(\d)-game$/.exec(v);
    if (m) return !!S.stars[+m[1]];
    if (v === "final") return !!S.finalPassed;
    return !!S.done[v];
  }
  function nextUp() {
    for (var i = 1; i < SEQ.length; i++) {
      var v = SEQ[i], m = /^c\d-(\w+)$/.exec(v);
      if (m && !required(m[1])) continue;
      if (!isDone(v) && viewOpen(v)) return v;
    }
    return "cert";
  }
  function isLearnView(v) { return !/^(admin|team|login)/.test(v); }

  // ---------- header + sidebar ----------
  var openCh = {};
  function current() { return (location.hash || "#home").slice(1); }
  function renderTop() {
    var u = $("#userBox");
    if (!ME) { u.innerHTML = ""; $("#menuBtn").hidden = true; return; }
    $("#menuBtn").hidden = false;
    var v = current(), tabs = [["home", "My learning"]];
    if (can("team.view")) tabs.push(["team", ME.role === "admin" ? "All learners" : "My team"]);
    if (can("users.manage")) tabs.push(["admin/users", "Admin"]);
    u.innerHTML = '<nav class="tabs" aria-label="Areas">' + tabs.map(function (t) {
      var on = t[0] === "home" ? isLearnView(v) : v.indexOf(t[0].split("/")[0]) === 0;
      return '<button data-go="' + t[0] + '"' + (on ? ' aria-current="page"' : "") + ">" + t[1] + "</button>";
    }).join("") + '</nav><button class="who" data-go="me" title="My profile"><span class="av">' + esc((ME.full_name || ME.email).charAt(0).toUpperCase()) + '</span><span class="wn">' + esc(ME.full_name || ME.email) + "<small>" + esc(roleLabel(ME.role)) + " · " + esc(T().short) + "</small></span></button>";
  }
  function single(id, label, icon, extra) {
    var v = current();
    return '<button class="single" data-go="' + id + '"' + (v === id ? ' aria-current="page"' : "") + ">" + ICON[icon] + esc(label) + (extra || "") + (isDone(id) ? '<span class="tick" aria-label="done">✓</span>' : "") + (!viewOpen(id) ? '<span class="lock">Locked</span>' : "") + "</button>";
  }
  function renderSide() {
    var v = current(), h = "";
    if (!ME) { $("#side").innerHTML = ""; return; }
    if (can("team.view")) h += '<div class="areas"><h2>Areas</h2><button class="single" data-go="home">' + ICON.flag + 'My learning</button><button class="single" data-go="team">' + ICON.users + (ME.role === "admin" ? "All learners" : "My team") + "</button>" + (can("users.manage") ? '<button class="single" data-go="admin/users">' + ICON.gear + "Admin</button>" : "") + "</div>";
    if (/^admin/.test(v)) {
      h += "<h2>Administration</h2>";
      [["admin/users", "People and roles", "users"], ["admin/invites", "Invite learners", "mail"], ["admin/reports", "Reports", "chart"], ["admin/settings", "Tier rules and videos", "gear"], ["admin/access", "Access matrix", "lock"], ["admin/audit", "Activity log", "list"], ["admin/design", "Course design and LMS setup", "doc"]].forEach(function (a) {
        h += '<button class="single" data-go="' + a[0] + '"' + (v === a[0] ? ' aria-current="page"' : "") + ">" + ICON[a[2]] + a[1] + "</button>";
      });
      h += '<h2>Data</h2><p class="side-note">' + (Store.mode === "demo" ? "Demo mode: data is stored in this browser only." : "Connected to the live database.") + "</p>";
      $("#side").innerHTML = h; return;
    }
    if (/^team/.test(v)) { $("#side").innerHTML = h + '<h2>Team</h2><button class="single" aria-current="page" data-go="team">' + ICON.users + "Learner progress</button>"; return; }
    var t = T();
    h += '<div class="path-card"><small>Your path</small><strong>' + esc(t.path) + "</strong>" + tierChip(t.id) + "</div>";
    h += "<h2>Start here</h2>" + single("home", "Course home and trail map", "flag") + single("welcome", "Welcome video (2 min)", "video");
    h += "<h2>Chapters</h2>";
    var curM = /^c(\d)-/.exec(v); if (curM) openCh[curM[1]] = true;
    CH.forEach(function (c) {
      var open = !!openCh[c.n], lk = !chOpen(c.n), dn = !!S.stars[c.n];
      h += '<div class="ch' + (dn ? " done" : "") + (lk ? " locked" : "") + '"><button data-toggle="' + c.n + '" aria-expanded="' + open + '"><span class="num">' + (dn ? "✓" : c.n) + '</span><span class="t">' + esc(c.short) + "<small>" + (lk ? "Locked: win the previous game" : c.mins + " min" + (dn ? " · " + "★".repeat(S.stars[c.n]) : "")) + "</small></span></button>";
      if (open) {
        h += "<ul>" + LESSONS.map(function (l) {
          var id = "c" + c.n + "-" + l[0];
          return '<li><button data-go="' + id + '"' + (v === id ? ' aria-current="page"' : "") + ">" + ICON[l[0]] + l[1] + (required(l[0]) ? "" : '<span class="opt-tag">Optional</span>') + (isDone(id) ? '<span class="tick">✓</span>' : "") + "</button></li>";
        }).join("") + "</ul>";
      }
      h += "</div>";
    });
    h += "<h2>Finish</h2>" + single("final", "Final check", "practice") + single("worksheet", "Reflection worksheet", "reflect") + single("cert", "Certificate", "flag");
    h += "<h2>Resources</h2>" + single("info", "About this course", "doc") + single("glossary", "Glossary", "doc") + single("refs", "References", "doc") + single("guide", "Printable guide", "doc");
    h += '<div class="tools"><button data-act="theme">Light or dark</button></div>';
    if (can("preview")) h += '<label class="rev"><input type="checkbox" id="revBox"' + (PREVIEW ? " checked" : "") + "> Preview mode (unlock everything)</label>";
    $("#side").innerHTML = h;
  }

  // ---------- page pieces ----------
  function navFoot(v, doneHtml) {
    var i = SEQ.indexOf(v), prev = SEQ[i - 1], next = SEQ[i + 1];
    var h = '<div class="nav-foot">';
    h += prev ? '<button data-go="' + prev + '">Back</button>' : "<span></span>";
    h += doneHtml || "";
    if (next) h += '<button class="primary" data-go="' + next + '"' + (viewOpen(next) ? "" : " disabled") + ">" + (viewOpen(next) ? "Next" : "Next (locked)") + "</button>";
    return h + "</div>";
  }
  function doneBtn(key, label, xp) {
    return S.done[key] ? '<span class="status-done">✓ Completed</span>' : '<button class="primary" data-award="' + key + '" data-label="' + esc(label) + '">' + esc(label) + (xp ? " (+" + xp + " XP)" : "") + "</button>";
  }
  function embed(url, title) {
    var y = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/.exec(url);
    if (y) return '<div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/' + y[1] + '?rel=0" title="' + esc(title) + '" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
    var vm = /vimeo\.com\/(\d+)/.exec(url);
    if (vm) return '<div class="vframe"><iframe src="https://player.vimeo.com/video/' + vm[1] + '" title="' + esc(title) + '" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>';
    if (/^https?:\/\/.*\.(mp4|webm)(\?|$)/i.test(url) || /^[\w./-]+\.(mp4|webm)$/i.test(url)) return '<div class="vframe"><video controls preload="metadata" src="' + esc(url) + '"><track kind="captions" srclang="en" src="' + esc(url.replace(/\.(mp4|webm)(\?.*)?$/i, ".vtt")) + '" default></video></div>';
    return '<div class="vframe"><iframe src="' + esc(url) + '" title="' + esc(title) + '" allowfullscreen></iframe></div>';
  }
  function player(title, mins, key) {
    var url = videoUrl(key);
    if (url) return embed(url, title);
    return '<div class="player"><div><div class="play" aria-hidden="true"></div><strong>' + esc(title) + '</strong><p>Video coming soon. Read the script below while the video is being produced.</p></div><div class="mia" aria-hidden="true">' + MIA + '</div><span class="dur">' + mins + ":00</span></div>";
  }
  function script(scenes) {
    return '<h2 class="sec">Transcript and production script</h2><div class="table-wrap"><table class="script"><thead><tr><th>Scene</th><th>On screen</th><th>Narration</th></tr></thead><tbody>' +
      scenes.map(function (s, i) { return "<tr><td>" + (i + 1) + ". " + esc(s[0]) + '</td><td class="vis">' + esc(s[1]) + "</td><td>" + esc(s[2]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  function crumb(c, step, mins, type) { return '<p class="crumb">Chapter ' + c.n + " of " + CH.length + " · " + esc(c.short) + " · " + step + (mins ? " · " + mins : "") + (type && !required(type) ? ' · <span class="opt-tag">Optional on your path</span>' : "") + "</p>"; }
  function locked() {
    return '<div class="col"><h1>This part is locked</h1><p class="lead">Win the game at the end of the previous chapter to unlock it. Each game opens the next stop on the Kaizen Trail.</p><button class="primary" data-go="' + nextUp() + '">Go to my next step</button></div>';
  }
  function ring(pct) {
    var r = 34, c = 2 * Math.PI * r;
    return '<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="' + pct + '% complete"><circle cx="40" cy="40" r="' + r + '" class="rb"/><circle cx="40" cy="40" r="' + r + '" class="rf" stroke-dasharray="' + (c * pct / 100).toFixed(1) + " " + c.toFixed(1) + '"/><text x="40" y="46">' + pct + "%</text></svg>";
  }

  // ---------- learner views ----------
  var V = {};
  V.home = function () {
    var x = xpTotal(), nu = nextUp(), t = T(), pct = P.percent(S);
    var stops = CH.map(function (c, i) {
      var cx = 60 + i * 108, cy = i % 2 ? 150 : 70, st = S.stars[c.n] ? "done" : (chOpen(c.n) ? "next" : "");
      return '<g class="stop ' + st + '" data-go="c' + c.n + '-video" role="link" tabindex="0" aria-label="Chapter ' + c.n + ": " + esc(c.short) + '"><circle cx="' + cx + '" cy="' + cy + '" r="24"/><text x="' + cx + '" y="' + (cy + 6) + '">' + (S.stars[c.n] ? "✓" : c.n) + '</text><text class="lab" x="' + cx + '" y="' + (cy + (i % 2 ? 46 : -34)) + '">' + esc(c.game.badge) + "</text></g>";
    }).join("");
    var pathD = "M20 110 " + CH.map(function (c, i) { return "L" + (60 + i * 108) + " " + (i % 2 ? 150 : 70); }).join(" ") + " L890 110";
    var modules = CH.map(function (c) {
      var lk = !chOpen(c.n), dn = !!S.stars[c.n];
      var steps = LESSONS.map(function (l) { var id = "c" + c.n + "-" + l[0]; return '<span class="mstep' + (isDone(id) ? " on" : "") + (required(l[0]) ? "" : " opt") + '" title="' + l[1] + (required(l[0]) ? "" : " (optional)") + '">' + ICON[l[0]] + "</span>"; }).join("");
      return '<li class="module' + (lk ? " locked" : "") + (dn ? " done" : "") + '"><button data-go="c' + c.n + '-video"' + (lk ? " disabled" : "") + '><span class="mnum">' + (dn ? "✓" : c.n) + '</span><span class="mt"><strong>' + esc(c.title) + "</strong><small>" + c.mins + " min · Game: " + esc(c.game.name) + " · Badge: " + esc(c.game.badge) + '</small></span><span class="msteps">' + steps + "</span>" + (lk ? '<span class="lock">Locked</span>' : dn ? '<span class="stars-sm">' + "★".repeat(S.stars[c.n]) + "</span>" : "") + "</button></li>";
    }).join("");
    return '<div class="col wide"><section class="hero"><div><p class="sub">' + esc(CFG.orgName || "") + " · " + (x ? "Welcome back, " + esc((ME.full_name || "").split(" ")[0]) : "Start from zero. No experience needed.") + '</p><h1>Lean Six Sigma White Belt: Walk the Kaizen Trail</h1><p>Eight short chapters. Each one has a video, a simple story, quick questions and a game. Finish them all to earn your White Belt.</p><div class="hero-actions"><button class="primary" data-go="' + nu + '">' + (x ? "Continue where I left off" : "Start the course") + "</button>" + ring(pct) + "</div></div>" + MIA + "</section>" +
      '<div class="path-banner" style="--c:' + t.color + '"><div><small>Your learning path</small><strong>' + esc(t.path) + " for " + esc(t.label) + "</strong><p>" + esc(t.design) + '</p></div><dl><div><dt>Chapters</dt><dd>' + (t.sequence === "open" ? "All open" : "One at a time") + "</dd></div><div><dt>Required</dt><dd>" + t.required.map(function (r) { return LESSONS.filter(function (l) { return l[0] === r; })[0][1]; }).join(", ") + "</dd></div><div><dt>Target</dt><dd>" + t.weeks + (t.weeks === 1 ? " week" : " weeks") + "</dd></div></dl></div>" +
      '<div class="trail" aria-label="Trail map"><svg viewBox="0 0 900 220"><path class="path" d="' + pathD + '"/>' + stops + "</svg></div>" +
      '<div class="grid2"><div><h2 class="sec">Syllabus</h2><ol class="modules">' + modules + '</ol></div><aside><div class="card"><small>Time</small>' + esc(C.meta.duration) + '</div><div class="card"><small>Level</small>Beginner. No experience needed.</div><div class="card"><small>Finish line</small>' + CH.length + ' games, final check (10 of 12) and certificate</div><div class="card"><small>Your guide</small>Mia from Mia’s Lemonade Stand explains every idea first as a simple story.</div><h3>Skills you’ll gain</h3><div class="skills">' + (C.skills || []).map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</div></aside></div>" +
      '<h2 class="sec">How every chapter works</h2><ol class="loop">' + C.lms.loop.map(function (l) { return "<li><strong>" + esc(l[0]) + "</strong>" + esc(l[1]) + "<em>" + esc(l[3]) + "</em></li>"; }).join("") + "</ol>" +
      '<h2 class="sec">What you’ll learn</h2><ul class="lo">' + C.outcomes.map(function (o) { return "<li><b>" + esc(o.verb) + "</b><span>" + esc(o.text.replace(/^\w+ /, "")) + "</span></li>"; }).join("") + "</ul>" + navFoot("home") + "</div>";
  };
  V.me = function () {
    var t = T(), m = P.summary(S), L = levelOf(m.xp);
    return '<div class="col"><p class="crumb">My profile</p><h1>' + esc(ME.full_name || ME.email) + '</h1><div class="kpis">' +
      kpi("XP", m.xp) + kpi("Level", L.cur[1]) + kpi("Badges", m.badges + " of " + (CH.length + 1)) + kpi("Streak", m.streak + " days") + "</div>" +
      '<table class="kv"><tbody>' + [["Email", ME.email], ["Role", roleLabel(ME.role)], ["Experience tier", t.label + " (" + t.experience + ")"], ["Learning path", t.path], ["Department", ME.department || "–"], ["Started", fmtDate(S.started)], ["Last active", fmtDate(S.last)], ["Final check", S.finalPassed ? "Passed, " + S.finalScore + " of 12" : (S.attempts ? S.attempts + " of " + t.attempts + " attempts used" : "Not taken yet")]].map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<h2 class="sec">Badges</h2><div class="badges">' + badges().map(function (b) { return '<div class="bdg' + (b.on ? "" : " off") + '"><div class="badge-ico">' + b.ch + "</div>" + esc(b.name) + "</div>"; }).join("") + "</div>" +
      '<div class="actions-row"><button data-act="theme">Light or dark</button><button data-act="signout">Sign out</button></div></div>';
  };
  V.welcome = function () {
    var w = C.welcome;
    return '<div class="col"><p class="crumb">Start here · Watch · ' + w.mins + " min</p><h1>" + esc(w.title) + "</h1>" + player(w.title, w.mins, "welcome") + script(w.scenes) + navFoot("welcome", doneBtn("welcome", "Mark as watched", C.xp.welcome)) + "</div>";
  };
  function chView(n, type) {
    var c = ch(n), v = "c" + n + "-" + type;
    if (!c) return V.home();
    if (!chOpen(n)) return locked(v);
    if (type === "video") return '<div class="col">' + crumb(c, "Watch", c.video.mins + " min", type) + "<h1>" + esc(c.video.title) + "</h1>" + player(c.video.title, c.video.mins, String(n)) + script(c.video.scenes) + navFoot(v, doneBtn(v, "Mark as watched", C.xp.video)) + "</div>";
    if (type === "reading") return '<div class="col">' + crumb(c, "Read", "5 min", type) + "<h1>" + esc(c.title) + '</h1><p class="meta-line">Sources: ' + c.src.map(esc).join("; ") + '</p><div class="objectives"><h3>In this chapter you will</h3><ul>' + c.objectives.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + "</ul></div>" +
      '<h2 class="sec">The simple story</h2><div class="story">' + MIA + "<div><small>Mia’s Lemonade Stand</small><h3>" + esc(c.kid.title) + "</h3><ol>" + c.kid.story.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></div></div>" +
      '<div class="words">' + c.kid.words.map(function (w) { return '<div class="word"><strong>' + esc(w[0]) + "</strong>" + esc(w[1]) + "</div>"; }).join("") + "</div>" +
      '<h2 class="sec">At work</h2><p class="lead">' + esc(c.intro) + "</p>" + c.body +
      '<h2 class="sec">Remember</h2><ul class="checks">' + c.takeaways.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" + navFoot(v, doneBtn(v, "Mark as read", C.xp.reading)) + "</div>";
    if (type === "practice") return '<div class="col">' + crumb(c, "Answer", "2 min", type) + '<h1>Quick check</h1><p class="lead">Two small questions. You can’t fail: every answer teaches you something.</p><div id="pq">' +
      c.practice.map(function (q, i) { return '<fieldset class="q" data-q="' + i + '"><legend>' + (i + 1) + ". " + esc(q.q) + "</legend>" + q.o.map(function (o, k) { return '<button class="opt" data-pick="' + k + '">' + esc(o) + "</button>"; }).join("") + '<p class="fb" aria-live="polite"></p></fieldset>'; }).join("") +
      "</div>" + navFoot(v, S.done[v] ? '<span class="status-done">✓ Completed</span>' : '<span class="meta-line" id="pqHint">Answer both to earn +' + C.xp.practice + " XP</span>") + "</div>";
    if (type === "game") return '<div class="col">' + crumb(c, "Play", "5 min") + "<h1>Game: " + esc(c.game.name) + '</h1><div id="game"></div>' + navFoot(v) + "</div>";
    if (type === "reflect") return '<div class="col">' + crumb(c, "Reflect", "5 min", type) + '<h1>Try it at work</h1><p class="lead">' + esc(c.tryIt) + '</p><label for="note" class="meta-line">Your notes (saved to your account)</label><textarea id="note" rows="6" data-note="' + n + '">' + esc(S.notes[n] || "") + "</textarea>" +
      '<h2 class="sec">Chapter ' + n + ' recap</h2><ul class="checks">' + c.takeaways.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" + navFoot(v, doneBtn(v, "Save my reflection", 0)) + "</div>";
    return V.home();
  }
  V.final = function () {
    if (!finalOpen()) return '<div class="col"><h1>Final check is locked</h1><p class="lead">Win all ' + CH.length + ' chapter games to unlock the final check.</p><button class="primary" data-go="' + nextUp() + '">Go to my next step</button></div>';
    var max = T().attempts, left = max - S.attempts;
    var h = '<div class="col"><p class="crumb">Finish · Final check · 15 min</p><h1>Final check</h1><p class="lead">12 questions. You need 10 correct to pass. You have ' + Math.max(left, 0) + " of " + max + " attempts left.</p>";
    if (S.finalPassed) h += '<p class="banner">You passed with ' + S.finalScore + " of 12. Your certificate is ready.</p>";
    else if (left <= 0) h += '<p class="banner">You have used all ' + max + " attempts. Please ask your administrator to reset your attempts.</p>";
    else {
      var order = shuffle(C.quiz.map(function (_, i) { return i; }));
      h += '<form id="fq" onsubmit="return false">' + order.map(function (qi, i) {
        var q = C.quiz[qi];
        return '<fieldset class="q" data-qi="' + qi + '"><legend>' + (i + 1) + ". " + esc(q.q) + "</legend>" + q.o.map(function (o, k) { return '<label class="opt radio"><input type="radio" name="f' + qi + '" value="' + k + '"> ' + esc(o) + "</label>"; }).join("") + '<p class="fb"></p></fieldset>';
      }).join("") + '</form><button class="primary" data-act="submit">Submit my answers</button> <p id="fres" class="lead" aria-live="polite"></p>';
    }
    return h + navFoot("final") + "</div>";
  };
  V.worksheet = function () {
    return '<div class="col"><p class="crumb">Finish · Reflection worksheet</p><h1>Reflection worksheet</h1><p class="lead">Bring your chapter notes together. Print this page and attach it to your acknowledgment.</p>' +
      C.reflection.map(function (r, i) { return '<label for="ws' + i + '"><strong>' + (i + 1) + ". " + esc(r) + '</strong></label><textarea id="ws' + i + '" rows="4" data-ws="' + i + '">' + esc(S.ws[i] || "") + "</textarea><br><br>"; }).join("") +
      '<button data-act="print">Print worksheet</button>' + navFoot("worksheet", doneBtn("worksheet", "Mark worksheet complete", 0)) + "</div>";
  };
  V.cert = function () {
    if (!certOpen()) return '<div class="col"><h1>Certificate is locked</h1><p class="lead">Pass the final check to unlock your certificate.</p><button class="primary" data-go="' + nextUp() + '">Go to my next step</button></div>';
    var d = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    var nm = S.name || ME.full_name || "";
    return '<div class="col"><p class="crumb">Finish · Certificate</p><h1>Your certificate</h1><label for="cname" class="meta-line">Type your full name as it should appear</label><input type="text" id="cname" value="' + esc(nm) + '" autocomplete="name"><br><br>' +
      '<div class="cert-wrap"><div class="cert"><p class="meta-line">' + esc(CFG.orgName || C.meta.org) + '</p><h2>Certificate of Completion</h2><p>This certifies that</p><div class="name" id="cnameOut">' + esc(nm || "Your name") + '</div><p>has completed <strong>Lean Six Sigma White Belt Awareness Training</strong><br>' + (S.finalScore ? "with a final check score of " + S.finalScore + " of 12, " : "") + "on " + d + '.</p><div class="sig"><div>Training and Development</div><div>Control number ' + esc(C.meta.control) + "</div></div></div></div><br>" +
      '<button class="primary" data-act="printcert">Print or save as PDF</button>' + navFoot("cert") + "</div>";
  };
  V.info = function () {
    var m = C.meta;
    return '<div class="col"><p class="crumb">Resources</p><h1>About this course</h1><table class="kv"><tbody>' +
      [["Control number", m.control + " (draft)"], ["Document owner", m.owner], ["Prepared by", m.preparedBy], ["Reviewed by", m.reviewedBy], ["Approved by", m.approvedBy], ["Effectivity", m.effectivity], ["Audience", m.audience], ["Time", m.duration], ["Completion", m.passMark]].map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<h2 class="sec">Course basis</h2><p>' + esc(m.basis) + '</p><div class="table-wrap"><table class="kv"><thead><tr><th>Chapter</th><th>CSSC manual (2018)</th><th>ASQ resources</th><th>LinkedIn path topic</th></tr></thead><tbody>' + C.framework.map(function (r) { return "<tr>" + r.map(function (x) { return "<td>" + esc(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
      '<h2 class="sec">Course objectives</h2><ol>' + C.objectives.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + '</ol><h2 class="sec">Learning outcomes</h2><ul class="lo">' + C.outcomes.map(function (o) { return "<li><b>" + esc(o.verb) + "</b><span>" + esc(o.text.replace(/^\w+ /, "")) + "</span></li>"; }).join("") + '</ul><p class="note">' + esc(m.controlNote) + ".</p></div>";
  };
  function kv(rows, h1, h2) { return '<div class="table-wrap"><table class="kv">' + (h1 ? "<thead><tr><th>" + h1 + "</th><th>" + h2 + "</th></tr></thead>" : "") + "<tbody>" + rows.map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table></div>"; }
  V.glossary = function () { return '<div class="col"><p class="crumb">Resources</p><h1>Glossary</h1><dl class="gl">' + C.glossary.map(function (g) { return "<dt>" + esc(g[0]) + "</dt><dd>" + esc(g[1]) + "</dd>"; }).join("") + "</dl></div>"; };
  V.refs = function () { return '<div class="col"><p class="crumb">Resources</p><h1>References</h1><ol>' + C.references.map(function (r) { return "<li>" + esc(r[0]) + (r[1] ? ' <a href="' + esc(r[1]) + '" target="_blank" rel="noopener">' + esc(r[1]) + "</a>" : "") + "</li>"; }).join("") + "</ol></div>"; };
  V.guide = function () {
    var h = '<div class="col"><p class="crumb">Resources</p><h1>Printable self-paced guide</h1><p class="lead">The whole course on one page: stories, video scripts, readings, questions with answers, and game designs.</p><button class="primary no-print" data-act="print">Print or save as PDF</button>' + V.info().replace(/^<div class="col">/, "").replace(/<\/div>$/, "");
    CH.forEach(function (c) {
      h += '<section class="guide-ch"><p class="crumb">Chapter ' + c.n + " of " + CH.length + "</p><h1>" + esc(c.title) + '</h1><div class="objectives"><h3>Objectives</h3><ul>' + c.objectives.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + "</ul></div>" +
        '<h2 class="sec">The simple story: ' + esc(c.kid.title) + "</h2><ol>" + c.kid.story.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
        '<h2 class="sec">Video: ' + esc(c.video.title) + " (" + c.video.mins + " min)</h2>" + script(c.video.scenes).replace(/<h2[^>]*>.*?<\/h2>/, "") +
        '<h2 class="sec">At work</h2><p>' + esc(c.intro) + "</p>" + c.body +
        '<h2 class="sec">Quick check</h2><ol>' + c.practice.map(function (q) { return "<li>" + esc(q.q) + " <em>Answer: " + esc(q.o[q.a]) + ".</em> " + esc(q.why) + "</li>"; }).join("") + "</ol>" +
        '<h2 class="sec">Game: ' + esc(c.game.name) + "</h2><p>" + esc(c.game.how) + " Badge: " + esc(c.game.badge) + ".</p>" +
        '<h2 class="sec">Try it at work</h2><p>' + esc(c.tryIt) + "</p></section>";
    });
    if (can("design.view")) h += '<section class="guide-ch"><h1>Final check answer key</h1><ol>' + C.quiz.map(function (q) { return "<li>" + esc(q.q) + " <em>Answer: " + esc(q.o[q.a]) + ".</em> " + esc(q.why) + "</li>"; }).join("") + "</ol></section>";
    return h + "</div>";
  };

  // ---------- game engine ----------
  function starsFor(m) { return m <= 1 ? 3 : m <= 3 ? 2 : 1; }
  function renderGame(c) {
    var G = c.game, root = $("#game"), g = { i: 0, m: 0 }, t = T(), timer = null;
    var total = G.type === "sort" ? G.items.length : G.type === "quiz" ? G.questions.length : G.type === "match" ? G.pairs.length : G.type === "order" ? G.items.length : 0;
    var par = Math.max(30, (total || 6) * 7);
    function secs() { return g.t0 ? Math.round((Date.now() - g.t0) / 1000) : 0; }
    function top(progress) {
      return '<div class="game-top"><span class="gname">' + esc(G.name) + '</span><div class="gstats"><span>Mistakes: ' + g.m + "</span>" + (total ? "<span>" + Math.min(g.i, total) + " / " + total + "</span>" : "") + (t.challenge ? '<span class="gtime" id="gtime">⏱ ' + secs() + "s / par " + par + "s</span>" : "") + "</div></div>" + (total ? '<div class="gprog"><i style="width:' + (progress * 100) + '%"></i></div>' : "");
    }
    function intro() {
      var best = S.stars[c.n];
      root.innerHTML = '<div class="game">' + top(0) + '<div class="how"><strong>How to play.</strong> ' + esc(G.how) + "</div>" +
        (t.hints && G.tip ? '<div class="tip">' + MIA + "<p><strong>Mia’s tip:</strong> " + esc(G.tip) + "</p></div>" : "") +
        (t.challenge ? '<p class="challenge">Challenge mode is on for your path. Finish in under ' + par + "s with at most 1 mistake for <b>+" + (C.xp.bonus || 15) + " bonus XP</b>.</p>" : "") +
        "<p>Win a badge: <strong>" + esc(G.badge) + "</strong>. Fewer mistakes, more stars. 3 stars = " + C.xp.game[2] + " XP." + (best ? " Your best: " + "★".repeat(best) + "." : "") + '</p><button class="primary" id="gstart">Start game</button></div>';
      $("#gstart").onclick = start;
    }
    function fb(ok, msg) { var f = $(".gfb", root); f.className = "gfb " + (ok ? "ok" : "no"); f.textContent = msg; var card = $(".gcard", root); if (card) { card.classList.remove("shake", "pop"); void card.offsetWidth; card.classList.add(ok ? "pop" : "shake"); } }
    var items, right;
    function start() {
      g = { i: 0, m: 0, path: [], t0: Date.now() };
      if (G.type === "sort") items = shuffle(G.items);
      if (G.type === "match") right = shuffle(G.pairs.map(function (p, i) { return i; }));
      if (G.type === "order") items = shuffle(G.items.map(function (_, i) { return i; }));
      if (G.type === "branch") g.node = G.start;
      clearInterval(timer);
      if (t.challenge) timer = setInterval(function () { var e = $("#gtime"); if (!e || !document.body.contains(root)) return clearInterval(timer); e.textContent = "⏱ " + secs() + "s / par " + par + "s"; e.classList.toggle("over", secs() > par); }, 500);
      step();
    }
    function step() {
      var h = '<div class="game">';
      if (G.type === "sort") {
        if (g.i >= items.length) return end();
        var it = items[g.i], letters = G.buckets.every(function (b) { return b.length <= 2; });
        h += top(g.i / total) + '<div class="gcard">' + esc(it[0]) + '</div><div class="gbtns' + (letters ? " letters" : "") + '">' + G.buckets.map(function (b, k) { return '<button data-b="' + k + '">' + esc(b) + "</button>"; }).join("") + '</div><p class="gfb" aria-live="polite"></p></div>';
        root.innerHTML = h;
        $$("[data-b]", root).forEach(function (b) { b.onclick = function () { if (+b.dataset.b === it[1]) { fb(true, "Correct!"); g.i++; setTimeout(step, 550); } else { g.m++; fb(false, "Not quite. Try another one."); b.disabled = true; } }; });
      } else if (G.type === "quiz") {
        if (g.i >= G.questions.length) return end();
        var q = G.questions[g.i], opts = shuffle(q.o.map(function (_, k) { return k; }));
        h += top(g.i / total) + '<div class="gcard">' + esc(q.q) + '</div><div class="gbtns">' + opts.map(function (k) { return '<button data-k="' + k + '">' + esc(q.o[k]) + "</button>"; }).join("") + '</div><p class="gfb" aria-live="polite"></p></div>';
        root.innerHTML = h;
        $$("[data-k]", root).forEach(function (b) { b.onclick = function () { if (+b.dataset.k === q.a) { fb(true, "Correct! " + q.o[q.a] + "."); g.i++; setTimeout(step, 700); } else { g.m++; fb(false, "Not quite. Look again."); b.disabled = true; } }; });
      } else if (G.type === "match") {
        if (g.i >= G.pairs.length) return end();
        g.done = g.done || {};
        h += top(g.i / total) + '<p class="meta-line">Tap an item on the left, then its match on the right.</p><div class="match"><div class="colm">' + G.pairs.map(function (p, i) { return '<button data-l="' + i + '"' + (g.done[i] ? ' class="ok" disabled' : "") + ">" + esc(p[0]) + "</button>"; }).join("") + '</div><div class="colm">' + right.map(function (i) { return '<button data-r="' + i + '"' + (g.done[i] ? ' class="ok" disabled' : "") + ">" + esc(G.pairs[i][1]) + "</button>"; }).join("") + '</div></div><p class="gfb" aria-live="polite"></p></div>';
        root.innerHTML = h;
        var sel = null;
        $$("[data-l]", root).forEach(function (b) { b.onclick = function () { $$("[data-l]", root).forEach(function (x) { x.classList.remove("sel"); }); b.classList.add("sel"); sel = +b.dataset.l; }; });
        $$("[data-r]", root).forEach(function (b) { b.onclick = function () {
          if (sel === null) { fb(false, "First tap an item on the left."); return; }
          if (+b.dataset.r === sel) { g.done[sel] = true; g.i++; fb(true, "Matched!"); setTimeout(step, 450); }
          else { g.m++; b.classList.add("bad"); fb(false, "Those don’t match. Try again."); setTimeout(function () { b.classList.remove("bad"); }, 600); }
        }; });
      } else if (G.type === "order") {
        if (g.i >= G.items.length) return end();
        h += top(g.i / total) + '<p class="meta-line">' + esc(G.prompt || "Tap from biggest to smallest.") + '</p><div class="order-done">' + G.items.slice(0, g.i).map(function (tx, k) { return "<span>" + (k + 1) + ". " + esc(tx) + "</span>"; }).join("") + '</div><div class="gbtns">' + items.filter(function (k) { return k >= g.i; }).map(function (k) { return '<button data-o="' + k + '">' + esc(G.items[k]) + "</button>"; }).join("") + '</div><p class="gfb" aria-live="polite"></p></div>';
        root.innerHTML = h;
        $$("[data-o]", root).forEach(function (b) { b.onclick = function () { if (+b.dataset.o === g.i) { g.i++; step(); var f = $(".gfb", root); if (f && g.i < G.items.length) { f.className = "gfb ok"; f.textContent = "Yes! Keep going."; } } else { g.m++; fb(false, "Not the next one. Look again."); } }; });
      } else if (G.type === "branch") {
        var node = G.nodes[g.node];
        h += top(0) + (g.path.length ? '<p class="branch-path">Your choices so far: ' + g.path.length + "</p>" : "") + '<p class="branch-text">' + esc(node.t) + "</p>";
        if (node.end === "win") { root.innerHTML = h + "</div>"; return setTimeout(end, 900); }
        if (node.end === "retry") h += '<p class="gfb no">That path didn’t work out.</p><div class="gbtns"><button id="gback">Go back and choose again</button></div></div>';
        else h += '<div class="gbtns">' + node.c.map(function (x, k) { return '<button data-c="' + k + '">' + esc(x[0]) + "</button>"; }).join("") + "</div></div>";
        root.innerHTML = h;
        var back = $("#gback"); if (back) back.onclick = function () { g.node = g.path.pop(); step(); };
        $$("[data-c]", root).forEach(function (b) { b.onclick = function () { var to = node.c[+b.dataset.c][1]; if (G.nodes[to].end === "retry") g.m++; g.path.push(g.node); g.node = to; step(); }; });
      }
    }
    function end() {
      clearInterval(timer);
      var st = starsFor(g.m), prev = S.stars[c.n] || 0, beforeXp = xpTotal(), lvB = levelOf(beforeXp).cur[0], first = !prev, took = secs();
      var bonus = t.challenge && took <= par && g.m <= 1;
      if (st > prev) S.stars[c.n] = st;
      S.bonus = S.bonus || {};
      var newBonus = bonus && !S.bonus[c.n]; if (bonus) S.bonus[c.n] = true;
      stamp(); save();
      var gain = xpTotal() - beforeXp; hud(); renderSide();
      root.innerHTML = '<div class="game gend"><p class="gname" style="font:700 26px var(--serif)">' + (g.m === 0 ? "Perfect run!" : "Game complete!") + '</p><div class="stars" aria-label="' + st + ' of 3 stars">' + [1, 2, 3].map(function (k) { return k <= st ? "★" : '<span class="off">★</span>'; }).join("") + "</div><p>Mistakes: " + g.m + (t.challenge ? " · Time: " + took + "s" : "") + (gain ? " · <strong>+" + gain + " XP</strong>" : "") + "</p>" +
        (newBonus ? '<p class="banner">Challenge beaten! +' + (C.xp.bonus || 15) + " bonus XP.</p>" : "") +
        (first ? '<div class="badge-big"><span class="badge-ico">' + c.n + "</span>Badge earned: " + esc(G.badge) + "</div>" : "") +
        (c.n < CH.length && first && t.sequence === "linear" ? '<p class="banner">Chapter ' + (c.n + 1) + " is now unlocked on the trail!</p>" : "") + (finalOpen() && first ? '<p class="banner">All games done. The final check is unlocked!</p>' : "") +
        '<div class="actions"><button id="gagain">Play again</button><button class="primary" data-go="c' + c.n + '-reflect">Next: Reflect</button></div></div>';
      $("#gagain").onclick = start;
      var lv = levelOf(xpTotal()).cur;
      if (lv[0] > lvB) toast("Level up! You are now a <b>" + esc(lv[1]) + "</b>");
      else if (first) toast("Badge earned: <b>" + esc(G.badge) + "</b>");
    }
    intro();
  }

  // ---------- team + admin views ----------
  function kpi(label, val, sub) { return '<div class="kpi"><small>' + esc(label) + "</small><strong>" + esc(val) + "</strong>" + (sub ? "<span>" + esc(sub) + "</span>" : "") + "</div>"; }
  function bar(pct) { return '<span class="pbar" title="' + pct + '%"><i style="width:' + pct + '%"></i></span> ' + pct + "%"; }
  function loadUsers() { return Store.listUsers(ME).then(function (u) { USERS_CACHE = u; return u; }); }
  function userName(id) { var u = (USERS_CACHE || []).filter(function (x) { return x.id === id; })[0]; return u ? u.full_name || u.email : "–"; }
  var filt = { tier: "", status: "", q: "" };

  function teamTable(list, admin) {
    var rows = list.filter(function (u) {
      if (filt.tier && u.tier !== filt.tier) return false;
      if (filt.status && u.summary.status !== filt.status) return false;
      if (filt.q && (u.full_name + " " + u.email + " " + (u.department || "")).toLowerCase().indexOf(filt.q.toLowerCase()) < 0) return false;
      return true;
    });
    return '<div class="filters"><input type="search" id="fq-q" placeholder="Search name, email or department" value="' + esc(filt.q) + '"><select id="fq-tier"><option value="">All tiers</option>' + PL.tiers.map(function (t) { return '<option value="' + t.id + '"' + (filt.tier === t.id ? " selected" : "") + ">" + esc(t.label) + "</option>"; }).join("") + '</select><select id="fq-status"><option value="">All statuses</option>' + ["Not started", "In progress", "Completed"].map(function (s) { return "<option" + (filt.status === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></div>" +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Learner</th><th>Tier</th><th>Department</th><th>Status</th><th>Progress</th><th>XP</th><th>Badges</th><th>Final</th><th>Streak</th><th>Last active</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (u) {
        var m = u.summary;
        return "<tr" + (u.active === false ? ' class="inactive"' : "") + "><td><strong>" + esc(u.full_name || "–") + "</strong><small>" + esc(u.email) + "</small></td><td>" + tierChip(u.tier) + "</td><td>" + esc(u.department || "–") + '</td><td><span class="st st-' + m.status.replace(/\s/g, "").toLowerCase() + '">' + m.status + "</span></td><td>" + bar(m.percent) + "</td><td>" + m.xp + "</td><td>" + m.badges + "</td><td>" + (m.final_passed ? m.final_score + "/12" : m.attempts ? "Not yet (" + m.attempts + ")" : "–") + "</td><td>" + m.streak + "</td><td>" + fmtDate(m.last) + "</td></tr>";
      }).join("") : '<tr><td colspan="10">No learners match.</td></tr>') + "</tbody></table></div>";
  }
  function kpisFor(list) {
    var L = list.filter(function (u) { return u.role === "learner" || u.summary.xp > 0; });
    var started = L.filter(function (u) { return u.summary.xp > 0; }).length, done = L.filter(function (u) { return u.summary.final_passed; });
    var avg = done.length ? (done.reduce(function (a, u) { return a + (u.summary.final_score || 0); }, 0) / done.length).toFixed(1) : "–";
    return '<div class="kpis">' + kpi("Enrolled", L.length) + kpi("Started", started, L.length ? Math.round(started / L.length * 100) + "%" : "") + kpi("Completed", done.length, L.length ? Math.round(done.length / L.length * 100) + "% completion" : "") + kpi("Average final score", avg, "of 12") + "</div>";
  }
  var A = {};
  A.team = function (el) {
    loadUsers().then(function (list) {
      list = list.filter(function (u) { return u.id !== ME.id; });
      el.innerHTML = '<div class="col wide"><p class="crumb">' + (ME.role === "admin" ? "All learners" : "My team") + '</p><h1>Learner progress</h1><p class="lead">' + (ME.role === "admin" ? "Everyone in the platform." : "Learners who have you as their Kaizen Coach.") + "</p>" + kpisFor(list) + teamTable(list) + "</div>";
      bindFilters(function () { A.team(el); });
    });
  };
  function bindFilters(re) {
    var q = $("#fq-q"); if (q) q.oninput = function () { filt.q = q.value; clearTimeout(q._t); q._t = setTimeout(function () { re(); setTimeout(function () { var n = $("#fq-q"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0); }, 250); };
    var t = $("#fq-tier"); if (t) t.onchange = function () { filt.tier = t.value; re(); };
    var s = $("#fq-status"); if (s) s.onchange = function () { filt.status = s.value; re(); };
  }
  function opts(list, val) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val == null ? "" : val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function coachOpts(val) { return opts([["", "No coach"]].concat((USERS_CACHE || []).filter(function (u) { return (u.role === "coach" || u.role === "admin") && u.active !== false; }).map(function (u) { return [u.id, u.full_name || u.email]; })), val); }
  var TIER_OPTS = function () { return PL.tiers.map(function (t) { return [t.id, t.label]; }); };
  var ROLE_OPTS = function () { return PL.roles.map(function (r) { return [r.id, r.label]; }); };

  A["admin/users"] = function (el) {
    loadUsers().then(function (list) {
      el.innerHTML = '<div class="col wide"><p class="crumb">Administration</p><h1>People and roles</h1><p class="lead">Change a person’s role, experience tier or coach. Changes apply the next time their page loads.</p>' + kpisFor(list) +
        '<div class="filters"><input type="search" id="fq-q" placeholder="Search" value="' + esc(filt.q) + '"><select id="fq-tier"><option value="">All tiers</option>' + opts(TIER_OPTS(), filt.tier) + '</select><button class="primary" data-go="admin/invites">Invite learners</button></div>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>Person</th><th>Role</th><th>Experience tier</th><th>Department</th><th>Coach</th><th>Progress</th><th>Actions</th></tr></thead><tbody>' +
        list.filter(function (u) { return (!filt.tier || u.tier === filt.tier) && (!filt.q || (u.full_name + " " + u.email + " " + (u.department || "")).toLowerCase().indexOf(filt.q.toLowerCase()) >= 0); }).map(function (u) {
          var self = u.id === ME.id;
          return '<tr data-uid="' + u.id + '"' + (u.active === false ? ' class="inactive"' : "") + "><td><strong>" + esc(u.full_name || "–") + "</strong><small>" + esc(u.email) + (u.active === false ? " · deactivated" : "") + '</small></td><td><select data-f="role"' + (self ? ' disabled title="You cannot change your own role"' : "") + ">" + opts(ROLE_OPTS(), u.role) + '</select></td><td><select data-f="tier">' + opts(TIER_OPTS(), u.tier) + '</select></td><td><input data-f="department" value="' + esc(u.department || "") + '" size="12"></td><td><select data-f="coach_id">' + coachOpts(u.coach_id) + "</select></td><td>" + bar(u.summary.percent) + '</td><td class="acts"><button data-uact="reset" title="Reset final-check attempts">Reset attempts</button>' + (self ? "" : '<button data-uact="' + (u.active === false ? "activate" : "deactivate") + '">' + (u.active === false ? "Reactivate" : "Deactivate") + "</button>") + "</td></tr>";
        }).join("") + "</tbody></table></div></div>";
      bindFilters(function () { A["admin/users"](el); });
      $$("tr[data-uid]", el).forEach(function (tr) {
        var id = tr.dataset.uid;
        $$("[data-f]", tr).forEach(function (f) { f.onchange = function () { var p = {}; p[f.dataset.f] = f.value || null; Store.updateUser(ME, id, p).then(function () { toast("Saved"); }, err); }; });
        $$("[data-uact]", tr).forEach(function (b) { b.onclick = function () {
          var a = b.dataset.uact;
          if (a === "reset") Store.resetAttempts(ME, id).then(function () { toast("Final-check attempts reset"); }, err);
          else Store.updateUser(ME, id, { active: a === "activate" }).then(function () { toast(a === "activate" ? "Reactivated" : "Deactivated"); A["admin/users"](el); }, err);
        }; });
      });
    });
  };
  function inviteText(inv) {
    var url = location.origin + location.pathname;
    return "Hi " + (inv.full_name || "") + ",\n\nYou are invited to the Lean Six Sigma White Belt course, The Kaizen Trail, on " + (CFG.orgName || "our") + " learning platform.\n\nYour learning path: " + tierOf(inv.tier).path + " (" + tierOf(inv.tier).label + ").\n\n1. Open " + url + "\n2. Sign in with this email address: " + inv.email + "\n" + (Store.mode === "supabase" ? "3. Click the sign-in link we email you.\n" : "") + "\nIt takes about 3.5 hours in short sessions. Have fun on the trail!\n";
  }
  A["admin/invites"] = function (el) {
    Promise.all([loadUsers(), Store.listInvites()]).then(function (r) {
      var invites = r[1];
      el.innerHTML = '<div class="col wide"><p class="crumb">Administration</p><h1>Invite learners</h1><p class="lead">Only invited emails can sign in. Pick the experience tier from the person’s background; it sets their learning path.</p>' +
        '<form id="invForm" class="form-grid" onsubmit="return false"><label>Work email<input name="email" type="email" required placeholder="name@company.com"></label><label>Full name<input name="full_name" required></label><label>Department<input name="department"></label>' +
        '<label>Years of work experience<input name="years" type="number" min="0" max="60" step="0.5"></label><label>Background<select name="background"><option value="same">Same field or industry</option><option value="shifter">Shifting from another career</option></select></label>' +
        '<label>Experience tier<select name="tier">' + opts(TIER_OPTS(), "newbie") + '</select><small id="tierWhy"></small></label><label>Role<select name="role">' + opts(ROLE_OPTS(), "learner") + '</select></label><label>Kaizen Coach<select name="coach_id">' + coachOpts("") + '</select></label><div class="form-actions"><button class="primary" type="submit">Send invite</button></div></form>' +
        '<details class="bulk"><summary>Invite many people at once (CSV)</summary><p class="meta-line">One person per line: email, full name, department, years of experience, role (optional), background (optional: shifter). Tier is suggested from the years.</p><textarea id="bulk" rows="5" placeholder="maria@company.com, Maria Santos, Payroll, 0.5\njun@company.com, Jun Cruz, Tax, 4, learner\nlea@company.com, Lea Reyes, HR, 6, learner, shifter"></textarea><button id="bulkBtn">Invite all</button></details>' +
        '<h2 class="sec">Pending and accepted invites</h2><div class="table-wrap"><table class="data"><thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Tier</th><th>Coach</th><th>Invited</th><th>Status</th><th></th></tr></thead><tbody>' +
        (invites.length ? invites.map(function (i) { return "<tr><td>" + esc(i.email) + "</td><td>" + esc(i.full_name || "") + "</td><td>" + esc(roleLabel(i.role)) + "</td><td>" + tierChip(i.tier) + "</td><td>" + esc(i.coach_id ? userName(i.coach_id) : "–") + "</td><td>" + fmtDate(i.created_at) + "</td><td>" + (i.accepted_at ? '<span class="st st-completed">Joined</span>' : '<span class="st st-inprogress">Pending</span>') + '</td><td class="acts">' + (i.accepted_at ? "" : '<a class="btnlike" href="mailto:' + encodeURIComponent(i.email) + "?subject=" + encodeURIComponent("Your invite: Lean Six Sigma White Belt, The Kaizen Trail") + "&body=" + encodeURIComponent(inviteText(i)) + '">Email invite</a><button data-copy="' + esc(i.email) + '">Copy message</button><button data-revoke="' + esc(i.email) + '">Revoke</button>') + "</td></tr>"; }).join("") : '<tr><td colspan="8">No invites yet.</td></tr>') + "</tbody></table></div></div>";
      var f = $("#invForm");
      function suggest() { var t = PL.suggestTier(f.years.value, f.background.value); f.tier.value = t; $("#tierWhy").textContent = "Suggested: " + tierOf(t).label + " (" + tierOf(t).experience + ")"; }
      f.years.oninput = suggest; f.background.onchange = suggest; suggest();
      f.onsubmit = function () {
        var inv = { email: f.email.value, full_name: f.full_name.value, department: f.department.value, years: f.years.value === "" ? "" : +f.years.value, tier: f.tier.value, role: f.role.value, coach_id: f.coach_id.value || null };
        Store.invite(ME, inv).then(function () { toast("Invite saved for <b>" + esc(inv.email) + "</b>"); A["admin/invites"](el); }, err);
        return false;
      };
      $("#bulkBtn").onclick = function () {
        var lines = $("#bulk").value.split(/\n/).map(function (l) { return l.split(",").map(function (x) { return x.trim(); }); }).filter(function (p) { return p[0]; });
        var jobs = lines.map(function (p) { var yrs = p[3] === undefined || p[3] === "" ? "" : +p[3]; return Store.invite(ME, { email: p[0], full_name: p[1] || "", department: p[2] || "", years: yrs, role: p[4] || "learner", tier: PL.suggestTier(yrs, p[5]), coach_id: null }).then(function () { return null; }, function (e) { return p[0] + ": " + e.message; }); });
        Promise.all(jobs).then(function (res) { var bad = res.filter(Boolean); toast((lines.length - bad.length) + " invited" + (bad.length ? ", " + bad.length + " skipped" : "")); if (bad.length) alertBox(bad.join("\n")); A["admin/invites"](el); });
      };
      $$("[data-revoke]", el).forEach(function (b) { b.onclick = function () { Store.revokeInvite(ME, b.dataset.revoke).then(function () { toast("Invite revoked"); A["admin/invites"](el); }, err); }; });
      $$("[data-copy]", el).forEach(function (b) { b.onclick = function () { var i = invites.filter(function (x) { return x.email === b.dataset.copy; })[0]; (navigator.clipboard ? navigator.clipboard.writeText(inviteText(i)) : Promise.reject()).then(function () { toast("Invite message copied"); }, function () { alertBox(inviteText(i)); }); }; });
    });
  };
  A["admin/reports"] = function (el) {
    loadUsers().then(function (list) {
      var L = list.filter(function (u) { return u.role === "learner"; });
      function group(key, labels) {
        var g = {};
        L.forEach(function (u) { var k = u[key] || "–"; g[k] = g[k] || { n: 0, done: 0, pct: 0 }; g[k].n++; g[k].pct += u.summary.percent; if (u.summary.final_passed) g[k].done++; });
        return '<div class="table-wrap"><table class="data"><thead><tr><th>' + (key === "tier" ? "Tier" : "Department") + "</th><th>Learners</th><th>Average progress</th><th>Completed</th></tr></thead><tbody>" + Object.keys(g).sort().map(function (k) { return "<tr><td>" + (labels ? tierChip(k) : esc(k)) + "</td><td>" + g[k].n + "</td><td>" + bar(Math.round(g[k].pct / g[k].n)) + "</td><td>" + g[k].done + " (" + Math.round(g[k].done / g[k].n * 100) + "%)</td></tr>"; }).join("") + "</tbody></table></div>";
      }
      var funnel = CH.map(function (c) { var n = L.filter(function (u) { return u.summary.chapters_done >= c.n; }).length; return [c.n + ". " + c.short, n]; });
      funnel.push(["Final check passed", L.filter(function (u) { return u.summary.final_passed; }).length]);
      var max = Math.max(1, L.length);
      el.innerHTML = '<div class="col wide"><p class="crumb">Administration</p><h1>Reports</h1>' + kpisFor(L) + '<button class="primary" id="csv">Export learner progress (CSV)</button>' +
        '<h2 class="sec">Chapter funnel</h2><p class="meta-line">How many learners have won each chapter game. A big drop shows where people get stuck.</p><div class="funnel">' + funnel.map(function (f) { return '<div class="frow"><span>' + esc(f[0]) + '</span><span class="fbar"><i style="width:' + Math.round(f[1] / max * 100) + '%"></i></span><b>' + f[1] + "</b></div>"; }).join("") + "</div>" +
        '<h2 class="sec">By experience tier</h2>' + group("tier", true) + '<h2 class="sec">By department</h2>' + group("department") +
        '<h2 class="sec">Evaluation plan (Kirkpatrick)</h2>' + kv(C.lms.evaluation) + "</div>";
      $("#csv").onclick = function () {
        var head = ["name", "email", "role", "tier", "department", "coach", "status", "percent", "xp", "level", "badges", "chapters_done", "final_passed", "final_score", "attempts", "streak", "last_active"];
        var rows = list.map(function (u) { var m = u.summary; return [u.full_name, u.email, u.role, u.tier, u.department, u.coach_id ? userName(u.coach_id) : "", m.status, m.percent, m.xp, m.level, m.badges, m.chapters_done, m.final_passed, m.final_score == null ? "" : m.final_score, m.attempts, m.streak, m.last || ""]; });
        var csv = [head].concat(rows).map(function (r) { return r.map(function (x) { x = String(x == null ? "" : x); if (/^[=+\-@]/.test(x)) x = "'" + x; return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(","); }).join("\n");
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "kaizen-trail-progress-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click();
      };
    });
  };
  A["admin/settings"] = function (el) {
    var steps = LESSONS.map(function (l) { return l[0]; });
    el.innerHTML = '<div class="col wide"><p class="crumb">Administration</p><h1>Tier rules and videos</h1><p class="lead">Each experience tier gets its own learning path. Change the rules here; learners see the change on their next page load.</p>' +
      '<div class="table-wrap"><table class="data tiers"><thead><tr><th>Tier</th><th>Chapter order</th>' + LESSONS.map(function (l) { return "<th>" + l[1] + " required</th>"; }).join("") + "<th>Mia’s tips</th><th>Challenge timer</th><th>Final attempts</th><th>Target weeks</th></tr></thead><tbody>" +
      PL.tiers.map(function (b) {
        var t = tierOf(b.id);
        return '<tr data-tier="' + t.id + '"><td>' + tierChip(t.id) + "<small>" + esc(t.experience) + '</small></td><td><select data-k="sequence">' + opts([["linear", "One at a time"], ["open", "All open"]], t.sequence) + "</select></td>" +
          steps.map(function (s) { return '<td><input type="checkbox" data-req="' + s + '"' + (t.required.indexOf(s) >= 0 ? " checked" : "") + (s === "game" ? " disabled title=\"Games are always required: they unlock chapters and earn badges\"" : "") + "></td>"; }).join("") +
          '<td><input type="checkbox" data-k="hints"' + (t.hints ? " checked" : "") + '></td><td><input type="checkbox" data-k="challenge"' + (t.challenge ? " checked" : "") + '></td><td><input type="number" min="1" max="10" data-k="attempts" value="' + t.attempts + '"></td><td><input type="number" min="1" max="52" data-k="weeks" value="' + t.weeks + '"></td></tr>';
      }).join("") + "</tbody></table></div>" +
      '<h2 class="sec">Video links</h2><p class="meta-line">Paste a YouTube, Vimeo, SharePoint or MP4 link for each video once it is produced. Empty shows the script with a “coming soon” player. For MP4, put a .vtt captions file with the same name next to it.</p><div class="form-grid one">' +
      [["welcome", "Welcome: " + C.welcome.title]].concat(CH.map(function (c) { return [String(c.n), c.n + ". " + c.video.title]; })).map(function (v) { return "<label>" + esc(v[1]) + '<input data-video="' + v[0] + '" value="' + esc(videoUrl(v[0])) + '" placeholder="https://"></label>'; }).join("") + "</div>" +
      '<div class="form-actions"><button class="primary" id="saveSet">Save settings</button><button id="resetSet">Restore defaults</button></div></div>';
    $("#saveSet").onclick = function () {
      var s = { tiers: {}, videos: {} };
      $$("tr[data-tier]", el).forEach(function (tr) {
        var o = { required: [] };
        $$("[data-req]", tr).forEach(function (c) { if (c.checked || c.dataset.req === "game") o.required.push(c.dataset.req); });
        $$("[data-k]", tr).forEach(function (c) { o[c.dataset.k] = c.type === "checkbox" ? c.checked : c.type === "number" ? Math.max(1, +c.value || 1) : c.value; });
        s.tiers[tr.dataset.tier] = o;
      });
      $$("[data-video]", el).forEach(function (i) { var v = i.value.trim(); if (v && !/^(https?:\/\/|[\w./-]+\.(mp4|webm)$)/i.test(v)) return; if (v) s.videos[i.dataset.video] = v; });
      Store.saveSettings(ME, s).then(function () { SET = s; toast("Settings saved"); renderTop(); }, err);
    };
    $("#resetSet").onclick = function () { Store.saveSettings(ME, {}).then(function () { SET = {}; toast("Defaults restored"); A["admin/settings"](el); }, err); };
  };
  A["admin/access"] = function (el) {
    el.innerHTML = '<div class="col wide"><p class="crumb">Administration</p><h1>Access matrix</h1><p class="lead">Two things decide what a person gets: their <b>role</b> (what they can see and do) and their <b>experience tier</b> (how their learning path behaves).</p>' +
      '<h2 class="sec">Roles</h2><div class="table-wrap"><table class="data matrix"><thead><tr><th>Permission</th>' + PL.roles.map(function (r) { return "<th>" + esc(r.label) + "</th>"; }).join("") + "</tr></thead><tbody>" + PL.matrix.map(function (m) { return "<tr><td>" + esc(m[0]) + "</td>" + m.slice(1).map(function (x) { return "<td>" + (x ? '<span class="yes">✓</span>' : '<span class="no-x">–</span>') + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
      '<h2 class="sec">Experience tiers</h2><div class="tier-cards">' + PL.tiers.map(function (b) { var t = tierOf(b.id); return '<div class="tier-card" style="--c:' + t.color + '"><h3>' + esc(t.label) + "</h3><small>" + esc(t.experience) + "</small><p>" + esc(t.who) + "</p><p><b>" + esc(t.path) + ".</b> " + esc(t.design) + "</p></div>"; }).join("") + "</div></div>";
  };
  A["admin/audit"] = function (el) {
    Promise.all([loadUsers(), Store.listAudit()]).then(function (r) {
      el.innerHTML = '<div class="col wide"><p class="crumb">Administration</p><h1>Activity log</h1><p class="lead">The last 200 admin actions.</p><div class="table-wrap"><table class="data"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Target</th></tr></thead><tbody>' +
        (r[1].length ? r[1].map(function (a) { return "<tr><td>" + new Date(a.at).toLocaleString() + "</td><td>" + esc(userName(a.actor)) + "</td><td>" + esc(a.action) + "</td><td>" + esc(a.target) + "</td></tr>"; }).join("") : '<tr><td colspan="4">Nothing yet.</td></tr>') + "</tbody></table></div></div>";
    });
  };
  A["admin/design"] = function (el) {
    var L = C.lms;
    el.innerHTML = '<div class="col"><p class="crumb">Administration · For Training and Development</p><h1>Course design and LMS setup</h1>' +
      '<h2 class="sec">Learner persona: ' + esc(L.persona.name) + "</h2><p>" + esc(L.persona.who) + '</p><div class="pair"><div class="panel"><h4>What we know</h4><ul>' + L.persona.traits.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + '</ul></div><div class="panel"><h4>So we design</h4><ul>' + L.persona.implications.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div></div>" +
      '<h2 class="sec">Design principles</h2>' + kv(L.principles) +
      '<h2 class="sec">Course structure</h2><div class="table-wrap"><table class="kv"><thead><tr><th>Part</th><th>What happens</th><th>Time</th></tr></thead><tbody>' + L.structure.map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<h2 class="sec">Learning loop in every chapter</h2><ol class="loop">' + L.loop.map(function (l) { return "<li><strong>" + esc(l[0]) + "</strong>" + esc(l[1]) + "<em>" + esc(l[2]) + " · " + esc(l[3]) + "</em></li>"; }).join("") + "</ol>" +
      '<h2 class="sec">Gamification</h2>' + kv(L.xpTable.concat([["Challenge bonus (Experienced and Tenured paths)", String(C.xp.bonus || 15)]]), "Activity", "XP") + '<p class="note">' + esc(L.stars) + "</p>" + kv(C.levels.map(function (l) { return ["Level " + l[0] + ": " + l[1], "From " + l[2] + " XP"]; }), "Level", "Reached at") +
      '<h3>Game catalog and badges</h3><div class="table-wrap"><table class="kv"><thead><tr><th>Chapter</th><th>Game</th><th>Mechanic</th><th>Badge</th></tr></thead><tbody>' + CH.map(function (c) { return "<tr><td>" + c.n + ". " + esc(c.short) + "</td><td>" + esc(c.game.name) + "</td><td>" + esc(c.game.how) + "</td><td>" + esc(c.game.badge) + "</td></tr>"; }).join("") + "<tr><td>Final</td><td>Final check</td><td>Pass 10 of 12</td><td>" + BADGE_FINAL + "</td></tr></tbody></table></div><ul>" + L.social.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<h2 class="sec">LMS configuration</h2>' + kv(L.config, "Setting", "Configuration") +
      '<h2 class="sec">Video production specification</h2>' + kv(L.videoSpec) +
      '<h2 class="sec">Evaluation (Kirkpatrick)</h2>' + kv(L.evaluation) + '<h2 class="sec">Rollout</h2>' + kv(L.rollout) + "</div>";
  };

  // ---------- sign in ----------
  function loginView() {
    var demo = Store.mode === "demo";
    var acc = demo ? Store.demoAccounts() : [];
    return '<div class="login"><section class="login-card"><div class="login-mia">' + MIA + '</div><p class="sub">' + esc(CFG.orgName || "") + '</p><h1>The Kaizen Trail</h1><p class="lead">Lean Six Sigma White Belt, made simple and fun. Sign in with the work email your administrator invited.</p>' +
      '<form id="loginForm" onsubmit="return false"><label for="lemail">Work email</label><input id="lemail" type="email" required autocomplete="email" placeholder="name@company.com"><button class="primary" type="submit">' + (demo ? "Sign in" : "Email me a sign-in link") + '</button><p id="lmsg" class="meta-line" aria-live="polite"></p></form></section>' +
      (demo ? '<section class="demo-box"><h2>Demo mode</h2><p class="meta-line">No database is connected yet, so this runs in your browser. Pick a demo person to see each role and tier, or sign in above with an email an admin invited.</p><div class="demo-list">' + acc.map(function (u) { return '<button data-demo="' + esc(u.email) + '"><span class="av">' + esc(u.full_name.charAt(0)) + "</span><span><strong>" + esc(u.full_name) + "</strong><small>" + esc(roleLabel(u.role)) + "</small></span>" + tierChip(u.tier) + "</button>"; }).join("") + '</div><button class="link" data-act="resetdemo">Reset demo data</button></section>' : "") + "</div>";
  }
  function doSignIn(email) {
    var msg = $("#lmsg");
    if (msg) msg.textContent = "Checking…";
    Store.signIn(email).then(function (r) {
      if (r.sent) { msg.textContent = "Check your inbox. We sent a sign-in link to " + email + "."; return; }
      boot();
    }, function (e) { if (msg) { msg.textContent = e.message; msg.classList.add("err"); } });
  }

  // ---------- render + events ----------
  function err(e) { toast("Something went wrong: " + esc(e && e.message || e)); }
  function alertBox(text) { var d = document.createElement("dialog"); d.innerHTML = '<pre class="pre"></pre><button class="primary">Close</button>'; $("pre", d).textContent = text; document.body.appendChild(d); d.showModal(); $("button", d).onclick = function () { d.close(); d.remove(); }; }
  function render() {
    var v = current(), main = $("#main");
    document.body.classList.toggle("signed-out", !ME);
    if (!ME) { main.innerHTML = loginView(); renderTop(); renderSide(); hud(); return; }
    if (/^admin/.test(v) && !can("users.manage")) { location.hash = "home"; return; }
    if (v === "team" && !can("team.view")) { location.hash = "home"; return; }
    renderTop(); renderSide(); hud();
    if (A[v]) { main.innerHTML = '<div class="col"><p class="meta-line">Loading…</p></div>'; A[v](main); }
    else {
      var m = /^c(\d)-(\w+)$/.exec(v), html;
      if (m) html = chView(+m[1], m[2]); else html = (V[v] || V.home)();
      main.innerHTML = html;
      if (m && m[2] === "game" && chOpen(+m[1])) renderGame(ch(+m[1]));
      if (m && m[2] === "practice") bindPractice(+m[1]);
    }
    $("#side").classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", "false");
    window.scrollTo(0, 0);
  }
  function bindPractice(n) {
    var c = ch(n), answered = {};
    $$("#pq .q").forEach(function (fs) {
      var qi = +fs.dataset.q, q = c.practice[qi];
      $$("[data-pick]", fs).forEach(function (b) { b.onclick = function () {
        var k = +b.dataset.pick, ok = k === q.a;
        $$("[data-pick]", fs).forEach(function (x) { x.disabled = true; if (+x.dataset.pick === q.a) x.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        var f = $(".fb", fs); f.className = "fb " + (ok ? "ok" : "no"); f.textContent = (ok ? "Correct! " : "Good try. ") + q.why;
        answered[qi] = true;
        if (Object.keys(answered).length === c.practice.length) { award("c" + n + "-practice", "Quick check done"); var hint = $("#pqHint"); if (hint) hint.outerHTML = '<span class="status-done">✓ Completed</span>'; }
      }; });
    });
  }
  function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-go],[data-toggle],[data-award],[data-act],[data-demo]");
    if (!t || t.disabled) return;
    if (t.dataset.demo) { doSignIn(t.dataset.demo); return; }
    if (t.dataset.go) { var gv = t.dataset.go, mm = /^c(\d)-/.exec(gv); if (mm) openCh[mm[1]] = true; go(gv); return; }
    if (t.dataset.toggle) { openCh[t.dataset.toggle] = !openCh[t.dataset.toggle]; renderSide(); return; }
    if (t.dataset.award) { award(t.dataset.award, t.dataset.label === "Save my reflection" ? "Reflection saved" : "Done"); t.outerHTML = '<span class="status-done">✓ Completed</span>'; var nb = $(".nav-foot .primary"); if (nb) { var i = SEQ.indexOf(current()), nx = SEQ[i + 1]; if (nx && viewOpen(nx)) { nb.disabled = false; nb.textContent = "Next"; } } return; }
    var a = t.dataset.act;
    if (a === "theme") { var r = document.documentElement, cur = r.getAttribute("data-theme"); var dark = cur ? cur === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; r.setAttribute("data-theme", dark ? "light" : "dark"); try { localStorage.setItem("kt-theme", dark ? "light" : "dark"); } catch (x) {} }
    if (a === "print") window.print();
    if (a === "printcert") { document.body.classList.add("print-cert"); window.print(); setTimeout(function () { document.body.classList.remove("print-cert"); }, 500); }
    if (a === "submit") submitFinal();
    if (a === "signout") Store.signOut().then(function () { ME = null; location.hash = "home"; render(); });
    if (a === "resetdemo" && confirm("Reset all demo people, invites and progress in this browser?")) { Store.resetDemo(); location.reload(); }
  });
  document.addEventListener("submit", function (e) { if (e.target.id === "loginForm") { e.preventDefault(); doSignIn($("#lemail").value); } });
  document.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches("g.stop")) { e.preventDefault(); go(e.target.dataset.go); } });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.dataset.note) { S.notes[t.dataset.note] = t.value; save(); }
    if (t.dataset.ws) { S.ws[t.dataset.ws] = t.value; save(); }
    if (t.id === "cname") { S.name = t.value; save(); $("#cnameOut").textContent = t.value || "Your name"; }
  });
  document.addEventListener("change", function (e) { if (e.target.id === "revBox") { PREVIEW = e.target.checked; render(); } });
  function submitFinal() {
    var fsets = $$("#fq .q"), score = 0, miss = 0, max = T().attempts;
    fsets.forEach(function (fs) { if (!fs.querySelector("input:checked")) miss++; });
    var res = $("#fres");
    if (miss) { res.textContent = "Please answer all questions. " + miss + " still unanswered."; return; }
    fsets.forEach(function (fs) {
      var q = C.quiz[+fs.dataset.qi], sel = +fs.querySelector("input:checked").value, ok = sel === q.a; if (ok) score++;
      var f = $(".fb", fs); f.className = "fb " + (ok ? "ok" : "no"); f.textContent = (ok ? "Correct. " : "Answer: " + q.o[q.a] + ". ") + q.why;
      $$("input", fs).forEach(function (i) { i.disabled = true; });
    });
    S.attempts++;
    var before = xpTotal();
    if (score >= 10) { S.finalPassed = true; S.finalScore = score; }
    stamp(); save(); hud(); renderSide();
    var btn = $('[data-act="submit"]'); if (btn) btn.remove();
    if (S.finalPassed) { res.innerHTML = "You scored " + score + " of 12. You passed! <strong>+" + (xpTotal() - before) + " XP</strong> and the White Belt badge. Go to your certificate."; toast("Badge earned: <b>White Belt</b>"); }
    else res.textContent = "You scored " + score + " of 12. You need 10. Review the explanations, revisit the chapters, then try again. Attempts left: " + Math.max(0, max - S.attempts) + ".";
    var nb = $(".nav-foot .primary"); if (nb && certOpen()) { nb.disabled = false; nb.textContent = "Next"; }
  }
  $("#menuBtn").addEventListener("click", function () { var s = $("#side"), o = s.classList.toggle("open"); this.setAttribute("aria-expanded", o); });
  $("#badgePill").addEventListener("click", function () {
    var d = document.createElement("dialog");
    d.innerHTML = '<h2 style="font:700 24px var(--serif);margin:0">Your badges</h2><p class="meta-line">Win each chapter game to collect its badge. Pass the final check for the White Belt.</p><div class="badges">' + badges().map(function (b) { return '<div class="bdg' + (b.on ? "" : " off") + '"><div class="badge-ico">' + b.ch + "</div>" + esc(b.name) + "</div>"; }).join("") + '</div><button class="primary" id="dclose">Close</button>';
    document.body.appendChild(d); d.showModal(); $("#dclose").onclick = function () { d.close(); d.remove(); };
    d.addEventListener("close", function () { d.remove(); });
  });
  window.addEventListener("hashchange", render);

  try { var th = localStorage.getItem("kt-theme"); if (th) document.documentElement.setAttribute("data-theme", th); } catch (x) {}
  function boot() {
    $("#main").innerHTML = '<div class="col"><p class="meta-line">Loading…</p></div>';
    Store.init().then(function (u) {
      ME = u;
      if (!ME) { render(); return; }
      return Promise.all([Store.loadProgress(ME.id), Store.getSettings()]).then(function (r) {
        S = r[0]; SET = r[1] || {};
        if (/^login/.test(current())) location.hash = "home";
        render();
      });
    }).catch(function (e) { $("#main").innerHTML = '<div class="col"><h1>We could not start the app</h1><p class="lead">' + esc(e.message) + "</p></div>"; });
  }
  if (Store.onAuth) { var first = true; Store.init().then(function () { Store.onAuth(function () { if (!first) boot(); }); first = false; boot(); }); } else boot();
})();
