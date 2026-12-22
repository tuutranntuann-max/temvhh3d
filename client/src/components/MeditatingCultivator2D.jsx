import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export function resolveFaction(skin = {}) {
  if (skin.faction && skin.faction !== 'sword') return skin.faction;
  const id = String(skin.id || '').toLowerCase();
  const name = String(skin.name || '').toLowerCase();
  if (id.includes('blood') || id.includes('demon') || name.includes('ma')) return 'demon';
  if (id.includes('purple') || id.includes('sage') || name.includes('tử tiêu') || name.includes('lôi')) return 'thunder_dao';
  if (id.includes('golden') || id.includes('emperor') || name.includes('long')) return 'dragon';
  if (id.includes('cosmos') || id.includes('god') || name.includes('cổ thần') || name.includes('đạp thiên')) return 'cosmos';
  return skin.faction || 'sword';
}

export default function MeditatingCultivator2D({
  skin = {},
  realm = {},
  pose = 'meditate', // 'meditate' | 'standing'
  actionState = 'idle', // 'idle' | 'slash' | 'palm' | 'shield' | 'ultimate'
  accessoryOverride = 'auto',
  isTribulation = false,
  isMeditatingPulse = false,
  size = 300
}) {
  const backCanvasRef = useRef(null);
  const frontCanvasRef = useRef(null);
  const [isBlinking, setIsBlinking] = useState(false);

  const faction = resolveFaction(skin);

  const auraColor =
    faction === 'demon'
      ? '#ef4444'
      : faction === 'thunder_dao'
      ? '#a855f7'
      : faction === 'dragon'
      ? '#f59e0b'
      : faction === 'cosmos'
      ? '#e879f9'
      : skin.auraColor || realm.color || '#22d3ee';

  const secondaryColor =
    faction === 'demon'
      ? '#7f1d1d'
      : faction === 'thunder_dao'
      ? '#fde047'
      : faction === 'dragon'
      ? '#fef08a'
      : faction === 'cosmos'
      ? '#38bdf8'
      : '#bae6fd';

  const imageSrc =
    pose === 'standing'
      ? skin.standingImage || `/assets/skins/standing_${(skin.id || 'skin_default').replace('skin_', '')}.jpg`
      : skin.image || '/assets/skins/skin_default.jpg';

  const defaultBackAcc =
    faction === 'demon'
      ? 'demon_wings'
      : faction === 'thunder_dao'
      ? 'thunder_drum_halo'
      : faction === 'dragon'
      ? 'dragon_wings'
      : faction === 'cosmos'
      ? 'celestial_six_wings'
      : skin.id === 'skin_white_sword'
      ? 'sword_wings'
      : 'sword_sheath';

  const backAccessory =
    accessoryOverride && accessoryOverride !== 'auto' ? accessoryOverride : defaultBackAcc;

  // Natural Eye-Blink Loop
  useEffect(() => {
    let timer;
    const schedule = () => {
      timer = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => {
          setIsBlinking(false);
          schedule();
        }, 150);
      }, 2500 + Math.random() * 2000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  // 60FPS Strict Faction-Specific Aura + Local Skill Cast VFX + Tribulation Canvas
  useEffect(() => {
    const bCanvas = backCanvasRef.current;
    const fCanvas = frontCanvasRef.current;
    if (!bCanvas || !fCanvas) return;

    const dpr = window.devicePixelRatio || 1;
    bCanvas.width = size * dpr;
    bCanvas.height = size * dpr;
    fCanvas.width = size * dpr;
    fCanvas.height = size * dpr;

    const bCtx = bCanvas.getContext('2d');
    const fCtx = fCanvas.getContext('2d');
    bCtx.scale(dpr, dpr);
    fCtx.scale(dpr, dpr);

    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: size * 0.18 + Math.random() * size * 0.64,
      y: size * 0.2 + Math.random() * size * 0.7,
      vy: -(0.7 + Math.random() * 1.5),
      r: faction === 'demon' ? 12 + Math.random() * 18 : 1.5 + Math.random() * 2.8,
      phase: Math.random() * Math.PI * 2,
      arm: i % 3,
      dist: 24 + (i / 42) * (size * 0.42)
    }));

    let raf;
    let t = 0;

    const drawFlyingSword = (ctx, x, y, angle, sc, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = auraColor;
      ctx.shadowBlur = 14;

      const grad = ctx.createLinearGradient(0, -26, 0, 10);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, auraColor);
      grad.addColorStop(1, secondaryColor);

      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(4.2, -4);
      ctx.lineTo(2.8, 8);
      ctx.lineTo(-2.8, 8);
      ctx.lineTo(-4.2, -4);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-8.5, 8);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(8.5, 8);
      ctx.lineTo(0, 10.5);
      ctx.closePath();
      ctx.fillStyle = '#fde047';
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-1.5, 10, 3, 8);
      ctx.restore();
    };

    const drawLightning = (ctx, x1, y1, x2, y2, col, w = 2) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 1; i < 6; i++) {
        const f = i / 6;
        ctx.lineTo(
          x1 + (x2 - x1) * f + (Math.random() - 0.5) * 22,
          y1 + (y2 - y1) * f + (Math.random() - 0.5) * 20
        );
      }
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = w * 0.4;
      ctx.stroke();
      ctx.restore();
    };

    const render = () => {
      t += 0.026;
      const cx = size / 2;
      const cy = size * 0.49;
      bCtx.clearRect(0, 0, size, size);
      fCtx.clearRect(0, 0, size, size);

      // ==================== STRICT FACTION AURA RENDERING ====================
      if (faction === 'sword') {
        // 1. KIẾM TỘC ONLY: Orbiting Spirit Swords + Sword Qi Ring!
        const swordCount = skin.id === 'skin_default' ? 3 : 6;
        const rx = size * 0.42;
        const ry = size * 0.15;
        for (let i = 0; i < swordCount; i++) {
          const ph = t * 1.6 + (i * Math.PI * 2) / swordCount;
          const ox = cx + Math.cos(ph) * rx;
          const oy = cy + Math.sin(ph) * ry + Math.sin(t * 2 + i) * 5;
          const depth = Math.sin(ph);
          const sc = 0.76 + (depth + 1) * 0.22;
          const vx = -Math.sin(ph) * rx;
          const vy = Math.cos(ph) * ry;
          const ang = Math.atan2(vy, vx) + Math.PI / 2;
          const target = depth < 0 ? bCtx : fCtx;

          target.save();
          target.beginPath();
          for (let k = 0; k < 5; k++) {
            const tp = ph - k * 0.09;
            const tx = cx + Math.cos(tp) * rx;
            const ty = cy + Math.sin(tp) * ry + Math.sin(t * 2 + i) * 5;
            if (k === 0) target.moveTo(tx, ty);
            else target.lineTo(tx, ty);
          }
          target.strokeStyle = `${auraColor}55`;
          target.lineWidth = 2.5 * sc;
          target.stroke();
          target.restore();

          drawFlyingSword(target, ox, oy, ang, sc, 0.65 + (depth + 1) * 0.17);
        }
      } else if (faction === 'demon') {
        // 2. MA TỘC: Churning Pitch-Black & Blood-Crimson Demonic Miasma Behind Character (NO SWORDS!)
        const darkCore = bCtx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.46);
        darkCore.addColorStop(0, 'rgba(185, 28, 28, 0.42)');
        darkCore.addColorStop(0.5, 'rgba(15, 2, 6, 0.85)');
        darkCore.addColorStop(1, 'transparent');
        bCtx.fillStyle = darkCore;
        bCtx.beginPath();
        bCtx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
        bCtx.fill();

        particles.forEach((p, idx) => {
          p.y += p.vy * 1.05;
          p.x += Math.sin(t * 1.6 + p.phase) * 0.9;
          if (p.y < size * 0.08) {
            p.y = size * 0.86;
            p.x = cx + (Math.random() - 0.5) * size * 0.54;
          }
          const target = idx % 4 === 0 ? fCtx : bCtx;
          const g = target.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 1.4);
          g.addColorStop(0, 'rgba(8, 2, 5, 0.92)');
          g.addColorStop(0.55, 'rgba(220, 38, 38, 0.45)');
          g.addColorStop(1, 'transparent');
          target.fillStyle = g;
          target.beginPath();
          target.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2);
          target.fill();
        });
      } else if (faction === 'thunder_dao') {
        // 3. LÔI ĐẠO TỘC: Rotating Golden Bagua Runes + Crackling Violet-Gold Thunder (NO SWORDS!)
        bCtx.save();
        bCtx.translate(cx, cy - 8);
        bCtx.rotate(t * 0.55);
        bCtx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        bCtx.lineWidth = 2;
        bCtx.setLineDash([14, 8]);
        bCtx.beginPath();
        bCtx.arc(0, 0, size * 0.39, 0, Math.PI * 2);
        bCtx.stroke();
        bCtx.restore();

        if (Math.random() < 0.72) {
          const a = Math.random() * Math.PI * 2;
          drawLightning(
            fCtx,
            cx + Math.cos(a) * (size * 0.16),
            cy + Math.sin(a) * (size * 0.18),
            cx + Math.cos(a + (Math.random() - 0.5)) * (size * 0.43),
            cy + Math.sin(a + (Math.random() - 0.5)) * (size * 0.43),
            Math.random() > 0.35 ? '#c084fc' : '#fde047',
            2
          );
        }
      } else if (faction === 'dragon') {
        // 4. LONG TỘC: Coiling Golden Dragon Spirit Stream + Imperial Gold Aura (NO SWORDS!)
        for (let s = 0; s < 28; s++) {
          const ph = t * 2.2 - s * 0.12;
          const lx = cx + Math.cos(ph) * (size * 0.39);
          const ly = cy + Math.sin(ph * 1.5) * (size * 0.24);
          const target = Math.sin(ph) < 0 ? bCtx : fCtx;
          target.save();
          target.beginPath();
          target.arc(lx, ly, Math.max(1.8, 9 - s * 0.28), 0, Math.PI * 2);
          target.fillStyle = s < 3 ? '#ffffff' : s < 10 ? '#fde047' : 'rgba(245, 158, 11, 0.45)';
          target.shadowColor = '#f59e0b';
          target.shadowBlur = 14;
          target.fill();
          target.restore();
        }
      } else if (faction === 'cosmos') {
        // 5. CỔ THẦN TỘC: Swirling Spiral Galaxy Nebula & Orbiting Star Planets (NO SWORDS!)
        bCtx.save();
        bCtx.translate(cx, cy - 6);
        const neb = bCtx.createRadialGradient(0, 0, 8, 0, 0, size * 0.45);
        neb.addColorStop(0, 'rgba(232, 121, 249, 0.36)');
        neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.18)');
        neb.addColorStop(1, 'transparent');
        bCtx.fillStyle = neb;
        bCtx.beginPath();
        bCtx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
        bCtx.fill();

        particles.forEach((st, idx) => {
          const ang = (st.arm * Math.PI * 2) / 3 + st.dist * 0.032 - t * 0.9;
          const sx = Math.cos(ang) * st.dist;
          const sy = Math.sin(ang) * st.dist * 0.85;
          bCtx.beginPath();
          bCtx.arc(sx, sy, idx % 8 === 0 ? 3.5 : 1.6, 0, Math.PI * 2);
          bCtx.fillStyle = idx % 3 === 0 ? '#ffffff' : idx % 2 === 0 ? '#e879f9' : '#38bdf8';
          bCtx.shadowColor = '#e879f9';
          bCtx.shadowBlur = 8;
          bCtx.fill();
        });
        bCtx.restore();
      }

      // ==================== ĐỘ KIẾP LÔI VÂN (TRIBULATION LIGHTNING) ====================
      if (isTribulation) {
        const cloud = fCtx.createRadialGradient(cx, 24, 6, cx, 24, size * 0.48);
        cloud.addColorStop(0, 'rgba(88, 28, 135, 0.92)');
        cloud.addColorStop(0.6, 'rgba(15, 23, 42, 0.85)');
        cloud.addColorStop(1, 'transparent');
        fCtx.fillStyle = cloud;
        fCtx.fillRect(0, 0, size, size * 0.32);

        drawLightning(fCtx, cx - 22, 18, cx, cy - 10, '#fde047', 3.5);
        drawLightning(fCtx, cx + 28, 20, cx + 6, cy, '#38bdf8', 2.4);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [size, faction, auraColor, secondaryColor, skin.id, isTribulation]);

  const isSlashing = actionState === 'slash' || actionState === 'ultimate';
  const isPalming = actionState === 'palm';
  const isShielding = actionState === 'shield' || isTribulation;
  const eyeTopPercent = pose === 'standing' ? '20.5%' : '29.5%';

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* LAYER 1: Back Faction Aura Canvas */}
      <canvas
        ref={backCanvasRef}
        style={{ width: size, height: size }}
        className="absolute inset-0 pointer-events-none z-0"
      />

      {/* LAYER 1.5: Animated Moving Back Accessories (Wings / Dharma Wheel / Sword Sheath) Behind 2D Donghua Character! */}
      <svg
        viewBox="0 0 260 260"
        className="absolute inset-0 w-full h-full pointer-events-none z-[5] overflow-visible"
      >
        <defs>
          <linearGradient id="wingDemon" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fecaca" />
            <stop offset="0.28" stopColor="#ef4444" />
            <stop offset="1" stopColor="#450a0a" />
          </linearGradient>
          <linearGradient id="wingDragon" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff7ae" />
            <stop offset="0.38" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#7c2d12" />
          </linearGradient>
          <linearGradient id="wingCosmos" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dbeafe" />
            <stop offset="0.28" stopColor="#38bdf8" />
            <stop offset="0.58" stopColor="#a855f7" />
            <stop offset="1" stopColor="#e879f9" />
          </linearGradient>
          <linearGradient id="wingSword" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.42" stopColor="#67e8f9" />
            <stop offset="1" stopColor="#6366f1" />
          </linearGradient>
        </defs>

        {(backAccessory === 'demon_wings' || backAccessory === 'dragon_wings' || backAccessory === 'celestial_six_wings' || backAccessory === 'sword_wings') && (
          <g>
            {[-1, 1].map((side) => {
              const isRight = side === 1;
              const baseX = isRight ? 142 : 118;
              const wingGradient = backAccessory === 'demon_wings'
                ? 'url(#wingDemon)'
                : backAccessory === 'dragon_wings'
                ? 'url(#wingDragon)'
                : backAccessory === 'celestial_six_wings'
                ? 'url(#wingCosmos)'
                : 'url(#wingSword)';
              const glow = backAccessory === 'demon_wings'
                ? '#ef4444'
                : backAccessory === 'dragon_wings'
                ? '#fde047'
                : backAccessory === 'celestial_six_wings'
                ? '#e879f9'
                : '#67e8f9';

              return (
                <motion.g
                  key={side}
                  style={{ originX: `${baseX}px`, originY: '112px' }}
                  animate={{
                    rotate: isRight ? [5, -12, 5] : [-5, 12, -5],
                    scaleX: [1, 1.035, 1]
                  }}
                  transition={{ duration: 1.55, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <path
                    d={isRight
                      ? 'M142 112 C168 76 210 48 252 42 C248 76 236 98 212 112 C232 104 247 104 255 110 C236 124 214 132 184 134 C166 132 152 126 142 124 Z'
                      : 'M118 112 C92 76 50 48 8 42 C12 76 24 98 48 112 C28 104 13 104 5 110 C24 124 46 132 76 134 C94 132 108 126 118 124 Z'}
                    fill={wingGradient}
                    stroke={glow}
                    strokeWidth="1.7"
                    opacity="0.92"
                  />

                  {[0, 1, 2, 3].map((i) => (
                    <motion.path
                      key={`upper-${i}`}
                      d={isRight
                        ? `M ${146 + i * 2} 112 C ${166 + i * 18} ${88 - i * 10}, ${196 + i * 12} ${64 - i * 13}, ${248 - i * 5} ${46 - i * 3} C ${224 - i * 8} ${82 - i * 7}, ${194 - i * 2} ${106 - i * 3}, ${146 + i * 2} ${124 - i * 4} Z`
                        : `M ${114 - i * 2} 112 C ${94 - i * 18} ${88 - i * 10}, ${64 - i * 12} ${64 - i * 13}, ${12 + i * 5} ${46 - i * 3} C ${36 + i * 8} ${82 - i * 7}, ${66 + i * 2} ${106 - i * 3}, ${114 - i * 2} ${124 - i * 4} Z`}
                      fill={wingGradient}
                      stroke="#f8fafc"
                      strokeWidth="1.15"
                      opacity={0.78 - i * 0.08}
                      animate={{ y: [0, i % 2 ? -3 : 3, 0] }}
                      transition={{ duration: 1.3 + i * 0.12, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  ))}

                  {[0, 1, 2, 3, 4].map((i) => (
                    <motion.path
                      key={`lower-${i}`}
                      d={isRight
                        ? `M ${142 + i * 2} ${124 - i} C ${176 + i * 12} ${136 - i * 8}, ${206 + i * 8} ${154 - i * 9}, ${230 - i * 4} ${178 - i * 8} C ${204 - i * 5} ${162 - i * 4}, ${174 - i * 5} ${150 - i * 2}, ${140 + i * 2} ${132 - i} Z`
                        : `M ${118 - i * 2} ${124 - i} C ${84 - i * 12} ${136 - i * 8}, ${54 - i * 8} ${154 - i * 9}, ${30 + i * 4} ${178 - i * 8} C ${56 + i * 5} ${162 - i * 4}, ${86 + i * 5} ${150 - i * 2}, ${120 - i * 2} ${132 - i} Z`}
                      fill={wingGradient}
                      stroke="#f8fafc"
                      strokeWidth="1"
                      opacity={0.82 - i * 0.1}
                      animate={{ y: [0, -2 - i, 0] }}
                      transition={{ duration: 1.7 + i * 0.1, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  ))}

                  <circle cx={baseX} cy="112" r="4" fill="#ffffff" opacity="0.9" />
                  <circle cx={baseX} cy="112" r="9" fill="none" stroke={glow} strokeWidth="1.2" opacity="0.7" />
                </motion.g>
              );
            })}

            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.path
                key={`trail-${i}`}
                d={`M ${72 + i * 10} ${178 - i * 5} C ${45 + i * 8} ${190 + i * 3}, ${24 + i * 10} ${205 + i * 5}, ${12 + i * 7} ${224 + i * 3}`}
                fill="none"
                stroke={backAccessory === 'demon_wings' ? '#fb7185' : backAccessory === 'dragon_wings' ? '#fde68a' : '#c4b5fd'}
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.65"
                animate={{ pathLength: [0.2, 1, 0.2], opacity: [0.15, 0.75, 0.15] }}
                transition={{ duration: 1.8 + i * 0.12, repeat: Infinity, ease: 'easeInOut' }}
              />
            ))}
          </g>
        )}

        {backAccessory === 'thunder_drum_halo' && (
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            style={{ originX: '130px', originY: '115px' }}
          >
            {[0, 60, 120, 180, 240, 300].map((d) => (
              <g key={d} transform={`rotate(${d} 130 115)`}>
                <circle cx="130" cy="28" r="10" fill="#4c1d95" stroke="#fde047" strokeWidth="2.2" />
                <path d="M128 23 L133 28 L129 29 L132 34" fill="none" stroke="#fde047" strokeWidth="1.8" />
              </g>
            ))}
          </motion.g>
        )}
      </svg>

      {/* LAYER 2: HIGH-DETAIL 2D DONGHUA CHARACTER MODEL WITH PUPPET BREATHING, WIND SWAY & COMBAT LUNGE */}
      <motion.div
        animate={
          isSlashing
            ? {
                x: [0, -14, 48, 0],
                rotate: [0, -8, 12, 0],
                scale: [1, 1.05, 1.14, 1]
              }
            : isPalming
            ? {
                x: [0, -10, 32, 0],
                scale: [1, 0.96, 1.12, 1]
              }
            : {
                y: isMeditatingPulse ? [-4, -16, -4] : [0, -8, 0],
                scaleY: [1, 1.032, 1],
                rotate: [-1.1, 1.1, -1.1]
              }
        }
        transition={{
          duration: isSlashing || isPalming ? 0.48 : isMeditatingPulse ? 1.2 : 3.1,
          repeat: isSlashing || isPalming ? 0 : Infinity,
          ease: 'easeInOut'
        }}
        className={`relative z-10 flex items-center justify-center overflow-hidden ${
          pose === 'standing' ? 'w-[82%] h-[92%] rounded-2xl' : 'w-[80%] h-[80%] rounded-full'
        }`}
      >
        <img
          src={imageSrc}
          alt={skin.name || 'Nhân vật 2D'}
          className="w-full h-full object-contain mix-blend-lighten"
        />

        {/* Soft Edge Dissolve so dark `#0b0c10` background melts seamlessly into wings & aura */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              pose === 'standing'
                ? 'radial-gradient(ellipse 68% 76% at 50% 50%, transparent 56%, rgba(14,15,20,0.88) 90%, #0e0f14 100%)'
                : 'radial-gradient(circle, transparent 52%, rgba(14,15,20,0.78) 82%, #0e0f14 100%)'
          }}
        />

        {/* Blinking Spirit Eyes Glow */}
        <div
          style={{ top: eyeTopPercent }}
          className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-none z-20"
        >
          {[0, 1].map((idx) => (
            <motion.span
              key={idx}
              animate={{
                scaleY: isBlinking ? 0.05 : [1, 1.3, 1],
                opacity: isBlinking ? 0.08 : [0.55, 1, 0.55]
              }}
              transition={{ duration: isBlinking ? 0.12 : 2.1, repeat: isBlinking ? 0 : Infinity }}
              className="w-2 h-1 rounded-full"
              style={{
                backgroundColor: '#ffffff',
                boxShadow: `0 0 9px 2px ${auraColor}`
              }}
            />
          ))}
        </div>
      </motion.div>

      {/* Protective Dharma Shield Dome */}
      {isShielding && (
        <motion.div
          animate={{ scale: [0.95, 1.04, 0.95], opacity: [0.45, 0.8, 0.45] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="absolute inset-4 rounded-full border-2 border-dashed pointer-events-none z-25"
          style={{
            borderColor: auraColor,
            background: `radial-gradient(circle, ${auraColor}22 0%, transparent 70%)`,
            boxShadow: `0 0 28px ${auraColor}55`
          }}
        />
      )}

      {/* LAYER 3: Front Faction Qi & Tribulation Canvas */}
      <canvas
        ref={frontCanvasRef}
        style={{ width: size, height: size }}
        className="absolute inset-0 pointer-events-none z-20"
      />
    </div>
  );
}
