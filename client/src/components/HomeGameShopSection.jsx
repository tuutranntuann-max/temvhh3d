import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Coins, ShoppingBag, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import AvatarWithFrame from './AvatarWithFrame';
import { getSkinAsset } from './AnimatedSkinAura';
import GameEquipmentShop from './GameEquipmentShop';

export default function HomeGameShopSection() {
  const { user, setUser, gameConfig, showToast, setAuthModalOpen } = useApp();
  const [tab, setTab] = useState('frames'); // 'frames' | 'skins' | 'tables' | 'cards'
  const [busyId, setBusyId] = useState('');

  const linhThach = user?.items?.linhThach || 0;
  const avatarFrames = gameConfig?.avatarFrames || [];
  const skins = gameConfig?.skins || [];
  const tableSkins = gameConfig?.tableSkins || [];
  const cardSkins = gameConfig?.cardSkins || [];
  const equipmentCount = ['wings', 'tails', 'weapons', 'pets'].reduce(
    (count, key) => count + (gameConfig?.[key]?.length || 0),
    0
  );

  const handleAction = async (endpoint, body, key) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setBusyId(key);
    try {
      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body)
      });
      if (res.user) setUser(res.user);
      if (res.message) showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  if (!avatarFrames.length && !skins.length && !tableSkins.length && !cardSkins.length && !equipmentCount) return null;

  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#141824] via-[#171c2b] to-[#11141e] border border-amber-500/25 p-5 sm:p-6 shadow-2xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-[#141824] shadow-lg">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
              <span>🏪 Shop Vật Phẩm Game Tu Luyện</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold">
                Mua &amp; Trang Bị Trực Tiếp
              </span>
            </h2>
            <p className="text-xs text-gray-400">
              Sắm Khung Avatar Cánh Phượng Hoàng, Pháp Y 2D, Skin Bàn Bài &amp; Bộ Bài bằng Linh Thạch ngay tại Trang Chủ!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <span className="px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-extrabold flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              {linhThach.toLocaleString('vi-VN')} Linh Thạch
            </span>
          )}
          <Link
            to="/tu-luyen"
            className="px-3.5 py-1.5 rounded-full bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1 transition"
          >
            Vào Game Tu Luyện <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'frames', label: `🔥 Khung Avatar (${avatarFrames.length})` },
          { id: 'skins', label: `👘 Pháp Y / Skin 2D (${skins.length})` },
          { id: 'tables', label: `🃏 Skin Bàn Bài (${tableSkins.length})` },
          { id: 'cards', label: `🎴 Skin Bộ Bài (${cardSkins.length})` },
          { id: 'equipment', label: `🪽 Trang Bị Nhân Vật (${equipmentCount})` }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              tab === t.id
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-[#141824] border-amber-300 shadow-lg'
                : 'bg-[#1c2130] text-gray-300 border-white/10 hover:border-amber-400/50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. KHUNG AVATAR ĐẶC BIỆT */}
      {tab === 'frames' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {avatarFrames.map((fr) => {
            const owned = (user?.ownedFrames || []).includes(fr.id);
            const equipped = user?.equippedFrame === fr.id;
            const key = `frame:${fr.id}`;
            return (
              <div key={fr.id} className="hh-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="flex flex-col items-center text-center gap-2">
                  <div className="py-4">
                    <AvatarWithFrame src={user?.avatar} alt={fr.name} frameId={fr.id} size={82} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-amber-300">{fr.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-[10px] font-bold">{fr.rarity}</span>
                  </div>
                  <p className="text-[11px] text-gray-400 line-clamp-2">{fr.desc}</p>
                </div>
                {equipped ? (
                  <div className="w-full py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đang Trang Bị
                  </div>
                ) : owned ? (
                  <button
                    disabled={busyId === key}
                    onClick={() => handleAction('/api/game/cosmetics/equip', { category: 'frame', itemId: fr.id }, key)}
                    className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Trang Bị Ngay
                  </button>
                ) : (
                  <button
                    disabled={busyId === key || (user && linhThach < fr.priceLinhThach)}
                    onClick={() => handleAction('/api/game/cosmetics/buy', { category: 'frame', itemId: fr.id }, key)}
                    className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:opacity-95 disabled:opacity-45 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Mua • 💎 {Number(fr.priceLinhThach || 0).toLocaleString('vi-VN')} Linh Thạch
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 2. PHÁP Y / SKIN 2D */}
      {tab === 'skins' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {skins.map((skin) => {
            const owned = (user?.ownedSkins || ['skin_default']).includes(skin.id);
            const equipped = (user?.equippedSkin || 'skin_default') === skin.id;
            const priceLT = Number(skin.priceLinhThach ?? skin.price ?? 0);
            const key = `skin:${skin.id}`;
            return (
              <div key={skin.id} className="hh-card rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-44 bg-gradient-to-b from-[#1f2638] to-[#131722] relative flex items-center justify-center p-2">
                    <img
                      src={getSkinAsset(skin.id, 'sit', skin.image || '/assets/skins/standing_default.jpg')}
                      alt={skin.name}
                      className="max-h-full w-auto object-contain drop-shadow-lg"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                      {priceLT === 0 ? 'Miễn Phí' : `💎 ${priceLT.toLocaleString('vi-VN')} LT`}
                    </span>
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-bold">
                      +{skin.bonusPower || 0} Lực
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="font-bold text-sm text-white">{skin.name}</div>
                    <div className="text-[11px] text-amber-300/90">{skin.rarity || skin.tag || 'Pháp Y Tiên Giới'}</div>
                  </div>
                </div>
                <div className="px-3 pb-3">
                  {equipped ? (
                    <div className="w-full py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold text-center">✓ Đang Mặc</div>
                  ) : owned ? (
                    <button
                      disabled={busyId === key}
                      onClick={() => handleAction('/api/game/skins/equip', { skinId: skin.id }, key)}
                      className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Trang Bị
                    </button>
                  ) : (
                    <button
                      disabled={busyId === key || (user && linhThach < priceLT)}
                      onClick={() => handleAction('/api/game/skins/buy', { skinId: skin.id }, key)}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-45 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Mua • 💎 {priceLT.toLocaleString('vi-VN')} Linh Thạch
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. SKIN BÀN BÀI */}
      {tab === 'tables' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tableSkins.map((tb) => {
            const owned = tb.priceLinhThach === 0 || (user?.ownedTableSkins || ['table_jade']).includes(tb.id);
            const equipped = (user?.equippedTableSkin || 'table_jade') === tb.id;
            const key = `table:${tb.id}`;
            return (
              <div key={tb.id} className="hh-card rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className={`h-28 bg-gradient-to-b ${tb.bgClass} border-b-4 flex items-center justify-center relative overflow-hidden`} style={{ borderColor: tb.borderColor }}>
                    {tb.image && <img src={tb.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75" />}
                    <span className="relative z-10 text-3xl font-bold text-amber-200 drop-shadow-lg" style={{ fontFamily: "'Charm', cursive" }}>♠♥♦♣</span>
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/60 text-amber-200 text-[10px] font-bold">{tb.rarity}</span>
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="font-bold text-sm text-white">{tb.name}</div>
                    <p className="text-[11px] text-gray-400">{tb.desc}</p>
                  </div>
                </div>
                <div className="px-3 pb-3">
                  {equipped ? (
                    <div className="w-full py-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold text-center">✓ Đang Dùng</div>
                  ) : owned ? (
                    <button
                      disabled={busyId === key}
                      onClick={() => handleAction('/api/game/cosmetics/equip', { category: 'table', itemId: tb.id }, key)}
                      className="w-full py-2 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Trang Bị Bàn
                    </button>
                  ) : (
                    <button
                      disabled={busyId === key || (user && linhThach < tb.priceLinhThach)}
                      onClick={() => handleAction('/api/game/cosmetics/buy', { category: 'table', itemId: tb.id }, key)}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-45 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Mua • 💎 {Number(tb.priceLinhThach || 0).toLocaleString('vi-VN')} LT
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. SKIN BỘ BÀI */}
      {tab === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cardSkins.map((cs) => {
            const owned = cs.priceLinhThach === 0 || (user?.ownedCardSkins || ['card_seal']).includes(cs.id);
            const equipped = (user?.equippedCardSkin || 'card_seal') === cs.id;
            const key = `card:${cs.id}`;
            return (
              <div key={cs.id} className="hh-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="flex flex-col items-center text-center gap-2">
                  <div className={`w-16 h-26 rounded-xl border-2 bg-gradient-to-br ${cs.bg} flex items-center justify-center shadow-lg`} style={{ borderColor: cs.border }}>
                    <span className="text-2xl font-bold text-[#f4e4bc]" style={{ fontFamily: "'Charm', cursive" }}>{cs.emblem}</span>
                  </div>
                  <div className="font-bold text-sm text-white">{cs.name}</div>
                  <p className="text-[11px] text-gray-400">{cs.desc}</p>
                </div>
                {equipped ? (
                  <div className="w-full py-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold text-center">✓ Đang Dùng</div>
                ) : owned ? (
                  <button
                    disabled={busyId === key}
                    onClick={() => handleAction('/api/game/cosmetics/equip', { category: 'card', itemId: cs.id }, key)}
                    className="w-full py-2 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Trang Bị Bài
                  </button>
                ) : (
                  <button
                    disabled={busyId === key || (user && linhThach < cs.priceLinhThach)}
                    onClick={() => handleAction('/api/game/cosmetics/buy', { category: 'card', itemId: cs.id }, key)}
                    className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-45 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Mua • 💎 {Number(cs.priceLinhThach || 0).toLocaleString('vi-VN')} LT
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'equipment' && <GameEquipmentShop variant="dark" />}
    </section>
  );
}
