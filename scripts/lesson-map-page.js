#!/usr/bin/env node
'use strict';
/*
 * The course select, counts, image and links on lesson-map/index.html, read from the game.
 *
 *   node scripts/lesson-map-page.js --game <checkout of the game>
 *
 * One option per exam board course on the game's Class menu (scripts/lesson-matrix.js
 * offered()), in the order of scripts/curriculum-lesson-codes.json; a course with two
 * lesson maps (OCR A Level: H431 and H436) has an option for each. Counts are the
 * course's topics and lessons in the game (topicChoices, lessonChoices with the board).
 *
 * The page is written only when every course on the menu has a lesson map
 * (_spec-check/lesson-maps/maps.js) and a year plan (_spec-check/year-plan/plans.js),
 * every map is for a course on the menu, and every map and plan image was built from
 * the game's current topic and lesson names (built.json, written by the builders).
 * Otherwise it lists what to rebuild and writes nothing:
 *   node _spec-check/lesson-maps/build.js --game <game>
 *   node _spec-check/year-plan/build.js --game <game>
 * The image and PDF links carry the build stamp, so a rebuilt file is never served stale.
 */
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = path.resolve(arg('--game', ''));
const SITE = path.resolve(__dirname, '..');
const PAGE = path.join(SITE, 'lesson-map/index.html');
if (!fs.existsSync(path.join(GAME, 'lib/motor-topic-cards.js'))) { console.error('--game <checkout of the game> is required'); process.exit(2); }
const Cards = require(path.join(GAME, 'lib/motor-topic-cards.js'));
const Matrix = require(path.join(GAME, 'scripts/lesson-matrix.js'));
const MAPS = require(path.join(SITE, '_spec-check/lesson-maps/maps.js'));
const PLANS = require(path.join(SITE, '_spec-check/year-plan/plans.js'));
const stamp = require(path.join(SITE, '_spec-check/lesson-maps/stamp.js'));
const readJson = (p) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {});
const BUILT_MAPS = readJson(path.join(SITE, '_spec-check/lesson-maps/built.json'));
const BUILT_PLANS = readJson(path.join(SITE, '_spec-check/year-plan/built.json'));
const ORDER = JSON.parse(fs.readFileSync(path.join(__dirname, 'curriculum-lesson-codes.json'), 'utf8')).courses.map((c) => c.board);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const offered = Matrix.offered().courses.filter((c) => c.board);
const problems = [];

for (const o of offered) if (!MAPS.some((m) => m.board === o.board)) problems.push(`${o.board} (${o.label}) is on the Class menu but has no lesson map`);
for (const o of offered) if (!ORDER.includes(o.board)) problems.push(`${o.board} is not in scripts/curriculum-lesson-codes.json (the page order)`);

const options = [];
for (const board of ORDER) {
  const o = offered.find((x) => x.board === board);
  if (!o) continue;
  const maps = MAPS.filter((m) => m.board === board);
  const topics = Cards.topicChoices(o.classId, o.board);
  const lessons = topics.reduce((n, t) => n + Cards.lessonChoices(t.id, o.level, o.board).length, 0);
  for (const m of maps) {
    const plan = PLANS.find((p) => p.id === m.id);
    if (!plan) { problems.push(`${m.id}: no year plan`); continue; }
    const vm = stamp(Cards, m); const vp = stamp(Cards, m, plan);
    if (BUILT_MAPS[m.id] !== vm) problems.push(`${m.id}: the lesson map image is not built from the game's current names: rebuild the lesson maps`);
    if (BUILT_PLANS[m.id] !== vp) problems.push(`${m.id}: the year plan image is not built from the game's current names: rebuild the year plans`);
    for (const f of [`assets/lesson-maps/lessonmap-${m.id}.pdf`, `assets/lesson-maps/lessonmap-${m.id}.jpg`, `assets/year-plans/yearplan-${m.id}.pdf`])
      if (!fs.existsSync(path.join(SITE, f))) problems.push(`${m.id}: missing ${f}`);
    options.push({ id: m.id, label: maps.length > 1 ? m.title : o.label, lessons, topics: topics.length, vm, vp });
  }
}
for (const m of MAPS) if (!offered.some((o) => o.board === m.board)) problems.push(`${m.id}: board ${m.board} is not on the Class menu`);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`${problems.length} problems: the page was not written`);
  process.exit(1);
}

const count = (o) => `${o.lessons} game lessons across ${o.topics} topics`;
const first = options[0];
const bar = `
    <div class="lm-bar">
      <select id="lm-course" aria-label="Your course">
${options.map((o) => `        <option value="${o.id}">${esc(o.label)}</option>`).join('\n')}
      </select>
      <a class="btn" id="lm-pdf" href="/assets/lesson-maps/lessonmap-${first.id}.pdf?v=${first.vm}" download>Download the PDF</a>
      <a class="btn ghost" id="lm-year" href="/assets/year-plans/yearplan-${first.id}.pdf?v=${first.vp}" target="_blank" rel="noopener">Year plan</a>
    </div>
    <p class="lm-count" id="lm-count">${count(first)}</p>
    `;
const img = `<img id="lm-img" src="/assets/lesson-maps/lessonmap-${first.id}.jpg?v=${first.vm}" width="1588" height="2246" decoding="async" alt="Lesson map for ${esc(first.label)}: each topic with its game lessons" />`;
const table = `{${options.map((o) => `'${o.id}':[${o.lessons},${o.topics},'${o.vm}','${o.vp}']`).join(',')}}`;
const script = `<script>
    document.addEventListener('change',function(e){var s=e.target;if(!s||s.id!=='lm-course')return;var i=document.getElementById('lm-img'),p=document.getElementById('lm-pdf');if(!i||!p)return;
      var n=${table}[s.value];if(!n)return;var c=document.getElementById('lm-count');if(c)c.textContent=n[0]+' game lessons across '+n[1]+' topics';
      var b='/assets/lesson-maps/lessonmap-'+s.value,f=i.parentNode,t=s.options[s.selectedIndex].text;p.href=b+'.pdf?v='+n[2];var y=document.getElementById('lm-year');if(y)y.href='/assets/year-plans/yearplan-'+s.value+'.pdf?v='+n[3];
      var show=function(){f.classList.remove('swap');};
      f.classList.add('swap');
      setTimeout(function(){i.onload=show;i.src=b+'.jpg?v='+n[2];i.alt='Lesson map for '+t+': each topic with its game lessons';setTimeout(show,1200);},240);});
  </script>`;

function between(s, a, b, text) {
  const i = s.indexOf(a); const j = s.indexOf(b, i + a.length);
  if (i < 0 || j < i) throw new Error(`markers not found: ${a}`);
  return s.slice(0, i + a.length) + text + s.slice(j);
}
let page = fs.readFileSync(PAGE, 'utf8');
const before = page;
page = between(page, '<!-- lesson-map:bar (made by scripts/lesson-map-page.js) -->', '<!-- /lesson-map:bar -->', bar);
page = between(page, '<!-- lesson-map:img -->', '<!-- /lesson-map:img -->', img);
page = between(page, '<!-- lesson-map:script -->', '<!-- /lesson-map:script -->', script);
if (page !== before) fs.writeFileSync(PAGE, page);
console.log(`${options.length} lesson maps for ${offered.length} courses; lesson-map ${page !== before ? 'updated' : 'unchanged'}`);
