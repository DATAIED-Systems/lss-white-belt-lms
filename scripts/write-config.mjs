// Writes assets/js/config.js from environment variables (used by the Pages workflow).
// Empty Supabase values keep the site in demo mode.
import fs from "node:fs";
const cfg = {
  orgName: process.env.ORG_NAME || "DATAIED Systems",
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
  supportEmail: process.env.SUPPORT_EMAIL || ""
};
fs.writeFileSync("assets/js/config.js", "/* Generated at deploy time by scripts/write-config.mjs */\nwindow.LMS_CONFIG = " + JSON.stringify(cfg, null, 2) + ";\n");
console.log("config.js written; mode:", cfg.supabaseUrl && cfg.supabaseAnonKey ? "supabase" : "demo");
