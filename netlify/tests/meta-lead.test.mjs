/* Meta pixel and Conversions API (owner 1.12.2026).
     node --test netlify/tests/meta-lead.test.mjs
   Nothing is sent anywhere: fetch is mocked. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { handler, setFetch, metaLead, leadEventId, utmOf } from "../functions/trial-request.mjs";

const KEY = "TBS-AB12-CD34";
const FORM = { name: "Kate Willett", email: " Kate@Cirencester.example ", school: "Cirencester College", role: "Teacher", course: "AQA GCSE Business (8132)",
  business_teachers: "2–3", business_students: "30–100", heard_from: "Facebook", "bot-field": "", utm_source: "facebook", utm_medium: "paid", utm_campaign: "uk-teachers" };
process.env.TRIAL_HOOK_SECRET = "s3cret";

function mock(answer) {
  const calls = [];
  setFetch(async (url, options) => { calls.push({ url: String(url), body: JSON.parse(options.body) }); return { status: 200, json: async () => answer }; });
  return calls;
}
const NEW = { outcome: "new", key: KEY, lessons: 2, expires_at: "2027-01-05", emailed: true };
const send = (headers = {}) => handler({ httpMethod: "POST", headers: { "content-type": "application/json", "x-nf-client-connection-ip": "203.0.113.7", "user-agent": "Safari", cookie: "a=1; _fbp=fb.1.1.2; _fbc=fb.1.1.abc", ...headers }, body: JSON.stringify(FORM) });

test("without META_CAPI_TOKEN nothing goes to Meta", async () => {
  delete process.env.META_CAPI_TOKEN;
  const calls = mock(NEW);
  const res = await send();
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 1);
  assert.ok(!calls[0].url.includes("facebook"));
});

test("with the token: one Lead, the key never in it, the email only as a hash", async () => {
  process.env.META_CAPI_TOKEN = "tok";
  const calls = mock(NEW);
  const res = await send();
  assert.equal(JSON.parse(res.body).key, KEY, "the teacher still gets the key");
  const meta = calls.filter((c) => c.url.startsWith("https://graph.facebook.com/v21.0/1142662585246416/events"));
  assert.equal(meta.length, 1);
  const raw = JSON.stringify(meta[0].body);
  assert.ok(!raw.includes(KEY) && !raw.includes("Kate") && !raw.includes("Cirencester"));
  const e = meta[0].body.data[0];
  assert.equal(e.event_name, "Lead");
  assert.equal(e.action_source, "website");
  assert.equal(e.event_id, createHash("sha256").update("tbs-lead:" + KEY).digest("hex"), "the same id consent.js makes");
  assert.deepEqual(e.user_data.em, [createHash("sha256").update("kate@cirencester.example").digest("hex")]);
  assert.equal(e.user_data.client_ip_address, "203.0.113.7");
  assert.equal(e.user_data.fbp, "fb.1.1.2");
  assert.equal(e.user_data.fbc, "fb.1.1.abc");
  delete process.env.META_CAPI_TOKEN;
});

test("no Lead for anything but a new key", async () => {
  process.env.META_CAPI_TOKEN = "tok";
  for (const answer of [{ outcome: "existing", emailed: true }, { outcome: "email_only" }, { outcome: "limited" }]) {
    const calls = mock(answer);
    await send();
    assert.equal(calls.filter((c) => c.url.includes("facebook")).length, 0, answer.outcome);
  }
  const calls = mock(NEW);
  await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...FORM, request_type: "licence", "bot-field": "x" }) });
  assert.equal(calls.length, 0, "the honeypot sends nothing");
  delete process.env.META_CAPI_TOKEN;
});

test("a Meta failure never stops the key", async () => {
  process.env.META_CAPI_TOKEN = "tok";
  setFetch(async (url) => { if (String(url).includes("facebook")) throw new Error("down"); return { status: 200, json: async () => NEW }; });
  const res = await send();
  assert.equal(JSON.parse(res.body).key, KEY);
  delete process.env.META_CAPI_TOKEN;
});

test("utm_ fields go on to the game, cleaned", async () => {
  const calls = mock(NEW);
  await send();
  assert.equal(calls[0].body.utm_source, "facebook");
  assert.equal(calls[0].body.utm_campaign, "uk-teachers");
  assert.deepEqual(utmOf({ utm_source: "x".repeat(300), utm_medium: "" }), { utm_source: "x".repeat(100) });
  assert.ok(metaLead({ key: KEY, email: "a@b.c" }).data[0].event_id === leadEventId(KEY));
});

test("consent.js: the pixel only after Accept, the same event id, on every page but /get/", () => {
  const js = readFileSync(new URL("../../consent.js", import.meta.url), "utf8");
  assert.ok(js.includes("'1142662585246416'") && js.includes("'tbs-lead:' + key"));
  assert.match(js, /if \(choice === 'yes'\) load\(\);/); assert.ok(js.includes("posthog.init(PH_KEY") && js.indexOf('posthog.init') > js.indexOf('function load()'), 'PostHog only inside load(), after Accept');
  assert.ok(js.includes(">Accept<") && js.includes(">Decline<"));
  const root = new URL("../../", import.meta.url).pathname, missing = [];
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      if ([".git", ".claude", "node_modules", "_legacy", "_spec-check", "get"].includes(name)) continue;
      const p = dir + "/" + name;
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".html")) { const s = readFileSync(p, "utf8"); if (s.includes("</head>") && !s.includes('<script src="/consent.js"></script>')) missing.push(p); }
    }
  })(root.replace(/\/$/, ""));
  assert.deepEqual(missing, []);
  for (const dir of readdirSync(root + "get")) {
    for (const f of readdirSync(root + "get/" + dir)) if (f.endsWith(".html")) assert.ok(!readFileSync(root + "get/" + dir + "/" + f, "utf8").includes("consent.js"), "private link " + dir);
  }
  const trial = readFileSync(new URL("../../trial/index.html", import.meta.url), "utf8");
  assert.ok(trial.includes("window.tbsConsent.trial({ key: out.key, email: email") && trial.includes('name="utm_campaign"'));
});
