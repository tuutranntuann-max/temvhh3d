const assert = require('node:assert/strict');
const test = require('node:test');
const { isBossUnlocked, recordBossDefeat } = require('../data/bossProgression');

const bosses = [{ id: 'one' }, { id: 'two' }, { id: 'three' }];

test('bosses unlock in sequence only after the previous boss is defeated', () => {
  const user = { defeatedBossIds: [] };

  assert.equal(isBossUnlocked(bosses, user, 'one'), true);
  assert.equal(isBossUnlocked(bosses, user, 'two'), false);
  assert.equal(recordBossDefeat(bosses, user, 'two').status, 'locked');
  assert.equal(recordBossDefeat(bosses, user, 'one').status, 'defeated');
  assert.equal(isBossUnlocked(bosses, user, 'two'), true);
  assert.equal(isBossUnlocked(bosses, user, 'three'), false);
});

test('a boss victory cannot be recorded twice for duplicate rewards', () => {
  const user = { defeatedBossIds: [] };

  assert.equal(recordBossDefeat(bosses, user, 'one').status, 'defeated');
  assert.equal(recordBossDefeat(bosses, user, 'one').status, 'already_defeated');
  assert.deepEqual(user.defeatedBossIds, ['one']);
});
