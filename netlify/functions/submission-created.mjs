/* A verified form submission, handed to the game (owner 10.11.2026).

   Netlify runs a function with this exact name after every form submission
   that passed its spam check. A Contact page message ("contact", owner
   17.11.2026) is posted to the game's /api/contact-message, which emails it
   to support with the sender as Reply-To. A Request a trial submission ("pilot-application")
   is posted to the game, which makes the trial licence and writes the email
   (the game's netlify/functions/trial-licence.js). Every other form is left
   alone.

   The switch: nothing is posted unless TRIAL_HOOK_SECRET is set on this site
   (the same value as on the game's site). Without it this function does
   nothing at all.

   The short form (owner 19.11.2026) sends a free trial straight to the game
   (trial-request.mjs) and shows the key at once; its copy here is marked
   handled=instant and is only stored, never posted again. A trial that
   arrives here unmarked (the page's fallback when the game could not be
   reached) is posted as before.

   Only the fields the licence and its email need leave this site: the name,
   the school email, the school, the role, the course, the optional message and
   feedback answer, which of the two requests it is, and the thank-you
   screen's one-time code (and, from older forms, the country and the answer
   to "When could you run a lesson?"). Nothing is logged but
   the outcome. The form's own storage and email notification are untouched,
   so a submission is never lost here: if the game cannot be reached the owner
   still has it in Netlify Forms, and the game's own record shows it missing.
*/
import { ROLES, BUSINESS_TEACHERS, BUSINESS_STUDENTS, HEARD_FROM, oneOf } from "./trial-request.mjs";

const HOOK = "https://play.thebusiness.school/api/trial-licence";
const FORM = "pilot-application";
const TIMEOUT_MS = 8000;

function clean(value, max) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
}

/* The US trial page's own Netlify form (owner 2.12.2026): the same fields and a country. */
const US_FORM = "us-trial-application";

export function bodyFor(payload) {
  if (!payload || (payload.form_name !== FORM && payload.form_name !== US_FORM) || !payload.id) return null;
  const data = payload.data || {};
  if (clean(data.handled, 20) === "instant") return null;
  return {
    submission_id: clean(payload.id, 120),
    request_type: clean(data.request_type, 20).toLowerCase(),
    name: clean(data.name, 120),
    email: clean(data.email, 255),
    school: clean(data.school, 120),
    country: clean(data.country, 80),
    timing: clean(data.timing, 80),
    course: clean(data.course, 120),
    /* "Your role" (owner 22.11.2026): one of the form's five, or none. */
    role: ROLES.includes(clean(data.role, 40)) ? clean(data.role, 40) : "",
    message: String(data.message == null ? "" : data.message).trim().slice(0, 1000),
    feedback_opt_in: clean(data.feedback_opt_in, 10).toLowerCase() === "yes",
    /* The two optional questions (owner 25.11.2026); "" when not answered. */
    business_teachers: oneOf(BUSINESS_TEACHERS, data.business_teachers),
    business_students: oneOf(BUSINESS_STUDENTS, data.business_students),
    heard_from: oneOf(HEARD_FROM, data.heard_from),
    /* The thank-you screen's one-time code (trial/index.html). */
    claim: /^[a-f0-9]{32,64}$/.test(clean(data.claim, 64)) ? clean(data.claim, 64) : "",
  };
}

const CONTACT_HOOK = "https://play.thebusiness.school/api/contact-message";
const CONTACT_FORM = "contact";

export function contactBodyFor(payload) {
  if (!payload || payload.form_name !== CONTACT_FORM || !payload.id) return null;
  const data = payload.data || {};
  return {
    submission_id: clean(payload.id, 120),
    email: clean(data.email, 255),
    subject: clean(data.subject, 140),
    message: String(data.message == null ? "" : data.message).trim().slice(0, 5000),
  };
}

async function post(body, secret, fetchFn, url = HOOK) {
  const response = await fetchFn(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-trial-secret": secret },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return response.status;
}

/* The fetch in use. Not a handler parameter: Netlify calls the handler with
   (event, context, callback), so a third parameter is the Lambda callback,
   never a fetch. With `fetchFn = fetch` there the callback was called as if it
   were fetch, and every real submission answered 502 (found 11.11.2026 with
   the first real form test; nothing reached the game). */
let fetchFn = fetch;
export function setFetch(fn) { fetchFn = fn || fetch; }

export const handler = async (event) => {
  const secret = process.env.TRIAL_HOOK_SECRET;
  if (!secret) return { statusCode: 200, body: "trial hook is off" };
  let payload = null;
  try { payload = JSON.parse(event.body || "{}").payload; } catch { payload = null; }
  const contact = contactBodyFor(payload);
  const body = contact || bodyFor(payload);
  if (!body) return { statusCode: 200, body: "not a trial form" };
  const url = contact ? CONTACT_HOOK : HOOK;
  /* One more try if the game did not answer: the game does nothing twice for
     one submission id. */
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const status = await post(body, secret, fetchFn, url);
      console.log(`trial hook: game answered ${status} (attempt ${attempt})`);
      if (status < 500) return { statusCode: 200, body: `game ${status}` };
    } catch (error) {
      console.log(`trial hook: no answer (attempt ${attempt}): ${error && error.name}`);
    }
  }
  return { statusCode: 200, body: "game not reached" };
};
