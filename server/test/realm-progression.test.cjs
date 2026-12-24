const assert = require('node:assert/strict');
const test = require('node:test');
const {
  REALM_STAGES,
  SUBREALMS_PER_REALM,
  ensureRealmProgress,
  getSubrealmExpCost
} = require('../data/realmProgression');

const realms = [
  { id: 0, expRequired: 100 },
  { id: 1, expRequired: 360 }
];

test('legacy realm progress maps into a stage and star without changing the major realm', () => {
  const user = { realmId: 0, exp: 180 };
  const progress = ensureRealmProgress(user, realms);

  assert.equal(user.realmId, 0);
  assert.equal(user.realmProgressVersion, 1);
  assert.equal(progress.subrealmIndex, 18);
  assert.equal(progress.stageName, REALM_STAGES[2]);
  assert.equal(progress.star, 1);
  assert.equal(user.exp + 180, 180);
});

test('fresh progression starts at the first star and each realm consumes its exact exp budget', () => {
  const user = { realmId: 0, realmProgressVersion: 1, realmSubrealmIndex: 0, exp: 0 };
  const costs = Array.from({ length: SUBREALMS_PER_REALM }, (_, index) =>
    getSubrealmExpCost(realms[1].expRequired, index)
  );

  assert.equal(ensureRealmProgress(user, realms).stageName, REALM_STAGES[0]);
  assert.equal(ensureRealmProgress(user, realms).star, 1);
  assert.equal(costs.reduce((sum, cost) => sum + cost, 0), realms[1].expRequired);
});

test('legacy users already at the last configured realm are mapped to its peak', () => {
  const user = { realmId: 1, exp: 0 };
  const progress = ensureRealmProgress(user, realms);

  assert.equal(progress.isPeak, true);
  assert.equal(progress.stageName, REALM_STAGES[3]);
  assert.equal(progress.star, 9);
});
