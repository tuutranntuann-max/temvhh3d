import React from 'react';
import { motion } from 'framer-motion';

export const SKIN_ASSETS = {
  skin_default: {
    stand: '/assets/thuymac/cultivator_stand.png',
    sit: '/assets/thuymac/cultivator_sit.png',
    aura: 'default'
  },
  skin_white_sword: {
    stand: '/assets/thuymac/skins/sword_stand.png',
    sit: '/assets/thuymac/skins/sword_sit.png',
    aura: 'swords'
  },
  skin_blood_demon: {
    stand: '/assets/thuymac/skins/blood_stand.png',
    sit: '/assets/thuymac/skins/blood_sit.png',
    aura: 'hellfire'
  },
  skin_ma_thien_de: {
    stand: '/assets/thuymac/skins/ma_ton_stand.gif',
    sit: '/assets/thuymac/skins/ma_ton_sit.gif',
    aura: 'none'
  },
  skin_purple_sage: {
    stand: '/assets/thuymac/skins/purple_stand.png',
    sit: '/assets/thuymac/skins/purple_sit.png',
    aura: 'bagua_purple'
  },
  skin_cosmos_god: {
    stand: '/assets/thuymac/skins/cosmos_god_stand.gif',
    sit: '/assets/thuymac/skins/cosmos_god_sit.gif',
    aura: 'cosmos_orbs'
  },
  skin_golden_emperor: {
    stand: '/assets/thuymac/skins/dragon_stand.png',
    sit: '/assets/thuymac/skins/dragon_sit.png',
    aura: 'golden_dragon'
  },
  skin_black_dragon_emperor: {
    stand: '/assets/thuymac/skins/black_dragon_stand.gif',
    sit: '/assets/thuymac/skins/black_dragon_sit.gif',
    aura: 'none'
  },
  skin_ice_lotus_maiden: {
    stand: '/assets/thuymac/skins/ice_lotus_stand.gif',
    sit: '/assets/thuymac/skins/ice_lotus_sit.gif',
    aura: 'none'
  }
};

export function getSkinAsset(skinId, pose = 'sit', fallback = '/assets/thuymac/cultivator_sit.png') {
  const entry = SKIN_ASSETS[skinId];
  if (!entry) return fallback;
  return pose === 'stand' ? entry.stand : entry.sit;
}

