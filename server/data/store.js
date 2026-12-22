const fs = require('fs');
const path = require('path');
const { createInitialDb, SKINS, BOSSES } = require('./seedData');
const { hashPassword } = require('../utils/auth');

const DB_PATH = path.join(__dirname, 'database.json');
const REAL_ADMIN_EMAIL = 'tuutranntuann@gmail.com';
const REAL_ADMIN_PHONE = '0335823036';

let db = null;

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
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      db = JSON.parse(raw);
      let changed = ensureRealAccountsOnly(db);
      // Sync skin Linh Thạch prices and latest 11 ink-wash bosses from seedData
      if (Array.isArray(SKINS) && SKINS.length) {
        const currentSkins = Array.isArray(db.skins) ? db.skins : [];
        let skinChanged = currentSkins.length !== SKINS.length;
        const mergedSkins = SKINS.map((seedSkin) => {
          const prev = currentSkins.find((s) => s.id === seedSkin.id) || {};
          if (prev.priceLinhThach !== seedSkin.priceLinhThach || prev.currency !== seedSkin.currency) {
            skinChanged = true;
          }
          return { ...prev, ...seedSkin };
        });
        if (skinChanged) {
          db.skins = mergedSkins;
          changed = true;
        }
      }
      if (Array.isArray(BOSSES) && BOSSES.length) {
        const hasAllNewBosses =
          Array.isArray(db.bosses) &&
          db.bosses.length === BOSSES.length &&
          BOSSES.every((b, i) => db.bosses[i]?.id === b.id && db.bosses[i]?.image === b.image);
        if (!hasAllNewBosses) {
          db.bosses = JSON.parse(JSON.stringify(BOSSES));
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
      console.error('Failed to read database.json, recreating initial db:', err);
    }
  }
  db = createInitialDb();
  saveDb();
  return db;
}

function saveDb() {
  if (!db) return;
  const tmpPath = DB_PATH + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

module.exports = { loadDb, saveDb };
