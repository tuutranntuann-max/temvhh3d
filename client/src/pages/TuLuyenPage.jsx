import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  User,
  Landmark,
  Mountain,
  Sparkles,
  Backpack,
  Swords,
  Gem,
  Pill,
  ScrollText,
  CalendarCheck,
  Zap,
  Trophy,
  BookOpen,
  Flame,
  Compass,
  Shield,
  Coins,
  CheckCircle2,
  X,
  RefreshCw,
  Crown
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import ThuyMacSimFlow from '../components/ThuyMacSimFlow';
import ThuyMacBossArena from '../components/ThuyMacBossArena';
import AnimatedSkinAura, { getSkinAsset } from '../components/AnimatedSkinAura';
import GameEquipmentShop from '../components/GameEquipmentShop';
import {
  EquippedTailOverlay,
  EquippedWeaponOverlay,
  EquippedWingsOverlay,
  RoamingSpiritPet,
  SectFootAura
} from '../components/CharacterVisualLayers';
import TuTienCardGame from '../components/TuTienCardGame';
import MaSoiTuTienGame from '../components/MaSoiTuTienGame';
import HerbAlchemyStudio from '../components/HerbAlchemyStudio';
import PvpPkArena from '../components/PvpPkArena';
import AvatarWithFrame from '../components/AvatarWithFrame';
import { SECT_SKILL_SETS } from '../data/sectSkills';
import { isBossUnlocked } from '../data/bossProgression';

const DOCK_ITEMS = [
  { id: 'nhan_vat', label: 'Nhân Vật', icon: User },
  { id: 'tong_mon', label: 'Tông Môn', icon: Landmark },
  { id: 'son_phong', label: 'Sơn Phong', icon: Mountain },
  { id: 'tu_luyen', label: 'Tu Luyện', icon: Sparkles },
  { id: 'hanh_trang', label: 'Hành Trang', icon: Backpack },
  { id: 'lich_luyen', label: 'Lịch Luyện', icon: Swords }
];

const CULTIVATION_PATHS = [
  'Kiếm Tu • Sát Thương',
  'Pháp Tu • Ngũ Hành',
  'Thể Tu • Khí Huyết',
  'Đan Tu • Trường Sinh'
];

const formatCountdown = (seconds) => {
  const safeSeconds = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainder = safeSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
};

const getSectSkillCost = (tier, isCrossSect) => ({
  linhThach: isCrossSect ? tier * 140 : (tier - 1) * 60,
  danDuoc: isCrossSect ? tier * 4 : (tier - 1) * 2,
  doKiepPhu: isCrossSect ? Math.max(1, tier - 1) : tier === 4 ? 1 : 0
});

