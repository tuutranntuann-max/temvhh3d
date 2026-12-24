import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Backpack,
  CheckCircle2,
  Compass,
  Maximize2,
  Map,
  MessageCircle,
  Minimize2,
  Settings,
  Shield,
  Sparkles,
  Store,
  Swords,
  X,
  Zap
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

const MAP_LIMIT = 42;
const WORLD_ZONES = [
  { id: 'plaza', title: 'Vân Khê Quảng Trường', subtitle: 'Tụ khí và nghỉ chân', x: 0, z: 0, color: '#67e8f9', icon: '✦', activity: 'meditate' },
  { id: 'temple', title: 'Thái Hư Đại Điện', subtitle: 'Thỉnh chuông nhận phúc lành', x: -18, z: -13, color: '#fbbf24', icon: '鐘', activity: 'bell' },
  { id: 'garden', title: 'Linh Điền', subtitle: 'Gieo trồng và luyện đan', x: 20, z: -13, color: '#86efac', icon: '草', activity: 'garden' },
  { id: 'lake', title: 'Hồ Nguyệt Quang', subtitle: 'Câu cá lấy linh thưởng', x: -20, z: 18, color: '#7dd3fc', icon: '漁', activity: 'fishing' },
  { id: 'portal', title: 'Vạn Cổ Bí Cảnh', subtitle: 'Tiến vào khiêu chiến yêu vương', x: 21, z: 18, color: '#fb7185', icon: '門', activity: 'boss' },
  { id: 'cave', title: 'Động Phủ Tu Luyện', subtitle: 'Tĩnh tâm tăng tiến tu vi', x: 0, z: -29, color: '#c4b5fd', icon: '洞', activity: 'meditate' }
];

const COLORS = {
  ground: 0x314d3d,
  path: 0x9b9278,
  stone: 0xc3b99f,
  roof: 0x375364,
  roofLight: 0x52798a,
  wood: 0x79563e,
  gold: 0xe9bd68,
  robe: 0x287a78,
  robeLight: 0x5cae9f
};

function box(width, height, depth, color, material = {}) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...material })
  );
}

function makeTree(x, z, scale = 1, hue = 0) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.3 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x614a38, roughness: 1 })
  );
  trunk.position.y = 1.05 * scale;
  tree.add(trunk);
  const greens = [0x568b61, 0x6da872, 0x3f7655];
  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry((1.05 - i * 0.13) * scale, 1),
      new THREE.MeshStandardMaterial({ color: greens[(i + hue) % greens.length], roughness: 0.95 })
    );
    crown.position.set((i - 1) * 0.32 * scale, (2.1 + i * 0.57) * scale, (i % 2) * 0.16 * scale);
    crown.scale.y = 1.05;
    tree.add(crown);
  }
  tree.position.set(x, 0, z);
  return tree;
}

function makePagoda(x, z, scale = 1, floors = 2, accent = false) {
  const building = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: accent ? 0x95836b : 0x9c9b8a, roughness: 0.9 });
  const roofMaterial = new THREE.MeshStandardMaterial({
    color: accent ? 0x604d68 : COLORS.roof,
    roughness: 0.8
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(7.5 * scale, 0.55 * scale, 6 * scale), stone);
  base.position.y = 0.28 * scale;
  building.add(base);

  for (let i = 0; i < floors; i++) {
    const y = (0.55 + i * 2.35) * scale;
    const size = (5.3 - i * 0.65) * scale;
    const room = new THREE.Mesh(
      new THREE.BoxGeometry(size, 2 * scale, size * 0.82),
      new THREE.MeshStandardMaterial({ color: accent ? 0x58483f : 0x7d6146, roughness: 0.86 })
    );
    room.position.y = y + scale;
    building.add(room);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(size * 0.78, 1.25 * scale, 4), roofMaterial);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = y + 2.35 * scale;
    building.add(roof);

    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.22 * scale, 1.05 * scale, 6),
      new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.45, roughness: 0.55 })
    );
    finial.position.y = y + 3.2 * scale;
    building.add(finial);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 1.85 * scale, 8),
        new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.72 })
      );
      pillar.position.set(side * size * 0.34, y + scale, size * 0.44);
      building.add(pillar);
    }
  }
  building.position.set(x, 0, z);
  return building;
}

