import React, { useEffect, useRef, useState } from 'react';
import { Swords, Shield, Zap, Wind, Sparkles, RotateCcw, ArrowLeft, Bot } from 'lucide-react';

const W = 960;
const H = 540;

export default function ThuyMacBossArena({
  boss,
  user,
  skinImage,
  onVictory,
  onExit
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const keysRef = useRef({});
  const pointerMoveRef = useRef(null);
  const victoryFiredRef = useRef(false);

  const [hud, setHud] = useState({
    bossHp: boss?.maxHp || 2000,
    bossMaxHp: boss?.maxHp || 2000,
    playerHp: 100,
    playerMaxHp: 100,
    mp: 100,
    phase: 1,
    status: 'playing', // 'playing' | 'victory' | 'defeat'
    cd1: 0,
    cd2: 0,
    cd3: 0,
    cd4: 0
  });
  const [autoBattle, setAutoBattle] = useState(false);
  const autoBattleRef = useRef(false);

  useEffect(() => {
    autoBattleRef.current = autoBattle;
  }, [autoBattle]);

  const initState = () => {
    victoryFiredRef.current = false;
    const combatPower = Math.max(120, Number(user?.combatPower) || 150);
    const canCot = user?.thuyMac?.stats?.canCot || 12;
    const playerMaxHp = Math.max(180, 140 + canCot * 12);
    const bossMaxHp = Math.max(1800, (boss?.maxHp || 2000) * 2);

    stateRef.current = {
      time: 0,
      shake: 0,
      status: 'playing',
      combatPower,
      player: {
        x: W * 0.65,
        y: H * 0.52,
        r: 16,
        hp: playerMaxHp,
        maxHp: playerMaxHp,
        mp: 100,
        maxMp: 100,
        speed: 245,
        invuln: 0,
        dashTimer: 0,
        dashVx: 0,
        dashVy: 0,
        fireCd: 0,
        afterimages: []
      },
      boss: {
        x: W * 0.22,
        y: H * 0.54,
        r: 44,
        hp: bossMaxHp,
        maxHp: bossMaxHp,
        vx: 0,
        vy: 0,
        hitFlash: 0,
        attackTimer: 1.4,
        patternIdx: 0,
        telegraph: null, // { x1, y1, x2, y2, timer, maxTimer }
        dashTimer: 0,
        dashVx: 0,
        dashVy: 0
      },
      cooldowns: { s1: 0, s2: 0, s3: 0, s4: 0 },
      playerShots: [],
      bossOrbs: [],
      fx: [],
      floats: []
    };

    setHud({
      bossHp: bossMaxHp,
      bossMaxHp,
      playerHp: playerMaxHp,
      playerMaxHp,
      mp: 100,
      phase: 1,
      status: 'playing',
      cd1: 0,
      cd2: 0,
      cd3: 0,
      cd4: 0
    });
  };

  // Trigger Skills
  const castSkill = (slot) => {
    const st = stateRef.current;
    if (!st || st.status !== 'playing') return;
    const { player, boss: b, cooldowns } = st;
    const angle = Math.atan2(b.y - player.y, b.x - player.x);

    if (slot === 'basic') {
      if (player.fireCd > 0) return;
      player.fireCd = 0.24;
      st.playerShots.push({
        x: player.x,
        y: player.y,
        vx: Math.cos(angle) * 560,
        vy: Math.sin(angle) * 560,
        dmg: Math.round(st.combatPower * (0.42 + Math.random() * 0.12)),
        color: '#1a8b7d',
        len: 20,
        life: 1.8
      });
      return;
    }

    if (slot === 1 && cooldowns.s1 <= 0 && player.mp >= 15) {
      cooldowns.s1 = 3.0;
      player.mp -= 15;
      for (let i = -2; i <= 2; i++) {
        const a = angle + i * 0.16;
        st.playerShots.push({
          x: player.x,
          y: player.y,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          dmg: Math.round(st.combatPower * 0.52),
          color: '#c4933b',
          len: 24,
          life: 1.7
        });
      }
      st.fx.push({ type: 'ring', x: player.x, y: player.y, r: 10, maxR: 65, color: '#c4933b', life: 0.35, maxLife: 0.35 });
    } else if (slot === 2 && cooldowns.s2 <= 0) {
      cooldowns.s2 = 2.4;
      let dx = 0;
      let dy = 0;
      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) dy -= 1;
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) dy += 1;
      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) dx -= 1;
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) dx += 1;
      if (dx === 0 && dy === 0) {
        // Dodge perpendicular to boss
        dx = -Math.sin(angle);
        dy = Math.cos(angle);
      }
      const len = Math.hypot(dx, dy) || 1;
      player.dashVx = (dx / len) * 680;
      player.dashVy = (dy / len) * 680;
      player.dashTimer = 0.22;
      player.invuln = 0.38;
      st.fx.push({ type: 'ring', x: player.x, y: player.y, r: 8, maxR: 48, color: '#38bdf8', life: 0.3, maxLife: 0.3 });
    } else if (slot === 3 && cooldowns.s3 <= 0 && player.mp >= 25) {
      cooldowns.s3 = 5.5;
      player.mp -= 25;
      const dmg = Math.round(st.combatPower * 1.85);
      b.hp = Math.max(0, b.hp - dmg);
      b.hitFlash = 0.22;
      st.shake = 10;
      st.fx.push({ type: 'lightning', x: b.x, y: b.y, life: 0.45, maxLife: 0.45 });
      st.fx.push({ type: 'ring', x: b.x, y: b.y, r: 18, maxR: 120, color: '#eab308', life: 0.45, maxLife: 0.45 });
      st.floats.push({ x: b.x + (Math.random() - 0.5) * 30, y: b.y - 45, text: `⚡ -${dmg}`, color: '#b45309', life: 1.0, maxLife: 1.0 });
    } else if (slot === 4 && cooldowns.s4 <= 0 && player.mp >= 40) {
      cooldowns.s4 = 10.5;
      player.mp -= 40;
      st.shake = 14;
      for (let i = 0; i < 14; i++) {
        const a = (Math.PI * 2 * i) / 14;
        const sx = player.x + Math.cos(a) * 48;
        const sy = player.y + Math.sin(a) * 48;
        const aim = Math.atan2(b.y - sy, b.x - sx);
        st.playerShots.push({
          x: sx,
          y: sy,
          vx: Math.cos(aim) * 650,
          vy: Math.sin(aim) * 650,
          dmg: Math.round(st.combatPower * 0.45),
          color: '#a63d2d',
          len: 28,
          life: 1.8
        });
      }
      st.fx.push({ type: 'ring', x: player.x, y: player.y, r: 20, maxR: 150, color: '#a63d2d', life: 0.5, maxLife: 0.5 });
    }
  };

  useEffect(() => {
    initState();

    const bgImg = new Image();
    bgImg.src = '/assets/thuymac/boss_arena_bg.jpg';

    const playerImg = new Image();
    playerImg.src = skinImage || user?.avatar || '/assets/skins/standing_default.jpg';

    const bossImg = new Image();
    if (boss?.image) bossImg.src = boss.image;

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
      if (e.code === 'Digit1') castSkill(1);
      if (e.code === 'Digit2' || e.code === 'Space' || e.code === 'ShiftLeft') castSkill(2);
      if (e.code === 'Digit3') castSkill(3);
      if (e.code === 'Digit4') castSkill(4);
      if (e.code === 'KeyJ') castSkill('basic');
    };
    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTs = performance.now();
    let hudTick = 0;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (!st || !canvas) return;
      const ctx = canvas.getContext('2d');

      if (st.status === 'playing') {
        st.time += dt;
        st.shake = Math.max(0, st.shake - dt * 28);
        const { player, boss: b, cooldowns } = st;

        // Regen MP & Cooldowns
        player.mp = Math.min(player.maxMp, player.mp + dt * 9.5);
        player.fireCd = Math.max(0, player.fireCd - dt);
        player.invuln = Math.max(0, player.invuln - dt);
        b.hitFlash = Math.max(0, b.hitFlash - dt);
        cooldowns.s1 = Math.max(0, cooldowns.s1 - dt);
        cooldowns.s2 = Math.max(0, cooldowns.s2 - dt);
        cooldowns.s3 = Math.max(0, cooldowns.s3 - dt);
        cooldowns.s4 = Math.max(0, cooldowns.s4 - dt);

        // Player Movement (Dash / Keyboard / Touch / Auto)
        if (player.dashTimer > 0) {
          player.dashTimer -= dt;
          player.afterimages.push({ x: player.x, y: player.y, alpha: 0.65 });
          player.x += player.dashVx * dt;
          player.y += player.dashVy * dt;
        } else {
          let mx = 0;
          let my = 0;
          if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) my -= 1;
          if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) my += 1;
          if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) mx -= 1;
          if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) mx += 1;

          if (mx === 0 && my === 0 && pointerMoveRef.current) {
            const dx = pointerMoveRef.current.x - player.x;
            const dy = pointerMoveRef.current.y - player.y;
            if (Math.hypot(dx, dy) > 10) {
              mx = dx;
              my = dy;
            }
          } else if (mx === 0 && my === 0 && autoBattleRef.current) {
            // Auto-kite & dodge nearest orb
            const distToBoss = Math.hypot(b.x - player.x, b.y - player.y);
            const angleToBoss = Math.atan2(b.y - player.y, b.x - player.x);
            mx = -Math.sin(angleToBoss) * 0.85;
            my = Math.cos(angleToBoss) * 0.85;
            if (distToBoss < 210) {
              mx -= Math.cos(angleToBoss);
              my -= Math.sin(angleToBoss);
            } else if (distToBoss > 360) {
              mx += Math.cos(angleToBoss) * 0.5;
              my += Math.sin(angleToBoss) * 0.5;
            }
            for (const orb of st.bossOrbs) {
              const od = Math.hypot(player.x - orb.x, player.y - orb.y);
              if (od < 95) {
                mx += ((player.x - orb.x) / (od || 1)) * 2.2;
                my += ((player.y - orb.y) / (od || 1)) * 2.2;
                if (od < 42 && cooldowns.s2 <= 0) castSkill(2);
              }
            }
            if (cooldowns.s4 <= 0 && player.mp >= 40) castSkill(4);
            else if (cooldowns.s3 <= 0 && player.mp >= 25) castSkill(3);
            else if (cooldowns.s1 <= 0 && player.mp >= 15) castSkill(1);
          }

          if (mx !== 0 || my !== 0) {
            const len = Math.hypot(mx, my) || 1;
            player.x += (mx / len) * player.speed * dt;
            player.y += (my / len) * player.speed * dt;
          }
        }

        // Clamp player to arena
        player.x = Math.max(46, Math.min(W - 46, player.x));
        player.y = Math.max(54, Math.min(H - 64, player.y));

        // Continuous auto-fire sword projectiles toward Boss
        if (player.fireCd <= 0) {
          castSkill('basic');
        }

        // Update afterimages
        player.afterimages = player.afterimages
          .map((a) => ({ ...a, alpha: a.alpha - dt * 2.4 }))
          .filter((a) => a.alpha > 0);

        // Boss AI
        const phase2 = b.hp < b.maxHp * 0.5;
        if (b.telegraph) {
          b.telegraph.timer -= dt;
          if (b.telegraph.timer <= 0) {
            const a = Math.atan2(b.telegraph.y2 - b.y, b.telegraph.x2 - b.x);
            b.dashVx = Math.cos(a) * (phase2 ? 560 : 470);
            b.dashVy = Math.sin(a) * (phase2 ? 560 : 470);
            b.dashTimer = 0.55;
            b.telegraph = null;
          }
        } else if (b.dashTimer > 0) {
          b.dashTimer -= dt;
          b.x += b.dashVx * dt;
          b.y += b.dashVy * dt;
          b.x = Math.max(70, Math.min(W - 70, b.x));
          b.y = Math.max(75, Math.min(H - 85, b.y));
        } else {
          // Smooth patrol toward player at range
          const dx = player.x - b.x;
          const dy = player.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          const desiredSpeed = phase2 ? 78 : 55;
          if (d > 190) {
            b.x += (dx / d) * desiredSpeed * dt;
            b.y += (dy / d) * desiredSpeed * dt;
          } else {
            b.x += (-dy / d) * (desiredSpeed * 0.6) * dt;
            b.y += (dx / d) * (desiredSpeed * 0.6) * dt;
          }
          b.x = Math.max(75, Math.min(W - 75, b.x));
          b.y = Math.max(80, Math.min(H - 85, b.y));

          b.attackTimer -= dt;
          if (b.attackTimer <= 0) {
            const pIdx = b.patternIdx % 3;
            b.patternIdx += 1;
            const aim = Math.atan2(player.y - b.y, player.x - b.x);

            if (pIdx === 0) {
              // Pattern 1: Sweeping Arc of Ink-Spirit Orbs (like Screenshot!)
              const count = phase2 ? 9 : 7;
              const spread = 1.35;
              for (let i = 0; i < count; i++) {
                const a = aim - spread / 2 + (spread * i) / (count - 1);
                const spd = phase2 ? 235 : 195;
                st.bossOrbs.push({
                  x: b.x + Math.cos(a) * 32,
                  y: b.y + Math.sin(a) * 32,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  r: 13,
                  dmg: Math.round(player.maxHp * 0.11),
                  life: 4.5
                });
              }
              b.attackTimer = phase2 ? 1.8 : 2.3;
            } else if (pIdx === 1) {
              // Pattern 2: 360° Bát Quái Ring Wave
              const count = phase2 ? 14 : 10;
              for (let i = 0; i < count; i++) {
                const a = (Math.PI * 2 * i) / count + st.time;
                const spd = phase2 ? 195 : 165;
                st.bossOrbs.push({
                  x: b.x,
                  y: b.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  r: 12,
                  dmg: Math.round(player.maxHp * 0.1),
                  life: 5.0
                });
              }
              st.fx.push({ type: 'ring', x: b.x, y: b.y, r: 20, maxR: 110, color: '#7e22ce', life: 0.4, maxLife: 0.4 });
              b.attackTimer = phase2 ? 2.0 : 2.5;
            } else {
              // Pattern 3: Telegraphed Boss Lunge
              b.telegraph = {
                x1: b.x,
                y1: b.y,
                x2: b.x + Math.cos(aim) * 380,
                y2: b.y + Math.sin(aim) * 380,
                timer: 0.75,
                maxTimer: 0.75
              };
              b.attackTimer = phase2 ? 2.1 : 2.6;
            }
          }
        }

        // Update Player Shots
        for (let i = st.playerShots.length - 1; i >= 0; i--) {
          const s = st.playerShots[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          const hitDist = Math.hypot(s.x - b.x, s.y - b.y);
          if (hitDist < b.r + 8) {
            b.hp = Math.max(0, b.hp - s.dmg);
            b.hitFlash = 0.12;
            st.floats.push({
              x: b.x + (Math.random() - 0.5) * 40,
              y: b.y - 36,
              text: `-${s.dmg}`,
              color: s.color,
              life: 0.75,
              maxLife: 0.75
            });
            st.fx.push({ type: 'spark', x: s.x, y: s.y, color: s.color, life: 0.2, maxLife: 0.2 });
            st.playerShots.splice(i, 1);
          } else if (s.life <= 0 || s.x < -30 || s.x > W + 30 || s.y < -30 || s.y > H + 30) {
            st.playerShots.splice(i, 1);
          }
        }

        // Update Boss Orbs & Contact Damage
        for (let i = st.bossOrbs.length - 1; i >= 0; i--) {
          const o = st.bossOrbs[i];
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          o.life -= dt;
          if (player.invuln <= 0 && Math.hypot(o.x - player.x, o.y - player.y) < o.r + player.r - 4) {
            player.hp = Math.max(0, player.hp - o.dmg);
            player.invuln = 0.55;
            st.shake = 7;
            st.floats.push({ x: player.x, y: player.y - 24, text: `-${o.dmg}`, color: '#dc2626', life: 0.8, maxLife: 0.8 });
            st.bossOrbs.splice(i, 1);
            continue;
          }
          if (o.life <= 0 || o.x < -40 || o.x > W + 40 || o.y < -40 || o.y > H + 40) {
            st.bossOrbs.splice(i, 1);
          }
        }

        if (player.invuln <= 0 && Math.hypot(b.x - player.x, b.y - player.y) < b.r + player.r - 8) {
          const cdmg = Math.round(player.maxHp * 0.13);
          player.hp = Math.max(0, player.hp - cdmg);
          player.invuln = 0.75;
          st.shake = 9;
          st.floats.push({ x: player.x, y: player.y - 24, text: `-${cdmg}`, color: '#dc2626', life: 0.8, maxLife: 0.8 });
        }

        // Update FX & Floats
        st.fx = st.fx.map((f) => ({ ...f, life: f.life - dt })).filter((f) => f.life > 0);
        st.floats = st.floats
          .map((f) => ({ ...f, y: f.y - dt * 36, life: f.life - dt }))
          .filter((f) => f.life > 0);

        // Win / Lose Check
        if (b.hp <= 0) {
          st.status = 'victory';
          if (!victoryFiredRef.current) {
            victoryFiredRef.current = true;
            onVictory?.(boss);
          }
        } else if (player.hp <= 0) {
          st.status = 'defeat';
        }
      }

      // ==================== RENDER 60FPS INK-WASH ARENA ====================
      ctx.save();
      if (st.shake > 0) {
        ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      }

      // 1. Top-Down Snowy-Jade Bagua Arena Background
      ctx.fillStyle = '#ece9df';
      ctx.fillRect(0, 0, W, H);
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, W, H);
      }

      // 2. Subtle Rotating Ink Bagua Formation Ring
      ctx.save();
      ctx.translate(W * 0.42, H * 0.52);
      ctx.rotate(st.time * 0.08);
      ctx.strokeStyle = 'rgba(26, 77, 76, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 122, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 3. Boss Lunge Telegraph Warning
      const { boss: b, player } = st;
      if (b.telegraph) {
        ctx.save();
        ctx.strokeStyle = 'rgba(166, 61, 45, 0.65)';
        ctx.lineWidth = 44;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.telegraph.x1, b.telegraph.y1);
        ctx.lineTo(b.telegraph.x2, b.telegraph.y2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Player Dash Afterimages
      for (const a of player.afterimages) {
        ctx.save();
        ctx.globalAlpha = a.alpha * 0.55;
        ctx.fillStyle = '#1a8b7d';
        ctx.beginPath();
        ctx.arc(a.x, a.y, player.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Boss Entity (Ink-Wash Shadow + Aura + Sprite)
      ctx.save();
      const breathe = Math.sin(st.time * 4) * 3;
      ctx.fillStyle = 'rgba(15, 23, 30, 0.28)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + b.r - 4, b.r * 0.9, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Phase 2 Demon Aura
      if (b.hp < b.maxHp * 0.5) {
        ctx.strokeStyle = 'rgba(166, 61, 45, 0.7)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(b.x, b.y + breathe, b.r + 10 + Math.sin(st.time * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(b.x, b.y + breathe, b.r, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();
      if (bossImg.complete && bossImg.naturalWidth > 0) {
        ctx.drawImage(bossImg, b.x - b.r, b.y + breathe - b.r, b.r * 2, b.r * 2);
      } else {
        const grad = ctx.createRadialGradient(b.x, b.y + breathe, 8, b.x, b.y + breathe, b.r);
        grad.addColorStop(0, '#3b1c2a');
        grad.addColorStop(1, '#111820');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      if (b.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 250, 230, 0.55)';
        ctx.fillRect(b.x - b.r, b.y + breathe - b.r, b.r * 2, b.r * 2);
      }
      ctx.restore();
      ctx.strokeStyle = b.hitFlash > 0 ? '#facc15' : '#24303c';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();

      // 6. Player Cultivator Entity + Mini HP Bar above head
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + player.r + 2, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();
      if (playerImg.complete && playerImg.naturalWidth > 0) {
        ctx.drawImage(playerImg, player.x - player.r, player.y - player.r, player.r * 2, player.r * 2);
      } else {
        ctx.fillStyle = '#1a4d4c';
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = player.invuln > 0 ? '#38bdf8' : '#c4933b';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Mini HP bar above player head (authentic to screenshot!)
      const hpRatio = player.hp / Math.max(1, player.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 30, 0.75)';
      ctx.fillRect(player.x - 18, player.y - 26, 36, 5);
      ctx.fillStyle = hpRatio > 0.35 ? '#22c55e' : '#ef4444';
      ctx.fillRect(player.x - 17, player.y - 25, 34 * hpRatio, 3);
      ctx.restore();

      // 7. Boss Bullet-Hell Ink-Spirit Orbs (Signature Purple/Ink Orbs from Screenshot!)
      for (const o of st.bossOrbs) {
        ctx.save();
        const g = ctx.createRadialGradient(o.x - 3, o.y - 3, 2, o.x, o.y, o.r);
        g.addColorStop(0, '#f3e8ff');
        g.addColorStop(0.45, '#9333ea');
        g.addColorStop(0.8, '#3b0764');
        g.addColorStop(1, 'rgba(17, 24, 39, 0.9)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // 8. Player Flying Sword Projectiles
      for (const s of st.playerShots) {
        const a = Math.atan2(s.vy, s.vx);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(a);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s.len * 0.6, 0);
        ctx.lineTo(s.len * 0.6, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // 9. Skill VFX (Rings, Lightning Pillars, Sparks)
      for (const f of st.fx) {
        const t = 1 - f.life / f.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        if (f.type === 'ring') {
          ctx.strokeStyle = f.color;
          ctx.lineWidth = 4 * (1 - t);
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r + (f.maxR - f.r) * t, 0, Math.PI * 2);
          ctx.stroke();
        } else if (f.type === 'lightning') {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 8 * (1 - t);
          ctx.beginPath();
          ctx.moveTo(f.x, 0);
          ctx.lineTo(f.x - 14, f.y * 0.35);
          ctx.lineTo(f.x + 12, f.y * 0.7);
          ctx.lineTo(f.x, f.y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * (1 - t);
          ctx.stroke();
        } else if (f.type === 'spark') {
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.arc(f.x, f.y, 10 * (1 - t), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 10. Floating Damage Numbers
      ctx.save();
      ctx.font = 'bold 16px "Literata", serif';
      ctx.textAlign = 'center';
      for (const fl of st.floats) {
        ctx.globalAlpha = Math.min(1, fl.life / fl.maxLife);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.restore();

      ctx.restore();

      // Sync React HUD at ~12Hz for smooth bars without overhead
      hudTick += dt;
      if (hudTick >= 0.08) {
        hudTick = 0;
        setHud({
          bossHp: Math.round(st.boss.hp),
          bossMaxHp: st.boss.maxHp,
          playerHp: Math.round(st.player.hp),
          playerMaxHp: st.player.maxHp,
          mp: Math.round(st.player.mp),
          phase: st.boss.hp < st.boss.maxHp * 0.5 ? 2 : 1,
          status: st.status,
          cd1: Number(st.cooldowns.s1.toFixed(1)),
          cd2: Number(st.cooldowns.s2.toFixed(1)),
          cd3: Number(st.cooldowns.s3.toFixed(1)),
          cd4: Number(st.cooldowns.s4.toFixed(1))
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [boss?.id]);

  // Pointer / Touch Drag-to-Move on Canvas
  const updatePointer = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    pointerMoveRef.current = {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H
    };
  };

  return (
    <div className="space-y-3">
      {/* Top Arena Bar */}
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
              <span>{boss?.name}</span>
              {hud.phase === 2 && (
                <span className="px-2 py-0.5 rounded bg-[#a63d2d] text-[#faf7f0] text-[10px] font-bold animate-pulse">
                  CUỒNG BẠO
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#5e7180]">
              Di chuyển: <strong>WASD / Phím Mũi Tên</strong> hoặc <strong>Kéo Chuột / Chạm Màn Hình</strong> để né Ma Châu • <strong>Space</strong> Độn Ảnh
            </div>
          </div>
        </div>

        <button
          onClick={() => setAutoBattle((v) => !v)}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            autoBattle
              ? 'bg-[#1a4d4c] text-[#f4e4bc] shadow'
              : 'bg-[#eae5d8] text-[#24303c] hover:bg-[#dfd8c5]'
          }`}
        >
          <Bot className="w-4 h-4" />
          {autoBattle ? 'Đang Tự Né & Đánh' : 'Bật Tự Chiến'}
        </button>
      </div>

      {/* 16:9 Real-Time 60FPS Arena Stage */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-[#3a2f26] shadow-2xl bg-[#ece9df] select-none">
        {/* Top Boss HP Bar Overlay */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[72%] max-w-lg pointer-events-none">
          <div className="flex justify-between text-[11px] font-bold text-[#1f2e3a] bg-[#faf7f0]/85 px-2.5 py-0.5 rounded-t-lg border border-b-0 border-[#cfc4ab]">
            <span>🐉 {boss?.name}</span>
            <span className="text-[#a63d2d]">
              {hud.bossHp.toLocaleString('vi-VN')} / {hud.bossMaxHp.toLocaleString('vi-VN')}
            </span>
          </div>
          <div className="h-3 rounded-b-lg bg-[#241c1a]/85 border border-[#c4933b] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#a63d2d] via-[#dc2626] to-[#f59e0b] transition-all duration-150"
              style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
            />
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseDown={updatePointer}
          onMouseMove={(e) => { if (e.buttons === 1) updatePointer(e); }}
          onMouseUp={() => { pointerMoveRef.current = null; }}
          onMouseLeave={() => { pointerMoveRef.current = null; }}
          onTouchStart={updatePointer}
          onTouchMove={updatePointer}
          onTouchEnd={() => { pointerMoveRef.current = null; }}
          className="w-full h-full block cursor-crosshair touch-none"
        />

        {/* Bottom-Center Compact Xianxia Skill Bar (Signature Layout from Screenshot!) */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 bg-[#1c1916]/90 backdrop-blur-md border border-[#8a7554] rounded-xl px-3 py-2 shadow-2xl flex flex-col gap-1.5 min-w-[290px] sm:min-w-[360px]">
          <div className="grid grid-cols-2 gap-2">
            <div className="h-2 rounded-full bg-[#382522] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#b91c1c] to-[#ef4444] transition-all"
                style={{ width: `${Math.round((hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100)}%` }}
              />
            </div>
            <div className="h-2 rounded-full bg-[#1a2c38] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0284c7] to-[#38bdf8] transition-all"
                style={{ width: `${hud.mp}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            {[
              { slot: 1, keyLabel: '1', name: 'Ngũ Kiếm', cd: hud.cd1, icon: Swords, bg: 'from-[#9a3412] to-[#c2410c]' },
              { slot: 2, keyLabel: 'Space', name: 'Độn Ảnh', cd: hud.cd2, icon: Wind, bg: 'from-[#0369a1] to-[#0284c7]' },
              { slot: 3, keyLabel: '3', name: 'Thiên Lôi', cd: hud.cd3, icon: Zap, bg: 'from-[#a16207] to-[#ca8a04]' },
              { slot: 4, keyLabel: '4', name: 'Vạn Kiếm', cd: hud.cd4, icon: Sparkles, bg: 'from-[#7f1d1d] to-[#b91c1c]' }
            ].map((sk) => {
              const Icon = sk.icon;
              return (
                <button
                  key={sk.slot}
                  onClick={() => castSkill(sk.slot)}
                  disabled={sk.cd > 0 || hud.status !== 'playing'}
                  className={`relative w-12 h-11 sm:w-14 sm:h-12 rounded-lg bg-gradient-to-b ${sk.bg} border border-[#d6b97d] text-[#faf7f0] flex flex-col items-center justify-center shadow cursor-pointer disabled:opacity-45`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[9px] font-bold leading-none mt-0.5">{sk.name}</span>
                  <span className="absolute -top-1.5 -left-1 px-1 rounded bg-[#141210] text-[8px] font-bold text-[#f4d792] border border-[#8a7554]">
                    {sk.keyLabel}
                  </span>
                  {sk.cd > 0 && (
                    <span className="absolute inset-0 bg-black/65 rounded-lg flex items-center justify-center text-xs font-bold text-amber-200">
                      {sk.cd}s
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Victory / Defeat Overlay */}
        {hud.status !== 'playing' && (
          <div className="absolute inset-0 z-20 bg-[#141a1d]/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h3
              className={`text-4xl font-bold ${hud.status === 'victory' ? 'text-[#f4d792]' : 'text-[#fca5a5]'}`}
              style={{ fontFamily: "'Charm', cursive" }}
            >
              {hud.status === 'victory' ? 'Trảm Diệt Yêu Vương Thành Công!' : 'Đạo Hữu Đã Trọng Thương!'}
            </h3>
            <p className="text-xs sm:text-sm text-[#e7e2d5] mt-2 max-w-md">
              {hud.status === 'victory'
                ? `Đã nhận thưởng Tu Vi, Đan Dược và Độ Kiếp Phù từ 【${boss?.name}】!`
                : 'Hãy dùng phím Space (Độn Ảnh) để né Ma Châu hoặc Tẩy Tủy tăng Chiến Lực rồi tái chiến!'}
            </p>
            <div className="mt-5 flex gap-3">
              <button
                onClick={initState}
                className="px-5 py-2.5 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Tái Chiến
              </button>
              <button
                onClick={onExit}
                className="px-5 py-2.5 rounded-xl bg-[#faf7f0] text-[#1f2e3a] text-xs font-bold cursor-pointer"
              >
                Chọn Boss Khác
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
