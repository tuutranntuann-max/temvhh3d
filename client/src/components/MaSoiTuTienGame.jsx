import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Moon, Sun, Send, RotateCcw, Coins, Globe, Bot, Plus, Zap, Volume2, VolumeX, BookOpen, X } from 'lucide-react';
import { apiFetch } from '../api';
import { getSkinAsset } from './AnimatedSkinAura';
import AvatarWithFrame from './AvatarWithFrame';
import { PrankHitOverlay, PrankPickerBar, RoomMicButton, PRANK_ITEMS } from './PrankThrowEffects';

// ==================== 16 ROLES WITH SLICED TRANSPARENT MEDALLION ICONS ====================
const ROLES = {
  wolf: { id: 'wolf', name: 'Ma Sói', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '/assets/thuymac/werewolf/role_wolf.png', desc: 'Cùng đàn Sói bàn bạc trong kênh Ma Sói ban đêm và cắn 1 nạn nhân.' },
  alpha_wolf: { id: 'alpha_wolf', name: 'Sói Đầu Đàn', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '/assets/thuymac/werewolf/role_alpha_wolf.png', desc: 'Ngoài cắn cùng đàn, 1 lần/trận có thể hóa nạn nhân thành Ma Sói!' },
  wolf_seer: { id: 'wolf_seer', name: 'Sói Tiên Tri', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '/assets/thuymac/werewolf/role_wolf_seer.png', desc: 'Vừa cắn cùng đàn, vừa được soi chức vụ thật của 1 người vào ban đêm.' },
  wolf_cub: { id: 'wolf_cub', name: 'Sói Con', team: 'wolf', sect: 'Độ Thế Ma Vực', icon: '/assets/thuymac/werewolf/role_wolf_cub.png', desc: 'Nếu Sói Con chết, đêm kế tiếp đàn Sói cuồng nộ được cắn 2 người!' },

  seer: { id: 'seer', name: 'Tiên Tri', team: 'village', sect: 'Diệu Âm Môn', icon: '/assets/thuymac/werewolf/role_seer.png', desc: 'Mỗi đêm soi 1 người để biết phe Thiện hay Ma Sói.' },
  guard: { id: 'guard', name: 'Bảo Vệ', team: 'village', sect: 'Hoàng Phong Cốc', icon: '/assets/thuymac/werewolf/role_guard.png', desc: 'Mỗi đêm bảo vệ 1 người khỏi Sói cắn (không bảo vệ 1 người 2 đêm liền).' },
  witch: { id: 'witch', name: 'Phù Thủy', team: 'village', sect: 'Bách Thảo Tiên Tông', icon: '/assets/thuymac/werewolf/role_witch.png', desc: 'Có 1 Bình Cứu (cứu người bị Sói cắn) và 1 Bình Độc (giết thẳng, không kích hoạt Thợ Săn).' },
  hunter: { id: 'hunter', name: 'Thợ Săn', team: 'village', sect: 'Lạc Vân Tông', icon: '/assets/thuymac/werewolf/role_hunter.png', desc: 'Khi bị Sói cắn hoặc treo cổ, được bắn kéo theo 1 mục tiêu chết cùng.' },

  villager: { id: 'villager', name: 'Dân Làng', team: 'village', sect: 'Tán Tu', icon: '/assets/thuymac/werewolf/role_villager.png', desc: 'Suy luận sắc bén và dùng lá phiếu ban ngày để tìm ra Ma Sói.' },
  elder: { id: 'elder', name: 'Già Làng', team: 'village', sect: 'Thái Cổ Trưởng Lão', icon: '/assets/thuymac/werewolf/role_elder.png', desc: 'Có 2 mạng trước Sói cắn. Nếu bị Dân treo cổ, cả phe Dân mất năng lực!' },
  cupid: { id: 'cupid', name: 'Thần Tình Yêu', team: 'village', sect: 'Nguyệt Lão Các', icon: '/assets/thuymac/werewolf/role_cupid.png', desc: 'Đêm 1 ghép đôi 2 người. 1 người chết thì người kia chết theo.' },
  jester: { id: 'jester', name: 'Thằng Ngố', team: 'solo', sect: 'Huyễn Ảnh Tán Nhân', icon: '/assets/thuymac/werewolf/role_jester.png', desc: 'Phe Thứ Ba: Thắng ngay lập tức nếu lừa Dân làng treo cổ mình!' },

  mayor: { id: 'mayor', name: 'Trưởng Thôn', team: 'village', sect: 'Chính Đạo Minh', icon: '/assets/thuymac/werewolf/role_mayor.png', desc: 'Lá phiếu biểu quyết ban ngày của Trưởng Thôn có giá trị gấp đôi (x2)!' },
  serial_killer: { id: 'serial_killer', name: 'Sát Nhân', team: 'solo', sect: 'Huyết Sát Độc Hành', icon: '/assets/thuymac/werewolf/role_serial_killer.png', desc: 'Độc lập hạ sát 1 người mỗi đêm. Thắng khi là người sống sót cuối cùng.' },
  piper: { id: 'piper', name: 'Kẻ Thổi Sáo', team: 'solo', sect: 'Diệu Âm Tà Nhạc', icon: '/assets/thuymac/werewolf/role_piper.png', desc: 'Mỗi đêm thôi miên 2 người. Thắng khi tất cả người sống đều bị mê hoặc.' },
  half_wolf: { id: 'half_wolf', name: 'Bán Sói', team: 'village', sect: 'Huyết Mạch Ẩn', icon: '/assets/thuymac/werewolf/role_half_wolf.png', desc: 'Ban đầu là Dân Làng, nhưng nếu bị Sói cắn sẽ không chết mà hóa thành Ma Sói!' }
};

const XIANXIA_ITEMS = [
  { id: 'talisman', name: 'Bùa Hộ Mệnh', cost: 20, icon: '🧿', desc: 'Tự động chặn 1 lần bị tấn công ban đêm.' },
  { id: 'mirror', name: 'Kính Chiếu Yêu', cost: 30, icon: '🪞', desc: 'Soi chức vụ thật của 1 người chơi bất kỳ (1 lần).' },
  { id: 'megaphone', name: 'Loa Truyền Thanh', cost: 15, icon: '📣', desc: 'Tăng +20s thảo luận & nổi bật lập luận.' },
  { id: 'immunity', name: 'Thẻ Miễn Phiếu', cost: 25, icon: '🕊️', desc: 'Hủy bỏ 1 phiếu bầu chống lại mình ban ngày.' }
];

const BOT_SKINS = ['skin_default', 'skin_white_sword', 'skin_purple_sage', 'skin_blood_demon', 'skin_golden_emperor', 'skin_cosmos_god'];
const BOT_NAMES = [
  'Hàn Lập', 'Vương Lâm', 'Tiêu Viêm', 'Diệp Phàm', 'Bạch Tiểu Thuần',
  'Lục Tuyết Kỳ', 'Nam Cung Uyển', 'Tô Minh', 'Lâm Động', 'Mục Trần',
  'Thạch Hạo', 'Tần Vũ', 'Lý Thất Dạ', 'Phương Nguyên', 'Trần Bình An'
];

function buildRolePool(count) {
  let pool = [];
  if (count <= 8) {
    pool = ['wolf', 'wolf_seer', 'seer', 'guard', 'witch', 'hunter', 'mayor'];
    while (pool.length < count) pool.push('villager');
  } else if (count <= 12) {
    pool = ['alpha_wolf', 'wolf_cub', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'elder', 'mayor', 'jester', 'half_wolf'];
    while (pool.length < count) pool.push('villager');
  } else {
    pool = ['alpha_wolf', 'wolf_seer', 'wolf_cub', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'elder', 'cupid', 'mayor', 'jester', 'serial_killer', 'piper', 'half_wolf'];
    while (pool.length < count) pool.push('villager');
  }
  pool = pool.slice(0, count);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

// Animated Wolf Claw Slash / Shield / Poison VFX Overlay on a player tile!
function PlayerTileVfx({ fx }) {
  if (!fx) return null;
  if (fx === 'claw') {
    return (
      <motion.svg
        viewBox="0 0 120 120"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1.15, 1.05, 1] }}
        transition={{ duration: 1.15 }}
        className="absolute inset-0 z-30 w-full h-full pointer-events-none drop-shadow-[0_0_12px_rgba(220,38,38,0.95)]"
      >
        <path d="M18 22 L98 92" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" />
        <path d="M36 14 L108 78" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" />
        <path d="M10 42 L84 108" stroke="#f87171" strokeWidth="7" strokeLinecap="round" />
        <path d="M18 22 L98 92" stroke="#fef2f2" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M36 14 L108 78" stroke="#fef2f2" strokeWidth="2.5" strokeLinecap="round" />
      </motion.svg>
    );
  }
  if (fx === 'shield') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 1, 0], scale: [0.8, 1.15, 1.25] }}
        transition={{ duration: 1.1 }}
        className="absolute inset-0 z-30 rounded-xl border-4 border-amber-300 bg-amber-400/25 flex items-center justify-center text-3xl pointer-events-none"
      >
        🛡️
      </motion.div>
    );
  }
  if (fx === 'poison') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.9, 0] }}
        transition={{ duration: 1.1 }}
        className="absolute inset-0 z-30 rounded-xl bg-purple-700/45 flex items-center justify-center text-3xl pointer-events-none"
      >
        ☠️
      </motion.div>
    );
  }
  if (fx === 'lightning') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.2, 1, 0] }}
        transition={{ duration: 0.95 }}
        className="absolute inset-0 z-30 rounded-xl bg-yellow-300/45 flex items-center justify-center text-4xl pointer-events-none"
      >
        ⚡
      </motion.div>
    );
  }
  return null;
}

