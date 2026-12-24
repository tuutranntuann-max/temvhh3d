const MEDITATION_DURATIONS_MINUTES = [10, 15, 50, 60];
const MAX_HEARTBEAT_GAP_MS = 30000;

function isValidMeditationDuration(value) {
  return MEDITATION_DURATIONS_MINUTES.includes(Number(value));
}

function recordMeditationHeartbeat(session, now = Date.now()) {
  const previous = Number(session.lastHeartbeatAt) || now;
  const elapsed = now - previous;
  if (elapsed > 0 && elapsed <= MAX_HEARTBEAT_GAP_MS) {
    session.elapsedSeconds = Math.min(
      session.durationSeconds,
      (Number(session.elapsedSeconds) || 0) + Math.floor(elapsed / 1000)
    );
  }
  session.lastHeartbeatAt = now;
  return session.elapsedSeconds >= session.durationSeconds;
}

module.exports = {
  MEDITATION_DURATIONS_MINUTES,
  isValidMeditationDuration,
  recordMeditationHeartbeat
};
