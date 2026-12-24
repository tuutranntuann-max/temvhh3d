const assert = require('node:assert/strict');
const test = require('node:test');
const {
  HERB_GROWTH_MS,
  ensureHerbGarden,
  plantHerb,
  harvestHerb,
  brewHerbPill
} = require('../data/herbGarden');

test('planting charges Linh Thach and stores an offline-safe ready timestamp', () => {
  const user = { items: { linhThach: 20, danDuoc: 0, doKiepPhu: 0 } };
  const result = plantHerb(user, 'plot_1', 1000);

  assert.equal(result.readyAt, 1000 + HERB_GROWTH_MS);
  assert.equal(user.items.linhThach, 10);
  assert.equal(ensureHerbGarden(user).plots[0].readyAt, 1000 + HERB_GROWTH_MS);
});

test('harvesting is blocked before maturity and rewards exactly three herbs when ready', () => {
  const user = { items: { linhThach: 10, danDuoc: 0, doKiepPhu: 0 } };
  plantHerb(user, 'plot_2', 5000);

  assert.match(harvestHerb(user, 'plot_2', 5000 + HERB_GROWTH_MS - 1).error, /chưa chín/);
  assert.equal(harvestHerb(user, 'plot_2', 5000 + HERB_GROWTH_MS).herbs, 3);
  assert.equal(user.herbGarden.herbs, 3);
  assert.equal(user.herbGarden.plots[1].plantedAt, null);
});

test('brewing consumes three herbs and adds one usable cultivation pill', () => {
  const user = {
    items: { linhThach: 0, danDuoc: 2, doKiepPhu: 0 },
    herbGarden: { herbs: 3, plots: [] }
  };
  const result = brewHerbPill(user);

  assert.equal(result.danDuoc, 1);
  assert.equal(user.herbGarden.herbs, 0);
  assert.equal(user.items.danDuoc, 3);
});
