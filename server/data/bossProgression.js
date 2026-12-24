function isBossUnlocked(bosses, user, bossId) {
  const bossIndex = bosses.findIndex((boss) => boss.id === bossId);
  if (bossIndex < 0) return false;

  const defeatedBossIds = new Set(Array.isArray(user.defeatedBossIds) ? user.defeatedBossIds : []);
  return bosses.slice(0, bossIndex).every((boss) => defeatedBossIds.has(boss.id));
}

function recordBossDefeat(bosses, user, bossId) {
  if (!bosses.some((boss) => boss.id === bossId)) return { status: 'not_found' };

  if (!Array.isArray(user.defeatedBossIds)) user.defeatedBossIds = [];
  if (user.defeatedBossIds.includes(bossId)) return { status: 'already_defeated' };
  if (!isBossUnlocked(bosses, user, bossId)) {
    const nextBoss = bosses.find((boss) => !user.defeatedBossIds.includes(boss.id));
    return { status: 'locked', nextBoss };
  }

  user.defeatedBossIds.push(bossId);
  return { status: 'defeated' };
}

module.exports = { isBossUnlocked, recordBossDefeat };
