import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Moon, Sun, Shield, Eye, Flame, Skull, Sparkles, Send, Users, RotateCcw, Coins } from 'lucide-react';

// ==================== 14 ROLES ACROSS 3 FACTIONS ====================
const ROLES = {
  villager: { id: 'villager', name: 'Dân Thường', team: 'village', sect: 'Tán Tu', icon: '🧘', desc: 'Suy luận và dùng lá phiếu ban ngày để tiêu diệt Ma Sói.' },
  seer: { id: 'seer', name: 'Tiên Tri', team: 'village', sect: 'Diệu Âm Môn', icon: '🔮', desc: 'Mỗi đêm soi 1 người để biết phe Thiện hay Ma Sói.' },
  guard: { id: 'guard', name: 'Bảo Vệ', team: 'village', sect: 'Hoàng Phong Cốc', icon: '🛡️', desc: 'Mỗi đêm bảo vệ 1 người khỏi bị Sói cắn (không bảo vệ 1 người 2 đêm liên tiếp).' },
  witch: { id: 'witch', name: 'Phù Thủy', team: 'village', sect: 'Bách Thảo Tiên Tông', icon: '🧪', desc: 'Có 1 Bình Cứu (cứu người bị Sói cắn) và 1 Bình Độc (giết 1 người, không kích hoạt Thợ Săn).' },
  hunter: { id: 'hunter', name: 'Thợ Săn', team: 'village', sect: 'Lạc Vân Tông', icon: '🏹', desc: 'Khi bị Sói cắn hoặc treo cổ, được bắn kéo theo 1 mục tiêu chết cùng.' },
  elder: { id: 'elder', name: 'Già Làng', team: 'village', sect: 'Thái Cổ Trưởng Lão', icon: '👴', desc: 'Có 2 mạng trước Sói cắn. Nếu bị Dân làng treo cổ, toàn bộ phe Dân mất năng lực!' },
  cupid: { id: 'cupid', name: 'Cupid (Nguyệt Lão)', team: 'village', sect: 'Nguyệt Lão Các', icon: '💘', desc: 'Đêm 1 ghép đôi 2 người. 1 người chết thì người kia chết theo.' },

  wolf: { id: 'wolf', name: 'Ma Sói Thường', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '🐺', desc: 'Cùng đàn Sói bàn bạc và cắn 1 nạn nhân mỗi đêm.' },
  alpha_wolf: { id: 'alpha_wolf', name: 'Sói Đầu Đàn', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '👑', desc: 'Ngoài cắn cùng đàn, 1 lần/trận có thể hóa nạn nhân thành Ma Sói!' },
  wolf_seer: { id: 'wolf_seer', name: 'Sói Tiên Tri', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '👁️', desc: 'Vừa cắn cùng đàn, vừa được soi vai trò của 1 người vào ban đêm.' },
  wolf_cub: { id: 'wolf_cub', name: 'Sói Con', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '🐾', desc: 'Nếu Sói Con chết, đêm hôm sau đàn Sói được cắn 2 người!' },

  jester: { id: 'jester', name: 'Thằng Ngố', team: 'solo', sect: 'Huyễn Ảnh Tán Nhân', icon: '🃏', desc: 'Phe Thứ Ba: Thắng ngay lập tức nếu lừa được Dân làng treo cổ mình!' },
  serial_killer: { id: 'serial_killer', name: 'Sát Nhân Hàng Loạt', team: 'solo', sect: 'Huyết Sát Độc Hành', icon: '🗡️', desc: 'Hoạt động độc lập, mỗi đêm giết 1 người. Thắng khi sống sót cuối cùng.' }
};

const XIANXIA_ITEMS = [
  { id: 'talisman', name: 'Bùa Hộ Mệnh', cost: 20, icon: '🧿', desc: 'Tự động chặn 1 lần bị tấn công ban đêm.' },
  { id: 'mirror', name: 'Kính Chiếu Yêu', cost: 30, icon: '🪞', desc: 'Soi thử vai trò thật của 1 người chơi bất kỳ (1 lần).' },
  { id: 'megaphone', name: 'Loa Truyền Thanh', cost: 15, icon: '📣', desc: 'Tăng +20s thảo luận và nổi bật lập luận của bạn.' },
  { id: 'immunity', name: 'Thẻ Miễn Phiếu', cost: 25, icon: '🕊️', desc: 'Hủy bỏ 1 phiếu bầu chống lại mình vào ban ngày.' }
];

const DEATH_FX = [
  { id: 'lightning', label: '⚡ Thiên Lôi Đánh Xuống', color: '#facc15' },
  { id: 'ink', label: '🖋️ Hóa Thành Hắc Mặc', color: '#94a3b8' },
  { id: 'freeze', label: '❄️ Hàn Băng Phong Ấn', color: '#38bdf8' }
];

const BOT_NAMES = [
  'Hàn Lập', 'Vương Lâm', 'Tiêu Viêm', 'Diệp Phàm', 'Bạch Tiểu Thuần',
  'Lục Tuyết Kỳ', 'Nam Cung Uyển', 'Tô Minh', 'Lâm Động', 'Mục Trần',
  'Thạch Hạo', 'Tần Vũ', 'Lý Thất Dạ', 'Phương Nguyên', 'Trần Bình An'
];

