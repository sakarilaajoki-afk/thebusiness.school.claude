'use strict';
/*
 * What a lesson map or year plan was built from: the map's rows and the
 * game's names for the board's topics and lessons (the course's own titles).
 * The builders record it in built.json; scripts/lesson-map-page.js refuses
 * to write the page while an image was built from other names.
 */
const crypto = require('crypto');
module.exports = function stamp(Cards, map, extra) {
  const board = Cards.BOARDS.find((b) => b.id === map.board);
  if (!board) throw new Error(`${map.id}: no board ${map.board}`);
  const topics = Cards.topicChoices(board.course || '', board.id)
    .map((t) => [t.id, t.title, Cards.lessonChoices(t.id, board.level, board.id).map((l) => [l.lesson, l.title])]);
  return crypto.createHash('sha256').update(JSON.stringify([map.title, map.head, map.foot, map.rows, topics, extra || ''])).digest('hex').slice(0, 16);
};
