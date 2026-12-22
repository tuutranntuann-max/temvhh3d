import React, { useEffect, useRef, useState } from 'react';

const RIG_ASSET_VERSION = 'v5';

const PART_NAMES = [
  'head_complete',
  'side_locks',
  'back_hair',
  'hair_ribbon',
  'eyes_closed',
  'mouth_shout',
  'torso_robe',
  'jade_tassel',
  'inner_skirt',
  'waist_ribbon',
  'sleeve_upper_r',
  'sleeve_drape_r',
  'upper_arm_r',
  'forearm_r',
  'hand_open_r',
  'hand_cast',
  'upper_arm_l',
  'sleeve_upper_l',
  'sleeve_drape_l',
  'forearm_l',
  'hand_open_l',
  'hand_fist_l',
  'thigh_r',
  'thigh_l',
  'boot_r',
  'boot_l',
  'sword',
  'spirit_dagger'
];

let cachedImages = null;
let loadPromise = null;

function loadAllRigParts() {
  if (cachedImages) return Promise.resolve(cachedImages);
  if (loadPromise) return loadPromise;

  loadPromise = Promise.all(
    PART_NAMES.map(
      (name) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve([name, img]);
          img.onerror = () => resolve([name, null]);
          img.src = `/assets/rig/${name}.png?${RIG_ASSET_VERSION}`;
        })
    )
  ).then((entries) => {
    cachedImages = Object.fromEntries(entries);
    return cachedImages;
  });

  return loadPromise;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Frameless 60FPS Hierarchical 2D Skeletal Rigged Cultivator
 * Supports: idle, walk (di chuyển), slash (chém kiếm liên hoàn), wave (vung tay & chớp mắt),
 * palm (kết ấn phóng phi đao), fly (ngự kiếm phi hành), tribulation (lôi đình độ kiếp),
 * ultimate (vạn kiếm quy tông), meditate (tọa thiền).
 */