function buildRolePool(count) {
  let pool = [];
  if (count <= 8) {
    pool = ['wolf', 'wolf_seer', 'seer', 'guard', 'witch', 'hunter'];
    while (pool.length < count) pool.push('villager');
  } else if (count <= 12) {
    pool = ['alpha_wolf', 'wolf_cub', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'elder', 'jester'];
    while (pool.length < count) pool.push('villager');
  } else {
    pool = ['alpha_wolf', 'wolf_seer', 'wolf_cub', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'elder', 'cupid', 'jester', 'serial_killer'];
    while (pool.length < count) pool.push('villager');
  }
  pool = pool.slice(0, count);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export default function MaSoiTuTienGame({ user, onSettle, onExit }) {
  // Lobby Config
  const [playerCount, setPlayerCount] = useState(9);
  const [speedMode, setSpeedMode] = useState('classic'); // 'classic' | 'blitz'
  const [revealOnDeath, setRevealOnDeath] = useState(true);
  const [stake, setStake] = useState(20);
  const [deathFxStyle, setDeathFxStyle] = useState('lightning');
  const [ownedItems, setOwnedItems] = useState({}); // { talisman: true, ... }

  // Active Match State
  const [phase, setPhase] = useState('lobby'); // 'lobby' | 'night' | 'day_announce' | 'day_discuss' | 'day_vote' | 'hunter_revenge' | 'ended'
  const [dayNum, setDayNum] = useState(1);
  const [timer, setTimer] = useState(0);
  const [players, setPlayers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [secondTarget, setSecondTarget] = useState(null); // for Cupid
  const [lastGuardedId, setLastGuardedId] = useState(null);
  const [witchPotions, setWitchPotions] = useState({ heal: true, poison: true });
  const [alphaUsed, setAlphaUsed] = useState(false);
  const [wolfCubEnraged, setWolfCubEnraged] = useState(false);
  const [villagePowersLost, setVillagePowersLost] = useState(false);
  const [lovers, setLovers] = useState([]); // [id1, id2]
  const [nightBitePreview, setNightBitePreview] = useState(null); // For Witch
  const [winnerInfo, setWinnerInfo] = useState(null);
  const [deathBanner, setDeathBanner] = useState(null);
  const [itemUsed, setItemUsed] = useState({});

  const linhThach = user?.items?.linhThach || 0;
  const me = players.find((p) => p.isMe);
  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs.length]);

  // Phase Countdown Timer
  useEffect(() => {
    if (phase === 'lobby' || phase === 'ended' || timer <= 0) return;
    const t = setInterval(() => {
      setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [phase, timer]);

  const addLog = (text, kind = 'system') => {
    setLogs((prev) => [...prev.slice(-60), { id: Date.now() + Math.random(), text, kind }]);
  };

  const buyItem = async (item) => {
    if (ownedItems[item.id]) return;
    if (linhThach < item.cost) {
      addLog(`Không đủ ${item.cost} Linh Thạch để mua ${item.name}!`, 'warn');
      return;
    }
    await onSettle?.({ game: 'werewolf', delta: -item.cost, note: `Mua vật phẩm Ma Sói: ${item.name}` });
    setOwnedItems((prev) => ({ ...prev, [item.id]: true }));
  };

  const checkWinCondition = (list, hungPlayer = null) => {
    if (hungPlayer && hungPlayer.role === 'jester') {
      return { team: 'jester', title: '🃏 THẰNG NGỐ THẮNG TUYỆT ĐỐI!', desc: `${hungPlayer.name} đã lừa thành công Dân làng treo cổ mình!` };
    }
    const alive = list.filter((p) => p.alive);
    // Lovers (different teams) last 2 alive
    if (lovers.length === 2 && alive.length === 2 && alive.every((p) => lovers.includes(p.id))) {
      const r1 = ROLES[alive[0].role]?.team;
      const r2 = ROLES[alive[1].role]?.team;
      if (r1 !== r2) {
        return { team: 'lovers', title: '💘 CẶP ĐÔI KHÁC PHE CHIẾN THẮNG!', desc: `${alive[0].name} & ${alive[1].name} là hai người sống sót cuối cùng!` };
      }
    }
    const wolves = alive.filter((p) => ROLES[p.role]?.team === 'wolf');
    const sk = alive.filter((p) => p.role === 'serial_killer');
    const others = alive.filter((p) => ROLES[p.role]?.team !== 'wolf' && p.role !== 'serial_killer');

    if (sk.length > 0 && alive.length <= 2 && wolves.length === 0) {
      return { team: 'serial_killer', title: '🗡️ SÁT NHÂN HÀNG LOẠT THẮNG!', desc: `${sk[0].name} đã thanh trừng toàn bộ tu sĩ trong thôn!` };
    }
    if (wolves.length === 0 && sk.length === 0) {
      return { team: 'village', title: '☀️ PHE DÂN LÀNG CHIẾN THẮNG!', desc: 'Toàn bộ Ma Sói và Tà Tu đã bị tiêu diệt!' };
    }
    if (wolves.length >= others.length + sk.length && wolves.length > 0) {
      return { team: 'wolf', title: '🐺 PHE MA SÓI CHIẾN THẮNG!', desc: 'Số lượng Ma Sói đã áp đảo Dân Làng trong đêm tối!' };
    }
    return null;
  };

  const finishMatch = async (winObj, list) => {
    setWinnerInfo(winObj);
    setPhase('ended');
    const myPlayer = list.find((p) => p.isMe);
    const myTeam = ROLES[myPlayer?.role]?.team;
    const isMyLoverWin = winObj.team === 'lovers' && lovers.includes(myPlayer?.id);
    const didIWin =
      isMyLoverWin ||
      winObj.team === myTeam ||
      (winObj.team === 'jester' && myPlayer?.role === 'jester') ||
      (winObj.team === 'serial_killer' && myPlayer?.role === 'serial_killer');

    if (stake > 0) {
      const reward = didIWin ? Math.round(stake * 2.5) : 0;
      if (reward > 0) {
        await onSettle?.({ game: 'werewolf', delta: reward, note: `Thắng ván Ma Sói Tu Tiên (+${reward} Linh Thạch)` });
      }
    }
  };

  const startGame = async () => {
    if (stake > 0 && linhThach < stake) return;
    if (stake > 0) {
      await onSettle?.({ game: 'werewolf', delta: -stake, note: `Đặt cược vào phòng Ma Sói Tu Tiên (-${stake} Linh Thạch)` });
    }
    const pool = buildRolePool(playerCount);
    const shuffledNames = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    const list = pool.map((roleId, idx) => ({
      id: idx === 0 ? 'me' : `bot_${idx}`,
      name: idx === 0 ? (user?.displayName || 'Đạo Hữu (Bạn)') : shuffledNames[idx - 1],
      isMe: idx === 0,
      role: roleId,
      alive: true,
      elderShield: roleId === 'elder',
      hasTalisman: idx === 0 && Boolean(ownedItems.talisman)
    }));

    setPlayers(list);
    setDayNum(1);
    setLogs([]);
    setSelectedTarget(null);
    setSecondTarget(null);
    setLastGuardedId(null);
    setWitchPotions({ heal: true, poison: true });
    setAlphaUsed(false);
    setWolfCubEnraged(false);
    setVillagePowersLost(false);
    setLovers([]);
    setWinnerInfo(null);
    setDeathBanner(null);
    setItemUsed({});

    const myRole = ROLES[list[0].role];
    setLogs([
      { id: 1, kind: 'system', text: `🌙 Khai cục Ma Sói Tu Tiên (${playerCount} đạo hữu • ${speedMode === 'blitz' ? 'Tốc độ Blitz' : 'Cổ điển'}).` },
      { id: 2, kind: 'role', text: `🎭 Vai trò bí mật của bạn: ${myRole.icon} 【${myRole.name}】 (${myRole.sect}) — ${myRole.desc}` }
    ]);

    // Pre-calculate wolf target for Witch preview if player is Witch
    const aliveNonWolves = list.filter((p) => ROLES[p.role].team !== 'wolf');
    setNightBitePreview(aliveNonWolves[Math.floor(Math.random() * aliveNonWolves.length)]?.id || null);

    setPhase('night');
    setTimer(speedMode === 'blitz' ? 25 : 45);
  };

  // ==================== NIGHT RESOLUTION (STRICT PRIORITY ORDER) ====================
  const resolveNight = (playerAction = {}) => {
    let nextPlayers = players.map((p) => ({ ...p }));
    const alive = nextPlayers.filter((p) => p.alive);
    const getById = (id) => nextPlayers.find((p) => p.id === id);

    // 1. Cupid (Night 1)
    let currentLovers = [...lovers];
    if (dayNum === 1 && currentLovers.length === 0) {
      const cupid = alive.find((p) => p.role === 'cupid');
      if (cupid) {
        if (cupid.isMe && playerAction.loverA && playerAction.loverB) {
          currentLovers = [playerAction.loverA, playerAction.loverB];
        } else {
          const picks = [...alive].sort(() => Math.random() - 0.5).slice(0, 2);
          currentLovers = picks.map((p) => p.id);
        }
        setLovers(currentLovers);
        if (currentLovers.includes('me')) {
          const partner = getById(currentLovers.find((id) => id !== 'me'));
          addLog(`💘 Cupid đã ghép đôi bạn với 【${partner?.name}】!`, 'role');
        }
      }
    }

    // 2. Guard (Cannot guard same person 2 nights in a row)
    let guardedId = null;
    const guard = alive.find((p) => p.role === 'guard');
    if (guard && !villagePowersLost) {
      if (guard.isMe) {
        guardedId = playerAction.guardId || null;
      } else {
        const cands = alive.filter((p) => p.id !== lastGuardedId);
        guardedId = cands[Math.floor(Math.random() * cands.length)]?.id || null;
      }
      setLastGuardedId(guardedId);
    }

    // 3. Seer / Wolf Seer
    const seer = alive.find((p) => p.role === 'seer');
    if (seer?.isMe && !villagePowersLost && playerAction.seerId) {
      const target = getById(playerAction.seerId);
      if (target) {
        const isEvil = ROLES[target.role].team === 'wolf';
        addLog(`🔮 Tiên Tri soi 【${target.name}】: ${isEvil ? '🔴 PHE MA SÓI!' : '🟢 PHE THIỆN (Không phải Sói)'}`, 'role');
      }
    }
    const wolfSeer = alive.find((p) => p.role === 'wolf_seer');
    if (wolfSeer?.isMe && playerAction.wolfSeerId) {
      const target = getById(playerAction.wolfSeerId);
      if (target) {
        addLog(`👁️ Sói Tiên Tri phát hiện 【${target.name}】 là ${ROLES[target.role].icon} ${ROLES[target.role].name}!`, 'role');
      }
    }

    // 4. Werewolves Bite (+ Alpha Wolf convert 1x / Wolf Cub double bite)
    const aliveWolves = alive.filter((p) => ROLES[p.role].team === 'wolf');
    const biteTargets = [];
    const bitesAllowed = wolfCubEnraged ? 2 : 1;
    if (aliveWolves.length > 0) {
      const nonWolves = alive.filter((p) => ROLES[p.role].team !== 'wolf');
      if (me?.alive && ROLES[me.role].team === 'wolf' && playerAction.wolfTargetId) {
        biteTargets.push(playerAction.wolfTargetId);
      } else if (nightBitePreview && getById(nightBitePreview)?.alive) {
        biteTargets.push(nightBitePreview);
      } else if (nonWolves.length > 0) {
        biteTargets.push(nonWolves[Math.floor(Math.random() * nonWolves.length)].id);
      }
      if (bitesAllowed === 2 && nonWolves.length > 1) {
        const second = nonWolves.find((p) => !biteTargets.includes(p.id));
        if (second) biteTargets.push(second.id);
      }
    }
    setWolfCubEnraged(false);

    // Alpha Wolf Conversion (if not guarded)
    let convertedId = null;
    if (playerAction.alphaConvert && !alphaUsed && biteTargets[0] && biteTargets[0] !== guardedId) {
      const t = getById(biteTargets[0]);
      if (t) {
        t.role = 'wolf';
        convertedId = t.id;
        setAlphaUsed(true);
        addLog(`👑 Sói Đầu Đàn đã hóa sói thành công 【${t.name}】!`, 'role');
      }
    }

    // 5. Serial Killer
    let skTargetId = null;
    const sk = alive.find((p) => p.role === 'serial_killer');
    if (sk) {
      if (sk.isMe) skTargetId = playerAction.skTargetId || null;
      else {
        const cands = alive.filter((p) => p.id !== sk.id);
        skTargetId = cands[Math.floor(Math.random() * cands.length)]?.id || null;
      }
    }

    // 6. Witch (Heal hidden if guarded; Poison ignores Hunter trigger!)
    let witchSavedId = null;
    let witchPoisonId = null;
    const witch = alive.find((p) => p.role === 'witch');
    if (witch && !villagePowersLost) {
      if (witch.isMe) {
        if (playerAction.witchHeal && witchPotions.heal && biteTargets[0] && biteTargets[0] !== guardedId) {
          witchSavedId = biteTargets[0];
          setWitchPotions((prev) => ({ ...prev, heal: false }));
        }
        if (playerAction.witchPoisonId && witchPotions.poison) {
          witchPoisonId = playerAction.witchPoisonId;
          setWitchPotions((prev) => ({ ...prev, poison: false }));
        }
      } else if (witchPotions.heal && biteTargets[0] && biteTargets[0] !== guardedId && Math.random() < 0.45) {
        witchSavedId = biteTargets[0];
        setWitchPotions((prev) => ({ ...prev, heal: false }));
      }
    }

    // Calculate Deaths
    const deadTonight = []; // { player, cause: 'wolf'|'sk'|'poison'|'lover' }
    const tryKill = (targetId, cause) => {
      if (!targetId || targetId === convertedId) return;
      const p = getById(targetId);
      if (!p || !p.alive) return;
      if (cause === 'wolf' && (targetId === guardedId || targetId === witchSavedId)) return;
      if (cause === 'wolf' && p.elderShield) {
        p.elderShield = false;
        if (p.isMe) addLog('👴 Nội công Già Làng giúp bạn chịu được 1 lần Sói cắn!', 'role');
        return;
      }
      if (p.hasTalisman && cause !== 'lover') {
        p.hasTalisman = false;
        if (p.isMe) addLog('🧿 Bùa Hộ Mệnh phát sáng! Bạn đã thoát chết trong gang tấc!', 'role');
        return;
      }
      p.alive = false;
      deadTonight.push({ player: p, cause });
    };

    biteTargets.forEach((tid) => tryKill(tid, 'wolf'));
    if (skTargetId) tryKill(skTargetId, 'sk');
    if (witchPoisonId) tryKill(witchPoisonId, 'poison');

    // Lover heartbreak chain
    if (currentLovers.length === 2) {
      const d1 = deadTonight.some((d) => d.player.id === currentLovers[0]);
      const d2 = deadTonight.some((d) => d.player.id === currentLovers[1]);
      if (d1 && !d2) tryKill(currentLovers[1], 'lover');
      if (d2 && !d1) tryKill(currentLovers[0], 'lover');
    }

    // Wolf Cub death triggers double bite next night
    if (deadTonight.some((d) => d.player.role === 'wolf_cub')) {
      setWolfCubEnraged(true);
      addLog('🐾 Sói Con đã tử trận! Đêm tới đàn Sói cuồng nộ được cắn 2 người!', 'warn');
    }

    setPlayers(nextPlayers);
    setSelectedTarget(null);
    setSecondTarget(null);

    if (deadTonight.length === 0) {
      addLog(`☀️ Bình minh Ngày ${dayNum}: Đêm qua bình yên, không ai tử vong!`, 'day');
      setDeathBanner({ names: [], fx: DEATH_FX.find((f) => f.id === deathFxStyle) });
    } else {
      const names = deadTonight.map((d) =>
        revealOnDeath ? `${d.player.name} (${ROLES[d.player.role].icon} ${ROLES[d.player.role].name})` : d.player.name
      );
      addLog(`☀️ Bình minh Ngày ${dayNum}: Đêm qua đã có người ngã xuống — ${names.join(', ')}!`, 'death');
      setDeathBanner({ names, fx: DEATH_FX.find((f) => f.id === deathFxStyle) });
    }

    // Check Hunter revenge (ONLY if bitten/sk, NOT poisoned!)
    const deadHunter = deadTonight.find((d) => d.player.role === 'hunter' && d.cause !== 'poison' && !villagePowersLost);
    if (deadHunter) {
      if (deadHunter.player.isMe) {
        setPhase('hunter_revenge');
        addLog('🏹 Bạn là Thợ Săn vừa ngã xuống! Chọn 1 người để bắn kéo theo!', 'role');
        return;
      } else {
        const aliveNow = nextPlayers.filter((p) => p.alive);
        const shot = aliveNow[Math.floor(Math.random() * aliveNow.length)];
        if (shot) {
          shot.alive = false;
          addLog(`🏹 Thợ Săn 【${deadHunter.player.name}】 trước khi chết đã bắn kéo theo 【${shot.name}】!`, 'death');
        }
      }
    }

    const win = checkWinCondition(nextPlayers);
    if (win) {
      finishMatch(win, nextPlayers);
      return;
    }

    // Start Day Discussion with AI chatter
    setPhase('day_discuss');
    setTimer(speedMode === 'blitz' ? 35 : 70);
    const aliveBots = nextPlayers.filter((p) => p.alive && !p.isMe);
    if (aliveBots.length >= 2) {
      const b1 = aliveBots[Math.floor(Math.random() * aliveBots.length)];
      const b2 = aliveBots.find((b) => b.id !== b1.id) || aliveBots[0];
      const suspect = aliveBots[Math.floor(Math.random() * aliveBots.length)];
      setTimeout(() => {
        addLog(`💬 ${b1.name}: "Đêm qua sát khí rất nặng, ta nghi ngờ 【${suspect.name}】 có hành tung bất minh!"`, 'chat');
      }, 900);
      setTimeout(() => {
        addLog(`💬 ${b2.name}: "Khoan vội kết luận! Tiên Tri hoặc Bảo Vệ có manh mối gì không?"`, 'chat');
      }, 2100);
    }
  };

  // ==================== HUNTER REVENGE & DAY VOTING ====================
  const handleHunterShot = (targetId) => {
    const nextPlayers = players.map((p) => (p.id === targetId ? { ...p, alive: false } : p));
    const shot = players.find((p) => p.id === targetId);
    addLog(`🏹 Thợ Săn tung mũi tên cuối cùng hạ gục 【${shot?.name}】!`, 'death');
    setPlayers(nextPlayers);
    const win = checkWinCondition(nextPlayers);
    if (win) { finishMatch(win, nextPlayers); return; }
    setPhase('day_discuss');
    setTimer(speedMode === 'blitz' ? 30 : 60);
  };

  const handleUseMirror = (targetId) => {
    if (!ownedItems.mirror || itemUsed.mirror) return;
    const t = players.find((p) => p.id === targetId);
    if (!t) return;
    setItemUsed((prev) => ({ ...prev, mirror: true }));
    addLog(`🪞 Kính Chiếu Yêu phát quang! Vai trò của 【${t.name}】 là ${ROLES[t.role].icon} ${ROLES[t.role].name}!`, 'role');
  };

  const handleUseMegaphone = () => {
    if (!ownedItems.megaphone || itemUsed.megaphone) return;
    setItemUsed((prev) => ({ ...prev, megaphone: true }));
    setTimer((t) => t + 20);
    addLog(`📣 ${me?.name} kích hoạt Loa Truyền Thanh (+20s thảo luận)! Mọi đạo hữu đều chú ý lắng nghe!`, 'role');
  };

  const handleVote = (myVoteId) => {
    const nextPlayers = players.map((p) => ({ ...p }));
    const alive = nextPlayers.filter((p) => p.alive);
    const votes = {}; // { targetId: count }

    if (me?.alive && myVoteId && myVoteId !== 'skip') {
      votes[myVoteId] = (votes[myVoteId] || 0) + 1;
    }

    // Bots vote intelligently
    alive.filter((p) => !p.isMe).forEach((bot) => {
      const cands = alive.filter((p) => p.id !== bot.id && (ROLES[bot.role].team !== 'wolf' || ROLES[p.role].team !== 'wolf'));
      const pick = cands[Math.floor(Math.random() * cands.length)];
      if (pick) votes[pick.id] = (votes[pick.id] || 0) + 1;
    });

    // Immunity card cancels 1 vote against player
    if (ownedItems.immunity && !itemUsed.immunity && votes['me'] > 0) {
      votes['me'] = Math.max(0, votes['me'] - 1);
      setItemUsed((prev) => ({ ...prev, immunity: true }));
      addLog('🕊️ Thẻ Miễn Phiếu (Tịnh Tâm) đã hủy bỏ 1 phiếu bầu chống lại bạn!', 'role');
    }

    const sortedVotes = Object.entries(votes).sort((a, b) => b[1] - a[1]);
    if (sortedVotes.length === 0 || (sortedVotes.length > 1 && sortedVotes[0][1] === sortedVotes[1][1])) {
      addLog('⚖️ Biểu quyết HÒA PHIẾU! Hôm nay không có ai bị treo cổ.', 'day');
    } else {
      const [hungId, cnt] = sortedVotes[0];
      const hung = nextPlayers.find((p) => p.id === hungId);
      if (hung) {
        hung.alive = false;
        addLog(
          `⚖️ Đạo hữu 【${hung.name}】 nhận ${cnt} phiếu cao nhất và bị trục xuất! ${revealOnDeath ? `(Vai trò: ${ROLES[hung.role].icon} ${ROLES[hung.role].name})` : ''}`,
          'death'
        );

        // Edge case: Elder hung by village -> Village loses all special powers!
        if (hung.role === 'elder') {
          setVillagePowersLost(true);
          addLog('⚠️ Dân làng đã treo cổ nhầm GIÀ LÀNG! Toàn bộ năng lực đặc biệt phe Dân bị phong ấn!', 'warn');
        }
        if (hung.role === 'wolf_cub') {
          setWolfCubEnraged(true);
          addLog('🐾 Sói Con bị treo cổ! Đêm tới đàn Sói cuồng nộ được cắn 2 người!', 'warn');
        }
        // Lover dies with hung
        if (lovers.includes(hung.id)) {
          const otherId = lovers.find((id) => id !== hung.id);
          const other = nextPlayers.find((p) => p.id === otherId);
          if (other && other.alive) {
            other.alive = false;
            addLog(`💔 【${other.name}】 chết theo người tình 【${hung.name}】!`, 'death');
          }
        }

        const win = checkWinCondition(nextPlayers, hung);
        if (win) {
          setPlayers(nextPlayers);
          finishMatch(win, nextPlayers);
          return;
        }
      }
    }

    setPlayers(nextPlayers);
    const nextDay = dayNum + 1;
    setDayNum(nextDay);
    setSelectedTarget(null);
    const aliveNonWolves = nextPlayers.filter((p) => p.alive && ROLES[p.role].team !== 'wolf');
    setNightBitePreview(aliveNonWolves[Math.floor(Math.random() * aliveNonWolves.length)]?.id || null);
    setPhase('night');
    setTimer(speedMode === 'blitz' ? 25 : 45);
    addLog(`🌙 Đêm ${nextDay} buông xuống... Mọi khung chat bị khóa, các vai trò ban đêm bắt đầu hành động!`, 'system');
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !me?.alive || phase === 'night') return;
    addLog(`💬 ${me.name}: "${chatInput.trim()}"`, 'me_chat');
    setChatInput('');
  };

  // ==================== RENDER LOBBY ====================
  if (phase === 'lobby') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <button onClick={onExit} className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> Quay Lại
            </button>
            <div>
              <h2 className="text-2xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                🐺 Ma Sói Tu Tiên (Werewolf)
              </h2>
              <p className="text-xs text-[#5e7180]">14 Vai Trò • 3 Phe (Dân Làng / Ma Sói / Phe Thứ Ba) • Vật Phẩm Tu Tiên</p>
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-300" />
            Ngân Khố: {linhThach.toLocaleString('vi-VN')} Linh Thạch
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Config Panel */}
          <div className="lg:col-span-2 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="font-bold text-sm text-[#1f2e3a] uppercase tracking-wider">1. Thiết Lập Phòng Chơi</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#4a637d] mb-1.5">Số lượng người chơi ({playerCount} người)</label>
                <input
                  type="range" min={6} max={16} value={playerCount}
                  onChange={(e) => setPlayerCount(Number(e.target.value))}
                  className="w-full accent-[#1a4d4c]"
                />
                <div className="text-[11px] text-[#5e7180] mt-1">
                  {playerCount <= 8 ? 'Cân bằng 6–8: 2 Sói + Tiên Tri + Bảo Vệ + Phù Thủy + Thợ Săn' : playerCount <= 12 ? 'Cân bằng 9–12: 3 Sói (Sói Trùm/Con) + Già Làng + Thằng Ngố' : 'Cân bằng 13–16: 4 Sói đặc biệt + Cupid + Sát Nhân + Thằng Ngố'}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#4a637d]">Chế Độ & Lật Bài</label>
                <div className="flex gap-2">
                  <button onClick={() => setSpeedMode('classic')} className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${speedMode === 'classic' ? 'bg-[#1a4d4c] text-white border-[#1a4d4c]' : 'bg-[#f1ede2] text-[#1f2e3a] border-[#cfc4ab]'}`}>Cổ Điển</button>
                  <button onClick={() => setSpeedMode('blitz')} className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${speedMode === 'blitz' ? 'bg-[#a63d2d] text-white border-[#a63d2d]' : 'bg-[#f1ede2] text-[#1f2e3a] border-[#cfc4ab]'}`}>⚡ Tốc Độ Blitz</button>
                </div>
                <button
                  onClick={() => setRevealOnDeath((v) => !v)}
                  className="w-full py-1.5 rounded-xl bg-[#f1ede2] border border-[#cfc4ab] text-xs font-bold text-[#1f2e3a] cursor-pointer"
                >
                  Lật Vai Trò Khi Chết: {revealOnDeath ? '✅ BẬT (Reveal ON)' : '🔒 TẮT (Ẩn Vai)'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#4a637d] mb-1.5">Hiệu Ứng Treo Cổ / Chết</label>
                <div className="flex flex-wrap gap-1.5">
                  {DEATH_FX.map((fx) => (
                    <button
                      key={fx.id}
                      onClick={() => setDeathFxStyle(fx.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${deathFxStyle === fx.id ? 'bg-[#1f3a52] text-white border-[#1f3a52]' : 'bg-[#f1ede2] text-[#1f2e3a] border-[#cfc4ab]'}`}
                    >
                      {fx.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4a637d] mb-1.5">Cược Linh Thạch (Thắng nhận x2.5)</label>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 20, 50, 100, 300].map((s) => (
                    <button
                      key={s}
                      onClick={() => setStake(s)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${stake === s ? 'bg-[#a63d2d] text-white border-[#a63d2d]' : 'bg-[#f1ede2] text-[#1f2e3a] border-[#cfc4ab]'}`}
                    >
                      {s === 0 ? 'Miễn Phí' : `${s} LT`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={startGame}
              disabled={stake > 0 && linhThach < stake}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1a4d4c] to-[#1f3a52] hover:opacity-95 disabled:opacity-45 text-[#f4e4bc] font-bold text-sm shadow-lg cursor-pointer transition"
            >
              🌙 Khai Cục Ma Sói Tu Tiên ({playerCount} Người {stake > 0 ? `• Cược ${stake} Linh Thạch` : '• Miễn Phí'})
            </button>
          </div>

          {/* Xianxia Items Shop */}
          <div className="bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-4 space-y-3 shadow-sm">
            <h3 className="font-bold text-sm text-[#1f2e3a] uppercase tracking-wider">2. Pháp Bảo Bổ Trợ (1 Lần/Trận)</h3>
            <div className="space-y-2">
              {XIANXIA_ITEMS.map((it) => {
                const has = Boolean(ownedItems[it.id]);
                return (
                  <div key={it.id} className="p-2.5 rounded-xl bg-[#f1ede2] border border-[#d6ccb4] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#1f2e3a]">{it.icon} {it.name}</div>
                      <div className="text-[10px] text-[#5e7180]">{it.desc}</div>
                    </div>
                    <button
                      onClick={() => buyItem(it)}
                      disabled={has || linhThach < it.cost}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${has ? 'bg-emerald-600 text-white' : 'bg-[#a63d2d] text-white disabled:opacity-40'}`}
                    >
                      {has ? 'Đã Trang Bị' : `${it.cost} LT`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const myRoleObj = ROLES[me?.role] || ROLES.villager;
  const isNight = phase === 'night';

  // ==================== RENDER ACTIVE MATCH ====================
  return (
    <div className="space-y-3">
      {/* HUD Bar */}
      <div className={`rounded-2xl p-3.5 border-2 flex flex-wrap items-center justify-between gap-3 transition-colors ${isNight ? 'bg-[#0f172a] border-[#334155] text-slate-100' : 'bg-[#faf7f0] border-[#c4933b] text-[#1f2e3a]'}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => setPhase('lobby')} className="px-3 py-1.5 rounded-xl bg-black/15 hover:bg-black/25 text-xs font-bold flex items-center gap-1 cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5" /> Rời Phòng
          </button>
          <div>
            <div className="font-bold text-sm flex items-center gap-1.5">
              {isNight ? <Moon className="w-4 h-4 text-indigo-300" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span>
                {phase === 'night' ? `BAN ĐÊM • Đêm ${dayNum}` : phase === 'day_discuss' ? `BAN NGÀY ${dayNum} • Thảo Luận` : phase === 'day_vote' ? `BAN NGÀY ${dayNum} • Biểu Quyết` : phase === 'hunter_revenge' ? '🏹 Thợ Săn Phản Đòn' : '🏆 Kết Thúc Ván Đấu'}
              </span>
            </div>
            <div className="text-[11px] opacity-80">
              Vai trò của bạn: <strong>{myRoleObj.icon} {myRoleObj.name}</strong> ({myRoleObj.sect}) • {me?.alive ? '🟢 Còn sống' : '💀 Đã tử trận'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {ownedItems.megaphone && !itemUsed.megaphone && phase === 'day_discuss' && (
            <button onClick={handleUseMegaphone} className="px-2.5 py-1 rounded-xl bg-amber-500 text-[#1f2e3a] text-[11px] font-bold cursor-pointer">
              📣 Dùng Loa (+20s)
            </button>
          )}
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${isNight ? 'bg-indigo-600 text-white' : 'bg-[#1a4d4c] text-[#f4e4bc]'}`}>
            ⏱ {timer}s
          </span>
        </div>
      </div>

      {/* Death VFX Banner */}
      {deathBanner && phase !== 'night' && deathBanner.names.length > 0 && (
        <div className="rounded-2xl bg-[#1e1b2e] border border-rose-500/60 px-4 py-2.5 text-xs text-rose-100 flex items-center justify-between gap-2">
          <span>
            <strong style={{ color: deathBanner.fx?.color }}>{deathBanner.fx?.label}</strong> — Đêm qua ngã xuống: <strong>{deathBanner.names.join(', ')}</strong>
          </span>
        </div>
      )}

      {/* Main Arena Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Players Circle / Grid */}
        <div className={`lg:col-span-2 rounded-2xl p-4 border ${isNight ? 'bg-[#111827] border-[#334155] text-white' : 'bg-[#faf7f0]/95 border-[#cfc4ab] text-[#1f2e3a]'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Danh Sách Đạo Hữu ({players.filter((p) => p.alive).length}/{players.length} sống)</span>
            {ownedItems.mirror && !itemUsed.mirror && selectedTarget && (
              <button onClick={() => handleUseMirror(selectedTarget)} className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-bold cursor-pointer">
                🪞 Dùng Kính Chiếu Yêu lên mục tiêu
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {players.map((p) => {
              const r = ROLES[p.role];
              const showRole = p.isMe || phase === 'ended' || (!p.alive && revealOnDeath) || (ROLES[me?.role]?.team === 'wolf' && r.team === 'wolf');
              const isSelected = selectedTarget === p.id || secondTarget === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!p.alive}
                  onClick={() => {
                    if (phase === 'night' && me?.role === 'cupid' && dayNum === 1) {
                      if (!selectedTarget) setSelectedTarget(p.id);
                      else if (selectedTarget !== p.id) setSecondTarget(p.id);
                    } else {
                      setSelectedTarget(p.id);
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition relative cursor-pointer ${
                    !p.alive
                      ? 'opacity-45 bg-black/20 border-rose-900/40 grayscale'
                      : isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/60 bg-amber-500/15'
                      : isNight
                      ? 'bg-[#1e293b] border-[#334155] hover:border-indigo-400'
                      : 'bg-[#f1ede2] border-[#cfc4ab] hover:border-[#1a4d4c]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-lg">{showRole ? r.icon : '👤'}</span>
                    {!p.alive && <span className="text-[10px] font-bold text-rose-500">💀 Chết</span>}
                    {p.isMe && <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">BẠN</span>}
                  </div>
                  <div className="font-bold text-xs mt-1 truncate">{p.name}</div>
                  <div className="text-[10px] opacity-75 truncate">{showRole ? r.name : 'Ẩn Danh'}</div>
                  {lovers.includes(p.id) && (lovers.includes('me') || phase === 'ended') && (
                    <span className="absolute top-1.5 right-1.5 text-xs">💘</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Action Panel per Phase */}
          <div className="mt-4 pt-3 border-t border-current/15 flex flex-wrap items-center justify-between gap-2">
            {phase === 'ended' && winnerInfo ? (
              <div className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#1a4d4c] to-[#1f3a52] text-[#faf7f0] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-bold text-amber-300">{winnerInfo.title}</div>
                  <div className="text-xs opacity-90">{winnerInfo.desc}</div>
                </div>
                <button onClick={() => setPhase('lobby')} className="px-4 py-2 rounded-xl bg-amber-400 text-[#1f2e3a] text-xs font-extrabold flex items-center gap-1 cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5" /> Chơi Ván Mới
                </button>
              </div>
            ) : phase === 'night' ? (
              <div className="w-full space-y-2">
                <div className="text-xs text-indigo-200">
                  {!me?.alive
                    ? 'Bạn đã tử trận, hãy chờ màn đêm qua đi...'
                    : me.role === 'seer'
                    ? '🔮 Tiên Tri: Chọn 1 người để soi phe rồi bấm Xác Nhận Đêm.'
                    : me.role === 'guard'
                    ? `🛡️ Bảo Vệ: Chọn 1 người để bảo vệ (không chọn lại người đêm trước).`
                    : me.role === 'witch'
                    ? `🧪 Phù Thủy: ${nightBitePreview ? `Đêm nay 【${players.find((x) => x.id === nightBitePreview)?.name}】 bị Sói cắn!` : 'Chưa có dấu hiệu Sói cắn.'}`
                    : ROLES[me.role]?.team === 'wolf'
                    ? '🐺 Phe Ma Sói: Chọn 1 con mồi để cắn đêm nay!'
                    : me.role === 'serial_killer'
                    ? '🗡️ Sát Nhân: Chọn 1 mục tiêu để hạ sát đêm nay!'
                    : me.role === 'cupid' && dayNum === 1
                    ? '💘 Cupid: Bấm chọn 2 người bất kỳ để ghép thành Cặp Đôi!'
                    : '🌙 Vai trò của bạn không có kỹ năng đêm. Hãy bấm Qua Đêm để sang Bình Minh.'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {me?.alive && me.role === 'witch' && witchPotions.heal && nightBitePreview && (
                    <button onClick={() => resolveNight({ witchHeal: true })} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                      💚 Dùng Bình Cứu ({players.find((x) => x.id === nightBitePreview)?.name})
                    </button>
                  )}
                  {me?.alive && me.role === 'witch' && witchPotions.poison && selectedTarget && (
                    <button onClick={() => resolveNight({ witchPoisonId: selectedTarget })} className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer">
                      ☠️ Ném Bình Độc
                    </button>
                  )}
                  {me?.alive && me.role === 'alpha_wolf' && !alphaUsed && selectedTarget && (
                    <button onClick={() => resolveNight({ wolfTargetId: selectedTarget, alphaConvert: true })} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">
                      👑 Hóa Sói Nạn Nhân (1 lần)
                    </button>
                  )}
                  <button
                    onClick={() =>
                      resolveNight({
                        seerId: me?.role === 'seer' ? selectedTarget : null,
                        wolfSeerId: me?.role === 'wolf_seer' ? selectedTarget : null,
                        guardId: me?.role === 'guard' && selectedTarget !== lastGuardedId ? selectedTarget : null,
                        wolfTargetId: ROLES[me?.role]?.team === 'wolf' ? selectedTarget : null,
                        skTargetId: me?.role === 'serial_killer' ? selectedTarget : null,
                        loverA: selectedTarget,
                        loverB: secondTarget
                      })
                    }
                    className="px-5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold cursor-pointer"
                  >
                    🌙 Xác Nhận Hành Động & Qua Đêm
                  </button>
                </div>
              </div>
            ) : phase === 'hunter_revenge' ? (
              <button
                onClick={() => selectedTarget && handleHunterShot(selectedTarget)}
                disabled={!selectedTarget}
                className="px-5 py-2.5 rounded-xl bg-rose-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                🏹 Bắn Kéo Theo Mục Tiêu Đã Chọn
              </button>
            ) : phase === 'day_discuss' ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#5e7180]">Thảo luận tìm Ma Sói trong khung chat bên phải, sau đó sang Biểu Quyết!</span>
                <button onClick={() => { setPhase('day_vote'); setTimer(25); }} className="px-5 py-2 rounded-xl bg-[#a63d2d] text-white text-xs font-bold cursor-pointer">
                  ⚖️ Chuyển Sang Biểu Quyết
                </button>
              </div>
            ) : (
              <div className="w-full flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleVote(selectedTarget)}
                  disabled={!selectedTarget || !me?.alive}
                  className="px-5 py-2 rounded-xl bg-[#a63d2d] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  ⚖️ Bỏ Phiếu Treo Cổ ({players.find((p) => p.id === selectedTarget)?.name || 'Chưa chọn'})
                </button>
                <button
                  onClick={() => handleVote('skip')}
                  className="px-4 py-2 rounded-xl bg-slate-600 text-white text-xs font-bold cursor-pointer"
                >
                  Bỏ Qua Phiếu
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Log & Discussion Chat */}
        <div className={`rounded-2xl border p-3.5 flex flex-col h-[430px] ${isNight ? 'bg-[#0f172a] border-[#334155] text-slate-100' : 'bg-[#faf7f0] border-[#cfc4ab] text-[#1f2e3a]'}`}>
          <div className="text-xs font-bold uppercase tracking-wider pb-2 border-b border-current/15">
            📜 Diễn Biến & Thảo Luận {isNight && '(Khóa Chat Ban Đêm)'}
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 py-2.5 text-xs">
            {logs.map((l) => (
              <div
                key={l.id}
                className={`p-2 rounded-xl leading-relaxed ${
                  l.kind === 'role'
                    ? 'bg-indigo-600/20 border border-indigo-400/40 font-semibold'
                    : l.kind === 'death'
                    ? 'bg-rose-600/20 border border-rose-500/40 font-semibold'
                    : l.kind === 'warn'
                    ? 'bg-amber-500/20 border border-amber-400/40 font-semibold'
                    : l.kind === 'me_chat'
                    ? 'bg-emerald-600/20 border border-emerald-500/40'
                    : 'bg-black/10'
                }`}
              >
                {l.text}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
          <form onSubmit={sendChat} className="pt-2 border-t border-current/15 flex gap-1.5">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={isNight || !me?.alive || phase === 'ended'}
              placeholder={isNight ? 'Ban đêm đã khóa khung chat...' : 'Nhập lập luận biện hộ / suy luận...'}
              className="flex-1 px-3 py-2 rounded-xl bg-black/10 border border-current/20 text-xs outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isNight || !me?.alive || !chatInput.trim()}
              className="px-3 py-2 rounded-xl bg-[#1a4d4c] disabled:opacity-40 text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
