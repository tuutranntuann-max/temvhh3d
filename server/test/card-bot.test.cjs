const assert = require('node:assert/strict');
const test = require('node:test');
const { parseGeminiCardMove } = require('../data/cardBot');

const hand = [{ id: '3_spades' }, { id: '4_hearts' }];

test('card bot parser accepts a valid play and strips markdown fences', () => {
  const move = parseGeminiCardMove('```json\n{"pass":false,"cardIds":["3_spades"],"reason":"Small lead"}\n```', hand);

  assert.deepEqual(move, { pass: false, cardIds: ['3_spades'], reason: 'Small lead' });
});

test('card bot parser rejects unknown and duplicate card IDs', () => {
  assert.throws(() => parseGeminiCardMove('{"pass":false,"cardIds":["outside"]}', hand));
  assert.throws(() => parseGeminiCardMove('{"pass":false,"cardIds":["3_spades","3_spades"]}', hand));
  assert.throws(() => parseGeminiCardMove('{"pass":true,"cardIds":["3_spades"]}', hand));
});
