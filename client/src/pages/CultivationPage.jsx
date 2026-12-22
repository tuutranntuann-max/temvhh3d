import React, { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Zap,
  Shirt,
  ScrollText,
  CheckCircle2,
  Compass,
  Pill,
  Flame
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import MeditatingCultivator2D from '../components/MeditatingCultivator2D';

export default function CultivationPage() {
  const { user, setUser, gameConfig, showToast, setAuthModalOpen, refreshContent } = useApp();
  const [activeTab, setActiveTab] = useState('realms'); // realms | skins | quests
  const [previewSkinId, setPreviewSkinId] = useState(null);
  const [isMeditatingPulse, setIsMeditatingPulse] = useState(false);
  const [isTribulation, setIsTribulation] = useState(false);
  const [busy, setBusy] = useState(false);

  const skins = gameConfig.skins || [];
  const realms = gameConfig.realms || [];
  const quests = gameConfig.quests || [];

  const activeSkinId = previewSkinId || user?.equippedSkin || 'skin_default';
  const currentSkin = skins.find((s) => s.id === activeSkinId) || skins[0] || {};
  const currentRealm = user?.realm || realms[0] || { id: 0, name: 'Ngưng Khí Kỳ', expRequired: 100, itemsRequired: { linhThach: 10, danDuoc: 1, doKiepPhu: 0 }, color: '#38bdf8' };
  const nextRealm = user?.nextRealm || realms[(currentRealm.id || 0) + 1] || null;

  const requireLogin = () => {
    if (!user) {
      setAuthModalOpen(true);
      return false;
    }
    return true;
  };

  const handleMeditate = async () => {
    if (!requireLogin() || busy) return;
    setBusy(true);
    setIsMeditatingPulse(true);
    try {
      const res = await apiFetch('/api/game/meditate', { method: 'POST' });
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTimeout(() => setIsMeditatingPulse(false), 1200);
      setBusy(false);
    }
  };

  const handleUsePill = async () => {
    if (!requireLogin() || busy) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/game/use-pill', { method: 'POST' });
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBreakthrough = async () => {
    if (!requireLogin() || busy) return;
    setBusy(true);
    setIsTribulation(true);
    try {
      await new Promise((r) => setTimeout(r, 1100));
      const res = await apiFetch('/api/game/breakthrough', { method: 'POST' });
      setUser(res.user);
      confetti({
        particleCount: 120,
        spread: 85,
        origin: { y: 0.55 }
      });
      showToast(res.message);
      refreshContent();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsTribulation(false);
      setBusy(false);
    }
  };

  const handleBuyOrEquipSkin = async (skin) => {
    if (!requireLogin()) return;
    const owned = (user.ownedSkins || []).includes(skin.id);
    try {
      if (owned) {
        const res = await apiFetch('/api/game/skins/equip', {
          method: 'POST',
          body: JSON.stringify({ skinId: skin.id })
        });
        setUser(res.user);
        setPreviewSkinId(null);
        showToast(res.message);
      } else {
        const res = await apiFetch('/api/game/skins/buy', {
          method: 'POST',
          body: JSON.stringify({ skinId: skin.id })
        });
        setUser(res.user);
        setPreviewSkinId(null);
        confetti({ particleCount: 60, spread: 60 });
        showToast(res.message);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleClaimQuest = async (questId) => {
    if (!requireLogin()) return;
    try {
      const res = await apiFetch('/api/game/quests/claim', {
        method: 'POST',
        body: JSON.stringify({ questId })
      });
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const expPercent = nextRealm
    ? Math.min(100, Math.round(((user?.exp || 0) / (currentRealm.expRequired || 1)) * 100))
    : 100;

  const canBreakthrough =
    user &&
    nextRealm &&
    user.exp >= currentRealm.expRequired &&
    (currentRealm.itemsRequired.linhThach === 0 || user.items.linhThach >= currentRealm.itemsRequired.linhThach) &&
    user.items.danDuoc >= currentRealm.itemsRequired.danDuoc &&
    user.items.doKiepPhu >= currentRealm.itemsRequired.doKiepPhu;

  return (
    <div className="space-y-8 pb-14">
      {/* Main 2D Cave Abode Stage */}
      <section className="glass-card rounded-3xl p-6 sm:p-8 border border-cyan-400/25 relative overflow-hidden">
        {/* Starry Mystic Clouds */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_35%,rgba(56,189,248,0.14),transparent_65%)]" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left: 2D Meditating Character Stage */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 rounded-3xl bg-slate-950/65 border border-white/10 relative">
            <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-cyan-300">
              Pháp Y: {currentSkin.name}
            </div>
            {previewSkinId && previewSkinId !== user?.equippedSkin && (
              <button
                onClick={() => setPreviewSkinId(null)}
                className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[10px] font-bold cursor-pointer"
              >
                Tắt Xem Thử
              </button>
            )}

            <div className="my-4">
              <MeditatingCultivator2D
                skin={currentSkin}
                realm={currentRealm}
                isMeditatingPulse={isMeditatingPulse}
                isTribulation={isTribulation}
                size={280}
              />
            </div>

            <div className="text-center space-y-1">
              <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
                {currentRealm.stepName || 'Bước 1: Nhất Bộ'}
              </p>
              <h2
                className="font-mystic text-2xl sm:text-3xl font-black drop-shadow"
                style={{ color: currentRealm.color }}
              >
                {currentRealm.name}
              </h2>
              <p className="text-xs text-amber-300 font-bold">
                ⚔️ Lực Chiến Hiện Tại: {(user?.combatPower || 100).toLocaleString('vi-VN')}
              </p>
            </div>
          </div>

          {/* Right: Cultivation Controls & Breakthrough */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-7 h-7 text-cyan-400" /> Động Phủ Tu Tiên — Độ Kiếp Đạp Thiên
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Đọc truyện, xem phim 4K hoặc vận công ngồi thiền để thu thập Linh Thạch, Đan Dược & Độ Kiếp Phù đột phá cảnh giới!
              </p>
            </div>

            {/* Progress Bar */}
            <div className="p-4 rounded-2xl bg-slate-900/85 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-cyan-300">Tu Vi Linh Lực</span>
                <span className="text-white">
                  {user?.exp || 0} / {nextRealm ? currentRealm.expRequired : 'VIÊN MÃN'} ({expPercent}%)
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-slate-800 overflow-hidden p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${expPercent}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-fuchsia-500 shadow-[0_0_12px_#22d3ee]"
                />
              </div>
              {nextRealm && (
                <p className="text-xs text-slate-400">
                  Cảnh giới tiếp theo:{' '}
                  <span className="font-bold" style={{ color: nextRealm.color }}>
                    {nextRealm.name} ({nextRealm.stepName})
                  </span>
                </p>
              )}
            </div>

            {/* Inventory & Breakthrough Requirements */}
            {nextRealm && (
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 text-center">
                  <p className="text-xs text-slate-400">💎 Linh Thạch</p>
                  <p
                    className={`text-sm sm:text-base font-extrabold mt-1 ${
                      (user?.items?.linhThach || 0) >= currentRealm.itemsRequired.linhThach
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {user?.items?.linhThach || 0} / {currentRealm.itemsRequired.linhThach}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 text-center">
                  <p className="text-xs text-slate-400">💊 Đan Dược</p>
                  <p
                    className={`text-sm sm:text-base font-extrabold mt-1 ${
                      (user?.items?.danDuoc || 0) >= currentRealm.itemsRequired.danDuoc
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {user?.items?.danDuoc || 0} / {currentRealm.itemsRequired.danDuoc}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 text-center">
                  <p className="text-xs text-slate-400">📜 Độ Kiếp Phù</p>
                  <p
                    className={`text-sm sm:text-base font-extrabold mt-1 ${
                      (user?.items?.doKiepPhu || 0) >= currentRealm.itemsRequired.doKiepPhu
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {user?.items?.doKiepPhu || 0} / {currentRealm.itemsRequired.doKiepPhu}
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                onClick={handleMeditate}
                disabled={busy}
                className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
              >
                <Flame className="w-4 h-4" /> Ngồi Thiền Tụ Khí
              </button>

              <button
                onClick={handleUsePill}
                disabled={busy}
                className="py-3.5 px-4 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Pill className="w-4 h-4" /> Dùng Đan Dược ({user?.items?.danDuoc || 0})
              </button>

              <button
                onClick={handleBreakthrough}
                disabled={busy || !nextRealm}
                className={`py-3.5 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                  canBreakthrough
                    ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.6)] animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/30'
                }`}
              >
                <Zap className="w-4 h-4 fill-current" />
                {isTribulation ? 'Đang Dẫn Thiên Lôi...' : 'ĐỘ KIẾP ĐỘT PHÁ'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Navigation Tabs: Kho Skin / Nhiệm Vụ / Cảnh Giới */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('realms')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'realms'
              ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow'
              : 'glass-panel text-slate-300 hover:text-white'
          }`}
        >
          <Compass className="w-4 h-4" /> Lộ Trình Tứ Bộ Cảnh Giới ({realms.length})
        </button>

        <button
          onClick={() => setActiveTab('skins')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'skins'
              ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow'
              : 'glass-panel text-slate-300 hover:text-white'
          }`}
        >
          <Shirt className="w-4 h-4" /> Kho Skin Ngồi Thiền ({skins.length})
        </button>

        <button
          onClick={() => setActiveTab('quests')}
          className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'quests'
              ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
              : 'glass-panel text-slate-300 hover:text-white'
          }`}
        >
          <ScrollText className="w-4 h-4" /> Nhiệm Vụ Nhận Vật Phẩm ({quests.length})
        </button>
      </div>

      {/* TAB 1: Full 4-Step Realm Roadmap */}
      {activeTab === 'realms' && (
        <div className="space-y-6">
          {[1, 2, 3, 4].map((stepNum) => {
            const stepRealms = realms.filter((r) => r.step === stepNum);
            const stepTitles = {
              1: 'Bước 1: Nhất Bộ Tu Chân (Ngưng Khí → Dương Thực)',
              2: 'Bước 2: Nhị Bộ Phi Thăng (Khuy Niết → Thiên Nhân Suy Kiếp)',
              3: 'Bước 3: Tam Bộ Vô Biên – Đại Năng – Tứ Không Cảnh (Không Niết → Bán Bộ Đạp Thiên)',
              4: 'Bước 4: Tứ Bộ Đạp Thiên (Siêu Thoát Vĩnh Hằng)'
            };
            return (
              <div key={stepNum} className="glass-card rounded-3xl p-6 border border-white/10 space-y-4">
                <h3 className="text-base sm:text-lg font-extrabold text-cyan-300">{stepTitles[stepNum]}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {stepRealms.map((r) => {
                    const reached = (user?.realmId || 0) >= r.id;
                    const isCurrent = (user?.realmId || 0) === r.id;
                    return (
                      <div
                        key={r.id}
                        className={`p-3.5 rounded-2xl border transition ${
                          isCurrent
                            ? 'bg-cyan-500/15 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                            : reached
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-900/70 border-white/5 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400">{r.stepName}</span>
                          {reached && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <p className="text-sm font-extrabold mt-1" style={{ color: r.color }}>
                          {r.name}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          ⚔️ Uy lực: +{r.power.toLocaleString('vi-VN')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Skin Shop */}
      {activeTab === 'skins' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skins.map((skin) => {
            const owned = (user?.ownedSkins || []).includes(skin.id);
            const equipped = user?.equippedSkin === skin.id;
            return (
              <div
                key={skin.id}
                className={`glass-card rounded-3xl p-5 flex flex-col justify-between border ${
                  equipped ? 'border-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.2)]' : 'border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-500/20 text-purple-300 border border-purple-400/30">
                      {skin.rarity}
                    </span>
                    <span className="text-xs font-bold text-amber-300">
                      ⚔️ +{skin.bonusPower} Lực Chiến
                    </span>
                  </div>

                  <div className="flex justify-center my-2 bg-slate-950/60 rounded-2xl py-3">
                    <MeditatingCultivator2D skin={skin} size={150} />
                  </div>

                  <h3 className="text-lg font-extrabold text-white mt-2">{skin.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{skin.description}</p>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setPreviewSkinId(skin.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 cursor-pointer"
                  >
                    Xem Thử
                  </button>

                  <button
                    onClick={() => handleBuyOrEquipSkin(skin)}
                    disabled={equipped}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : owned
                        ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                        : 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:opacity-95'
                    }`}
                  >
                    {equipped
                      ? 'Đang Trang Bị'
                      : owned
                      ? 'Trang Bị Ngay'
                      : skin.currency === 'balance'
                      ? `Mua ${skin.price.toLocaleString('vi-VN')}đ`
                      : `Mua ${skin.price.toLocaleString('vi-VN')}đ`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Quests */}
      {activeTab === 'quests' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quests.map((q) => {
            const progress = user?.questCounts?.[q.type] || 0;
            const claimed = (user?.claimedQuests || []).includes(q.id);
            const completed = progress >= q.target;
            return (
              <div
                key={q.id}
                className="glass-card rounded-2xl p-5 border border-white/10 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-white">{q.title}</h3>
                    <span className="text-xs font-bold text-cyan-300 shrink-0">
                      {Math.min(progress, q.target)} / {q.target}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{q.description}</p>
                  <div className="flex flex-wrap gap-2 mt-3 text-[11px] font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300">
                      +{q.rewards.exp} Tu Vi
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300">
                      +{q.rewards.linhThach} Linh Thạch
                    </span>
                    {q.rewards.danDuoc > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300">
                        +{q.rewards.danDuoc} Đan Dược
                      </span>
                    )}
                    {q.rewards.doKiepPhu > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300">
                        +{q.rewards.doKiepPhu} Độ Kiếp Phù
                      </span>
                    )}
                  </div>
                </div>

                <button
                  disabled={claimed || !completed}
                  onClick={() => handleClaimQuest(q.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    claimed
                      ? 'bg-slate-800 text-slate-500'
                      : completed
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-500 text-slate-950 shadow-lg'
                      : 'bg-slate-900 text-slate-400 border border-white/10'
                  }`}
                >
                  {claimed ? 'Đã Nhận Thưởng' : completed ? '🎁 Nhận Vật Phẩm Ngay' : 'Chưa Hoàn Thành'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
