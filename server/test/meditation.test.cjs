const assert = require('node:assert/strict');
const test = require('node:test');
const {
  isValidMeditationDuration,
  recordMeditationHeartbeat
} = require('../data/meditation');

test('only the four configured meditation durations are accepted', () => {
  for (const duration of [10, 15, 50, 60]) assert.equal(isValidMeditationDuration(duration), true);
  for (const duration of [0, 5, 30, 120, '15m']) assert.equal(isValidMeditationDuration(duration), false);
});

test('online heartbeat advances time by the bounded server-measured interval', () => {
  const session = {
    durationSeconds: 100,
    elapsedSeconds: 10,
    lastHeartbeatAt: 100000
  };

  assert.equal(recordMeditationHeartbeat(session, 112500), false);
  assert.equal(session.elapsedSeconds, 22);
});

test('long offline gaps do not count as meditation time', () => {
  const session = {
    durationSeconds: 600,
    elapsedSeconds: 20,
    lastHeartbeatAt: 100000
  };

  assert.equal(recordMeditationHeartbeat(session, 131001), false);
  assert.equal(session.elapsedSeconds, 20);
  assert.equal(session.lastHeartbeatAt, 131001);
});
