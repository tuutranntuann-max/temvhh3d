function pickRandomPvpPair(queue, now, matchmakingWindowMs, random = Math.random) {
  const ready = queue.filter((ticket) => now - ticket.joinedAt >= matchmakingWindowMs);
  if (ready.length < 2) return null;

  const firstIndex = Math.floor(random() * ready.length);
  let secondIndex = Math.floor(random() * (ready.length - 1));
  if (secondIndex >= firstIndex) secondIndex += 1;

  return [ready[firstIndex], ready[secondIndex]];
}

module.exports = { pickRandomPvpPair };
