import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

const CATEGORY_CONFIG = [
  { id: 'wing', label: 'Cánh', emoji: '🪽', ownedKey: 'ownedWings', equippedKey: 'equippedWings', catalogKey: 'wings' },
  { id: 'tail', label: 'Đuôi', emoji: '🦊', ownedKey: 'ownedTails', equippedKey: 'equippedTail', catalogKey: 'tails' },
  { id: 'weapon', label: 'Vũ khí', emoji: '⚔️', ownedKey: 'ownedWeapons', equippedKey: 'equippedWeapon', catalogKey: 'weapons' },
  { id: 'pet', label: 'Linh thú', emoji: '🐉', ownedKey: 'ownedPets', equippedKey: 'equippedPet', catalogKey: 'pets' }
];

export default function GameEquipmentShop({ variant = 'dark' }) {
  const { user, setUser, gameConfig, showToast, setAuthModalOpen } = useApp();
  const [activeCategory, setActiveCategory] = useState('wing');
  const [busyId, setBusyId] = useState('');
  const isDark = variant === 'dark';
  const catalogs = CATEGORY_CONFIG.map((category) => ({
    ...category,
    items: gameConfig?.[category.catalogKey] || []
  })).filter((category) => category.items.length > 0);
  const active = catalogs.find((category) => category.id === activeCategory) || catalogs[0];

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

  if (!active) return null;

  const cardClass = isDark
    ? 'rounded-2xl overflow-hidden border border-white/10 bg-[#181e2a] text-white'
    : 'rounded-2xl overflow-hidden border border-[#cfc4ab] bg-[#faf7f0] text-[#1f2e3a]';
  const secondaryTextClass = isDark ? 'text-gray-400' : 'text-[#5e7180]';

  return (
    <div className={`space-y-4 ${isDark ? 'rounded-2xl border border-white/10 bg-[#111722] p-4' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`text-xs ${secondaryTextClass}`}>
          Mua bằng Linh Thạch; vật phẩm sẽ được trang bị ngay sau khi mua.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {user?.[active.equippedKey] && (
            <button
              disabled={busyId === `${active.id}:remove`}
              onClick={() => handleAction(
                '/api/game/cosmetics/equip',
                { category: active.id, itemId: null },
                `${active.id}:remove`
              )}
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                isDark ? 'border-white/10 bg-[#1c2130] text-gray-300' : 'border-[#cfc4ab] bg-white text-[#4a637d]'
              }`}
            >
              Tháo {active.label.toLowerCase()}
            </button>
          )}
          {catalogs.map((category) => (
            <button
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                active.id === category.id
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : isDark
                    ? 'border-white/10 bg-[#1c2130] text-gray-300'
                    : 'border-[#cfc4ab] bg-white text-[#4a637d]'
              }`}
            >
              {category.emoji} {category.label} ({category.items.length})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {active.items.map((item) => {
          const owned = (user?.[active.ownedKey] || []).includes(item.id);
          const equipped = user?.[active.equippedKey] === item.id;
          const price = Number(item.priceLinhThach || 0);
          const key = `${active.id}:${item.id}`;
          return (
            <article key={item.id} className={`${cardClass} flex flex-col justify-between`}>
              <div>
                <div
                  className="relative flex h-32 items-center justify-center overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at center, ${item.accent || item.color || '#f59e0b'}55, transparent 70%), linear-gradient(135deg, ${item.color || '#1e293b'}, #111827)`
                  }}
                >
                  {item.image ? (
                    <img src={item.image} alt="" className="h-28 w-auto object-contain drop-shadow-xl" />
                  ) : (
                    <span className="text-6xl drop-shadow-lg" aria-hidden="true">{active.emoji}</span>
                  )}
                  <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-1 text-[10px] font-bold text-amber-200">
                    {item.rarity}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded bg-black/65 px-2 py-1 text-[10px] font-bold text-white">
                    {price.toLocaleString('vi-VN')} LT
                  </span>
                </div>
                <div className="space-y-1 p-3">
                  <h3 className="text-sm font-bold">{item.name}</h3>
                  <p className={`text-[11px] ${secondaryTextClass}`}>{item.desc}</p>
                </div>
              </div>
              <div className="px-3 pb-3">
                {equipped ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-500">
                    ✓ Đang Trang Bị
                  </div>
                ) : owned ? (
                  <button
                    disabled={busyId === key}
                    onClick={() => handleAction('/api/game/cosmetics/equip', { category: active.id, itemId: item.id }, key)}
                    className="w-full cursor-pointer rounded-xl bg-sky-600 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    Trang Bị
                  </button>
                ) : (
                  <button
                    disabled={busyId === key || (user && Number(user.items?.linhThach || 0) < price)}
                    onClick={() => handleAction('/api/game/cosmetics/buy', { category: active.id, itemId: item.id }, key)}
                    className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-45"
                  >
                    Mua • {price.toLocaleString('vi-VN')} Linh Thạch
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
