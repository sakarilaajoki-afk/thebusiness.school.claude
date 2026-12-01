#!/usr/bin/env node
'use strict';
/*
 * "Topics and their lessons" on curriculum-mapping/index.html, read from the game.
 *
 *   node scripts/curriculum-lessons.js --game <checkout of the game>
 *
 * Courses: every exam board course on the game's Class menu
 * (scripts/lesson-matrix.js offered(), the boards), in the order of
 * scripts/curriculum-lesson-codes.json (GCSE level, A level, BTEC, IB).
 * Topics: Cards.topicChoices with the board's own topic names.
 * Lessons: Cards.lessonChoices(topic, level, board), the course's own titles.
 * Codes: scripts/curriculum-lesson-codes.json, one per lesson, with the title
 * the code was written for. A ✓ means the point was checked against the
 * board's specification PDF.
 *
 * The page is written only when every lesson has a code for its current
 * title. Otherwise nothing is written and the script lists each course on
 * the menu without a row, each lesson without a code, and each lesson whose
 * title changed in the game (its content may have changed: read the
 * specification again and update the code and the title in the JSON).
 */
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = path.resolve(arg('--game', ''));
const SITE = path.resolve(__dirname, '..');
const PAGE = path.join(SITE, 'curriculum-mapping/index.html');
if (!fs.existsSync(path.join(GAME, 'lib/motor-topic-cards.js'))) { console.error('--game <checkout of the game> is required'); process.exit(2); }
const Cards = require(path.join(GAME, 'lib/motor-topic-cards.js'));
const Matrix = require(path.join(GAME, 'scripts/lesson-matrix.js'));
const CODES = JSON.parse(fs.readFileSync(path.join(__dirname, 'curriculum-lesson-codes.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const offered = Matrix.offered().courses.filter((c) => c.board);
const problems = [];

for (const o of offered) if (!CODES.courses.some((c) => c.board === o.board)) problems.push(`${o.board} (${o.label}) is on the Class menu but has no row in curriculum-lesson-codes.json`);

let lessonCount = 0;
const boards = [];
for (const c of CODES.courses) {
  const o = offered.find((x) => x.board === c.board);
  if (!o) { problems.push(`${c.id}: board ${c.board} is not on the Class menu; drop it from curriculum-lesson-codes.json`); continue; }
  const used = new Set();
  let n = 0;
  const topics = Cards.topicChoices(o.classId, o.board).map((t) => ({
    name: t.title,
    lessons: Cards.lessonChoices(t.id, o.level, o.board).map((l) => {
      n++;
      const key = `${t.id}:${l.lesson}`;
      used.add(key);
      const row = c.lessons[key];
      if (!row) { problems.push(`${c.id}: ${key} "${l.title}" has no code`); return null; }
      if (row[0] !== l.title) problems.push(`${c.id}: ${key} is now "${l.title}" (the code was for "${row[0]}")`);
      if (!row[1]) problems.push(`${c.id}: ${key} "${l.title}" has an empty code`);
      return { n: l.lesson, title: l.title, code: row[1] };
    }),
  }));
  for (const key of Object.keys(c.lessons)) if (!used.has(key)) problems.push(`${c.id}: ${key} is no longer a lesson of the course`);
  lessonCount += n;
  boards.push({ id: c.id, name: o.label, count: `${topics.length} topics · ${n} lessons`, note: c.note || '', topics });
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`${problems.length} problems: the page was not written`);
  process.exit(1);
}

function replaceBetween(s, begin, end, text) {
  const i = s.indexOf(begin); const j = s.indexOf(end, i + begin.length);
  if (i < 0 || j < i) throw new Error(`markers not found: ${begin}`);
  return s.slice(0, i + begin.length) + text + s.slice(j);
}
const js = JSON.stringify(boards).replace(/\},\{"(name|id)"/g, '},\n        {"$1"');
let page = fs.readFileSync(PAGE, 'utf8');
const before = page;
page = replaceBetween(page, 'Do not edit by hand. */\n', '      /* LESSONS:END */', `      lessonBoards: ${js},\n`);
page = replaceBetween(page, '<select id="cm-course" class="cm-sel" aria-label="Your course">', '</select>',
  `<option value="">All courses</option>${boards.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}`);
if (page !== before) fs.writeFileSync(PAGE, page);
console.log(`${boards.length} courses, ${lessonCount} lessons; curriculum-mapping ${page !== before ? 'updated' : 'unchanged'}`);
