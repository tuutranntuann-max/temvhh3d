import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Compass,
  Sparkles,
  Zap,
  Maximize2,
  Minimize2,
  Send,
  Download,
  Crosshair,
  Gamepad2,
  Flame,
  Fish,
  Sprout,
  Swords,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import { resolveFaction } from './MeditatingCultivator2D';

const WORLD_W = 2048;
const WORLD_H = 1152;

const ZONES = [
  {
    id: 'dokiep',
    name: 'Độ Kiếp Đài',
    sub: 'Dẫn Cửu Thiên Thần Lôi Đột Phá',
    x: 520,
    y: 342,
    radius: 95,
    color: '#c084fc',
    icon: '⚡'
  },
  {
    id: 'thaihu',
    name: 'Thái Hư Đại Điện',
    sub: 'Thỉnh Đại Hồng Chung Nhận Phúc Lành',
    x: 1330,
    y: 390,
    radius: 105,
    color: '#facc15',
    icon: '🔔'
  },
  {
    id: 'quangtruong',
    name: 'Vân Khê Quảng Trường',
    sub: 'Linh Tuyền Tụ Khí & Giao Lưu',
    x: 1005,
    y: 605,
    radius: 95,
    color: '#38bdf8',
    icon: '🌸'
  },
  {
    id: 'dancac',
    name: 'Linh Điền & Đan Các',
    sub: 'Trồng Linh Thảo & Khai Lò Luyện Đan',
    x: 575,
    y: 790,
    radius: 105,
    color: '#34d399',
    icon: '🌿'
  },
  {
    id: 'cauca',
    name: 'Hồ Nguyệt Quang',
    sub: 'Câu Cá Tiên Giới Săn Kim Long Ngư',
    x: 820,
    y: 900,
    radius: 90,
    color: '#22d3ee',
    icon: '🎣'
  },
  {
    id: 'bicanh',
    name: 'Vạn Cổ Bí Cảnh',
    sub: 'Cổng Hư Không Khiêu Chiến Yêu Vương Boss',
    x: 1795,
    y: 665,
    radius: 110,
    color: '#ef4444',
    icon: '👹'
  }
];

const NPCS = [
  {
    id: 'npc_tiepdan',
    name: 'Vân Tiếp Dẫn',
    title: 'Chấp Sự Tiên Thành',
    baseX: 1015,
    baseY: 630,
    patrolR: 35,
    color: '#38bdf8',
    lines: [
      'Chào đạo hữu đến Vân Khê Tiên Thành!',
      'Nhấp chuột lên mặt đất để ngự phong di chuyển nhé!',
      'Phía Đông là cổng Vạn Cổ Bí Cảnh săn Boss!'
    ]
  },
  {
    id: 'npc_duocdong',
    name: 'Dược Đồng Tử',
    title: 'Đan Các Đệ Tử',
    baseX: 610,
    baseY: 785,
    patrolR: 30,
    color: '#34d399',
    lines: [
      'Lò luyện đan hôm nay hỏa hầu cực vượng!',
      'Trồng Linh Thảo chín rồi đem luyện đan tăng tu vi cực nhanh!'
    ]
  },
  {
    id: 'npc_laongu',
    name: 'Lão Ngư Ông',
    title: 'Ẩn Sĩ Hồ Nguyệt Quang',
    baseX: 830,
    baseY: 885,
    patrolR: 22,
    color: '#22d3ee',
    lines: [
      'Dưới thác nước này có Thái Cổ Kim Long Ngư ngậm Độ Kiếp Phù đấy!',
      'Thả câu tĩnh tâm cũng là một loại tu hành.'
    ]
  },
  {
    id: 'npc_laochung',
    name: 'Huyền Cơ Đạo Nhân',
    title: 'Thái Hư Chưởng Điện',
    baseX: 1320,
    baseY: 420,
    patrolR: 28,
    color: '#facc15',
    lines: [
      'Gõ vang Đại Hồng Chung để gột rửa tâm ma, tăng tiến đạo hạnh!',
      'Đủ Tu Vi hãy bay lên Độ Kiếp Đài phía Tây Bắc!'
    ]
  }
];

const CANH_GIO = ['Giờ Tý · Đêm Tinh Hà', 'Giờ Mão · Bình Minh Vân Hải', 'Giờ Ngọ · Linh Khí Cực Thịnh', 'Giờ Dậu · Hoàng Hôn Tử Khí'];
const DEFAULT_HERB_PLOTS = ['Tử Linh Thảo', 'Hoàng Tinh Sâm', 'Băng Tâm Liên', 'Huyết Ngọc Chi'].map((name, index) => ({
  id: `plot_${index + 1}`,
  name,
  plantedAt: null,
  readyAt: null
}));