export default function TuLuyenPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeView, setActiveView] = useState(
    searchParams.get('tab') === 'boss' ? 'boss' : 'son_phong'
  );
  const [lichLuyenOpen, setLichLuyenOpen] = useState(false);
  const [simModeOpen, setSimModeOpen] = useState(false);

  // Sub-tabs
  const [bagTab, setBagTab] = useState('dan_duoc');
  const [sectFilter, setSectFilter] = useState('all');
  const [meditateBgMode, setMeditateBgMode] = useState('lotus'); // 'lotus' | 'cloud'
  const [tuLuyenSubTab, setTuLuyenSubTab] = useState('canh_gioi');
  const [showRankingModal, setShowRankingModal] = useState(false);
  const [meditationDurationMinutes, setMeditationDurationMinutes] = useState(10);
  const [clockNow, setClockNow] = useState(Date.now());

  const { user, setUser, gameConfig, showToast, setAuthModalOpen, refreshContent } = useApp();
  const [busy, setBusy] = useState(false);
  const [tribulationFx, setTribulationFx] = useState(false);
  const [maintSecondsLeft, setMaintSecondsLeft] = useState(null);
  const meditationSession = user?.meditationSession || null;

  useEffect(() => {
    const timer = setInterval(() => setClockNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Live 1-second countdown timer for Game Maintenance Mode
  useEffect(() => {
    const endAt = gameConfig?.gameMaintenance?.endAt;
    if (!gameConfig?.gameMaintenance?.enabled || !endAt) {
      setMaintSecondsLeft(null);
      return;
    }
    const updateTick = () => {
      const diffSec = Math.max(0, Math.floor((new Date(endAt).getTime() - Date.now()) / 1000));
      setMaintSecondsLeft(diffSec);
      if (diffSec === 0) {
        refreshContent?.();
      }
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [gameConfig?.gameMaintenance?.enabled, gameConfig?.gameMaintenance?.endAt]);

  // Boss Battle State
  const [activeBoss, setActiveBoss] = useState(null);
  const [bossHp, setBossHp] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [battleLog, setBattleLog] = useState([]);
  const [hitFlash, setHitFlash] = useState(false);

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab === 'boss') setActiveView('boss');
  }, [searchParams]);

  // Persist joined Sect locally & auto-restore if Render free tier restarted between sessions
  useEffect(() => {
    if (!user?.id) return;
    const key = `temv_sect_${user.id}`;
    if (user?.thuyMac?.sectId) {
      localStorage.setItem(key, user.thuyMac.sectId);
      return;
    }
    const savedSectId = localStorage.getItem(key);
    if (savedSectId && !busy) {
      apiFetch('/api/game/thuymac/sect/join', {
        method: 'POST',
        body: JSON.stringify({ sectId: savedSectId, silentRestore: true })
      })
        .then((data) => {
          if (data?.user) setUser(data.user);
        })
        .catch(() => {});
    }
  }, [user?.id, user?.thuyMac?.sectId]);

  const requireLogin = () => {
    if (!user) {
      setAuthModalOpen(true);
      return false;
    }
    return true;
  };

  const skins = gameConfig?.skins || [];
  const realms = gameConfig?.realms || [];
  const quests = gameConfig?.quests || [];
  const bosses = gameConfig?.bosses || [];
  const techniques = gameConfig?.techniques || [];
  const talents = gameConfig?.talents || [];
  const sects = gameConfig?.sects || [];
  const avatarFrames = gameConfig?.avatarFrames || [];
  const tableSkins = gameConfig?.tableSkins || [];
  const cardSkins = gameConfig?.cardSkins || [];
  const leaderboard = gameConfig?.leaderboard || [];

  const currentSkin =
    skins.find((s) => s.id === (user?.equippedSkin || 'skin_default')) || skins[0] || {};
  const currentRealm =
    user?.realm ||
    realms[0] || {
      id: 0,
      name: 'Ngưng Khí Kỳ',
      expRequired: 100,
      itemsRequired: { linhThach: 10, danDuoc: 1, doKiepPhu: 0 }
    };
  const nextRealm = user?.nextRealm || realms[(currentRealm.id || 0) + 1] || null;

  const tm = user?.thuyMac || {
    spiritRoot: 'Thiên Kiếm Linh Căn',
    age: 18,
    maxAge: 120,
    reincarnations: 0,
    path: 'Kiếm Tu • Sát Thương',
    sectId: null,
    activeTalentId: null,
    towerFloor: 1,
    stats: { canCot: 12, ngoTinh: 12, khiVan: 12, tamCanh: 12 },
    elements: { kim: 30, moc: 10, thuy: 10, hoa: 10, tho: 10, bang: 5, loi: 15, phong: 30 },
    techniques: [],
    unlockedTalents: [],
    activeEvent: null,
    simRun: null,
    logs: []
  };

  const currentSect = sects.find((s) => s.id === tm.sectId) || null;
  const currentTalent = talents.find((t) => t.id === tm.activeTalentId) || null;

  const linhThach = user?.items?.linhThach || 0;
  const danDuoc = user?.items?.danDuoc || 0;
  const doKiepPhu = user?.items?.doKiepPhu || 0;
  const realmProgress = user?.realmProgress || {
    stageName: 'Sơ Kỳ',
    star: 1,
    isPeak: false,
    nextExpRequired: nextRealm?.expRequired || 0
  };
  const meditationElapsed = meditationSession
    ? Math.min(
        meditationSession.durationSeconds,
        meditationSession.elapsedSeconds + Math.max(0, Math.floor((clockNow - meditationSession.lastHeartbeatAt) / 1000))
      )
    : 0;
  const meditationRemaining = meditationSession
    ? Math.max(0, meditationSession.durationSeconds - meditationElapsed)
    : 0;
  const nextSubrealmExp = realmProgress.nextExpRequired || 0;
  const expPct = nextRealm
    ? realmProgress.isPeak
      ? 100
      : Math.min(100, Math.round(((user?.exp || 0) / Math.max(1, nextSubrealmExp)) * 100))
    : 100;
  const reqItems = nextRealm?.itemsRequired || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  const canBreakthrough =
    Boolean(user && nextRealm) &&
    (realmProgress.isPeak
      ? linhThach >= (reqItems.linhThach || 0) &&
        danDuoc >= (reqItems.danDuoc || 0) &&
        doKiepPhu >= (reqItems.doKiepPhu || 0)
      : (user.exp || 0) >= nextSubrealmExp);

  // ==================== API HANDLERS ====================
  const callGameApi = async (endpoint, body = {}, onSuccess) => {
    if (!requireLogin() || busy) return null;
    setBusy(true);
    try {
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body)
      });
      if (data.user) {
        if (data.user?.id && data.user?.thuyMac?.sectId) {
          localStorage.setItem(`temv_sect_${data.user.id}`, data.user.thuyMac.sectId);
        }
        setUser(data.user);
      }
      if (data.message) showToast(data.message);
      if (onSuccess) onSuccess(data);
      return data;
    } catch (err) {
      showToast(err.message, 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const toggleEquippedSkill = (skillId) => {
    const equipped = Array.isArray(tm.equippedSkills) ? tm.equippedSkills : [];
    if (equipped.includes(skillId)) {
      callGameApi('/api/game/thuymac/skill/equip', {
        skillIds: equipped.filter((id) => id !== skillId)
      });
      return;
    }
    if (equipped.length >= 4) {
      showToast('Chỉ có thể trang bị tối đa 4 chiêu thức.', 'error');
      return;
    }
    callGameApi('/api/game/thuymac/skill/equip', { skillIds: [...equipped, skillId] });
  };

  const handleBreakthrough = async () => {
    if (!requireLogin() || busy) return;
    setBusy(true);
    setTribulationFx(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      const data = await apiFetch('/api/game/breakthrough', { method: 'POST' });
      setUser(data.user);
      showToast(data.message);
      confetti({ particleCount: 95, spread: 80, origin: { y: 0.6 } });
      refreshContent?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTribulationFx(false);
      setBusy(false);
    }
  };

  const cyclePath = () => {
    const idx = CULTIVATION_PATHS.indexOf(tm.path);
    const nextPath = CULTIVATION_PATHS[(idx + 1) % CULTIVATION_PATHS.length];
    callGameApi('/api/game/thuymac/path', { path: nextPath });
  };

  // Boss Fight
  const startBossFight = (boss) => {
    if (!requireLogin()) return;
    setActiveBoss(boss);
    setBossHp(boss.maxHp || 1000);
    setPlayerHp(100);
    setBattleLog([`Tiến vào Bí Cảnh khiêu chiến 【${boss.name}】 (Khí Huyết: ${(boss.maxHp || 1000).toLocaleString('vi-VN')}).`]);
  };

  const strikeBoss = async (skillType) => {
    if (!activeBoss || busy) return;
    const power = Math.max(120, user?.combatPower || 150);
    const mult = skillType === 'ultimate' ? 2.1 : skillType === 'sword' ? 1.45 : 1.0;
    const dmg = Math.round(power * mult * (0.9 + Math.random() * 0.25));
    const nextBossHp = Math.max(0, bossHp - dmg);
    setHitFlash(true);
    setTimeout(() => setHitFlash(false), 240);
    setBossHp(nextBossHp);

    const skillLabel =
      skillType === 'ultimate' ? 'Ngọc Bích Thiên Kiếm' : skillType === 'sword' ? 'Ngự Kiếm Trảm' : 'Chưởng Phong';

    if (nextBossHp <= 0) {
      setBattleLog((prev) => [`✨ Tung 【${skillLabel}】 gây ${dmg.toLocaleString('vi-VN')} sát thương! Yêu Vương đã bị trảm diệt!`, ...prev.slice(0, 8)]);
      await callGameApi('/api/game/boss/victory', { bossId: activeBoss.id }, () => {
        confetti({ particleCount: 65, spread: 70, origin: { y: 0.65 } });
      });
      return;
    }

    const bossCounter = Math.max(5, Math.min(22, Math.round(14 - (tm.stats?.canCot || 12) * 0.12)));
    const nextPlayerHp = Math.max(0, playerHp - bossCounter);
    setPlayerHp(nextPlayerHp);
    setBattleLog((prev) => [
      `⚔️ Tung 【${skillLabel}】 gây ${dmg.toLocaleString('vi-VN')} sát thương • Yêu Vương phản kích -${bossCounter}% khí huyết.`,
      ...prev.slice(0, 8)
    ]);
  };

  const handleDockClick = (id) => {
    if (id === 'lich_luyen') {
      setLichLuyenOpen((prev) => !prev);
      return;
    }
    setLichLuyenOpen(false);
    setSimModeOpen(false);
    setActiveView(id);
    if (searchParams.get('tab')) setSearchParams({});
  };

  return (
    <div
      className="relative rounded-3xl overflow-hidden border border-[#b9c4be] shadow-2xl text-[#1f2e3a] min-h-[760px] flex flex-col"
      style={{
        backgroundColor: '#f2efe6',
        fontFamily: "'Literata', 'Noto Serif', Georgia, serif"
      }}
    >
      {/* Hidden SVG Wind-Flutter Filter for Flowing Hair & Robes across all tabs */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="temvHairWind" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.018 0.045" numOctaves="2" seed="3" result="noise">
              <animate attributeName="baseFrequency" values="0.015 0.04; 0.025 0.06; 0.015 0.04" dur="4.2s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Thunder Tribulation Overlay */}
      <AnimatePresence>
        {tribulationFx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0.3, 0.95, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className="fixed inset-0 z-50 bg-[#102629]/85 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none"
          >
            <Zap className="w-20 h-20 text-amber-300 animate-bounce" />
            <p
              className="mt-4 text-4xl text-[#faf7f0] tracking-wider"
              style={{ fontFamily: "'Charm', cursive" }}
            >
              Thiên Kiếp Giáng Lâm • Phi Thăng Độ Kiếp
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== TOP IMPERIAL DARK-GOLD BAR (MATCHING SCROLL THEME) ==================== */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-gradient-to-r from-[#17130f]/95 via-[#221b14]/95 to-[#17130f]/95 backdrop-blur-md border-b-2 border-[#c89b3c]/70 shadow-lg">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full bg-gradient-to-br from-[#8b2615] to-[#4a120a] text-[#fde68a] flex items-center justify-center font-bold text-lg shadow border-2 border-[#e2b857]"
            style={{ fontFamily: "'Charm', cursive" }}
          >
            仙
          </div>
          <div>
            <div className="font-bold text-sm text-[#fef3c7] leading-tight">
              {user?.displayName || 'Đạo Hữu Vô Danh'}
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#e2b857]">
              {currentRealm.name} • {currentSect ? currentSect.name : 'Tán Tu'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2a2118] border border-[#c89b3c]/60 text-xs font-bold text-[#fde68a] shadow-sm">
            <img src="/assets/thuymac/items/linh_thach.png" alt="Linh Thạch" className="w-4 h-4 object-contain" />
            <span>{linhThach.toLocaleString('vi-VN')} Linh Thạch</span>
          </div>
          <Link
            to="/"
            className="px-3 py-1.5 rounded-xl bg-[#2c241b] hover:bg-[#3a2f23] border border-[#c89b3c]/50 text-[#fef3c7] text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            ⬅️ Trang Truyện
          </Link>
          <button
            onClick={() => callGameApi('/api/game/checkin')}
            disabled={busy}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#8b2615] to-[#b45309] hover:from-[#991b1b] hover:to-[#d97706] border border-[#f59e0b]/60 text-[#fef3c7] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow"
          >
            <CalendarCheck className="w-3.5 h-3.5" /> Điểm Danh
          </button>
          <button
            onClick={() => setShowRankingModal(true)}
            className="px-3 py-1.5 rounded-xl bg-[#2a2118] hover:bg-[#3a2e22] border border-[#c89b3c]/60 text-[#fde68a] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-[#c4933b]" /> Tiên Bảng &amp; NV
          </button>
          <Link
            to="/vip"
            className="px-3 py-1.5 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold flex items-center gap-1"
          >
            <Coins className="w-3.5 h-3.5" /> + Nạp
          </Link>
        </div>
      </div>

      {/* ==================== MAIN SCENE STAGE ==================== */}
      <div className="relative flex-1 flex flex-col">
        {/* Maintenance Banner for Admin when Maintenance Mode is ON */}
        {gameConfig?.gameMaintenance?.enabled && user?.role === 'admin' && (
          <div className="relative z-20 mx-4 sm:mx-6 mt-3 px-4 py-2.5 rounded-xl bg-amber-950/90 border border-amber-400/70 text-amber-100 text-xs font-bold flex items-center justify-between gap-2">
            <span>🔧 Chế độ BẢO TRÌ GAME đang BẬT — Người chơi thường đang bị chặn, riêng Admin vẫn vào kiểm thử bình thường.</span>
          </div>
        )}

        {/* Maintenance Lock Screen for Regular Players with Live Countdown Timer */}
        {gameConfig?.gameMaintenance?.enabled && user?.role !== 'admin' ? (
          <div className="relative flex-1 flex items-center justify-center p-6 sm:p-12">
            <img
              src="/assets/thuymac/son_phong_bg.jpg"
              alt="Bảo trì"
              className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
            />
            <div className="relative z-10 max-w-lg w-full rounded-3xl bg-[#faf7f0]/95 backdrop-blur-md border-2 border-[#a63d2d] p-8 text-center shadow-2xl space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#a63d2d] text-[#faf7f0] flex items-center justify-center text-3xl shadow-lg">
                🔧
              </div>
              <h2
                className="text-3xl sm:text-4xl font-bold text-[#1f2e3a]"
                style={{ fontFamily: "'Charm', cursive" }}
              >
                Server Game Đang Bảo Trì
              </h2>
              <p className="text-sm text-[#4a637d] leading-relaxed">
                {gameConfig.gameMaintenance.message || 'Server game Tu Luyện đang bảo trì nâng cấp đại cảnh giới, vui lòng quay lại sau!'}
              </p>

              {/* Live Maintenance Countdown Clock */}
              {maintSecondsLeft !== null && (
                <div className="rounded-2xl bg-[#f1ede2] border border-[#d4c8ae] p-4 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-[#a63d2d]">
                    ⏳ Thời Gian Bảo Trì Còn Lại
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    {[
                      { label: 'GIỜ', val: Math.floor(maintSecondsLeft / 3600) },
                      { label: 'PHÚT', val: Math.floor((maintSecondsLeft % 3600) / 60) },
                      { label: 'GIÂY', val: maintSecondsLeft % 60 }
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="w-20 py-2.5 rounded-xl bg-[#1a4d4c] text-[#faf7f0] shadow-inner border border-[#c4933b]/70"
                      >
                        <div className="text-2xl font-black tabular-nums leading-none">
                          {String(unit.val).padStart(2, '0')}
                        </div>
                        <div className="text-[9px] font-bold tracking-wider text-[#f4d792] mt-1">
                          {unit.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-1 flex flex-wrap justify-center gap-3">
                <Link
                  to="/stories"
                  className="px-5 py-2.5 rounded-xl bg-[#1a4d4c] hover:bg-[#133b3a] text-[#faf7f0] text-xs font-bold shadow"
                >
                  📖 Đọc Truyện Trong Lúc Chờ
                </Link>
                <Link
                  to="/movies"
                  className="px-5 py-2.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold"
                >
                  🎬 Xem Phim 3D
                </Link>
              </div>
            </div>
          </div>
        ) : (
        <>
        {/* Login Banner if guest */}
        {!user && (
          <div className="relative z-20 mx-4 sm:mx-6 mt-4 p-4 rounded-2xl bg-[#faf7f0]/95 border border-[#c4933b] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
            <div className="text-xs sm:text-sm text-[#1f2e3a]">
              <strong>Chào mừng Đạo Hữu đến với Thủy Mặc Tiên Đồ TEMV!</strong> Đăng nhập để lưu Luân Hồi, bái nhập Tông Môn và dùng Linh Thạch tu tiên.
            </div>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold shrink-0 cursor-pointer"
            >
              Đăng Nhập Ngay
            </button>
          </div>
        )}

        {/* ========== MANDATORY SECT SELECTION GATE FOR NEW PLAYERS ========== */}
        {user && !tm.sectId ? (
          <div className="relative flex-1 p-5 sm:p-8">
            <img
              src="/assets/thuymac/tong_mon_bg.jpg"
              alt="Chọn Tông Môn"
              className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
            />
            <div className="relative z-10 max-w-5xl mx-auto space-y-6">
              <div className="text-center space-y-2 bg-[#faf7f0]/94 backdrop-blur-md border border-[#c4933b] rounded-3xl p-6 shadow-xl">
                <span className="px-3 py-1 rounded-full bg-[#a63d2d] text-[#faf7f0] text-xs font-bold uppercase tracking-wider">
                  Nghi Thức Nhập Môn Bắt Buộc
                </span>
                <h1
                  className="text-3xl sm:text-5xl font-bold text-[#1f2e3a]"
                  style={{ fontFamily: "'Charm', cursive" }}
                >
                  Chọn Tông Môn Khởi Đầu Tiên Lộ
                </h1>
                <p className="text-xs sm:text-sm text-[#4a637d] max-w-2xl mx-auto">
                  Tài khoản mới chỉ được <strong>bái nhập Tông Môn duy nhất 1 lần</strong>. Hãy chọn kỹ 1 trong <strong>Lục Đại Tông Môn</strong> để lĩnh hội Tâm Pháp và bộ 4 Tuyệt Kỹ Trấn Tông gắn bó trọn đời!
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sects.map((sect) => (
                  <div
                    key={sect.id}
                    className="rounded-2xl bg-[#faf7f0]/95 backdrop-blur-md border-2 border-[#cfc4ab] hover:border-[#1a4d4c] p-5 flex flex-col justify-between shadow-lg transition"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-2xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                          {sect.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-[#e6efe9] text-[#1a4d4c] text-[10px] font-bold shrink-0">
                          {sect.tag}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-[#a63d2d]">{sect.level}</div>
                      <div className="p-2.5 rounded-xl bg-[#f1ede2] text-xs text-[#1a4d4c] font-semibold">
                        Tâm Pháp: {sect.manualName}
                      </div>
                      <p className="text-xs text-[#5e7180]">{sect.passiveText}</p>
                      <p className="text-[11px] italic text-[#4a637d]">&ldquo;{sect.quote}&rdquo;</p>
                    </div>
                    <button
                      onClick={() => callGameApi('/api/game/thuymac/sect/join', { sectId: sect.id })}
                      disabled={busy}
                      className="mt-4 w-full py-2.5 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold shadow cursor-pointer transition"
                    >
                      ✨ Bái Nhập {sect.name}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : simModeOpen ? (
          <div className="relative flex-1 p-4 sm:p-6 pb-28">
            <img
              src="/assets/thuymac/son_phong_bg.jpg"
              alt="bg"
              className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
            />
            <div className="relative z-10">
              <ThuyMacSimFlow
                user={user}
                tm={tm}
                talents={talents}
                busy={busy}
                onStartSim={(points, talentId) =>
                  callGameApi('/api/game/thuymac/sim/start', { points, talentId })
                }
                onChooseSim={(choiceId) =>
                  callGameApi('/api/game/thuymac/sim/choose', { choiceId })
                }
                onNextSim={() => callGameApi('/api/game/thuymac/sim/next', {})}
                onFinishSim={() =>
                  callGameApi('/api/game/thuymac/sim/finish', {}, () => {
                    confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
                    setSimModeOpen(false);
                  })
                }
                onClose={() => setSimModeOpen(false)}
              />
            </div>
          </div>
        ) : (
          <>
            {/* ========== 1. SƠN PHONG (PANORAMIC MOUNTAIN WORLD HUB) ========== */}
            {activeView === 'son_phong' && (
              <div className="relative flex-1 min-h-[640px] overflow-hidden flex flex-col justify-between p-4 sm:p-8 pb-28">
                <img
                  src="/assets/thuymac/son_phong_bg.jpg"
                  alt="Sơn Phong Thủy Mặc"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#f4f1ea]/20 via-transparent to-[#0f2424]/45 pointer-events-none" />

                {/* Top Calligraphy Scroll: Nhập Mộng Khai Mở Luân Hồi */}
                <motion.div
                  initial={{ opacity: 0, y: -14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative z-10 mx-auto mt-2 flex flex-col items-center"
                >
                  <div className="relative px-8 sm:px-14 py-5 rounded-xl bg-[#faf5e8]/92 backdrop-blur-sm border-y-4 border-x-8 border-[#3b2d22] shadow-2xl text-center">
                    <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#1a4d4c]">
                      Thủy Mặc Ngọc Bích • Phàm Nhân Lưu
                    </div>
                    <h1
                      className="text-3xl sm:text-5xl font-bold text-[#1f2e3a] leading-tight mt-0.5"
                      style={{ fontFamily: "'Charm', cursive" }}
                    >
                      Nhập Mộng • Khai Mở Luân Hồi
                    </h1>
                  </div>
                  <button
                    onClick={() => {
                      if (!requireLogin()) return;
                      setSimModeOpen(true);
                    }}
                    className="mt-3 px-7 py-2.5 rounded-lg bg-[#a63d2d] hover:bg-[#8c3123] text-[#faf7f0] font-bold text-sm shadow-xl border border-[#f2d6a2]/60 transition transform hover:scale-105 cursor-pointer"
                  >
                    {tm.simRun ? 'Tiếp Tục Mô Phỏng Đang Chơi →' : 'Bắt Đầu Mô Phỏng'}
                  </button>
                </motion.div>

                {/* Interactive Floating Mountain Medallions */}
                <div className="relative z-10 my-auto grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto w-full pt-8">
                  {[
                    {
                      label: 'Thiên Cơ (Kỳ Ngộ)',
                      sub: '5 Linh Thạch',
                      icon: Compass,
                      onClick: () => callGameApi('/api/game/thuymac/adventure')
                    },
                    {
                      label: 'Tụ Linh Trận',
                      sub: 'x3 Tu Vi • 10 💎',
                      icon: Flame,
                      onClick: () => callGameApi('/api/game/thuymac/train', { mode: 'array', durationMinutes: meditationDurationMinutes })
                    },
                    {
                      label: 'Luyện Đan Phòng',
                      sub: 'Luyện Đan & Phù',
                      icon: Pill,
                      onClick: () => {
                        setActiveView('hanh_trang');
                        setBagTab('luyen_dan');
                      }
                    },
                    {
                      label: 'Trận Đài (Boss)',
                      sub: 'Trảm Yêu Vương',
                      icon: Swords,
                      onClick: () => setActiveView('boss')
                    }
                  ].map((node, i) => {
                    const Icon = node.icon;
                    return (
                      <motion.button
                        key={node.label}
                        whileHover={{ y: -6, scale: 1.04 }}
                        onClick={node.onClick}
                        disabled={busy}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        style={{ marginTop: i % 2 === 1 ? '18px' : '0px' }}
                      >
                        <div className="w-16 h-16 rounded-full bg-[#faf6ec]/92 border-2 border-[#c4933b] shadow-xl flex items-center justify-center text-[#1a4d4c] group-hover:bg-[#1a4d4c] group-hover:text-[#f4e4bc] transition">
                          <Icon className="w-7 h-7" />
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#13292b]/82 backdrop-blur-sm text-[#faf7f0] text-xs font-bold shadow">
                          {node.label}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#faf6ec]/85 text-[#8f6310] font-bold">
                          {node.sub}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Active Kỳ Ngộ popup on Sơn Phong if triggered */}
                {tm.activeEvent && (
                  <div className="relative z-20 max-w-2xl mx-auto w-full rounded-2xl bg-[#faf7f0]/96 border-2 border-[#a63d2d] p-4 shadow-2xl">
                    <div className="text-xs font-bold text-[#a63d2d] uppercase">Kỳ Ngộ Thiên Cơ</div>
                    <h3 className="text-xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                      {tm.activeEvent.title}
                    </h3>
                    <p className="text-xs text-[#4a637d] mt-1">{tm.activeEvent.subtitle}</p>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(tm.activeEvent.choices || []).map((c) => (
                        <button
                          key={c.id}
                          onClick={() => callGameApi('/api/game/thuymac/resolve', { choiceId: c.id })}
                          disabled={busy}
                          className="p-2.5 rounded-xl bg-[#f1ede2] hover:bg-[#e5decb] border border-[#cfc4ab] text-left text-xs cursor-pointer"
                        >
                          <div className="font-bold text-[#1f2e3a]">{c.label}</div>
                          <div className="text-[11px] text-[#5e7180]">{c.hint}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ========== 2. NHÂN VẬT (CHARACTER PROFILE SHEET) ========== */}
            {activeView === 'nhan_vat' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28">
                <img
                  src="/assets/thuymac/son_phong_bg.jpg"
                  alt="bg"
                  className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                />
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  {/* Left Panel: Lục Đại Thuộc Tính + Nguyên Tố + Nền Tảng */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="rounded-2xl bg-[#faf7f0]/94 border border-[#cfc4ab] p-4 shadow-sm">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#1a4d4c] mb-3">
                        Lục Đại Thuộc Tính
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {[
                          { label: 'Sức Mạnh', val: 12 + (tm.stats?.canCot || 12) * 3 },
                          { label: 'Phòng Ngự', val: 10 + (tm.stats?.canCot || 12) * 2 },
                          { label: 'Huyết Khí', val: 120 + (tm.stats?.canCot || 12) * 14 },
                          { label: 'Thần Pháp', val: 11 + (tm.stats?.ngoTinh || 12) * 2 },
                          { label: 'Tinh Thần', val: 14 + (tm.stats?.tamCanh || 12) * 3 },
                          { label: 'Khí Vận', val: tm.stats?.khiVan || 12 }
                        ].map((s) => (
                          <div key={s.label} className="flex justify-between p-2 rounded-lg bg-[#f1ede2]">
                            <span className="text-[#5e7180]">{s.label}</span>
                            <strong className="text-[#1f2e3a]">{s.val}</strong>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#faf7f0]/94 border border-[#cfc4ab] p-4 shadow-sm">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#1a4d4c] mb-3">
                        Chỉ Số Nguyên Tố
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries({
                          Kim: tm.elements?.kim || 30,
                          Mộc: tm.elements?.moc || 10,
                          Thủy: tm.elements?.thuy || 10,
                          Hỏa: tm.elements?.hoa || 10,
                          Thổ: tm.elements?.tho || 10,
                          Băng: tm.elements?.bang || 5,
                          Lôi: tm.elements?.loi || 15,
                          Phong: tm.elements?.phong || 30
                        }).map(([el, val]) => (
                          <div key={el} className="flex justify-between px-2.5 py-1.5 rounded-lg bg-[#f1ede2]">
                            <span className="text-[#4a637d]">{el}</span>
                            <strong className="text-[#1f2e3a]">{val}</strong>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#faf7f0]/94 border border-[#cfc4ab] p-4 shadow-sm">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#1a4d4c] mb-3">
                        Thuộc Tính Nền Tảng &amp; Thành Tích
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 rounded-xl bg-[#f1ede2]">
                          <span className="text-[10px] text-[#5e7180] block">CĂN CỐT</span>
                          <strong className="text-base text-[#1f2e3a]">{tm.stats?.canCot || 12}</strong>
                        </div>
                        <div className="p-2 rounded-xl bg-[#f1ede2]">
                          <span className="text-[10px] text-[#5e7180] block">NGỘ TÍNH</span>
                          <strong className="text-base text-[#1f2e3a]">{tm.stats?.ngoTinh || 12}</strong>
                        </div>
                        <div className="p-2 rounded-xl bg-[#f1ede2]">
                          <span className="text-[10px] text-[#5e7180] block">KHÍ VẬN</span>
                          <strong className="text-base text-[#1f2e3a]">{tm.stats?.khiVan || 12}</strong>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between text-xs text-[#4a637d]">
                        <span>Tông Môn: <strong className="text-[#1f2e3a]">{currentSect?.name || 'Tán Tu'}</strong></span>
                        <span>Luân Hồi: <strong className="text-[#a63d2d]">{tm.reincarnations || 0} kiếp</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Center Panel: Lively Animated Standing Cultivator Portrait */}
                  <div className="lg:col-span-5 flex flex-col items-center justify-between rounded-2xl bg-[#faf7f0]/88 backdrop-blur-sm border border-[#cfc4ab] p-6 shadow-sm">
                    <div className="text-center">
                      <span className="px-3 py-1 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold">
                        {tm.spiritRoot}
                      </span>
                    </div>
                    <div className="relative my-3 w-72 h-72 flex items-center justify-center">
                      <SectFootAura sectId={tm.sectId || 'lac_van_tong'} size={250} />
                      <EquippedWingsOverlay wingId={user?.equippedWings} />
                      <EquippedTailOverlay tailId={user?.equippedTail} />
                      <AnimatedSkinAura
                        skinId={user?.equippedSkin || 'skin_default'}
                        pose="stand"
                        fallbackImage={currentSkin.image}
                        heightClass="h-[260px]"
                        showAura={false}
                        showHairWind={false}
                      />
                      <EquippedWeaponOverlay weaponId={user?.equippedWeapon} />
                      <RoamingSpiritPet petId={user?.equippedPet} />
                    </div>
                    <div className="w-full max-w-sm space-y-2.5">
                      <div className="text-center font-bold text-sm text-[#1f2e3a]">
                        Tu Sĩ • {currentRealm.name} • {realmProgress.stageName} {realmProgress.star} sao • Thọ Nguyên {tm.age}/{tm.maxAge} năm
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#1a4d4c] mb-1">
                          <span>Khí Huyết Bản Nguyên</span>
                          <span>{120 + (tm.stats?.canCot || 12) * 14} / {120 + (tm.stats?.canCot || 12) * 14}</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#dfd8c7] overflow-hidden">
                          <div className="h-full w-full bg-gradient-to-r from-[#1a4d4c] to-[#3f8a7d]" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#2f6f5e] mb-1">
                          <span>Tu Vi Đột Phá</span>
                          <span>{expPct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#dfd8c7] overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-[#2f6f5e] to-[#c4933b]" style={{ width: `${expPct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Panel: Lực Chiến, Hướng Tu Luyện, Đạo Thể, Tẩy Tủy */}
                  <div className="lg:col-span-3 space-y-4">
                    <div className="rounded-2xl bg-[#faf7f0]/94 border border-[#cfc4ab] p-4 text-center shadow-sm">
                      <span className="text-xs font-bold text-[#5e7180] uppercase">Lực Chiến</span>
                      <div className="text-3xl font-bold text-[#a63d2d] mt-1">
                        {(user?.combatPower || 100).toLocaleString('vi-VN')}
                      </div>
                    </div>

                    <button
                      onClick={cyclePath}
                      disabled={busy}
                      className="w-full rounded-2xl bg-[#faf7f0]/94 hover:bg-[#efe9da] border border-[#cfc4ab] p-4 text-left shadow-sm transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-[#5e7180]">
                        <span>HƯỚNG TU LUYỆN</span>
                        <RefreshCw className="w-3.5 h-3.5 text-[#1a4d4c]" />
                      </div>
                      <div className="font-bold text-sm text-[#1a4d4c] mt-1">{tm.path}</div>
                      <div className="text-[11px] text-[#6d7f88] mt-0.5">Bấm để đổi phái tu luyện</div>
                    </button>

                    <div className="rounded-2xl bg-[#faf7f0]/94 border border-[#cfc4ab] p-4 shadow-sm">
                      <div className="text-xs font-bold text-[#5e7180]">ĐẠO THỂ HIỆN TẠI</div>
                      <div className="font-bold text-sm text-[#8f6310] mt-1">
                        {currentTalent ? currentTalent.name : 'Chưa Giác Ngộ (Vào Mô Phỏng)'}
                      </div>
                    </div>

                    <button
                      onClick={() => callGameApi('/api/game/thuymac/upgrade', { action: 'tay_tuy' })}
                      disabled={busy || linhThach < 20}
                      className="w-full py-3 rounded-2xl bg-[#1a4d4c] hover:bg-[#133b3a] disabled:opacity-45 text-[#faf7f0] text-xs font-bold shadow cursor-pointer"
                    >
                      ✨ Tẩy Tủy Dịch Cốt (20 Linh Thạch)
                    </button>
                    <button
                      onClick={() => {
                        setActiveView('hanh_trang');
                        setBagTab('skin');
                      }}
                      className="w-full py-2.5 rounded-2xl bg-[#faf7f0] hover:bg-[#eae5d8] border border-[#cfc4ab] text-[#1f2e3a] text-xs font-bold cursor-pointer"
                    >
                      👘 Đổi Pháp Y (Kho Skin 2D)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ========== 3. TÔNG MÔN (SECT MAP & DIRECTORY) ========== */}
            {activeView === 'tong_mon' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28 space-y-6">
                {/* Panoramic Sect Map */}
                <div className="relative rounded-2xl overflow-hidden border border-[#c4b89d] h-64 sm:h-80 shadow-lg">
                  <img
                    src="/assets/thuymac/tong_mon_bg.jpg"
                    alt="Tông Môn Thủy Mặc"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#102426]/75 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 px-4 py-2 rounded-xl bg-[#faf7f0]/92 backdrop-blur-sm border border-[#c4933b]">
                    <div className="text-[10px] font-bold uppercase text-[#1a4d4c]">Địa Phận Tông Môn</div>
                    <div className="font-bold text-lg text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                      {currentSect ? currentSect.name : 'Chưa Bái Nhập Tông Môn'}
                    </div>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => callGameApi('/api/game/checkin')}
                      className="px-3.5 py-2 rounded-xl bg-[#faf7f0]/92 hover:bg-[#1a4d4c] hover:text-[#faf7f0] text-xs font-bold shadow cursor-pointer transition"
                    >
                      🏛️ Điểm Danh Đại Điện
                    </button>
                    <button
                      onClick={() => {
                        setActiveView('hanh_trang');
                        setBagTab('cong_phap');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#faf7f0]/92 hover:bg-[#1a4d4c] hover:text-[#faf7f0] text-xs font-bold shadow cursor-pointer transition"
                    >
                      📚 Tàng Kinh Các
                    </button>
                    <button
                      onClick={() => setActiveView('boss')}
                      className="px-3.5 py-2 rounded-xl bg-[#a63d2d]/95 hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold shadow cursor-pointer transition"
                    >
                      ⚔️ Tranh Bá Đài
                    </button>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap gap-2">
                  {['all', 'Kiếm Tông', 'Đan Tông', 'Ma Tông', 'Tiên Cung', 'Chính Đạo', 'Băng Tông'].map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setSectFilter(tag)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        sectFilter === tag
                          ? 'bg-[#1a4d4c] text-[#faf7f0] border-[#1a4d4c]'
                          : 'bg-[#faf7f0] text-[#4a637d] border-[#cfc4ab] hover:bg-[#eae5d8]'
                      }`}
                    >
                      {tag === 'all' ? 'Tất Cả Môn Phái' : tag}
                    </button>
                  ))}
                </div>

                {/* Sect Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sects
                    .filter((s) => sectFilter === 'all' || s.tag === sectFilter)
                    .map((sect) => {
                      const joined = tm.sectId === sect.id;
                      return (
                        <div
                          key={sect.id}
                          className={`rounded-2xl border p-5 flex flex-col justify-between shadow-sm ${
                            joined ? 'bg-[#edf5f3] border-[#1a4d4c]' : 'bg-[#faf7f0] border-[#cfc4ab]'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                                {sect.name}
                              </h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#e6efe9] text-[#1a4d4c] text-[11px] font-bold">
                                {sect.tag} • {sect.alignment}
                              </span>
                            </div>
                            <div className="text-xs text-[#5e7180]">
                              Chưởng Môn: <strong className="text-[#1f2e3a]">{sect.leader}</strong> • {sect.members}
                            </div>
                            <div className="p-3 rounded-xl bg-[#f1ede2] text-xs text-[#1a4d4c] font-semibold">
                              Chỉ Số Gia Trì: {sect.passiveText}
                            </div>
                            <div className="p-3 rounded-xl bg-[#f7f4ec] border border-[#e0d8c5] text-xs">
                              <span className="text-[10px] font-bold uppercase text-[#8f6310]">Trấn Tông Công Pháp</span>
                              <div className="font-bold text-[#1f2e3a] mt-0.5">{sect.manualName}</div>
                              <p className="italic text-[#5e7180] mt-1">&ldquo;{sect.quote}&rdquo;</p>
                            </div>
                          </div>
                          <button
                            onClick={() => callGameApi('/api/game/thuymac/sect/join', { sectId: sect.id })}
                            disabled={busy || Boolean(tm.sectId)}
                            className={`mt-4 w-full py-2.5 rounded-xl text-xs font-bold transition ${
                              joined
                                ? 'bg-[#1a4d4c]/15 text-[#1a4d4c] cursor-default'
                                : tm.sectId
                                ? 'bg-[#e4dfd0] text-[#7c888f] cursor-not-allowed'
                                : 'bg-[#1f3a52] hover:bg-[#162b3d] text-[#faf7f0] cursor-pointer'
                            }`}
                          >
                            {joined
                              ? '✓ Môn Phái Đã Bái Nhập (Cố Định)'
                              : tm.sectId
                              ? '🔒 Chỉ Được Bái Tông 1 Lần Khi Tạo TK Mới'
                              : `→ Bái Nhập Tiên Môn (${sect.name})`}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* ========== 4. TU LUYỆN (FULL-BLEED GOLDEN LOTUS + DRIFTING CLOUDS + FLOWING HAIR) ========== */}
            {activeView === 'tu_luyen' && (
              <div className="relative flex-1 min-h-[640px] overflow-hidden flex flex-col justify-between">
                {/* FULL-BLEED PANORAMIC BACKGROUND */}
                <img
                  src={
                    meditateBgMode === 'lotus'
                      ? '/assets/thuymac/meditation_stage.jpg'
                      : '/assets/thuymac/son_phong_bg.jpg'
                  }
                  alt="Hào Quang Sen"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />

                {/* Drifting Ink-Wash Clouds (Mây Trôi Mượt) */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  <motion.div
                    initial={{ x: '-35%' }}
                    animate={{ x: '115%' }}
                    transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                    className="absolute top-[10%] left-0 w-[440px] h-24 rounded-full bg-gradient-to-r from-transparent via-[#faf7f0]/65 to-transparent blur-2xl"
                  />
                  <motion.div
                    initial={{ x: '110%' }}
                    animate={{ x: '-40%' }}
                    transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
                    className="absolute top-[28%] left-0 w-[560px] h-28 rounded-full bg-gradient-to-r from-transparent via-[#f6f1e4]/55 to-transparent blur-3xl"
                  />
                  <motion.div
                    initial={{ x: '-25%' }}
                    animate={{ x: '120%' }}
                    transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                    className="absolute top-[48%] left-0 w-[480px] h-24 rounded-full bg-gradient-to-r from-transparent via-[#fff8e7]/60 to-transparent blur-2xl"
                  />
                  {/* Golden Spirit Wind Petals / Dust */}
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <motion.span
                      key={idx}
                      initial={{ x: -30, y: 80 + idx * 55, opacity: 0 }}
                      animate={{
                        x: ['0vw', '85vw'],
                        y: [80 + idx * 55, 50 + idx * 45, 95 + idx * 50],
                        opacity: [0, 0.85, 0]
                      }}
                      transition={{
                        duration: 9 + idx * 1.8,
                        delay: idx * 1.3,
                        repeat: Infinity,
                        ease: 'easeInOut'
                      }}
                      className="absolute left-0 w-2 h-2 rounded-full bg-amber-200/90 shadow-[0_0_10px_#fde047]"
                    />
                  ))}
                </div>

                {/* Soft bottom mist fade so controls stay crystal-clear over full-bleed art */}
                <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#f4f1ea]/92 via-[#f4f1ea]/60 to-transparent pointer-events-none" />

                {/* Top Controls Row */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pt-4">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'canh_gioi', label: 'Cảnh Giới Tu Vi' },
                      { id: 'dao_lich', label: 'Lịch Sử Đạo Lịch' }
                    ].map((st) => (
                      <button
                        key={st.id}
                        onClick={() => setTuLuyenSubTab(st.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer backdrop-blur-md ${
                          tuLuyenSubTab === st.id
                            ? 'bg-[#1f3a52]/95 text-[#faf7f0] shadow'
                            : 'bg-[#faf7f0]/88 text-[#4a637d] border border-[#cfc4ab]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {tuLuyenSubTab === 'canh_gioi' && (
                    <div className="flex rounded-xl overflow-hidden border border-[#cfc4ab] bg-[#faf7f0]/90 backdrop-blur-md text-xs font-bold shadow">
                      <button
                        onClick={() => setMeditateBgMode('lotus')}
                        className={`px-3 py-1.5 cursor-pointer ${
                          meditateBgMode === 'lotus' ? 'bg-[#1f3a52] text-[#faf7f0]' : 'text-[#4a637d]'
                        }`}
                      >
                        Hào Quang Sen
                      </button>
                      <button
                        onClick={() => setMeditateBgMode('cloud')}
                        className={`px-3 py-1.5 cursor-pointer ${
                          meditateBgMode === 'cloud' ? 'bg-[#1f3a52] text-[#faf7f0]' : 'text-[#4a637d]'
                        }`}
                      >
                        Vân Mây
                      </button>
                    </div>
                  )}
                </div>

                {tuLuyenSubTab === 'canh_gioi' ? (
                  <>
                    {/* Center: Rotating Golden Lotus Mandala Halo + Equipped Skin Sitting Cultivator */}
                    <div className="relative z-10 flex-1 flex items-center justify-center py-6">
                      {meditateBgMode === 'lotus' && (
                        <motion.svg
                          viewBox="0 0 360 360"
                          animate={{ rotate: [0, 360] }}
                          transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
                          className="absolute w-[340px] h-[340px] sm:w-[410px] sm:h-[410px] pointer-events-none opacity-85"
                        >
                          <defs>
                            <radialGradient id="lotusWheelGlow" cx="50%" cy="50%" r="50%">
                              <stop offset="40%" stopColor="#fef08a" stopOpacity="0.22" />
                              <stop offset="82%" stopColor="#d97706" stopOpacity="0.18" />
                              <stop offset="100%" stopColor="#b45309" stopOpacity="0" />
                            </radialGradient>
                          </defs>
                          <circle cx="180" cy="180" r="168" fill="url(#lotusWheelGlow)" />
                          <circle cx="180" cy="180" r="132" fill="none" stroke="#d4a038" strokeWidth="2.2" strokeDasharray="8 6" />
                          <circle cx="180" cy="180" r="110" fill="none" stroke="#eab308" strokeWidth="1.6" />
                          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                            <g key={deg} transform={`rotate(${deg} 180 180)`}>
                              <path
                                d="M180 14 C194 42 202 68 180 94 C158 68 166 42 180 14 Z"
                                fill="rgba(250, 204, 21, 0.14)"
                                stroke="#ca8a04"
                                strokeWidth="1.6"
                              />
                              <path
                                d="M180 34 C188 52 192 68 180 84 C168 68 172 52 180 34 Z"
                                fill="none"
                                stroke="#fef08a"
                                strokeWidth="1.1"
                              />
                            </g>
                          ))}
                        </motion.svg>
                      )}
                      <div className="relative z-10 translate-y-2">
                        <SectFootAura sectId={tm.sectId || 'lac_van_tong'} size={245} />
                        <EquippedWingsOverlay wingId={user?.equippedWings} scale={0.9} />
                        <EquippedTailOverlay tailId={user?.equippedTail} />
                        <AnimatedSkinAura
                          skinId={user?.equippedSkin || 'skin_default'}
                          pose="sit"
                          fallbackImage={currentSkin.image}
                          heightClass="h-[215px] sm:h-[255px]"
                        />
                        <EquippedWeaponOverlay weaponId={user?.equippedWeapon} />
                        <RoamingSpiritPet petId={user?.equippedPet} />
                      </div>
                    </div>

                    {/* Bottom Realm Bar + Orbs over Full-Bleed Mist */}
                    <div className="relative z-10 px-4 sm:px-6 pb-6 text-center space-y-4">
                      <div>
                        <h2
                          className="text-3xl sm:text-4xl font-bold text-[#1f2e3a] drop-shadow-[0_1px_4px_rgba(255,255,255,0.9)]"
                          style={{ fontFamily: "'Charm', cursive" }}
                        >
                          {currentRealm.name}
                        </h2>
                        <p className="text-sm font-bold text-[#1a4d4c] mt-1">
                          {realmProgress.stageName} • {realmProgress.star} sao
                        </p>
                        <div className="max-w-md mx-auto mt-2.5">
                          <div className="h-4 rounded-full bg-[#e0d9c8]/95 border border-[#c8bfaa] overflow-hidden relative shadow-sm">
                            <div
                              className="h-full bg-gradient-to-r from-[#1a4d4c] via-[#2f8074] to-[#c4933b] transition-all duration-500"
                              style={{ width: `${expPct}%` }}
                            />
                            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#1f2e3a]">
                              Linh Lực: {(user?.exp || 0).toLocaleString('vi-VN')} /{' '}
                              {nextRealm && !realmProgress.isPeak ? nextSubrealmExp.toLocaleString('vi-VN') : 'MAX'}
                            </span>
                          </div>
                          {nextRealm && (
                            <p className="text-xs text-[#3b4e5a] font-medium mt-1.5">
                              {realmProgress.isPeak ? (
                                <>Độ kiếp lên <strong>{nextRealm.name}</strong> cần {reqItems.linhThach || 0} Linh Thạch, {reqItems.danDuoc || 0} Đan Dược
                                  {reqItems.doKiepPhu ? `, ${reqItems.doKiepPhu} Độ Kiếp Phù` : ''}.</>
                              ) : (
                                <>Tiểu cảnh giới kế tiếp: <strong>{realmProgress.nextStageName} {realmProgress.nextStar} sao</strong>. Đủ Linh Lực để đột phá.</>
                              )}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="max-w-2xl mx-auto rounded-2xl bg-[#faf7f0]/95 border border-[#cfc4ab] p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <span className="text-xs font-bold text-[#1f2e3a]">Thời gian bế quan:</span>
                          {[10, 15, 50, 60].map((minutes) => (
                            <button
                              key={minutes}
                              type="button"
                              disabled={busy || Boolean(meditationSession)}
                              onClick={() => setMeditationDurationMinutes(minutes)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border disabled:opacity-45 ${
                                meditationDurationMinutes === minutes
                                  ? 'bg-[#1a4d4c] text-white border-[#1a4d4c]'
                                  : 'bg-white text-[#1f2e3a] border-[#cfc4ab]'
                              }`}
                            >
                              {minutes === 60 ? '1 giờ' : `${minutes} phút`}
                            </button>
                          ))}
                        </div>
                        {meditationSession && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-bold text-[#1a4d4c]">
                              <span>Đang bế quan trực tuyến</span>
                              <span>Còn {formatCountdown(meditationRemaining)}</span>
                            </div>
                            <div className="h-2 rounded-full bg-[#dfd8c7] overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#1a4d4c] to-[#c4933b] transition-all"
                                style={{ width: `${Math.min(100, (meditationElapsed / meditationSession.durationSeconds) * 100)}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-[#5e7180] text-center">Bế quan chỉ tiến triển khi ứng dụng đang kết nối.</p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                        <button
                          onClick={() => callGameApi('/api/game/use-pill')}
                          disabled={busy || danDuoc <= 0}
                          className="px-4 py-2.5 rounded-xl bg-[#4a5d66]/95 hover:bg-[#384850] disabled:opacity-45 text-[#faf7f0] text-xs font-bold shadow-md cursor-pointer"
                        >
                          Cắn Đan Dược ({danDuoc})
                        </button>

                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          onClick={() => callGameApi('/api/game/thuymac/train', { mode: 'normal', durationMinutes: meditationDurationMinutes })}
                          disabled={busy || Boolean(meditationSession)}
                          className="w-28 h-28 rounded-full bg-gradient-to-b from-[#faf7f0] to-[#dfd9c7] border-4 border-[#1a4d4c] shadow-xl flex flex-col items-center justify-center hover:border-[#c4933b] transition cursor-pointer"
                        >
                          <span className="text-xs font-bold text-[#1a4d4c]">{meditationSession ? 'Đang Bế Quan' : 'Bế Quan'}</span>
                          <span className="text-[11px] text-[#5e7180]">{meditationSession ? `Còn ${formatCountdown(meditationRemaining)}` : `${meditationDurationMinutes === 60 ? '1 giờ' : `${meditationDurationMinutes} phút`}`}</span>
                          <span className="text-[10px] font-bold text-[#2f6f5e] mt-0.5">{meditationSession ? 'Chờ hoàn tất' : 'Chỉ tính khi online'}</span>
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          onClick={() => callGameApi('/api/game/thuymac/train', { mode: 'array', durationMinutes: meditationDurationMinutes })}
                          disabled={busy || linhThach < 10 || Boolean(meditationSession)}
                          className="w-28 h-28 rounded-full bg-gradient-to-b from-[#fdf6e2] to-[#ead8ad] border-4 border-[#c4933b] shadow-xl flex flex-col items-center justify-center disabled:opacity-45 cursor-pointer"
                        >
                          <span className="text-xs font-bold text-[#8f6310]">Tụ Linh Trận</span>
                          <span className="text-[11px] text-[#5e420b]">x3 Tu Vi • {meditationDurationMinutes === 60 ? '1 giờ' : `${meditationDurationMinutes} phút`}</span>
                          <span className="text-[10px] font-bold text-[#a63d2d] mt-0.5">10 Linh Thạch</span>
                        </motion.button>

                        <button
                          onClick={handleBreakthrough}
                          disabled={busy || !canBreakthrough}
                          className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition cursor-pointer ${
                            canBreakthrough
                              ? 'bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] animate-pulse'
                              : 'bg-[#d5cfc0]/95 text-[#78848c] cursor-not-allowed'
                          }`}
                        >
                          {realmProgress.isPeak ? '⚡ Độ Kiếp Phi Thăng' : `✨ Đột phá ${realmProgress.nextStageName} ${realmProgress.nextStar} sao`}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="relative z-10 m-4 sm:m-6 rounded-2xl bg-[#faf7f0]/95 backdrop-blur-md border border-[#cfc4ab] p-5 space-y-2.5 max-h-[460px] overflow-y-auto">
                    {(tm.logs || []).length === 0 ? (
                      <p className="text-xs text-[#687885] text-center py-8">Chưa có ghi chép tu luyện nào.</p>
                    ) : (
                      (tm.logs || []).map((l) => (
                        <div key={l.id} className="p-3 rounded-xl bg-[#f4f1ea] border border-[#e0d9c8] text-xs">
                          <span className="px-2 py-0.5 rounded bg-[#1a4d4c] text-[#faf7f0] font-bold mr-2">
                            Năm {l.year}
                          </span>
                          {l.text}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ========== 5. HÀNH TRANG (TREASURY, ALCHEMY, MANUALS, SKINS) ========== */}
            {activeView === 'hanh_trang' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28 space-y-5">
                <div className="rounded-2xl bg-[#1a4d4c] text-[#faf7f0] p-4 flex flex-wrap items-center justify-between gap-3 shadow">
                  <div>
                    <h2 className="text-2xl font-bold" style={{ fontFamily: "'Charm', cursive" }}>
                      Thanh Vân Phong • Tàng Bảo &amp; Hành Trang
                    </h2>
                    <p className="text-xs text-[#d6e6e3]">
                      Luyện đan, chế phù, lĩnh ngộ công pháp và trang bị Pháp Y 2D bằng Linh Thạch.
                    </p>
                  </div>
                  <div className="flex gap-3 text-xs font-bold">
                    <span className="inline-flex items-center gap-1"><img src="/assets/thuymac/items/linh_thach.png" alt="LT" className="w-4 h-4 object-contain" /> {linhThach.toLocaleString('vi-VN')}</span>
                    <span className="inline-flex items-center gap-1"><img src="/assets/thuymac/items/dan_duoc.png" alt="Đan" className="w-4 h-4 object-contain" /> {danDuoc} Đan</span>
                    <span className="inline-flex items-center gap-1"><img src="/assets/thuymac/items/do_kiep_phu.png" alt="Phù" className="w-4 h-4 object-contain" /> {doKiepPhu} Phù</span>
                  </div>
                </div>

                {/* Bag Category Tabs */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'dan_duoc', label: 'Đan Dược & Vật Phẩm' },
                    { id: 'luyen_dan', label: 'Luyện Đan & Chế Phù' },
                    { id: 'cong_phap', label: 'Tàng Kinh Các (Công Pháp)' },
                    { id: 'skin', label: 'Pháp Y (Skin 2D)' },
                    { id: 'khung_avatar', label: '🔥 Shop Khung Avatar' },
                    { id: 'skin_ban', label: '🃏 Shop Skin Bàn Bài' },
                    { id: 'skin_bai', label: '🎴 Shop Skin Bộ Bài' },
                    { id: 'trang_bi_3d', label: '🪽 Cánh, Đuôi, Vũ Khí & Pet' },
                    { id: 'chieu_thuc', label: '📖 Học Chiêu / Ngoại Tông' }
                  ].map((bt) => (
                    <button
                      key={bt.id}
                      onClick={() => setBagTab(bt.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        bagTab === bt.id
                          ? 'bg-[#1f3a52] text-[#faf7f0] border-[#1f3a52]'
                          : 'bg-[#faf7f0] text-[#4a637d] border-[#cfc4ab]'
                      }`}
                    >
                      {bt.label}
                    </button>
                  ))}
                </div>

                {bagTab === 'dan_duoc' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-[#faf7f0] border border-[#cfc4ab] p-5 space-y-2">
                      <div className="font-bold text-base text-[#1a4d4c] flex items-center gap-2"><img src="/assets/thuymac/items/linh_thach.png" alt="Linh Thạch" className="w-7 h-7 object-contain" /> Linh Thạch ({linhThach.toLocaleString('vi-VN')})</div>
                      <p className="text-xs text-[#5e7180]">Tiền tệ linh khí tối cao của TEMV, dùng cho Tụ Linh Trận, Luyện Đan, Công Pháp &amp; Mô Phỏng.</p>
                    </div>
                    <div className="rounded-2xl bg-[#faf7f0] border border-[#cfc4ab] p-5 space-y-3">
                      <div className="font-bold text-base text-[#2f6f5e] flex items-center gap-2"><img src="/assets/thuymac/items/dan_duoc.png" alt="Tụ Khí Đan" className="w-7 h-7 object-contain" /> Tụ Khí Đan ({danDuoc} viên)</div>
                      <p className="text-xs text-[#5e7180]">Phục dụng lập tức gia tăng lượng lớn Tu Vi hoặc tích trữ để Độ Kiếp.</p>
                      <button
                        onClick={() => callGameApi('/api/game/use-pill')}
                        disabled={busy || danDuoc <= 0}
                        className="w-full py-2 rounded-xl bg-[#2f6f5e] text-[#faf7f0] text-xs font-bold disabled:opacity-45 cursor-pointer"
                      >
                        Phục Dụng Ngay
                      </button>
                    </div>
                    <div className="rounded-2xl bg-[#faf7f0] border border-[#cfc4ab] p-5 space-y-2">
                      <div className="font-bold text-base text-[#a63d2d] flex items-center gap-2"><img src="/assets/thuymac/items/do_kiep_phu.png" alt="Độ Kiếp Phù" className="w-7 h-7 object-contain" /> Độ Kiếp Phù ({doKiepPhu} lá)</div>
                      <p className="text-xs text-[#5e7180]">Bùa hộ thân thượng cổ giúp chống đỡ Thiên Lôi khi đột phá đại cảnh giới.</p>
                    </div>
                  </div>
                )}

                {bagTab === 'luyen_dan' && (
                  <div className="space-y-5">
                    <HerbAlchemyStudio
                      user={user}
                      onRefresh={refreshContent}
                      onToast={(msg) => showToast(msg)}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        { action: 'tay_tuy', icon: '/assets/thuymac/items/tay_tuy_dan.png', title: 'Tẩy Tủy Dịch Cốt', cost: 20, desc: '+2 Căn Cốt, +2 Ngộ Tính, +1 Khí Vận, +2 Tâm Cảnh.' },
                        { action: 'craft_dan', icon: '/assets/thuymac/items/dan_duoc.png', title: 'Luyện Tụ Khí Đan', cost: 30, desc: 'Thu hoạch +1~2 Đan Dược theo Ngộ Tính.' },
                        { action: 'extend_life', icon: '/assets/thuymac/items/tho_nguyen_dan.png', title: 'Thọ Nguyên Đan', cost: 40, desc: 'Tăng giới hạn Thọ Nguyên thêm +30 năm.' },
                        { action: 'craft_phu', icon: '/assets/thuymac/items/do_kiep_phu.png', title: 'Vẽ Độ Kiếp Phù', cost: 60, desc: 'Chế tạo +1 Độ Kiếp Phù hộ thân độ kiếp.' }
                      ].map((it) => (
                        <div key={it.action} className="rounded-2xl bg-[#faf7f0] border border-[#cfc4ab] p-4 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <img src={it.icon} alt={it.title} className="w-10 h-10 object-contain drop-shadow" />
                              <div className="font-bold text-sm text-[#1f2e3a]">{it.title}</div>
                            </div>
                            <p className="text-xs text-[#5e7180] mt-1.5">{it.desc}</p>
                          </div>
                          <button
                            onClick={() => callGameApi('/api/game/thuymac/upgrade', { action: it.action })}
                            disabled={busy || linhThach < it.cost}
                            className="mt-4 w-full py-2 rounded-xl bg-[#1a4d4c] hover:bg-[#133b3a] disabled:opacity-45 text-[#faf7f0] text-xs font-bold cursor-pointer"
                          >
                            Chế Tạo • {it.cost} Linh Thạch
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {bagTab === 'cong_phap' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {techniques.map((tech) => {
                      const learned = (tm.techniques || []).includes(tech.id);
                      return (
                        <div
                          key={tech.id}
                          className={`rounded-2xl border p-4 flex flex-col justify-between ${
                            learned ? 'bg-[#edf5f3] border-[#1a4d4c]' : 'bg-[#faf7f0] border-[#cfc4ab]'
                          }`}
                        >
                          <div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#eae5d8] text-[#4a637d]">
                              {tech.tier}
                            </span>
                            <h3 className="text-2xl font-bold text-[#1f2e3a] mt-1" style={{ fontFamily: "'Charm', cursive" }}>
                              {tech.name}
                            </h3>
                            <p className="text-xs text-[#5e7180] mt-1">{tech.desc}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold text-[#1a4d4c]">
                              <span>+{tech.expBonusPct}% Tu Vi</span> • <span>+{tech.bonusPower} Lực Chiến</span>
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              callGameApi('/api/game/thuymac/upgrade', { action: 'learn_technique', techniqueId: tech.id }, () =>
                                confetti({ particleCount: 45, spread: 60 })
                              )
                            }
                            disabled={busy || learned || linhThach < tech.cost}
                            className={`mt-4 w-full py-2 rounded-xl text-xs font-bold cursor-pointer ${
                              learned
                                ? 'bg-[#1a4d4c]/15 text-[#1a4d4c]'
                                : 'bg-[#a63d2d] hover:bg-[#8d3224] disabled:opacity-45 text-[#faf7f0]'
                            }`}
                          >
                            {learned ? '✓ Đã Lĩnh Ngộ' : `Lĩnh Ngộ • ${tech.cost} Linh Thạch`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {bagTab === 'skin' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {skins.map((skin) => {
                      const owned = (user?.ownedSkins || ['skin_default']).includes(skin.id);
                      const equipped = (user?.equippedSkin || 'skin_default') === skin.id;
                      const priceLT = Number(skin.priceLinhThach ?? skin.price ?? 0);
                      return (
                        <div key={skin.id} className="rounded-2xl overflow-hidden bg-[#faf7f0] border border-[#cfc4ab] flex flex-col justify-between shadow-sm">
                          <div>
                            <div className="h-48 bg-gradient-to-b from-[#eae5d8] to-[#f4f1ea] relative overflow-hidden flex items-center justify-center p-2">
                              <img
                                src={getSkinAsset(skin.id, 'sit', skin.image || '/assets/skins/standing_default.jpg')}
                                alt={skin.name}
                                className="max-h-full w-auto object-contain drop-shadow"
                              />
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-500/95 text-[#1f2e3a] text-[10px] font-extrabold shadow">
                                {priceLT === 0 ? 'Miễn Phí' : `💎 ${priceLT.toLocaleString('vi-VN')} LT`}
                              </span>
                              <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#1a4d4c]/90 text-[#faf7f0] text-[10px] font-bold">
                                +{skin.bonusPower || 0} Lực
                              </span>
                            </div>
                            <div className="p-3 space-y-1">
                              <div className="font-bold text-sm text-[#1f2e3a]">{skin.name}</div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-[#5e7180] font-semibold">{skin.rarity || skin.tag || 'Pháp Y'}</span>
                                <span className="font-bold text-[#a63d2d]">
                                  {priceLT === 0 ? 'Tặng Tân Thủ' : `${priceLT.toLocaleString('vi-VN')} Linh Thạch`}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="px-3 pb-3">
                            {equipped ? (
                              <div className="w-full py-2 rounded-xl bg-[#1a4d4c]/15 text-[#1a4d4c] text-xs font-bold text-center">
                                ✓ Đang Mặc
                              </div>
                            ) : owned ? (
                              <button
                                onClick={() => callGameApi('/api/game/skins/equip', { skinId: skin.id })}
                                className="w-full py-2 rounded-xl bg-[#1f3a52] text-[#faf7f0] text-xs font-bold cursor-pointer"
                              >
                                Trang Bị
                              </button>
                            ) : (
                              <button
                                onClick={() => callGameApi('/api/game/skins/buy', { skinId: skin.id })}
                                disabled={busy || linhThach < priceLT}
                                className="w-full py-2 rounded-xl bg-[#a63d2d] disabled:opacity-45 text-[#faf7f0] text-xs font-bold cursor-pointer"
                              >
                                Mua • {priceLT.toLocaleString('vi-VN')} Linh Thạch
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {bagTab === 'khung_avatar' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4a637d]">
                      <span>Chọn mua &amp; trang bị <strong>Khung Avatar Đặc Biệt</strong> có hiệu ứng chuyển động (hiển thị khắp web, sòng bài và Ma Sói!).</span>
                      {user?.equippedFrame && (
                        <button onClick={() => callGameApi('/api/game/cosmetics/equip', { category: 'frame', itemId: null })} className="px-3 py-1 rounded-xl bg-[#eae5d8] text-[#1f2e3a] font-bold cursor-pointer">
                          Tháo Khung Hiện Tại
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {avatarFrames.map((fr) => {
                        const owned = (user?.ownedFrames || []).includes(fr.id);
                        const equipped = user?.equippedFrame === fr.id;
                        return (
                          <div key={fr.id} className="rounded-2xl overflow-hidden bg-[#18212b] border-2 border-[#354659] text-white p-4 flex flex-col justify-between gap-3 shadow-lg">
                            <div className="flex flex-col items-center text-center gap-2">
                              <div className="py-4 flex items-center justify-center">
                                <AvatarWithFrame src={user?.avatar} alt={fr.name} frameId={fr.id} size={86} />
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-amber-300">{fr.name}</span>
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-[10px] font-bold">{fr.rarity}</span>
                              </div>
                              <p className="text-[11px] text-slate-300">{fr.desc}</p>
                            </div>
                            {equipped ? (
                              <div className="w-full py-2 rounded-xl bg-emerald-600/30 border border-emerald-400/50 text-emerald-200 text-xs font-bold text-center">✓ Đang Trang Bị</div>
                            ) : owned ? (
                              <button onClick={() => callGameApi('/api/game/cosmetics/equip', { category: 'frame', itemId: fr.id })} className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">Trang Bị Khung</button>
                            ) : (
                              <button onClick={() => callGameApi('/api/game/cosmetics/buy', { category: 'frame', itemId: fr.id })} disabled={busy || linhThach < fr.priceLinhThach} className="w-full py-2 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] disabled:opacity-45 text-white text-xs font-bold cursor-pointer">
                                Mua • 💎 {fr.priceLinhThach.toLocaleString('vi-VN')} Linh Thạch
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {bagTab === 'skin_ban' && (
                  <div className="space-y-3">
                    <p className="text-xs text-[#4a637d]">Khi bạn làm <strong>Chủ Phòng Đánh Bài Tu Tiên</strong>, cả phòng sẽ hiển thị đúng mẫu Skin Bàn mà bạn đang trang bị!</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {tableSkins.map((tb) => {
                        const owned = tb.priceLinhThach === 0 || (user?.ownedTableSkins || ['table_jade']).includes(tb.id);
                        const equipped = (user?.equippedTableSkin || 'table_jade') === tb.id;
                        return (
                          <div key={tb.id} className="rounded-2xl overflow-hidden bg-[#faf7f0] border border-[#cfc4ab] flex flex-col justify-between shadow-sm">
                            <div>
                              <div className={`h-32 bg-gradient-to-b ${tb.bgClass} border-b-4 flex items-center justify-center relative overflow-hidden`} style={{ borderColor: tb.borderColor }}>
                                {tb.image && <img src={tb.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75" />}
                                <span className="relative z-10 text-3xl font-bold text-amber-200 opacity-85 drop-shadow-lg" style={{ fontFamily: "'Charm', cursive" }}>♠♥♦♣</span>
                                <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/55 text-amber-200 text-[10px] font-bold">{tb.rarity}</span>
                              </div>
                              <div className="p-3 space-y-1">
                                <div className="font-bold text-sm text-[#1f2e3a]">{tb.name}</div>
                                <p className="text-[11px] text-[#5e7180]">{tb.desc}</p>
                              </div>
                            </div>
                            <div className="px-3 pb-3">
                              {equipped ? (
                                <div className="w-full py-2 rounded-xl bg-[#1a4d4c]/15 text-[#1a4d4c] text-xs font-bold text-center">✓ Đang Dùng</div>
                              ) : owned ? (
                                <button onClick={() => callGameApi('/api/game/cosmetics/equip', { category: 'table', itemId: tb.id })} className="w-full py-2 rounded-xl bg-[#1f3a52] text-white text-xs font-bold cursor-pointer">Trang Bị Bàn</button>
                              ) : (
                                <button onClick={() => callGameApi('/api/game/cosmetics/buy', { category: 'table', itemId: tb.id })} disabled={busy || linhThach < tb.priceLinhThach} className="w-full py-2 rounded-xl bg-[#a63d2d] disabled:opacity-45 text-white text-xs font-bold cursor-pointer">
                                  Mua • 💎 {tb.priceLinhThach.toLocaleString('vi-VN')} LT
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {bagTab === 'skin_bai' && (
                  <div className="space-y-3">
                    <p className="text-xs text-[#4a637d]">Trang bị <strong>Skin Lưng Bộ Bài</strong> để mọi lá bài úp trong phòng của bạn tỏa sáng uy nghiêm!</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {cardSkins.map((cs) => {
                        const owned = cs.priceLinhThach === 0 || (user?.ownedCardSkins || ['card_seal']).includes(cs.id);
                        const equipped = (user?.equippedCardSkin || 'card_seal') === cs.id;
                        return (
                          <div key={cs.id} className="rounded-2xl overflow-hidden bg-[#faf7f0] border border-[#cfc4ab] flex flex-col justify-between shadow-sm">
                            <div className="p-4 flex flex-col items-center text-center gap-2">
                              <div className={`w-20 h-32 rounded-xl border-2 bg-gradient-to-br ${cs.bg} flex items-center justify-center shadow-lg`} style={{ borderColor: cs.border }}>
                                <span className="text-3xl font-bold text-[#f4e4bc]" style={{ fontFamily: "'Charm', cursive" }}>{cs.emblem}</span>
                              </div>
                              <div className="font-bold text-sm text-[#1f2e3a]">{cs.name}</div>
                              <p className="text-[11px] text-[#5e7180]">{cs.desc}</p>
                            </div>
                            <div className="px-3 pb-3">
                              {equipped ? (
                                <div className="w-full py-2 rounded-xl bg-[#1a4d4c]/15 text-[#1a4d4c] text-xs font-bold text-center">✓ Đang Dùng</div>
                              ) : owned ? (
                                <button onClick={() => callGameApi('/api/game/cosmetics/equip', { category: 'card', itemId: cs.id })} className="w-full py-2 rounded-xl bg-[#1f3a52] text-white text-xs font-bold cursor-pointer">Trang Bị Bộ Bài</button>
                              ) : (
                                <button onClick={() => callGameApi('/api/game/cosmetics/buy', { category: 'card', itemId: cs.id })} disabled={busy || linhThach < cs.priceLinhThach} className="w-full py-2 rounded-xl bg-[#a63d2d] disabled:opacity-45 text-white text-xs font-bold cursor-pointer">
                                  Mua • 💎 {cs.priceLinhThach.toLocaleString('vi-VN')} LT
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {bagTab === 'trang_bi_3d' && <GameEquipmentShop variant="light" />}

                {bagTab === 'chieu_thuc' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-[#cfc4ab] bg-[#faf7f0] p-4 text-sm text-[#4a637d]">
                      <h3 className="font-bold text-[#1a4d4c]">Bí Tịch Tông Môn &amp; Luyện Hóa Ngoại Tông</h3>
                      <p className="mt-1 text-xs">
                        Chiêu cùng tông môn sẽ dễ lĩnh hội hơn; chiêu tông môn khác cần thêm nguyên liệu. Tối đa 4 chiêu được trang bị vào trận.
                      </p>
                      <p className="mt-2 text-xs font-semibold">
                        Tông môn hiện tại: {currentSect?.name || 'Chưa gia nhập'} • Đang trang bị: {tm.equippedSkills?.length || 0}/4
                      </p>
                      {!tm.sectId && (
                        <p className="mt-2 text-xs font-bold text-[#a63d2d]">
                          Hãy gia nhập một tông môn trong tab Tông Môn trước khi học chiêu.
                        </p>
                      )}
                    </div>
                    <div className="space-y-5">
                      {Object.entries(SECT_SKILL_SETS).map(([skillSectId, skillSet]) => {
                        const isCrossSect = skillSectId !== tm.sectId;
                        const learnedSkills = Array.isArray(tm.learnedSkills) ? tm.learnedSkills : [];
                        const equippedSkills = Array.isArray(tm.equippedSkills) ? tm.equippedSkills : [];
                        return (
                          <section key={skillSectId} className="rounded-2xl border border-[#cfc4ab] bg-white/70 p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <h4 className="font-bold text-[#1f2e3a]">{skillSet.sectName}</h4>
                              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                isCrossSect ? 'bg-orange-100 text-orange-800' : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {isCrossSect ? 'Luyện Hóa Ngoại Tông' : 'Bí Tịch Bản Môn'}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              {skillSet.moves.map((skill, index) => {
                                const tier = index + 1;
                                const cost = getSectSkillCost(tier, isCrossSect);
                                const learned = learnedSkills.includes(skill.id);
                                const equipped = equippedSkills.includes(skill.id);
                                const canAfford =
                                  user?.role === 'admin' ||
                                  (linhThach >= cost.linhThach && danDuoc >= cost.danDuoc && doKiepPhu >= cost.doKiepPhu);
                                const canEquip = equipped || equippedSkills.length < 4;
                                return (
                                  <article key={skill.id} className="rounded-xl border border-[#d9d1c1] bg-[#faf7f0] p-3">
                                    <div className="flex items-start justify-between gap-3">
                                      <div>
                                        <h5 className="text-sm font-bold text-[#1f2e3a]">{skill.name}</h5>
                                        <p className="mt-1 text-[11px] text-[#5e7180]">{skill.desc}</p>
                                      </div>
                                      <span className="shrink-0 rounded-full bg-[#1a4d4c]/10 px-2 py-1 text-[10px] font-bold text-[#1a4d4c]">
                                        Tầng {tier}
                                      </span>
                                    </div>
                                    <p className="mt-2 text-[10px] font-semibold text-[#6b5b43]">
                                      {user?.role === 'admin'
                                        ? 'Miễn phí (quản trị viên)'
                                        : `${cost.linhThach} LT • ${cost.danDuoc} Đan${cost.doKiepPhu ? ` • ${cost.doKiepPhu} Phù` : ''}`}
                                    </p>
                                    {learned ? (
                                      <button
                                        onClick={() => toggleEquippedSkill(skill.id)}
                                        disabled={busy || !canEquip}
                                        className={`mt-3 w-full cursor-pointer rounded-lg py-2 text-xs font-bold disabled:opacity-45 ${
                                          equipped
                                            ? 'bg-emerald-700 text-white'
                                            : 'bg-[#1f3a52] text-white'
                                        }`}
                                      >
                                        {equipped ? '✓ Đang Trang Bị • Bỏ Chiêu' : 'Trang Bị Chiêu'}
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => callGameApi('/api/game/thuymac/skill/learn', { skillId: skill.id })}
                                        disabled={busy || !tm.sectId || !canAfford}
                                        className="mt-3 w-full cursor-pointer rounded-lg bg-[#a63d2d] py-2 text-xs font-bold text-white disabled:opacity-45"
                                      >
                                        {isCrossSect ? 'Luyện Hóa Ngoại Tông' : 'Lĩnh Hội Chiêu Thức'}
                                      </button>
                                    )}
                                  </article>
                                );
                              })}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ========== 6. BÍ CẢNH BOSS ARENA (REAL-TIME 60FPS QUỶ CỐC BÁT HOANG) ========== */}
            {activeView === 'boss' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28">
                {activeBoss ? (
                  <ThuyMacBossArena
                    boss={activeBoss}
                    user={user}
                    skinImage={currentSkin.image || user?.avatar}
                    onVictory={(defeatedBoss) => {
                      callGameApi('/api/game/boss/victory', { bossId: defeatedBoss.id }, () => {
                        confetti({ particleCount: 75, spread: 75, origin: { y: 0.6 } });
                      });
                    }}
                    onExit={() => setActiveBoss(null)}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-3xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                          Bí Cảnh Trảm Yêu Vương — Nhị Thập Nhất Đại Cổ Boss Thủy Mặc
                        </h2>
                        <p className="text-xs text-[#5e7180]">
                          Đánh bại từng Yêu Vương theo thứ tự để mở khóa bí cảnh kế tiếp.
                        </p>
                      </div>
                      <button
                        onClick={() => setActiveView('pvp_pk')}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-xs font-extrabold shadow inline-flex items-center gap-2 cursor-pointer"
                      >
                        <img src="/assets/thuymac/items/chien_lenh_pk.png" alt="PK" className="w-5 h-5 object-contain" />
                        <span>Đấu Pháp PK (Ghép Trận Người vs Người)</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {bosses.map((b) => {
                        const unlocked = isBossUnlocked(bosses, user, b.id);
                        const defeated = Array.isArray(user?.defeatedBossIds) && user.defeatedBossIds.includes(b.id);
                        return (
                        <div
                          key={b.id}
                          className={`rounded-2xl overflow-hidden bg-[#faf7f0] border border-[#cfc4ab] shadow-sm flex flex-col justify-between ${unlocked ? '' : 'opacity-70'}`}
                        >
                          <div>
                            <div className="h-44 bg-gradient-to-b from-[#e4dfd0] via-[#efeae0] to-[#f7f4ec] relative overflow-hidden flex items-center justify-center p-2">
                              <img
                                src={b.image || '/assets/thuymac/boss_arena_bg.jpg'}
                                alt={b.name}
                                className="max-h-full w-auto object-contain drop-shadow-md"
                              />
                              {b.group && (
                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#1f2e3a]/85 text-[#f4e4bc] text-[10px] font-bold">
                                  {b.group}
                                </span>
                              )}
                              <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#a63d2d] text-[#faf7f0] text-[10px] font-bold">
                                HP: {(b.maxHp || 2000).toLocaleString('vi-VN')}
                              </span>
                            </div>
                            <div className="p-4">
                              <div className="font-bold text-base text-[#1f2e3a]">{b.name}</div>
                              <div className="text-[11px] font-semibold text-[#a63d2d]">{b.title}</div>
                              {b.description && (
                                <p className="text-[11px] text-[#5e7180] mt-1 line-clamp-2">{b.description}</p>
                              )}
                              <div className="text-xs text-[#1a4d4c] font-semibold mt-2">
                                Thưởng: +{b.rewards?.exp || 0} Tu Vi
                                {b.rewards?.linhThach ? ` • +${b.rewards.linhThach} Linh Thạch` : ''}
                                {b.rewards?.danDuoc ? ` • +${b.rewards.danDuoc} Đan` : ''}
                              </div>
                            </div>
                          </div>
                          <div className="px-4 pb-4">
                            <button
                              onClick={() => {
                                if (!requireLogin()) return;
                                if (!isBossUnlocked(bosses, user, b.id)) {
                                  showToast('Hãy đánh bại boss đứng trước để mở khóa bí cảnh này.', 'error');
                                  return;
                                }
                                setActiveBoss(b);
                              }}
                              disabled={!unlocked}
                              className="w-full py-2.5 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold shadow cursor-pointer disabled:bg-slate-500 disabled:cursor-not-allowed"
                            >
                              {defeated ? '✅ Đã đánh bại - khiêu chiến lại' : unlocked ? '⚔️ Tiến Vào Đấu Trường Bát Quái' : '🔒 Đánh bại boss trước để mở khóa'}
                            </button>
                          </div>
                        </div>
                      );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ========== 7. ĐÁNH BÀI TU TIÊN (52 LÁ • 8 CHẾ ĐỘ • CƯỢC LINH THẠCH) ========== */}
            {activeView === 'card_game' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28">
                <TuTienCardGame
                  user={user}
                  onSettle={(payload) => callGameApi('/api/game/minigame/settle', payload)}
                  onExit={() => setActiveView('son_phong')}
                />
              </div>
            )}

            {/* ========== 8. MA SÓI TU TIÊN (WEREWOLF • 14 VAI TRÒ • 3 PHE) ========== */}
            {activeView === 'ma_soi' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28">
                <MaSoiTuTienGame
                  user={user}
                  onSettle={(payload) => callGameApi('/api/game/minigame/settle', payload)}
                  onExit={() => setActiveView('son_phong')}
                />
              </div>
            )}

            {/* ========== 9. ĐẤU PHÁP PK ONLINE (GHÉP TRẬN NGƯỜI VS NGƯỜI) ========== */}
            {activeView === 'pvp_pk' && (
              <div className="relative flex-1 p-4 sm:p-6 pb-28">
                <PvpPkArena
                  user={user}
                  onRefresh={refreshContent}
                  onToast={(msg) => showToast(msg)}
                />
              </div>
            )}
          </>
        )}

        {/* ==================== LỊCH LUYỆN POPUP MENU (LIKE SCREENSHOT 13) ==================== */}
        <AnimatePresence>
          {lichLuyenOpen && (
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              className="absolute bottom-24 right-4 sm:right-12 z-30 w-60 space-y-2"
            >
              {[
                { label: '🃏 Đánh Bài Tu Tiên (52 Lá)', sub: '8 Chế Độ • 💎', onClick: () => { if (!requireLogin()) return; setLichLuyenOpen(false); setSimModeOpen(false); setActiveView('card_game'); } },
                { label: '🐺 Ma Sói Tu Tiên', sub: '14 Vai Trò', onClick: () => { if (!requireLogin()) return; setLichLuyenOpen(false); setSimModeOpen(false); setActiveView('ma_soi'); } },
                { label: '🐉 Bí Cảnh Yêu Vương', sub: '11 Cổ Boss', onClick: () => { setLichLuyenOpen(false); setSimModeOpen(false); setActiveView('boss'); } },
                { label: `Trấn Yêu Tháp (Tầng ${tm.towerFloor || 1})`, sub: '5 💎', onClick: () => callGameApi('/api/game/thuymac/expedition', { type: 'tran_yeu_thap' }) },
                { label: 'Đẩy Lùi Thú Triều', sub: '5 💎 • Đan', onClick: () => callGameApi('/api/game/thuymac/expedition', { type: 'thu_trieu' }) },
                { label: 'Hộ Tống Tiêu Cục', sub: '5 💎 • Linh Thạch', onClick: () => callGameApi('/api/game/thuymac/expedition', { type: 'ho_tong' }) },
                { label: 'Thí Luyện Khí', sub: '5 💎 • Thuộc Tính', onClick: () => callGameApi('/api/game/thuymac/expedition', { type: 'thi_luyen_khi' }) }
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    item.onClick();
                    setLichLuyenOpen(false);
                  }}
                  className="w-full px-4 py-2.5 rounded-full bg-[#1a2c38]/95 hover:bg-[#1a4d4c] border border-[#c4933b]/70 text-[#faf7f0] text-xs font-bold flex items-center justify-between shadow-xl transition cursor-pointer"
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] text-[#f4d792]">{item.sub}</span>
                </button>
              ))}
              <button
                onClick={() => setLichLuyenOpen(false)}
                className="w-full px-4 py-2 rounded-full bg-[#2b3740]/95 text-[#d7dfe4] text-xs font-bold flex items-center justify-center gap-1 shadow-xl cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Đóng
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================== BOTTOM 6-MEDALLION CIRCULAR DOCK (STICKY FIXED SO TABS SCROLL UNDERNEATH) ==================== */}
        <div className="sticky bottom-2 z-30 w-full flex justify-center py-2 px-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-4 px-3 sm:px-5 py-1.5 rounded-full bg-[#faf6ec]/95 backdrop-blur-md border-2 border-[#c8bd9f] shadow-[0_10px_28px_rgba(20,35,45,0.28)] overflow-x-auto max-w-full">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              (item.id === 'lich_luyen' && lichLuyenOpen) ||
              (!simModeOpen && activeView === item.id);
            return (
              <motion.button
                key={item.id}
                whileHover={{ y: -5, scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                onClick={() => handleDockClick(item.id)}
                className="flex flex-col items-center gap-0.5 group cursor-pointer"
              >
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border-2 transition shadow ${
                    active
                      ? 'bg-[#1a4d4c] text-[#f4e4bc] border-[#c4933b] scale-110 shadow-[0_0_16px_rgba(196,147,59,0.55)]'
                      : 'bg-[#f1ede2] text-[#24303c] border-[#cfc4ab] group-hover:border-[#1a4d4c]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] font-bold ${
                    active ? 'text-[#a63d2d]' : 'text-[#24303c]'
                  }`}
                >
                  {item.label}
                </span>
              </motion.button>
            );
          })}
          </div>
        </div>
        </>
        )}
      </div>

      {/* ==================== TIÊN BẢNG & NHIỆM VỤ MODAL ==================== */}
      <AnimatePresence>
        {showRankingModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowRankingModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#faf7f0] border-2 border-[#c4933b] p-6 text-[#1f2e3a] shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#e0d8c5] pb-3">
                <h2 className="text-3xl font-bold text-[#1a4d4c]" style={{ fontFamily: "'Charm', cursive" }}>
                  Tiên Bảng &amp; Nhiệm Vụ Linh Thạch
                </h2>
                <button
                  onClick={() => setShowRankingModal(false)}
                  className="p-2 rounded-full bg-[#eae5d8] hover:bg-[#ded7c5] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Quests */}
                <div className="space-y-2.5">
                  <h3 className="font-bold text-sm text-[#a63d2d] uppercase">Nhiệm Vụ Đọc Truyện / Xem Phim</h3>
                  {quests.map((q) => {
                    const progress = user?.questCounts?.[q.type] || 0;
                    const claimed = (user?.claimedQuests || []).includes(q.id);
                    const ready = progress >= q.target && !claimed;
                    return (
                      <div key={q.id} className="p-3 rounded-xl bg-[#f4f1ea] border border-[#ddd5c2] flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold">{q.title}</div>
                          <div className="text-[#5e7180]">
                            {Math.min(progress, q.target)}/{q.target} • +{q.rewards?.linhThach || 0} 💎, +{q.rewards?.exp || 0} Tu Vi
                          </div>
                        </div>
                        <button
                          onClick={() => callGameApi('/api/game/quests/claim', { questId: q.id })}
                          disabled={busy || !ready}
                          className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                            claimed
                              ? 'bg-[#1a4d4c]/15 text-[#1a4d4c]'
                              : ready
                              ? 'bg-[#a63d2d] text-[#faf7f0]'
                              : 'bg-[#e4dfd0] text-[#7c888f]'
                          }`}
                        >
                          {claimed ? 'Đã Nhận' : ready ? 'Nhận' : 'Chưa Đủ'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Leaderboard */}
                <div className="space-y-2.5">
                  <h3 className="font-bold text-sm text-[#1a4d4c] uppercase">Thiên Kiêu Bảng</h3>
                  <div className="rounded-xl border border-[#ddd5c2] divide-y divide-[#e6dfd0] overflow-hidden">
                    {leaderboard.map((entry, idx) => (
                      <Link
                        key={entry.id}
                        to={`/profile/${entry.id}`}
                        onClick={() => setShowRankingModal(false)}
                        className="p-3 flex items-center justify-between hover:bg-[#f1ede2] transition text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-full bg-[#1a4d4c] text-[#f4e4bc] flex items-center justify-center font-bold">
                            {idx + 1}
                          </span>
                          <img
                            src={entry.avatar || '/assets/skins/standing_default.jpg'}
                            alt={entry.displayName}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div>
                            <div className="font-bold">{entry.displayName}</div>
                            <div className="text-[11px] text-[#5e7180]">{entry.realmName}</div>
                          </div>
                        </div>
                        <div className="font-bold text-[#a63d2d]">
                          {(entry.combatPower || 0).toLocaleString('vi-VN')} Lực
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
