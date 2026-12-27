import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Sparkles, ArrowLeft, RotateCcw, Flame } from 'lucide-react';
import { getSkinAsset } from './AnimatedSkinAura';
import { SECT_SKILL_SETS, getSectSkillSet } from '../data/sectSkills';

const W = 960;
const H = 500;
const PLAYER_POS = { x: 245, y: 345 };
const BOSS_POS = { x: 715, y: 185 };

export default function ThuyMacBossArena({ boss, user, onVictory, onExit }) {
  const canvasRef = useRef(null);
  const vfxImgsRef = useRef({});
  const vfxRef = useRef({
    particles: [],
    slashes: [],
    beams: [],
    jaws: [],
    bolts: [],
    rings: [],
    swords: [],
    sprites: [], // High-detail true-alpha painted VFX sprites (scale, rotate, fade, drop!)
    specials: [],
    time: 0
  });

  const activeSect = getSectSkillSet(user?.thuyMac?.sectId || 'lac_van_tong');
  const equippedSkillIds = Array.isArray(user?.thuyMac?.equippedSkills) ? user.thuyMac.equippedSkills : [];
  const learnedMoves = Object.values(SECT_SKILL_SETS).flatMap((skillSet) =>
    skillSet.moves.map((move) => ({ ...move, sectName: skillSet.sectName }))
  );
  const equippedMoves = equippedSkillIds
    .map((skillId) => learnedMoves.find((move) => move.id === skillId))
    .filter(Boolean);
  const hasBlackDragonSkill =
    user?.role === 'admin' ||
    (Array.isArray(user?.thuyMac?.learnedSkills) && user.thuyMac.learnedSkills.includes('skill_black_dragon_slash'));
  const blackDragonSecretMove = {
    id: 'skill_black_dragon_slash',
    name: 'Hắc Long Diệt Thiên Trảm',
    sectName: 'Long Kiếm Tuyệt Học',
    desc: 'Tuyệt kỹ rơi từ Boss (10%)! Triệu hồi Hắc Long Kiếm Khí trảm thiên.',
    mpCost: 35,
    cooldown: 3,
    mult: 2.45,
    color: '#eab308',
    vfx: 'black_dragon_skill'
  };
  const activeMoves = [
    ...(hasBlackDragonSkill ? [blackDragonSecretMove] : []),
    ...equippedMoves,
    ...activeSect.moves
      .filter((move) => !equippedSkillIds.includes(move.id))
      .map((move) => ({ ...move, sectName: activeSect.sectName }))
  ].slice(0, 4);

  const combatPower = Math.max(140, Number(user?.combatPower) || 160);
  const recommendedPower = Math.max(120, Number(boss?.recommendedPower) || 150);
  const powerRatio = Math.min(1.15, Math.max(0.28, combatPower / recommendedPower));
  const bossPressure = combatPower < recommendedPower
    ? Math.min(2.15, Math.pow(recommendedPower / Math.max(100, combatPower), 0.45))
    : 1;
  const canCot = user?.thuyMac?.stats?.canCot || 12;
  const playerMaxHp = Math.max(240, 180 + canCot * 14);
  const bossMaxHp = Math.round(Math.max(1800, Number(boss?.maxHp) || 1800) * 1.45);

  const [playerHp, setPlayerHp] = useState(playerMaxHp);
  const [playerMp, setPlayerMp] = useState(100);
  const [bossHp, setBossHp] = useState(bossMaxHp);
  const [moveCooldowns, setMoveCooldowns] = useState({}); // { [moveId]: turnsLeft }
  const [turn, setTurn] = useState('player');
  const [battleText, setBattleText] = useState(
    `【${boss?.name || 'Ma Lang Hỏa Thần'}】 xuất hiện! Tâm pháp 【${activeSect.mindMethod}】 đã kích hoạt — Chọn chiêu thức môn phái!`
  );
  const [playerAnim, setPlayerAnim] = useState('idle');
  const [bossAnim, setBossAnim] = useState('idle');
  const [screenShake, setScreenShake] = useState(false);
  const [ultimateBanner, setUltimateBanner] = useState(null); // { name, sect, color }
  const [impactFlash, setImpactFlash] = useState(false);
  const [activeWebpVfx, setActiveWebpVfx] = useState(null); // { src, target: 'boss'|'player', id }
  const [floatingTag, setFloatingTag] = useState(null);
  const bossTurnCountRef = useRef(0);
  const victoryTriggeredRef = useRef(false);

  const isVoidDragon = boss?.id === 'boss_void_thunder_dragon';
  const isNineHeadDragon = boss?.id === 'boss_cuu_dau_long_xa';
  const bossImage = isVoidDragon
    ? (bossAnim === 'claw' || bossAnim === 'lunge_bite'
        ? (boss?.clawImage || '/assets/thuymac/bosses/boss_void_thunder_dragon_claw.gif')
        : bossAnim === 'breath'
        ? (boss?.castImage || '/assets/thuymac/bosses/boss_void_thunder_dragon_cast.gif')
        : (boss?.image || '/assets/thuymac/bosses/boss_void_thunder_dragon_idle.gif'))
    : isNineHeadDragon
    ? (bossAnim === 'claw' || bossAnim === 'lunge_bite' || bossAnim === 'breath'
        ? (boss?.attackImage || '/assets/thuymac/bosses/boss_cuu_dau_long_xa_atk.png')
        : (boss?.image || '/assets/thuymac/bosses/boss_cuu_dau_long_xa.png'))
    : (boss?.image || '/assets/thuymac/boss_ma_lang.png');
  const playerImage = getSkinAsset(user?.equippedSkin || 'skin_default', 'stand', '/assets/thuymac/cultivator_stand.png');

  const triggerShake = (ms = 360) => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), ms);
  };

  const showFloat = (target, text, color) => {
    setFloatingTag({ target, text, color, id: Date.now() + Math.random() });
  };

  const triggerWebpVfx = (src, target, durationMs = 1100) => {
    const id = Date.now() + Math.random();
    setActiveWebpVfx({ src, target, id });
    setTimeout(() => {
      setActiveWebpVfx((prev) => (prev && prev.id === id ? null : prev));
    }, durationMs);
  };

  // ==================== 60FPS CANVAS VFX ENGINE (ALL 6 SECTS + BOSS HELLFIRE) ====================
  useEffect(() => {
    const spriteMap = {
      lac_van: '/assets/thuymac/vfx/vfx_lac_van.png',
      bach_thao: '/assets/thuymac/vfx/vfx_bach_thao.png',
      do_the: '/assets/thuymac/vfx/vfx_do_the.png',
      dieu_am: '/assets/thuymac/vfx/vfx_dieu_am.png',
      hoang_phong: '/assets/thuymac/vfx/vfx_hoang_phong.png',
      han_bang: '/assets/thuymac/vfx/vfx_han_bang.png'
    };
    Object.entries(spriteMap).forEach(([k, src]) => {
      const im = new Image();
      im.src = src;
      vfxImgsRef.current[k] = im;
    });

    let rafId = 0;
    let last = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const vfx = vfxRef.current;
      vfx.time += dt;

      // Ambient themed particles around Boss (ink drops / gold sparks / hellfire embers)
      if (Math.random() < 0.45) {
        const primary = boss?.color || '#2dd4bf';
        const secondary = boss?.secondaryColor || '#a5f3fc';
        vfx.particles.push({
          x: BOSS_POS.x + (Math.random() - 0.5) * 195,
          y: BOSS_POS.y + (Math.random() - 0.3) * 120,
          vx: (Math.random() - 0.5) * 32,
          vy: -32 - Math.random() * 52,
          r: 2.5 + Math.random() * 4.5,
          color: Math.random() > 0.35 ? primary : secondary,
          life: 0.9,
          maxLife: 1.4
        });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, W, H);

        // 1. Particles
        for (let i = vfx.particles.length - 1; i >= 0; i--) {
          const p = vfx.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) { vfx.particles.splice(i, 1); continue; }
          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 12;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. Shockwave Rings
        for (let i = vfx.rings.length - 1; i >= 0; i--) {
          const r = vfx.rings[i];
          r.life -= dt;
          if (r.life <= 0) { vfx.rings.splice(i, 1); continue; }
          const prog = 1 - r.life / r.maxLife;
          ctx.save();
          ctx.globalAlpha = 1 - prog;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = (r.width || 6) * (1 - prog);
          ctx.shadowBlur = 16;
          ctx.shadowColor = r.color;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.startR + (r.endR - r.startR) * prog, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3. Flying Projectiles (Swords / Ice Shards / Blood Spikes)
        for (let i = vfx.swords.length - 1; i >= 0; i--) {
          const s = vfx.swords[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          if (s.life <= 0) { vfx.swords.splice(i, 1); continue; }
          const angle = Math.atan2(s.vy, s.vx);
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(angle);
          ctx.shadowBlur = 14;
          ctx.shadowColor = s.color || '#38bdf8';
          ctx.strokeStyle = s.color || '#38bdf8';
          ctx.lineWidth = s.width || 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-34, 0);
          ctx.lineTo(28, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-24, 0);
          ctx.lineTo(30, 0);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Crescent Slashes & Claw Marks
        for (let i = vfx.slashes.length - 1; i >= 0; i--) {
          const sl = vfx.slashes[i];
          sl.life -= dt;
          if (sl.life <= 0) { vfx.slashes.splice(i, 1); continue; }
          const prog = 1 - sl.life / sl.maxLife;
          ctx.save();
          ctx.translate(sl.x, sl.y);
          ctx.rotate(sl.angle);
          ctx.globalAlpha = Math.sin(prog * Math.PI);
          ctx.shadowBlur = 22;
          ctx.shadowColor = sl.glow || sl.color;
          if (sl.kind === 'claw') {
            for (let k = -1; k <= 1; k++) {
              const offset = k * 34;
              const sweep = Math.min(1, prog * 1.9);
              ctx.strokeStyle = sl.color;
              ctx.lineWidth = 14 * (1 - prog * 0.45);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-95, offset - 14);
              ctx.quadraticCurveTo(0, offset + 12, -95 + 195 * sweep, offset - 6);
              ctx.stroke();
              ctx.strokeStyle = '#ecfeff';
              ctx.lineWidth = 4.5 * (1 - prog * 0.4);
              ctx.beginPath();
              ctx.moveTo(-88, offset - 12);
              ctx.quadraticCurveTo(0, offset + 10, -88 + 185 * sweep, offset - 5);
              ctx.stroke();
            }
          } else {
            ctx.strokeStyle = sl.color;
            ctx.lineWidth = 18 * (1 - prog * 0.5);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, sl.radius || 95, -1.15, -1.15 + 2.3 * Math.min(1, prog * 1.7));
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 5.5 * (1 - prog * 0.4);
            ctx.beginPath();
            ctx.arc(0, 0, (sl.radius || 95) + 4, -1.05, -1.05 + 2.1 * Math.min(1, prog * 1.7));
            ctx.stroke();
          }
          ctx.restore();
        }

        // 5. Hellfire Breath Stream
        for (let i = vfx.beams.length - 1; i >= 0; i--) {
          const bm = vfx.beams[i];
          bm.life -= dt;
          if (bm.life <= 0) { vfx.beams.splice(i, 1); continue; }
          const prog = 1 - bm.life / bm.maxLife;
          const reach = Math.min(1, prog * 2.6);
          const endX = bm.x1 + (bm.x2 - bm.x1) * reach;
          const endY = bm.y1 + (bm.y2 - bm.y1) * reach;
          ctx.save();
          ctx.globalAlpha = prog > 0.78 ? (1 - prog) / 0.22 : 0.95;
          ctx.shadowBlur = 28;
          ctx.shadowColor = '#06b6d4';
          const grad = ctx.createLinearGradient(bm.x1, bm.y1, endX, endY);
          grad.addColorStop(0, '#ecfeff');
          grad.addColorStop(0.4, '#2dd4bf');
          grad.addColorStop(0.8, '#0284c7');
          grad.addColorStop(1, 'rgba(15, 23, 42, 0.15)');
          ctx.strokeStyle = grad;
          ctx.lineCap = 'round';
          ctx.lineWidth = 46 + Math.sin(vfx.time * 40) * 10;
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          ctx.strokeStyle = '#f0fdfa';
          ctx.lineWidth = 18;
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          ctx.restore();
        }

        // 6. Spectral Wolf Jaws Chomp
        for (let i = vfx.jaws.length - 1; i >= 0; i--) {
          const jw = vfx.jaws[i];
          jw.life -= dt;
          if (jw.life <= 0) { vfx.jaws.splice(i, 1); continue; }
          const prog = 1 - jw.life / jw.maxLife;
          const openGap = Math.max(0, 52 * (1 - Math.min(1, prog * 2.2)));
          ctx.save();
          ctx.translate(jw.x, jw.y);
          ctx.globalAlpha = prog > 0.7 ? (1 - prog) / 0.3 : 1;
          ctx.fillStyle = '#2dd4bf';
          ctx.strokeStyle = '#ecfeff';
          ctx.lineWidth = 3;
          ctx.shadowBlur = 22;
          ctx.shadowColor = '#06b6d4';
          for (let f = -2; f <= 2; f++) {
            ctx.beginPath();
            ctx.moveTo(f * 26 - 12, -openGap - 40);
            ctx.lineTo(f * 26 + 12, -openGap - 40);
            ctx.lineTo(f * 26, -openGap + 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(f * 26 - 12, openGap + 40);
            ctx.lineTo(f * 26 + 12, openGap + 40);
            ctx.lineTo(f * 26, openGap - 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // 7. HIGH-DETAIL TRUE-ALPHA PAINTED VFX SPRITES (MODERN GAME ADDITIVE GLOW!)
        for (let i = vfx.sprites.length - 1; i >= 0; i--) {
          const sp = vfx.sprites[i];
          sp.life -= dt;
          if (sp.life <= 0) { vfx.sprites.splice(i, 1); continue; }
          const im = vfxImgsRef.current[sp.key];
          if (!im || !im.complete || !im.naturalWidth) continue;
          const prog = 1 - sp.life / sp.maxLife;
          const alpha = prog < 0.16 ? prog / 0.16 : prog > 0.72 ? (1 - prog) / 0.28 : 1;
          const scale = (sp.startScale || 0.45) + ((sp.endScale || 1.32) - (sp.startScale || 0.45)) * Math.min(1, prog * 1.5);
          const yOff = sp.drop ? -160 * (1 - Math.min(1, prog * 2.3)) : 0;
          const rot = (sp.rotSpeed || 0) * prog;
          ctx.save();
          ctx.translate(sp.x, sp.y + yOff);
          ctx.rotate(rot);
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          const sz = (sp.size || 320) * scale;
          // Base crisp painted layer
          ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz);
          // Additive luminous game-engine glow pass
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.max(0, Math.min(0.65, alpha * 0.65));
          ctx.drawImage(im, -sz * 0.54, -sz * 0.54, sz * 1.08, sz * 1.08);
          ctx.restore();
        }

        // 8. BESPOKE SECT ULTIMATE & SIGNATURE SPECIALS!
        for (let i = vfx.specials.length - 1; i >= 0; i--) {
          const sp = vfx.specials[i];
          sp.life -= dt;
          if (sp.life <= 0) { vfx.specials.splice(i, 1); continue; }
          const prog = 1 - sp.life / sp.maxLife;

          ctx.save();
          if (sp.kind === 'giant_cloud_sword') {
            // Vạn Vân Quy Tông: Colossal Cloud Greatsword slamming straight down from heaven!
            const dropY = -140 + Math.min(1, prog * 2.1) * (sp.y + 150);
            ctx.translate(sp.x, dropY);
            ctx.globalAlpha = prog > 0.78 ? (1 - prog) / 0.22 : 1;
            ctx.shadowBlur = 32;
            ctx.shadowColor = '#38bdf8';
            ctx.fillStyle = '#e0f2fe';
            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, 70);
            ctx.lineTo(34, -20);
            ctx.lineTo(24, -180);
            ctx.lineTo(-24, -180);
            ctx.lineTo(-34, -20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-56, -192, 112, 18);
            ctx.fillRect(-12, -235, 24, 45);
          } else if (sp.kind === 'mandala_bloom') {
            // Cửu U Mạn Đà La: 12-petal glowing giant emerald-violet flower blooming!
            ctx.translate(sp.x, sp.y + 10);
            ctx.rotate(prog * 1.4);
            const scale = Math.min(1.15, prog * 2.2);
            ctx.scale(scale, scale);
            ctx.globalAlpha = Math.sin(prog * Math.PI);
            for (let k = 0; k < 12; k++) {
              ctx.rotate((Math.PI * 2) / 12);
              ctx.fillStyle = k % 2 === 0 ? 'rgba(16, 185, 129, 0.65)' : 'rgba(168, 85, 247, 0.65)';
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(32, -60, 0, -125);
              ctx.quadraticCurveTo(-32, -60, 0, 0);
              ctx.fill();
              ctx.stroke();
            }
          } else if (sp.kind === 'hell_lotus_domain') {
            // Hồng Liên Nghiệp Hỏa: Crimson-Black Domain Lotus erupting under Boss!
            ctx.translate(sp.x, sp.y + 35);
            ctx.globalAlpha = Math.sin(prog * Math.PI);
            const r = 40 + prog * 140;
            const g = ctx.createRadialGradient(0, 0, 10, 0, 0, r);
            g.addColorStop(0, '#000000');
            g.addColorStop(0.5, 'rgba(185, 28, 28, 0.85)');
            g.addColorStop(0.85, 'rgba(239, 68, 68, 0.65)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 1.2, r * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.rotate(prog * 3);
            for (let k = 0; k < 8; k++) {
              ctx.rotate(Math.PI / 4);
              ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(26, -55, 0, -110 * Math.min(1, prog * 2));
              ctx.quadraticCurveTo(-26, -55, 0, 0);
              ctx.fill();
              ctx.stroke();
            }
          } else if (sp.kind === 'ten_notes_slash') {
            // Thập Diện Mai Phục: 10 glowing musical runes converging and slicing inward!
            const rad = Math.max(12, 175 * (1 - prog * 1.15));
            ctx.globalAlpha = Math.sin(prog * Math.PI);
            ctx.font = 'bold 34px serif';
            ctx.textAlign = 'center';
            ctx.shadowBlur = 18;
            ctx.shadowColor = '#d946ef';
            for (let k = 0; k < 10; k++) {
              const a = (Math.PI * 2 * k) / 10 + prog * 3.5;
              const nx = sp.x + Math.cos(a) * rad;
              const ny = sp.y + Math.sin(a) * rad * 0.8;
              ctx.fillStyle = k % 2 === 0 ? '#f0abfc' : '#fde047';
              ctx.fillText(k % 2 === 0 ? '♪' : '♫', nx, ny);
            }
          } else if (sp.kind === 'sandstorm_vortex') {
            // Hoàng Phong Thiên Trận: Swirling Golden Sandstorm Cyclone!
            ctx.translate(sp.x, sp.y + 40);
            ctx.globalAlpha = Math.sin(prog * Math.PI);
            for (let ring = 0; ring < 7; ring++) {
              const ry = -ring * 24;
              const rx = 45 + ring * 18 + Math.sin(vfx.time * 25 + ring) * 10;
              ctx.strokeStyle = ring % 2 === 0 ? '#eab308' : '#b45309';
              ctx.lineWidth = 7 - ring * 0.6;
              ctx.beginPath();
              ctx.ellipse(0, ry, rx, rx * 0.3, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (sp.kind === 'absolute_zero') {
            // Vạn Lý Băng Phong – Tuyệt Đối Linh Độ: Giant Ice Crystal encasement → Shatter!
            ctx.translate(sp.x, sp.y);
            ctx.globalAlpha = prog < 0.72 ? 0.88 : (1 - prog) / 0.28;
            const sz = prog < 0.72 ? Math.min(1, prog * 2.4) * 115 : 115 + (prog - 0.72) * 140;
            ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 4;
            ctx.shadowBlur = 26;
            ctx.shadowColor = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(0, -sz);
            ctx.lineTo(sz * 0.75, -sz * 0.2);
            ctx.lineTo(sz * 0.5, sz * 0.85);
            ctx.lineTo(-sz * 0.5, sz * 0.85);
            ctx.lineTo(-sz * 0.75, -sz * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (sp.kind === 'vine_bind') {
            // Đằng Mạn Triền Thân: Emerald thorny vines wrapping upward
            ctx.translate(sp.x, sp.y + 45);
            ctx.globalAlpha = Math.sin(prog * Math.PI);
            ctx.strokeStyle = '#16a34a';
            ctx.lineWidth = 8;
            for (let v = -2; v <= 2; v++) {
              ctx.beginPath();
              ctx.moveTo(v * 26, 20);
              ctx.bezierCurveTo(v * 40 - 30, -30, v * 10 + 30, -80, v * 18, -125 * Math.min(1, prog * 2));
              ctx.stroke();
            }
          } else if (sp.kind === 'earth_fissure') {
            // Địa Liệt Sơn Băng: Jagged earth-cracking fissure
            ctx.translate(sp.x, sp.y + 45);
            ctx.globalAlpha = Math.sin(prog * Math.PI);
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(-120, 20);
            ctx.lineTo(-50, -10);
            ctx.lineTo(10, 15);
            ctx.lineTo(65, -20);
            ctx.lineTo(130, 10);
            ctx.stroke();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const burstParticles = (x, y, colors, count = 28) => {
    const arr = Array.isArray(colors) ? colors : [colors];
    const vfx = vfxRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 220;
      vfx.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 5.5,
        color: arr[i % arr.length],
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85
      });
    }
  };

  const tickCooldowns = (justUsedMoveId = null, justUsedCooldown = 0) => {
    setMoveCooldowns((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v > 1) next[k] = v - 1;
      }
      if (justUsedMoveId && justUsedCooldown > 0) {
        next[justUsedMoveId] = justUsedCooldown;
      }
      return next;
    });
  };

  // ==================== BOSS TURN AI ====================
  const runBossTurn = (currentPlayerHp, moveEffects = {}, latestBossHp = bossHp) => {
    setTurn('boss');
    const isBossEnraged = latestBossHp <= bossMaxHp * 0.4;
    const stunResistChance = isBossEnraged ? 0.5 : 0.25;
    if (moveEffects.bossStunned && Math.random() >= stunResistChance) {
      setBattleText(`❄️ Boss 【${boss?.name}】 đang bị Khống Chế / Đóng Băng, mất lượt tấn công!`);
      setTimeout(() => {
        setPlayerMp((m) => Math.min(100, m + 12));
        setTurn('player');
      }, 950);
      return;
    }

    const moveIdx = bossTurnCountRef.current % (isVoidDragon ? 4 : 3);
    bossTurnCountRef.current += 1;
    const rageMult = isBossEnraged ? 1.35 : 1;
    const heavySkillMult = isVoidDragon && moveIdx === 3 ? 1.25 : 1;
    const rawDmg = Math.round(playerMaxHp * (0.24 + Math.random() * 0.11) * bossPressure * rageMult * heavySkillMult);
    let finalDmg = moveEffects.guard ? Math.round(rawDmg * 0.5) : rawDmg;
    if (moveEffects.evade && Math.random() < 0.45) {
      finalDmg = 0;
    }

    const vfx = vfxRef.current;
    const finishHit = () => {
      if (finalDmg === 0) {
        showFloat('player', '💨 NÉ ĐÒN!', '#0284c7');
        setBattleText(`💨 Nhờ 【Vân Bộ Phiêu Miểu】, đạo hữu để lại tàn ảnh mây trắng né trọn đòn đánh!`);
      } else {
        setPlayerAnim('hit');
        triggerShake(380);
        showFloat('player', `${isVoidDragon ? '⚡' : '🔥'} -${finalDmg}`, isVoidDragon ? '#9333ea' : '#dc2626');
        if (moveEffects.reflect) {
          const refDmg = Math.round(finalDmg * 1.35);
          setBossHp((hp) => Math.max(1, hp - refDmg));
          showFloat('boss', `🛡️ Phản -${refDmg}`, '#ca8a04');
        }
      }
      const nextHp = Math.max(0, currentPlayerHp - finalDmg);
      setPlayerHp(nextHp);
      setTimeout(() => {
        setBossAnim('idle');
        setPlayerAnim('idle');
        if (nextHp <= 0) {
          setTurn('defeat');
          setBattleText(`Đạo hữu đã trọng thương trước 【${boss?.name}】! Hãy tu luyện thêm cảnh giới hoặc bấm Tái Chiến để phục thù.`);
          return;
        }
        setPlayerMp((m) => Math.min(100, m + 12));
        setTurn('player');
        setBattleText(`Đến lượt bạn! Chọn chiêu thức của 【${activeSect.sectName}】.`);
      }, 580);
    };

    if (isVoidDragon) {
      if (moveIdx === 0) {
        setBattleText(`⚡ ${boss?.name} tung 【Hư Không Lôi Tuyền】!`);
        setBossAnim('breath');
        setTimeout(() => {
          triggerWebpVfx('/assets/thuymac/vfx/void_thunder_vortex.gif', 'player', 1200);
          burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#38bdf8', '#a855f7', '#e0f2fe'], 36);
          finishHit();
        }, 380);
      } else if (moveIdx === 1) {
        setBattleText(`💥 ${boss?.name} vung trảo tung 【Tử Lôi Bộc Phá】!`);
        setBossAnim('claw');
        setTimeout(() => {
          triggerWebpVfx('/assets/thuymac/vfx/void_thunder_burst.gif', 'player', 1200);
          burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#a855f7', '#38bdf8'], 38);
          finishHit();
        }, 360);
      } else if (moveIdx === 2) {
        setBattleText(`🌌 ${boss?.name} lao tới tung 【Toái Không Lôi Trảm】!`);
        setBossAnim('lunge_bite');
        setTimeout(() => {
          triggerWebpVfx('/assets/thuymac/vfx/void_thunder_shatter.gif', 'player', 1200);
          vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 20, endR: 150, color: '#a855f7', width: 8, life: 0.5, maxLife: 0.5 });
          burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#c084fc', '#38bdf8', '#ffffff'], 42);
          finishHit();
        }, 420);
      } else {
        setBattleText(`🌩️ ${boss?.name} triệu hồi tuyệt kỹ 【Cửu Thiên Thần Lôi Trụ】!`);
        setBossAnim('breath');
        setTimeout(() => {
          triggerWebpVfx('/assets/thuymac/vfx/void_thunder_pillar.gif', 'player', 1350);
          vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 25, endR: 175, color: '#38bdf8', width: 10, life: 0.55, maxLife: 0.55 });
          burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#38bdf8', '#a855f7', '#fef08a'], 50);
          finishHit();
        }, 400);
      }
      return;
    }

    if (isNineHeadDragon) {
      setBattleText(`🐉 ${boss?.name} chín đầu cùng gầm, tung 【Cửu Đầu Hư Không Loạn Vũ】!`);
      setBossAnim(moveIdx === 2 ? 'lunge_bite' : 'breath');
      setTimeout(() => {
        triggerWebpVfx('/assets/thuymac/vfx/cuu_dau_long_xa_vfx.gif', 'player', 1250);
        vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 20, endR: 160, color: '#8b5cf6', width: 9, life: 0.55, maxLife: 0.55 });
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#8b5cf6', '#06b6d4', '#e0f2fe'], 42);
        finishHit();
      }, 380);
      return;
    }

    if (moveIdx === 0) {
      setBattleText(`🔥 ${boss?.name} tung 【Cào Ra Lửa Địa Ngục】!`);
      setBossAnim('claw');
      setTimeout(() => {
        triggerWebpVfx('/assets/thuymac/vfx/spectral-hellfire-burst.webp', 'player', 1100);
        vfx.slashes.push({ kind: 'claw', x: PLAYER_POS.x + 10, y: PLAYER_POS.y - 10, angle: -0.55, color: '#14b8a6', glow: '#2dd4bf', life: 0.62, maxLife: 0.62 });
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#2dd4bf', '#f97316'], 30);
        finishHit();
      }, 360);
    } else if (moveIdx === 1) {
      setBattleText(`☄️ ${boss?.name} phun luồng 【Thổi Ra Lửa Địa Ngục】!`);
      setBossAnim('breath');
      setTimeout(() => {
        vfx.beams.push({ x1: BOSS_POS.x - 65, y1: BOSS_POS.y + 12, x2: PLAYER_POS.x + 15, y2: PLAYER_POS.y - 10, life: 0.85, maxLife: 0.85 });
        setTimeout(() => {
          triggerWebpVfx('/assets/thuymac/vfx/spectral-hellfire-burst.webp', 'player', 1150);
          burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#2dd4bf', '#e0f2fe'], 36);
          finishHit();
        }, 320);
      }, 300);
    } else {
      setBattleText(`🐺 ${boss?.name} lao thẳng tới tung 【Lao Tới Cắn Xé & Phun Lửa】!`);
      setBossAnim('lunge_bite');
      setTimeout(() => {
        triggerWebpVfx('/assets/thuymac/vfx/spectral-hellfire-burst.webp', 'player', 1150);
        vfx.jaws.push({ x: PLAYER_POS.x + 10, y: PLAYER_POS.y - 15, life: 0.58, maxLife: 0.58 });
        vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 20, endR: 145, color: '#06b6d4', width: 8, life: 0.5, maxLife: 0.5 });
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, ['#2dd4bf', '#facc15'], 38);
        finishHit();
      }, 420);
    }
  };

  // ==================== EXECUTE ANY OF THE 24 SECT SKILLS ====================
  const handleSectMove = (move) => {
    if (turn !== 'player') return;
    if (move.mpCost > playerMp) return;
    if ((moveCooldowns[move.id] || 0) > 0) return;

    tickCooldowns(move.id, move.cooldown || 0);
    setTurn('animating');
    if (move.mpCost > 0) setPlayerMp((m) => Math.max(0, m - move.mpCost));
    if (move.mpGain) setPlayerMp((m) => Math.min(100, m + move.mpGain));

    const vfx = vfxRef.current;
    let nextPlayerHp = playerHp;
    if (move.healPct) {
      const healAmt = Math.round(playerMaxHp * move.healPct);
      nextPlayerHp = Math.min(playerMaxHp, playerHp + healAmt);
      setPlayerHp(nextPlayerHp);
      setPlayerAnim('heal');
      showFloat('player', `+${healAmt} HP`, '#15803d');
      vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 15, endR: 120, color: move.color, life: 0.55, maxLife: 0.55 });
      burstParticles(PLAYER_POS.x, PLAYER_POS.y, [move.color, '#fef08a'], 24);
    }

    const isBossEnragedNow = bossHp <= bossMaxHp * 0.4;
    const bossArmorMult = isBossEnragedNow ? 0.8 : 1;
    const dmg = move.mult
      ? Math.max(12, Math.round(combatPower * move.mult * powerRatio * bossArmorMult * (0.9 + Math.random() * 0.16)))
      : 0;
    const bossStunned = Boolean(move.stunChance && Math.random() < move.stunChance);
    const moveSectName = move.sectName || activeSect.sectName;
    setBattleText(`✨ 【${moveSectName}】 tung chiêu 【${move.name}】!`);

    // Cinematic Ultimate Cut-In Banner for Tuyệt Kỹ Trấn Tông!
    if (move.mpCost >= 38) {
      setUltimateBanner({ name: move.name, sect: moveSectName, color: move.color });
      setTimeout(() => setUltimateBanner(null), 950);
    }

    // Dispatch exact bespoke 60FPS VFX for this move!
    const triggerImpact = () => {
      if (move.mpCost >= 25) {
        setImpactFlash(true);
        setTimeout(() => setImpactFlash(false), 180);
      }
      if (move.vfx === 'black_dragon_skill') {
        triggerWebpVfx('/assets/thuymac/vfx/black_dragon_skill.gif', 'boss', 1350);
        vfx.rings.push({ x: BOSS_POS.x, y: BOSS_POS.y, startR: 25, endR: 195, color: '#eab308', width: 10, life: 0.65, maxLife: 0.65 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#eab308', '#111827', '#fef08a'], 54);
      } else if (user?.equippedSkin === 'skin_black_dragon_emperor' && (move.mpCost || 0) === 0) {
        triggerWebpVfx('/assets/thuymac/vfx/black_dragon_basic.png', 'boss', 950);
        vfx.slashes.push({ kind: 'sword', x: BOSS_POS.x, y: BOSS_POS.y, angle: -0.4, radius: 120, color: '#eab308', glow: '#111827', life: 0.55, maxLife: 0.55 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#eab308', '#1f2937', '#fef08a'], 34);
      } else if (move.vfx === 'cloud_slash') {
        triggerWebpVfx('/assets/thuymac/vfx/anime-crescent-wave-slash.webp', 'boss', 1100);
        vfx.slashes.push({ kind: 'sword', x: BOSS_POS.x, y: BOSS_POS.y, angle: -0.35, radius: 110, color: '#38bdf8', glow: '#e0f2fe', life: 0.55, maxLife: 0.55 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#e0f2fe', '#38bdf8'], 30);
      } else if (move.vfx === 'sword_rain' || move.vfx === 'ice_shards') {
        triggerWebpVfx('/assets/thuymac/vfx/anime-crescent-wave-slash.webp', 'boss', 1100);
        const col = move.vfx === 'ice_shards' ? '#38bdf8' : '#0ea5e9';
        for (let i = 0; i < 12; i++) {
          setTimeout(() => {
            const sx = BOSS_POS.x - 180 + Math.random() * 240;
            const sy = -20;
            vfx.swords.push({ x: sx, y: sy, vx: (BOSS_POS.x - sx) * 2.5, vy: 760, color: col, width: 5, life: 0.48 });
          }, i * 38);
        }
        burstParticles(BOSS_POS.x, BOSS_POS.y, [col, '#ffffff'], 34);
      } else if (move.vfx === 'giant_cloud_sword') {
        triggerWebpVfx('/assets/thuymac/vfx/anime-crescent-wave-slash.webp', 'boss', 1200);
        vfx.sprites.push({ key: 'lac_van', x: BOSS_POS.x, y: BOSS_POS.y - 10, size: 320, startScale: 0.75, endScale: 1.22, drop: true, life: 1.05, maxLife: 1.05 });
        vfx.rings.push({ x: BOSS_POS.x, y: BOSS_POS.y + 40, startR: 25, endR: 185, color: '#38bdf8', width: 9, life: 0.65, maxLife: 0.65 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#e0f2fe', '#38bdf8', '#fde047'], 48);
      } else if (move.vfx === 'vine_bind') {
        vfx.sprites.push({ key: 'bach_thao', x: BOSS_POS.x, y: BOSS_POS.y + 15, size: 220, startScale: 0.5, endScale: 1.0, rotSpeed: 0.8, life: 0.8, maxLife: 0.8 });
        vfx.specials.push({ kind: 'vine_bind', x: BOSS_POS.x, y: BOSS_POS.y, life: 0.78, maxLife: 0.78 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#22c55e', '#86efac'], 26);
      } else if (move.vfx === 'rainbow_poison') {
        vfx.sprites.push({ key: 'bach_thao', x: BOSS_POS.x, y: BOSS_POS.y, size: 260, startScale: 0.55, endScale: 1.15, rotSpeed: -1.1, life: 0.85, maxLife: 0.85 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#ef4444', '#f59e0b', '#22c55e', '#06b6d4', '#8b5cf6', '#ec4899'], 52);
        vfx.rings.push({ x: BOSS_POS.x, y: BOSS_POS.y, startR: 20, endR: 150, color: '#a855f7', width: 8, life: 0.6, maxLife: 0.6 });
      } else if (move.vfx === 'mandala_bloom') {
        vfx.sprites.push({ key: 'bach_thao', x: BOSS_POS.x, y: BOSS_POS.y, size: 330, startScale: 0.4, endScale: 1.25, rotSpeed: 1.4, life: 1.05, maxLife: 1.05 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#10b981', '#a855f7', '#fde047'], 45);
      } else if (move.vfx === 'black_fire' || move.vfx === 'blood_clones') {
        triggerWebpVfx('/assets/thuymac/vfx/crimson-hellfire-aura.webp', 'boss', 1150);
        vfx.slashes.push({ kind: 'sword', x: BOSS_POS.x, y: BOSS_POS.y, angle: 0.45, radius: 115, color: '#dc2626', glow: '#000000', life: 0.55, maxLife: 0.55 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#dc2626', '#111827', '#f97316'], 42);
      } else if (move.vfx === 'hell_lotus_domain') {
        triggerWebpVfx('/assets/thuymac/vfx/crimson-hellfire-aura.webp', 'boss', 1350);
        vfx.sprites.push({ key: 'do_the', x: BOSS_POS.x, y: BOSS_POS.y + 10, size: 350, startScale: 0.45, endScale: 1.3, rotSpeed: 1.8, life: 1.1, maxLife: 1.1 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#dc2626', '#f97316', '#fde047'], 52);
      } else if (move.vfx === 'sonic_wave' || move.vfx === 'illusion_spiral') {
        vfx.sprites.push({ key: 'dieu_am', x: BOSS_POS.x, y: BOSS_POS.y, size: 270, startScale: 0.45, endScale: 1.2, rotSpeed: -1.5, life: 0.9, maxLife: 0.9 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#c084fc', '#f0abfc'], 32);
      } else if (move.vfx === 'ten_notes_slash') {
        vfx.sprites.push({ key: 'dieu_am', x: BOSS_POS.x, y: BOSS_POS.y, size: 340, startScale: 0.4, endScale: 1.28, rotSpeed: 1.9, life: 1.05, maxLife: 1.05 });
        vfx.specials.push({ kind: 'ten_notes_slash', x: BOSS_POS.x, y: BOSS_POS.y, life: 0.95, maxLife: 0.95 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#d946ef', '#fde047'], 44);
      } else if (move.vfx === 'sand_tornado' || move.vfx === 'sandstorm_vortex') {
        vfx.sprites.push({ key: 'hoang_phong', x: BOSS_POS.x, y: BOSS_POS.y, size: move.vfx === 'sandstorm_vortex' ? 350 : 250, startScale: 0.5, endScale: 1.25, rotSpeed: 0.4, life: 1.05, maxLife: 1.05 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#eab308', '#b45309', '#fef08a'], 46);
      } else if (move.vfx === 'earth_fissure') {
        vfx.sprites.push({ key: 'hoang_phong', x: BOSS_POS.x, y: BOSS_POS.y + 15, size: 260, startScale: 0.5, endScale: 1.15, life: 0.85, maxLife: 0.85 });
        vfx.specials.push({ kind: 'earth_fissure', x: BOSS_POS.x, y: BOSS_POS.y, life: 0.85, maxLife: 0.85 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, ['#92400e', '#facc15'], 36);
      } else if (move.vfx === 'ice_prison' || move.vfx === 'absolute_zero') {
        vfx.sprites.push({ key: 'han_bang', x: BOSS_POS.x, y: BOSS_POS.y, size: move.vfx === 'absolute_zero' ? 350 : 265, startScale: 0.45, endScale: 1.28, rotSpeed: 0.7, life: 1.08, maxLife: 1.08 });
        setTimeout(() => burstParticles(BOSS_POS.x, BOSS_POS.y, ['#e0f2fe', '#38bdf8', '#22d3ee'], 56), 360);
      }

      if (dmg > 0) {
        if (move.lifestealPct) {
          const ls = Math.round(dmg * move.lifestealPct);
          nextPlayerHp = Math.min(playerMaxHp, nextPlayerHp + ls);
          setPlayerHp(nextPlayerHp);
        }
        setBossAnim('hit');
        triggerShake(340);
        showFloat('boss', `${bossStunned ? '❄️ ' : ''}-${dmg}`, move.color);
        const nextBossHp = Math.max(0, bossHp - dmg);
        setBossHp(nextBossHp);
        setTimeout(() => {
          setPlayerAnim('idle');
          setBossAnim('idle');
          if (nextBossHp <= 0) {
            setTurn('victory');
            setBattleText(`🎉 Đạo hữu dùng 【${move.name}】 trảm diệt 【${boss?.name}】 toàn thắng!`);
            if (!victoryTriggeredRef.current) {
              victoryTriggeredRef.current = true;
              onVictory?.(boss);
            }
            return;
          }
          runBossTurn(nextPlayerHp, { guard: move.guard, evade: move.evade, reflect: move.reflect, bossStunned }, nextBossHp);
        }, 720);
      } else {
        setTimeout(() => {
          setPlayerAnim('idle');
          runBossTurn(nextPlayerHp, { guard: move.guard, evade: move.evade, reflect: move.reflect, bossStunned }, bossHp);
        }, 820);
      }
    };

    if (dmg > 0 && !move.healPct) {
      setPlayerAnim('lunge');
      setTimeout(triggerImpact, 260);
    } else {
      setTimeout(triggerImpact, 180);
    }
  };

  const resetBattle = () => {
    victoryTriggeredRef.current = false;
    bossTurnCountRef.current = 0;
    setPlayerHp(playerMaxHp);
    setPlayerMp(100);
    setBossHp(bossMaxHp);
    setMoveCooldowns({});
    setTurn('player');
    setPlayerAnim('idle');
    setBossAnim('idle');
    setBattleText(`Tái chiến 【${boss?.name}】 bằng võ học 【${activeSect.sectName}】!`);
  };

  const bossHpPct = Math.round((bossHp / Math.max(1, bossMaxHp)) * 100);
  const playerHpPct = Math.round((playerHp / Math.max(1, playerMaxHp)) * 100);

  return (
    <div className="space-y-3">
      {/* Header Bar + Quick 6-Sect Skill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Rời Trận
          </button>
          <div>
            <div className="font-bold text-sm text-[#1f2e3a] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#0d9488]" />
              <span>{activeSect.sectName} — {activeSect.mindMethod}</span>
            </div>
            <div className="text-[11px] text-[#5e7180]">{activeSect.element}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold">
            {turn === 'player' ? '⚔️ Lượt Bạn' : turn === 'boss' ? '🔥 Lượt Boss' : turn === 'victory' ? '🏆 Thắng' : turn === 'defeat' ? '💀 Bại' : '✨ Xuất Chiêu'}
          </span>
        </div>
      </div>

      {/* ==================== POKÉMON BATTLE STAGE ==================== */}
      <motion.div
        animate={
          screenShake
            ? { x: [0, -10, 10, -7, 7, 0], y: [0, 5, -5, 3, -3, 0], scale: [1, 1.035, 1] }
            : ultimateBanner
            ? { scale: 1.04 }
            : { x: 0, y: 0, scale: 1 }
        }
        transition={{ duration: 0.34 }}
        className="relative w-full aspect-[16/9] min-h-[340px] rounded-2xl overflow-hidden border-2 border-[#3b2e24] shadow-2xl bg-[#eae6da] select-none"
      >
        {/* White Impact Hit-Flash */}
        {impactFlash && (
          <div className="absolute inset-0 z-40 bg-white/55 pointer-events-none" />
        )}

        {/* Cinematic Ultimate Cut-In Calligraphy Banner */}
        <AnimatePresence>
          {ultimateBanner && (
            <motion.div
              initial={{ opacity: 0, x: -120 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 120 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-40 py-3 px-6 bg-gradient-to-r from-black/85 via-black/75 to-transparent border-y-2 border-amber-300/80 pointer-events-none"
            >
              <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-300">
                ⚡ Tuyệt Kỹ Trấn Tông • {ultimateBanner.sect}
              </div>
              <div
                className="text-3xl sm:text-4xl font-bold text-white drop-shadow-[0_2px_10px_rgba(250,204,21,0.85)]"
                style={{ fontFamily: "'Charm', cursive" }}
              >
                {ultimateBanner.name}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <img src="/assets/thuymac/boss_arena_bg.jpg" alt="Đấu Trường" className="absolute inset-0 w-full h-full object-cover opacity-90" />

        {/* TOP-LEFT BOSS HP CARD */}
        <div className="absolute top-3 left-3 sm:top-5 sm:left-5 z-20 w-[56%] max-w-[300px] rounded-2xl bg-[#faf7f0]/95 border-2 border-[#2c3b42] p-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-xs sm:text-sm text-[#1f2e3a] truncate">{boss?.name}</span>
            <div className="flex items-center gap-1 shrink-0">
              {bossHpPct <= 40 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold animate-pulse">🔥 CUỒNG NỘ</span>
              )}
              <span className="px-2 py-0.5 rounded bg-[#0f766e] text-[#ecfeff] text-[10px] font-bold">BOSS</span>
            </div>
          </div>
          {combatPower < recommendedPower && (
            <div className="mt-1 text-[10px] font-bold text-rose-600">
              ⚠️ Áp Chế Cảnh Giới (Khuyến nghị {recommendedPower.toLocaleString('vi-VN')} LC)
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-[10px] font-extrabold text-[#a63d2d]">HP</span>
            <div className="flex-1 h-2.5 rounded-full bg-[#ded8c8] border border-[#b5ad98] overflow-hidden">
              <div className={`h-full transition-all duration-500 ${bossHpPct > 50 ? 'bg-emerald-500' : bossHpPct > 22 ? 'bg-amber-500' : 'bg-rose-600'}`} style={{ width: `${bossHpPct}%` }} />
            </div>
          </div>
          <div className="text-right text-[10px] font-bold text-[#4a637d] mt-0.5">
            {bossHp.toLocaleString('vi-VN')} / {bossMaxHp.toLocaleString('vi-VN')}
          </div>
        </div>

        {/* TOP-RIGHT BOSS */}
        <div className="absolute right-[6%] sm:right-[10%] top-[10%] sm:top-[12%] z-10 w-[38%] max-w-[300px] flex flex-col items-center">
          {/* Animated Ink-Dragon / Boss Mystical Aura */}
          {boss?.id === 'boss_hac_long' ? (
            <>
              <motion.div
                animate={{ rotate: 360, scale: [0.95, 1.08, 0.95] }}
                transition={{ rotate: { duration: 18, repeat: Infinity, ease: 'linear' }, scale: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } }}
                className="absolute inset-0 -m-4 rounded-full border-2 border-dashed border-amber-400/50 bg-[radial-gradient(circle,rgba(15,23,42,0.45)_0%,rgba(245,158,11,0.12)_55%,transparent_75%)] pointer-events-none"
              />
              <motion.div
                animate={{ y: [0, -16, 0], rotate: [-12, 10, -12], opacity: [0.65, 1, 0.65] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-5 top-6 px-1.5 py-2 rounded bg-[#f5e6c4]/90 border border-[#8b5e34] text-[10px] font-bold text-[#1f2937] shadow pointer-events-none"
              >
                敕
              </motion.div>
              <motion.div
                animate={{ y: [0, 14, 0], rotate: [10, -14, 10], opacity: [0.65, 1, 0.65] }}
                transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-4 top-12 px-1.5 py-2 rounded bg-[#f5e6c4]/90 border border-[#8b5e34] text-[10px] font-bold text-[#991b1b] shadow pointer-events-none"
              >
                龍
              </motion.div>
            </>
          ) : (
            <motion.div
              animate={{ scale: [0.95, 1.06, 0.95], opacity: [0.35, 0.6, 0.35] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-2 rounded-full blur-2xl pointer-events-none"
              style={{ backgroundColor: `${boss?.color || '#0f766e'}44` }}
            />
          )}
          <div
            className="absolute bottom-2 w-[82%] h-8 rounded-full blur-md"
            style={{ backgroundColor: `${boss?.color || '#0f766e'}55` }}
          />
          <motion.img
            src={bossImage}
            alt={boss?.name}
            animate={
              bossAnim === 'lunge_bite'
                ? { x: [-10, -340, -310, 0], y: [0, 145, 130, 0], scale: [1, 1.24, 1.15, 1], rotate: [0, -8, -4, 0] }
                : bossAnim === 'claw'
                ? { x: [0, -82, 0], y: [0, 28, 0], rotate: [0, -6, 0] }
                : bossAnim === 'breath'
                ? { x: [0, 24, -18, 0], scale: [1, 1.12, 1], rotate: [0, 4, -3, 0] }
                : bossAnim === 'hit'
                ? { x: [0, 18, -14, 10, 0], filter: ['brightness(1)', 'brightness(2.2)', 'brightness(1)'] }
                : boss?.id === 'boss_hac_long'
                ? { y: [0, -14, -4, -12, 0], x: [0, -7, 5, -3, 0], rotate: [-2.5, 2.5, -1.5, 2, -2.5], scale: [1, 1.045, 0.99, 1.03, 1] }
                : { y: [0, -9, 0], scale: [1, 1.025, 1] }
            }
            transition={
              bossAnim === 'idle'
                ? { duration: boss?.id === 'boss_hac_long' ? 3.8 : 2.5, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.72 }
            }
            className={`relative z-10 w-auto object-contain ${
              isVoidDragon
                ? 'h-[235px] sm:h-[280px] scale-[1.15]'
                : isNineHeadDragon
                ? 'h-[245px] sm:h-[295px] scale-[1.12]'
                : 'w-full h-auto max-h-[255px]'
            }`}
            style={{
              filter: `drop-shadow(0 12px 24px ${boss?.color || '#14b8a6'}88)`,
              ...(isVoidDragon ? { imageRendering: 'pixelated' } : {})
            }}
          />
          <AnimatePresence>
            {floatingTag && floatingTag.target === 'boss' && (
              <motion.div
                key={floatingTag.id}
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: -36, scale: 1.15 }}
                exit={{ opacity: 0, y: -55 }}
                transition={{ duration: 0.7 }}
                className="absolute top-2 font-extrabold text-xl sm:text-2xl drop-shadow-[0_2px_4px_rgba(255,255,255,0.95)]"
                style={{ color: floatingTag.color }}
              >
                {floatingTag.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* BOTTOM-LEFT PLAYER */}
        <div className="absolute left-[6%] sm:left-[12%] bottom-[4%] z-10 w-[34%] max-w-[260px] flex flex-col items-center">
          <div className="absolute bottom-1 w-[80%] h-7 rounded-full bg-[#1a4d4c]/30 blur-md" />
          <motion.img
            src={playerImage}
            alt={user?.displayName || 'Tu Sĩ'}
            animate={
              playerAnim === 'lunge'
                ? { x: [0, 240, 0], y: [0, -85, 0], rotate: [0, 10, 0] }
                : playerAnim === 'hit'
                ? { x: [0, -18, 14, -8, 0], filter: ['brightness(1)', 'brightness(1.9)', 'brightness(1)'] }
                : playerAnim === 'heal'
                ? { y: [0, -10, 0], filter: ['brightness(1)', 'brightness(1.35)', 'brightness(1)'] }
                : { y: 0 }
            }
            transition={{ duration: 0.58 }}
            className={`w-full h-auto max-h-[290px] object-contain drop-shadow-[0_8px_18px_rgba(26,77,76,0.4)] ${
              user?.equippedSkin === 'skin_cosmos_god'
                ? 'scale-[1.48] origin-bottom'
                : user?.equippedSkin === 'skin_ma_thien_de'
                ? 'scale-[1.2] origin-bottom'
                : ''
            }`}
          />
          <AnimatePresence>
            {floatingTag && floatingTag.target === 'player' && (
              <motion.div
                key={floatingTag.id}
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: -32, scale: 1.15 }}
                exit={{ opacity: 0, y: -52 }}
                transition={{ duration: 0.7 }}
                className="absolute top-0 font-extrabold text-xl sm:text-2xl drop-shadow-[0_2px_4px_rgba(255,255,255,0.95)]"
                style={{ color: floatingTag.color }}
              >
                {floatingTag.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* BOTTOM-RIGHT PLAYER STATUS CARD */}
        <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 z-20 w-[56%] max-w-[300px] rounded-2xl bg-[#faf7f0]/95 border-2 border-[#1a4d4c] p-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-xs sm:text-sm text-[#1f2e3a] truncate">{user?.displayName || 'Đạo Hữu'}</span>
            <span className="text-[10px] font-bold text-[#1a4d4c] shrink-0">{user?.realm?.name || 'Ngưng Khí Kỳ'}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-[10px] font-extrabold text-[#15803d]">HP</span>
            <div className="flex-1 h-2.5 rounded-full bg-[#ded8c8] border border-[#b5ad98] overflow-hidden">
              <div className={`h-full transition-all duration-500 ${playerHpPct > 50 ? 'bg-emerald-500' : playerHpPct > 22 ? 'bg-amber-500' : 'bg-rose-600'}`} style={{ width: `${playerHpPct}%` }} />
            </div>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-[10px] font-extrabold text-[#0284c7]">MP</span>
            <div className="flex-1 h-2 rounded-full bg-[#ded8c8] overflow-hidden">
              <div className="h-full bg-sky-500 transition-all duration-400" style={{ width: `${playerMp}%` }} />
            </div>
          </div>
          <div className="flex justify-between text-[10px] font-bold text-[#4a637d] mt-0.5">
            <span>Lực: {combatPower.toLocaleString('vi-VN')}</span>
            <span>{playerHp} / {playerMaxHp}</span>
          </div>
        </div>

        {/* HD 30FPS ANIMATED TRANSPARENT WEBP VFX OVERLAY (FROM PARTICLEFX STUDIO) */}
        {activeWebpVfx && (
          <img
            key={activeWebpVfx.id}
            src={activeWebpVfx.src}
            alt=""
            aria-hidden="true"
            className={`absolute z-35 pointer-events-none object-contain ${
              activeWebpVfx.target === 'boss'
                ? 'right-[3%] sm:right-[7%] top-[4%] w-[44%] max-w-[360px]'
                : 'left-[2%] sm:left-[7%] bottom-[2%] w-[42%] max-w-[340px]'
            }`}
          />
        )}

        {/* 60FPS VFX CANVAS */}
        <canvas ref={canvasRef} width={W} height={H} className="absolute inset-0 w-full h-full pointer-events-none z-30" />
      </motion.div>

      {/* ==================== POKÉMON SPLIT COMMAND BOX (4 SECT SKILLS) ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 rounded-2xl bg-[#faf7f0] border-2 border-[#2c3b42] p-4 flex flex-col justify-between shadow-md min-h-[126px]">
          <p className="text-sm font-semibold text-[#1f2e3a] leading-relaxed">{battleText}</p>
          {(turn === 'victory' || turn === 'defeat') && (
            <div className="mt-3 flex gap-2">
              <button onClick={resetBattle} className="px-4 py-2 rounded-xl bg-[#a63d2d] text-[#faf7f0] text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> Tái Chiến
              </button>
              <button onClick={onExit} className="px-4 py-2 rounded-xl bg-[#eae5d8] text-[#1f2e3a] text-xs font-bold cursor-pointer">
                Chọn Boss Khác
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {activeMoves.map((mv) => {
            const noMp = mv.mpCost > playerMp;
            const cdLeft = moveCooldowns[mv.id] || 0;
            const onCd = cdLeft > 0;
            return (
              <button
                key={mv.id}
                onClick={() => handleSectMove(mv)}
                disabled={turn !== 'player' || noMp || onCd}
                className={`relative p-3 rounded-2xl text-[#faf7f0] text-left border-2 shadow transition cursor-pointer disabled:opacity-50 ${mv.bg}`}
              >
                <div className="flex items-center justify-between gap-2 font-bold text-xs sm:text-sm">
                  <span className="flex items-center gap-1.5 truncate">
                    {mv.mpCost >= 38 ? <Sparkles className="w-4 h-4 text-yellow-300 shrink-0" /> : <Swords className="w-4 h-4 text-white/90 shrink-0" />}
                    <span className="truncate">{mv.name}</span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/35 shrink-0">
                    {onCd
                      ? `⏳ Hồi: ${cdLeft} lượt`
                      : `${mv.mpCost > 0 ? `${mv.mpCost} MP` : mv.mpGain ? `+${mv.mpGain} MP` : '0 MP'}${mv.cooldown ? ` • CD ${mv.cooldown}L` : ''}`}
                  </span>
                </div>
                <div className="text-[11px] text-white/85 mt-1 line-clamp-2">{mv.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