export default function TienGioiWorldGame({ onEnterBossArena, onOpenSkinShop }) {
  const { user, setUser, gameConfig, showToast, setAuthModalOpen, refreshContent } = useApp();

  // "Tải Tài Nguyên" Loading Screen State
  const [resourceState, setResourceState] = useState('prompt'); // 'prompt' | 'loading' | 'ready'
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStepText, setLoadStepText] = useState('Sẵn sàng tải gói tài nguyên Vân Khê Tiên Thành (2.5D)');

  // Fullscreen & Modals
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [gameLauncherOpen, setGameLauncherOpen] = useState(false);
  const [emoteRingOpen, setEmoteRingOpen] = useState(false);
  const [activeMiniGame, setActiveMiniGame] = useState(null); // null | 'dancac' | 'fishing'
  const [nearbyZone, setNearbyZone] = useState(null);
  const [timeIdx, setTimeIdx] = useState(3);

  // Linh Điền & Đan Lò State
  const [gardenLoading, setGardenLoading] = useState(false);
  const [smelting, setSmelting] = useState(false);
  const [gardenNow, setGardenNow] = useState(Date.now());
  const herbGarden = user?.herbGarden || { herbs: 0, plots: DEFAULT_HERB_PLOTS };
  const herbCount = Number(herbGarden.herbs) || 0;
  const herbPlots = (Array.isArray(herbGarden.plots) ? herbGarden.plots : DEFAULT_HERB_PLOTS).map((plot) => {
    const readyAt = plot.readyAt ? new Date(plot.readyAt).getTime() : 0;
    return {
      ...plot,
      stage: !plot.plantedAt ? 'empty' : readyAt <= gardenNow ? 'ready' : 'growing',
      minutesRemaining: Math.max(0, Math.ceil((readyAt - gardenNow) / 60000))
    };
  });

  useEffect(() => {
    if (activeMiniGame !== 'dancac' || !user?.id) return undefined;
    let active = true;
    setGardenLoading(true);
    apiFetch('/api/game/herb-garden')
      .then((res) => {
        if (!active) return;
        setUser(res.user);
      })
      .catch((error) => {
        if (active) showToast(error.message, 'error');
      })
      .finally(() => {
        if (active) setGardenLoading(false);
      });
    const timer = setInterval(() => setGardenNow(Date.now()), 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeMiniGame, user?.id, setUser, showToast]);

  // Fishing Mini-Game State
  const [fishState, setFishState] = useState('idle'); // 'idle' | 'waiting' | 'bite'
  const fishTimerRef = useRef(null);

  // Live Plaza Chat & Speech Bubble
  const [chatInput, setChatInput] = useState('');
  const [worldLogs, setWorldLogs] = useState([
    { id: 1, sender: 'Hệ Thống', text: 'Chào mừng đạo hữu bước vào Vân Khê Tiên Thành! Nhấp mặt đất hoặc dùng WASD để di chuyển.' }
  ]);

  // Canvas & Mutable World Simulation Refs
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const assetsRef = useRef({ mapImg: null, standImg: null, sitImg: null });
  const keysRef = useRef({});
  const dragRef = useRef({ active: false, startX: 0, startY: 0, moved: false });

  const simRef = useRef({
    px: 1005,
    py: 605,
    tx: 1005,
    ty: 605,
    facing: 1,
    pose: 'idle', // 'idle' | 'walk' | 'meditate' | 'sword_fly' | 'dance'
    dashCooldown: 0,
    dashTrail: [],
    camX: 1005,
    camY: 605,
    fitWorldOnStart: true,
    freeCam: false,
    zoom: 1.0,
    bubbleText: '',
    bubbleUntil: 0,
    bellWaveR: 0,
    tribulationUntil: 0
  });

  const skins = gameConfig.skins || [];
  const currentSkin =
    skins.find((s) => s.id === (user?.equippedSkin || 'skin_default')) || skins[0] || {};
  const faction = resolveFaction(currentSkin);
  const equippedAccessory = user?.equippedAccessory || 'auto';
  const activeWing = equippedAccessory === 'auto'
    ? faction === 'demon'
      ? 'demon_wings'
      : faction === 'thunder_dao'
      ? 'thunder_drum_halo'
      : faction === 'dragon'
      ? 'dragon_wings'
      : faction === 'cosmos'
      ? 'celestial_six_wings'
      : 'sword_wings'
    : equippedAccessory;
  const currentRealm = user?.realm || { name: 'Ngưng Khí Kỳ', color: '#38bdf8' };

  // Preload Map & Character Sprites when user clicks "Tải Tài Nguyên"
  const handleStartLoadResources = () => {
    setResourceState('loading');
    setLoadProgress(8);
    setLoadStepText('Đang tải bản đồ đảo tiên môn 2.5D...');

    const mapImg = new Image();
    const standImg = new Image();
    const sitImg = new Image();

    mapImg.src = '/assets/tien_gioi_island_model.png';
    standImg.src =
      currentSkin.standingImage ||
      `/assets/skins/standing_${(currentSkin.id || 'skin_default').replace('skin_', '')}.jpg`;
    sitImg.src = currentSkin.image || '/assets/skins/skin_default.jpg';

    assetsRef.current = { mapImg, standImg, sitImg };

    const steps = [
      { pct: 34, txt: 'Đang tải Pháp Tướng Tộc Hệ & Linh Khí Hộ Thể...' },
      { pct: 64, txt: 'Đang dựng Linh Điền, Đan Lò, Hồ Nguyệt Quang & Cổng Bí Cảnh...' },
      { pct: 89, txt: 'Đang kết nối Truyền Tống Trận & NPC Tiên Thành...' },
      { pct: 100, txt: 'Hoàn tất tải tài nguyên! Đang mở cổng Nghênh Tiên Môn...' }
    ];

    steps.forEach((st, i) => {
      setTimeout(() => {
        setLoadProgress(st.pct);
        setLoadStepText(st.txt);
        if (st.pct === 100) {
          setTimeout(() => setResourceState('ready'), 350);
        }
      }, (i + 1) * 420);
    });
  };

  // Reload character sprites dynamically if user changes skin
  useEffect(() => {
    if (resourceState !== 'ready') return;
    const standImg = new Image();
    const sitImg = new Image();
    standImg.src =
      currentSkin.standingImage ||
      `/assets/skins/standing_${(currentSkin.id || 'skin_default').replace('skin_', '')}.jpg`;
    sitImg.src = currentSkin.image || '/assets/skins/skin_default.jpg';
    assetsRef.current.standImg = standImg;
    assetsRef.current.sitImg = sitImg;
  }, [currentSkin, resourceState]);

  // Day/Night Canh Giờ Ticker
  useEffect(() => {
    const t = setInterval(() => setTimeIdx((i) => (i + 1) % CANH_GIO.length), 25000);
    return () => clearInterval(t);
  }, []);

  const sayBubble = useCallback((txt) => {
    simRef.current.bubbleText = txt;
    simRef.current.bubbleUntil = Date.now() + 4500;
  }, []);

  // Trigger Flash Dash (Space / Button)
  const triggerDash = useCallback(() => {
    const s = simRef.current;
    if (Date.now() < s.dashCooldown) return;
    s.dashCooldown = Date.now() + 1400;
    const dx = s.tx - s.px;
    const dy = s.ty - s.py;
    const dist = Math.hypot(dx, dy);
    const ang = dist > 8 ? Math.atan2(dy, dx) : s.facing > 0 ? 0 : Math.PI;

    for (let i = 1; i <= 4; i++) {
      s.dashTrail.push({
        x: s.px + Math.cos(ang) * (i * 28),
        y: s.py + Math.sin(ang) * (i * 28),
        alpha: 0.75
      });
    }
    s.px = Math.max(90, Math.min(WORLD_W - 90, s.px + Math.cos(ang) * 145));
    s.py = Math.max(90, Math.min(WORLD_H - 90, s.py + Math.sin(ang) * 145));
    s.tx = s.px;
    s.ty = s.py;
    s.freeCam = false;
    sayBubble('⚡ Thuấn Di!');
  }, [sayBubble]);

  // Teleport to Landmark
  const teleportToZone = (z) => {
    const s = simRef.current;
    s.px = z.x;
    s.py = z.y + 18;
    s.tx = s.px;
    s.ty = s.py;
    s.freeCam = false;
    s.pose = 'idle';
    setMapModalOpen(false);
    sayBubble(`✨ Truyền tống tới ${z.name}!`);
  };

  // Zone Interaction Handler
  const handleInteractZone = async (zone) => {
    if (!zone) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    if (zone.id === 'bicanh') {
      if (onEnterBossArena) onEnterBossArena();
      return;
    }
    if (zone.id === 'dancac') {
      setActiveMiniGame('dancac');
      return;
    }
    if (zone.id === 'cauca') {
      setFishState('idle');
      setActiveMiniGame('fishing');
      return;
    }
    if (zone.id === 'thaihu') {
      simRef.current.bellWaveR = 12;
      sayBubble('🔔 Thỉnh Đại Hồng Chung!');
      try {
        const res = await apiFetch('/api/game/world-activity', {
          method: 'POST',
          body: JSON.stringify({ activity: 'bell' })
        });
        setUser(res.user);
        showToast(res.message);
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    if (zone.id === 'quangtruong') {
      simRef.current.pose = 'meditate';
      sayBubble('🧘 Ngồi thiền hấp thu Linh Tuyền...');
      try {
        const res = await apiFetch('/api/game/meditate', { method: 'POST' });
        setUser(res.user);
        showToast(res.message);
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    if (zone.id === 'dokiep') {
      simRef.current.tribulationUntil = Date.now() + 2200;
      sayBubble('⚡ Dẫn Cửu Thiên Thần Lôi — ĐỘ KIẾP!');
      try {
        await new Promise((r) => setTimeout(r, 1100));
        const res = await apiFetch('/api/game/breakthrough', { method: 'POST' });
        setUser(res.user);
        confetti({ particleCount: 130, spread: 90 });
        showToast(res.message);
        refreshContent();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };

  // Keyboard Listeners (WASD, Space, M, E)
  useEffect(() => {
    if (resourceState !== 'ready') return;
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerDash();
      } else if (k === 'm') {
        setMapModalOpen((v) => !v);
      } else if (k === 'e') {
        setEmoteRingOpen((v) => !v);
      }
    };
    const onKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resourceState, triggerDash]);

  // ==================== 60FPS 2.5D OPEN-WORLD CANVAS ENGINE ====================
  useEffect(() => {
    if (resourceState !== 'ready') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Ambient Petals, Fireflies & Mist Clouds
    const petals = Array.from({ length: 45 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      vx: -0.4 - Math.random() * 0.6,
      vy: 0.4 + Math.random() * 0.7,
      r: 2 + Math.random() * 2.5,
      isFirefly: Math.random() > 0.45,
      ph: Math.random() * Math.PI * 2
    }));

    const clouds = Array.from({ length: 10 }, (_, i) => ({
      x: (i * WORLD_W) / 8,
      y: 120 + (i % 5) * 210,
      r: 130 + (i % 3) * 60,
      spd: 0.25 + (i % 3) * 0.15
    }));

    let raf;
    let tick = 0;

    const renderWorld = () => {
      tick += 0.025;
      const rect = canvas.getBoundingClientRect();
      const vw = rect.width || 960;
      const vh = rect.height || 560;
      const s = simRef.current;
      if (s.fitWorldOnStart) {
        s.zoom = Math.min(vw / WORLD_W, vh / WORLD_H) * 0.95;
        s.camX = WORLD_W / 2;
        s.camY = WORLD_H / 2;
        s.fitWorldOnStart = false;
      }
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
      }

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);

      const keys = keysRef.current;

      // 1. Update Character Movement (WASD or Click-to-Walk)
      let kx = 0;
      let ky = 0;
      if (keys['w'] || keys['arrowup']) ky -= 1;
      if (keys['s'] || keys['arrowdown']) ky += 1;
      if (keys['a'] || keys['arrowleft']) kx -= 1;
      if (keys['d'] || keys['arrowright']) kx += 1;

      const moveSpeed = s.pose === 'sword_fly' ? 6.2 : 4.2;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        s.px = Math.max(70, Math.min(WORLD_W - 70, s.px + (kx / len) * moveSpeed));
        s.py = Math.max(70, Math.min(WORLD_H - 70, s.py + (ky / len) * moveSpeed));
        s.tx = s.px;
        s.ty = s.py;
        if (kx !== 0) s.facing = kx > 0 ? 1 : -1;
        if (s.pose === 'meditate') s.pose = 'walk';
        else if (s.pose !== 'sword_fly') s.pose = 'walk';
        s.freeCam = false;
      } else {
        const dx = s.tx - s.px;
        const dy = s.ty - s.py;
        const dist = Math.hypot(dx, dy);
        if (dist > 5) {
          s.px += (dx / dist) * moveSpeed;
          s.py += (dy / dist) * moveSpeed;
          if (Math.abs(dx) > 1) s.facing = dx > 0 ? 1 : -1;
          if (s.pose === 'meditate') s.pose = 'walk';
          else if (s.pose !== 'sword_fly') s.pose = 'walk';
        } else if (s.pose === 'walk') {
          s.pose = 'idle';
        }
      }

      // Check Proximity to Map Landmarks
      let foundZone = null;
      for (const z of ZONES) {
        if (Math.hypot(s.px - z.x, s.py - z.y) <= z.radius) {
          foundZone = z;
          break;
        }
      }
      setNearbyZone((prev) => (prev?.id !== foundZone?.id ? foundZone : prev));

      // Smooth Camera Tracking
      if (!s.freeCam) {
        s.camX += (s.px - s.camX) * 0.1;
        s.camY += (s.py - s.camY) * 0.1;
      }
      const halfW = vw / (2 * s.zoom);
      const halfH = vh / (2 * s.zoom);
      const clampedCamX =
        halfW >= WORLD_W / 2 ? WORLD_W / 2 : Math.max(halfW, Math.min(WORLD_W - halfW, s.camX));
      const clampedCamY =
        halfH >= WORLD_H / 2 ? WORLD_H / 2 : Math.max(halfH, Math.min(WORLD_H - halfH, s.camY));

      // Clear & Apply Camera Transform
      const sky = ctx.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, '#172238');
      sky.addColorStop(1, '#7896a0');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(vw / 2, vh / 2);
      ctx.scale(s.zoom, s.zoom);
      ctx.translate(-clampedCamX, -clampedCamY);

      // 2. Draw Painted 2.5D Tiên Giới World Map
      const { mapImg, sitImg } = assetsRef.current;
      if (mapImg && mapImg.complete && mapImg.naturalWidth > 0) {
        ctx.drawImage(mapImg, 0, 0, WORLD_W, WORLD_H);
      }

      // 3. Draw Drifting Sea-of-Clouds Mist
      clouds.forEach((c) => {
        c.x += c.spd;
        if (c.x - c.r > WORLD_W) c.x = -c.r;
        const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
        g.addColorStop(0, 'rgba(226, 232, 240, 0.13)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Draw Interactive Portal Circles & Zone Nameplates
      ZONES.forEach((z) => {
        const isNear = foundZone?.id === z.id;
        ctx.save();
        ctx.translate(z.x, z.y);

        // Pulsing Runic Ground Formation Circle
        ctx.save();
        ctx.scale(1, 0.55);
        ctx.rotate(tick * (z.id === 'bicanh' ? -1.1 : 0.6));
        ctx.beginPath();
        ctx.arc(0, 0, isNear ? 54 : 44, 0, Math.PI * 2);
        ctx.strokeStyle = z.color;
        ctx.lineWidth = isNear ? 3.2 : 2;
        ctx.setLineDash([10, 6]);
        ctx.shadowColor = z.color;
        ctx.shadowBlur = isNear ? 20 : 10;
        ctx.stroke();
        ctx.restore();

        // Floating Portal Label Pill
        const pillY = -56 + Math.sin(tick * 2 + z.x) * 4;
        ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
        const label = `${z.icon} ${z.name}`;
        const tw = ctx.measureText(label).width + 24;
        ctx.fillStyle = isNear ? 'rgba(17, 19, 28, 0.94)' : 'rgba(15, 17, 24, 0.78)';
        ctx.strokeStyle = z.color;
        ctx.lineWidth = isNear ? 2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(-tw / 2, pillY - 14, tw, 26, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, pillY - 1);
        ctx.restore();
      });

      // Click Walk Destination Marker
      if (Math.hypot(s.tx - s.px, s.ty - s.py) > 8) {
        ctx.save();
        ctx.translate(s.tx, s.ty);
        ctx.scale(1, 0.55);
        ctx.beginPath();
        ctx.arc(0, 0, 14 + Math.sin(tick * 6) * 4, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Draw Patrolling NPCs & Their Dialogue Bubbles
      NPCS.forEach((npc, idx) => {
        const nx = npc.baseX + Math.cos(tick * 0.6 + idx * 2) * npc.patrolR;
        const ny = npc.baseY + Math.sin(tick * 0.6 + idx * 2) * (npc.patrolR * 0.5);

        ctx.save();
        ctx.translate(nx, ny);

        // NPC Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 18, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Stylized Chibi/2.5D Cultivator NPC Figure
        const bob = Math.sin(tick * 3 + idx) * 2.5;
        ctx.fillStyle = npc.color;
        ctx.beginPath();
        ctx.moveTo(-11, 16 + bob);
        ctx.lineTo(-7, -12 + bob);
        ctx.lineTo(7, -12 + bob);
        ctx.lineTo(11, 16 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // NPC Head & Topknot
        ctx.fillStyle = '#ffe4cc';
        ctx.beginPath();
        ctx.arc(0, -20 + bob, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, -26 + bob, 5, 0, Math.PI * 2);
        ctx.fill();

        // NPC Nameplate
        ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = npc.color;
        ctx.fillText(npc.name, 0, -37 + bob);

        // Periodic NPC Chat Bubble when player is nearby
        if (Math.hypot(s.px - nx, s.py - ny) < 210) {
          const lineIdx = Math.floor(tick * 0.12) % npc.lines.length;
          const msg = npc.lines[lineIdx];
          ctx.font = '11px "Be Vietnam Pro", sans-serif';
          const bw = Math.min(240, ctx.measureText(msg).width + 20);
          ctx.fillStyle = 'rgba(15, 18, 27, 0.92)';
          ctx.strokeStyle = `${npc.color}88`;
          ctx.beginPath();
          ctx.roundRect(-bw / 2, -68 + bob, bw, 22, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(msg.slice(0, 38), 0, -54 + bob);
        }
        ctx.restore();
      });

      // 6. Draw Dash Afterimages
      for (let i = s.dashTrail.length - 1; i >= 0; i--) {
        const tr = s.dashTrail[i];
        tr.alpha -= 0.05;
        if (tr.alpha <= 0) {
          s.dashTrail.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = tr.alpha;
        ctx.fillStyle = currentRealm.color || '#38bdf8';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y - 20, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Draw Player Character on 2.5D Map + Faction Aura + Nameplate!
      ctx.save();
      ctx.translate(s.px, s.py);

      // Ground Faction Formation Aura
      const auraCol =
        faction === 'demon'
          ? '#ef4444'
          : faction === 'thunder_dao'
          ? '#c084fc'
          : faction === 'dragon'
          ? '#f59e0b'
          : faction === 'cosmos'
          ? '#e879f9'
          : '#22d3ee';

      ctx.save();
      ctx.scale(1, 0.5);
      ctx.rotate(tick * 1.4);
      ctx.beginPath();
      ctx.arc(0, 18, 36, 0, Math.PI * 2);
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 6]);
      ctx.shadowColor = auraCol;
      ctx.shadowBlur = 16;
      ctx.stroke();
      ctx.restore();

      // Flying Sword Mount under feet when in 'sword_fly' mode!
      if (s.pose === 'sword_fly') {
        ctx.save();
        ctx.translate(0, 14 + Math.sin(tick * 4) * 4);
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.ellipse(0, 0, 42, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const bobY =
        s.pose === 'walk'
          ? Math.abs(Math.sin(tick * 7)) * -7
          : Math.sin(tick * 2.5) * -5;

      // Animated Back Wings (detailed rig-like feather layers + energy trails)
      if (activeWing !== 'sword_sheath' && activeWing !== 'thunder_drum_halo') {
        const wingColors = activeWing === 'demon_wings'
          ? ['#2a0509', '#ef4444', '#fda4af']
          : activeWing === 'dragon_wings'
          ? ['#92400e', '#f59e0b', '#fff7ae']
          : activeWing === 'celestial_six_wings'
          ? ['#7c3aed', '#38bdf8', '#f5d0fe']
          : ['#0e7490', '#22d3ee', '#ffffff'];

        ctx.save();
        ctx.translate(0, -28 + bobY);
        ctx.scale(0.68, 0.68);
        ctx.shadowColor = wingColors[1];
        ctx.shadowBlur = 12;

        [-1, 1].forEach((side) => {
          const flap = Math.sin(tick * 4.2) * 7;
          ctx.save();
          ctx.translate(side * 12, 4);
          ctx.scale(side, 1);
          ctx.rotate((side * -flap - 5) * Math.PI / 180);

          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.bezierCurveTo(18, -34, 48, -50, 82, -50 - flap);
          ctx.bezierCurveTo(76, -20, 58, 2, 22, 20);
          ctx.bezierCurveTo(12, 14, 5, 8, 0, 2);
          ctx.closePath();
          const wingGradient = ctx.createLinearGradient(0, -48, 72, 18);
          wingGradient.addColorStop(0, wingColors[2]);
          wingGradient.addColorStop(0.45, wingColors[1]);
          wingGradient.addColorStop(1, wingColors[0]);
          ctx.fillStyle = wingGradient;
          ctx.globalAlpha = 0.94;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = wingColors[2];
          ctx.lineWidth = 1.4;
          ctx.stroke();

          for (let i = 0; i < 5; i++) {
            ctx.save();
            ctx.translate(8 + i * 12, -20 + i * 7);
            ctx.rotate((-34 + i * 8 + flap * 0.35) * Math.PI / 180);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(16, -24 - i * 2, 38 + i * 4, -30 - i * 4);
            ctx.quadraticCurveTo(30 + i * 3, -8, 8, 6);
            ctx.closePath();
            ctx.fillStyle = i % 2 ? wingColors[1] : wingColors[2];
            ctx.globalAlpha = 0.72 - i * 0.07;
            ctx.fill();
            ctx.restore();
          }

          ctx.restore();
        });

        for (let i = 0; i < 10; i++) {
          const ph = tick * (activeWing === 'demon_wings' ? 2.1 : 1.55) + i * 0.72;
          const side = i % 2 ? -1 : 1;
          const sx = side * (36 + Math.sin(ph) * 24);
          const sy = -18 - (i * 4 + Math.cos(ph * 1.3) * 12);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.2 + (i % 3), 0, Math.PI * 2);
          ctx.fillStyle = wingColors[i % 2 + 1];
          ctx.globalAlpha = 0.45 + (i % 4) * 0.12;
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw a small articulated cultivator so the walking pose has a visible walk cycle.
      if (s.pose === 'meditate' && sitImg && sitImg.complete) {
        ctx.save();
        ctx.translate(0, -28 + bobY);
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(sitImg, -38, -38, 76, 76);
        ctx.restore();
      } else {
        const walkPhase = s.pose === 'walk' || s.pose === 'sword_fly' ? tick * 10 : tick * 1.8;
        const gait = s.pose === 'walk' || s.pose === 'sword_fly' ? 1 : 0.12;
        const robeColor =
          faction === 'demon'
            ? '#7f1d36'
            : faction === 'thunder_dao'
            ? '#514080'
            : faction === 'dragon'
            ? '#9a5b19'
            : faction === 'cosmos'
            ? '#433b78'
            : '#15536a';

        ctx.save();
        ctx.translate(0, -20 + bobY);
        ctx.scale(1.22, 1.22);
        if (s.facing < 0) ctx.scale(-1, 1);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Alternating boots and sleeves make each step readable at game-camera scale.
        [-1, 1].forEach((side) => {
          const stride = Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * gait;
          ctx.save();
          ctx.translate(side * 6, 13);
          ctx.rotate(stride * 0.58);
          ctx.strokeStyle = '#202b3e';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(stride * 8, 21);
          ctx.stroke();
          ctx.fillStyle = '#d9c39a';
          ctx.beginPath();
          ctx.ellipse(stride * 8 + 1, 22, 6, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        [-1, 1].forEach((side) => {
          const swing = Math.sin(walkPhase + (side > 0 ? Math.PI : 0)) * gait;
          ctx.save();
          ctx.translate(side * 11, -22);
          ctx.rotate(swing * 0.48);
          ctx.fillStyle = robeColor;
          ctx.strokeStyle = '#e9c879';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-2, -3);
          ctx.quadraticCurveTo(side * 10, 4, side * 12, 17);
          ctx.lineTo(side * 7, 23);
          ctx.quadraticCurveTo(side * 1, 14, -4, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f2d8b7';
          ctx.beginPath();
          ctx.arc(side * 9, 20, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        const robe = ctx.createLinearGradient(-18, -28, 18, 19);
        robe.addColorStop(0, '#f1d898');
        robe.addColorStop(0.18, robeColor);
        robe.addColorStop(1, '#294760');
        ctx.fillStyle = robe;
        ctx.strokeStyle = '#f3d37d';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, -32);
        ctx.quadraticCurveTo(0, -39, 12, -32);
        ctx.lineTo(17, 7);
        ctx.quadraticCurveTo(0, 22, -17, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#f7d879';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-9, -23);
        ctx.lineTo(5, 5);
        ctx.stroke();
        ctx.fillStyle = '#f7d879';
        ctx.fillRect(-10, -5, 20, 3);

        ctx.fillStyle = '#f1cda8';
        ctx.beginPath();
        ctx.arc(0, -45, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#18202e';
        ctx.beginPath();
        ctx.arc(0, -49, 11, Math.PI, Math.PI * 2);
        ctx.lineTo(9, -44);
        ctx.quadraticCurveTo(0, -52, -9, -44);
        ctx.fill();
        ctx.fillStyle = '#f8df9b';
        ctx.fillRect(-2, -62, 4, 10);
        ctx.fillStyle = '#25394d';
        ctx.beginPath();
        ctx.moveTo(-14, -31);
        ctx.quadraticCurveTo(-24, -23, -18, 3);
        ctx.lineTo(-9, 7);
        ctx.lineTo(-7, -25);
        ctx.fill();
        ctx.restore();
      }

      // Faction Orbiting Effect around Player on Map (Strict Faction Match!)
      if (faction === 'sword') {
        for (let k = 0; k < 3; k++) {
          const ph = tick * 2.2 + (k * Math.PI * 2) / 3;
          const sx = Math.cos(ph) * 52;
          const sy = -28 + Math.sin(ph) * 18;
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (faction === 'demon') {
        for (let k = 0; k < 4; k++) {
          const ph = tick * 1.8 + k * 1.5;
          ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
          ctx.beginPath();
          ctx.arc(Math.cos(ph) * 38, -22 + Math.sin(ph) * 22, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating Realm + Player Nameplate
      const pName = user?.displayName || 'Đạo Hữu Du Ngoạn';
      const rName = currentRealm.name || 'Ngưng Khí Kỳ';
      ctx.textAlign = 'center';

      // Realm Tag
      ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
      const rw = ctx.measureText(rName).width + 14;
      ctx.fillStyle = 'rgba(14, 16, 24, 0.88)';
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-rw / 2, -98 + bobY, rw, 17, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = auraCol;
      ctx.fillText(rName, 0, -89 + bobY);

      // Player Name
      ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText(pName, 0, -107 + bobY);
      ctx.shadowBlur = 0;

      // Player Speech Bubble
      if (s.bubbleText && Date.now() < s.bubbleUntil) {
        ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
        const bw = ctx.measureText(s.bubbleText).width + 24;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -142 + bobY, bw, 25, 10);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(s.bubbleText, 0, -129 + bobY);
      }

      // Tribulation Lightning Strike on Map!
      if (Date.now() < s.tribulationUntil) {
        ctx.strokeStyle = '#fde047';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 22;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-12, -320);
        ctx.lineTo(14, -210);
        ctx.lineTo(-10, -140);
        ctx.lineTo(6, -35);
        ctx.stroke();
      }
      ctx.restore();

      // 8. Great Bell Golden Soundwave Expansion
      if (s.bellWaveR > 0) {
        s.bellWaveR += 16;
        const alpha = Math.max(0, 1 - s.bellWaveR / 900);
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(1175, 395, s.bellWaveR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (s.bellWaveR >= 900) s.bellWaveR = 0;
      }

      // 9. Ambient Fireflies & Falling Peach Petals
      petals.forEach((pt) => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.x < 0) pt.x = WORLD_W;
        if (pt.y > WORLD_H) pt.y = 0;
        ctx.save();
        ctx.fillStyle = pt.isFirefly ? '#fde047' : '#f9a8d4';
        ctx.globalAlpha = 0.45 + 0.45 * Math.abs(Math.sin(tick * 2 + pt.ph));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore(); // end camera
      ctx.restore(); // end dpr

      raf = requestAnimationFrame(renderWorld);
    };

    raf = requestAnimationFrame(renderWorld);
    return () => cancelAnimationFrame(raf);
  }, [resourceState, faction, currentRealm, user?.displayName]);

  // Canvas Mouse Click (Walk-to) & Drag Pan + Wheel Zoom
  const handlePointerDown = (e) => {
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, moved: false };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 8) {
      dragRef.current.moved = true;
      simRef.current.freeCam = true;
      simRef.current.camX -= dx / simRef.current.zoom;
      simRef.current.camY -= dy / simRef.current.zoom;
      dragRef.current.startX = e.clientX;
      dragRef.current.startY = e.clientY;
    }
  };

  const handlePointerUp = (e) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved || !canvasRef.current) return;

    // Convert screen click to 2.5D World Coordinates
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const s = simRef.current;

    const halfW = rect.width / (2 * s.zoom);
    const halfH = rect.height / (2 * s.zoom);
    const clampedCamX = Math.max(halfW, Math.min(WORLD_W - halfW, s.camX));
    const clampedCamY = Math.max(halfH, Math.min(WORLD_H - halfH, s.camY));

    const wx = clampedCamX + (sx - rect.width / 2) / s.zoom;
    const wy = clampedCamY + (sy - rect.height / 2) / s.zoom;

    s.tx = Math.max(70, Math.min(WORLD_W - 70, wx));
    s.ty = Math.max(70, Math.min(WORLD_H - 70, wy));
    s.freeCam = false;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const s = simRef.current;
    const next = s.zoom - e.deltaY * 0.0008;
    s.zoom = Math.max(0.68, Math.min(1.55, next));
  };

  // Send Live Chat Message -> Speech Bubble on Map!
  const handleSendWorldChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    sayBubble(msg);
    setWorldLogs((prev) => [
      ...prev.slice(-14),
      { id: Date.now(), sender: user?.displayName || 'Đạo Hữu', text: msg }
    ]);
    setChatInput('');
  };

  // Linh Điền & Đan Lò Actions
  const handlePlotClick = async (plot) => {
    if (!user) return setAuthModalOpen(true);
    if (plot.stage === 'growing') {
      return showToast(`🌱 ${plot.name} còn khoảng ${plot.minutesRemaining} phút nữa mới chín.`, 'error');
    }

    setGardenLoading(true);
    try {
      const action = plot.stage === 'empty' ? 'plant' : 'harvest';
      const res = await apiFetch(`/api/game/herb-garden/${action}`, {
        method: 'POST',
        body: JSON.stringify({ plotId: plot.id })
      });
      setUser(res.user);
      showToast(res.message);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setGardenLoading(false);
    }
  };

  const handleSmeltPill = async () => {
    if (!user) return setAuthModalOpen(true);
    if (herbCount < 3) {
      return showToast('Cần 3 Linh Thảo để luyện một viên Đan Dược.', 'error');
    }
    setSmelting(true);
    try {
      const res = await apiFetch('/api/game/herb-garden/brew', {
        method: 'POST',
        body: JSON.stringify({})
      });
      setUser(res.user);
      confetti({ particleCount: 55, spread: 60 });
      showToast(res.message);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setSmelting(false);
    }
  };

  // Fishing Actions
  const handleCastRod = () => {
    if (!user) return setAuthModalOpen(true);
    setFishState('waiting');
    clearTimeout(fishTimerRef.current);
    fishTimerRef.current = setTimeout(() => {
      setFishState('bite');
    }, 1500 + Math.random() * 1800);
  };

  const handlePullRod = async () => {
    clearTimeout(fishTimerRef.current);
    if (fishState !== 'bite') {
      setFishState('idle');
      return showToast('Kéo cần quá sớm, Linh Ngư đã giật mình bơi mất!', 'error');
    }
    setFishState('idle');
    try {
      const res = await apiFetch('/api/game/world-activity', {
        method: 'POST',
        body: JSON.stringify({ activity: 'fishing' })
      });
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // ==================== 1. SPLASH SCREEN: "TẢI TÀI NGUYÊN TIÊN GIỚI" ====================
  if (resourceState !== 'ready') {
    return (
      <div className="relative rounded-3xl overflow-hidden border border-amber-500/35 min-h-[540px] flex flex-col items-center justify-between p-8 sm:p-12 text-center shadow-2xl">
        <img
          src="/assets/tien_gioi_island_model.png"
          alt="Tiên Giới TEMV"
          className="absolute inset-0 w-full h-full object-contain bg-[#101a28] brightness-[0.82] scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b12] via-[#090b12]/40 to-[#090b12]/80" />

        {/* Top Emblem (Inspired by Tiên Giới Landing Screen) */}
        <div className="relative z-10 space-y-2 pt-4">
          <h1 className="font-calligraphy text-4xl sm:text-6xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 drop-shadow-[0_4px_24px_rgba(245,158,11,0.55)]">
            Tiên Giới
          </h1>
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] w-14 bg-gradient-to-r from-transparent to-amber-400" />
            <span className="px-3 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-black tracking-widest">
              TEMV 2.5D
            </span>
            <span className="h-[1px] w-14 bg-gradient-to-l from-transparent to-amber-400" />
          </div>
          <p className="text-xs sm:text-sm tracking-[0.28em] text-cyan-200/90 font-semibold uppercase pt-1">
            TIÊU DAO · KẾT GIAO · ĐỘ KIẾP
          </p>
        </div>

        {/* Bottom Center Resource Download / Entry Card */}
        <div className="relative z-10 w-full max-w-md bg-[#111520]/90 backdrop-blur-md border border-teal-400/35 rounded-2xl p-6 space-y-4 shadow-2xl">
          <h2 className="text-lg font-extrabold text-white">
            Chào đạo hữu {user?.displayName || ''}!
          </h2>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            Bước vào bản đồ thế giới mở <strong className="text-amber-300">Vân Khê Tiên Thành</strong>: tự do di chuyển, trồng Linh Thảo, luyện Đan Lò, câu Linh Ngư, thỉnh Đại Hồng Chung, Độ Kiếp và xuyên cổng Bí Cảnh săn Boss!
          </p>

          {resourceState === 'prompt' ? (
            <button
              onClick={handleStartLoadResources}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-[#071318] font-black text-sm flex items-center justify-center gap-2.5 shadow-[0_0_28px_rgba(20,184,166,0.5)] transition cursor-pointer"
            >
              <Download className="w-5 h-5" />
              <span>Tải Tài Nguyên & Vào Tiên Giới</span>
            </button>
          ) : (
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-teal-300 truncate pr-2">{loadStepText}</span>
                <span className="text-amber-300 shrink-0">{loadProgress}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#1b2234] overflow-hidden p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${loadProgress}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== 2. LIVE 2.5D CANVAS TIÊN GIỚI WORLD ====================
  return (
    <div
      ref={containerRef}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#080a10]'
          : 'relative rounded-3xl overflow-hidden border border-amber-500/30 h-[620px] sm:h-[680px]'
      } select-none shadow-2xl`}
    >
      {/* 2.5D World Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className="w-full h-full block cursor-pointer"
      />

      {/* ==================== TOP HUD BAR ==================== */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-20">
        {/* Left Pills: Canh Giờ + Quick Stats */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="px-3.5 py-1.5 rounded-full bg-[#10131d]/90 border border-amber-400/35 text-xs font-bold text-amber-200 flex items-center gap-2 shadow-lg">
            <span>🌙 {CANH_GIO[timeIdx]}</span>
          </div>

          <div className="hidden sm:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#10131d]/90 border border-white/15 text-xs font-bold">
            <span className="text-amber-300">✨ {(user?.exp || 0).toLocaleString('vi-VN')} Tu Vi</span>
            <span className="text-sky-300">💎 {(user?.items?.linhThach || 0).toLocaleString('vi-VN')}</span>
            <span className="text-emerald-300">💊 {user?.items?.danDuoc || 0}</span>
            <span className="text-purple-300">📜 {user?.items?.doKiepPhu || 0}</span>
          </div>
        </div>

        {/* Right HUD Buttons: World Map, Character and Fullscreen */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => setMapModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-[#10131d]/90 hover:bg-[#1b2030] border border-cyan-400/40 text-xs font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-4 h-4" /> Bản Đồ (M)
          </button>

          {onOpenSkinShop && (
            <button
              onClick={onOpenSkinShop}
              className="px-3 py-1.5 rounded-xl bg-[#10131d]/90 hover:bg-[#1b2030] border border-amber-400/40 text-xs font-bold text-amber-300 cursor-pointer"
            >
              Pháp Tướng
            </button>
          )}

          <button
            onClick={() => {
              simRef.current.freeCam = false;
            }}
            title="Quay camera về nhân vật"
            className="p-2 rounded-xl bg-[#10131d]/90 hover:bg-[#1b2030] border border-white/15 text-gray-200 cursor-pointer"
          >
            <Crosshair className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl bg-[#10131d]/90 hover:bg-[#1b2030] border border-white/15 text-gray-200 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ==================== CONTEXTUAL ZONE ACTION PROMPT ==================== */}
      <AnimatePresence>
        {nearbyZone && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20"
          >
            <button
              onClick={() => handleInteractZone(nearbyZone)}
              className="px-5 py-2.5 rounded-2xl bg-[#111420]/95 hover:scale-105 border-2 text-xs sm:text-sm font-extrabold text-white shadow-[0_0_30px_rgba(0,0,0,0.9)] flex items-center gap-2.5 transition cursor-pointer"
              style={{ borderColor: nearbyZone.color }}
            >
              <span className="text-lg">{nearbyZone.icon}</span>
              <div className="text-left">
                <p className="leading-tight" style={{ color: nearbyZone.color }}>
                  {nearbyZone.name}
                </p>
                <p className="text-[11px] text-gray-300 font-medium">{nearbyZone.sub} (Bấm để mở)</p>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== BOTTOM DOCK (GAME LAUNCHER, EMOTE RING, DASH, PLAZA CHAT) ==================== */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-end justify-between gap-3 pointer-events-none z-20">
        {/* Compact Plaza Chat Box */}
        <div className="w-72 sm:w-80 bg-[#0e111a]/88 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 pointer-events-auto space-y-1.5">
          <div className="max-h-16 overflow-y-auto space-y-1 text-[11px] pr-1">
            {worldLogs.slice(-4).map((l) => (
              <p key={l.id} className="text-gray-200 leading-snug">
                <strong className="text-amber-300">[{l.sender}]:</strong> {l.text}
              </p>
            ))}
          </div>
          <form onSubmit={handleSendWorldChat} className="flex gap-1.5">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Chat Quảng Trường (hiện bóng thoại)..."
              className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#171b29] border border-white/10 text-xs text-white outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 rounded-xl bg-amber-500 text-[#111216] font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Right Action Buttons: Trò chơi, Hành Động (E), Ngự Kiếm, Thuấn Di (Space) */}
        <div className="flex items-center gap-2 pointer-events-auto relative">
          {/* Emote / Action Ring Popup */}
          <AnimatePresence>
            {emoteRingOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="absolute bottom-14 right-0 bg-[#131724]/95 border border-amber-400/40 rounded-2xl p-2.5 grid grid-cols-2 gap-1.5 w-56 shadow-2xl"
              >
                {[
                  {
                    label: '🧘 Ngồi Thiền',
                    fn: () => {
                      simRef.current.pose = 'meditate';
                      sayBubble('🧘 Nhập định tụ khí...');
                    }
                  },
                  {
                    label: '🗡️ Ngự Kiếm Phi Hành',
                    fn: () => {
                      simRef.current.pose =
                        simRef.current.pose === 'sword_fly' ? 'idle' : 'sword_fly';
                      sayBubble('🗡️ Ngự kiếm tuần du cửu thiên!');
                    }
                  },
                  { label: '🙏 Vái Chào Đạo Hữu', fn: () => sayBubble('🙏 Bái kiến chư vị đạo hữu!') },
                  { label: '🍶 Cụng Chén Tiên Tửu', fn: () => sayBubble('🍶 Cạn một chén rượu đào hoa!') }
                ].map((act, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      act.fn();
                      setEmoteRingOpen(false);
                    }}
                    className="p-2 rounded-xl bg-[#1d2233] hover:bg-[#282f47] text-[11px] font-bold text-gray-100 text-left cursor-pointer"
                  >
                    {act.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => setGameLauncherOpen(!gameLauncherOpen)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#141926]/95 hover:bg-[#1e2538] border border-teal-400/45 text-teal-300 text-xs font-extrabold flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" /> Trò Chơi
          </button>

          <button
            onClick={() => setEmoteRingOpen(!emoteRingOpen)}
            className="px-3.5 py-2.5 rounded-2xl bg-[#141926]/95 hover:bg-[#1e2538] border border-amber-400/45 text-amber-300 text-xs font-extrabold flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Động Tác (E)
          </button>

          <button
            onClick={triggerDash}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 text-[#09111a] text-xs font-black flex items-center gap-1 shadow-[0_0_20px_rgba(34,211,238,0.45)] cursor-pointer"
          >
            <Zap className="w-4 h-4 fill-current" /> Thuấn Di
          </button>
        </div>
      </div>

      {/* ==================== MODAL 1: TRUYỀN TỐNG TRẬN WORLD MAP (`M`) ==================== */}
      {mapModalOpen && (
        <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#151824] border border-cyan-400/40 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Compass className="w-5 h-5 text-cyan-400" /> Truyền Tống Trận — Vân Khê Tiên Thành
              </h3>
              <button onClick={() => setMapModalOpen(false)} className="text-gray-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  onClick={() => teleportToZone(z)}
                  className="p-3 rounded-xl bg-[#1c2030] hover:bg-[#252b40] border border-white/10 text-left flex items-center gap-3 cursor-pointer"
                >
                  <span className="text-2xl">{z.icon}</span>
                  <div>
                    <p className="text-xs font-extrabold" style={{ color: z.color }}>
                      {z.name}
                    </p>
                    <p className="text-[10px] text-gray-400">{z.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: TRÒ CHƠI TIÊN GIỚI QUICK LAUNCHER ==================== */}
      {gameLauncherOpen && (
        <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#151824] border border-teal-400/40 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h3 className="text-base font-extrabold text-teal-300 flex items-center gap-2">
                <Gamepad2 className="w-5 h-5" /> Hoạt Động & Trò Chơi Tiên Giới
              </h3>
              <button onClick={() => setGameLauncherOpen(false)} className="text-gray-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setGameLauncherOpen(false);
                  teleportToZone(ZONES.find((z) => z.id === 'cauca'));
                  setActiveMiniGame('fishing');
                }}
                className="w-full p-3 rounded-xl bg-[#1b2232] hover:bg-[#232c42] flex items-center gap-3 text-left cursor-pointer"
              >
                <Fish className="w-6 h-6 text-cyan-400 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-white">Câu Cá Tiên Giới (Hồ Nguyệt Quang)</p>
                  <p className="text-[11px] text-gray-400">Câu Linh Ngư đổi Tinh Thạch & Độ Kiếp Phù</p>
                </div>
              </button>

              <button
                onClick={() => {
                  setGameLauncherOpen(false);
                  teleportToZone(ZONES.find((z) => z.id === 'dancac'));
                  setActiveMiniGame('dancac');
                }}
                className="w-full p-3 rounded-xl bg-[#1b2232] hover:bg-[#232c42] flex items-center gap-3 text-left cursor-pointer"
              >
                <Sprout className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-white">Vườn Linh Thảo & Đan Lò</p>
                  <p className="text-[11px] text-gray-400">Gieo trồng tiên thảo & tự tay luyện chế Đan Dược</p>
                </div>
              </button>

              <button
                onClick={() => {
                  setGameLauncherOpen(false);
                  if (onEnterBossArena) onEnterBossArena();
                }}
                className="w-full p-3 rounded-xl bg-[#271720] hover:bg-[#361f2c] border border-rose-500/30 flex items-center gap-3 text-left cursor-pointer"
              >
                <Swords className="w-6 h-6 text-rose-400 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-rose-300">Vạn Cổ Bí Cảnh (Săn Boss Yêu Vương)</p>
                  <p className="text-[11px] text-gray-400">Tung tuyệt kỹ Tộc Hệ trảm 6 Đại Yêu Vương</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: LINH ĐIỀN & ĐAN LÒ MINI-GAME ==================== */}
      {activeMiniGame === 'dancac' && (
        <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#141a1e] border border-emerald-400/45 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-emerald-300">
                🌿 Linh Điền Thảo Dược & Đan Lò Thái Hư
              </h3>
              <button onClick={() => setActiveMiniGame(null)} className="text-gray-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {herbPlots.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => handlePlotClick(pl)}
                  disabled={gardenLoading || smelting || pl.stage === 'growing'}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    pl.stage === 'ready'
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : pl.stage === 'growing'
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                      : 'bg-[#1b2228] border-white/10 text-gray-400'
                  } disabled:cursor-not-allowed disabled:opacity-70`}
                >
                  <p className="text-xs font-extrabold">{pl.name}</p>
                  <p className="text-[11px] mt-1">
                    {pl.stage === 'ready'
                      ? '✨ Đã chín — Bấm thu hoạch!'
                      : pl.stage === 'growing'
                      ? `⏳ Còn khoảng ${pl.minutesRemaining} phút`
                      : '🌱 Ô đất trống — Gieo hạt (10 Linh Thạch)'}
                  </p>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#0f1418] border border-amber-500/30 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-amber-300">🔥 Đan Lò Tam Muội Chân Hỏa</p>
                <p className="text-[11px] text-gray-400">
                  Linh Thảo: <strong className="text-emerald-300">{herbCount}</strong> • 3 Linh Thảo luyện 1 Đan Dược
                </p>
                <p className="text-[11px] text-amber-200/80 mt-1">Mỗi lần gieo chín sau 10 phút, kể cả khi offline.</p>
              </div>
              <button
                disabled={smelting || gardenLoading || herbCount < 3}
                onClick={handleSmeltPill}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-[#111216] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Flame className="w-4 h-4" />
                {smelting ? 'Đang Luyện...' : 'Khai Lò Luyện Đan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL 4: CÂU CÁ TIÊN GIỚI MINI-GAME ==================== */}
      {activeMiniGame === 'fishing' && (
        <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111a24] border border-cyan-400/45 rounded-2xl p-6 text-center space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-cyan-300">🎣 Hồ Nguyệt Quang — Câu Linh Ngư</h3>
              <button
                onClick={() => {
                  clearTimeout(fishTimerRef.current);
                  setActiveMiniGame(null);
                }}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-8 rounded-2xl bg-[#0a1017] border border-cyan-500/20 space-y-2">
              <motion.div
                animate={
                  fishState === 'bite'
                    ? { y: [-8, 8, -8], scale: [1, 1.25, 1] }
                    : fishState === 'waiting'
                    ? { y: [0, 4, 0] }
                    : {}
                }
                transition={{ duration: fishState === 'bite' ? 0.28 : 1.5, repeat: Infinity }}
                className="text-5xl"
              >
                {fishState === 'bite' ? '🐟💦' : fishState === 'waiting' ? '🎣🌊' : '🏞️'}
              </motion.div>
              <p className="text-xs font-bold text-gray-300">
                {fishState === 'idle' && 'Mặt hồ tĩnh lặng như gương, hãy buông cần câu ngọc!'}
                {fishState === 'waiting' && 'Đang chờ Linh Ngư cắn câu... Hãy tập trung thần thức!'}
                {fishState === 'bite' && '⚡ CÁ CẮN CÂU MẠNH! GIẬT CẦN NGAY LẬP TỨC!'}
              </p>
            </div>

            {fishState === 'idle' ? (
              <button
                onClick={handleCastRod}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#07121a] font-black text-sm cursor-pointer"
              >
                🎣 Buông Cần Câu Linh Ngư
              </button>
            ) : (
              <button
                onClick={handlePullRod}
                className={`w-full py-3 rounded-xl font-black text-sm cursor-pointer ${
                  fishState === 'bite'
                    ? 'bg-amber-400 text-[#111216] animate-pulse shadow-[0_0_25px_#facc15]'
                    : 'bg-[#1e293b] text-gray-300'
                }`}
              >
                {fishState === 'bite' ? '⚡ GIẬT CẦN THU CÁ NGAY!' : 'Đang đợi cá đớp mồi...'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