export default function MaSoiTuTienGame({ user, onSettle, onExit }) {
  // Scope: AI vs Online Rooms
  const [playScope, setPlayScope] = useState('ai'); // 'ai' | 'online'
  const [onlineRooms, setOnlineRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomChat, setRoomChat] = useState('');

  // Lobby Config
  const [playerCount, setPlayerCount] = useState(12);
  const [speedMode, setSpeedMode] = useState('classic');
  const [revealOnDeath, setRevealOnDeath] = useState(true);
  const [stake, setStake] = useState(20);
  const [ownedItems, setOwnedItems] = useState({});
  const [voiceNarrator, setVoiceNarrator] = useState(true);
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [inspectRole, setInspectRole] = useState(null);

  // Active Match State
  const [phase, setPhase] = useState('lobby'); // 'lobby' | 'night' | 'day_discuss' | 'day_vote' | 'hunter_revenge' | 'ended'
  const [dayNum, setDayNum] = useState(1);
  const [timer, setTimer] = useState(0);
  const [players, setPlayers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [chatTab, setChatTab] = useState('day'); // 'day' | 'wolf'
  const [chatInput, setChatInput] = useState('');
  const [narratorText, setNarratorText] = useState('Trợ Lý Quản Trò sẵn sàng dẫn dắt ván Ma Sói Tu Tiên!');
  const [tileVfxMap, setTileVfxMap] = useState({}); // { [playerId]: 'claw' | 'shield' | 'poison' | 'lightning' }

  const [selectedTarget, setSelectedTarget] = useState(null);
  const [secondTarget, setSecondTarget] = useState(null);
  const [lastGuardedId, setLastGuardedId] = useState(null);
  const [witchPotions, setWitchPotions] = useState({ heal: true, poison: true });
  const [alphaUsed, setAlphaUsed] = useState(false);
  const [wolfCubEnraged, setWolfCubEnraged] = useState(false);
  const [villagePowersLost, setVillagePowersLost] = useState(false);
  const [lovers, setLovers] = useState([]);
  const [nightBitePreview, setNightBitePreview] = useState(null);
  const [winnerInfo, setWinnerInfo] = useState(null);
  const [itemUsed, setItemUsed] = useState({});
  const [lockedNightAction, setLockedNightAction] = useState(null);
  const [lockedVoteTarget, setLockedVoteTarget] = useState(null);
  const [spinRoles, setSpinRoles] = useState([]);
  const [spinTargetDeg, setSpinTargetDeg] = useState(0);
  const [spinRevealed, setSpinRevealed] = useState(false);
  const [skyTransition, setSkyTransition] = useState(null); // { kind: 'night' | 'day', dayNum, id }
  const [prankMap, setPrankMap] = useState({}); // { [playerId]: { id, itemId } }
  const chargedStakeRef = useRef(0);
  const matchStartingRef = useRef(false);
  const matchFinishedRef = useRef(false);
  const leavingMatchRef = useRef(false);
  const spinTimeoutsRef = useRef([]);

  const handleThrowWolfPrank = (itemId) => {
    const targetId = selectedTarget || players.find((p) => !p.isMe && p.alive)?.id;
    if (!targetId) return;
    const targetPlayer = players.find((p) => p.id === targetId);
    const item = PRANK_ITEMS.find((p) => p.id === itemId) || PRANK_ITEMS[0];
    const prank = { id: Date.now() + Math.random(), itemId };
    setPrankMap((prev) => ({ ...prev, [targetId]: prank }));
    addLog(`${item.icon} ${me?.name || 'Bạn'} đã ${item.name} vào mặt #${targetPlayer?.seat || '?'} ${targetPlayer?.name || 'đối thủ'}!`, 'me_chat', 'day');
    setTimeout(() => {
      setPrankMap((prev) => {
        if (prev[targetId]?.id !== prank.id) return prev;
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
    }, 1600);
    if (activeRoom?.id) {
      apiFetch(`/api/game/rooms/${activeRoom.id}/prank`, {
        method: 'POST',
        body: JSON.stringify({ targetId, itemId })
      }).catch(() => {});
    }
  };

  // Trigger dramatic sweeping Moon (Night) or Sun (Day) sky animation on phase change
  useEffect(() => {
    if (phase === 'night') {
      const id = Date.now();
      setSkyTransition({ kind: 'night', dayNum, id });
      const t = setTimeout(() => setSkyTransition((prev) => (prev?.id === id ? null : prev)), 2100);
      return () => clearTimeout(t);
    }
    if (phase === 'day_discuss') {
      const id = Date.now();
      setSkyTransition({ kind: 'day', dayNum, id });
      const t = setTimeout(() => setSkyTransition((prev) => (prev?.id === id ? null : prev)), 2100);
      return () => clearTimeout(t);
    }
  }, [phase, dayNum]);

  const linhThach = user?.items?.linhThach || 0;
  const me = players.find((p) => p.isMe);
  const logEndRef = useRef(null);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  };

  const toggleVoiceNarrator = () => {
    setVoiceNarrator((prev) => {
      const next = !prev;
      if (!next) stopSpeech();
      return next;
    });
  };

  useEffect(() => {
    if (phase === 'lobby') stopSpeech();
    return () => stopSpeech();
  }, [phase]);

  useEffect(() => () => {
    spinTimeoutsRef.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs.length]);

  useEffect(() => {
    if (phase === 'lobby' || phase === 'ended' || timer <= 0) return;
    const t = setInterval(() => setTimer((prev) => (prev <= 1 ? 0 : prev - 1)), 1000);
    return () => clearInterval(t);
  }, [phase, timer]);

  // AUTO-ADVANCE PHASES WHEN TIMER HITS 0 (No manual "Next" click required!)
  useEffect(() => {
    if (phase === 'lobby' || phase === 'ended' || timer > 0) return;
    if (phase === 'night') {
      const fallbackAction = lockedNightAction || {
        seerId: me?.role === 'seer' ? selectedTarget : null,
        wolfSeerId: me?.role === 'wolf_seer' ? selectedTarget : null,
        guardId: me?.role === 'guard' && selectedTarget !== lastGuardedId ? selectedTarget : null,
        wolfTargetId: ROLES[me?.role]?.team === 'wolf' ? selectedTarget : null,
        skTargetId: me?.role === 'serial_killer' ? selectedTarget : null,
        loverA: selectedTarget,
        loverB: secondTarget
      };
      resolveNight(fallbackAction);
    } else if (phase === 'day_discuss') {
      setLockedVoteTarget(null);
      setPhase('day_vote');
      setTimer(speedMode === 'blitz' ? 12 : 18);
      narrate(`Hết thời gian thảo luận! Bước vào Phán Quyết Ngày ${dayNum} — Chọn mục tiêu và bấm Xác Nhận!`);
    } else if (phase === 'day_vote') {
      handleVote(lockedVoteTarget || selectedTarget || 'skip');
    } else if (phase === 'hunter_revenge') {
      const aliveTargets = players.filter((p) => p.alive && !p.isMe);
      const targetId = selectedTarget || aliveTargets[Math.floor(Math.random() * aliveTargets.length)]?.id;
      if (targetId) {
        triggerTileVfx(targetId, 'lightning');
        const np = players.map((p) => (p.id === targetId ? { ...p, alive: false } : p));
        setPlayers(np);
        const win = checkWinCondition(np);
        if (win) finishMatch(win, np);
        else { setPhase('day_discuss'); setTimer(speedMode === 'blitz' ? 18 : 30); }
      } else {
        setPhase('day_discuss');
        setTimer(speedMode === 'blitz' ? 18 : 30);
      }
    }
  }, [timer, phase]);

  // Online Rooms Polling
  const fetchRooms = async () => {
    try {
      const res = await apiFetch('/api/game/rooms?gameType=werewolf');
      setOnlineRooms(res.rooms || []);
    } catch {}
  };
  useEffect(() => {
    if (playScope !== 'online') return;
    fetchRooms();
    const t = setInterval(fetchRooms, 3000);
    return () => clearInterval(t);
  }, [playScope]);

  useEffect(() => {
    if (!activeRoom?.id) return;
    const t = setInterval(async () => {
      try {
        const res = await apiFetch(`/api/game/rooms/${activeRoom.id}`);
        if (res.room) {
          setActiveRoom(res.room);
          if (res.room.status === 'playing' && phase === 'lobby') {
            startGame(res.room.players, res.room.stake);
          }
        }
      } catch {}
    }, 2500);
    return () => clearInterval(t);
  }, [activeRoom?.id, phase]);

  // AI Narrator helper with optional Vietnamese Speech Synthesis!
  const narrate = (text) => {
    setNarratorText(text);
    addLog(`🎙️ Quản Trò: ${text}`, 'narrator');
    if (voiceNarrator && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'vi-VN';
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      } catch {}
    }
  };

  const triggerTileVfx = (playerId, fxType) => {
    setTileVfxMap((prev) => ({ ...prev, [playerId]: fxType }));
    setTimeout(() => {
      setTileVfxMap((prev) => {
        const next = { ...prev };
        delete next[playerId];
        return next;
      });
    }, 1250);
  };

  const addLog = (text, kind = 'system', channel = 'day') => {
    setLogs((prev) => [...prev.slice(-70), { id: Date.now() + Math.random(), text, kind, channel }]);
  };

  const buyItem = async (item) => {
    if (ownedItems[item.id] || linhThach < item.cost) return;
    await onSettle?.({ game: 'werewolf', delta: -item.cost, note: `Mua vật phẩm Ma Sói: ${item.name}` });
    setOwnedItems((prev) => ({ ...prev, [item.id]: true }));
  };

  const createOnlineRoom = async () => {
    const res = await apiFetch('/api/game/rooms/create', {
      method: 'POST',
      body: JSON.stringify({ gameType: 'werewolf', mode: speedMode, stake, maxPlayers: playerCount, speedMode, revealOnDeath })
    }).catch(() => null);
    if (res?.room) setActiveRoom(res.room);
  };

  const quickMatchOnline = async () => {
    const res = await apiFetch('/api/game/rooms/match', {
      method: 'POST',
      body: JSON.stringify({ gameType: 'werewolf', mode: speedMode, stake, maxPlayers: playerCount })
    }).catch(() => null);
    if (res?.room) setActiveRoom(res.room);
  };

  const joinOnlineRoom = async (roomId) => {
    const res = await apiFetch(`/api/game/rooms/${roomId}/join`, { method: 'POST', body: JSON.stringify({}) }).catch(() => null);
    if (res?.room) setActiveRoom(res.room);
  };

  const leaveOnlineRoom = async () => {
    if (activeRoom?.id) await apiFetch(`/api/game/rooms/${activeRoom.id}/leave`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    setActiveRoom(null);
    setPhase('lobby');
  };

  const sendRoomChat = async (e) => {
    e.preventDefault();
    if (!roomChat.trim() || !activeRoom?.id) return;
    const text = roomChat.trim();
    setRoomChat('');
    const res = await apiFetch(`/api/game/rooms/${activeRoom.id}/chat`, { method: 'POST', body: JSON.stringify({ text }) }).catch(() => null);
    if (res?.room) setActiveRoom(res.room);
  };

  const checkWinCondition = (list, hungPlayer = null) => {
    if (hungPlayer && hungPlayer.role === 'jester') {
      return { team: 'jester', title: '🃏 THẰNG NGỐ THẮNG TUYỆT ĐỐI!', desc: `${hungPlayer.name} đã lừa thành công Dân làng treo cổ mình!` };
    }
    const alive = list.filter((p) => p.alive);
    if (lovers.length === 2 && alive.length === 2 && alive.every((p) => lovers.includes(p.id))) {
      if (ROLES[alive[0].role]?.team !== ROLES[alive[1].role]?.team) {
        return { team: 'lovers', title: '💘 CẶP ĐÔI KHÁC PHE CHIẾN THẮNG!', desc: `${alive[0].name} & ${alive[1].name} là 2 người sống sót cuối cùng!` };
      }
    }
    const wolves = alive.filter((p) => ROLES[p.role]?.team === 'wolf');
    const sk = alive.filter((p) => p.role === 'serial_killer');
    const others = alive.filter((p) => ROLES[p.role]?.team !== 'wolf' && p.role !== 'serial_killer');
    if (sk.length > 0 && alive.length <= 2 && wolves.length === 0) return { team: 'serial_killer', title: '🗡️ SÁT NHÂN THẮNG!', desc: `${sk[0].name} đã thanh trừng toàn bộ thôn!` };
    if (wolves.length === 0 && sk.length === 0) return { team: 'village', title: '☀️ PHE DÂN LÀNG CHIẾN THẮNG!', desc: 'Toàn bộ Ma Sói đã bị tiêu diệt!' };
    if (wolves.length >= others.length + sk.length && wolves.length > 0) return { team: 'wolf', title: '🐺 PHE MA SÓI CHIẾN THẮNG!', desc: 'Đàn Ma Sói đã chiếm trọn thôn trang!' };
    return null;
  };

  const finishMatch = async (winObj, list) => {
    if (matchFinishedRef.current || leavingMatchRef.current) return;
    matchFinishedRef.current = true;
    const settledStake = chargedStakeRef.current;
    chargedStakeRef.current = 0;
    setWinnerInfo(winObj);
    setPhase('ended');
    narrate(`${winObj.title} ${winObj.desc}`);
    const myPlayer = list.find((p) => p.isMe);
    const didIWin =
      (winObj.team === 'lovers' && lovers.includes(myPlayer?.id)) ||
      winObj.team === ROLES[myPlayer?.role]?.team ||
      (winObj.team === 'jester' && myPlayer?.role === 'jester') ||
      (winObj.team === 'serial_killer' && myPlayer?.role === 'serial_killer');
    if (settledStake > 0 && didIWin) {
      const reward = Math.round(settledStake * 2.5);
      await onSettle?.({ game: 'werewolf', delta: reward, note: `Thắng Ma Sói Tu Tiên (+${reward} LT)` });
    }
  };

  const startGame = async (onlineRoster = null, onlineStake = stake) => {
    if (matchStartingRef.current || phase !== 'lobby') return;
    if (onlineRoster && !onlineRoster.some((player) => player.id === user?.id)) {
      setActiveRoom(null);
      return;
    }
    const matchStake = onlineRoster ? Math.max(0, Math.round(Number(onlineStake) || 0)) : stake;
    if (matchStake > 0 && linhThach < matchStake) {
      setNarratorText(`Không đủ ${matchStake} Linh Thạch để vào ván.`);
      return;
    }
    matchStartingRef.current = true;
    setStake(matchStake);
    if (matchStake > 0) {
      const settlement = await onSettle?.({ game: 'werewolf', delta: -matchStake, note: `Vào ván Ma Sói Tu Tiên (-${matchStake} LT)` });
      if (!settlement?.user) {
        matchStartingRef.current = false;
        return;
      }
      chargedStakeRef.current = matchStake;
    }
    matchFinishedRef.current = false;
    const count = Math.max(6, Math.min(16, playerCount));
    const pool = buildRolePool(count);
    const shuffledNames = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    const realOthers = (onlineRoster || []).filter((p) => p.id !== user?.id);

    const list = pool.map((roleId, idx) => {
      if (idx === 0) {
        return {
          id: 'me',
          seat: 1,
          name: user?.displayName || 'Đạo Hữu (Bạn)',
          isMe: true,
          role: roleId,
          alive: true,
          skinId: user?.equippedSkin || 'skin_default',
          avatar: user?.avatar,
          frameId: user?.equippedFrame || null,
          elderShield: roleId === 'elder',
          hasTalisman: Boolean(ownedItems.talisman)
        };
      }
      const onlineP = realOthers[idx - 1];
      return {
        id: onlineP ? onlineP.id : `bot_${idx}`,
        seat: idx + 1,
        name: onlineP ? onlineP.displayName : shuffledNames[(idx - 1) % shuffledNames.length],
        isMe: false,
        role: roleId,
        alive: true,
        skinId: onlineP?.equippedSkin || BOT_SKINS[idx % BOT_SKINS.length],
        avatar: onlineP?.avatar || '/assets/skins/standing_default.jpg',
        frameId: onlineP?.equippedFrame || null,
        elderShield: roleId === 'elder',
        hasTalisman: false
      };
    });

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
    setItemUsed({});
    setChatTab('day');

    const myRole = ROLES[list[0].role];
    const aliveNonWolves = list.filter((p) => ROLES[p.role].team !== 'wolf');
    setNightBitePreview(aliveNonWolves[Math.floor(Math.random() * aliveNonWolves.length)]?.id || null);
    setLockedNightAction(null);
    setLockedVoteTarget(null);

    // Launch Role Spin Wheel (Vòng Quay Phân Chức Năng) before Night 1!
    const uniqueRoleIds = [...new Set(list.map((p) => p.role))];
    const wheelList = uniqueRoleIds.map((rid) => ROLES[rid]).filter(Boolean);
    const myIndex = Math.max(0, wheelList.findIndex((r) => r.id === list[0].role));
    const sliceAngle = 360 / Math.max(1, wheelList.length);
    // Align myIndex's slice center with top pointer (0 deg) after 5 full spins
    const stopAngle = 360 * 5 + (360 - (myIndex * sliceAngle + sliceAngle / 2));

    setSpinRoles(wheelList);
    setSpinRevealed(false);
    setSpinTargetDeg(stopAngle);
    setPhase('role_spin');

    spinTimeoutsRef.current.forEach(clearTimeout);
    spinTimeoutsRef.current = [
      setTimeout(() => {
        setSpinRevealed(true);
        narrate(`Vòng quay dừng lại! Chức vụ bí mật của bạn là ${myRole.name} (${myRole.sect}). Đêm thứ 1 chuẩn bị bắt đầu!`);
      }, 3200),
      setTimeout(() => {
        setPhase('night');
        setTimer(speedMode === 'blitz' ? 12 : 20);
      }, 5400)
    ];
    matchStartingRef.current = false;
  };

  const leaveMatch = async () => {
    if (leavingMatchRef.current) return;
    leavingMatchRef.current = true;
    const refundAmount = chargedStakeRef.current;
    const shouldRefund = refundAmount > 0 && !matchFinishedRef.current;
    matchFinishedRef.current = true;

    if (shouldRefund) {
      const refund = await onSettle?.({
        game: 'werewolf',
        delta: refundAmount,
        note: `Hoàn cược Ma Sói Tu Tiên khi rời ván (+${refundAmount} LT)`
      });
      if (!refund?.user) {
        matchFinishedRef.current = false;
        leavingMatchRef.current = false;
        return;
      }
      chargedStakeRef.current = 0;
      matchFinishedRef.current = true;
    }

    spinTimeoutsRef.current.forEach(clearTimeout);
    spinTimeoutsRef.current = [];
    if (activeRoom?.id) {
      try {
        await apiFetch(`/api/game/rooms/${activeRoom.id}/leave`, { method: 'POST', body: JSON.stringify({}) });
      } catch (error) {
        setNarratorText(`Không thể cập nhật trạng thái phòng: ${error.message}`);
      }
    }
    setActiveRoom(null);
    setPlayers([]);
    setWinnerInfo(null);
    setTimer(0);
    setPhase('lobby');
    leavingMatchRef.current = false;
  };

  const resolveNight = (playerAction = {}) => {
    const prevAliveIds = new Set(players.filter((p) => p.alive).map((p) => p.id));
    const nextPlayers = players.map((p) => ({ ...p }));
    const alive = nextPlayers.filter((p) => p.alive);
    const getById = (id) => nextPlayers.find((p) => p.id === id);

    // 1. Cupid (Night 1)
    let currentLovers = [...lovers];
    if (dayNum === 1 && currentLovers.length === 0) {
      const cupid = alive.find((p) => p.role === 'cupid');
      if (cupid) {
        currentLovers =
          cupid.isMe && playerAction.loverA && playerAction.loverB
            ? [playerAction.loverA, playerAction.loverB]
            : [...alive].sort(() => Math.random() - 0.5).slice(0, 2).map((p) => p.id);
        setLovers(currentLovers);
      }
    }

    // 2. Guard
    let guardedId = null;
    const guard = alive.find((p) => p.role === 'guard');
    if (guard && !villagePowersLost) {
      guardedId = guard.isMe
        ? playerAction.guardId || null
        : alive.filter((p) => p.id !== lastGuardedId)[Math.floor(Math.random() * Math.max(1, alive.length - 1))]?.id || null;
      setLastGuardedId(guardedId);
      if (guardedId) triggerTileVfx(guardedId, 'shield');
    }

    // 3. Seer / Wolf Seer
    if (me?.alive && me.role === 'seer' && !villagePowersLost && playerAction.seerId) {
      const t = getById(playerAction.seerId);
      if (t) addLog(`🔮 Tiên Tri soi #${t.seat} ${t.name}: ${ROLES[t.role].team === 'wolf' ? '🔴 MA SÓI!' : '🟢 PHE THIỆN'}`, 'role');
    }
    if (me?.alive && me.role === 'wolf_seer' && playerAction.wolfSeerId) {
      const t = getById(playerAction.wolfSeerId);
      if (t) addLog(`👁️ Sói Tiên Tri phát hiện #${t.seat} ${t.name} là ${ROLES[t.role].name}!`, 'role', 'wolf');
    }

    // 4. Wolves Bite
    const aliveWolves = alive.filter((p) => ROLES[p.role].team === 'wolf');
    const biteTargets = [];
    if (aliveWolves.length > 0) {
      const nonWolves = alive.filter((p) => ROLES[p.role].team !== 'wolf');
      if (me?.alive && ROLES[me.role].team === 'wolf' && playerAction.wolfTargetId) biteTargets.push(playerAction.wolfTargetId);
      else if (nightBitePreview && getById(nightBitePreview)?.alive) biteTargets.push(nightBitePreview);
      else if (nonWolves.length) biteTargets.push(nonWolves[Math.floor(Math.random() * nonWolves.length)].id);
      if (wolfCubEnraged && nonWolves.length > 1) {
        const s = nonWolves.find((p) => !biteTargets.includes(p.id));
        if (s) biteTargets.push(s.id);
      }
    }
    setWolfCubEnraged(false);

    // Alpha Wolf Convert
    let convertedId = null;
    if (playerAction.alphaConvert && !alphaUsed && biteTargets[0] && biteTargets[0] !== guardedId) {
      const t = getById(biteTargets[0]);
      if (t) { t.role = 'wolf'; convertedId = t.id; setAlphaUsed(true); addLog(`👑 Sói Đầu Đàn hóa sói #${t.seat} ${t.name}!`, 'role', 'wolf'); }
    }

    // 5. Serial Killer
    let skTargetId = null;
    const sk = alive.find((p) => p.role === 'serial_killer');
    if (sk) {
      skTargetId = sk.isMe ? playerAction.skTargetId : alive.filter((p) => p.id !== sk.id)[Math.floor(Math.random() * Math.max(1, alive.length - 1))]?.id;
    }

    // 6. Witch
    let witchSavedId = null;
    let witchPoisonId = null;
    const witch = alive.find((p) => p.role === 'witch');
    if (witch && !villagePowersLost) {
      if (witch.isMe) {
        if (playerAction.witchHeal && witchPotions.heal && biteTargets[0] && biteTargets[0] !== guardedId) {
          witchSavedId = biteTargets[0];
          setWitchPotions((p) => ({ ...p, heal: false }));
          triggerTileVfx(witchSavedId, 'shield');
        }
        if (playerAction.witchPoisonId && witchPotions.poison) {
          witchPoisonId = playerAction.witchPoisonId;
          setWitchPotions((p) => ({ ...p, poison: false }));
          triggerTileVfx(witchPoisonId, 'poison');
        }
      } else if (witchPotions.heal && biteTargets[0] && biteTargets[0] !== guardedId && Math.random() < 0.4) {
        witchSavedId = biteTargets[0];
        setWitchPotions((p) => ({ ...p, heal: false }));
      }
    }

    const deadTonight = [];
    const tryKill = (tid, cause) => {
      if (!tid || tid === convertedId) return;
      const p = getById(tid);
      if (!p || !p.alive) return;
      if (cause === 'wolf' && (tid === guardedId || tid === witchSavedId)) return;
      if (cause === 'wolf' && p.role === 'half_wolf') {
        p.role = 'wolf';
        if (p.isMe) addLog('🐺 Huyết mạch Bán Sói thức tỉnh! Bạn đã biến thành Ma Sói!', 'role');
        return;
      }
      if (cause === 'wolf' && p.elderShield) { p.elderShield = false; return; }
      if (p.hasTalisman && cause !== 'lover') { p.hasTalisman = false; triggerTileVfx(p.id, 'shield'); return; }
      p.alive = false;
      deadTonight.push({ player: p, cause });
      triggerTileVfx(p.id, cause === 'poison' ? 'poison' : 'claw');
    };

    biteTargets.forEach((tid) => tryKill(tid, 'wolf'));
    if (skTargetId) tryKill(skTargetId, 'sk');
    if (witchPoisonId) tryKill(witchPoisonId, 'poison');

    if (currentLovers.length === 2) {
      const d1 = deadTonight.some((d) => d.player.id === currentLovers[0]);
      const d2 = deadTonight.some((d) => d.player.id === currentLovers[1]);
      if (d1 && !d2) tryKill(currentLovers[1], 'lover');
      if (d2 && !d1) tryKill(currentLovers[0], 'lover');
    }

    if (deadTonight.some((d) => d.player.role === 'wolf_cub')) setWolfCubEnraged(true);

    // Resolve bot Hunter revenge BEFORE dawn announcement so every death is accurately reported!
    const deadHunter = deadTonight.find((d) => d.player.role === 'hunter' && d.cause !== 'poison' && !villagePowersLost);
    let myHunterRevenge = false;
    if (deadHunter) {
      if (deadHunter.player.isMe) {
        myHunterRevenge = true;
      } else {
        const aliveNow = nextPlayers.filter((p) => p.alive);
        const shot = aliveNow[Math.floor(Math.random() * aliveNow.length)];
        if (shot) {
          shot.alive = false;
          triggerTileVfx(shot.id, 'lightning');
          addLog(`🏹 Thợ Săn #${deadHunter.player.seat} bắn kéo theo #${shot.seat} ${shot.name}!`, 'death');
        }
      }
    }

    // Compare actual alive list before vs after night so report NEVER contradicts the board!
    const actuallyDiedTonight = nextPlayers.filter((p) => prevAliveIds.has(p.id) && !p.alive);

    setPlayers(nextPlayers);
    setSelectedTarget(null);
    setSecondTarget(null);
    setLockedNightAction(null);
    setLockedVoteTarget(null);

    if (actuallyDiedTonight.length === 0) {
      narrate(`Trời đã sáng! Ngày ${dayNum} bắt đầu — Đêm qua bình yên, không ai tử vong!`);
    } else {
      const names = actuallyDiedTonight.map((p) => `#${p.seat} ${p.name}${revealOnDeath ? ` (${ROLES[p.role].name})` : ''}`);
      narrate(`Trời đã sáng! Đêm qua có ${actuallyDiedTonight.length} người ngã xuống: ${names.join(', ')}. Hãy thảo luận tìm hung thủ!`);
    }

    if (myHunterRevenge) {
      setPhase('hunter_revenge');
      setTimer(15);
      return;
    }

    const win = checkWinCondition(nextPlayers);
    if (win) { finishMatch(win, nextPlayers); return; }

    setPhase('day_discuss');
    setTimer(speedMode === 'blitz' ? 18 : 30);
    const bots = nextPlayers.filter((p) => p.alive && !p.isMe);
    if (bots.length >= 2) {
      const b1 = bots[Math.floor(Math.random() * bots.length)];
      const sus = bots[Math.floor(Math.random() * bots.length)];
      setTimeout(() => addLog(`#${b1.seat} ${b1.name}: "Đêm qua sát khí nồng nặc, ta nghi ngờ #${sus.seat} ${sus.name}!"`, 'chat'), 1000);
    }
  };

  const handleVote = (myVoteId) => {
    const nextPlayers = players.map((p) => ({ ...p }));
    const alive = nextPlayers.filter((p) => p.alive);
    const votes = {};
    if (me?.alive && myVoteId && myVoteId !== 'skip') {
      votes[myVoteId] = (votes[myVoteId] || 0) + (me.role === 'mayor' ? 2 : 1);
    }
    alive.filter((p) => !p.isMe).forEach((bot) => {
      const cands = alive.filter((p) => p.id !== bot.id);
      const pick = cands[Math.floor(Math.random() * cands.length)];
      if (pick) votes[pick.id] = (votes[pick.id] || 0) + (bot.role === 'mayor' ? 2 : 1);
    });
    if (ownedItems.immunity && !itemUsed.immunity && votes['me'] > 0) {
      votes['me'] = Math.max(0, votes['me'] - 1);
      setItemUsed((prev) => ({ ...prev, immunity: true }));
      addLog('🕊️ Thẻ Miễn Phiếu hủy bỏ 1 phiếu chống lại bạn!', 'role');
    }
    const sorted = Object.entries(votes).sort((a, b) => b[1] - a[1]);
    if (!sorted.length || (sorted.length > 1 && sorted[0][1] === sorted[1][1])) {
      narrate('Biểu quyết hòa phiếu! Hôm nay không ai bị treo cổ. Màn đêm lại buông xuống...');
    } else {
      const [hungId, cnt] = sorted[0];
      const hung = nextPlayers.find((p) => p.id === hungId);
      if (hung) {
        hung.alive = false;
        triggerTileVfx(hung.id, 'lightning');
        narrate(`#${hung.seat} ${hung.name} nhận ${cnt} phiếu cao nhất và bị Thiên Lôi xử trảm${revealOnDeath ? ` — Chức vụ: ${ROLES[hung.role].name}` : ''}!`);
        if (hung.role === 'elder') setVillagePowersLost(true);
        if (hung.role === 'wolf_cub') setWolfCubEnraged(true);
        const win = checkWinCondition(nextPlayers, hung);
        if (win) { setPlayers(nextPlayers); finishMatch(win, nextPlayers); return; }
      }
    }
    setPlayers(nextPlayers);
    const nd = dayNum + 1;
    setDayNum(nd);
    setSelectedTarget(null);
    setLockedNightAction(null);
    setLockedVoteTarget(null);
    const nonW = nextPlayers.filter((p) => p.alive && ROLES[p.role].team !== 'wolf');
    setNightBitePreview(nonW[Math.floor(Math.random() * nonW.length)]?.id || null);
    setPhase('night');
    setTimer(speedMode === 'blitz' ? 12 : 20);
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !me?.alive || phase === 'ended') return;
    if (phase === 'night' && chatTab !== 'wolf') return;
    addLog(`#${me.seat} ${me.name}: ${chatInput.trim()}`, 'me_chat', chatTab);
    setChatInput('');
  };

  // ==================== RENDER LOBBY ====================
  if (phase === 'lobby') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1c1f26] border border-slate-700 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <button onClick={onExit} className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> Quay Lại
            </button>
            <div>
              <h2 className="text-2xl font-bold text-amber-300" style={{ fontFamily: "'Charm', cursive" }}>
                🐺 Ma Sói Tu Tiên — Wolvesville Cổ Phong
              </h2>
              <p className="text-xs text-slate-300">16 Chức Vụ • Trợ Lý Dẫn Chuyện AI • Chơi Online (Tạo Phòng / Ghép Trận) hoặc Đấu Với Máy</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setShowRolesModal(true)} className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer">
              <BookOpen className="w-3.5 h-3.5" /> Xem 16 Chức Vụ
            </button>
            <div className="flex rounded-xl overflow-hidden border border-slate-600 text-xs font-bold">
              <button onClick={() => setPlayScope('ai')} className={`px-3 py-1.5 flex items-center gap-1 cursor-pointer ${playScope === 'ai' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                <Bot className="w-3.5 h-3.5" /> Với Máy
              </button>
              <button onClick={() => setPlayScope('online')} className={`px-3 py-1.5 flex items-center gap-1 cursor-pointer ${playScope === 'online' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                <Globe className="w-3.5 h-3.5" /> Phòng Online
              </button>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-slate-800 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {linhThach.toLocaleString('vi-VN')} LT
            </span>
          </div>
        </div>

        {/* ONLINE ROOM WAITING LOBBY */}
        {playScope === 'online' && activeRoom ? (
          <div className="bg-[#1c1f26] border-2 border-amber-500/60 rounded-2xl p-5 text-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-3">
              <div>
                <div className="text-lg font-bold text-amber-300">{activeRoom.title} • Mã #{activeRoom.code}</div>
                <div className="text-xs text-slate-300">Cược {activeRoom.stake} LT • Đạo hữu: {activeRoom.players.length}/{activeRoom.maxPlayers} (thiếu người sẽ tự bổ sung AI)</div>
              </div>
              <div className="flex gap-2">
                <button onClick={leaveOnlineRoom} className="px-3 py-1.5 rounded-xl bg-slate-700 text-xs font-bold cursor-pointer">Rời Phòng</button>
                {activeRoom.hostId === user?.id && (
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/game/rooms/${activeRoom.id}/start`, { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
                      startGame(activeRoom.players);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    🌙 Bắt Đầu Ván Ma Sói
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid grid-cols-2 gap-2">
                {activeRoom.players.map((p) => (
                  <div key={p.id} className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 flex items-center gap-2.5">
                    <AvatarWithFrame src={p.avatar} alt={p.displayName} frameId={p.equippedFrame} size={42} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{p.displayName}</div>
                      <div className="text-[10px] text-amber-300">{p.id === activeRoom.hostId ? '👑 Chủ Phòng' : '✅ Sẵn Sàng'}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col h-44 rounded-xl bg-slate-900 border border-slate-700 p-2.5">
                <div className="flex-1 overflow-y-auto space-y-1 text-xs">
                  {(activeRoom.messages || []).map((m) => <div key={m.id}><strong className="text-amber-300">{m.sender}:</strong> {m.text}</div>)}
                </div>
                <form onSubmit={sendRoomChat} className="flex gap-1.5 pt-2">
                  <input value={roomChat} onChange={(e) => setRoomChat(e.target.value)} placeholder="Nhắn phòng..." className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs outline-none" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white cursor-pointer"><Send className="w-3.5 h-3.5" /></button>
                </form>
              </div>
            </div>
          </div>
        ) : playScope === 'online' ? (
          <div className="space-y-4">
            <div className="bg-[#1c1f26] border border-slate-700 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-white">
              <span className="text-xs text-slate-300">Tạo phòng riêng mời bạn bè hoặc Ghép Trận Nhanh cùng các Đạo Hữu khác!</span>
              <div className="flex gap-2">
                <button onClick={quickMatchOnline} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"><Zap className="w-3.5 h-3.5" /> Ghép Trận Nhanh</button>
                <button onClick={createOnlineRoom} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"><Plus className="w-3.5 h-3.5" /> Tạo Phòng Ma Sói</button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {onlineRooms.length === 0 ? (
                <div className="col-span-full p-8 text-center rounded-2xl bg-[#1c1f26] border border-dashed border-slate-600 text-xs text-slate-400">
                  Chưa có phòng Ma Sói Online nào. Bấm <strong>Tạo Phòng</strong> hoặc <strong>Ghép Trận Nhanh</strong> ngay!
                </div>
              ) : (
                onlineRooms.map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl bg-[#1c1f26] border border-slate-700 text-white flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm text-amber-300">{r.title}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-xs">{r.players.length}/{r.maxPlayers}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Chủ phòng: {r.hostName} • Cược {r.stake} LT</div>
                    </div>
                    <button onClick={() => joinOnlineRoom(r.id)} className="w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer">Vào Phòng #{r.code}</button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-[#1c1f26] border border-slate-700 rounded-2xl p-5 text-white space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-amber-200 mb-1.5">Số người chơi ({playerCount} người — Lưới 4×4)</label>
                  <input type="range" min={6} max={16} value={playerCount} onChange={(e) => setPlayerCount(Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <button onClick={() => setSpeedMode('classic')} className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${speedMode === 'classic' ? 'bg-indigo-600 border-indigo-400' : 'bg-slate-800 border-slate-600'}`}>Cổ Điển</button>
                    <button onClick={() => setSpeedMode('blitz')} className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${speedMode === 'blitz' ? 'bg-rose-600 border-rose-400' : 'bg-slate-800 border-slate-600'}`}>⚡ Blitz</button>
                  </div>
                  <button onClick={() => setRevealOnDeath((v) => !v)} className="w-full py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-xs font-bold cursor-pointer">
                    Lật Chức Vụ Khi Chết: {revealOnDeath ? '✅ BẬT' : '🔒 TẮT'}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[0, 20, 50, 100, 300].map((s) => (
                    <button key={s} onClick={() => setStake(s)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${stake === s ? 'bg-amber-500 text-slate-900 border-amber-300' : 'bg-slate-800 border-slate-600'}`}>
                      {s === 0 ? 'Miễn Phí' : `${s} LT`}
                    </button>
                  ))}
                </div>
                <button onClick={toggleVoiceNarrator} className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer">
                  {voiceNarrator ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
                  Giọng Dẫn Chuyện AI: {voiceNarrator ? 'BẬT' : 'TẮT'}
                </button>
              </div>
              <button onClick={() => startGame()} disabled={stake > 0 && linhThach < stake} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-rose-600 hover:opacity-95 disabled:opacity-45 font-bold text-sm shadow-xl cursor-pointer">
                🌙 Khai Cục Ma Sói Với Máy ({playerCount} Nhân Vật Tu Tiên)
              </button>
            </div>

            <div className="bg-[#1c1f26] border border-slate-700 rounded-2xl p-4 text-white space-y-2.5">
              <div className="text-xs font-bold text-amber-300 uppercase">Pháp Bảo Ma Sói (1 Lần/Trận)</div>
              {XIANXIA_ITEMS.map((it) => {
                const has = Boolean(ownedItems[it.id]);
                return (
                  <div key={it.id} className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold">{it.icon} {it.name}</div>
                      <div className="text-[10px] text-slate-400">{it.desc}</div>
                    </div>
                    <button onClick={() => buyItem(it)} disabled={has || linhThach < it.cost} className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${has ? 'bg-emerald-600' : 'bg-rose-600 disabled:opacity-40'}`}>
                      {has ? 'Đã Có' : `${it.cost} LT`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 16 ROLES VIEWER MODAL */}
        <AnimatePresence>
          {showRolesModal && (
            <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setShowRolesModal(false)}>
              <div className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#1c1f26] border-2 border-amber-500/60 p-5 text-white space-y-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                  <h3 className="text-2xl font-bold text-amber-300" style={{ fontFamily: "'Charm', cursive" }}>📜 Danh Sách 16 Chức Vụ Ma Sói Tu Tiên</h3>
                  <button onClick={() => setShowRolesModal(false)} className="p-1.5 rounded-full bg-slate-800 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.values(ROLES).map((r) => (
                    <div key={r.id} className="p-3 rounded-2xl bg-slate-800/90 border border-slate-700 flex flex-col items-center text-center gap-1.5">
                      <img src={r.icon} alt={r.name} className="w-16 h-16 object-contain drop-shadow" />
                      <div className="font-bold text-xs text-amber-200">{r.name}</div>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${r.team === 'wolf' ? 'bg-rose-600/30 text-rose-300' : r.team === 'solo' ? 'bg-purple-600/30 text-purple-300' : 'bg-emerald-600/30 text-emerald-300'}`}>
                        {r.team === 'wolf' ? 'Phe Ma Sói' : r.team === 'solo' ? 'Phe Thứ Ba' : 'Phe Dân Làng'} • {r.sect}
                      </span>
                      <p className="text-[10px] text-slate-300 leading-relaxed">{r.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ==================== ROLE SPIN WHEEL SCREEN (VÒNG QUAY PHÂN CHỨC NĂNG) ====================
  if (phase === 'role_spin') {
    const myRoleObj = ROLES[me?.role] || ROLES.villager;
    const count = Math.max(1, spinRoles.length);
    const sliceDeg = 360 / count;
    const wheelColors = ['#1e293b', '#312e81', '#7f1d1d', '#134e4a', '#581c87', '#78350f', '#0f172a', '#3f6212'];
    const gradientStops = spinRoles
      .map((_, i) => `${wheelColors[i % wheelColors.length]} ${(i * 100) / count}% ${((i + 1) * 100) / count}%`)
      .join(', ');

    return (
      <div className="rounded-3xl bg-gradient-to-b from-[#0f172a] via-[#1c192b] to-[#0b0e17] border-2 border-amber-500/60 p-6 sm:p-8 text-white shadow-2xl flex flex-col items-center justify-center min-h-[540px] space-y-6 relative overflow-hidden">
        <button
          onClick={leaveMatch}
          disabled={leavingMatchRef.current}
          className="absolute top-4 left-4 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Rời ván • Hoàn cược
        </button>
        <div className="text-center space-y-1">
          <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold uppercase tracking-widest">
            Thiên Mệnh An Bài
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-amber-200" style={{ fontFamily: "'Charm', cursive" }}>
            🎡 Vòng Quay Phân Chức Năng Ma Sói
          </h2>
          <p className="text-xs text-slate-300">Vòng quay dừng ở biểu tượng nào, bạn sẽ hóa thân thành chức vụ đó!</p>
        </div>

        <div className="relative flex items-center justify-center">
          {/* Top Golden Pointer Arrow */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.95)]" />

          {/* Rotating Wheel */}
          <motion.div
            initial={{ rotate: 0 }}
            animate={{ rotate: spinTargetDeg }}
            transition={{ duration: 3.15, ease: [0.12, 0.85, 0.2, 1] }}
            className="relative w-72 h-72 sm:w-80 sm:h-80 rounded-full border-4 border-amber-400 shadow-[0_0_50px_rgba(245,158,11,0.45)] overflow-hidden"
            style={{ background: `conic-gradient(${gradientStops})` }}
          >
            {spinRoles.map((r, idx) => {
              const angle = idx * sliceDeg + sliceDeg / 2;
              return (
                <div
                  key={r.id}
                  className="absolute inset-0 flex justify-center pt-3 pointer-events-none"
                  style={{ transform: `rotate(${angle}deg)` }}
                >
                  <div className="flex flex-col items-center">
                    <img src={r.icon} alt={r.name} className="w-10 h-10 sm:w-11 sm:h-11 object-contain drop-shadow" />
                    <span className="text-[9px] font-bold text-amber-100 drop-shadow mt-0.5 max-w-[64px] truncate">{r.name}</span>
                  </div>
                </div>
              );
            })}
            <div className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-[#1a1d27] border-4 border-amber-400 flex items-center justify-center text-xl shadow-inner">
              🐺
            </div>
          </motion.div>
        </div>

        <AnimatePresence>
          {spinRevealed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.75, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="max-w-md w-full rounded-2xl bg-gradient-to-r from-amber-500/20 via-indigo-900/70 to-amber-500/20 border-2 border-amber-400 p-4 flex items-center gap-4 shadow-xl"
            >
              <img src={myRoleObj.icon} alt={myRoleObj.name} className="w-16 h-16 object-contain drop-shadow-lg shrink-0" />
              <div>
                <div className="text-[11px] uppercase font-bold text-amber-300">Chức Vụ Của Bạn</div>
                <div className="text-xl font-extrabold text-white">{myRoleObj.name} ({myRoleObj.sect})</div>
                <div className="text-xs text-slate-200 mt-0.5">{myRoleObj.desc}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ==================== WOLVESVILLE-STYLE ACTIVE GAME SCREEN ====================
  const myRoleObj = ROLES[me?.role] || ROLES.villager;
  const isNight = phase === 'night';
  const activeRoleIdsInMatch = [...new Set(players.map((p) => p.role))];

  return (
    <div
      className={`relative rounded-3xl overflow-hidden border-2 shadow-2xl transition-colors duration-700 ${
        isNight
          ? 'bg-[#07090f] border-slate-800 text-white'
          : 'bg-[#f8f4e8] border-[#d6c8a8] text-[#1e293b]'
      }`}
    >
      {/* ==================== SWEEPING MOON (NIGHT) / SUN (DAY) CINEMATIC OVERLAY ==================== */}
      <AnimatePresence>
        {skyTransition && (
          <motion.div
            key={skyTransition.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.96, 0.92, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.05, times: [0, 0.18, 0.78, 1] }}
            className="absolute inset-0 z-50 pointer-events-none flex flex-col items-center justify-center overflow-hidden"
            style={{
              background:
                skyTransition.kind === 'night'
                  ? 'radial-gradient(circle at 50% 40%, rgba(30,41,59,0.88) 0%, rgba(4,6,14,0.96) 75%)'
                  : 'radial-gradient(circle at 50% 40%, rgba(254,240,138,0.9) 0%, rgba(251,191,36,0.55) 45%, rgba(224,242,254,0.92) 85%)'
            }}
          >
            {/* Sweeping Celestial Body (Moon or Sun) gliding across the entire screen! */}
            <motion.div
              initial={{ x: '-55vw', y: 70, scale: 0.72, rotate: -25 }}
              animate={{ x: ['-48vw', '0vw', '48vw'], y: [65, -35, 65], scale: [0.78, 1.32, 0.85], rotate: [-15, 0, 18] }}
              transition={{ duration: 1.95, ease: 'easeInOut' }}
              className="relative flex items-center justify-center"
            >
              {skyTransition.kind === 'night' ? (
                <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-[#fef9c3] via-[#fde68a] to-[#cbd5e1] shadow-[0_0_80px_24px_rgba(253,230,138,0.55)] flex items-center justify-center">
                  <div className="absolute -right-3 -top-2 w-24 h-24 rounded-full bg-[#090d18]" />
                  <span className="relative z-10 text-5xl drop-shadow">🌙</span>
                </div>
              ) : (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                  className="relative w-32 h-32 rounded-full bg-gradient-to-br from-[#fef08a] via-[#facc15] to-[#f97316] shadow-[0_0_95px_32px_rgba(251,191,36,0.85)] flex items-center justify-center"
                >
                  <span className="text-6xl drop-shadow">☀️</span>
                </motion.div>
              )}
            </motion.div>

            {/* Phase Banner Title */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.9 }}
              animate={{ opacity: [0, 1, 1, 0], y: [18, 0, 0, -12], scale: [0.9, 1.04, 1, 0.96] }}
              transition={{ duration: 1.95, times: [0, 0.22, 0.78, 1] }}
              className={`mt-5 px-8 py-2.5 rounded-full border-2 shadow-2xl text-2xl sm:text-3xl font-extrabold tracking-wide ${
                skyTransition.kind === 'night'
                  ? 'bg-black/75 border-indigo-400/70 text-amber-200'
                  : 'bg-white/85 border-amber-500 text-[#7c2d12]'
              }`}
              style={{ fontFamily: "'Charm', cursive" }}
            >
              {skyTransition.kind === 'night'
                ? `🌙 Đêm Thứ ${skyTransition.dayNum} Buông Xuống...`
                : `☀️ Bình Minh Ngày ${skyTransition.dayNum} Đã Tới!`}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">
        {/* ==================== LEFT SIDEBAR (DAY = BRIGHT LIGHT • NIGHT = DEEP BLACK) ==================== */}
        <div
          className={`lg:col-span-4 border-r flex flex-col transition-colors duration-700 ${
            isNight ? 'bg-[#0c0f17] border-slate-800' : 'bg-[#fbf8f0] border-[#d8ccb2]'
          }`}
        >
          {/* Top Timer Header */}
          <div
            className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 transition-colors duration-700 ${
              isNight ? 'bg-[#06080d] border-slate-800' : 'bg-[#f1e9d6] border-[#d8ccb2]'
            }`}
          >
            <button
              onClick={() => setPhase('lobby')}
              className={`p-1.5 rounded-lg cursor-pointer ${isNight ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-white hover:bg-amber-50 text-slate-700 border border-[#d8ccb2]'}`}
              title="Rời trận"
            >
              <X className="w-4 h-4" />
            </button>
            <div className={`text-xs font-extrabold flex items-center gap-1.5 ${isNight ? 'text-amber-300' : 'text-[#9a3412]'}`}>
              {isNight ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span>
                {phase === 'night' ? `Ban Đêm ${dayNum}` : phase === 'day_discuss' ? `Thảo Luận ${dayNum}` : phase === 'day_vote' ? `Biểu Quyết ${dayNum}` : phase === 'hunter_revenge' ? 'Thợ Săn Bắn' : 'Kết Thúc'} • {timer}s
              </span>
            </div>
            <div className="flex items-center gap-1">
              <RoomMicButton
                disabled={(isNight && ROLES[me?.role]?.team !== 'wolf') || !me?.alive}
                label="Mic"
                dark={isNight}
              />
              <button
                onClick={toggleVoiceNarrator}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${isNight ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-white hover:bg-amber-50 text-slate-800 border border-[#d8ccb2]'}`}
                title="Bật/Tắt Giọng Quản Trò"
              >
                {voiceNarrator ? <><Volume2 className="w-3.5 h-3.5 text-emerald-500" /> <span>Tắt Giọng</span></> : <><VolumeX className="w-3.5 h-3.5 text-rose-500" /> <span>Bật Giọng</span></>}
              </button>
              <button
                onClick={() => setShowRolesModal(true)}
                className={`p-1.5 rounded-lg cursor-pointer ${isNight ? 'bg-slate-800 text-amber-300' : 'bg-white text-amber-700 border border-[#d8ccb2]'}`}
                title="Xem 16 Chức Vụ"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Active Roles Icon Bar (Click any role to inspect!) */}
          <div className={`p-2.5 border-b transition-colors duration-700 ${isNight ? 'bg-[#090c13] border-slate-800' : 'bg-[#f4efe1] border-[#d8ccb2]'}`}>
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-1.5">
              {activeRoleIdsInMatch.map((rid) => {
                const r = ROLES[rid];
                if (!r) return null;
                return (
                  <button
                    key={rid}
                    onClick={() => setInspectRole(r)}
                    className={`p-1 rounded-xl border flex flex-col items-center cursor-pointer transition ${
                      me?.role === rid
                        ? 'bg-amber-500/20 border-amber-500'
                        : isNight
                        ? 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                        : 'bg-white/90 border-[#d8ccb2] hover:border-amber-500'
                    }`}
                    title={r.desc}
                  >
                    <img src={r.icon} alt={r.name} className="w-9 h-9 object-contain" />
                    <span className={`text-[9px] truncate w-full text-center font-semibold ${isNight ? 'text-slate-200' : 'text-slate-700'}`}>{r.name}</span>
                  </button>
                );
              })}
            </div>
            {inspectRole && (
              <div className={`mt-2 p-2 rounded-xl border text-[11px] flex items-start justify-between gap-2 ${isNight ? 'bg-slate-900/95 border-amber-400/50 text-slate-200' : 'bg-white border-amber-400 text-slate-800'}`}>
                <div>
                  <strong className={isNight ? 'text-amber-300' : 'text-amber-700'}>{inspectRole.name} ({inspectRole.sect}):</strong> {inspectRole.desc}
                </div>
                <button onClick={() => setInspectRole(null)} className="opacity-70 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </div>

          {/* AI Narrator Box (Trợ Lý Dẫn Chuyện) */}
          <div className={`px-3 py-2 border-b flex items-start gap-2 transition-colors duration-700 ${isNight ? 'bg-gradient-to-r from-indigo-950/90 to-black border-indigo-500/35 text-indigo-100' : 'bg-gradient-to-r from-amber-100 via-yellow-50 to-sky-50 border-amber-300 text-slate-800'}`}>
            <span className="text-lg shrink-0">🎙️</span>
            <div className="text-[11px] leading-snug">
              <strong className={isNight ? 'text-amber-300' : 'text-amber-800'}>Trợ Lý Dẫn Chuyện:</strong> {narratorText}
            </div>
          </div>

          {/* Day Chat / Wolf Chat Tabs */}
          <div className={`flex border-b text-xs font-bold ${isNight ? 'border-slate-800' : 'border-[#d8ccb2]'}`}>
            <button onClick={() => setChatTab('day')} className={`flex-1 py-2 cursor-pointer ${chatTab === 'day' ? (isNight ? 'bg-[#141824] text-white border-b-2 border-amber-400' : 'bg-white text-slate-900 border-b-2 border-amber-500') : 'opacity-60'}`}>
              💬 Chat Ban Ngày
            </button>
            {ROLES[me?.role]?.team === 'wolf' && (
              <button onClick={() => setChatTab('wolf')} className={`flex-1 py-2 cursor-pointer ${chatTab === 'wolf' ? 'bg-rose-950/80 text-rose-200 border-b-2 border-rose-500' : 'opacity-60'}`}>
                🐺 Chat Ma Sói
              </button>
            )}
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-xs max-h-[260px] lg:max-h-[300px]">
            {logs
              .filter((l) => l.channel === chatTab || l.kind === 'narrator' || l.kind === 'role' || l.kind === 'death')
              .map((l) => (
                <div
                  key={l.id}
                  className={`px-2.5 py-1.5 rounded-lg leading-snug ${
                    l.kind === 'death'
                      ? isNight ? 'bg-rose-600/25 text-rose-200 font-semibold' : 'bg-rose-100 text-rose-800 border border-rose-200 font-semibold'
                      : l.kind === 'role'
                      ? isNight ? 'bg-amber-500/20 text-amber-200 font-semibold' : 'bg-amber-100 text-amber-900 border border-amber-300 font-semibold'
                      : l.kind === 'narrator'
                      ? isNight ? 'bg-indigo-600/20 text-indigo-200 italic' : 'bg-sky-100/80 text-sky-900 italic'
                      : l.kind === 'me_chat'
                      ? isNight ? 'bg-emerald-600/25 text-emerald-100' : 'bg-emerald-100 text-emerald-900'
                      : isNight ? 'bg-slate-900/90 text-slate-200' : 'bg-white text-slate-800 border border-[#e6dcc6]'
                  }`}
                >
                  {l.text}
                </div>
              ))}
            <div ref={logEndRef} />
          </div>

          {/* Chat Input */}
          <form onSubmit={sendChat} className={`p-2.5 border-t flex gap-1.5 ${isNight ? 'bg-[#06080d] border-slate-800' : 'bg-[#f1e9d6] border-[#d8ccb2]'}`}>
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={(isNight && chatTab !== 'wolf') || !me?.alive || phase === 'ended'}
              placeholder={isNight && chatTab !== 'wolf' ? 'Ban đêm khóa chat làng...' : 'Nhập tin nhắn thảo luận...'}
              className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none disabled:opacity-45 ${isNight ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-[#d8ccb2] text-slate-900'}`}
            />
            <button type="submit" disabled={(isNight && chatTab !== 'wolf') || !me?.alive} className="px-3 py-2 rounded-xl bg-indigo-600 text-white disabled:opacity-40 cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* ==================== RIGHT PANEL (DAY = BRIGHT SKY • NIGHT = DEEP BLACK) ==================== */}
        <div
          className={`lg:col-span-8 p-3.5 flex flex-col justify-between transition-colors duration-700 ${
            isNight
              ? 'bg-gradient-to-b from-[#070a12] via-[#0b101c] to-[#05070d]'
              : 'bg-gradient-to-b from-[#dbeafe] via-[#eef6ff] to-[#f8f4e8]'
          }`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {players.map((p) => {
              const r = ROLES[p.role] || ROLES.villager;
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
                  className={`relative rounded-xl overflow-hidden border-2 transition flex flex-col items-center justify-between h-36 sm:h-40 cursor-pointer ${
                    !p.alive
                      ? 'opacity-45 grayscale border-rose-900/60 bg-slate-900'
                      : isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/70 scale-[1.02]'
                      : isNight
                      ? 'border-slate-800 hover:border-indigo-400'
                      : 'border-sky-300/80 hover:border-amber-500 shadow-sm'
                  }`}
                  style={{
                    background: isNight
                      ? 'linear-gradient(180deg, #111827 0%, #090d16 65%, #04060b 100%)'
                      : 'linear-gradient(180deg, #bae6fd 0%, #e0f2fe 58%, #fef3c7 100%)'
                  }}
                >
                  {/* Top Seat + Name Bar */}
                  <div className={`w-full px-2 py-1 text-[11px] font-bold truncate flex items-center justify-between ${isNight ? 'bg-black/60 text-white' : 'bg-[#1e3a5f]/85 text-white'}`}>
                    <span className="truncate">{p.seat} {p.name}</span>
                    {p.isMe && <span className="px-1 rounded bg-emerald-500 text-white text-[9px]">BẠN</span>}
                  </div>

                  {/* Equipped Tu Luyen Skin Character standing in the tile! */}
                  <div className="relative flex-1 w-full flex items-end justify-center overflow-hidden">
                    <img
                      src={getSkinAsset(p.skinId || 'skin_default', 'stand', '/assets/thuymac/cultivator_stand.png')}
                      alt={p.name}
                      className="h-24 sm:h-28 w-auto object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
                    />
                  </div>

                  {/* Role Medallion Badge in bottom-right */}
                  {showRole && (
                    <img src={r.icon} alt={r.name} className="absolute bottom-1 right-1 w-9 h-9 object-contain drop-shadow-lg z-20" title={r.name} />
                  )}
                  {!p.alive && (
                    <span className="absolute inset-0 flex items-center justify-center text-3xl bg-black/35 z-20">💀</span>
                  )}

                  {/* Animated Claw / Shield / Poison / Lightning VFX + Thrown Prank Hit! */}
                  <PlayerTileVfx fx={tileVfxMap[p.id]} />
                  <PrankHitOverlay prank={prankMap[p.id]} />
                </button>
              );
            })}
          </div>

          {/* Prank Throw Bar for Ma Sói (Select any tile and throw eggs/tomatoes/slippers/haha!) */}
          <div className="mt-2.5">
            <PrankPickerBar
              onThrow={handleThrowWolfPrank}
              targetLabel={
                selectedTarget
                  ? `#${players.find((p) => p.id === selectedTarget)?.seat} ${players.find((p) => p.id === selectedTarget)?.name}`
                  : 'Người Chơi Đang Chọn'
              }
              dark={isNight}
            />
          </div>

          {/* Bottom Action Bar */}
          <div className={`mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${isNight ? 'border-slate-800' : 'border-[#d8ccb2]'}`}>
            <div className="flex items-center gap-2">
              <img src={myRoleObj.icon} alt={myRoleObj.name} className="w-10 h-10 object-contain" />
              <div className="text-xs">
                <div className={`font-bold ${isNight ? 'text-amber-300' : 'text-[#9a3412]'}`}>{myRoleObj.name} ({myRoleObj.sect})</div>
                <div className={`text-[10px] ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>{me?.alive ? 'Chọn 1 ô nhân vật phía trên để dùng kỹ năng / phán quyết' : 'Bạn đã tử trận — đang theo dõi'}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {phase === 'ended' && winnerInfo ? (
                <button onClick={() => setPhase('lobby')} className="px-5 py-2 rounded-xl bg-amber-400 text-slate-900 text-xs font-extrabold flex items-center gap-1 cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5" /> Chơi Ván Mới
                </button>
              ) : phase === 'night' ? (
                lockedNightAction ? (
                  <span className="px-4 py-2 rounded-xl bg-emerald-600/25 border border-emerald-400/60 text-emerald-200 text-xs font-bold">
                    ✅ Đã xác nhận kỹ năng — Tự động sang Ban Ngày sau {timer}s
                  </span>
                ) : (
                  <>
                    {me?.alive && me.role === 'witch' && witchPotions.heal && nightBitePreview && (
                      <button onClick={() => setLockedNightAction({ witchHeal: true })} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-xs font-bold cursor-pointer">💚 Xác Nhận Cứu</button>
                    )}
                    {me?.alive && me.role === 'witch' && witchPotions.poison && selectedTarget && (
                      <button onClick={() => setLockedNightAction({ witchPoisonId: selectedTarget })} className="px-3.5 py-2 rounded-xl bg-purple-600 text-xs font-bold cursor-pointer">☠️ Xác Nhận Ném Độc</button>
                    )}
                    {me?.alive && me.role === 'alpha_wolf' && !alphaUsed && selectedTarget && (
                      <button onClick={() => setLockedNightAction({ wolfTargetId: selectedTarget, alphaConvert: true })} className="px-3.5 py-2 rounded-xl bg-rose-600 text-xs font-bold cursor-pointer">👑 Xác Nhận Hóa Sói</button>
                    )}
                    {me?.alive && ['seer', 'wolf_seer', 'guard', 'wolf', 'alpha_wolf', 'wolf_cub', 'serial_killer', 'cupid'].includes(me.role) ? (
                      <button
                        onClick={() =>
                          setLockedNightAction({
                            seerId: me?.role === 'seer' ? selectedTarget : null,
                            wolfSeerId: me?.role === 'wolf_seer' ? selectedTarget : null,
                            guardId: me?.role === 'guard' && selectedTarget !== lastGuardedId ? selectedTarget : null,
                            wolfTargetId: ROLES[me?.role]?.team === 'wolf' ? selectedTarget : null,
                            skTargetId: me?.role === 'serial_killer' ? selectedTarget : null,
                            loverA: selectedTarget,
                            loverB: secondTarget
                          })
                        }
                        disabled={!selectedTarget}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-bold cursor-pointer"
                      >
                        ✅ Xác Nhận Mục Tiêu ({timer}s)
                      </button>
                    ) : (
                      <span className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-600 text-slate-300 text-xs font-bold">
                        🌙 Đang trong màn đêm — Tự động sang Ban Ngày sau {timer}s
                      </span>
                    )}
                  </>
                )
              ) : phase === 'hunter_revenge' ? (
                <button
                  onClick={() => {
                    if (!selectedTarget) return;
                    triggerTileVfx(selectedTarget, 'lightning');
                    const np = players.map((p) => (p.id === selectedTarget ? { ...p, alive: false } : p));
                    setPlayers(np);
                    const win = checkWinCondition(np);
                    if (win) finishMatch(win, np);
                    else { setPhase('day_discuss'); setTimer(speedMode === 'blitz' ? 18 : 30); }
                  }}
                  disabled={!selectedTarget}
                  className="px-4 py-2 rounded-xl bg-rose-600 disabled:opacity-40 text-xs font-bold cursor-pointer"
                >
                  🏹 Xác Nhận Bắn Kéo Theo ({timer}s)
                </button>
              ) : phase === 'day_discuss' ? (
                <span className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold">
                  ⏳ Đang thảo luận — Tự động sang Phán Quyết sau {timer}s
                </span>
              ) : lockedVoteTarget ? (
                <span className="px-4 py-2 rounded-xl bg-emerald-600/25 border border-emerald-400/60 text-emerald-200 text-xs font-bold">
                  ✅ Đã xác nhận phán quyết {lockedVoteTarget === 'skip' ? '(Bỏ Qua)' : `#${players.find((p) => p.id === lockedVoteTarget)?.seat}`} — Tự động kết toán sau {timer}s
                </span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setLockedVoteTarget(selectedTarget || 'skip')}
                    disabled={!me?.alive}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-xs font-bold cursor-pointer"
                  >
                    ✅ Xác Nhận Phán Quyết {selectedTarget ? `(#${players.find((p) => p.id === selectedTarget)?.seat})` : '(Bỏ Qua)'}
                  </button>
                </div>
              )}
              {phase !== 'ended' && (
                <button
                  onClick={leaveMatch}
                  disabled={leavingMatchRef.current}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 ${isNight ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'}`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Rời ván • Hoàn cược
                </button>
              )}
              {phase === 'ended' && (
                <button
                  onClick={leaveMatch}
                  disabled={leavingMatchRef.current}
                  className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Rời phòng
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Roles Viewer Modal inside active game too */}
      <AnimatePresence>
        {showRolesModal && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setShowRolesModal(false)}>
            <div className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#1c1f26] border-2 border-amber-500/60 p-5 text-white space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                <h3 className="text-2xl font-bold text-amber-300" style={{ fontFamily: "'Charm', cursive" }}>📜 16 Chức Vụ Ma Sói Tu Tiên</h3>
                <button onClick={() => setShowRolesModal(false)} className="p-1.5 rounded-full bg-slate-800 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.values(ROLES).map((r) => (
                  <div key={r.id} className="p-3 rounded-2xl bg-slate-800 border border-slate-700 flex flex-col items-center text-center gap-1.5">
                    <img src={r.icon} alt={r.name} className="w-14 h-14 object-contain" />
                    <div className="font-bold text-xs text-amber-200">{r.name}</div>
                    <p className="text-[10px] text-slate-300">{r.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
