import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Flame, Sprout, Sparkles, Clock } from 'lucide-react';
import { apiFetch } from '../api';

const HERB_SPECIES = [
  { id: 'herb_1', name: 'Hà Thủ Ô', img: '/assets/thuymac/herbs/herb_1.png' },
  { id: 'herb_2', name: 'Kim Ngân Hoa', img: '/assets/thuymac/herbs/herb_2.png' },
  { id: 'herb_3', name: 'Hoàng Cúc Thảo', img: '/assets/thuymac/herbs/herb_3.png' },
  { id: 'herb_6', name: 'Tử Tô Linh Diệp', img: '/assets/thuymac/herbs/herb_6.png' },
  { id: 'herb_7', name: 'Bách Niên Nhân Sâm', img: '/assets/thuymac/herbs/herb_7.png' },
  { id: 'herb_9', name: 'Cửu Diệp Linh Chi', img: '/assets/thuymac/herbs/herb_9.png' }
];

export default function HerbAlchemyStudio({ user, onRefresh, onToast }) {
  const [subView, setSubView] = useState('garden'); // 'garden' | 'furnace'
  const [garden, setGarden] = useState(user?.herbGarden || { herbs: 0, plots: [] });
  const [busy, setBusy] = useState(false);
  const [brewing, setBrewing] = useState(false);
  const [now, setNow] = useState(Date.now());

  const loadGarden = async () => {
    try {
      const res = await apiFetch('/api/game/herb-garden');
      if (res?.garden) setGarden(res.garden);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadGarden();
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (user?.herbGarden) setGarden(user.herbGarden);
  }, [user?.herbGarden]);

  const handlePlant = async (plotId) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/game/herb-garden/plant', {
        method: 'POST',
        body: JSON.stringify({ plotId })
      });
      if (res?.garden) setGarden(res.garden);
      onToast?.(res?.message || '🌱 Đã gieo hạt Linh Thảo!');
      await onRefresh?.();
    } catch (err) {
      onToast?.(err.message || 'Không thể gieo hạt.');
    } finally {
      setBusy(false);
    }
  };

  const handleHarvest = async (plotId) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/game/herb-garden/harvest', {
        method: 'POST',
        body: JSON.stringify({ plotId })
      });
      if (res?.garden) setGarden(res.garden);
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.65 } });
      onToast?.(res?.message || '🌿 Thu hoạch Linh Thảo thành công!');
      await onRefresh?.();
    } catch (err) {
      onToast?.(err.message || 'Chưa thể thu hoạch.');
    } finally {
      setBusy(false);
    }
  };

  const handleBrewPill = async () => {
    if (busy || brewing) return;
    if ((garden?.herbs || 0) < 3) {
      onToast?.('Cần ít nhất 3 Linh Thảo để khai lò luyện đan!');
      return;
    }
    setBrewing(true);
    setBusy(true);
    setTimeout(async () => {
      try {
        const res = await apiFetch('/api/game/herb-garden/brew', {
          method: 'POST',
          body: JSON.stringify({})
        });
        if (res?.garden) setGarden(res.garden);
        confetti({ particleCount: 75, spread: 80, origin: { y: 0.6 }, colors: ['#f59e0b', '#fbbf24', '#ef4444', '#22c55e'] });
        onToast?.(res?.message || '🔥 Luyện Đan thành công! +1 Đan Dược!');
        await onRefresh?.();
      } catch (err) {
        onToast?.(err.message || 'Luyện đan thất bại.');
      } finally {
        setBrewing(false);
        setBusy(false);
      }
    }, 1400);
  };

  const formatRemain = (readyAt) => {
    const ms = Math.max(0, Number(readyAt) - now);
    const sec = Math.ceil(ms / 1000);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const plots = Array.isArray(garden?.plots) ? garden.plots : [];

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#faf7f0] border border-[#cfc4ab] rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubView('garden')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              subView === 'garden'
                ? 'bg-emerald-700 text-white shadow'
                : 'bg-[#eae5d8] text-[#1f2e3a] hover:bg-[#ded7c5]'
            }`}
          >
            <Sprout className="w-3.5 h-3.5" /> Vườn Linh Thảo
          </button>
          <button
            onClick={() => setSubView('furnace')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              subView === 'furnace'
                ? 'bg-amber-700 text-white shadow'
                : 'bg-[#eae5d8] text-[#1f2e3a] hover:bg-[#ded7c5]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" /> Phòng Luyện Đan
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1.5">
            <img src="/assets/thuymac/items/linh_thao.png" alt="Linh Thảo" className="w-4 h-4 object-contain" />
            Linh Thảo: {garden?.herbs || 0}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 inline-flex items-center gap-1.5">
            <img src="/assets/thuymac/items/dan_duoc.png" alt="Đan Dược" className="w-4 h-4 object-contain" />
            Đan Dược: {user?.items?.danDuoc || 0}
          </span>
        </div>
      </div>

      {/* ==================== 1. VƯỜN LINH THẢO ==================== */}
      {subView === 'garden' && (
        <div className="relative rounded-2xl overflow-hidden border-2 border-[#4a5d43] shadow-xl">
          <img
            src="/assets/thuymac/herb_garden_bg.jpg"
            alt="Vườn Linh Thảo"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/25" />

          <div className="relative z-10 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-white">
              <div>
                <h3 className="text-xl font-bold drop-shadow" style={{ fontFamily: "'Charm', cursive" }}>
                  🌿 Dược Viên Linh Thảo — Gieo Hạt & Thu Hoạch
                </h3>
                <p className="text-xs text-emerald-100/90">
                  Gieo hạt tốn 10 Linh Thạch • Sau 3 phút chín thu hoạch +3 Linh Thảo để đưa vào Lò Luyện Đan!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {plots.map((plot, idx) => {
                const species = HERB_SPECIES[idx % HERB_SPECIES.length];
                const isPlanted = Boolean(plot.plantedAt && plot.readyAt);
                const isReady = isPlanted && now >= Number(plot.readyAt);
                return (
                  <div
                    key={plot.id}
                    className="rounded-2xl bg-[#1a2419]/80 backdrop-blur-sm border border-emerald-400/35 p-3 flex flex-col items-center justify-between text-center shadow-lg min-h-[188px]"
                  >
                    <div className="text-xs font-bold text-emerald-200">{plot.name || species.name}</div>

                    <div className="relative h-24 w-full flex items-center justify-center my-1">
                      {isPlanted ? (
                        <motion.img
                          src={species.img}
                          alt={plot.name}
                          animate={{
                            rotate: isReady ? [-4, 4, -4] : [-2, 2, -2],
                            scale: isReady ? [1, 1.07, 1] : [0.72, 0.76, 0.72]
                          }}
                          transition={{
                            duration: isReady ? 2.4 : 3.2,
                            repeat: Infinity,
                            ease: 'easeInOut'
                          }}
                          style={{ transformOrigin: 'bottom center' }}
                          className={`h-24 w-auto object-contain drop-shadow-[0_6px_12px_rgba(16,185,129,0.55)] ${
                            isReady ? 'brightness-110' : 'opacity-85'
                          }`}
                        />
                      ) : (
                        <div className="flex flex-col items-center text-stone-400">
                          <Sprout className="w-8 h-8 opacity-45" />
                          <span className="text-[10px] mt-1">Ô đất trống</span>
                        </div>
                      )}
                    </div>

                    {!isPlanted ? (
                      <button
                        onClick={() => handlePlant(plot.id)}
                        disabled={busy || (user?.items?.linhThach || 0) < 10}
                        className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-[11px] font-bold cursor-pointer"
                      >
                        🌱 Gieo Hạt (10 LT)
                      </button>
                    ) : isReady ? (
                      <button
                        onClick={() => handleHarvest(plot.id)}
                        disabled={busy}
                        className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold animate-pulse cursor-pointer"
                      >
                        ✨ Thu Hoạch (+3 Thảo)
                      </button>
                    ) : (
                      <div className="w-full py-1.5 rounded-xl bg-black/50 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" /> {formatRemain(plot.readyAt)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. PHÒNG LUYỆN ĐAN ==================== */}
      {subView === 'furnace' && (
        <div className="relative rounded-2xl overflow-hidden border-2 border-amber-700/80 shadow-2xl min-h-[380px] flex flex-col justify-between">
          <img
            src="/assets/thuymac/alchemy_room_bg.jpg"
            alt="Phòng Luyện Đan"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/50" />

          <div className="relative z-10 p-4 flex flex-wrap items-center justify-between gap-2 text-amber-100">
            <div>
              <h3 className="text-2xl font-bold text-amber-300 drop-shadow" style={{ fontFamily: "'Charm', cursive" }}>
                🔥 Đan Phòng Bát Quái — Khai Lò Luyện Đan
              </h3>
              <p className="text-xs text-amber-100/85">
                Đưa 3 Linh Thảo vào Lò Bát Quái Chân Hỏa để luyện thành 1 viên Đan Dược thượng phẩm!
              </p>
            </div>
          </div>

          {/* Center Animated GIF Alchemy Furnace */}
          <div className="relative z-10 flex flex-col items-center justify-center my-2">
            <AnimatePresence>
              {brewing && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: [1, 1.25, 1.05] }}
                  exit={{ opacity: 0 }}
                  className="absolute w-64 h-64 rounded-full bg-amber-500/35 blur-2xl pointer-events-none"
                />
              )}
            </AnimatePresence>
            <motion.img
              src="/assets/thuymac/alchemy_furnace.gif"
              alt="Lò Luyện Đan"
              animate={brewing ? { scale: [1, 1.09, 0.98, 1.06, 1], y: [0, -6, 0] } : { y: [0, -3, 0] }}
              transition={{ duration: brewing ? 0.5 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="h-52 sm:h-60 w-auto object-contain drop-shadow-[0_14px_28px_rgba(245,158,11,0.65)]"
            />
          </div>

          {/* Action Bar */}
          <div className="relative z-10 p-4 bg-black/65 backdrop-blur-sm border-t border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-100">
              <div className="font-bold">Công thức: 3 🌿 Linh Thảo → 1 💊 Đan Dược</div>
              <div className="text-[11px] text-amber-200/75">
                Hiện có: <span className="text-emerald-300 font-bold">{garden?.herbs || 0} Linh Thảo</span>
              </div>
            </div>
            <button
              onClick={handleBrewPill}
              disabled={busy || brewing || (garden?.herbs || 0) < 3}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-45 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {brewing ? '🔥 Đang Khống Chế Đan Hỏa...' : '🔥 Khai Lò Luyện Đan (3 Thảo)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