function makePlayer(robeColor = COLORS.robe) {
  const root = new THREE.Group();
  const robe = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.48, 0.85, 4, 8),
    new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.74 })
  );
  robe.position.y = 1.12;
  robe.scale.set(1, 1.05, 0.8);
  root.add(robe);

  const sash = box(0.82, 0.13, 0.72, COLORS.gold);
  sash.position.y = 0.9;
  root.add(sash);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xf0c6a5, roughness: 0.85 })
  );
  head.position.y = 2.12;
  root.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.43, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x242a34, roughness: 1 })
  );
  hair.position.y = 2.27;
  root.add(hair);

  const topknot = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.48, 8),
    new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.65 })
  );
  topknot.position.set(0, 2.68, -0.02);
  root.add(topknot);

  const armMaterial = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.55, 3, 6), armMaterial);
    arm.position.set(side * 0.52, 1.35, 0.04);
    arm.rotation.z = side * -0.22;
    root.add(arm);
  }

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.035, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0x54e2d0, transparent: true, opacity: 0.72 })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.08;
  root.add(aura);

  root.userData.aura = aura;
  root.userData.robe = robe;
  return root;
}

function buildWorld(scene, spawnPosition) {
  scene.background = new THREE.Color(0x9bb7c3);
  scene.fog = new THREE.Fog(0x9bb7c3, 55, 115);

  const hemisphere = new THREE.HemisphereLight(0xe5f2ff, 0x46513d, 1.15);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffe6be, 1.9);
  sun.position.set(-20, 38, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -48;
  sun.shadow.camera.right = 48;
  sun.shadow.camera.top = 48;
  sun.shadow.camera.bottom = -48;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    new THREE.MeshStandardMaterial({ color: COLORS.ground, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);

  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(13, 14, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0x777f79, roughness: 0.95 })
  );
  plaza.position.set(0, 0.06, 0);
  plaza.receiveShadow = true;
  scene.add(plaza);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(8, 0.16, 8, 64),
    new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.38, roughness: 0.56 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.18;
  scene.add(ring);

  const pathMat =   new THREE.MeshStandardMaterial({ color: 0x888d82, roughness: 1 });
  const paths = [
    { x: 0, z: -18, w: 4, d: 30 },
    { x: 0, z: 18, w: 4, d: 30 },
    { x: -18, z: 0, w: 30, d: 4 },
    { x: 18, z: 0, w: 30, d: 4 },
    { x: 0, z: -26, w: 4, d: 12 },
    { x: -18, z: -13, w: 4, d: 11 },
    { x: 20, z: -13, w: 4, d: 11 },
    { x: -20, z: 18, w: 4, d: 12 },
    { x: 21, z: 18, w: 4, d: 12 }
  ];
  paths.forEach(({ x, z, w, d }) => {
    const path = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), pathMat);
    path.position.set(x, 0.12, z);
    path.receiveShadow = true;
    scene.add(path);
  });

  scene.add(makePagoda(-2, -19, 0.9, 3));
  scene.add(makePagoda(-13, -12, 0.52, 1));
  scene.add(makePagoda(13, -12, 0.52, 1, true));
  scene.add(makePagoda(0, -34, 0.82, 2, true));

  const gate = new THREE.Group();
  const gateBase = box(8, 0.38, 1.2, 0x8e8067);
  gateBase.position.y = 0.24;
  gate.add(gateBase);
  for (const side of [-1, 1]) {
    const pillar = box(0.55, 5, 0.55, 0x745a41);
    pillar.position.set(side * 3.1, 2.7, 0);
    gate.add(pillar);
  }
  const lintel = box(8.4, 0.65, 1.3, 0x354f60);
  lintel.position.y = 5.25;
  gate.add(lintel);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(5.3, 1.8, 4),
    new THREE.MeshStandardMaterial({ color: 0x395c69, roughness: 0.82 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.25;
  gate.add(roof);
  gate.position.set(0, 0, 27);
  scene.add(gate);

  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 36),
    new THREE.MeshStandardMaterial({
      color: 0x48a8b7,
      roughness: 0.24,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88
    })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-20, 0.15, 18);
  scene.add(pond);
  for (let i = 0; i < 12; i++) {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.6 + (i % 3) * 0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0x84917c, roughness: 1 })
    );
    const angle = (i / 12) * Math.PI * 2;
    rock.position.set(-20 + Math.cos(angle) * 7.5, 0.32, 18 + Math.sin(angle) * 7.5);
    rock.scale.set(1.2, 0.7, 0.9);
    scene.add(rock);
  }

  const garden = new THREE.Group();
  for (let row = 0; row < 3; row++) {
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.3, 7.2),
      new THREE.MeshStandardMaterial({ color: row === 1 ? 0x657847 : 0x73563c, roughness: 1 })
    );
    bed.position.set(19 + row * 2.4, 0.18, -13);
    garden.add(bed);
    for (let plant = 0; plant < 5; plant++) {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.065, 0.68 + (plant % 2) * 0.22, 5),
        new THREE.MeshStandardMaterial({ color: 0x72a85a })
      );
      stem.position.set(19 + row * 2.4, 0.65, -15.7 + plant * 1.25);
      garden.add(stem);
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 8, 8),
        new THREE.MeshStandardMaterial({ color: plant % 2 ? 0xe5c477 : 0xc17cb7, emissive: 0x26131d })
      );
      flower.position.set(19 + row * 2.4, 1.05 + (plant % 2) * 0.15, -15.7 + plant * 1.25);
      garden.add(flower);
    }
  }
  scene.add(garden);

  const lanterns = new THREE.Group();
  for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8], [-18, -4], [18, -4], [-18, 8], [18, 8]]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 2.1, 7),
      new THREE.MeshStandardMaterial({ color: 0x594a3e, roughness: 0.9 })
    );
    post.position.set(x, 1.05, z);
    lanterns.add(post);
    const lamp = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.33, 1),
      new THREE.MeshStandardMaterial({ color: 0xffd88a, emissive: 0xb86726, emissiveIntensity: 0.85, roughness: 0.42 })
    );
    lamp.position.set(x, 2.2, z);
    lanterns.add(lamp);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 0.34, 4),
      new THREE.MeshStandardMaterial({ color: 0x3e5960, roughness: 0.8 })
    );
    cap.rotation.y = Math.PI / 4;
    cap.position.set(x, 2.57, z);
    lanterns.add(cap);
  }
  scene.add(lanterns);

  const portal = new THREE.Group();
  const portalRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.24, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0xf16a89, emissive: 0x8b233d, emissiveIntensity: 1.2, metalness: 0.42 })
  );
  portalRing.position.y = 3.1;
  portal.add(portalRing);
  const portalCore = new THREE.Mesh(
    new THREE.CircleGeometry(2.45, 40),
    new THREE.MeshBasicMaterial({ color: 0x542a64, transparent: true, opacity: 0.73, side: THREE.DoubleSide })
  );
  portalCore.position.set(0, 3.1, -0.08);
  portal.add(portalCore);
  for (const side of [-1, 1]) {
    const pillar = box(0.55, 5.6, 0.7, 0x5f4960);
    pillar.position.set(side * 4, 2.8, 0);
    portal.add(pillar);
  }
  portal.position.set(21, 0, 18);
  scene.add(portal);

  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const radius = 30 + (i % 4) * 3.2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    scene.add(makeTree(x, z, 0.72 + (i % 3) * 0.18, i % 3));
  }
  [
    [-10, -8], [-7, -15], [10, -9], [15, -7], [-11, 11], [-14, 17],
    [12, 11], [14, 21], [7, 24], [-8, 25], [28, 4], [-29, -4],
    [-23, -10], [24, -10], [-27, 8], [27, 11], [-10, -24], [12, -24]
  ].forEach(([x, z], i) => scene.add(makeTree(x, z, 0.65 + (i % 3) * 0.13, i % 3)));

  [
    { x: -5, z: -7, color: 0xa770b8 },
    { x: 14, z: -9, color: 0x5f8ac3 },
    { x: -23, z: 13, color: 0xd3a35b }
  ].forEach(({ x, z, color }) => {
    const npc = makePlayer(color);
    npc.scale.setScalar(0.78);
    npc.position.set(x, 0, z);
    npc.rotation.y = Math.PI;
    npc.userData.aura.visible = false;
    scene.add(npc);
  });

  const player = makePlayer();
  player.position.copy(spawnPosition);
  player.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(player);

  const markers = WORLD_ZONES.map((zone) => {
    const marker = new THREE.Group();
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.075, 8, 40),
      new THREE.MeshBasicMaterial({ color: zone.color, transparent: true, opacity: 0.8 })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.22;
    marker.add(baseRing);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.35, 4.7, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: zone.color, transparent: true, opacity: 0.09, side: THREE.DoubleSide })
    );
    beam.position.y = 2.4;
    marker.add(beam);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      new THREE.MeshBasicMaterial({ color: zone.color })
    );
    orb.position.y = 4.8;
    marker.add(orb);
    marker.position.set(zone.x, 0, zone.z);
    scene.add(marker);
    return { group: marker, orb, zone };
  });

  return { player, markers, sun };
}

