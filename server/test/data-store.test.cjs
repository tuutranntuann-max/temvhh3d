const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

function withIsolatedDatabase(run) {
  const directory = fs.mkdtempSync(path.join(__dirname, '.game-test-'));
  const databasePath = path.join(directory, 'database.json');

  try {
    run({ directory, databasePath });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function loadDatabaseInChild(databasePath) {
  const storePath = path.resolve(__dirname, '../data/store.js');
  const script = `process.stdout.write(JSON.stringify(require(${JSON.stringify(storePath)}).loadDb()))`;
  const result = spawnSync(process.execPath, ['-e', script], {
    encoding: 'utf8',
    env: { ...process.env, TEMV_DATABASE_PATH: databasePath, TEMV_DATA_DIR: '' }
  });

  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return JSON.parse(result.stdout);
}

test('database migration preserves existing player progression and feature data', () => {
  withIsolatedDatabase(({ databasePath }) => {
    const player = {
      id: 'legacy-player',
      username: 'legacy-player',
      email: 'legacy@example.test',
      realmId: 7,
      exp: 8432,
      gender: 'female',
      defeatedBossIds: ['boss_hac_long'],
      items: { linhThach: 81, danDuoc: 12, doKiepPhu: 3 }
    };
    fs.writeFileSync(databasePath, JSON.stringify({ users: [player] }), 'utf8');

    const migrated = loadDatabaseInChild(databasePath);

    assert.deepEqual(migrated.users.find((user) => user.id === player.id), player);
    assert.ok(fs.existsSync(`${databasePath}.bak`));
  });
});

test('database startup recovers a corrupt primary from its isolated backup', () => {
  withIsolatedDatabase(({ databasePath }) => {
    const recoveredPlayer = {
      id: 'backup-player',
      username: 'backup-player',
      email: 'backup@example.test',
      realmId: 4,
      exp: 5123,
      items: { linhThach: 12, danDuoc: 7, doKiepPhu: 1 }
    };
    fs.writeFileSync(`${databasePath}.bak`, JSON.stringify({ users: [recoveredPlayer] }), 'utf8');
    fs.writeFileSync(databasePath, '{invalid json', 'utf8');

    const recovered = loadDatabaseInChild(databasePath);

    assert.deepEqual(recovered.users.find((user) => user.id === recoveredPlayer.id), recoveredPlayer);
    assert.ok(fs.readdirSync(path.dirname(databasePath)).some((name) => name.startsWith('database.json.corrupt-')));
  });
});