export default function AnimatedSkinAura({
  skinId = 'skin_default',
  pose = 'sit',
  fallbackImage,
  heightClass = 'h-[235px] sm:h-[270px]',
  showAura = true,
  showHairWind = true
}) {
  const entry = SKIN_ASSETS[skinId] || SKIN_ASSETS.skin_default;
  const src =
    (pose === 'stand' ? entry.stand : entry.sit) ||
    fallbackImage ||
    '/assets/thuymac/cultivator_sit.png';
  const aura = showAura ? entry.aura || 'default' : 'none';
  const hasAnimatedPose =
    skinId === 'skin_cosmos_god' ||
    skinId === 'skin_ma_thien_de' ||
    (typeof src === 'string' && /\.gif(\?|$)/i.test(src));

  return (
    <div className="relative inline-flex items-center justify-center select-none">
      {/* ==================== 1. ĐẠP THIÊN CỔ THẦN: VÒNG TÍM XOAY + QUẢ CẦU XOAY NGƯỢC CHIỀU ==================== */}
      {aura === 'cosmos_orbs' && (
        <>
          {/* Outer Purple Celestial Halo — Clockwise */}
          <motion.svg
            viewBox="0 0 260 260"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[290px] h-[290px] sm:w-[330px] sm:h-[330px] pointer-events-none"
          >
            <defs>
              <radialGradient id="cosmosGlow" cx="50%" cy="50%" r="50%">
                <stop offset="45%" stopColor="#a855f7" stopOpacity="0.28" />
                <stop offset="82%" stopColor="#c084fc" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#7e22ce" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="130" cy="130" r="118" fill="url(#cosmosGlow)" />
            <circle cx="130" cy="130" r="106" fill="none" stroke="#d8b4fe" strokeWidth="2.5" strokeDasharray="10 6" />
            <circle cx="130" cy="130" r="90" fill="none" stroke="#a855f7" strokeWidth="2" />
            <circle cx="130" cy="130" r="74" fill="none" stroke="#f0abfc" strokeWidth="1.5" strokeDasharray="4 8" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <circle
                key={deg}
                cx={130 + Math.cos((deg * Math.PI) / 180) * 98}
                cy={130 + Math.sin((deg * Math.PI) / 180) * 98}
                r="3.2"
                fill="#f5d0fe"
              />
            ))}
          </motion.svg>

          {/* Orbiting Cosmic Planet Orbs — COUNTER-CLOCKWISE! */}
          <motion.svg
            viewBox="0 0 280 280"
            animate={{ rotate: [360, 0] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[310px] h-[310px] sm:w-[355px] sm:h-[355px] pointer-events-none z-20"
          >
            <ellipse cx="140" cy="140" rx="124" ry="110" fill="none" stroke="rgba(216,180,254,0.45)" strokeWidth="1.4" />
            {[0, 60, 120, 180, 240, 300].map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 140 + Math.cos(rad) * 124;
              const cy = 140 + Math.sin(rad) * 110;
              return (
                <g key={deg}>
                  <circle cx={cx} cy={cy} r={idx % 2 === 0 ? 9 : 6.5} fill="#581c87" stroke="#f0abfc" strokeWidth="2" />
                  <circle cx={cx - 2} cy={cy - 2} r={idx % 2 === 0 ? 3.2 : 2.2} fill="#fae8ff" />
                </g>
              );
            })}
          </motion.svg>
        </>
      )}

      {/* ==================== 2. BẠCH Y KIẾM TIÊN: 8 THANH KIẾM XOAY XUNG QUANH ==================== */}
      {aura === 'swords' && (
        <>
          <motion.svg
            viewBox="0 0 280 280"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[300px] h-[300px] sm:w-[340px] sm:h-[340px] pointer-events-none"
          >
            <circle cx="140" cy="140" r="96" fill="none" stroke="rgba(103,232,249,0.55)" strokeWidth="2.5" />
            <circle cx="140" cy="140" r="82" fill="none" stroke="rgba(165,243,252,0.4)" strokeWidth="1.5" strokeDasharray="8 6" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 140 140)`}>
                {/* Radiant Flying Sword */}
                <polygon points="140,8 145,28 143,78 137,78 135,28" fill="#cffafe" stroke="#0891b2" strokeWidth="1.4" />
                <line x1="140" y1="14" x2="140" y2="76" stroke="#ffffff" strokeWidth="1.4" />
                <rect x="131" y="77" width="18" height="4" rx="2" fill="#06b6d4" stroke="#ecfeff" strokeWidth="0.9" />
                <rect x="138" y="81" width="4" height="12" rx="1.5" fill="#164e63" />
              </g>
            ))}
          </motion.svg>
        </>
      )}

      {/* ==================== 3. TỬ TIÊU LÔI ĐẠO TÔN: BÁT QUÁI XOAY + TỬ HỎA XOAY NGƯỢC ==================== */}
      {aura === 'bagua_purple' && (
        <>
          <motion.svg
            viewBox="0 0 260 260"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[285px] h-[285px] sm:w-[325px] sm:h-[325px] pointer-events-none"
          >
            <circle cx="130" cy="130" r="108" fill="rgba(250,204,21,0.12)" stroke="#eab308" strokeWidth="3" />
            <circle cx="130" cy="130" r="84" fill="none" stroke="#ca8a04" strokeWidth="2" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 130 130)`}>
                <line x1="118" y1="30" x2="142" y2="30" stroke="#b45309" strokeWidth="2.6" />
                <line x1="118" y1="36" x2="128" y2="36" stroke="#b45309" strokeWidth="2.6" />
                <line x1="132" y1="36" x2="142" y2="36" stroke="#b45309" strokeWidth="2.6" />
                <line x1="118" y1="42" x2="142" y2="42" stroke="#b45309" strokeWidth="2.6" />
              </g>
            ))}
          </motion.svg>
          <motion.svg
            viewBox="0 0 280 280"
            animate={{ rotate: [360, 0] }}
            transition={{ duration: 13, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[310px] h-[310px] sm:w-[350px] sm:h-[350px] pointer-events-none z-20"
          >
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 140 + Math.cos(rad) * 124;
              const cy = 140 + Math.sin(rad) * 124;
              return (
                <path
                  key={deg}
                  d={`M ${cx} ${cy - 12} Q ${cx + 9} ${cy} ${cx} ${cy + 10} Q ${cx - 9} ${cy} ${cx} ${cy - 12} Z`}
                  fill="#c084fc"
                  stroke="#f5d0fe"
                  strokeWidth="1.5"
                />
              );
            })}
          </motion.svg>
        </>
      )}

      {/* ==================== 4. CỬU U HUYẾT MA TỔ: VÒNG LỬA ĐỎ ĐỘNG HD TRONG SUỐT (PARTICLEFX) ==================== */}
      {aura === 'hellfire' && (
        <img
          src="/assets/thuymac/vfx/crimson-hellfire-aura.webp"
          alt=""
          aria-hidden="true"
          className="absolute w-[310px] h-[310px] sm:w-[370px] sm:h-[370px] object-contain pointer-events-none"
        />
      )}

      {/* ==================== 5. HOÀNG KIM LONG ĐẾ: CON RỒNG VÀNG BAY LƯỢN XUNG QUANH ==================== */}
      {aura === 'golden_dragon' && (
        <>
          <motion.svg
            viewBox="0 0 300 300"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[310px] h-[310px] sm:w-[360px] sm:h-[360px] pointer-events-none z-20"
          >
            <defs>
              <linearGradient id="goldDragonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            {/* Golden Dragon Serpent Body orbiting smoothly around the Emperor */}
            <path
              d="M 150 22 C 228 22 276 82 274 152 C 272 216 226 266 158 274 C 110 279 70 258 48 226"
              fill="none"
              stroke="url(#goldDragonGrad)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 150 22 C 228 22 276 82 274 152 C 272 216 226 266 158 274 C 110 279 70 258 48 226"
              fill="none"
              stroke="#fef9c3"
              strokeWidth="3.5"
              strokeDasharray="10 8"
              strokeLinecap="round"
            />
            {/* Dragon Head & Whiskers at leading tip */}
            <g transform="translate(150, 22)">
              <polygon points="-14,-8 12,0 -14,8 -6,0" fill="#f59e0b" stroke="#fef9c3" strokeWidth="1.5" />
              <circle cx="2" cy="-2" r="2.2" fill="#dc2626" />
              <path d="M 8 -4 Q 20 -14 26 -6" fill="none" stroke="#fde047" strokeWidth="1.8" />
              <path d="M 8 4 Q 20 14 26 6" fill="none" stroke="#fde047" strokeWidth="1.8" />
            </g>
            {/* Floating Dragon Pearl chased by the Golden Dragon */}
            <circle cx="192" cy="24" r="6.5" fill="#fef08a" stroke="#f59e0b" strokeWidth="2" />
          </motion.svg>
          <motion.svg
            viewBox="0 0 260 260"
            animate={{ rotate: [360, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] pointer-events-none"
          >
            <circle cx="130" cy="130" r="108" fill="none" stroke="rgba(250,204,21,0.45)" strokeWidth="2" strokeDasharray="12 8" />
          </motion.svg>
        </>
      )}

      {/* ==================== CHARACTER SPRITE (STILL & SHARP + LOTUS BASE) ==================== */}
      <div className={`relative z-10 flex flex-col items-center justify-center ${heightClass}`}>
        {pose === 'sit' && skinId === 'skin_cosmos_god' && (
          <img
            src="/assets/thuymac/skins/cosmos_lotus.png"
            alt=""
            aria-hidden="true"
            className="absolute -bottom-6 w-[210px] sm:w-[245px] h-auto object-contain pointer-events-none z-0 drop-shadow-[0_6px_14px_rgba(126,34,206,0.5)]"
          />
        )}
        <img
          src={src}
          alt="Tu Sĩ"
          className={`relative z-10 max-h-full w-auto object-contain drop-shadow-[0_12px_22px_rgba(36,48,60,0.45)] ${
            pose === 'stand' && skinId === 'skin_cosmos_god'
              ? 'scale-[1.48] origin-bottom'
              : pose === 'stand' && skinId === 'skin_ma_thien_de'
              ? 'scale-[1.2] origin-bottom'
              : ''
          }`}
        />
        {showHairWind && !hasAnimatedPose && (
          <img
            src={src}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 m-auto z-20 max-h-full w-auto object-contain pointer-events-none opacity-85"
            style={{
              filter: 'url(#temvHairWind)',
              clipPath:
                pose === 'sit'
                  ? 'polygon(0% 0%, 100% 0%, 100% 56%, 70% 56%, 62% 20%, 38% 20%, 30% 56%, 0% 56%)'
                  : 'polygon(0% 0%, 100% 0%, 100% 34%, 64% 34%, 64% 12%, 36% 12%, 36% 34%, 0% 34%)'
            }}
          />
        )}
      </div>
    </div>
  );
}
