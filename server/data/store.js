const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createInitialDb, SKINS, BOSSES, AVATAR_PRESETS } = require('./seedData');
const { hashPassword } = require('../utils/auth');

const DATA_DIR = process.env.TEMV_DATA_DIR
  ? path.resolve(process.env.TEMV_DATA_DIR)
  : __dirname;
const DB_PATH = process.env.TEMV_DATABASE_PATH
  ? path.resolve(process.env.TEMV_DATABASE_PATH)
  : path.join(DATA_DIR, 'database.json');
const DB_BACKUP_PATH = `${DB_PATH}.bak`;
const REAL_ADMIN_EMAIL = 'tuutranntuann@gmail.com';
const REAL_ADMIN_PHONE = '0335823036';

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

let db = null;

function readDatabase(filePath) {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.users)) {
    throw new Error(`Database file has an invalid structure: ${filePath}`);
  }
  return parsed;
}

function recoverDatabase() {
  if (!fs.existsSync(DB_BACKUP_PATH)) return null;

  const backupDb = readDatabase(DB_BACKUP_PATH);
  if (fs.existsSync(DB_PATH)) {
    const corruptPath = `${DB_PATH}.corrupt-${Date.now()}`;
    fs.renameSync(DB_PATH, corruptPath);
    console.error(`Primary database is invalid; preserved it at ${corruptPath}.`);
  }
  fs.copyFileSync(DB_BACKUP_PATH, DB_PATH);
  console.warn('Restored database.json from the last known-good backup.');
  return backupDb;
}

function ensureRealAccountsOnly(targetDb) {
  if (!targetDb || !Array.isArray(targetDb.users)) return false;
  let changed = false;

  // 1. Remove ALL legacy demo accounts (admin/admin123, daohuu/123456, *@temv.vn)
  const DEMO_IDS = new Set(['user_admin_1', 'user_demo_1']);
  const DEMO_USERNAMES = new Set(['admin', 'daohuu', 'demo']);
  const DEMO_EMAILS = new Set(['admin@temv.vn', 'daohuu@temv.vn']);

  const filteredUsers = targetDb.users.filter((u) => {
    const uname = String(u.username || '').toLowerCase();
    const uemail = String(u.email || '').toLowerCase();
    if (DEMO_IDS.has(u.id) || DEMO_USERNAMES.has(uname) || DEMO_EMAILS.has(uemail)) {
      return false;
    }
    return true;
  });

  if (filteredUsers.length !== targetDb.users.length) {
    targetDb.users = filteredUsers;
    changed = true;
  }

  // Also purge any comments left by deleted demo accounts
  if (Array.isArray(targetDb.comments)) {
    const beforeComments = targetDb.comments.length;
    targetDb.comments = targetDb.comments.filter((c) => !DEMO_IDS.has(c.userId));
    if (targetDb.comments.length !== beforeComments) changed = true;
  }

  // 2. Ensure the real Admin account exists with exact email, phone & password
  let realAdmin = targetDb.users.find(
    (u) =>
      String(u.email || '').toLowerCase() === REAL_ADMIN_EMAIL ||
      String(u.username || '').toLowerCase() === REAL_ADMIN_EMAIL ||
      String(u.phone || '') === REAL_ADMIN_PHONE
  );

  if (!realAdmin) {
    const allSkinIds = (targetDb.skins || []).map((s) => s.id);
    realAdmin = {
      id: 'user_admin_real',
      username: REAL_ADMIN_EMAIL,
      displayName: 'Tựu Trần Tuấn (Admin)',
      email: REAL_ADMIN_EMAIL,
      phone: REAL_ADMIN_PHONE,
      passwordHash: hashPassword('tuday2007'),
      role: 'admin',
      avatar: '/assets/skins/standing_cosmos_god.jpg',
      bio: 'Quản trị viên hệ thống TEMV.',
      bgmName: 'Tiên Nghịch Cổ Cầm Khúc',
      sectName: 'Thiên Đạo Các',
      titleBanner: 'Chưởng Quản Vạn Giới',
      followers: 1000000,
      following: 0,
      balance: 9999999,
      vipTier: 'dai_thien_ton',
      vipExpiresAt: new Date(Date.now() + 10 * 365 * 24 * 3600 * 1000).toISOString(),
      realmId: 23,
      exp: 999999,
      items: { linhThach: 9999, danDuoc: 999, doKiepPhu: 999 },
      ownedSkins: allSkinIds.length ? allSkinIds : ['skin_default', 'skin_cosmos_god'],
      equippedSkin: 'skin_cosmos_god',
      equippedAccessory: 'auto',
      questCounts: { read: 0, watch: 0, meditate: 0, boss: 0 },
      claimedQuests: [],
      bookmarks: [],
      posts: [],
      readHistory: [],
      watchHistory: [],
      lastCheckIn: null,
      createdAt: new Date().toISOString()
    };
    targetDb.users.unshift(realAdmin);
    changed = true;
  } else {
    if (
      realAdmin.role !== 'admin' ||
      realAdmin.phone !== REAL_ADMIN_PHONE ||
      realAdmin.email !== REAL_ADMIN_EMAIL ||
      (Number(realAdmin.followers) || 0) < 1000000
    ) {
      realAdmin.role = 'admin';
      realAdmin.email = REAL_ADMIN_EMAIL;
      realAdmin.phone = REAL_ADMIN_PHONE;
      realAdmin.followers = Math.max(1000000, Number(realAdmin.followers) || 0);
      changed = true;
    }
  }

  // 3. Replace demo payment settings, but preserve an existing bank account when only its QR image is missing.
  if (!targetDb.paymentConfig || targetDb.paymentConfig.accountNo === '0999888777') {
    targetDb.paymentConfig = {
      qrImageUrl: '/assets/payment-qr.png',
      rawEmvPayload:
        '00020101021138630010A000000727013300069710250119PSP26022176000002760208QRIBFTTA53037045802VN62450515MOMOW2W821287440622DLZED2Dbi2VLd2fpzFQ8SQ630498FA',
      bankId: '971025',
      bankName: 'VietQR Đa Năng (MoMo / Liên Ngân Hàng 24/7)',
      accountNo: '0335823036',
      napasVirtualAccount: 'PSP2602217600000276',
      accountName: 'TUU TRAN TUAN',
      momoPhone: '0335823036',
      webhookProvider: 'SePay / Casso / Auto-Forwarder MoMo & Ngân Hàng'
    };
    changed = true;
  }
  if (!targetDb.paymentConfig.qrImageUrl) {
    targetDb.paymentConfig.qrImageUrl = '/assets/payment-qr.png';
    changed = true;
  }

  return changed;
}