export default function ImmersiveCultivationWorld({ onOpenTab }) {
  const { user, setUser, gameConfig, showToast, setAuthModalOpen } = useApp();
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const playerPositionRef = useRef(new THREE.Vector3(0, 0, 7));
  const controlsRef = useRef({ keys: new Set(), target: null, cameraAngle: 0, cameraDistance: 19, pointer: null });
  const [nearbyZone, setNearbyZone] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [chatLines, setChatLines] = useState([
    { id: 1, name: 'Hệ Thống', text: 'Chào mừng đạo hữu đến Vân Khê Tiên Thành!' }
  ]);
  const [clock, setClock] = useState('Giờ Mão · Bình Minh');
  const [busy, setBusy] = useState(false);
  const [quality, setQuality] = useState('Cao');
  const [graphicsError, setGraphicsError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const equippedSkin = (gameConfig.skins || []).find((skin) => skin.id === user?.equippedSkin);
  const realmName = user?.realm?.name || 'Phàm Nhân';
  const expProgress = Math.min(100, Math.round(((user?.exp || 0) / Math.max(1, user?.realm?.expRequired || 100)) * 100));

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hour = now.getHours();
      const phase = hour < 6 ? 'Giờ Tý · Đêm Tinh Hà' : hour < 10 ? 'Giờ Mão · Bình Minh Vân Hải' : hour < 16 ? 'Giờ Ngọ · Linh Khí Cực Thịnh' : hour < 19 ? 'Giờ Dậu · Hoàng Hôn Tử Khí' : 'Giờ Tý · Đêm Tinh Hà';
      setClock(phase);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (error) {
      setGraphicsError(error.message);
      showToast(`Không thể khởi tạo đồ họa 3D trên thiết bị này: ${error.message}`, 'error');
      return undefined;
    }
    setGraphicsError('');

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'Cao' ? 1.7 : 1.15));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = quality === 'Cao';
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.domElement.className = 'block w-full h-full outline-none touch-none';
    renderer.domElement.setAttribute('aria-label', 'Thế giới tu tiên 3D, điều khiển bằng WASD hoặc chạm để di chuyển');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const world = buildWorld(scene, playerPositionRef.current);
    const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 160);
    camera.position.set(0, 14, 24);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const cameraTarget = new THREE.Vector3(0, 0, 7);
    let frameId;
    let previousFrameTime = performance.now();
    let elapsedTime = 0;
    let lastZoneId = null;
    const controls = controlsRef.current;

    const updateSize = () => {
      if (!host.clientWidth || !host.clientHeight) return;
      renderer.setSize(host.clientWidth, host.clientHeight);
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
    };

    const onKeyDown = (event) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const key = event.key.toLowerCase();
      if (key === 'escape') setIsFullscreen(false);
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault();
        controls.keys.add(key);
      }
      if (key === 'm') setMapOpen((value) => !value);
      if (key === 'e' && worldRef.current?.nearby) void worldRef.current.interact?.(worldRef.current.nearby);
    };
    const onKeyUp = (event) => controls.keys.delete(event.key.toLowerCase());
    const onPointerDown = (event) => {
      controls.pointer = { x: event.clientX, y: event.clientY, moved: false, button: event.button };
      renderer.domElement.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (!controls.pointer) return;
      const dx = event.clientX - controls.pointer.x;
      const dy = event.clientY - controls.pointer.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) controls.pointer.moved = true;
      if (controls.pointer.moved && controls.pointer.button === 2) {
        controls.cameraAngle -= dx * 0.008;
        controls.cameraDistance = THREE.MathUtils.clamp(controls.cameraDistance + dy * 0.045, 11, 31);
      }
      controls.pointer.x = event.clientX;
      controls.pointer.y = event.clientY;
    };
    const onPointerUp = (event) => {
      const pointerState = controls.pointer;
      controls.pointer = null;
      if (!pointerState || pointerState.moved || pointerState.button === 2) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const target = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, target)) {
        controls.target = new THREE.Vector3(
          THREE.MathUtils.clamp(target.x, -MAP_LIMIT, MAP_LIMIT),
          0,
          THREE.MathUtils.clamp(target.z, -MAP_LIMIT, MAP_LIMIT)
        );
      }
    };
    const onWheel = (event) => {
      controls.cameraDistance = THREE.MathUtils.clamp(controls.cameraDistance + event.deltaY * 0.012, 11, 31);
    };
    const onContextMenu = (event) => event.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(host);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    worldRef.current = { ...world, scene, camera, renderer, controls };
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const currentFrameTime = performance.now();
      const delta = Math.min((currentFrameTime - previousFrameTime) / 1000, 0.04);
      previousFrameTime = currentFrameTime;
      elapsedTime += delta;
      const now = elapsedTime;
      const { player, markers } = world;
      const move = new THREE.Vector3(
        Number(controls.keys.has('d') || controls.keys.has('arrowright')) - Number(controls.keys.has('a') || controls.keys.has('arrowleft')),
        0,
        Number(controls.keys.has('s') || controls.keys.has('arrowdown')) - Number(controls.keys.has('w') || controls.keys.has('arrowup'))
      );
      const target = controls.target;
      if (move.lengthSq() > 0) {
        move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), controls.cameraAngle);
        player.position.addScaledVector(move, delta * 8);
        controls.target = null;
        player.rotation.y = Math.atan2(move.x, move.z);
      } else if (target) {
        const toward = new THREE.Vector3(target.x - player.position.x, 0, target.z - player.position.z);
        if (toward.length() > 0.45) {
          toward.normalize();
          player.position.addScaledVector(toward, delta * 6);
          player.rotation.y = Math.atan2(toward.x, toward.z);
        } else {
          controls.target = null;
        }
      }
      player.position.x = THREE.MathUtils.clamp(player.position.x, -MAP_LIMIT, MAP_LIMIT);
      player.position.z = THREE.MathUtils.clamp(player.position.z, -MAP_LIMIT, MAP_LIMIT);
      player.position.y = Math.abs(Math.sin(now * 5)) * (move.lengthSq() ? 0.08 : 0.035);
      player.userData.robe.scale.y = 1.05 + Math.sin(now * (move.lengthSq() ? 10 : 2)) * (move.lengthSq() ? 0.035 : 0.012);
      player.userData.aura.rotation.z += delta * 0.8;

      const zone = WORLD_ZONES.find((item) => Math.hypot(player.position.x - item.x, player.position.z - item.z) < 4.6) || null;
      if (zone?.id !== lastZoneId) {
        lastZoneId = zone?.id || null;
        setNearbyZone(zone);
      }
      worldRef.current.nearby = zone;

      markers.forEach(({ group, orb }, index) => {
        group.position.y = Math.sin(now * 1.3 + index) * 0.08;
        orb.position.y = 4.8 + Math.sin(now * 2.1 + index) * 0.22;
      });

      const angle = controls.cameraAngle;
      const distance = controls.cameraDistance;
      const desiredCamera = new THREE.Vector3(
        player.position.x + Math.sin(angle) * distance * 0.72,
        player.position.y + distance * 0.9,
        player.position.z + Math.cos(angle) * distance * 0.72
      );
      camera.position.lerp(desiredCamera, 1 - Math.exp(-delta * 4.2));
      cameraTarget.lerp(new THREE.Vector3(player.position.x, 1.1, player.position.z), 1 - Math.exp(-delta * 5));
      camera.lookAt(cameraTarget);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      if (worldRef.current?.player) playerPositionRef.current.copy(worldRef.current.player.position);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else if (object.material) object.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
      worldRef.current = null;
    };
  }, [quality]);

  const interact = useCallback(async (zone) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (zone.activity === 'boss') {
      onOpenTab?.('boss');
      return;
    }
    if (zone.activity === 'garden') {
      if (onOpenTab) onOpenTab('garden');
      else showToast('Mở Linh Điền trong Tiên Giới để gieo trồng và luyện đan.');
      return;
    }
    if (zone.activity === 'meditate' && zone.id === 'cave') {
      onOpenTab?.('cave');
      return;
    }

    setBusy(true);
    try {
      const endpoint = zone.activity === 'meditate' ? '/api/game/meditate' : '/api/game/world-activity';
      const response = await apiFetch(endpoint, {
        method: 'POST',
        ...(zone.activity === 'meditate' ? {} : { body: JSON.stringify({ activity: zone.activity }) })
      });
      setUser(response.user);
      showToast(response.message);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }, [onOpenTab, setAuthModalOpen, setUser, showToast, user]);

  if (worldRef.current) worldRef.current.interact = interact;

  const teleport = (zone) => {
    const world = worldRef.current;
    if (world) {
      world.player.position.set(zone.x, 0, zone.z + 4);
      world.controls.target = null;
      setMapOpen(false);
    }
  };

  const submitChat = (event) => {
    event.preventDefault();
    const text = chatText.trim();
    if (!text) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setChatLines((lines) => [...lines.slice(-5), { id: Date.now(), name: user.displayName, text }]);
    setChatText('');
  };

  return (
    <div className={`relative isolate overflow-hidden border border-amber-300/25 bg-[#14222c] shadow-[0_24px_70px_rgba(0,0,0,.48)] ${
      isFullscreen
        ? 'fixed inset-0 z-[60] h-screen min-h-0 rounded-none'
        : 'h-[min(78vh,820px)] min-h-[580px] rounded-[26px]'
    }`}>
      <div ref={hostRef} className="absolute inset-0" />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/35" />

      {graphicsError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-300/25 bg-slate-900 p-5">
            <p className="text-sm font-black text-white">Thiết bị chưa bật được đồ họa 3D</p>
            <p className="mt-2 text-xs text-slate-300">{graphicsError}</p>
            <button onClick={() => onOpenTab?.('world')} className="mt-4 rounded-xl bg-cyan-300 px-4 py-2 text-xs font-black text-slate-950">Mở phiên bản 2.5D</button>
          </div>
        </div>
      )}

      <header className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-3 p-3 sm:p-5 pointer-events-none">
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/70 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-md pointer-events-auto">
          <span className="text-amber-300">☾</span>
          <span className="font-bold">{clock}</span>
          <span className="mx-1 h-4 w-px bg-white/20" />
          <Sparkles className="h-4 w-4 text-cyan-300" />
          <span className="font-extrabold text-cyan-100">{(user?.exp || 0).toLocaleString('vi-VN')} Tu Vi</span>
          <span className="hidden sm:inline text-emerald-200">💎 {user?.items?.linhThach || 0}</span>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/65 p-1.5 shadow-xl backdrop-blur-md pointer-events-auto">
          <button onClick={() => onOpenTab?.('skins')} title="Vạn Bảo Các" className="rounded-xl p-2 text-amber-200 hover:bg-white/10"><Store className="h-4 w-4" /></button>
          <button onClick={() => onOpenTab?.('quests')} title="Nhiệm vụ" className="relative rounded-xl p-2 text-emerald-200 hover:bg-white/10"><CheckCircle2 className="h-4 w-4" /></button>
          <button onClick={() => setMapOpen(true)} title="Bản đồ" className="rounded-xl p-2 text-sky-200 hover:bg-white/10"><Map className="h-4 w-4" /></button>
          <button onClick={() => setSettingsOpen(true)} title="Cài đặt" className="rounded-xl p-2 text-slate-200 hover:bg-white/10"><Settings className="h-4 w-4" /></button>
          <button onClick={() => setIsFullscreen((value) => !value)} title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'} className="rounded-xl p-2 text-slate-200 hover:bg-white/10">
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button onClick={() => onOpenTab?.('skins')} title="Hồ sơ nhân vật" className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-200/50 bg-gradient-to-br from-amber-300 to-orange-500 text-sm font-black text-slate-950">
            {user?.displayName?.[0]?.toUpperCase() || 'T'}
          </button>
        </div>
      </header>

      <div className="absolute left-4 top-[82px] z-10 rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2 text-[11px] text-slate-200 backdrop-blur-sm">
        <p className="font-black text-amber-200">{user?.displayName || 'Đạo hữu'} · {realmName}</p>
        <p className="mt-0.5 text-slate-300">{equippedSkin?.name || 'Pháp Tướng Khởi Nguyên'}</p>
      </div>

      <button
        onClick={() => setChatOpen((open) => !open)}
        className="absolute left-3 top-1/2 z-10 flex -translate-y-1/2 items-center gap-2 rounded-2xl border border-cyan-200/30 bg-slate-950/70 px-3 py-3 text-xs font-bold text-cyan-100 shadow-xl backdrop-blur-md"
      >
        <MessageCircle className="h-4 w-4" /><span className="hidden sm:inline">Kênh thế giới</span>
      </button>

      {chatOpen && (
        <div className="absolute left-3 top-[54%] z-20 w-[min(290px,calc(100%-24px))] rounded-2xl border border-cyan-200/20 bg-slate-950/90 p-3 shadow-2xl backdrop-blur-lg">
          <div className="mb-2 flex items-center justify-between text-xs font-black text-cyan-100">
          <span>Kênh trò chuyện · thử nghiệm</span>
            <button onClick={() => setChatOpen(false)} aria-label="Đóng chat"><X className="h-4 w-4" /></button>
          </div>
          <p className="mb-2 text-[10px] text-slate-400">Tin nhắn hiện chỉ hiển thị trong phiên chơi này.</p>
          <div className="mb-3 max-h-32 space-y-1.5 overflow-auto text-[11px]">
            {chatLines.map((line) => <p key={line.id}><b className="text-amber-200">{line.name}:</b> <span className="text-slate-200">{line.text}</span></p>)}
          </div>
          <form onSubmit={submitChat} className="flex gap-2">
            <input value={chatText} onChange={(event) => setChatText(event.target.value)} maxLength={160} placeholder="Nhắn lời trong tiên thành..." className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-300/60" />
            <button className="rounded-lg bg-cyan-300 px-3 text-xs font-black text-slate-950">Gửi</button>
          </form>
        </div>
      )}

      <div className="absolute bottom-4 left-4 z-10 flex items-end gap-3">
        <div className="rounded-2xl border border-white/15 bg-slate-950/75 p-3 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-300/15 text-lg">🧘</span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cảnh giới</p>
              <p className="text-xs font-black text-white">{realmName}</p>
            </div>
          </div>
          <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-300 to-cyan-300" style={{ width: `${expProgress}%` }} />
          </div>
          <p className="mt-1 text-[10px] text-slate-400">Lực chiến <b className="text-amber-200">{(user?.combatPower || 0).toLocaleString('vi-VN')}</b></p>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 z-10 flex flex-col items-end gap-2">
        {nearbyZone && (
          <button
            disabled={busy}
            onClick={() => void interact(nearbyZone)}
            className="mb-1 max-w-[min(360px,calc(100vw-32px))] rounded-2xl border-2 bg-slate-950/90 px-4 py-3 text-left shadow-[0_0_30px_rgba(0,0,0,.4)] backdrop-blur-md disabled:opacity-70"
            style={{ borderColor: nearbyZone.color }}
          >
            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: nearbyZone.color }}>{nearbyZone.title}</span>
            <span className="mt-0.5 block text-xs font-bold text-white">{busy ? 'Đang kết nối...' : `${nearbyZone.subtitle} · Nhấn E hoặc tương tác`}</span>
          </button>
        )}
        <div className="flex items-center gap-2">
          <button onClick={() => setSettingsOpen(true)} className="rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2.5 text-xs font-bold text-white backdrop-blur-md"><Shield className="mr-1 inline h-4 w-4 text-violet-200" />Cài đặt</button>
          <button onClick={() => {
            const player = worldRef.current?.player;
            if (!player) return;
            const direction = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
            player.position.addScaledVector(direction, 5);
            player.position.x = THREE.MathUtils.clamp(player.position.x, -MAP_LIMIT, MAP_LIMIT);
            player.position.z = THREE.MathUtils.clamp(player.position.z, -MAP_LIMIT, MAP_LIMIT);
          }} className="rounded-xl border border-amber-200/35 bg-slate-950/75 p-3 text-amber-200 shadow-xl backdrop-blur-md" title="Thuấn di"><Zap className="h-5 w-5" /></button>
          {nearbyZone?.activity === 'boss' && <button onClick={() => onOpenTab?.('boss')} className="rounded-xl border border-rose-200/40 bg-rose-500/90 px-4 py-3 text-xs font-black text-white shadow-xl"><Swords className="mr-1 inline h-4 w-4" />Khiêu chiến</button>}
        </div>
      </div>

      <div className="absolute bottom-[92px] left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/15 bg-slate-950/60 px-3 py-1.5 text-[10px] text-white/85 backdrop-blur-sm">
        WASD di chuyển · Kéo chuột phải xoay camera · Cuộn để zoom · Chạm mặt đất để đi
      </div>

      {mapOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-cyan-200/25 bg-[#101923]/95 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div><p className="text-xs font-black uppercase tracking-[.22em] text-cyan-200">Truyền tống trận</p><h2 className="mt-1 text-xl font-black text-white">Bản đồ Vân Khê</h2></div>
              <button onClick={() => setMapOpen(false)} aria-label="Đóng bản đồ" className="rounded-xl p-2 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {WORLD_ZONES.map((zone) => (
                <button key={zone.id} onClick={() => teleport(zone)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-left hover:border-cyan-200/40">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-black" style={{ color: zone.color, backgroundColor: `${zone.color}18` }}>{zone.icon}</span>
                  <span><b className="block text-xs text-white">{zone.title}</b><small className="mt-0.5 block text-[10px] text-slate-400">{zone.subtitle}</small></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-amber-200/20 bg-[#101923]/95 p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-black text-white">Thiết lập tiên giới</h2><button onClick={() => setSettingsOpen(false)} aria-label="Đóng cài đặt"><X className="h-5 w-5 text-slate-300" /></button></div>
            <label className="flex items-center justify-between gap-3 text-sm text-slate-200">
              Chất lượng đồ họa
              <select value={quality} onChange={(event) => setQuality(event.target.value)} className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-bold text-amber-100">
                <option>Cao</option><option>Tiết kiệm</option>
              </select>
            </label>
            <p className="mt-4 text-xs leading-relaxed text-slate-400">Chế độ tiết kiệm giảm độ phân giải và bóng đổ để phù hợp thiết bị cấu hình thấp.</p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute right-4 top-[74px] hidden text-right text-[10px] font-bold text-white/70 sm:block">
        <p>VÂN KHÊ TIÊN THÀNH</p><p className="mt-0.5 text-emerald-100/70">3D · THẾ GIỚI MỞ</p>
      </div>
    </div>
  );
}
