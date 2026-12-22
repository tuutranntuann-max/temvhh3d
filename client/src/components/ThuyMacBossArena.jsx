import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Sparkles, Zap, Shield, ArrowLeft, RotateCcw, Flame } from 'lucide-react';
import { getSkinAsset } from './AnimatedSkinAura';

const W = 960;
const H = 500;

// Coordinates of Player (bottom-left) and Boss (top-right) in logical 960x500 canvas space
const PLAYER_POS = { x: 245, y: 345 };
const BOSS_POS = { x: 715, y: 185 };

export default function ThuyMacBossArena({
  boss,
  user,
  onVictory,
  onExit
}) {
  const canvasRef = useRef(null);
  const vfxRef = useRef({
    particles: [],
    slashes: [],
    beams: [],
    jaws: [],
    bolts: [],
    rings: [],
    swords: [],
    time: 0
  });

  const combatPower = Math.max(140, Number(user?.combatPower) || 160);
  const canCot = user?.thuyMac?.stats?.canCot || 12;
  const playerMaxHp = Math.max(240, 180 + canCot * 14);
  const bossMaxHp = Math.max(1800, Number(boss?.maxHp) || 1800);

  const [playerHp, setPlayerHp] = useState(playerMaxHp);
  const [playerMp, setPlayerMp] = useState(100);
  const [bossHp, setBossHp] = useState(bossMaxHp);
  const [guarding, setGuarding] = useState(false);

  // 'player' | 'animating' | 'boss' | 'victory' | 'defeat'
  const [turn, setTurn] = useState('player');
  const [battleText, setBattleText] = useState(
    `【${boss?.name || 'Ma Lang Hỏa Thần'}】 xuất hiện giữa biển sương! Lửa Địa Ngục bừng cháy — Hãy chọn chiêu thức!`
  );
  const [playerAnim, setPlayerAnim] = useState('idle'); // 'idle' | 'lunge' | 'hit' | 'heal'
  const [bossAnim, setBossAnim] = useState('idle'); // 'idle' | 'lunge_bite' | 'breath' | 'claw' | 'hit'
  const [screenShake, setScreenShake] = useState(false);
  const [floatingTag, setFloatingTag] = useState(null); // { target: 'boss'|'player', text, color, id }
  const bossTurnCountRef = useRef(0);
  const victoryTriggeredRef = useRef(false);

  const bossImage = boss?.image || '/assets/thuymac/boss_ma_lang.png';
  const playerImage = getSkinAsset(user?.equippedSkin || 'skin_default', 'stand', '/assets/thuymac/cultivator_stand.png');

  const triggerShake = (ms = 340) => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), ms);
  };

  const showFloat = (target, text, color) => {
    setFloatingTag({ target, text, color, id: Date.now() + Math.random() });
  };

  // ==================== 60FPS CANVAS VFX ENGINE ====================
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const vfx = vfxRef.current;
      vfx.time += dt;

      // Ambient hellfire embers around Boss + jade spirit motes around Player
      if (Math.random() < 0.45) {
        vfx.particles.push({
          x: BOSS_POS.x + (Math.random() - 0.5) * 180,
          y: BOSS_POS.y + (Math.random() - 0.3) * 110,
          vx: (Math.random() - 0.5) * 28,
          vy: -35 - Math.random() * 55,
          r: 2.5 + Math.random() * 4.5,
          color: Math.random() > 0.3 ? '#2dd4bf' : '#a5f3fc',
          life: 0.9 + Math.random() * 0.7,
          maxLife: 1.5
        });
      }
      if (Math.random() < 0.25) {
        vfx.particles.push({
          x: PLAYER_POS.x + (Math.random() - 0.5) * 110,
          y: PLAYER_POS.y + (Math.random() - 0.3) * 90,
          vx: (Math.random() - 0.5) * 16,
          vy: -22 - Math.random() * 30,
          r: 2 + Math.random() * 3,
          color: Math.random() > 0.4 ? '#c4933b' : '#5eead4',
          life: 1.0,
          maxLife: 1.0
        });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, W, H);

        // 1. Update & draw particles
        for (let i = vfx.particles.length - 1; i >= 0; i--) {
          const p = vfx.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) {
            vfx.particles.splice(i, 1);
            continue;
          }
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

        // 2. Shockwave rings
        for (let i = vfx.rings.length - 1; i >= 0; i--) {
          const r = vfx.rings[i];
          r.life -= dt;
          if (r.life <= 0) {
            vfx.rings.splice(i, 1);
            continue;
          }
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

        // 3. Flying Swords (Vạn Kiếm Quy Tông)
        for (let i = vfx.swords.length - 1; i >= 0; i--) {
          const s = vfx.swords[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          if (s.life <= 0) {
            vfx.swords.splice(i, 1);
            continue;
          }
          const angle = Math.atan2(s.vy, s.vx);
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(angle);
          ctx.shadowBlur = 14;
          ctx.shadowColor = '#facc15';
          ctx.strokeStyle = '#14b8a6';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-36, 0);
          ctx.lineTo(28, 0);
          ctx.stroke();
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-28, 0);
          ctx.lineTo(32, 0);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Crescent Sword Slashes & Hellfire Claw Marks
        for (let i = vfx.slashes.length - 1; i >= 0; i--) {
          const sl = vfx.slashes[i];
          sl.life -= dt;
          if (sl.life <= 0) {
            vfx.slashes.splice(i, 1);
            continue;
          }
          const prog = 1 - sl.life / sl.maxLife;
          ctx.save();
          ctx.translate(sl.x, sl.y);
          ctx.rotate(sl.angle);
          ctx.globalAlpha = Math.sin(prog * Math.PI);
          ctx.shadowBlur = 22;
          ctx.shadowColor = sl.glow;

          if (sl.kind === 'claw') {
            // 3 Blazing Hellfire Claw Tears!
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
            // Sweeping Jade-Gold Sword Crescent Arc!
            ctx.strokeStyle = sl.color;
            ctx.lineWidth = 18 * (1 - prog * 0.5);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, sl.radius || 95, -1.15, -1.15 + 2.3 * Math.min(1, prog * 1.7));
            ctx.stroke();

            ctx.strokeStyle = '#fef9c3';
            ctx.lineWidth = 6 * (1 - prog * 0.4);
            ctx.beginPath();
            ctx.arc(0, 0, (sl.radius || 95) + 4, -1.05, -1.05 + 2.1 * Math.min(1, prog * 1.7));
            ctx.stroke();
          }
          ctx.restore();
        }

        // 5. Hellfire Breath Stream (Thổi Ra Lửa Địa Ngục!)
        for (let i = vfx.beams.length - 1; i >= 0; i--) {
          const bm = vfx.beams[i];
          bm.life -= dt;
          if (bm.life <= 0) {
            vfx.beams.splice(i, 1);
            continue;
          }
          const prog = 1 - bm.life / bm.maxLife;
          const reach = Math.min(1, prog * 2.6);
          const endX = bm.x1 + (bm.x2 - bm.x1) * reach;
          const endY = bm.y1 + (bm.y2 - bm.y1) * reach;

          ctx.save();
          ctx.globalAlpha = prog > 0.78 ? (1 - prog) / 0.22 : 0.95;
          ctx.shadowBlur = 28;
          ctx.shadowColor = '#06b6d4';

          // Outer spectral cyan-blue flame cone
          const grad = ctx.createLinearGradient(bm.x1, bm.y1, endX, endY);
          grad.addColorStop(0, '#ecfeff');
          grad.addColorStop(0.35, '#2dd4bf');
          grad.addColorStop(0.75, '#0284c7');
          grad.addColorStop(1, 'rgba(15, 23, 42, 0.2)');

          ctx.strokeStyle = grad;
          ctx.lineCap = 'round';
          ctx.lineWidth = 46 + Math.sin(vfx.time * 40) * 10;
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // White-hot hellfire core
          ctx.strokeStyle = '#f0fdfa';
          ctx.lineWidth = 18 + Math.cos(vfx.time * 50) * 5;
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          ctx.restore();

          // Spawn roaring hellfire plumes along the breath stream
          for (let k = 0; k < 3; k++) {
            const t = Math.random() * reach;
            vfx.particles.push({
              x: bm.x1 + (bm.x2 - bm.x1) * t + (Math.random() - 0.5) * 38,
              y: bm.y1 + (bm.y2 - bm.y1) * t + (Math.random() - 0.5) * 38,
              vx: (bm.x2 - bm.x1) * 0.25 + (Math.random() - 0.5) * 60,
              vy: (bm.y2 - bm.y1) * 0.25 - 35 - Math.random() * 40,
              r: 6 + Math.random() * 9,
              color: Math.random() > 0.35 ? '#2dd4bf' : '#e0f2fe',
              life: 0.38,
              maxLife: 0.38
            });
          }
        }

        // 6. Spectral Wolf Jaws Chomp (Lao Tới Cắn Xé!)
        for (let i = vfx.jaws.length - 1; i >= 0; i--) {
          const jw = vfx.jaws[i];
          jw.life -= dt;
          if (jw.life <= 0) {
            vfx.jaws.splice(i, 1);
            continue;
          }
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

          // Upper fangs
          for (let f = -2; f <= 2; f++) {
            ctx.beginPath();
            ctx.moveTo(f * 26 - 12, -openGap - 40);
            ctx.lineTo(f * 26 + 12, -openGap - 40);
            ctx.lineTo(f * 26, -openGap + 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          // Lower fangs
          for (let f = -2; f <= 2; f++) {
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

        // 7. Lightning Bolts (Cửu Tiêu Lôi Đình)
        for (let i = vfx.bolts.length - 1; i >= 0; i--) {
          const bl = vfx.bolts[i];
          bl.life -= dt;
          if (bl.life <= 0) {
            vfx.bolts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = bl.life / bl.maxLife;
          ctx.shadowBlur = 24;
          ctx.shadowColor = '#facc15';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(bl.x, 0);
          ctx.lineTo(bl.x - 24, bl.y * 0.35);
          ctx.lineTo(bl.x + 22, bl.y * 0.68);
          ctx.lineTo(bl.x, bl.y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Helper to spawn particle bursts
  const burstParticles = (x, y, color, count = 24) => {
    const vfx = vfxRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      vfx.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  };

  // ==================== BOSS TURN AI (3 HELLFIRE SIGNATURE MOVES) ====================
  const runBossTurn = (currentPlayerHp, isGuarding) => {
    setTurn('boss');
    const moveIdx = bossTurnCountRef.current % 3;
    bossTurnCountRef.current += 1;

    const rawDmg = Math.round(playerMaxHp * (0.17 + Math.random() * 0.08));
    const finalDmg = Math.max(12, isGuarding ? Math.round(rawDmg * 0.55) : rawDmg);
    const vfx = vfxRef.current;

    if (moveIdx === 0) {
      // MOVE 1: Cào Ra Lửa Địa Ngục (Hellfire Claw)
      setBattleText(`🔥 ${boss?.name || 'Ma Lang Hỏa Thần'} gầm rít, vung vuốt tung 【Cào Ra Lửa Địa Ngục】!`);
      setBossAnim('claw');
      setTimeout(() => {
        vfx.slashes.push({
          kind: 'claw',
          x: PLAYER_POS.x + 10,
          y: PLAYER_POS.y - 10,
          angle: -0.55,
          color: '#14b8a6',
          glow: '#2dd4bf',
          life: 0.62,
          maxLife: 0.62
        });
        vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 15, endR: 120, color: '#2dd4bf', life: 0.45, maxLife: 0.45 });
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, '#2dd4bf', 32);
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, '#f97316', 14);
        setPlayerAnim('hit');
        triggerShake(360);
        showFloat('player', `🔥 -${finalDmg}`, '#dc2626');
        const nextHp = Math.max(0, currentPlayerHp - finalDmg);
        setPlayerHp(nextHp);
        setTimeout(() => {
          setBossAnim('idle');
          setPlayerAnim('idle');
          finishBossTurn(nextHp);
        }, 550);
      }, 360);
    } else if (moveIdx === 1) {
      // MOVE 2: Thổi Ra Lửa Địa Ngục (Hellfire Breath)
      setBattleText(`☄️ ${boss?.name || 'Ma Lang Hỏa Thần'} há miệng tụ hỏa, phun luồng 【Thổi Ra Lửa Địa Ngục】 thiêu đốt!`);
      setBossAnim('breath');
      vfx.rings.push({ x: BOSS_POS.x - 55, y: BOSS_POS.y + 10, startR: 8, endR: 70, color: '#2dd4bf', life: 0.35, maxLife: 0.35 });
      setTimeout(() => {
        vfx.beams.push({
          x1: BOSS_POS.x - 65,
          y1: BOSS_POS.y + 12,
          x2: PLAYER_POS.x + 15,
          y2: PLAYER_POS.y - 10,
          life: 0.85,
          maxLife: 0.85
        });
        setTimeout(() => {
          burstParticles(PLAYER_POS.x, PLAYER_POS.y, '#2dd4bf', 38);
          setPlayerAnim('hit');
          triggerShake(420);
          showFloat('player', `☄️ -${finalDmg}`, '#dc2626');
          const nextHp = Math.max(0, currentPlayerHp - finalDmg);
          setPlayerHp(nextHp);
          setTimeout(() => {
            setBossAnim('idle');
            setPlayerAnim('idle');
            finishBossTurn(nextHp);
          }, 550);
        }, 320);
      }, 320);
    } else {
      // MOVE 3: Di Chuyển Lao Tới Cắn Xé + Bùng Nổ Lửa Địa Ngục!
      setBattleText(`🐺 ${boss?.name || 'Ma Lang Hỏa Thần'} hóa tàn ảnh lao thẳng tới tung 【Lao Tới Cắn Xé & Phun Lửa】!`);
      setBossAnim('lunge_bite');
      setTimeout(() => {
        vfx.jaws.push({
          x: PLAYER_POS.x + 10,
          y: PLAYER_POS.y - 15,
          life: 0.58,
          maxLife: 0.58
        });
        vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 20, endR: 145, color: '#06b6d4', width: 8, life: 0.5, maxLife: 0.5 });
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, '#2dd4bf', 40);
        burstParticles(PLAYER_POS.x, PLAYER_POS.y, '#facc15', 16);
        setPlayerAnim('hit');
        triggerShake(460);
        showFloat('player', `🐺 -${finalDmg}`, '#dc2626');
        const nextHp = Math.max(0, currentPlayerHp - finalDmg);
        setPlayerHp(nextHp);
        setTimeout(() => {
          setBossAnim('idle');
          setPlayerAnim('idle');
          finishBossTurn(nextHp);
        }, 620);
      }, 420);
    }
  };

  const finishBossTurn = (nextPlayerHp) => {
    setGuarding(false);
    if (nextPlayerHp <= 0) {
      setTurn('defeat');
      setBattleText(`Đạo hữu đã gục ngã trước Lửa Địa Ngục của 【${boss?.name || 'Ma Lang Hỏa Thần'}】! Hãy hồi sức và tái chiến!`);
      return;
    }
    setPlayerMp((m) => Math.min(100, m + 12));
    setTurn('player');
    setBattleText(`Đến lượt của bạn! Chọn chiêu thức tiếp theo để trảm diệt 【${boss?.name || 'Ma Lang Hỏa Thần'}】.`);
  };

  // ==================== PLAYER TURN MOVES (POKÉMON 4-SKILL MENU) ====================
  const handlePlayerMove = (moveId) => {
    if (turn !== 'player') return;
    const vfx = vfxRef.current;

    if (moveId === 'heal') {
      setTurn('animating');
      setGuarding(true);
      const healAmt = Math.round(playerMaxHp * 0.32);
      const nextHp = Math.min(playerMaxHp, playerHp + healAmt);
      setPlayerHp(nextHp);
      setPlayerMp((m) => Math.min(100, m + 35));
      setPlayerAnim('heal');
      vfx.rings.push({ x: PLAYER_POS.x, y: PLAYER_POS.y, startR: 15, endR: 115, color: '#10b981', life: 0.55, maxLife: 0.55 });
      burstParticles(PLAYER_POS.x, PLAYER_POS.y, '#34d399', 26);
      showFloat('player', `+${healAmt} HP`, '#15803d');
      setBattleText(`🛡️ Đạo hữu vận công 【Tụ Khí Hồi Phục】 (+${healAmt} HP, +35 Linh Lực, giảm 45% sát thương lượt tới)!`);
      setTimeout(() => {
        setPlayerAnim('idle');
        runBossTurn(nextHp, true);
      }, 900);
      return;
    }

    if (moveId === 'van_kiem' && playerMp < 30) return;
    if (moveId === 'thien_loi' && playerMp < 25) return;

    setTurn('animating');
    let dmg = 0;

    if (moveId === 'slash') {
      dmg = Math.round(combatPower * (1.25 + Math.random() * 0.25));
      setBattleText(`⚔️ Đạo hữu lao tới vung kiếm tung 【Ngự Kiếm Trảm】!`);
      setPlayerAnim('lunge');
      setTimeout(() => {
        vfx.slashes.push({
          kind: 'sword',
          x: BOSS_POS.x - 10,
          y: BOSS_POS.y + 5,
          angle: -0.35,
          radius: 105,
          color: '#14b8a6',
          glow: '#facc15',
          life: 0.5,
          maxLife: 0.5
        });
        vfx.rings.push({ x: BOSS_POS.x, y: BOSS_POS.y, startR: 15, endR: 120, color: '#facc15', life: 0.4, maxLife: 0.4 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, '#facc15', 28);
        setBossAnim('hit');
        triggerShake(280);
        showFloat('boss', `⚔️ -${dmg}`, '#b45309');
        applyDamageToBoss(dmg);
      }, 300);
    } else if (moveId === 'van_kiem') {
      setPlayerMp((m) => Math.max(0, m - 30));
      dmg = Math.round(combatPower * (2.35 + Math.random() * 0.35));
      setBattleText(`🌀 Đạo hữu triệu hồi kiếm trận tung tuyệt kỹ 【Vạn Kiếm Quy Tông】!`);
      setPlayerAnim('lunge');
      for (let i = 0; i < 8; i++) {
        setTimeout(() => {
          const sx = PLAYER_POS.x + (Math.random() - 0.5) * 140;
          const sy = PLAYER_POS.y - 80 + (Math.random() - 0.5) * 80;
          const a = Math.atan2(BOSS_POS.y - sy, BOSS_POS.x - sx);
          vfx.swords.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * 1150,
            vy: Math.sin(a) * 1150,
            life: 0.52
          });
        }, i * 55);
      }
      setTimeout(() => {
        vfx.slashes.push({ kind: 'sword', x: BOSS_POS.x, y: BOSS_POS.y, angle: 0.4, radius: 125, color: '#a63d2d', glow: '#f59e0b', life: 0.55, maxLife: 0.55 });
        vfx.slashes.push({ kind: 'sword', x: BOSS_POS.x, y: BOSS_POS.y, angle: -0.9, radius: 115, color: '#f59e0b', glow: '#fef08a', life: 0.55, maxLife: 0.55 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, '#f59e0b', 42);
        setBossAnim('hit');
        triggerShake(420);
        showFloat('boss', `🌀 -${dmg}`, '#a63d2d');
        applyDamageToBoss(dmg);
      }, 480);
    } else if (moveId === 'thien_loi') {
      setPlayerMp((m) => Math.max(0, m - 25));
      dmg = Math.round(combatPower * (1.95 + Math.random() * 0.3));
      setBattleText(`⚡ Đạo hữu dẫn động thiên địa tung 【Cửu Tiêu Lôi Đình】!`);
      setTimeout(() => {
        vfx.bolts.push({ x: BOSS_POS.x - 28, y: BOSS_POS.y + 35, life: 0.45, maxLife: 0.45 });
        vfx.bolts.push({ x: BOSS_POS.x + 20, y: BOSS_POS.y + 20, life: 0.5, maxLife: 0.5 });
        vfx.rings.push({ x: BOSS_POS.x, y: BOSS_POS.y + 20, startR: 20, endR: 150, color: '#facc15', width: 8, life: 0.48, maxLife: 0.48 });
        burstParticles(BOSS_POS.x, BOSS_POS.y, '#fde047', 38);
        setBossAnim('hit');
        triggerShake(380);
        showFloat('boss', `⚡ -${dmg}`, '#ca8a04');
        applyDamageToBoss(dmg);
      }, 260);
    }
  };

  const applyDamageToBoss = (dmg) => {
    const nextBossHp = Math.max(0, bossHp - dmg);
    setBossHp(nextBossHp);
    setTimeout(() => {
      setPlayerAnim('idle');
      setBossAnim('idle');
      if (nextBossHp <= 0) {
        setTurn('victory');
        setBattleText(`🎉 Chúc mừng! Đạo hữu đã trảm diệt 【${boss?.name || 'Ma Lang Hỏa Thần'}】 và thu hoạch toàn bộ chiến lợi phẩm!`);
        if (!victoryTriggeredRef.current) {
          victoryTriggeredRef.current = true;
          onVictory?.(boss);
        }
        return;
      }
      runBossTurn(playerHp, false);
    }, 620);
  };

  const resetBattle = () => {
    victoryTriggeredRef.current = false;
    bossTurnCountRef.current = 0;
    setPlayerHp(playerMaxHp);
    setPlayerMp(100);
    setBossHp(bossMaxHp);
    setGuarding(false);
    setTurn('player');
    setPlayerAnim('idle');
    setBossAnim('idle');
    setBattleText(`Tái chiến 【${boss?.name || 'Ma Lang Hỏa Thần'}】! Hãy chọn chiêu thức!`);
  };

  const bossHpPct = Math.round((bossHp / Math.max(1, bossMaxHp)) * 100);
  const playerHpPct = Math.round((playerHp / Math.max(1, playerMaxHp)) * 100);

  return (
    <div className="space-y-3">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Rời Trận
          </button>
          <div>
            <div className="font-bold text-sm text-[#1f2e3a] flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#0d9488]" />
              <span>Quyết Chiến Theo Lượt (Phong Cách Pokémon): {boss?.name}</span>
            </div>
            <div className="text-[11px] text-[#5e7180]">
              Chiêu Boss: <strong>Cào Lửa Địa Ngục</strong> • <strong>Thổi Lửa Địa Ngục</strong> • <strong>Lao Tới Cắn Xé</strong>
            </div>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold">
          {turn === 'player' ? '⚔️ Lượt Của Bạn' : turn === 'boss' ? '🔥 Lượt Yêu Vương' : turn === 'victory' ? '🏆 Toàn Thắng' : turn === 'defeat' ? '💀 Bại Trận' : '✨ Đang Xuất Chiêu...'}
        </span>
      </div>

      {/* ==================== POKÉMON BATTLE STAGE ==================== */}
      <motion.div
        animate={screenShake ? { x: [0, -10, 10, -7, 7, 0], y: [0, 5, -5, 3, -3, 0] } : { x: 0, y: 0 }}
        transition={{ duration: 0.34 }}
        className="relative w-full aspect-[16/9] min-h-[340px] rounded-2xl overflow-hidden border-2 border-[#3b2e24] shadow-2xl bg-[#eae6da] select-none"
      >
        {/* Ink-Wash Arena Background */}
        <img
          src="/assets/thuymac/boss_arena_bg.jpg"
          alt="Đấu Trường Thủy Mặc"
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f2426]/20 via-transparent to-[#1c1a17]/40 pointer-events-none" />

        {/* TOP-LEFT POKÉMON BOSS STATUS CARD */}
        <div className="absolute top-3 left-3 sm:top-5 sm:left-5 z-20 w-[56%] max-w-[300px] rounded-2xl bg-[#faf7f0]/95 border-2 border-[#2c3b42] p-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-xs sm:text-sm text-[#1f2e3a] truncate">{boss?.name}</span>
            <span className="px-2 py-0.5 rounded bg-[#0f766e] text-[#ecfeff] text-[10px] font-bold shrink-0">
              BOSS
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-[10px] font-extrabold text-[#a63d2d]">HP</span>
            <div className="flex-1 h-2.5 rounded-full bg-[#ded8c8] border border-[#b5ad98] overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  bossHpPct > 50 ? 'bg-emerald-500' : bossHpPct > 22 ? 'bg-amber-500' : 'bg-rose-600'
                }`}
                style={{ width: `${bossHpPct}%` }}
              />
            </div>
          </div>
          <div className="text-right text-[10px] font-bold text-[#4a637d] mt-0.5">
            {bossHp.toLocaleString('vi-VN')} / {bossMaxHp.toLocaleString('vi-VN')}
          </div>
        </div>

        {/* TOP-RIGHT BOSS PLATFORM + LIVELY ANIMATED MA LANG HỎA THẦN */}
        <div className="absolute right-[6%] sm:right-[10%] top-[10%] sm:top-[12%] z-10 w-[38%] max-w-[300px] flex flex-col items-center">
          {/* Glowing Cyan Hellfire Ground Shadow */}
          <div className="absolute bottom-2 w-[82%] h-8 rounded-full bg-[#0f766e]/35 blur-md" />
          <motion.img
            src={bossImage}
            alt={boss?.name}
            animate={
              bossAnim === 'lunge_bite'
                ? { x: [-10, -340, -310, 0], y: [0, 145, 130, 0], scale: [1, 1.22, 1.15, 1] }
                : bossAnim === 'claw'
                ? { x: [0, -75, 0], y: [0, 28, 0], rotate: [0, -6, 0] }
                : bossAnim === 'breath'
                ? { x: [0, 22, -16, 0], scale: [1, 1.09, 1.05, 1] }
                : bossAnim === 'hit'
                ? { x: [0, 18, -14, 10, 0], filter: ['brightness(1)', 'brightness(2.2)', 'brightness(1)'] }
                : { y: [0, -8, 0], scaleY: [1, 1.035, 1], scaleX: [1, 0.985, 1] }
            }
            transition={
              bossAnim === 'idle'
                ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.72, ease: 'easeInOut' }
            }
            className="w-full h-auto max-h-[235px] object-contain drop-shadow-[0_10px_22px_rgba(20,184,166,0.5)]"
          />
          <AnimatePresence>
            {floatingTag && floatingTag.target === 'boss' && (
              <motion.div
                key={floatingTag.id}
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: -34, scale: 1.15 }}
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

        {/* BOTTOM-LEFT PLAYER PLATFORM + LIVELY STANDING CULTIVATOR */}
        <div className="absolute left-[6%] sm:left-[12%] bottom-[4%] z-10 w-[30%] max-w-[210px] flex flex-col items-center">
          <div className="absolute bottom-1 w-[80%] h-7 rounded-full bg-[#1a4d4c]/30 blur-md" />
          <motion.img
            src={playerImage}
            alt={user?.displayName || 'Tu Sĩ'}
            animate={
              playerAnim === 'lunge'
                ? { x: [0, 260, 0], y: [0, -95, 0], rotate: [0, 12, -4, 0], scale: [1, 1.1, 1] }
                : playerAnim === 'hit'
                ? { x: [0, -18, 14, -8, 0], filter: ['brightness(1)', 'brightness(1.9) saturate(1.8)', 'brightness(1)'] }
                : playerAnim === 'heal'
                ? { y: [0, -14, 0], filter: ['brightness(1)', 'brightness(1.4)', 'brightness(1)'] }
                : { y: [0, -6, 0], scaleY: [1, 1.025, 1] }
            }
            transition={
              playerAnim === 'idle'
                ? { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.6, ease: 'easeInOut' }
            }
            className="w-full h-auto max-h-[245px] object-contain drop-shadow-[0_8px_18px_rgba(26,77,76,0.4)]"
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

        {/* BOTTOM-RIGHT POKÉMON PLAYER STATUS CARD */}
        <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 z-20 w-[56%] max-w-[300px] rounded-2xl bg-[#faf7f0]/95 border-2 border-[#1a4d4c] p-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-xs sm:text-sm text-[#1f2e3a] truncate">
              {user?.displayName || 'Đạo Hữu'}
            </span>
            <span className="text-[10px] font-bold text-[#1a4d4c] shrink-0">
              {user?.realm?.name || 'Ngưng Khí Kỳ'}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-[10px] font-extrabold text-[#15803d]">HP</span>
            <div className="flex-1 h-2.5 rounded-full bg-[#ded8c8] border border-[#b5ad98] overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  playerHpPct > 50 ? 'bg-emerald-500' : playerHpPct > 22 ? 'bg-amber-500' : 'bg-rose-600'
                }`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-[10px] font-extrabold text-[#0284c7]">MP</span>
            <div className="flex-1 h-2 rounded-full bg-[#ded8c8] overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-400"
                style={{ width: `${playerMp}%` }}
              />
            </div>
          </div>
          <div className="flex justify-between text-[10px] font-bold text-[#4a637d] mt-0.5">
            <span>Lực Chiến: {combatPower.toLocaleString('vi-VN')}</span>
            <span>{playerHp} / {playerMaxHp}</span>
          </div>
        </div>

        {/* 60FPS CINEMATIC VFX CANVAS OVERLAY */}
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
        />
      </motion.div>

      {/* ==================== CLASSIC POKÉMON SPLIT COMMAND BOX ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Narrative Textbox */}
        <div className="lg:col-span-6 rounded-2xl bg-[#faf7f0] border-2 border-[#2c3b42] p-4 flex flex-col justify-between shadow-md min-h-[118px]">
          <p className="text-sm sm:text-base font-semibold text-[#1f2e3a] leading-relaxed">
            {battleText}
          </p>
          {(turn === 'victory' || turn === 'defeat') && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={resetBattle}
                className="px-4 py-2 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Tái Chiến
              </button>
              <button
                onClick={onExit}
                className="px-4 py-2 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold cursor-pointer"
              >
                Chọn Boss Khác
              </button>
            </div>
          )}
        </div>

        {/* Right: 2x2 Pokémon Move Grid */}
        <div className="lg:col-span-6 grid grid-cols-2 gap-2.5">
          <button
            onClick={() => handlePlayerMove('slash')}
            disabled={turn !== 'player'}
            className="p-3 rounded-2xl bg-[#1a4d4c] hover:bg-[#133b3a] disabled:opacity-45 text-[#faf7f0] text-left border-2 border-[#c4933b]/70 shadow transition cursor-pointer"
          >
            <div className="flex items-center justify-between font-bold text-xs sm:text-sm">
              <span className="flex items-center gap-1.5"><Swords className="w-4 h-4 text-[#f4d792]" /> Ngự Kiếm Trảm</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25">0 MP</span>
            </div>
            <div className="text-[11px] text-[#d4e8e5] mt-1">Lao tới vung kiếm chém quái</div>
          </button>

          <button
            onClick={() => handlePlayerMove('van_kiem')}
            disabled={turn !== 'player' || playerMp < 30}
            className="p-3 rounded-2xl bg-[#a63d2d] hover:bg-[#8d3224] disabled:opacity-45 text-[#faf7f0] text-left border-2 border-[#f4d792]/70 shadow transition cursor-pointer"
          >
            <div className="flex items-center justify-between font-bold text-xs sm:text-sm">
              <span className="flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#fde047]" /> Vạn Kiếm Quy Tông</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25">30 MP</span>
            </div>
            <div className="text-[11px] text-[#fde2dd] mt-1">8 thanh phi kiếm liên kích cực mạnh</div>
          </button>

          <button
            onClick={() => handlePlayerMove('thien_loi')}
            disabled={turn !== 'player' || playerMp < 25}
            className="p-3 rounded-2xl bg-[#9a6b15] hover:bg-[#7d5610] disabled:opacity-45 text-[#faf7f0] text-left border-2 border-[#fde047]/60 shadow transition cursor-pointer"
          >
            <div className="flex items-center justify-between font-bold text-xs sm:text-sm">
              <span className="flex items-center gap-1.5"><Zap className="w-4 h-4 text-[#fef08a]" /> Cửu Tiêu Lôi Đình</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25">25 MP</span>
            </div>
            <div className="text-[11px] text-[#fef3c7] mt-1">Gọi thiên lôi giáng thẳng đầu Boss</div>
          </button>

          <button
            onClick={() => handlePlayerMove('heal')}
            disabled={turn !== 'player'}
            className="p-3 rounded-2xl bg-[#275d4f] hover:bg-[#1e4a3f] disabled:opacity-45 text-[#faf7f0] text-left border-2 border-[#86efac]/60 shadow transition cursor-pointer"
          >
            <div className="flex items-center justify-between font-bold text-xs sm:text-sm">
              <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#86efac]" /> Tụ Khí Hồi Phục</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25">+35 MP</span>
            </div>
            <div className="text-[11px] text-[#d1fae5] mt-1">Hồi +32% HP &amp; hộ thể giảm sát thương</div>
          </button>
        </div>
      </div>
    </div>
  );
}
