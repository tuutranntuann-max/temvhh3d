import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

/**
 * High-Detail Full-Body 2D Donghua Boss Models (NO goofy geometric stick-figures, NO round circular borders!)
 * - Free-standing full-body dark-blended Donghua Boss sprites facing LEFT toward the player
 * - Real-time 60FPS Monster Canvas Aura (flames, dark wind, blood miasma, violet lightning, void black-hole, golden divine thunder)
 * - Articulated flapping Boss Wings / Writhing Void Tentacles + Breathing, Roaring & Lunging Combat Motion!
 */
const BOSS_VISUAL_MAP = {
  shadow_wolf: {
    src: '/assets/skins/boss_shadow_wolf.jpg',
    flipX: false,
    filter: 'contrast(1.12) saturate(1.25) drop-shadow(0 0 20px rgba(56,189,248,0.65))',
    fxMode: 'wolf_wind',
    wingType: 'none',
    scaleCrop: 1.06
  },
  fire_dragon: {
    src: '/assets/skins/boss_dragon.jpg',
    flipX: true,
    filter: 'contrast(1.15) saturate(1.35) drop-shadow(0 0 22px rgba(249,115,22,0.65))',
    fxMode: 'magma_fire',
    wingType: 'fire_wings',
    scaleCrop: 1.12
  },
  blood_asura: {
    src: '/assets/skins/boss_blood_asura.jpg',
    flipX: false,
    filter: 'contrast(1.15) saturate(1.3) drop-shadow(0 0 22px rgba(239,68,68,0.7))',
    fxMode: 'blood_miasma',
    wingType: 'demon_wings',
    scaleCrop: 1.06
  },
  thunder_kirin: {
    src: '/assets/skins/boss_dragon.jpg',
    flipX: true,
    filter: 'hue-rotate(255deg) saturate(1.75) contrast(1.2) drop-shadow(0 0 24px rgba(168,85,247,0.75))',
    fxMode: 'violet_thunder',
    wingType: 'thunder_drums',
    scaleCrop: 1.12
  },
  void_lord: {
    src: '/assets/skins/skin_cosmos_god.jpg',
    flipX: false,
    filter: 'hue-rotate(35deg) contrast(1.3) saturate(1.5) drop-shadow(0 0 25px rgba(236,72,153,0.75))',
    fxMode: 'void_hole',
    wingType: 'void_tentacles',
    scaleCrop: 1.08
  },
  ancient_emperor: {
    src: '/assets/skins/boss_ancient_emperor.jpg',
    flipX: false,
    filter: 'contrast(1.15) saturate(1.3) drop-shadow(0 0 28px rgba(250,204,21,0.8))',
    fxMode: 'golden_emperor',
    wingType: 'none',
    scaleCrop: 1.06
  }
};