function loadDb() {
  if (db) return db;
  if (fs.existsSync(DB_PATH)) {
    try {
      db = readDatabase(DB_PATH);
    } catch (primaryError) {
      try {
        db = recoverDatabase();
      } catch (backupError) {
        throw new Error(
          `Unable to load the database or its backup. No data was replaced. Primary: ${primaryError.message}. Backup: ${backupError.message}`
        );
      }
      if (!db) {
        throw new Error(`Unable to load the database. No data was replaced: ${primaryError.message}`);
      }
    }
  } else if (fs.existsSync(DB_BACKUP_PATH)) {
    try {
      db = recoverDatabase();
    } catch (err) {
      throw new Error(`Database is missing and its backup is invalid. No new database was created: ${err.message}`);
    }
  } else {
    db = createInitialDb();
    saveDb();
    return db;
  }

  try {
    let changed = ensureRealAccountsOnly(db);
    // Sync seed catalog changes while preserving entries created by administrators.
    if (Array.isArray(SKINS) && SKINS.length) {
      const currentSkins = Array.isArray(db.skins) ? db.skins : [];
      const seededIds = new Set(SKINS.map((skin) => skin.id));
      const currentById = new Map(currentSkins.map((skin) => [skin.id, skin]));
      const mergedSkins = [
        ...SKINS.map((seedSkin) => {
          const prev = currentById.get(seedSkin.id);
          return {
            ...prev,
            ...seedSkin,
            priceLinhThach: prev?.priceLinhThach !== undefined ? prev.priceLinhThach : seedSkin.priceLinhThach
          };
        }),
        ...currentSkins.filter((skin) => !seededIds.has(skin.id))
      ];
      if (JSON.stringify(currentSkins) !== JSON.stringify(mergedSkins)) {
        db.skins = mergedSkins;
        changed = true;
      }
    }
    if (Array.isArray(AVATAR_PRESETS)) {
      const currentPresets = (Array.isArray(db.avatarPresets) ? db.avatarPresets : []).filter(
        (p) => !String(p).includes('ma_thien_de_stand.png')
      );
      const mergedPresets = [...currentPresets, ...AVATAR_PRESETS.filter((preset) => !currentPresets.includes(preset))];
      if (JSON.stringify(currentPresets) !== JSON.stringify(mergedPresets)) {
        db.avatarPresets = mergedPresets;
        changed = true;
      }
    }
    if (Array.isArray(BOSSES) && BOSSES.length) {
      const currentBosses = Array.isArray(db.bosses) ? db.bosses : [];
      const seededIds = new Set(BOSSES.map((boss) => boss.id));
      const currentById = new Map(currentBosses.map((boss) => [boss.id, boss]));
      const mergedBosses = [
        ...BOSSES.map((seedBoss) => ({ ...currentById.get(seedBoss.id), ...seedBoss })),
        ...currentBosses.filter((boss) => !seededIds.has(boss.id))
      ];
      if (JSON.stringify(currentBosses) !== JSON.stringify(mergedBosses)) {
        db.bosses = mergedBosses;
        changed = true;
      }
    }
    for (const story of db.stories || []) {
      if (story.type !== 'comic') continue;
      const cleanChapters = (story.chapters || []).filter((chapter) => {
        const pages = Array.isArray(chapter.pages) ? chapter.pages : [];
        if (pages.length > 0) return true;
        const invalidText = /(?:Chapter\s+609|Chapter\s+608)[\s\S]*Chapter\s+607|Đăng nhập bằng tài khoản Google|Đăng nhập bằng Google|Sign in with Google|accounts\.google\.com/i.test(chapter.content || '');
        return !invalidText;
      });
      if (cleanChapters.length !== (story.chapters || []).length) {
        story.chapters = cleanChapters;
        changed = true;
      }
      if (Array.isArray(story.genres) && story.genres.includes('Truyện Chữ')) {
        story.genres = [...new Set([...story.genres.filter((genre) => genre !== 'Truyện Chữ'), 'Truyện Tranh'])];
        changed = true;
      }
    }
    if (changed) saveDb();
    return db;
  } catch (err) {
    db = null;
    throw err;
  }
}

