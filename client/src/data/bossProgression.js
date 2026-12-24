export function isBossUnlocked(bosses, user, bossId) {
  const bossIndex = bosses.findIndex((boss) => boss.id === bossId);
  if (bossIndex < 0) return false;

  const defeatedBossIds = new Set(Array.isArray(user?.defeatedBossIds) ? user.defeatedBossIds : []);
  return bosses.slice(0, bossIndex).every((boss) => defeatedBossIds.has(boss.id));
}
