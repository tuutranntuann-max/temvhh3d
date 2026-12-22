import React, { useEffect, useRef } from 'react';

/**
 * Full-Stage 60FPS HTML5 Canvas Combat Skill & Ultimate VFX Overlay!
 * Stretches across the ENTIRE Battle Arena (or Động Phủ Demo Stage) so Sword Waves,
 * Giant Divine/Demonic Palm Prints, Rain of 18 Swords, Golden Dragon Charges,
 * Demonic Black Holes, and Boss Monster Projectiles fly dramatically across the whole screen
 * and explode on impact!
 */
export default function BattleSkillVfxOverlay({ vfxEvent }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!vfxEvent) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 800;
    const h = rect.height || 360;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const { actor = 'player', skill = 'slash', faction = 'sword', color } = vfxEvent;
    const isPlayer = actor === 'player';

    const startX = isPlayer ? w * 0.22 : w * 0.78;
    const targetX = isPlayer ? w * 0.78 : w * 0.22;
    const midY = h * 0.48;

    const primary =
      color ||
      (faction === 'demon'
        ? '#ef4444'
        : faction === 'thunder_dao'
        ? '#c084fc'
        : faction === 'dragon'
        ? '#f59e0b'
        : faction === 'cosmos'
        ? '#e879f9'
        : '#22d3ee');

    const sparks = [];
    const durationFrames = skill === 'ultimate' ? 62 : 42;
    let frame = 0;
    let raf;

    // Pre-generate Ultimate Rain Swords if sword ultimate
    const rainSwords = Array.from({ length: 16 }, (_, i) => ({
      delay: i * 1.8,
      sx: targetX - 180 + Math.random() * 140,
      sy: -60 - Math.random() * 80,
      tx: targetX - 55 + Math.random() * 110,
      ty: midY - 45 + Math.random() * 90
    }));

    const spawnExplosion = (ex, ey, count = 32) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const spd = 3 + Math.random() * 8;
        sparks.push({
          x: ex,
          y: ey,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2.5 + Math.random() * 4.5,
          life: 1
        });
      }
    };

    const drawGiantPalm = (x, y, scale, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale * (isPlayer ? 1 : -1), scale);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = primary;
      ctx.shadowBlur = 28;

      // Aura Mandala Behind Palm
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fillStyle = `${primary}44`;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // 5-Finger Sacred Giant Palm Print (Đại Thủ Ấn)
      ctx.beginPath();
      ctx.moveTo(-16, 26);
      ctx.bezierCurveTo(-28, 22, -30, 4, -22, -4);
      ctx.lineTo(-26, -28);
      ctx.bezierCurveTo(-26, -34, -18, -34, -16, -27);
      ctx.lineTo(-12, -10);
      ctx.lineTo(-8, -40);
      ctx.bezierCurveTo(-7, -47, 1, -47, 1, -40);
      ctx.lineTo(1, -12);
      ctx.lineTo(9, -42);
      ctx.bezierCurveTo(10, -49, 18, -48, 17, -40);
      ctx.lineTo(13, -10);
      ctx.lineTo(24, -33);
      ctx.bezierCurveTo(27, -38, 34, -35, 30, -27);
      ctx.lineTo(20, -3);
      ctx.lineTo(34, -11);
      ctx.bezierCurveTo(39, -14, 44, -8, 38, -2);
      ctx.lineTo(20, 18);
      ctx.bezierCurveTo(14, 29, -4, 31, -16, 26);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = primary;
      ctx.stroke();
      ctx.restore();
    };

    const drawCrescentSlash = (x, y, scale, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale * (isPlayer ? 1 : -1), scale);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = primary;
      ctx.shadowBlur = 26;

      ctx.beginPath();
      ctx.moveTo(-25, -82);
      ctx.quadraticCurveTo(68, 0, -25, 82);
      ctx.quadraticCurveTo(24, 0, -25, -82);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-15, -66);
      ctx.quadraticCurveTo(52, 0, -15, 66);
      ctx.quadraticCurveTo(26, 0, -15, -66);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    };

    const drawLightningPillar = (tx, ty, width = 8) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tx + (Math.random() - 0.5) * 40, 0);
      for (let i = 1; i < 8; i++) {
        ctx.lineTo(tx + (Math.random() - 0.5) * 48, (ty * i) / 8);
      }
      ctx.lineTo(tx, ty + 30);
      ctx.strokeStyle = primary;
      ctx.shadowColor = primary;
      ctx.shadowBlur = 24;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = width * 0.45;
      ctx.stroke();
      ctx.restore();
    };

    let exploded = false;

    const tick = () => {
      frame++;
      const progress = Math.min(1, frame / durationFrames);
      ctx.clearRect(0, 0, w, h);

      if (skill === 'slash') {
        // Phase 1 (0 -> 0.55): Giant Crescent Sword / Claw Wave rockets across arena!
        const flyP = Math.min(1, progress / 0.55);
        const curX = startX + (targetX - startX) * flyP;

        if (flyP < 1) {
          // Smooth Tapered Wake Trail (fades cleanly at both ends with NO sharp rectangular cut!)
          const wakeGrad = ctx.createLinearGradient(startX, midY, curX, midY);
          wakeGrad.addColorStop(0, 'rgba(0,0,0,0)');
          wakeGrad.addColorStop(0.25, `${primary}22`);
          wakeGrad.addColorStop(1, `${primary}88`);
          ctx.save();
          ctx.strokeStyle = wakeGrad;
          ctx.lineCap = 'round';
          ctx.lineWidth = 42;
          ctx.beginPath();
          ctx.moveTo(startX, midY);
          ctx.lineTo(curX, midY);
          ctx.stroke();
          ctx.restore();

          drawCrescentSlash(curX, midY, 0.9 + flyP * 0.45, 1);
          sparks.push({
            x: curX,
            y: midY + (Math.random() - 0.5) * 70,
            vx: (isPlayer ? -1 : 1) * (2 + Math.random() * 3),
            vy: (Math.random() - 0.5) * 3,
            r: 2 + Math.random() * 3,
            life: 0.9
          });
        } else {
          if (!exploded) {
            exploded = true;
            spawnExplosion(targetX, midY, 36);
          }
          // Giant X-Slash Impact Scar on Target!
          const fade = 1 - (progress - 0.55) / 0.45;
          ctx.save();
          ctx.globalAlpha = Math.max(0, fade);
          ctx.strokeStyle = '#ffffff';
          ctx.shadowColor = primary;
          ctx.shadowBlur = 24;
          ctx.lineWidth = 7 * fade;
          ctx.beginPath();
          ctx.moveTo(targetX - 65, midY - 65);
          ctx.lineTo(targetX + 65, midY + 65);
          ctx.moveTo(targetX + 65, midY - 65);
          ctx.lineTo(targetX - 65, midY + 65);
          ctx.stroke();

          // Shockwave Ring
          ctx.beginPath();
          ctx.arc(targetX, midY, 25 + (1 - fade) * 85, 0, Math.PI * 2);
          ctx.strokeStyle = primary;
          ctx.lineWidth = 4 * fade;
          ctx.stroke();
          ctx.restore();
        }
      } else if (skill === 'palm') {
        // Giant Blazing Energy Beam + 5-Finger Divine/Demonic Palm Seal!
        const flyP = Math.min(1, progress / 0.58);
        const curX = startX + (targetX - startX) * flyP;

        // Smooth Rounded & Tapered Qi Energy Stream (NO rectangular sharp left cut!)
        const beamAlpha = flyP < 1 ? 0.9 : Math.max(0, 1 - (progress - 0.58) / 0.42);
        ctx.save();
        ctx.globalAlpha = beamAlpha;
        const horizGrad = ctx.createLinearGradient(startX, midY, curX, midY);
        horizGrad.addColorStop(0, 'rgba(0,0,0,0)');
        horizGrad.addColorStop(0.18, `${primary}88`);
        horizGrad.addColorStop(1, primary);

        ctx.shadowColor = primary;
        ctx.shadowBlur = 24;
        ctx.lineCap = 'round';

        // Outer glowing stream
        ctx.strokeStyle = horizGrad;
        ctx.lineWidth = 34;
        ctx.beginPath();
        ctx.moveTo(startX, midY);
        ctx.lineTo(curX, midY);
        ctx.stroke();

        // Inner white-hot core stream
        const coreGrad = ctx.createLinearGradient(startX, midY, curX, midY);
        coreGrad.addColorStop(0, 'rgba(255,255,255,0)');
        coreGrad.addColorStop(0.25, 'rgba(255,255,255,0.65)');
        coreGrad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(startX, midY);
        ctx.lineTo(curX, midY);
        ctx.stroke();
        ctx.restore();

        drawGiantPalm(curX, midY, 0.85 + flyP * 0.55, beamAlpha);

        if (flyP >= 1 && !exploded) {
          exploded = true;
          spawnExplosion(targetX, midY, 42);
        }
      } else if (skill === 'shield') {
        // Radiant Healing Dharma Lotus & Dome around Caster
        const fade = Math.sin(progress * Math.PI);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#34d399';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 24;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(startX, midY, 65 + progress * 25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (frame % 3 === 0) {
          sparks.push({
            x: startX + (Math.random() - 0.5) * 100,
            y: midY + 50,
            vx: 0,
            vy: -3.5,
            r: 3.5,
            life: 1,
            col: '#34d399'
          });
        }
      } else if (skill === 'ultimate') {
        // FULL-ARENA CINEMATIC FACTION ULTIMATE!
        ctx.fillStyle = `rgba(5, 4, 12, ${0.42 * Math.sin(progress * Math.PI)})`;
        ctx.fillRect(0, 0, w, h);

        if (faction === 'sword') {
          // Vạn Kiếm Quy Tông: 16 Giant Glowing Swords Rain Down onto Boss!
          rainSwords.forEach((rs) => {
            const localF = Math.max(0, Math.min(1, (frame - rs.delay) / 18));
            if (localF <= 0) return;
            const sx = rs.sx + (rs.tx - rs.sx) * localF;
            const sy = rs.sy + (rs.ty - rs.sy) * localF;
            const ang = Math.atan2(rs.ty - rs.sy, rs.tx - rs.sx);
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(ang);
            ctx.shadowColor = primary;
            ctx.shadowBlur = 18;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-35, -3.5, 70, 7);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-38, -11, 5, 22);
            ctx.restore();
            if (localF >= 0.95 && Math.random() < 0.35) {
              spawnExplosion(rs.tx, rs.ty, 6);
            }
          });
        } else if (faction === 'demon') {
          // Huyết Hải Thôn Thiên: Giant Swirling Black-Crimson Abyssal Vortex under Boss!
          const r = 35 + Math.sin(progress * Math.PI) * 85;
          const g = ctx.createRadialGradient(targetX, midY, 5, targetX, midY, r);
          g.addColorStop(0, '#000000');
          g.addColorStop(0.55, '#dc2626');
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(targetX, midY, r, 0, Math.PI * 2);
          ctx.fill();
          drawCrescentSlash(targetX, midY, 1.4, Math.sin(progress * Math.PI));
          if (frame % 4 === 0) spawnExplosion(targetX, midY, 10);
        } else if (faction === 'thunder_dao') {
          // Cửu Trọng Thần Lôi Phạt: Multiple Giant Violet-Gold Thunder Pillars Crashing Down!
          if (frame % 2 === 0) {
            drawLightningPillar(targetX - 35 + Math.random() * 70, midY, 9);
            drawLightningPillar(targetX - 20 + Math.random() * 40, midY, 6);
            spawnExplosion(targetX, midY, 8);
          }
        } else if (faction === 'dragon') {
          // Hoàng Kim Chân Long Phá: Colossal Golden Coiling Dragon Charges Across Entire Screen!
          const headX = startX + (targetX + 80 - startX) * progress;
          for (let seg = 0; seg < 26; seg++) {
            const sx = headX - seg * 16;
            const sy = midY + Math.sin(frame * 0.35 - seg * 0.45) * 36;
            ctx.save();
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(6, 28 - seg * 0.8), 0, Math.PI * 2);
            ctx.fillStyle = seg === 0 ? '#ffffff' : seg < 8 ? '#fde047' : '#f59e0b';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 24;
            ctx.fill();
            ctx.restore();
          }
          if (Math.abs(headX - targetX) < 40) spawnExplosion(targetX, midY, 14);
        } else {
          // Đạp Thiên Tinh Hà Diệt: Giant Descending God Palm + Supernova Galaxy!
          const dropY = -60 + (midY + 60) * Math.min(1, progress / 0.55);
          ctx.save();
          ctx.translate(targetX, dropY);
          ctx.rotate(Math.PI / 2);
          ctx.restore();
          drawGiantPalm(targetX, dropY, 1.75, Math.sin(progress * Math.PI));
          if (progress > 0.5 && frame % 4 === 0) spawnExplosion(targetX, midY, 14);
        }
      }

      // Update & Draw Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.045;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = sp.col || (i % 2 === 0 ? '#ffffff' : primary);
        ctx.shadowColor = sp.col || primary;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (frame < durationFrames || sparks.length > 0) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [vfxEvent]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
    />
  );
}
