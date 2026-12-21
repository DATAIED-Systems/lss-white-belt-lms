/* Data layer. Two back ends with the same promise-based API:
   - DemoStore: everything in localStorage, seeded with demo people. Good for
     pilots, reviews and offline use. Not secure: anyone with the browser can edit it.
   - SupabaseStore: magic-link sign-in, invite-only sign-up, row level security.
   The app picks Supabase when config.js has a URL and anon key. */
window.Store = (function () {
  var CFG = window.LMS_CONFIG || {};
  var P = window.Progress;

  function lc(e) { return String(e || "").trim().toLowerCase(); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function uid() { return "u-" + Math.random().toString(36).slice(2, 10); }

  /* ------------------------------------------------------------ demo */
  var DB_KEY = "kt-lms-demo-db-v1", SES_KEY = "kt-lms-demo-session";

  function seedProgress(chapters, stars, finalScore, daysAgo) {
    var S = P.blank(), d = new Date();
    S.started = new Date(Date.now() - (daysAgo + 6) * 864e5).toISOString();
    S.last = new Date(Date.now() - daysAgo * 864e5).toISOString();
    if (chapters > 0) S.done.welcome = true;
    for (var n = 1; n <= chapters; n++) {
      ["video", "reading", "practice", "reflect"].forEach(function (l) { S.done["c" + n + "-" + l] = true; });
      S.stars[n] = stars;
    }
    if (finalScore != null) { S.attempts = 1; S.finalScore = finalScore; S.finalPassed = finalScore >= 10; }
    for (var i = 0; i < Math.min(chapters, 5); i++) { var x = new Date(d); x.setDate(d.getDate() - daysAgo - i); S.days.push(x.toISOString().slice(0, 10)); }
    return S;
  }
  function seed() {
    var users = [
      { id: "u-admin", email: "admin@demo.lms", full_name: "Ana Admin", role: "admin", tier: "tenured", department: "Training and Development", coach_id: null, years: 9 },
      { id: "u-coach", email: "coach@demo.lms", full_name: "Carlo Coach", role: "coach", tier: "tenured", department: "Payroll", coach_id: null, years: 8 },
      { id: "u-nina", email: "nina@demo.lms", full_name: "Nina New-Hire", role: "learner", tier: "newbie", department: "Payroll", coach_id: "u-coach", years: 0 },
      { id: "u-sam", email: "sam@demo.lms", full_name: "Sam Shifter", role: "learner", tier: "shifter", department: "Payroll", coach_id: "u-coach", years: 6 },
      { id: "u-nico", email: "nico@demo.lms", full_name: "Nico Novice", role: "learner", tier: "novice", department: "Accounting", coach_id: "u-coach", years: 2 },
      { id: "u-ella", email: "ella@demo.lms", full_name: "Ella Experienced", role: "learner", tier: "experienced", department: "Tax", coach_id: "u-coach", years: 5 },
      { id: "u-tom", email: "tom@demo.lms", full_name: "Tomas Tenured", role: "learner", tier: "tenured", department: "HR Outsourcing", coach_id: null, years: 12 }
    ];
    users.forEach(function (u) { u.active = true; u.created_at = new Date(Date.now() - 20 * 864e5).toISOString(); });
    return {
      users: users,
      invites: [{ email: "new.learner@demo.lms", full_name: "New Learner", role: "learner", tier: "newbie", department: "Payroll", coach_id: "u-coach", invited_by: "u-admin", created_at: new Date().toISOString(), accepted_at: null }],
      progress: {
        "u-nina": seedProgress(0, 0, null, 0),
        "u-sam": seedProgress(3, 2, null, 1),
        "u-nico": seedProgress(5, 3, null, 2),
        "u-ella": seedProgress(8, 3, 11, 3),
        "u-tom": seedProgress(8, 2, 12, 9)
      },
      settings: {},
      audit: []
    };
  }
  function db() { try { var v = JSON.parse(localStorage.getItem(DB_KEY)); if (v) return v; } catch (e) {} var s = seed(); put(s); return s; }
  function put(d) { localStorage.setItem(DB_KEY, JSON.stringify(d)); }
  function audit(d, actor, action, target) { d.audit.unshift({ at: new Date().toISOString(), actor: actor, action: action, target: target }); d.audit = d.audit.slice(0, 200); }

  var Demo = {
    mode: "demo",
    init: function () { var id = localStorage.getItem(SES_KEY), d = db(); return Promise.resolve(d.users.filter(function (u) { return u.id === id && u.active; })[0] || null); },
    demoAccounts: function () { return db().users.filter(function (u) { return u.active; }); },
    signIn: function (email) {
      var d = db(), e = lc(email), u = d.users.filter(function (x) { return lc(x.email) === e; })[0];
      if (u && !u.active) return Promise.reject(new Error("This account is deactivated. Ask your administrator."));
      if (!u) {
        var inv = d.invites.filter(function (i) { return lc(i.email) === e && !i.accepted_at; })[0];
        if (!inv) return Promise.reject(new Error("This email has not been invited yet. Ask your administrator for an invite."));
        u = { id: uid(), email: e, full_name: inv.full_name || e.split("@")[0], role: inv.role, tier: inv.tier, department: inv.department, coach_id: inv.coach_id || null, years: inv.years, active: true, created_at: new Date().toISOString() };
        d.users.push(u); inv.accepted_at = new Date().toISOString(); audit(d, u.id, "accepted invite", e); put(d);
      }
      localStorage.setItem(SES_KEY, u.id);
      return Promise.resolve({ user: u });
    },
    signOut: function () { localStorage.removeItem(SES_KEY); return Promise.resolve(); },
    loadProgress: function (id) { return Promise.resolve(P.normalize(db().progress[id])); },
    saveProgress: function (id, S) { var d = db(); d.progress[id] = S; put(d); return Promise.resolve(); },
    listUsers: function (me) {
      var d = db();
      var list = d.users.filter(function (u) { return me.role === "admin" || u.coach_id === me.id; });
      return Promise.resolve(list.map(function (u) { return Object.assign({}, u, { summary: P.summary(P.normalize(d.progress[u.id])) }); }));
    },
    listInvites: function () { return Promise.resolve(db().invites.slice().reverse()); },
    invite: function (me, inv) {
      var d = db(), e = lc(inv.email);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return Promise.reject(new Error("Enter a valid email address."));
      if (d.users.some(function (u) { return lc(u.email) === e; })) return Promise.reject(new Error("This person already has an account."));
      d.invites = d.invites.filter(function (i) { return lc(i.email) !== e; });
      d.invites.push(Object.assign({}, inv, { email: e, invited_by: me.id, created_at: new Date().toISOString(), accepted_at: null }));
      audit(d, me.id, "invited " + inv.role + " (" + inv.tier + ")", e); put(d);
      return Promise.resolve();
    },
    revokeInvite: function (me, email) { var d = db(); d.invites = d.invites.filter(function (i) { return lc(i.email) !== lc(email); }); audit(d, me.id, "revoked invite", email); put(d); return Promise.resolve(); },
    updateUser: function (me, id, patch) {
      var d = db(), u = d.users.filter(function (x) { return x.id === id; })[0];
      if (!u) return Promise.reject(new Error("User not found"));
      Object.assign(u, patch); audit(d, me.id, "updated " + Object.keys(patch).join(", "), u.email); put(d);
      return Promise.resolve(u);
    },
    resetAttempts: function (me, id) {
      var d = db(), S = P.normalize(d.progress[id]); S.attempts = 0; d.progress[id] = S;
      audit(d, me.id, "reset final-check attempts", id); put(d); return Promise.resolve();
    },
    getSettings: function () { return Promise.resolve(db().settings || {}); },
    saveSettings: function (me, s) { var d = db(); d.settings = s; audit(d, me.id, "changed settings", "course"); put(d); return Promise.resolve(); },
    listAudit: function () { return Promise.resolve(db().audit); },
    resetDemo: function () { localStorage.removeItem(DB_KEY); localStorage.removeItem(SES_KEY); }
  };

  /* -------------------------------------------------------- supabase */
  var sb = null;
  function need(r) { if (r.error) throw new Error(r.error.message); return r.data; }
  function loadLib() {
    if (window.supabase) return Promise.resolve();
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = ok; s.onerror = function () { bad(new Error("Could not load the Supabase library.")); };
      document.head.appendChild(s);
    });
  }
  function toUser(p) { return p && { id: p.id, email: p.email, full_name: p.full_name, role: p.role, tier: p.tier, department: p.department, coach_id: p.coach_id, years: p.years_experience, active: p.active, created_at: p.created_at }; }
  var saveTimer = null;

  var Supa = {
    mode: "supabase",
    init: function () {
      return loadLib().then(function () {
        sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
        return sb.auth.getSession();
      }).then(function (r) {
        var s = r.data && r.data.session;
        if (!s) return null;
        return sb.from("profiles").select("*").eq("id", s.user.id).maybeSingle().then(function (q) {
          var p = need(q);
          if (!p || !p.active) { sb.auth.signOut(); return null; }
          return toUser(p);
        });
      });
    },
    onAuth: function (cb) { if (sb) sb.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") cb(ev); }); },
    signIn: function (email) {
      var e = lc(email);
      return sb.rpc("is_invited", { p_email: e }).then(function (r) {
        if (!need(r)) throw new Error("This email has not been invited yet. Ask your administrator for an invite.");
        return sb.auth.signInWithOtp({ email: e, options: { emailRedirectTo: location.origin + location.pathname } });
      }).then(function (r) { need(r); return { sent: true }; });
    },
    signOut: function () { return sb.auth.signOut(); },
    loadProgress: function (id) {
      return sb.from("progress").select("state").eq("user_id", id).maybeSingle().then(function (r) { var d = need(r); return P.normalize(d && d.state); });
    },
    saveProgress: function (id, S) {
      clearTimeout(saveTimer);
      return new Promise(function (ok) {
        saveTimer = setTimeout(function () {
          var m = P.summary(S);
          sb.from("progress").upsert({ user_id: id, state: S, xp: m.xp, badges: m.badges, chapters_done: m.chapters_done, final_passed: m.final_passed, final_score: m.final_score, attempts: m.attempts, updated_at: new Date().toISOString() })
            .then(function (r) { if (r.error) console.warn("save failed", r.error); ok(); });
        }, 600);
      });
    },
    listUsers: function (me) {
      return Promise.all([sb.from("profiles").select("*").order("full_name"), sb.from("progress").select("user_id,state")]).then(function (rs) {
        var ps = need(rs[0]), pr = {};
        need(rs[1]).forEach(function (x) { pr[x.user_id] = x.state; });
        return ps.filter(function (p) { return me.role === "admin" || p.coach_id === me.id; })
          .map(function (p) { return Object.assign(toUser(p), { summary: P.summary(P.normalize(pr[p.id])) }); });
      });
    },
    listInvites: function () { return sb.from("invitations").select("*").order("created_at", { ascending: false }).then(need); },
    invite: function (me, inv) {
      var row = { email: lc(inv.email), full_name: inv.full_name, role: inv.role, tier: inv.tier, department: inv.department || null, coach_id: inv.coach_id || null, years_experience: inv.years === "" ? null : inv.years, invited_by: me.id };
      return sb.from("invitations").upsert(row).then(need);
    },
    revokeInvite: function (me, email) { return sb.from("invitations").delete().eq("email", lc(email)).then(need); },
    updateUser: function (me, id, patch) {
      var row = {};
      ["full_name", "role", "tier", "department", "coach_id", "active"].forEach(function (k) { if (k in patch) row[k] = patch[k]; });
      if ("years" in patch) row.years_experience = patch.years;
      return sb.from("profiles").update(row).eq("id", id).select().single().then(function (r) { return toUser(need(r)); });
    },
    resetAttempts: function (me, id) { return sb.rpc("reset_attempts", { p_user: id }).then(need); },
    getSettings: function () { return sb.from("settings").select("data").eq("id", 1).maybeSingle().then(function (r) { var d = need(r); return (d && d.data) || {}; }); },
    saveSettings: function (me, s) { return sb.from("settings").upsert({ id: 1, data: s, updated_by: me.id, updated_at: new Date().toISOString() }).then(need); },
    listAudit: function () { return sb.from("audit_log").select("*").order("at", { ascending: false }).limit(200).then(function (r) { return need(r).map(function (a) { return { at: a.at, actor: a.actor, action: a.action, target: a.target }; }); }); }
  };

  var useSupa = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  return useSupa ? Supa : Demo;
})();
