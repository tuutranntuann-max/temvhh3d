const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { BOSSES } = require('../data/seedData');

test('boss catalog contains the original eleven plus ten uniquely illustrated bosses', () => {
  assert.equal(BOSSES.length, 21);
  assert.equal(new Set(BOSSES.map((boss) => boss.id)).size, BOSSES.length);
  assert.equal(new Set(BOSSES.slice(11).map((boss) => boss.image)).size, 10);
  assert.deepEqual(
    BOSSES.map((boss) => boss.recommendedPower),
    [...BOSSES.map((boss) => boss.recommendedPower)].sort((first, second) => first - second)
  );

  for (const boss of BOSSES) {
    assert.ok(boss.image, `${boss.id} must have an illustration`);
    const imagePath = path.resolve(__dirname, '../../client/public', `.${boss.image}`);
    assert.ok(fs.existsSync(imagePath), `${boss.id} illustration must exist at ${imagePath}`);
  }
});