// ==================== PERMANENT CLOUD POSTGRESQL SYNC (SURVIVES RENDER DEPLOYS 100%) ====================
let pgPool = null;
let cloudConnected = false;
let cloudLastSyncAt = null;
let cloudLastError = null;
let cloudSaveTimer = null;
let cloudSaveInFlight = false;

function getPgPool() {
  const connStr = String(process.env.DATABASE_URL || '').trim();
  if (!connStr) return null;
  if (pgPool) return pgPool;
  const { Pool } = require('pg');
  const needsSsl = !/localhost|127\.0\.0\.1/i.test(connStr);
  pgPool = new Pool({
    connectionString: connStr,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
    max: 3,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 12000
  });
  pgPool.on('error', (err) => {
    cloudLastError = err.message;
  });
  return pgPool;
}

async function flushToCloud() {
  const pool = getPgPool();
  if (!pool || !db || cloudSaveInFlight) return false;
  cloudSaveInFlight = true;
  try {
    await pool.query(
      `INSERT INTO temv_kv (key, payload, updated_at)
       VALUES ('main_db', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [JSON.stringify(db)]
    );
    cloudConnected = true;
    cloudLastSyncAt = new Date().toISOString();
    cloudLastError = null;
    return true;
  } catch (err) {
    cloudLastError = err.message;
    console.error('⚠️ Cloud PostgreSQL sync error:', err.message);
    return false;
  } finally {
    cloudSaveInFlight = false;
  }
}

function scheduleCloudSave() {
  if (!process.env.DATABASE_URL) return;
  if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(() => {
    cloudSaveTimer = null;
    flushToCloud();
  }, 1200);
}

async function initCloudDb() {
  const pool = getPgPool();
  if (!pool) {
    loadDb();
    return { connected: false, reason: 'No DATABASE_URL configured' };
  }
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS temv_kv (
        key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    const res = await pool.query(`SELECT payload, updated_at FROM temv_kv WHERE key = 'main_db' LIMIT 1`);
    if (res.rows.length > 0 && res.rows[0].payload && typeof res.rows[0].payload === 'object') {
      const cloudData = res.rows[0].payload;
      fs.writeFileSync(DB_PATH, JSON.stringify(cloudData, null, 2), 'utf8');
      db = null;
      loadDb();
      cloudConnected = true;
      cloudLastSyncAt = res.rows[0].updated_at ? new Date(res.rows[0].updated_at).toISOString() : new Date().toISOString();
      cloudLastError = null;
      console.log(`☁️ Restored permanent database from Cloud PostgreSQL (${(db.users || []).length} users)!`);
    } else {
      loadDb();
      await flushToCloud();
      console.log(`☁️ Initialized Cloud PostgreSQL with local database (${(db.users || []).length} users)!`);
    }
    return { connected: true, lastSyncAt: cloudLastSyncAt };
  } catch (err) {
    cloudLastError = err.message;
    console.error('⚠️ Cloud PostgreSQL init failed, falling back to local file:', err.message);
    loadDb();
    return { connected: false, error: err.message };
  }
}

function getCloudDbStatus() {
  return {
    configured: Boolean(process.env.DATABASE_URL),
    connected: cloudConnected,
    lastSyncAt: cloudLastSyncAt,
    lastError: cloudLastError
  };
}

async function replaceDb(nextData) {
  if (!nextData || typeof nextData !== 'object' || !Array.isArray(nextData.users)) {
    throw new Error('File sao lưu không hợp lệ (thiếu danh sách users).');
  }
  db = nextData;
  saveDb();
  await flushToCloud();
  return db;
}

function saveDb() {
  if (!db) return;
  const tmpPath = `${DB_PATH}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), { encoding: 'utf8', flag: 'wx' });
    if (fs.existsSync(DB_PATH)) fs.copyFileSync(DB_PATH, DB_BACKUP_PATH);
    fs.renameSync(tmpPath, DB_PATH);
  } finally {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
  scheduleCloudSave();
}

process.on('SIGTERM', () => {
  flushToCloud().finally(() => process.exit(0));
});

module.exports = { loadDb, saveDb, initCloudDb, getCloudDbStatus, replaceDb };
