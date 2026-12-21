/* Platform rules: learner tiers (by work experience), roles and permissions.
   Admins can override tier rules in Admin > Settings; these are the defaults. */
window.PLATFORM = {
  name: "Kaizen Trail LMS",

  /* Learner tiers. "path" decides how the course behaves for the learner.
     sequence: "linear" = a chapter opens when the previous chapter's game is won.
               "open"   = every chapter is open from day one.
     required: lesson steps that count toward completion on this path.
     hints:    show Mia's tip before every game.
     challenge: show a game timer; finishing under par earns bonus XP.
     attempts: final-check attempts before an admin reset is needed.
     weeks:    target completion window from enrollment. */
  tiers: [
    {
      id: "newbie", label: "Newbie / New Hire", short: "Newbie", color: "#3F8A3A",
      who: "First job, or new to the company, and has never heard of Lean or Six Sigma.",
      experience: "0 to 1 year", path: "Guided path",
      sequence: "linear", required: ["video", "reading", "practice", "game", "reflect"],
      hints: true, challenge: false, attempts: 3, weeks: 4,
      design: "Story first, every step required, Mia's tip before each game, no timers."
    },
    {
      id: "shifter", label: "Career Shifter", short: "Shifter", color: "#1F6F64",
      who: "Experienced in another field or industry, new to our work and to continuous improvement.",
      experience: "Any years, new to this field", path: "Bridge path",
      sequence: "linear", required: ["video", "reading", "practice", "game", "reflect"],
      hints: true, challenge: false, attempts: 3, weeks: 3,
      design: "Every step required, with the At work example and Try it reflection as the bridge to the new job."
    },
    {
      id: "novice", label: "Novice", short: "Novice", color: "#2F6FA0",
      who: "Has worked here a while and has heard the words, but has not used the tools.",
      experience: "1 to 3 years", path: "Standard path",
      sequence: "linear", required: ["practice", "game", "reflect"],
      hints: false, challenge: false, attempts: 3, weeks: 2,
      design: "Video and reading are recommended but optional; quick check, game and reflection required."
    },
    {
      id: "experienced", label: "Experienced", short: "Experienced", color: "#B07A10",
      who: "Has joined improvement work or used some quality tools on the job.",
      experience: "3 to 7 years", path: "Fast-track path",
      sequence: "linear", required: ["game", "reflect"],
      hints: false, challenge: true, attempts: 3, weeks: 2,
      design: "Skip straight to the game if you know it; timed challenge mode with bonus XP; reflection required."
    },
    {
      id: "tenured", label: "Tenured / Expert", short: "Tenured", color: "#8A3FA0",
      who: "Long-serving staff or process owners who can coach others.",
      experience: "7+ years", path: "Express and coach path",
      sequence: "open", required: ["game"],
      hints: false, challenge: true, attempts: 3, weeks: 1,
      design: "All chapters open; play the games in any order, then the final check. Can be made a Kaizen Coach."
    }
  ],

  /* Roles decide what a person can see and do. */
  roles: [
    { id: "learner", label: "Learner", can: ["learn"] },
    { id: "coach", label: "Kaizen Coach (manager)", can: ["learn", "team.view", "preview"] },
    { id: "admin", label: "Administrator", can: ["learn", "team.view", "preview", "users.manage", "invites.manage", "settings.manage", "reports.export", "design.view"] }
  ],

  /* Shown on the admin "Access matrix" page and in the slide deck. */
  matrix: [
    ["Take the course, earn XP, badges and certificate", true, true, true],
    ["See own progress and notes", true, true, true],
    ["See progress of their own team", false, true, true],
    ["Preview every chapter (unlock all)", false, true, true],
    ["Invite learners and set role and tier", false, false, true],
    ["Deactivate users, reset final-check attempts", false, false, true],
    ["Change tier rules, video links and branding", false, false, true],
    ["Export reports (CSV)", false, false, true],
    ["See course design and LMS setup notes", false, false, true]
  ],

  /* Suggest a tier from years of experience and background (used by the invite form). */
  suggestTier: function (years, background) {
    if (background === "shifter") return "shifter";
    if (years === "" || years == null || isNaN(years)) return "newbie";
    years = +years;
    if (years < 1) return "newbie";
    if (years < 3) return "novice";
    if (years < 7) return "experienced";
    return "tenured";
  }
};
