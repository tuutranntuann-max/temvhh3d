const REALM_STAGES = ['Sơ Kỳ', 'Trung Kỳ', 'Hậu Kỳ', 'Đỉnh Phong'];
const STARS_PER_STAGE = 9;
const SUBREALMS_PER_REALM = REALM_STAGES.length * STARS_PER_STAGE;

function getSubrealmExpCost(totalExpRequired, subrealmIndex) {
  const total = Math.max(1, Math.round(Number(totalExpRequired) || 1));
  const index = Math.max(0, Math.min(SUBREALMS_PER_REALM - 1, Math.floor(Number(subrealmIndex) || 0)));
  const start = Math.floor((total * index) / SUBREALMS_PER_REALM);
  const end = Math.floor((total * (index + 1)) / SUBREALMS_PER_REALM);
  return Math.max(1, end - start);
}

function ensureRealmProgress(user, realms) {
  const realmId = Math.max(0, Math.min(realms.length - 1, Math.floor(Number(user.realmId) || 0)));
  const nextRealm = realms[realmId + 1] || null;

  if (user.realmProgressVersion !== 1 || !Number.isInteger(user.realmSubrealmIndex)) {
    const legacyExp = Math.max(0, Math.floor(Number(user.exp) || 0));
    if (nextRealm) {
      const required = Math.max(1, Math.round(Number(nextRealm.expRequired) || 1));
      const completed = Math.min(
        SUBREALMS_PER_REALM - 1,
        Math.floor((legacyExp * SUBREALMS_PER_REALM) / required)
      );
      const convertedExp = Math.min(legacyExp, Math.floor((required * completed) / SUBREALMS_PER_REALM));
      user.realmSubrealmIndex = completed;
      user.exp = legacyExp - convertedExp;
    } else {
      user.realmSubrealmIndex = SUBREALMS_PER_REALM - 1;
    }
    user.realmProgressVersion = 1;
  }

  user.realmSubrealmIndex = Math.max(
    0,
    Math.min(SUBREALMS_PER_REALM - 1, Math.floor(Number(user.realmSubrealmIndex) || 0))
  );
  const rank = user.realmSubrealmIndex;
  const stageIndex = Math.floor(rank / STARS_PER_STAGE);
  const star = (rank % STARS_PER_STAGE) + 1;
  const nextRank = Math.min(SUBREALMS_PER_REALM - 1, rank + 1);
  const nextStageIndex = Math.floor(nextRank / STARS_PER_STAGE);

  return {
    stageIndex,
    stageName: REALM_STAGES[stageIndex],
    star,
    nextStageName: REALM_STAGES[nextStageIndex],
    nextStar: (nextRank % STARS_PER_STAGE) + 1,
    subrealmIndex: rank,
    subrealmsPerRealm: SUBREALMS_PER_REALM,
    isPeak: rank === SUBREALMS_PER_REALM - 1,
    nextExpRequired: nextRealm && rank < SUBREALMS_PER_REALM
      ? getSubrealmExpCost(nextRealm.expRequired, rank)
      : 0
  };
}

module.exports = {
  REALM_STAGES,
  STARS_PER_STAGE,
  SUBREALMS_PER_REALM,
  ensureRealmProgress,
  getSubrealmExpCost
};