export default function RiggedBoss2D({
  boss = {},
  isAttacking = false,
  isHit = false,
  size = 245
}) {
  const fxCanvasRef = useRef(null);

  const resolveModelType = () => {
    if (boss.modelType && BOSS_VISUAL_MAP[boss.modelType]) return boss.modelType;
    const id = String(boss.id || '');
    if (id === 'boss_1') return 'shadow_wolf';
    if (id === 'boss_2') return 'fire_dragon';
    if (id === 'boss_3') return 'blood_asura';
    if (id === 'boss_4') return 'thunder_kirin';
    if (id === 'boss_5') return 'void_lord';
    return 'ancient_emperor';
  };

  const mType = resolveModelType();
  const cfg = BOSS_VISUAL_MAP[mType];
  const primary = boss.color || '#ef4444';

  // 60FPS Boss Aura & Elemental Fury Canvas
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const motes = Array.from({ length: 30 }, () => ({
      x: size * 0.15 + Math.random() * size * 0.7,
      y: size * 0.2 + Math.random() * size * 0.7,
      vy: -(0.8 + Math.random() * 1.8),
      r: cfg.fxMode === 'blood_miasma' ? 10 + Math.random() * 15 : 2 + Math.random() * 3.5,
      ph: Math.random() * Math.PI * 2
    }));

    let raf;
    let t = 0;

    const drawBolt = (x1, y1, x2, y2, col) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 1; i < 6; i++) {
        const f = i / 6;
        ctx.lineTo(
          x1 + (x2 - x1) * f + (Math.random() - 0.5) * 22,
          y1 + (y2 - y1) * f + (Math.random() - 0.5) * 22
        );
      }
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    };

    const tick = () => {
      t += 0.03;
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      motes.forEach((m) => {
        m.y += m.vy;
        m.x += Math.sin(t * 1.8 + m.ph) * 0.9;
        if (m.y < size * 0.08) {
          m.y = size * 0.88;
          m.x = size * 0.2 + Math.random() * size * 0.6;
        }

        if (cfg.fxMode === 'blood_miasma') {
          const g = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.r);
          g.addColorStop(0, 'rgba(10, 2, 4, 0.85)');
          g.addColorStop(0.6, 'rgba(220, 38, 38, 0.4)');
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.fillStyle = primary;
          ctx.shadowColor = primary;
          ctx.shadowBlur = 10;
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      if (cfg.fxMode === 'violet_thunder' || cfg.fxMode === 'golden_emperor') {
        if (Math.random() < 0.65) {
          const a = Math.random() * Math.PI * 2;
          drawBolt(
            cx + Math.cos(a) * (size * 0.16),
            cy + Math.sin(a) * (size * 0.16),
            cx + Math.cos(a + 0.6) * (size * 0.44),
            cy + Math.sin(a + 0.6) * (size * 0.44),
            cfg.fxMode === 'golden_emperor' ? '#fde047' : '#d946ef'
          );
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [size, cfg.fxMode, primary]);

  return (
    <div
      className="relative flex items-center justify-center select-none overflow-visible"
      style={{ width: size, height: size }}
    >
      {/* Ambient Menacing Boss Glow */}
      <div
        className="absolute inset-6 rounded-full blur-3xl pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${primary}44 0%, transparent 72%)`
        }}
      />

      {/* Articulated Back Wings / Tentacles / Thunder Drums Behind Boss! */}
      <svg
        viewBox="0 0 260 260"
        className="absolute inset-0 w-full h-full pointer-events-none z-[4] overflow-visible"
      >
        {cfg.wingType === 'six_golden_wings' && (
          <g>
            {[-24, 0, 24].map((ang, i) => (
              <React.Fragment key={i}>
                <motion.path
                  d="M118 110 Q48 50 4 74 Q45 104 118 122 Z"
                  fill="#d97706"
                  stroke="#fef08a"
                  strokeWidth="1.8"
                  opacity={0.85 - i * 0.12}
                  style={{ originX: '118px', originY: '110px' }}
                  animate={{ rotate: [ang - 9, ang + 9, ang - 9] }}
                  transition={{ duration: 1.7 + i * 0.2, repeat: Infinity }}
                />
                <motion.path
                  d="M142 110 Q212 50 256 74 Q215 104 142 122 Z"
                  fill="#d97706"
                  stroke="#fef08a"
                  strokeWidth="1.8"
                  opacity={0.85 - i * 0.12}
                  style={{ originX: '142px', originY: '110px' }}
                  animate={{ rotate: [-ang + 9, -ang - 9, -ang + 9] }}
                  transition={{ duration: 1.7 + i * 0.2, repeat: Infinity }}
                />
              </React.Fragment>
            ))}
          </g>
        )}

        {cfg.wingType === 'demon_wings' && (
          <g>
            <motion.path
              d="M118 110 C70 42, 12 48, 4 90 C34 98, 44 122, 22 148 C62 135, 92 128, 118 125 Z"
              fill="#3b060a"
              stroke="#ef4444"
              strokeWidth="2.5"
              style={{ originX: '118px', originY: '110px' }}
              animate={{ rotate: [-10, 12, -10] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <motion.path
              d="M142 110 C190 42, 248 48, 256 90 C226 98, 216 122, 238 148 C198 135, 168 128, 142 125 Z"
              fill="#3b060a"
              stroke="#ef4444"
              strokeWidth="2.5"
              style={{ originX: '142px', originY: '110px' }}
              animate={{ rotate: [10, -12, 10] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          </g>
        )}

        {cfg.wingType === 'void_tentacles' &&
          [0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
            <motion.path
              key={deg}
              d="M130 130 Q72 88 18 112"
              fill="none"
              stroke={idx % 2 === 0 ? '#ec4899' : '#6366f1'}
              strokeWidth="7"
              strokeLinecap="round"
              transform={`rotate(${deg} 130 130)`}
              animate={{
                d: [
                  'M130 130 Q72 88 18 112',
                  'M130 130 Q78 158 14 136',
                  'M130 130 Q72 88 18 112'
                ]
              }}
              transition={{ duration: 1.9 + (idx % 3) * 0.3, repeat: Infinity }}
            />
          ))}

        {cfg.wingType === 'thunder_drums' && (
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            style={{ originX: '130px', originY: '125px' }}
          >
            <circle cx="130" cy="125" r="96" fill="none" stroke="#c084fc" strokeWidth="2" strokeDasharray="12 8" />
            {[0, 72, 144, 216, 288].map((d) => (
              <g key={d} transform={`rotate(${d} 130 125)`}>
                <circle cx="130" cy="29" r="10" fill="#3b0764" stroke="#fde047" strokeWidth="2.2" />
              </g>
            ))}
          </motion.g>
        )}
      </svg>

      {/* FULL-BODY HIGH-RES DONGHUA BOSS SPRITE (NO ROUND CIRCLE BORDER!) */}
      <motion.div
        animate={
          isHit
            ? {
                x: [18, -14, 10, -6, 0],
                filter: ['brightness(2.1)', 'brightness(1)']
              }
            : isAttacking
            ? {
                x: [0, 14, -52, 0],
                scale: [1, 1.05, 1.16, 1],
                rotate: [0, 6, -10, 0]
              }
            : {
                y: [0, -9, 0],
                scaleY: [1, 1.035, 1],
                rotate: [1.2, -1.2, 1.2]
              }
        }
        transition={{
          duration: isHit ? 0.34 : isAttacking ? 0.48 : 2.7,
          repeat: isHit || isAttacking ? 0 : Infinity,
          ease: 'easeInOut'
        }}
        className="relative z-10 w-[86%] h-[92%] rounded-2xl overflow-hidden flex items-center justify-center"
      >
        <img
          src={cfg.src}
          alt={boss.name || 'Boss'}
          style={{
            transform: `${cfg.flipX ? 'scaleX(-1)' : ''} scale(${cfg.scaleCrop})`,
            filter: cfg.filter
          }}
          className="w-full h-full object-contain mix-blend-lighten"
        />

        {/* Soft Free-Standing Vignette Dissolve (Eliminates any square photo edge without a circle border!) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 68% 74% at 50% 50%, transparent 52%, rgba(12,13,19,0.88) 86%, #0c0d13 100%)'
          }}
        />
      </motion.div>

      {/* Front Monster Fury Particles & Lightning Canvas */}
      <canvas
        ref={fxCanvasRef}
        style={{ width: size, height: size }}
        className="absolute inset-0 pointer-events-none z-20"
      />
    </div>
  );
}
