import React from 'react';
import { motion } from 'framer-motion';

// ==================== 1. UNIQUE ANIMATED FOOT AURA PER SECT ====================
const SECT_FOOT_STYLES = {
  lac_van_tong: { primary: '#38bdf8', secondary: '#e0f2fe', glyph: '劍', label: 'Vân Tiêu Kiếm Trận' },
  bach_thao_tien_tong: { primary: '#22c55e', secondary: '#c084fc', glyph: '草', label: 'Thanh Mộc Liên Trận' },
  do_the_ma_vuc: { primary: '#dc2626', secondary: '#111827', glyph: '魔', label: 'Hồng Liên Ma Trận' },
  dieu_am_mon: { primary: '#a855f7', secondary: '#f0abfc', glyph: '音', label: 'Thiên Âm Ba Trận' },
  hoang_phong_coc: { primary: '#eab308', secondary: '#92400e', glyph: '風', label: 'Hoàng Phong Bát Quái' },
  han_bang_tong: { primary: '#06b6d4', secondary: '#bae6fd', glyph: '冰', label: 'Huyền Băng Tuyết Ấn' }
};

export function SectFootAura({ sectId = 'lac_van_tong', size = 210 }) {
  const st = SECT_FOOT_STYLES[sectId] || SECT_FOOT_STYLES.lac_van_tong;
  return (
    <div
      className="absolute bottom-0 left-1/2 -translate-x-1/2 pointer-events-none flex items-center justify-center"
      style={{ width: size, height: size * 0.34, zIndex: 2 }}
    >
      {/* Perspective Flattened Magic Circle under Character's Feet */}
      <div className="w-full h-full flex items-center justify-center" style={{ transform: 'rotateX(68deg)' }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
          className="rounded-full flex items-center justify-center relative"
          style={{
            width: size,
            height: size,
            border: `3px dashed ${st.primary}`,
            boxShadow: `0 0 28px ${st.primary}99, inset 0 0 24px ${st.primary}66`,
            background: `radial-gradient(circle, ${st.primary}38 0%, ${st.secondary}22 45%, transparent 72%)`
          }}
        >
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            className="w-[74%] h-[74%] rounded-full border-2 flex items-center justify-center"
            style={{ borderColor: st.secondary }}
          >
            <span className="text-3xl font-bold opacity-80" style={{ color: st.primary, fontFamily: "'Charm', cursive" }}>
              {st.glyph}
            </span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

// ==================== 2. EQUIPPED WINGS OVERLAY (CÁNH HOA ĐỘC / CÁNH ƯNG / CÁNH PHƯỢNG HOÀNG) ====================
export function EquippedWingsOverlay({ wingId, scale = 1 }) {
  if (!wingId) return null;
  const palette =
    wingId === 'wing_toxic_flower'
      ? { c1: '#4ade80', c2: '#9333ea', c3: '#3b0764', glow: 'rgba(168,85,247,0.85)' }
      : wingId === 'wing_eagle'
      ? { c1: '#fef08a', c2: '#d97706', c3: '#78350f', glow: 'rgba(245,158,11,0.85)' }
      : { c1: '#fef08a', c2: '#f97316', c3: '#b91c1c', glow: 'rgba(239,68,68,0.9)' };

  const gradL = `wgL_${wingId}`;
  const gradR = `wgR_${wingId}`;

  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none"
      style={{ zIndex: 4, transform: `scale(${scale})` }}
    >
      {/* Left Wing */}
      <motion.svg
        viewBox="0 0 120 140"
        animate={{ rotate: [-6, 10, -6], scaleX: [0.96, 1.05, 0.96] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        className="w-32 h-36 -mr-6"
        style={{ transformOrigin: 'right center', filter: `drop-shadow(0 0 10px ${palette.glow})` }}
      >
        <defs>
          <linearGradient id={gradL} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.c1} />
            <stop offset="50%" stopColor={palette.c2} />
            <stop offset="100%" stopColor={palette.c3} />
          </linearGradient>
        </defs>
        {wingId === 'wing_toxic_flower' ? (
          <>
            <path d="M115 74 C80 56, 30 20, 8 14 C16 42, 34 56, 56 64 C28 66, 10 78, 6 98 C34 94, 58 88, 78 86 C52 104, 34 118, 28 134 C62 122, 92 104, 115 82 Z" fill={`url(#${gradL})`} opacity="0.92" />
            <circle cx="38" cy="40" r="8" fill="#4ade80" opacity="0.85" />
            <circle cx="28" cy="84" r="6" fill="#e879f9" opacity="0.9" />
          </>
        ) : (
          <path d="M115 74 C82 54, 34 18, 6 6 C22 24, 38 36, 54 44 C30 42, 12 44, 4 38 C22 54, 42 62, 62 66 C36 72, 18 82, 10 96 C38 88, 62 84, 82 82 C60 98, 44 112, 36 130 C68 114, 96 98, 115 82 Z" fill={`url(#${gradL})`} opacity="0.94" />
        )}
      </motion.svg>

      {/* Right Wing */}
      <motion.svg
        viewBox="0 0 120 140"
        animate={{ rotate: [6, -10, 6], scaleX: [0.96, 1.05, 0.96] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        className="w-32 h-36 -ml-6"
        style={{ transformOrigin: 'left center', filter: `drop-shadow(0 0 10px ${palette.glow})` }}
      >
        <defs>
          <linearGradient id={gradR} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.c1} />
            <stop offset="50%" stopColor={palette.c2} />
            <stop offset="100%" stopColor={palette.c3} />
          </linearGradient>
        </defs>
        {wingId === 'wing_toxic_flower' ? (
          <>
            <path d="M5 74 C40 56, 90 20, 112 14 C104 42, 86 56, 64 64 C92 66, 110 78, 114 98 C86 94, 62 88, 42 86 C68 104, 86 118, 92 134 C58 122, 28 104, 5 82 Z" fill={`url(#${gradR})`} opacity="0.92" />
            <circle cx="82" cy="40" r="8" fill="#4ade80" opacity="0.85" />
            <circle cx="92" cy="84" r="6" fill="#e879f9" opacity="0.9" />
          </>
        ) : (
          <path d="M5 74 C38 54, 86 18, 114 6 C98 24, 82 36, 66 44 C90 42, 108 44, 116 38 C98 54, 78 62, 58 66 C84 72, 102 82, 110 96 C82 88, 58 84, 38 82 C60 98, 76 112, 84 130 C52 114, 24 98, 5 82 Z" fill={`url(#${gradR})`} opacity="0.94" />
        )}
      </motion.svg>
    </div>
  );
}

// ==================== 3. EQUIPPED TAIL & FLOATING SWORD ACCESSORIES ====================
export function EquippedTailOverlay({ tailId }) {
  if (!tailId) return null;
  const isFox = tailId === 'tail_nine_fox';
  const angles = isFox ? [-52, -36, -20, -6, 6, 20, 36, 52] : [-18, 0, 18];
  return (
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-none flex items-end justify-center" style={{ zIndex: 3 }}>
      {angles.map((ang, i) => (
        <motion.div
          key={i}
          animate={{ rotate: [ang - 5, ang + 6, ang - 5] }}
          transition={{ duration: 2.2 + (i % 3) * 0.35, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            transformOrigin: 'bottom center',
            background: isFox
              ? 'linear-gradient(to top, #f8fafc 40%, #fb7185 82%, #e11d48 100%)'
              : 'linear-gradient(to top, #0f172a 35%, #334155 75%, #f59e0b 100%)',
            boxShadow: isFox ? '0 0 10px rgba(244,63,94,0.65)' : '0 0 10px rgba(245,158,11,0.75)'
          }}
          className="absolute bottom-0 w-4 h-24 rounded-full opacity-85"
        />
      ))}
    </div>
  );
}

export function EquippedWeaponOverlay({ weaponId }) {
  if (!weaponId) return null;
  if (weaponId === 'sword_celestial') {
    return (
      <motion.img
        src="/assets/thuymac/accessories/sword_celestial.png"
        alt="Tiên Kiếm Ngọc Bích"
        animate={{ y: [0, -14, 0], rotate: [12, 18, 12] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-6 top-6 h-36 w-auto object-contain pointer-events-none z-20 drop-shadow-[0_0_12px_rgba(34,211,238,0.85)]"
      />
    );
  }
  return (
    <motion.div
      animate={{ y: [0, -14, 0], rotate: [-14, -8, -14] }}
      transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute -right-5 top-8 w-5 h-36 rounded-full bg-gradient-to-b from-amber-300 via-rose-600 to-black border border-rose-400 pointer-events-none z-20 shadow-[0_0_18px_rgba(220,38,38,0.9)]"
    />
  );
}

// ==================== 4. ROAMING SPIRIT PET (LINH THÚ DI CHUYỂN QUA LẠI) ====================
export function RoamingSpiritPet({ petId }) {
  if (!petId) return null;
  const meta =
    petId === 'pet_snow_fox'
      ? { name: 'Tiểu Tuyết Hồ', emoji: '🦊', body: '#f8fafc', accent: '#f43f5e', glow: 'rgba(244,63,94,0.7)' }
      : petId === 'pet_mini_dragon'
      ? { name: 'Tiểu Hắc Long', emoji: '🐉', body: '#1e293b', accent: '#f59e0b', glow: 'rgba(245,158,11,0.8)' }
      : petId === 'pet_jade_qilin'
      ? { name: 'Tiểu Kỳ Lân Ngọc Bích', emoji: '🦄', body: '#10b981', accent: '#fde047', glow: 'rgba(16,185,129,0.75)' }
      : { name: 'Tiểu Kỳ Lân', emoji: '🦄', body: '#10b981', accent: '#fde047', glow: 'rgba(16,185,129,0.75)' };

  return (
    <motion.div
      animate={{
        x: ['-38%', '38%', '-38%'],
        y: [0, -10, 0, -10, 0]
      }}
      transition={{
        x: { duration: 11, repeat: Infinity, ease: 'easeInOut' },
        y: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
      }}
      className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center"
    >
      <div
        className="w-14 h-14 rounded-full border-2 flex items-center justify-center text-3xl shadow-xl relative"
        style={{
          background: `radial-gradient(circle, ${meta.body} 25%, ${meta.accent}55 100%)`,
          borderColor: meta.accent,
          boxShadow: `0 0 20px ${meta.glow}`
        }}
      >
        <span>{meta.emoji}</span>
      </div>
      <span className="mt-0.5 px-2 py-0.5 rounded-full bg-black/75 text-[9px] font-bold text-amber-200 whitespace-nowrap shadow">
        ✨ {meta.name}
      </span>
    </motion.div>
  );
}
