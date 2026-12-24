import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Swords, Shield, Zap, Flame, Sparkles, Trophy, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import MeditatingCultivator2D from '../components/MeditatingCultivator2D';
import { isBossUnlocked } from '../data/bossProgression';

export default function BossArenaPage() {
  const { user, setUser, gameConfig, showToast, setAuthModalOpen } = useApp();
  const bosses = gameConfig.bosses || [];
  const skins = gameConfig.skins || [];
  const realms = gameConfig.realms || [];

  const [selectedBoss, setSelectedBoss] = useState(null);
  const [battleState, setBattleState] = useState(null); // { playerHp, playerMaxHp, bossHp, bossMaxHp, mana, logs, status, shieldTurns }
  const [floatingDmg, setFloatingDmg] = useState(null);
  const [bossShake, setBossShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);
  const [autoFight, setAutoFight] = useState(false);
  const busyTurn = useRef(false);

  const equippedSkin =
    skins.find((s) => s.id === (user?.equippedSkin || 'skin_default')) || skins[0] || {};

  const startBattle = (boss) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!isBossUnlocked(bosses, user, boss.id)) {
      showToast('Hãy đánh bại boss đứng trước để mở khóa bí cảnh này.', 'error');
      return;
    }
    const playerPower = user.combatPower || 120;
    const playerMaxHp = playerPower * 10;
    setSelectedBoss(boss);
    setAutoFight(false);
    setBattleState({
      playerHp: playerMaxHp,
      playerMaxHp,
      bossHp: boss.maxHp,
      bossMaxHp: boss.maxHp,
      mana: 50,
      shieldTurns: 0,
      status: 'fighting', // fighting | won | lost
      logs: [`⚔️ Đạo hữu tiến vào Bí Cảnh khiêu chiến [${boss.name}]!`]
    });
  };

  const executeSkill = async (skillType) => {
    if (!battleState || battleState.status !== 'fighting' || busyTurn.current) return;
    busyTurn.current = true;

    const power = user?.combatPower || 120;
    let dmg = 0;
    let manaDelta = 0;
    let heal = 0;
    let newShield = Math.max(0, battleState.shieldTurns - 1);
    let skillName = '';

    if (skillType === 'basic') {
      dmg = Math.round(power * (1.1 + Math.random() * 0.35));
      manaDelta = 25;
      skillName = 'Phi Kiếm Trảm';
    } else if (skillType === 'thunder') {
      if (battleState.mana < 40) {
        showToast('Không đủ Linh Lực (Cần 40 MP)!', 'error');
        busyTurn.current = false;
        return;
      }
      dmg = Math.round(power * (2.4 + Math.random() * 0.5));
      manaDelta = -40;
      skillName = 'Cửu Thiên Thần Lôi';
    } else if (skillType === 'shield') {
      if (battleState.mana < 30) {
        showToast('Không đủ Linh Lực (Cần 30 MP)!', 'error');
        busyTurn.current = false;
        return;
      }
      dmg = Math.round(power * 0.6);
      heal = Math.round(battleState.playerMaxHp * 0.28);
      newShield = 2;
      manaDelta = -30;
      skillName = 'Bát Quái Hộ Thể';
    } else if (skillType === 'ultimate') {
      if (battleState.mana < 80) {
        showToast('Không đủ Linh Lực (Cần 80 MP)!', 'error');
        busyTurn.current = false;
        return;
      }
      dmg = Math.round(power * (4.2 + Math.random() * 0.8));
      manaDelta = -80;
      skillName = 'Đạp Thiên Nhất Chỉ';
    }

    // Player hits Boss
    setBossShake(true);
    setFloatingDmg({ target: 'boss', text: `-${dmg.toLocaleString('vi-VN')}`, color: '#facc15' });
    setTimeout(() => setBossShake(false), 350);

    const nextBossHp = Math.max(0, battleState.bossHp - dmg);
    const nextMana = Math.min(100, Math.max(0, battleState.mana + manaDelta));
    let nextPlayerHp = Math.min(battleState.playerMaxHp, battleState.playerHp + heal);

    const updatedLogs = [
      `✨ Bạn thi triển [${skillName}] gây ${dmg.toLocaleString('vi-VN')} sát thương${
        heal > 0 ? ` & hồi ${heal.toLocaleString('vi-VN')} HP` : ''
      }!`,
      ...battleState.logs.slice(0, 6)
    ];

    if (nextBossHp <= 0) {
      setBattleState((prev) => ({
        ...prev,
        bossHp: 0,
        playerHp: nextPlayerHp,
        mana: nextMana,
        status: 'won',
        logs: [`🏆 Trảm diệt thành công ${selectedBoss.name}!`, ...updatedLogs]
      }));
      setAutoFight(false);
      confetti({ particleCount: 100, spread: 75 });
      try {
        const res = await apiFetch('/api/game/boss/victory', {
          method: 'POST',
          body: JSON.stringify({ bossId: selectedBoss.id })
        });
        setUser(res.user);
        showToast(res.message);
      } catch (err) {
        showToast(err.message, 'error');
      }
      busyTurn.current = false;
      return;
    }

    // Boss counter-attacks after short delay
    setTimeout(() => {
      const shieldMult = newShield > 0 ? 0.35 : 1;
      const bossRaw = selectedBoss.attack * (0.85 + Math.random() * 0.35);
      const bossDmg = Math.max(1, Math.round(bossRaw * shieldMult));
      nextPlayerHp = Math.max(0, nextPlayerHp - bossDmg);

      setPlayerShake(true);
      setFloatingDmg({ target: 'player', text: `-${bossDmg.toLocaleString('vi-VN')}`, color: '#fb7185' });
      setTimeout(() => setPlayerShake(false), 350);

      setBattleState((prev) => ({
        ...prev,
        bossHp: nextBossHp,
        playerHp: nextPlayerHp,
        mana: nextMana,
        shieldTurns: newShield,
        status: nextPlayerHp <= 0 ? 'lost' : 'fighting',
        logs: [
          nextPlayerHp <= 0
            ? `💀 Đạo hữu bị trọng thương! Hãy nâng cao cảnh giới hoặc trang bị Skin mạnh hơn rồi tái chiến!`
            : `🔥 [${selectedBoss.name}] phản kích gây ${bossDmg.toLocaleString('vi-VN')} sát thương!`,
          ...updatedLogs
        ]
      }));

      if (nextPlayerHp <= 0) setAutoFight(false);
      busyTurn.current = false;
    }, 450);
  };

  useEffect(() => {
    if (!autoFight || !battleState || battleState.status !== 'fighting') return;
    const timer = setInterval(() => {
      if (busyTurn.current) return;
      if (battleState.playerHp < battleState.playerMaxHp * 0.4 && battleState.mana >= 30) {
        executeSkill('shield');
      } else if (battleState.mana >= 80) {
        executeSkill('ultimate');
      } else if (battleState.mana >= 40) {
        executeSkill('thunder');
      } else {
        executeSkill('basic');
      }
    }, 1100);
    return () => clearInterval(timer);
  }, [autoFight, battleState]);

  return (
    <div className="space-y-8 pb-14">
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-rose-500/25 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Swords className="w-7 h-7 text-rose-400" /> Bí Cảnh Vạn Yêu — Đánh Boss Tu Tiên 2D
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Sử dụng Lực Chiến cảnh giới & Pháp Y Tọa Thiền để tiêu diệt Yêu Vương, thu thập lượng lớn Độ Kiếp Phù & Đan Dược!
          </p>
        </div>
        {user && (
          <div className="px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-amber-400/30 text-right shrink-0">
            <p className="text-[11px] text-slate-400">Lực Chiến Của Bạn</p>
            <p className="text-lg font-black text-amber-300">
              ⚔️ {user.combatPower?.toLocaleString('vi-VN')}
            </p>
          </div>
        )}
      </div>

      {/* Active 2D Boss Battle Stage */}
      {selectedBoss && battleState && (
        <section className="glass-card rounded-3xl p-6 sm:p-8 border-2 border-rose-500/35 relative overflow-hidden space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold">
              ⚡ CHIẾN TRƯỜNG BÍ CẢNH 2D
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAutoFight(!autoFight)}
                disabled={battleState.status !== 'fighting'}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  autoFight
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-slate-800 text-cyan-300 border border-cyan-400/30'
                }`}
              >
                {autoFight ? '⚡ Đang Tự Đánh...' : '🤖 Bật Auto Chiến Đấu'}
              </button>
              <button
                onClick={() => setSelectedBoss(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Rời Bí Cảnh
              </button>
            </div>
          </div>

          {/* 2D Combatants Arena */}
          <div className="grid grid-cols-1 md:grid-cols-11 gap-6 items-center bg-slate-950/75 rounded-3xl p-6 border border-white/10 relative">
            {/* Player Side */}
            <motion.div
              animate={playerShake ? { x: [-10, 10, -8, 8, 0] } : {}}
              className="md:col-span-5 flex flex-col items-center space-y-3 relative"
            >
              {floatingDmg?.target === 'player' && (
                <AnimatePresence>
                  <motion.span
                    key={floatingDmg.text + Date.now()}
                    initial={{ opacity: 1, y: 0 }}
                    animate={{ opacity: 0, y: -45 }}
                    className="absolute top-2 text-2xl font-black text-rose-400 z-30"
                  >
                    {floatingDmg.text}
                  </motion.span>
                </AnimatePresence>
              )}

              <MeditatingCultivator2D
                skin={equippedSkin}
                realm={user?.realm}
                isMeditatingPulse={battleState.shieldTurns > 0}
                size={190}
              />

              <div className="w-full max-w-xs space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-cyan-300">{user?.displayName}</span>
                  <span>
                    {battleState.playerHp.toLocaleString('vi-VN')} / {battleState.playerMaxHp.toLocaleString('vi-VN')} HP
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                    style={{ width: `${(battleState.playerHp / battleState.playerMaxHp) * 100}%` }}
                  />
                </div>
                {/* Mana Bar */}
                <div className="flex justify-between text-[11px] text-indigo-300 font-semibold">
                  <span>Linh Lực (MP)</span>
                  <span>{battleState.mana}/100</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-400 to-purple-500 transition-all duration-300"
                    style={{ width: `${battleState.mana}%` }}
                  />
                </div>
              </div>
            </motion.div>

            {/* VS Emblem */}
            <div className="md:col-span-1 flex justify-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center font-black text-white shadow-lg">
                VS
              </div>
            </div>

            {/* Boss Side */}
            <motion.div
              animate={bossShake ? { x: [12, -12, 10, -10, 0], scale: [1, 1.08, 1] } : { y: [0, -10, 0] }}
              transition={bossShake ? { duration: 0.35 } : { duration: 3, repeat: Infinity }}
              className="md:col-span-5 flex flex-col items-center space-y-3 relative"
            >
              {floatingDmg?.target === 'boss' && (
                <motion.span
                  key={floatingDmg.text + battleState.bossHp}
                  initial={{ opacity: 1, y: 0, scale: 1.2 }}
                  animate={{ opacity: 0, y: -55, scale: 1 }}
                  className="absolute top-2 text-2xl sm:text-3xl font-black text-amber-300 drop-shadow z-30"
                >
                  {floatingDmg.text}
                </motion.span>
              )}

              <div
                className="w-44 h-44 rounded-full flex items-center justify-center relative border-2 overflow-hidden"
                style={{
                  borderColor: selectedBoss.color,
                  background: `radial-gradient(circle, ${selectedBoss.color}44 0%, rgba(15,23,42,0.9) 75%)`,
                  boxShadow: `0 0 45px ${selectedBoss.color}55`
                }}
              >
                <img
                  src={selectedBoss.image || '/assets/thuymac/boss_arena_bg.jpg'}
                  alt={selectedBoss.name}
                  className="w-full h-full object-contain p-2 drop-shadow-xl"
                />
              </div>

              <div className="w-full max-w-xs space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span style={{ color: selectedBoss.color }}>{selectedBoss.name}</span>
                  <span>
                    {battleState.bossHp.toLocaleString('vi-VN')} / {battleState.bossMaxHp.toLocaleString('vi-VN')} HP
                  </span>
                </div>
                <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-300"
                    style={{ width: `${(battleState.bossHp / battleState.bossMaxHp) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 text-center">{selectedBoss.title}</p>
              </div>
            </motion.div>
          </div>

          {/* Skill Controls or Result Banner */}
          {battleState.status === 'fighting' ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                onClick={() => executeSkill('basic')}
                className="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/35 text-left transition cursor-pointer"
              >
                <p className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
                  <Swords className="w-4 h-4" /> Phi Kiếm Trảm
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Sát thương cơ bản • Hồi +25 MP</p>
              </button>

              <button
                onClick={() => executeSkill('thunder')}
                className="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-purple-400/35 text-left transition cursor-pointer"
              >
                <p className="text-xs font-extrabold text-purple-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4" /> Cửu Thiên Thần Lôi
                </p>
                <p className="text-[11px] text-slate-400 mt-1">250% Sát thương lôi hệ • Tốn 40 MP</p>
              </button>

              <button
                onClick={() => executeSkill('shield')}
                className="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-emerald-400/35 text-left transition cursor-pointer"
              >
                <p className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" /> Bát Quái Hộ Thể
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Hồi 28% HP & Giảm 65% ST • Tốn 30 MP</p>
              </button>

              <button
                onClick={() => executeSkill('ultimate')}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-rose-500/20 hover:from-amber-500/30 hover:to-rose-500/30 border border-amber-400/50 text-left transition cursor-pointer"
              >
                <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" /> Đạp Thiên Nhất Chỉ
                </p>
                <p className="text-[11px] text-amber-200/80 mt-1">Tuyệt kỹ 450% Sát thương • Tốn 80 MP</p>
              </button>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trophy
                  className={`w-8 h-8 ${
                    battleState.status === 'won' ? 'text-amber-400' : 'text-rose-400'
                  }`}
                />
                <div>
                  <h3 className="font-extrabold text-white">
                    {battleState.status === 'won'
                      ? `Đại Thắng! Đã Trảm Diệt ${selectedBoss.name}!`
                      : 'Khiêu Chiến Thất Bại — Cần Tu Luyện Thêm!'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {battleState.status === 'won'
                      ? 'Chiến lợi phẩm đã tự động chuyển vào Túi Trữ Vật của đạo hữu!'
                      : 'Hãy đọc thêm chương truyện, uống Đan Dược và Độ Kiếp để tăng Lực Chiến.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => startBattle(selectedBoss)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Khiêu Chiến Lại
              </button>
            </div>
          )}

          {/* Combat Log */}
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1 max-h-32 overflow-y-auto">
            {battleState.logs.map((log, i) => (
              <p key={i} className="text-xs text-slate-300">
                {log}
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Boss Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {bosses.map((boss) => {
          const reqRealm = realms[boss.minRealmId] || realms[0] || { name: 'Ngưng Khí Kỳ' };
          const unlocked = isBossUnlocked(bosses, user, boss.id);
          const defeated = Array.isArray(user?.defeatedBossIds) && user.defeatedBossIds.includes(boss.id);
          return (
            <div
              key={boss.id}
              className={`glass-card rounded-3xl p-6 flex flex-col justify-between border border-white/10 ${unlocked ? '' : 'opacity-65'}`}
            >
              <div>
                <div className="h-36 mb-4 rounded-2xl bg-slate-950/60 flex items-center justify-center overflow-hidden">
                  <img
                    src={boss.image || '/assets/thuymac/boss_arena_bg.jpg'}
                    alt={boss.name}
                    className="h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-4xl w-14 h-14 rounded-2xl flex items-center justify-center border"
                    style={{
                      borderColor: `${boss.color}55`,
                      backgroundColor: `${boss.color}18`
                    }}
                  >
                    {boss.avatarEmoji || '🐉'}
                  </span>
                  <div className="text-right">
                    <span className="text-[10px] px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 font-bold">
                      Đề xuất: {reqRealm.name}
                    </span>
                    <p className="text-xs font-bold text-slate-300 mt-1.5">
                      ❤️ {boss.maxHp.toLocaleString('vi-VN')} HP
                    </p>
                  </div>
                </div>

                <h3 className="text-lg font-extrabold text-white">{boss.name}</h3>
                <p className="text-xs font-semibold" style={{ color: boss.color }}>
                  {boss.title}
                </p>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">{boss.description}</p>

                <div className="mt-4 pt-3 border-t border-white/5">
                  <p className="text-[11px] text-slate-400 mb-1.5 font-semibold">Chiến lợi phẩm rơi ra:</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                      +{boss.rewards.exp} Tu Vi
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                      +{boss.rewards.linhThach} Linh Thạch
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      +{boss.rewards.danDuoc} Đan Dược
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      +{boss.rewards.doKiepPhu} Độ Kiếp Phù
                    </span>
                  </div>
                </div>
              </div>

              <button
                disabled={!unlocked}
                onClick={() => {
                  startBattle(boss);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full mt-5 py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 hover:opacity-95 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-800 disabled:opacity-80"
              >
                <Sparkles className="w-4 h-4" />
                {defeated ? 'Đã đánh bại - có thể khiêu chiến lại' : unlocked ? 'Khiêu Chiến Boss Ngay' : 'Đánh bại boss trước để mở khóa'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