export default function SpineRiggedCultivator({
  pose = 'standing',
  actionState = 'idle',
  windStrength = 1.0,
  daggerCount = 4,
  holdingSword = true,
  showDebugBones = false,
  isTribulation = false,
  blinkSignal = 0,
  auraColor = '#22d3ee',
  width = 360,
  height = 430,
  interactive = true,
  className = ''
}) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(Boolean(cachedImages));
  const mouseRef = useRef({ x: 0, y: 0, active: false });

  // Frameless overflow bleed margin so sword, slashes, lightning & daggers NEVER clip!
  const bleedX = 250;
  const bleedY = 160;
  const fullW = width + bleedX * 2;
  const fullH = height + bleedY * 2;

  const propsRef = useRef({
    pose,
    actionState,
    windStrength,
    daggerCount,
    holdingSword,
    showDebugBones,
    isTribulation,
    blinkSignal,
    auraColor
  });
  propsRef.current = {
    pose,
    actionState,
    windStrength,
    daggerCount,
    holdingSword,
    showDebugBones,
    isTribulation,
    blinkSignal,
    auraColor
  };

  useEffect(() => {
    let mounted = true;
    loadAllRigParts().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const P = cachedImages;
    if (!P) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(fullW * dpr);
    canvas.height = Math.round(fullH * dpr);

    const rig = {
      time: 0,
      actionTimer: 0,
      lastAction: propsRef.current.actionState,
      lastBlinkSignal: propsRef.current.blinkSignal,

      rootX: 0,
      rootY: 0,
      rootRot: 0,
      torsoRot: 0,
      breathScaleY: 1,
      breathScaleX: 1,
      headRot: 0,

      rShoulder: 0.14,
      rElbow: 0.08,
      rWrist: 0,

      lShoulder: -0.14,
      lElbow: -0.08,
      lWrist: 0,

      rHip: 0,
      rKnee: 0,
      lHip: 0,
      lKnee: 0,

      hairAngle: 0,
      ribbonAngle: 0,
      tasselAngle: 0,
      tasselVel: 0,
      sleeveDrapeR: 0,
      sleeveDrapeL: 0,
      skirtSway: 0,
      prevRootX: 0,

      blinkCooldown: 1.8,
      blinkDuration: 0,
      doubleBlinkPending: false,

      swordTrail: [],
      launchedDaggers: [],
      lightningBolts: [],
      shockwaves: [],
      boltCooldown: 0.15,

      particles: Array.from({ length: 34 }, (_, i) => ({
        x: (Math.random() - 0.5) * 280,
        y: (Math.random() - 0.5) * 350,
        vy: -0.5 - Math.random() * 1.1,
        r: 1.3 + Math.random() * 2.4,
        alpha: 0.22 + Math.random() * 0.55,
        phase: i * 0.7
      }))
    };

    let rafId;
    let lastTs = performance.now();

    const drawPart = (img, ax, ay, scaleX = 1, scaleY = 1) => {
      if (!img) return;
      ctx.save();
      if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
      ctx.drawImage(img, -ax, -ay, img.width, img.height);
      ctx.restore();
    };

    const localToWorld = (lx, ly) => {
      const m = ctx.getTransform();
      return {
        x: (m.a * lx + m.c * ly + m.e) / dpr,
        y: (m.b * lx + m.d * ly + m.f) / dpr
      };
    };

    const spawnTribulationBolt = (targetX, targetY, topY) => {
      const startX = targetX + (Math.random() - 0.5) * 180;
      const pts = [{ x: startX, y: topY }];
      const steps = 9;
      const branches = [];
      for (let i = 1; i <= steps; i++) {
        const p = i / steps;
        const nx =
          lerp(startX, targetX, p) + (i === steps ? 0 : (Math.random() - 0.5) * 48);
        const ny = lerp(topY, targetY, p);
        pts.push({ x: nx, y: ny });

        // Secondary forked lightning branches!
        if (i >= 2 && i <= 7 && Math.random() < 0.55) {
          const bPts = [{ x: nx, y: ny }];
          let bx = nx;
          let by = ny;
          const dir = Math.random() < 0.5 ? -1 : 1;
          for (let b = 0; b < 3; b++) {
            bx += dir * (14 + Math.random() * 22);
            by += 18 + Math.random() * 22;
            bPts.push({ x: bx, y: by });
          }
          branches.push(bPts);
        }
      }
      const colors = ['#fde047', '#c084fc', '#38bdf8'];
      rig.lightningBolts.push({
        pts,
        branches,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.24,
        maxLife: 0.24
      });
      rig.shockwaves.push({
        x: targetX,
        y: targetY,
        r: 12,
        life: 0.38
      });
    };

    const render = (now) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;

      const {
        pose: curPose,
        actionState: curAction,
        windStrength: wind,
        daggerCount: numDaggers,
        holdingSword: keepSword,
        showDebugBones: debugBones,
        isTribulation: propTribulation,
        blinkSignal: curBlinkSig,
        auraColor: mainColor
      } = propsRef.current;

      const mode =
        propTribulation && curAction === 'idle'
          ? 'tribulation'
          : curPose === 'meditate' && curAction === 'idle'
          ? 'meditate'
          : curAction;

      const activeTribulation = propTribulation || mode === 'tribulation';

      if (curBlinkSig !== rig.lastBlinkSignal) {
        rig.lastBlinkSignal = curBlinkSig;
        rig.blinkDuration = 0.22;
        rig.doubleBlinkPending = true;
      }

      if (mode !== rig.lastAction) {
        rig.lastAction = mode;
        rig.actionTimer = 0;
        rig.swordTrail = [];
        if (mode === 'palm' || mode === 'ultimate') {
          rig.launchedDaggers = Array.from({ length: mode === 'ultimate' ? 7 : 4 }, (_, i) => ({
            x: 18 + (i % 2) * 14,
            y: -58 + (i - 1.5) * 26,
            vx: 430 + i * 55,
            vy: (i - 1.5) * 18,
            delay: i * 0.07,
            life: 1.15
          }));
        }
      }

      rig.time += dt;
      rig.actionTimer += dt;
      const t = rig.time;
      const at = rig.actionTimer;

      // Expressive Natural Eye Blinking (with occasional realistic double-blink!)
      rig.blinkCooldown -= dt;
      if (rig.blinkCooldown <= 0) {
        rig.blinkDuration = 0.16;
        if (rig.doubleBlinkPending) {
          rig.doubleBlinkPending = false;
          rig.blinkCooldown = 0.28;
        } else {
          rig.doubleBlinkPending = Math.random() < 0.35;
          rig.blinkCooldown = rig.doubleBlinkPending ? 0.32 : 1.9 + Math.random() * 1.8;
        }
      }
      if (rig.blinkDuration > 0) rig.blinkDuration -= dt;
      const isBlinking = rig.blinkDuration > 0;

      let target = {
        rootX: 0,
        rootY: 0,
        rootRot: 0,
        torsoRot: 0,
        breathY: 1 + Math.sin(t * 2.5) * 0.014,
        breathX: 1 - Math.sin(t * 2.5) * 0.008,
        headRot: Math.sin(t * 1.6) * 0.032,
        rShoulder: 0.12 + Math.sin(t * 2.2) * 0.045,
        rElbow: 0.08 + Math.sin(t * 2.2 - 0.6) * 0.04,
        rWrist: 0,
        lShoulder: -0.14 - Math.sin(t * 2.2) * 0.05,
        lElbow: -0.12 - Math.sin(t * 2.2 - 0.6) * 0.04,
        lWrist: 0.06,
        rHip: -0.03,
        rKnee: 0.02,
        lHip: 0.04,
        lKnee: 0.01
      };

      let useCastHandR = false;
      let useFistHandL = keepSword;
      let drawSwordInHand = keepSword;
      let drawFlyingSwordMount = false;
      let isShouting = false;
      let blendSpeed = 10;

      if (mouseRef.current.active && interactive) {
        target.headRot += mouseRef.current.x * 0.13;
        target.torsoRot += mouseRef.current.x * 0.05;
      }

      if (mode === 'walk') {
        const w = t * 6.8;
        const stride = Math.sin(w);
        const bounce = Math.abs(Math.cos(w));
        target.rootX = Math.sin(t * 1.7) * 26; // Subtle lateral patrol movement!
        target.rootY = -bounce * 10 + 3;
        target.rootRot = 0.05;
        target.torsoRot = 0.06 + Math.sin(w) * 0.04;
        target.headRot = -0.03 + Math.sin(w - 0.4) * 0.035;

        target.rHip = stride * 0.46;
        target.rKnee = stride < 0 ? -stride * 0.58 : 0.08;
        target.lHip = -stride * 0.46;
        target.lKnee = stride > 0 ? stride * 0.58 : 0.08;

        target.rShoulder = -stride * 0.42 + 0.12;
        target.rElbow = -0.25 - Math.max(0, stride) * 0.28;
        target.lShoulder = stride * 0.38 - 0.18;
        target.lElbow = -0.28;
        target.lWrist = 0.25;
        blendSpeed = 14;
      } else if (mode === 'wave') {
        // Dedicated "Vung Tay & Chớp Mắt" (Flowing Daoist Sleeve Wave & Expressive Blinking!)
        useCastHandR = true;
        useFistHandL = keepSword;
        blendSpeed = 12;
        const sw = t * 3.8;
        target.rootY = Math.sin(sw) * 5;
        target.torsoRot = Math.sin(sw * 0.5) * 0.08;
        target.headRot = Math.sin(sw * 0.5 + 0.4) * 0.1;
        // Both arms wave gracefully in wide sweeping Tai-Chi / Daoist arcs so wide sleeves billow!
        target.rShoulder = -0.95 + Math.sin(sw) * 0.65;
        target.rElbow = -0.35 + Math.cos(sw) * 0.35;
        target.rWrist = Math.sin(sw + 0.8) * 0.4;

        target.lShoulder = -0.85 - Math.sin(sw) * 0.62;
        target.lElbow = -0.25 - Math.cos(sw) * 0.32;
        target.lWrist = Math.cos(sw) * 0.35;
      } else if (mode === 'slash') {
        // Combo Sword Slash: Overhead Cleave + Rising Reverse Cross-Slash!
        useFistHandL = true;
        drawSwordInHand = true;
        useCastHandR = true;
        blendSpeed = 22;

        const cycle = at % 1.35;
        if (cycle < 0.18) {
          // Wind-up 1
          const p = cycle / 0.18;
          target.rootX = -12 * p;
          target.rootY = -6 * p;
          target.torsoRot = -0.18 * p;
          target.headRot = 0.09 * p;
          target.lShoulder = lerp(-0.2, -2.4, p);
          target.lElbow = lerp(-0.2, -0.45, p);
          target.lWrist = lerp(0.1, -0.45, p);
          target.rShoulder = 0.58 * p;
          target.rElbow = -0.5 * p;
          target.rHip = -0.18 * p;
          target.lHip = 0.22 * p;
        } else if (cycle < 0.46) {
          // Downward 165-deg Cleave!
          const p = (cycle - 0.18) / 0.28;
          const ease = 1 - Math.pow(1 - p, 3);
          isShouting = true;
          target.rootX = lerp(-12, 26, ease);
          target.rootY = lerp(-6, 9, ease);
          target.torsoRot = lerp(-0.18, 0.25, ease);
          target.headRot = lerp(0.09, -0.1, ease);
          target.lShoulder = lerp(-2.4, 0.76, ease);
          target.lElbow = lerp(-0.45, 0.16, ease);
          target.lWrist = lerp(-0.45, 1.18, ease);
          target.rShoulder = 0.78;
          target.rElbow = 0.35;
          target.rHip = -0.28;
          target.rKnee = 0.22;
          target.lHip = 0.34;
          target.lKnee = 0.12;
        } else if (cycle < 0.85) {
          // Reverse Rising Cross-Slash!
          const p = (cycle - 0.46) / 0.39;
          const ease = 1 - Math.pow(1 - p, 2);
          isShouting = p < 0.65;
          target.rootX = lerp(26, 14, ease);
          target.rootY = lerp(9, -12, ease);
          target.torsoRot = lerp(0.25, -0.12, ease);
          target.lShoulder = lerp(0.76, -1.85, ease);
          target.lElbow = lerp(0.16, -0.22, ease);
          target.lWrist = lerp(1.18, -0.25, ease);
          target.rShoulder = lerp(0.78, -0.65, ease);
          target.rElbow = -0.45;
          target.rHip = -0.2;
          target.lHip = 0.25;
        } else {
          // Recovery
          const p = Math.min(1, (cycle - 0.85) / 0.5);
          target.rootX = lerp(14, 0, p);
          target.rootY = lerp(-12, 0, p);
          target.torsoRot = lerp(-0.12, 0, p);
          target.lShoulder = lerp(-1.85, -0.16, p);
          target.lElbow = lerp(-0.22, -0.12, p);
          target.lWrist = lerp(-0.25, 0.08, p);
          target.rShoulder = lerp(-0.65, 0.14, p);
        }
      } else if (mode === 'palm' || mode === 'shield') {
        useCastHandR = true;
        blendSpeed = 16;
        isShouting = at % 1.1 < 0.45;
        const pulse = Math.sin(t * 10) * 0.04;
        target.rootX = 8;
        target.rootY = Math.sin(t * 4) * 4;
        target.torsoRot = 0.11;
        target.headRot = -0.05;
        target.rShoulder = -1.18 + pulse;
        target.rElbow = -0.25;
        target.rWrist = 0.35;
        target.lShoulder = -0.62;
        target.lElbow = -0.42;
        target.lWrist = -0.35;
        target.rHip = -0.16;
        target.lHip = 0.22;
        target.lKnee = 0.14;
      } else if (mode === 'fly') {
        drawSwordInHand = false;
        useFistHandL = false;
        useCastHandR = true;
        drawFlyingSwordMount = true;
        blendSpeed = 10;

        const hover = Math.sin(t * 3.2);
        target.rootX = Math.cos(t * 1.8) * 10;
        target.rootY = -26 + hover * 10;
        target.rootRot = 0.07 + hover * 0.025;
        target.torsoRot = 0.06;
        target.headRot = -0.05;
        target.rShoulder = -0.62 + hover * 0.05;
        target.rElbow = -0.85;
        target.rWrist = -0.25;
        target.lShoulder = -0.48 - hover * 0.06;
        target.lElbow = -0.18;
        target.rHip = -0.15;
        target.rKnee = 0.14;
        target.lHip = 0.18;
        target.lKnee = 0.08;
      } else if (mode === 'tribulation') {
        // ⚡ LÔI ĐÌNH ĐỘ KIẾP (Heavenly Thunder Tribulation):
        // Levitates against storm gale, raises glowing Sword skyward to clash with Heavenly Lightning
        // while right hand projects an overhead Golden Bagua Dharma Shield!
        useFistHandL = true;
        drawSwordInHand = true;
        useCastHandR = true;
        isShouting = Math.sin(t * 5) > -0.2;
        blendSpeed = 16;

        const shudder = rig.lightningBolts.length > 0 ? (Math.random() - 0.5) * 4.5 : 0;
        const hover = Math.sin(t * 4.5);
        target.rootX = shudder;
        target.rootY = -22 + hover * 6 + Math.abs(shudder) * 0.6;
        target.torsoRot = -0.06;
        target.headRot = -0.12; // Looking defiantly up at the Thunder Heavens!

        // Left arm thrusts sword diagonally skyward as a lightning rod!
        target.lShoulder = -2.55 + hover * 0.06;
        target.lElbow = -0.12;
        target.lWrist = -0.22;

        // Right arm channels Dharma Sword-Seal upward!
        target.rShoulder = -1.65 - hover * 0.06;
        target.rElbow = -0.35;
        target.rWrist = 0.2;

        target.rHip = -0.18;
        target.rKnee = 0.26;
        target.lHip = 0.22;
        target.lKnee = 0.16;
      } else if (mode === 'meditate') {
        drawSwordInHand = false;
        useFistHandL = false;
        useCastHandR = true;
        blendSpeed = 8;

        const hover = Math.sin(t * 2.4);
        target.rootY = -10 + hover * 8;
        target.rShoulder = -0.32;
        target.rElbow = -0.95;
        target.rWrist = -0.3;
        target.lShoulder = 0.32;
        target.lElbow = 0.95;
        target.lWrist = 0.3;
        target.rHip = 0.85;
        target.rKnee = -1.35;
        target.lHip = -0.85;
        target.lKnee = 1.35;
      } else if (mode === 'ultimate') {
        useFistHandL = true;
        drawSwordInHand = true;
        useCastHandR = true;
        isShouting = true;
        blendSpeed = 15;

        const hover = Math.sin(t * 8);
        target.rootY = -28 + hover * 5;
        target.torsoRot = -0.07;
        target.headRot = -0.08;
        target.lShoulder = -2.75 + hover * 0.05;
        target.lElbow = -0.15;
        target.lWrist = -0.18;
        target.rShoulder = -0.75;
        target.rElbow = -0.7;
        target.rHip = -0.12;
        target.rKnee = 0.25;
        target.lHip = 0.16;
        target.lKnee = 0.15;
      }

      const k = Math.min(1, dt * blendSpeed);
      rig.rootX = lerp(rig.rootX, target.rootX, k);
      rig.rootY = lerp(rig.rootY, target.rootY, k);
      rig.rootRot = lerpAngle(rig.rootRot, target.rootRot, k);
      rig.torsoRot = lerpAngle(rig.torsoRot, target.torsoRot, k);
      rig.breathScaleY = lerp(rig.breathScaleY, target.breathY, k);
      rig.breathScaleX = lerp(rig.breathScaleX, target.breathX, k);
      rig.headRot = lerpAngle(rig.headRot, target.headRot, k);

      rig.rShoulder = lerpAngle(rig.rShoulder, target.rShoulder, k);
      rig.rElbow = lerpAngle(rig.rElbow, target.rElbow, k);
      rig.rWrist = lerpAngle(rig.rWrist, target.rWrist, k);

      rig.lShoulder = lerpAngle(rig.lShoulder, target.lShoulder, k);
      rig.lElbow = lerpAngle(rig.lElbow, target.lElbow, k);
      rig.lWrist = lerpAngle(rig.lWrist, target.lWrist, k);

      rig.rHip = lerpAngle(rig.rHip, target.rHip, k);
      rig.rKnee = lerpAngle(rig.rKnee, target.rKnee, k);
      rig.lHip = lerpAngle(rig.lHip, target.lHip, k);
      rig.lKnee = lerpAngle(rig.lKnee, target.lKnee, k);

      // Cloth & Hair Secondary Pendulum Physics
      const vx = (rig.rootX - rig.prevRootX) / dt;
      rig.prevRootX = rig.rootX;

      const effectiveWind =
        wind *
        (activeTribulation
          ? 2.35
          : mode === 'fly'
          ? 2.1
          : mode === 'ultimate'
          ? 1.9
          : mode === 'wave'
          ? 1.6
          : mode === 'walk'
          ? 1.4
          : 1.0);

      const windWave =
        Math.sin(t * 2.9) * 0.1 * effectiveWind +
        Math.sin(t * 5.3 + 0.8) * 0.042 * effectiveWind +
        0.06 * effectiveWind;

      const targetHair = windWave - vx * 0.002 - rig.torsoRot * 0.4;
      rig.hairAngle = lerp(rig.hairAngle, Math.max(-0.45, Math.min(0.55, targetHair)), Math.min(1, dt * 8));
      rig.ribbonAngle =
        windWave * 1.45 + Math.sin(t * 6.4) * 0.075 * effectiveWind - vx * 0.0022;

      const tasselForce = (windWave * 1.25 - vx * 0.0038 - rig.tasselAngle) * 42 - rig.tasselVel * 5.5;
      rig.tasselVel += tasselForce * dt;
      rig.tasselAngle = Math.max(-0.65, Math.min(0.65, rig.tasselAngle + rig.tasselVel * dt));

      const targetDrapeR = -rig.rShoulder * 0.78 + windWave * 0.82 - vx * 0.0016;
      const targetDrapeL = -rig.lShoulder * 0.78 + windWave * 0.82 - vx * 0.0016;
      rig.sleeveDrapeR = lerp(rig.sleeveDrapeR, targetDrapeR, Math.min(1, dt * 11));
      rig.sleeveDrapeL = lerp(rig.sleeveDrapeL, targetDrapeL, Math.min(1, dt * 11));
      rig.skirtSway = lerp(rig.skirtSway, windWave * 0.42 - vx * 0.0011, Math.min(1, dt * 9));

      // ==================== RENDERING ON FRAMELESS BLEED CANVAS ====================
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, fullW, fullH);

      const stageScale = Math.min(width / 355, height / 475) * 0.92;
      const originX = fullW * 0.5;
      const originY = bleedY + height * 0.47;

      // Soft Borderless Atmospheric Qi Aura
      ctx.save();
      const auraHex = activeTribulation ? '#a855f7' : mainColor;
      const bgGlow = ctx.createRadialGradient(
        originX,
        originY - 10,
        8,
        originX,
        originY - 10,
        Math.max(width, height) * 0.62
      );
      bgGlow.addColorStop(0, `${auraHex}32`);
      bgGlow.addColorStop(0.5, `${auraHex}10`);
      bgGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(originX, originY - 10, Math.max(width, height) * 0.62, 0, Math.PI * 2);
      ctx.fill();

      // Overhead Swirling Cửu Tiêu Kiếp Vân (Thunder Tribulation Storm Clouds — soft radial lobes, ZERO box edge!)
      if (activeTribulation) {
        const cloudBaseY = originY - 235 * stageScale;
        for (let c = -2; c <= 2; c++) {
          const cxCloud = originX + c * 52 * stageScale + Math.sin(t * 1.8 + c) * 14;
          const cyCloud = cloudBaseY + Math.abs(c) * 8 + Math.cos(t * 2.3 + c) * 6;
          const rCloud = (95 - Math.abs(c) * 10) * stageScale;
          const cg = ctx.createRadialGradient(cxCloud, cyCloud, 6, cxCloud, cyCloud, rCloud);
          const flash = rig.lightningBolts.length > 0 && Math.abs(c) <= 1 ? 0.48 : 0.26;
          cg.addColorStop(0, `rgba(168, 85, 247, ${flash})`);
          cg.addColorStop(0.45, 'rgba(30, 27, 75, 0.52)');
          cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cxCloud, cyCloud, rCloud, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Ambient Spirit Particles
      rig.particles.forEach((pt) => {
        if (mode === 'fly') {
          pt.x -= dt * 340;
          pt.y += Math.sin(t * 3 + pt.phase) * 0.3;
          if (pt.x < -230) {
            pt.x = 230;
            pt.y = (Math.random() - 0.5) * 340;
          }
          ctx.strokeStyle = `${mainColor}50`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(originX + pt.x * stageScale, originY + pt.y * stageScale);
          ctx.lineTo(originX + (pt.x + 34) * stageScale, originY + pt.y * stageScale);
          ctx.stroke();
        } else {
          pt.y += pt.vy * (activeTribulation || mode === 'ultimate' ? 2.8 : 1);
          pt.x += Math.sin(t * 2 + pt.phase) * 0.35 * effectiveWind;
          if (pt.y < -230) {
            pt.y = 210;
            pt.x = (Math.random() - 0.5) * 240;
          }
          ctx.fillStyle = activeTribulation && pt.phase % 2 > 1 ? '#fde047' : mainColor;
          ctx.globalAlpha = pt.alpha * (0.6 + 0.4 * Math.sin(t * 3 + pt.phase));
          ctx.beginPath();
          ctx.arc(originX + pt.x * stageScale, originY + pt.y * stageScale, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      const drawOrbitingDaggers = (frontPass) => {
        if (!P.spirit_dagger || numDaggers <= 0) return;
        for (let i = 0; i < numDaggers; i++) {
          const phase =
            t * (activeTribulation || mode === 'ultimate' ? 3.8 : 1.85) +
            (i * Math.PI * 2) / numDaggers;
          const z = Math.sin(phase);
          if ((frontPass && z < 0) || (!frontPass && z >= 0)) continue;

          const rx = 132 * stageScale;
          const ry = 36 * stageScale;
          const dx = originX + rig.rootX * stageScale + Math.cos(phase) * rx;
          const dy =
            originY +
            (rig.rootY - 32) * stageScale +
            z * ry +
            Math.sin(t * 3.2 + i) * 6 * stageScale;

          const tangentAngle = Math.atan2(Math.cos(phase) * ry, -Math.sin(phase) * rx);
          const sc = stageScale * (0.72 + (z + 1) * 0.14);

          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(tangentAngle - 2.35);
          ctx.scale(sc, sc);
          ctx.globalAlpha = frontPass ? 0.96 : 0.62;
          ctx.shadowColor = activeTribulation ? '#fde047' : mainColor;
          ctx.shadowBlur = 12;
          ctx.drawImage(
            P.spirit_dagger,
            -P.spirit_dagger.width * 0.5,
            -P.spirit_dagger.height * 0.5
          );
          ctx.restore();
        }
      };

      drawOrbitingDaggers(false);

      // Flying Sword Mount under boots during 'fly'
      if (drawFlyingSwordMount && P.sword) {
        ctx.save();
        const mountX = originX + rig.rootX * stageScale;
        const mountY = originY + (rig.rootY + 218) * stageScale;
        ctx.translate(mountX, mountY);
        ctx.rotate(Math.PI / 2 + rig.rootRot * 0.6);
        ctx.scale(stageScale * 1.38, stageScale * 1.45);
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 22;
        ctx.drawImage(P.sword, -P.sword.width * 0.5, -P.sword.height * 0.52);
        ctx.restore();
      }

      // ==================== HIERARCHICAL SKELETAL TREE ====================
      const boneJoints = [];
      const recordJoint = (label) => {
        if (debugBones) boneJoints.push({ label, ...localToWorld(0, 0) });
      };

      ctx.save();
      ctx.translate(originX + rig.rootX * stageScale, originY + rig.rootY * stageScale);
      ctx.scale(stageScale, stageScale);
      ctx.rotate(rig.rootRot);
      recordJoint('Pelvis');

      // --- LAYER 1 (DEEP BACK): Symmetrical Flowing Back Hair & Ribbon ---
      ctx.save();
      ctx.rotate(rig.torsoRot);
      ctx.scale(rig.breathScaleX, rig.breathScaleY);
      ctx.translate(0, -76); // True Neck Pivot
      ctx.rotate(rig.headRot);

      // Fluttering Hair Ribbon emerging behind topknot
      ctx.save();
      ctx.translate(13, -74);
      ctx.rotate(rig.ribbonAngle);
      drawPart(P.hair_ribbon, 6, 8, 0.92, 0.92);
      ctx.restore();

      // Long Flowing Back Hair centered symmetrically behind BOTH left & right ears!
      ctx.save();
      ctx.translate(10, -58);
      ctx.rotate(rig.hairAngle);
      drawPart(P.back_hair, 49, 16, 0.98, 0.98);
      ctx.restore();
      ctx.restore();

      // --- LAYER 2: Back Waist Ribbon & Inner Skirt ---
      ctx.save();
      ctx.translate(22, 6);
      ctx.rotate(rig.ribbonAngle * 0.85);
      drawPart(P.waist_ribbon, 14, 24);
      ctx.restore();

      if (mode !== 'meditate') {
        ctx.save();
        ctx.translate(0, 16);
        ctx.rotate(rig.skirtSway * 0.7);
        drawPart(P.inner_skirt, 55, 6);
        ctx.restore();
      }

      // --- LAYER 3: Articulated Legs & Boots ---
      if (mode !== 'meditate') {
        ctx.save();
        ctx.translate(-22, 30);
        ctx.rotate(rig.rHip);
        recordJoint('R_Hip');
        drawPart(P.thigh_r, 23, 10);
        ctx.translate(-2, 92);
        ctx.rotate(rig.rKnee);
        recordJoint('R_Knee');
        drawPart(P.boot_r, 38, 10);
        ctx.restore();

        ctx.save();
        ctx.translate(22, 30);
        ctx.rotate(rig.lHip);
        recordJoint('L_Hip');
        drawPart(P.thigh_l, 24, 10);
        ctx.translate(2, 92);
        ctx.rotate(rig.lKnee);
        recordJoint('L_Knee');
        drawPart(P.boot_l, 22, 10);
        ctx.restore();
      }

      // --- LAYER 4: Upper Torso, Arms, Seamless Head & Side Locks ---
      ctx.save();
      ctx.rotate(rig.torsoRot);
      ctx.scale(rig.breathScaleX, rig.breathScaleY);
      recordJoint('Spine');

      const renderRightArm = (onlyForearmFront) => {
        ctx.save();
        ctx.translate(-44, -66);
        ctx.rotate(rig.rShoulder);
        if (!onlyForearmFront) {
          recordJoint('R_Shoulder');
          drawPart(P.upper_arm_r, 25, 12);
          drawPart(P.sleeve_upper_r, 33, 12);
        }
        ctx.translate(-8, 55);
        if (!onlyForearmFront) {
          recordJoint('R_Elbow');
          ctx.save();
          ctx.rotate(rig.sleeveDrapeR);
          drawPart(P.sleeve_drape_r, 74, 12);
          ctx.restore();
        } else {
          ctx.rotate(rig.rElbow);
          drawPart(P.forearm_r, 19, 8);
          ctx.translate(-4, 47);
          ctx.rotate(rig.rWrist);
          recordJoint('R_Wrist');
          if (useCastHandR) {
            drawPart(P.hand_cast, 13, 4);
            if (
              mode === 'palm' ||
              mode === 'ultimate' ||
              mode === 'shield' ||
              activeTribulation
            ) {
              ctx.save();
              ctx.translate(0, 22);
              const orbCol = activeTribulation ? '#fde047' : mainColor;
              const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
              g.addColorStop(0, '#ffffff');
              g.addColorStop(0.35, orbCol);
              g.addColorStop(1, 'rgba(34,211,238,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(0, 0, 28 + Math.sin(t * 14) * 5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          } else {
            drawPart(P.hand_open_r, 13, 4);
          }
        }
        ctx.restore();
      };

      let swordTipWorld = null;
      let swordBaseWorld = null;

      const renderLeftArm = (onlyForearmFront) => {
        ctx.save();
        ctx.translate(44, -66);
        ctx.rotate(rig.lShoulder);
        if (!onlyForearmFront) {
          recordJoint('L_Shoulder');
          drawPart(P.upper_arm_l, 15, 12);
          drawPart(P.sleeve_upper_l, 15, 12);
        }
        ctx.translate(8, 55);
        if (!onlyForearmFront) {
          recordJoint('L_Elbow');
          ctx.save();
          ctx.rotate(rig.sleeveDrapeL);
          drawPart(P.sleeve_drape_l, 26, 12);
          ctx.restore();
        } else {
          ctx.rotate(rig.lElbow);
          drawPart(P.forearm_l, 13, 8);
          ctx.translate(4, 47);
          ctx.rotate(rig.lWrist);
          recordJoint('L_Wrist');

          if (drawSwordInHand && P.sword) {
            ctx.save();
            ctx.translate(2, 16);
            ctx.rotate(
              mode === 'slash'
                ? 1.35
                : mode === 'ultimate' || activeTribulation
                ? 0.12
                : 2.18
            );
            swordBaseWorld = localToWorld(0, -28);
            swordTipWorld = localToWorld(0, -192);
            ctx.shadowColor = activeTribulation ? '#fde047' : '#22d3ee';
            ctx.shadowBlur =
              mode === 'slash' || mode === 'ultimate' || activeTribulation ? 20 : 8;
            drawPart(P.sword, 18.5, 198);
            ctx.restore();
          }

          if (useFistHandL) {
            drawPart(P.hand_fist_l, 13, 6);
          } else {
            drawPart(P.hand_open_l, 12, 4);
          }
        }
        ctx.restore();
      };

      renderRightArm(false);
      renderLeftArm(false);

      // 4C. Verified v8 Seamless Head + Symmetrical Hair Crown + Topknot
      ctx.save();
      ctx.translate(0, -76);
      ctx.rotate(rig.headRot);
      recordJoint('Neck_Head');

      ctx.save();
      ctx.scale(1.12, 1.12);
      // Anchor (34.5, 84) sits the chin & V-neck seamlessly inside torso_robe's V-collar!
      drawPart(P.head_complete, 34.5, 84);

      // Crisp Expressive Eye Blinking Overlay (eyes on head_complete are at iy = 52 -> 52 - 84 = -32)
      if (isBlinking || mode === 'meditate') {
        ctx.fillStyle = '#f6d2b8';
        ctx.beginPath();
        ctx.ellipse(-7.8, -32, 6.8, 3.6, 0, 0, Math.PI * 2);
        ctx.ellipse(7.8, -32, 6.8, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp curved dark anime closed eyelashes
        ctx.strokeStyle = '#262932';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-13.2, -32.2);
        ctx.quadraticCurveTo(-7.8, -29.5, -3.0, -31.8);
        ctx.moveTo(3.0, -31.8);
        ctx.quadraticCurveTo(7.8, -29.5, 13.2, -32.2);
        ctx.stroke();
      }

      // Battle Shout Mouth Overlay (mouth on head_complete is at iy = 70 -> 70 - 84 = -14)
      if (isShouting && P.mouth_shout) {
        ctx.save();
        ctx.translate(0, -14);
        drawPart(P.mouth_shout, 6.5, 4.5, 0.72, 0.72);
        ctx.restore();
      }
      ctx.restore();
      ctx.restore();

      // 4D. Split Torso Robe
      if (P.torso_robe) {
        ctx.save();
        ctx.translate(0, 12);
        ctx.rotate(rig.skirtSway);
        if (mode === 'meditate') ctx.scale(1.08, 0.58);
        ctx.drawImage(
          P.torso_robe,
          0,
          114,
          P.torso_robe.width,
          P.torso_robe.height - 114,
          -109,
          0,
          P.torso_robe.width,
          P.torso_robe.height - 114
        );
        ctx.restore();

        ctx.drawImage(
          P.torso_robe,
          0,
          0,
          P.torso_robe.width,
          122,
          -109,
          -102,
          P.torso_robe.width,
          122
        );
      }

      // 4E. Swaying Lower Collar Side-Locks
      if (P.side_locks) {
        ctx.save();
        ctx.translate(0, -76);
        ctx.rotate(rig.headRot + rig.hairAngle * 0.32);
        ctx.translate(0, -64);
        drawPart(P.side_locks, 32.5, 10, 1.06, 1.04);
        ctx.restore();
      }

      // 4F. Hanging Jade Waist Tassel
      ctx.save();
      ctx.translate(25, 11);
      ctx.rotate(rig.tasselAngle);
      drawPart(P.jade_tassel, 14, 3);
      ctx.restore();

      // 4G. Front Forearms, Hands & Glowing Sword
      renderRightArm(true);
      renderLeftArm(true);

      ctx.restore(); // End Upper Torso
      ctx.restore(); // End Root Pelvis

      // ==================== FRONT VFX: SWORD TRAIL, DAGGERS & LÔI ĐÌNH ĐỘ KIẾP ====================
      if (
        (mode === 'slash' || mode === 'ultimate' || activeTribulation) &&
        swordTipWorld &&
        swordBaseWorld
      ) {
        if (mode === 'slash' || mode === 'ultimate') {
          rig.swordTrail.push({
            tip: swordTipWorld,
            base: swordBaseWorld,
            age: 0
          });
        }
      }
      rig.swordTrail.forEach((pt) => {
        pt.age += dt;
      });
      rig.swordTrail = rig.swordTrail.filter((pt) => pt.age < 0.24);

      if (rig.swordTrail.length >= 2) {
        ctx.save();
        for (let i = 1; i < rig.swordTrail.length; i++) {
          const a = rig.swordTrail[i - 1];
          const b = rig.swordTrail[i];
          const alpha = Math.max(0, 1 - b.age / 0.24) * 0.75;
          ctx.fillStyle = `rgba(56, 235, 255, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(a.base.x, a.base.y);
          ctx.lineTo(a.tip.x, a.tip.y);
          ctx.lineTo(b.tip.x, b.tip.y);
          ctx.lineTo(b.base.x, b.base.y);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = `rgba(224, 252, 255, ${alpha * 1.2})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(a.tip.x, a.tip.y);
          ctx.lineTo(b.tip.x, b.tip.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Launched Spirit Daggers
      if (rig.launchedDaggers.length > 0 && P.spirit_dagger) {
        rig.launchedDaggers.forEach((d) => {
          if (d.delay > 0) {
            d.delay -= dt;
            return;
          }
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.life -= dt;
          if (d.life <= 0) return;

          const wx = originX + d.x * stageScale;
          const wy = originY + d.y * stageScale;
          const ang = Math.atan2(d.vy, d.vx);
          const fadeOut = Math.min(1, d.life * 2.5);

          ctx.save();
          ctx.globalAlpha = fadeOut;
          const grad = ctx.createLinearGradient(wx - 55, wy, wx, wy);
          grad.addColorStop(0, 'rgba(34,211,238,0)');
          grad.addColorStop(1, 'rgba(165,243,252,0.85)');
          ctx.strokeStyle = grad;
          ctx.lineCap = 'round';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(wx - 55, wy - d.vy * 0.08);
          ctx.lineTo(wx, wy);
          ctx.stroke();

          ctx.translate(wx, wy);
          ctx.rotate(ang - 2.35);
          ctx.scale(stageScale * 0.9, stageScale * 0.9);
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 14;
          ctx.drawImage(
            P.spirit_dagger,
            -P.spirit_dagger.width * 0.5,
            -P.spirit_dagger.height * 0.5
          );
          ctx.restore();
        });
        rig.launchedDaggers = rig.launchedDaggers.filter((d) => d.life > 0);
      }

      drawOrbitingDaggers(true);

      // ==================== ⚡ LÔI ĐÌNH ĐỘ KIẾP (HEAVENLY THUNDER TRIBULATION) ====================
      if (activeTribulation) {
        const shieldX =
          swordTipWorld?.x || originX + (rig.rootX + 12) * stageScale;
        const shieldY =
          swordTipWorld?.y || originY + (rig.rootY - 165) * stageScale;

        // 1. Rotating Overhead Golden-Cyan Dharma Tribulation Barrier (Hộ Thể Kim Quang Trận)
        ctx.save();
        ctx.translate(originX + rig.rootX * stageScale, originY + (rig.rootY - 45) * stageScale);
        const domeR = 135 * stageScale;
        const domeGrad = ctx.createRadialGradient(0, -30, 10, 0, -10, domeR);
        domeGrad.addColorStop(0, 'rgba(253, 224, 71, 0.04)');
        domeGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
        domeGrad.addColorStop(1, 'rgba(253, 224, 71, 0.36)');
        ctx.fillStyle = domeGrad;
        ctx.beginPath();
        ctx.arc(0, -10, domeR, Math.PI * 1.08, Math.PI * 1.92);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 16;
        ctx.stroke();
        ctx.fill();

        // Body-wrapping electric plasma arcs crackling around the cultivator!
        for (let a = 0; a < 3; a++) {
          ctx.beginPath();
          ctx.strokeStyle = a % 2 === 0 ? '#fde047' : '#67e8f9';
          ctx.lineWidth = 1.6;
          let ax = (Math.random() - 0.5) * 70 * stageScale;
          let ay = (Math.random() - 0.5) * 140 * stageScale;
          ctx.moveTo(ax, ay);
          for (let kSeg = 0; kSeg < 4; kSeg++) {
            ax += (Math.random() - 0.5) * 34 * stageScale;
            ay += (Math.random() - 0.5) * 34 * stageScale;
            ctx.lineTo(ax, ay);
          }
          ctx.stroke();
        }
        ctx.restore();

        // 2. Spawn Multi-Branched Cửu Tiêu Thần Lôi Lightning Bolts striking Sword Tip & Shield!
        rig.boltCooldown -= dt;
        if (rig.boltCooldown <= 0) {
          rig.boltCooldown = 0.16 + Math.random() * 0.22;
          const hitSword = Math.random() < 0.68 && swordTipWorld;
          const tx = hitSword
            ? shieldX
            : originX + (rig.rootX + (Math.random() - 0.5) * 110) * stageScale;
          const ty = hitSword
            ? shieldY
            : originY + (rig.rootY - 125 + Math.random() * 30) * stageScale;
          spawnTribulationBolt(tx, ty, originY - 250 * stageScale);
        }

        // 3. Render Crashing Multi-Branched Lightning Bolts
        rig.lightningBolts.forEach((bolt) => {
          bolt.life -= dt;
          if (bolt.life <= 0) return;
          const alpha = bolt.life / bolt.maxLife;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          // Outer glow stroke
          ctx.strokeStyle = bolt.color;
          ctx.shadowColor = bolt.color;
          ctx.shadowBlur = 24;
          ctx.lineWidth = 6.5 * alpha;
          ctx.beginPath();
          bolt.pts.forEach((p, idx) =>
            idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
          );
          ctx.stroke();

          // White-hot inner lightning core
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4 * alpha;
          ctx.stroke();

          // Forked sub-branches
          ctx.strokeStyle = bolt.color;
          ctx.lineWidth = 2.2 * alpha;
          bolt.branches.forEach((br) => {
            ctx.beginPath();
            br.forEach((p, idx) =>
              idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
            );
            ctx.stroke();
          });
          ctx.restore();
        });
        rig.lightningBolts = rig.lightningBolts.filter((b) => b.life > 0);

        // 4. Lightning Impact Shockwaves
        rig.shockwaves.forEach((sw) => {
          sw.life -= dt;
          sw.r += dt * 190;
          if (sw.life <= 0) return;
          ctx.save();
          ctx.globalAlpha = Math.max(0, sw.life / 0.38);
          ctx.strokeStyle = '#fde047';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
        rig.shockwaves = rig.shockwaves.filter((s) => s.life > 0);
      }

      // Debug Bone Joint Visualizer
      if (debugBones && boneJoints.length > 0) {
        ctx.save();
        boneJoints.forEach((j) => {
          ctx.fillStyle = '#22d3ee';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(j.x, j.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [ready, width, height, fullW, fullH, interactive]);

  const handleMouseMove = (e) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    mouseRef.current = { x: nx, y: ny, active: true };
  };

  const handleMouseLeave = () => {
    mouseRef.current = { x: 0, y: 0, active: false };
  };

  return (
    <div
      className={`relative select-none flex items-center justify-center overflow-visible ${className}`}
      style={{ width, height }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {!ready && (
        <div className="text-xs font-bold text-cyan-300 animate-pulse">
          Đang tải mô hình 2D...
        </div>
      )}
      <canvas
        ref={canvasRef}
        style={{ width: fullW, height: fullH }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      />
    </div>
  );
}
