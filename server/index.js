const express = require('express');
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
function loadServerEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/i);
    if (!match) continue;
    const key = match[1];
    if (process.env[key] !== undefined) continue;
    process.env[key] = match[2].replace(/^['"]|['"]$/g, '');
  }
}
loadServerEnv();

const crypto = require('crypto');
const multer = require('multer');
const nodemailer = require('nodemailer');
const REALMS = require('./data/realms');
const { ensureRealmProgress } = require('./data/realmProgression');
const { isValidMeditationDuration, recordMeditationHeartbeat } = require('./data/meditation');
const { recordBossDefeat } = require('./data/bossProgression');
const { parseGeminiCardMove } = require('./data/cardBot');
const { pickRandomPvpPair } = require('./data/pvpMatchmaking');
const {
  MODES: ONLINE_CARD_MODES,
  createOnlineCardGame,
  applyOnlineCardAction,
  projectOnlineCardGame
} = require('./data/onlineCardGame');
const {
  ensureHerbGarden,
  plantHerb,
  harvestHerb,
  brewHerbPill
} = require('./data/herbGarden');
const { loadDb, saveDb, initCloudDb, getCloudDbStatus, replaceDb } = require('./data/store');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('./utils/auth');
const {
  MANGADEX_UA,
  BROWSER_UA,
  extractNovelChapterTextFromHtml,
  detectStoryProviderFromInput,
  storyApiBrowse,
  storyApiGetDetail,
  mapExternalToStory,
  storyApiFetchChapterContent,
  otruyenGetHome,
  otruyenGetList,
  otruyenGetCategories,
  otruyenGetByCategory,
  otruyenSearch,
  otruyenGetDetail,
  otruyenFetchChapterPages,
  mapOTruyenToStory,
  movieApiGetList,
  movieApiSearch,
  movieApiGetDetail,
  mapExternalToMovie,
  nguoncMovieApiSearch,
  nguoncMovieApiGetDetail,
  mapNguoncToMovie,
  normalizeComicImportReference
} = require('./services/externalApiService');

const app = express();
const PORT = process.env.PORT || 4000;
const MOVIE_VIP_UNLOCK_COST = 30;
const MOVIE_4K_UNLOCK_COST = 50;
const wisdomTrials = new Map();
const WISDOM_TRIAL_QUESTIONS = [
  {
    question: 'Trong tu tiên, “đột phá cảnh giới” thường có ý nghĩa gì?',
    options: ['Nâng cao tu vi', 'Đổi tên môn phái', 'Bán pháp bảo', 'Rời khỏi thế giới']
  },
  {
    question: 'Vật phẩm nào thường được dùng để hỗ trợ tu luyện?',
    options: ['Đan dược', 'La bàn thường', 'Bản đồ giấy', 'Đèn lồng']
  },
  {
    question: 'Khi gặp yêu thú mạnh hơn mình, lựa chọn nào an toàn nhất?',
    options: ['Đánh giá thực lực và chuẩn bị trước', 'Lập tức xông vào', 'Bỏ hết trang bị', 'Đứng yên chờ bị đánh']
  },
  {
    question: 'Một người tu hành cần điều gì để vượt qua thử thách lâu dài?',
    options: ['Kiên trì và chuẩn bị', 'Chỉ dựa vào may mắn', 'Tránh học hỏi', 'Tiêu hết vật phẩm']
  },
  {
    question: 'Pháp bảo trong thế giới tu tiên thường dùng để làm gì?',
    options: ['Hỗ trợ chiến đấu hoặc tu luyện', 'Thay thế mọi kỹ năng', 'Tự động lên cấp', 'Xóa nhiệm vụ']
  },
  {
    question: 'Trong một trận đấu theo lượt, điều gì nên cân nhắc trước khi dùng tuyệt kỹ?',
    options: ['Lượng linh lực còn lại', 'Màu nền giao diện', 'Tên nhân vật khác', 'Số trang truyện đã đọc']
  },
  {
    question: 'Nếu nhiệm vụ yêu cầu thu thập linh thảo, hành động phù hợp là gì?',
    options: ['Tìm đúng khu vực nhiệm vụ chỉ dẫn', 'Đổi mật khẩu', 'Bán vật phẩm nhiệm vụ', 'Rời khỏi trò chơi']
  },
  {
    question: 'Điều gì giúp một đạo hữu mạnh lên bền vững?',
    options: ['Tu luyện và hoàn thành thử thách', 'Chỉ đổi trang phục', 'Bỏ qua mọi hướng dẫn', 'Lặp lại một thao tác vô hạn']
  },
  {
    question: 'Khi đã hết lượt điểm danh trong ngày, nên làm gì?',
    options: ['Chờ ngày mới để nhận lượt tiếp theo', 'Gửi lại yêu cầu liên tục', 'Tạo lỗi để nhận thưởng', 'Xóa dữ liệu người chơi']
  },
  {
    question: 'Trong một thế giới nhiều môn phái, cách giao lưu phù hợp là gì?',
    options: ['Trao đổi tôn trọng và hợp tác', 'Quấy rối người chơi khác', 'Chia sẻ thông tin đăng nhập', 'Phá hoại nhiệm vụ chung']
  },
  {
    question: 'Khi trang bị pháp bảo, yếu tố nào nên được ưu tiên?',
    options: ['Hiệu quả phù hợp lối chơi', 'Tên gọi dài nhất', 'Màu sắc ngẫu nhiên', 'Giá cao nhất bất kể tác dụng']
  },
  {
    question: 'Một thử thách công bằng trong game nên trao thưởng dựa trên điều gì?',
    options: ['Kết quả chơi được xác minh', 'Số lần gửi yêu cầu', 'Lời tự khai không kiểm tra', 'Thời gian mở trang']
  }
];

const DATA_DIR = process.env.TEMV_DATA_DIR
  ? path.resolve(process.env.TEMV_DATA_DIR)
  : path.join(__dirname, 'data');
const UPLOADS_DIR = process.env.TEMV_UPLOADS_DIR
  ? path.resolve(process.env.TEMV_UPLOADS_DIR)
  : process.env.TEMV_DATA_DIR
    ? path.join(DATA_DIR, 'uploads')
    : path.join(__dirname, 'uploads');
const STORY_AUDIO_DIR = path.join(DATA_DIR, 'story-audio');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(STORY_AUDIO_DIR)) fs.mkdirSync(STORY_AUDIO_DIR, { recursive: true });
const storyAudioGenerations = new Map();
const storyAudioLocks = new Map();

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  }
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });
const paymentQrUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(?:png|jpeg|webp)$/i.test(file.mimetype)) return cb(null, true);
    cb(new Error('QR chỉ nhận ảnh PNG, JPG hoặc WebP.'));
  }
});

let GEMINI_BASE_URL = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
let GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
let GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const AI_CONNECTION_STATUS_PATH = path.join(DATA_DIR, 'ai-connection-status.json');

// Helpers
function isUserVipActive(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!user.vipTier || user.vipTier === 'none') return false;
  if (!user.vipExpiresAt) return false;
  return new Date(user.vipExpiresAt) > new Date();
}

function getVipMultiplier(user) {
  if (!isUserVipActive(user)) return 1;
  const db = loadDb();
  const plan = db.vipPlans.find((p) => p.tier === user.vipTier);
  return plan ? plan.expMultiplier : 1.5;
}

function computeUserPower(user, db) {
  const realm = REALMS[user.realmId] || REALMS[0];
  const skin = db.skins.find((s) => s.id === user.equippedSkin);
  const skinBonus = skin ? skin.bonusPower || 0 : 0;
  const learnedIds = Array.isArray(user?.thuyMac?.techniques) ? user.thuyMac.techniques : [];
  const techBonus = learnedIds.reduce((sum, id) => {
    const t = THUY_MAC_TECHNIQUES.find((item) => item.id === id);
    return sum + (t ? t.bonusPower : 0);
  }, 0);
  const attrBonus = user?.thuyMac?.stats
    ? Math.floor(((user.thuyMac.stats.canCot || 0) + (user.thuyMac.stats.ngoTinh || 0) + (user.thuyMac.stats.khiVan || 0) + (user.thuyMac.stats.tamCanh || 0)) * 8)
    : 0;
  const vipBonus = isUserVipActive(user) && user.vipTier === 'dai_thien_ton' ? 1.25 : 1;
  return Math.floor((realm.power + skinBonus + techBonus + attrBonus + Math.floor(user.exp * 0.5)) * vipBonus);
}

const DEFAULT_AI_ACTION_COSTS = {
  chat: 1,
  story_chat: 1,
  continue_plot: 3,
  continue_dialogue: 3,
  expand_detail: 5,
  polish_style: 2,
  comic_script: 5,
  story_setup: 5
};

const DEFAULT_AI_TOKEN_PACKAGES = [
  { id: 'ai_tokens_100', name: 'Gói 100 Token', kind: 'topup', tokens: 100, price: 0, active: false },
  { id: 'ai_tokens_500', name: 'Gói 500 Token', kind: 'topup', tokens: 500, price: 0, active: false },
  { id: 'ai_tokens_1000', name: 'Gói 1.000 Token', kind: 'topup', tokens: 1000, price: 0, active: false },
  { id: 'ai_monthly_3000', name: 'Gói tháng 3.000 Token', kind: 'monthly', tokens: 3000, dailyLimit: 100, price: 0, active: false }
];

function getVietnamDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function getVietnamMonthKey(date = new Date()) {
  const { year, month } = getVietnamDateParts(date);
  return `${year}-${month}`;
}

function getVietnamDateKey(date = new Date()) {
  const { year, month, day } = getVietnamDateParts(date);
  return `${year}-${month}-${day}`;
}

function getVietnamMonthEnd(date = new Date()) {
  const { year, month } = getVietnamDateParts(date);
  const nextMonth = Number(month) === 12
    ? `${Number(year) + 1}-01`
    : `${year}-${String(Number(month) + 1).padStart(2, '0')}`;
  return new Date(new Date(`${nextMonth}-01T00:00:00+07:00`).getTime() - 1).toISOString();
}

function ensureAiTokenConfig(db) {
  if (!db.aiTokenConfig || typeof db.aiTokenConfig !== 'object') {
    db.aiTokenConfig = { costs: { ...DEFAULT_AI_ACTION_COSTS }, packages: DEFAULT_AI_TOKEN_PACKAGES.map((item) => ({ ...item })) };
  }
  if (!db.aiTokenConfig.costs || typeof db.aiTokenConfig.costs !== 'object') {
    db.aiTokenConfig.costs = { ...DEFAULT_AI_ACTION_COSTS };
  }
  if (!Array.isArray(db.aiTokenConfig.packages)) db.aiTokenConfig.packages = [];
  db.aiTokenConfig.costs = { ...DEFAULT_AI_ACTION_COSTS, ...db.aiTokenConfig.costs };
  return db.aiTokenConfig;
}

function getAiTokenSummary(user, now = new Date()) {
  const purchased = Math.max(0, Number(user.aiTokens) || 0);
  const monthly = user.aiMonthlyPlan;
  const monthKey = getVietnamMonthKey(now);
  const dateKey = getVietnamDateKey(now);
  const active = Boolean(monthly && monthly.monthKey === monthKey && new Date(monthly.expiresAt) > now);
  const spent = active ? Math.max(0, Number(monthly.spent) || 0) : 0;
  const dailyUsed = active && monthly.usageDate === dateKey ? Math.max(0, Number(monthly.dailyUsed) || 0) : 0;
  const total = active ? Math.max(0, Number(monthly.total) || 0) : 0;
  const dailyLimit = active ? Math.max(0, Number(monthly.dailyLimit) || 0) : 0;
  const dailyRemaining = active ? Math.max(0, Math.min(dailyLimit - dailyUsed, total - spent)) : 0;
  return {
    purchased,
    monthlyPurchasedThisMonth: Boolean(monthly && monthly.monthKey === monthKey),
    monthly: active ? {
      total,
      spent,
      remaining: Math.max(0, total - spent),
      dailyLimit,
      dailyUsed,
      dailyRemaining,
      expiresAt: monthly.expiresAt,
      monthKey
    } : null,
    totalAvailable: purchased + dailyRemaining
  };
}

function getInsufficientAiTokensMessage(summary, cost) {
  if (summary.monthly && summary.monthly.remaining === 0 && summary.purchased < cost) {
    return `Gói tháng đã dùng hết ${summary.monthly.total} token. Hãy mua token nạp lẻ hoặc chờ đến tháng sau.`;
  }
  if (summary.monthly && summary.monthly.dailyRemaining === 0 && summary.purchased < cost) {
    return 'Bạn đã dùng hết hạn mức token hôm nay. Hạn mức ngày mới sẽ được cấp lại; có thể mua thêm token nạp lẻ để dùng ngay.';
  }
  return `Bạn cần ${cost} token cho thao tác này nhưng hiện chỉ có thể dùng ${summary.totalAvailable}. Hãy nạp thêm token hoặc chờ lượt cấp ngày mới.`;
}

const userLastActiveMap = new Map(); // userId -> timestamp ms

const THUY_MAC_TALENTS = [
  {
    id: 'tien_thien_dao_the',
    name: 'Tiên Thiên Đạo Thể',
    category: 'Đặc Thù',
    grade: 'Tiên Thể',
    unlockCost: 120,
    bonuses: { huyetKhi: 45, sucManh: 22, khiVan: 25, tinhThan: 32, phongNgu: 22, thanPhap: 18 },
    desc: 'Thể chất chí cao vô thượng sinh ra từ hỗn mang sơ khai, thân hòa cùng đại đạo thiên địa, vạn kiếp bất diệt.'
  },
  {
    id: 'kiem_y_so_tam',
    name: 'Kiếm Ý Sơ Tâm',
    category: 'Kiếm Đạo',
    grade: 'Linh Thể',
    unlockCost: 0,
    bonuses: { canCot: 2, ngoTinh: 2, sucManh: 8, thanPhap: 6 },
    desc: 'Trời sinh có duyên với kiếm đạo, ngộ kiếm nhanh gấp bội phàm nhân.'
  },
  {
    id: 'than_dong_to_nhan',
    name: 'Thần Đồng Tổ Nhãn',
    category: 'Đồng Thuật',
    grade: 'Linh Thể',
    unlockCost: 30,
    bonuses: { ngoTinh: 4, tinhThan: 12, khiVan: 5 },
    desc: 'Đôi mắt nhìn thấu trận pháp và cơ duyên ẩn giấu, mở khóa nhiều Lựa Chọn Ẩn.'
  },
  {
    id: 'thao_moc_pham_thai',
    name: 'Thảo Mộc Phàm Thai',
    category: 'Mộc Đạo',
    grade: 'Phàm Thai',
    unlockCost: 0,
    bonuses: { canCot: 2, ngoTinh: 2, huyetKhi: 18, tinhThan: 5 },
    desc: 'Thân cận với linh thảo thiên địa, luyện đan và hấp thu dược lực dễ dàng.'
  },
  {
    id: 'thong_tue_dao_tam',
    name: 'Thông Tuệ Đạo Tâm',
    category: 'Đạo Thể',
    grade: 'Phàm Thai',
    unlockCost: 0,
    bonuses: { ngoTinh: 4, khiVan: 2, tinhThan: 8 },
    desc: 'Tâm trí minh mẫn, tu luyện công pháp ít khi rơi vào tẩu hỏa nhập ma.'
  },
  {
    id: 'van_doc_bat_xam',
    name: 'Vạn Độc Bất Xâm',
    category: 'Độc Đạo',
    grade: 'Phàm Thai',
    unlockCost: 0,
    bonuses: { canCot: 3, phongNgu: 10, khiVan: 3 },
    desc: 'Bách độc bất xâm, hành tẩu trong bí cảnh hiểm địa an toàn hơn người thường.'
  },
  {
    id: 'am_han_khi_tuc',
    name: 'Âm Hàn Khí Tức',
    category: 'Âm Dương',
    grade: 'Phàm Thai',
    unlockCost: 0,
    bonuses: { canCot: 2, khiVan: 2, phongNgu: 6, tinhThan: 6 },
    desc: 'Ẩn giấu khí tức cực giỏi, thích hợp con đường "cẩu" đến khi vô địch thiên hạ.'
  },
  {
    id: 'bam_sinh_than_luc',
    name: 'Bẩm Sinh Thần Lực',
    category: 'Lực Đạo',
    grade: 'Phàm Thai',
    unlockCost: 0,
    bonuses: { canCot: 3, sucManh: 10, huyetKhi: 22 },
    desc: 'Gân cốt cường tráng bẩm sinh, lấy lực chứng đạo, một quyền phá vạn pháp.'
  }
];

const THUY_MAC_SECTS = [
  {
    id: 'lac_van_tong',
    name: 'Lạc Vân Tông',
    tag: 'Kiếm Tông',
    alignment: 'Chính Đạo',
    level: 'Kiếm Tu • Phong - Vân',
    leader: 'Lạc Vân Kiếm Tôn',
    members: '18/30 Đệ tử',
    passiveText: 'Thanh thoát, tốc độ cao • +10 Sức Mạnh, +8 Thần Pháp, +20% Tu Vi',
    manualName: 'Vân Tiêu Kiếm Tâm Quyết',
    manualTier: 'Thiên Giai Kiếm Điển',
    quote: 'Lấy kiếm và mây làm đạo — Vạn Vân Quy Tông, nhất kiếm phá cửu thiên.',
    expBonusPct: 20,
    bonusPower: 280
  },
  {
    id: 'bach_thao_tien_tong',
    name: 'Bách Thảo Tiên Tông',
    tag: 'Đan Tông',
    alignment: 'Chính Đạo',
    level: 'Đan Dược • Mộc - Độc',
    leader: 'Vạn Tiên (Chưởng Môn)',
    members: '22/30 Đệ tử',
    passiveText: 'Hồi phục mạnh, khống chế dây leo & độc • +28 Khí Huyết, +30% Linh Khí',
    manualName: 'Thanh Mộc Trường Sinh Công',
    manualTier: 'Thiên Giai Đan Điển',
    quote: 'Nuôi dưỡng sinh cơ trong kinh mạch, Vạn Mộc Khôi Phục — Cửu U Mạn Đà La.',
    expBonusPct: 30,
    bonusPower: 240
  },
  {
    id: 'do_the_ma_vuc',
    name: 'Độ Thế Ma Vực',
    tag: 'Ma Tông',
    alignment: 'Ma Đạo',
    level: 'Ma Tu • Huyết - Hắc Hỏa',
    leader: 'Hỗn Độn Ma Tôn',
    members: '14/30 Đệ tử',
    passiveText: 'Tà dị bá đạo, sát phạt ma hỏa • +16 Sức Mạnh, +8 Tinh Thần',
    manualName: 'Cửu U Huyết Ma Kinh',
    manualTier: 'Thiên Giai Ma Điển',
    quote: 'Độ hóa bằng sự hủy diệt — Độ Thế Ma Đạo, Hồng Liên Nghiệp Hỏa!',
    expBonusPct: 22,
    bonusPower: 360
  },
  {
    id: 'dieu_am_mon',
    name: 'Diệu Âm Môn',
    tag: 'Tiên Cung',
    alignment: 'Trung Lập',
    level: 'Âm Luật • Tinh Thần - Ảo Ảnh',
    leader: 'Tử Linh Tiên Tử',
    members: '16/30 Đệ tử',
    passiveText: 'Tấn công thần hồn & ảo ảnh • +12 Tinh Thần, +8 Khí Vận, +25% Tu Vi',
    manualName: 'Thiên Âm Tịnh Thần Lục',
    manualTier: 'Thiên Giai Âm Điển',
    quote: 'Thập Diện Mai Phục – Cửu Khúc Đoạn Hồn, từng nốt nhạc như đao trảm thần hồn.',
    expBonusPct: 25,
    bonusPower: 270
  },
  {
    id: 'hoang_phong_coc',
    name: 'Hoàng Phong Cốc',
    tag: 'Chính Đạo',
    alignment: 'Chính Đạo',
    level: 'Phong - Thổ • Phòng Ngự & Trận Pháp',
    leader: 'Lệnh Hồ Lão Tổ',
    members: '26/30 Đệ tử',
    passiveText: 'Vững chãi như núi, bão cát phản đòn • +14 Phòng Ngự, +10 Sức Mạnh',
    manualName: 'Hoàng Thổ Cuồng Phong Quyết',
    manualTier: 'Địa Giai Trận Điển',
    quote: 'Hoàng Phong Thiên Trận — bão cát nghìn cân nghiền nát mọi kẻ địch!',
    expBonusPct: 18,
    bonusPower: 260
  },
  {
    id: 'han_bang_tong',
    name: 'Hàn Băng Tông',
    tag: 'Băng Tông',
    alignment: 'Chính Đạo',
    level: 'Băng - Thủy • Khống Chế & Bộc Phát',
    leader: 'Huyền Băng Tiên Tôn',
    members: '19/30 Đệ tử',
    passiveText: 'Đóng băng, làm chậm & kết liễu • +12 Tinh Thần, +12 Sức Mạnh, +24% Tu Vi',
    manualName: 'Huyền Băng Bất Động Tâm',
    manualTier: 'Thiên Giai Băng Điển',
    quote: 'Vạn Lý Băng Phong – Tuyệt Đối Linh Độ, búng tay vỡ vụn vạn dặm băng tinh!',
    expBonusPct: 24,
    bonusPower: 310
  }
];

const THUY_MAC_SIM_CHAPTERS = [
  {
    step: 1,
    title: 'Nhập Môn Hoàng Phong Cốc (Hội Tụ Từ Biến Cố)',
    location: 'Tiên Trường Nhiệt Đới • Cửu U Hắc Đàm',
    story: 'Sau nhiều ngày bôn ba vượt qua núi non trùng điệp, đạo hữu cuối cùng cũng đứng trước sơn môn Hoàng Phong Cốc. Sương mù dày đặc quanh núi, một vị chấp sự ánh mắt sắc lạnh đang kiểm tra linh căn của đám tân đệ tử...',
    choices: [
      { id: 'c_hide', label: 'Thu liễm khí tức, giả làm Ngụy Linh Căn nhập ngoại môn', hint: 'An toàn kiểu Phàm Nhân Lưu — +Phòng Ngự, +Linh Thạch, +Tu Vi' },
      { id: 'c_show', label: 'Phô diễn toàn bộ thiên phú tranh đoạt thân truyền đệ tử', hint: 'Rủi ro cao — +Sức Mạnh lớn & nhiều Tu Vi' },
      { id: 'c_hidden_jade', label: '[Lựa Chọn Ẩn] Dùng 5 Linh Thạch hối lộ chấp sự vào Dược Viên canh giữ', hint: 'Mở lối đi bí mật — Nhận +2 Đan Dược & +Tinh Thần', hidden: true, costLinhThach: 5 }
    ]
  },
  {
    step: 2,
    title: 'Sương Mù Dày Đặc Quanh Núi',
    location: 'Hậu Sơn Hoàng Phong • Dược Viên Cổ',
    story: 'Đêm khuya thanh vắng, đạo hữu phát hiện phía sau vườn thuốc có một khe đá phát ra ánh sáng xanh nhạt. Bên trong ẩn hiện một chiếc bình nhỏ màu lục phủ đầy hoa văn cổ xưa...',
    choices: [
      { id: 'c_bottle', label: 'Lén thu chiếc bình nhỏ vào túi càn khôn, không tiết lộ cho ai', hint: 'Cơ duyên nghịch thiên — +Khí Vận, +Đan Dược, +Tu Vi' },
      { id: 'c_meditate', label: 'Ngồi thiền cạnh khe đá hấp thu linh khí thoát ra', hint: 'Ổn định — +Huyết Khí, +Tinh Thần, +Tu Vi' },
      { id: 'c_hidden_eye', label: '[Lựa Chọn Ẩn] Khai mở Thần Thức dò xét sâu bên dưới mạch linh tuyền', hint: 'Cần Ngộ Tính >= 5 — Thưởng lớn Linh Thạch & +Ngộ Tính', hidden: true, reqStat: 'ngoTinh', reqVal: 5 }
    ]
  },
  {
    step: 3,
    title: 'Âm Mưu Đoạt Xá Của Lão Sư Phụ',
    location: 'Thạch Thất Bế Quan • Tầng Hầm Tông Môn',
    story: 'Vị lão sư phụ xưa nay vốn hiền từ bất ngờ gọi ngươi vào mật thất, dâng lên một chén linh trà tỏa mùi dị hương. Trực giác đạo tâm mách bảo trong trà có ẩn chứa Nhiếp Hồn Tán!',
    choices: [
      { id: 'c_counter', label: 'Giả vờ uống cạn rồi bất ngờ kích hoạt phù lục phản sát lão tặc!', hint: 'Chiến đấu sinh tử — Thắng nhận cực nhiều Linh Thạch, Đan Dược & Tu Vi' },
      { id: 'c_escape', label: 'Mượn cớ lấy pháp bảo, lặng lẽ thi triển Độn Phù trốn khỏi sơn cốc', hint: 'An toàn — +Thần Pháp, +Khí Vận & bảo toàn thực lực' },
      { id: 'c_hidden_poison', label: '[Lựa Chọn Ẩn] Đánh tráo chén trà bằng kịch độc thu thập từ Dược Viên', hint: 'Cần Khí Vận >= 5 — Trọn vẹn đoạt lấy túi trữ vật của lão sư phụ!', hidden: true, reqStat: 'khiVan', reqVal: 5 }
    ]
  },
  {
    step: 4,
    title: 'Hắc Thị Đêm Trăng & Pháp Bảo Vô Danh',
    location: 'Thái Nam Tiểu Hội • Chợ Đêm Tán Tu',
    story: 'Tại phiên chợ đêm của giới tu tiên, một thương nhân đeo mặt nạ đồng đang rao bán mảnh tàn đồ vẽ đường vào Huyết Sắc Cấm Địa cùng một thanh cổ kiếm gỉ sét.',
    choices: [
      { id: 'c_buy_sword', label: 'Đổi thanh cổ kiếm gỉ sét về dùng chân hỏa tế luyện', hint: 'Tăng mạnh Sức Mạnh & kiếm ý' },
      { id: 'c_buy_map', label: 'Thu mua mảnh tàn đồ Huyết Sắc Cấm Địa', hint: 'Nhận nhiều Linh Thạch & Tu Vi' },
      { id: 'c_hidden_trade', label: '[Lựa Chọn Ẩn] Dùng 5 Linh Thạch mua trọn cả hai món và bí mật rời khỏi chợ', hint: 'Nhận +1 Độ Kiếp Phù, +Sức Mạnh & +Tu Vi cực lớn', hidden: true, costLinhThach: 5 }
    ]
  },
  {
    step: 5,
    title: 'Huyết Sắc Cấm Địa — Tranh Đoạt Trúc Cơ Đan',
    location: 'Bí Cảnh Thượng Cổ • Trung Tâm Điện',
    story: 'Cấm địa mười năm mở một lần, các thiên kiêu của thất đại môn phái đang hỗn chiến vì gốc Thiên Linh Quả. Một con yêu thú cấp cao đang tiến tới từ phía sau!',
    choices: [
      { id: 'c_wait_loot', label: 'Ẩn thân trong bóng tối chờ bọn họ lưỡng bại câu thương rồi ngư ông đắc lợi', hint: 'Chuẩn Phàm Nhân Lưu — +Đan Dược, +Linh Thạch, +Khí Vận' },
      { id: 'c_duel_all', label: 'Xông thẳng vào giữa trận chém yêu thú đoạt Thiên Linh Quả', hint: 'Tăng mạnh Sức Mạnh, Huyết Khí & Tu Vi' }
    ]
  },
  {
    step: 6,
    title: 'Thiên Kiếp Giáng Lâm — Kết Toán Kiếp Này',
    location: 'Đỉnh Tử Vân • Biển Mây Lôi Kiếp',
    story: 'Trải qua bao năm tháng tu hành, mây đen cuộn trào trên đỉnh Tử Vân, chín đạo tử lôi chuẩn bị giáng xuống! Đây là thời khắc quyết định thành tựu của kiếp mô phỏng này.',
    choices: [
      { id: 'c_endure_thunder', label: 'Lấy thân thể đón thiên lôi, rèn đúc Kim Thân bất diệt', hint: 'Tăng lớn Tu Vi, Huyết Khí & +1 Độ Kiếp Phù' },
      { id: 'c_array_defend', label: 'Bày trận pháp hóa giải lôi kiếp, thu thập Lôi Tinh', hint: 'Thu hoạch lớn Linh Thạch, Tinh Thần & Tu Vi' }
    ]
  }
];

const THUY_MAC_SPIRIT_ROOTS = [
  'Thiên Kiếm Linh Căn',
  'Băng Phong Linh Căn',
  'Cửu Tiêu Lôi Linh Căn',
  'Thanh Liên Mộc Linh Căn',
  'Chân Hỏa Linh Căn',
  'Hỗn Độn Ngũ Hành Linh Căn'
];

const THUY_MAC_TECHNIQUES = [
  {
    id: 'tech_thanh_van',
    name: 'Thanh Vân Dẫn Khí Quyết',
    tier: 'Hoàng Giai Thượng Phẩm',
    cost: 80,
    expBonusPct: 18,
    bonusPower: 180,
    bonusLife: 10,
    desc: 'Tâm pháp nhập môn của Thanh Vân Tông, dẫn linh khí thiên địa vào đan điền êm ái như mây trôi.'
  },
  {
    id: 'tech_thuy_mac_kiem',
    name: 'Thủy Mặc Kiếm Kinh',
    tier: 'Huyền Giai Trung Phẩm',
    cost: 140,
    expBonusPct: 28,
    bonusPower: 420,
    bonusLife: 15,
    desc: 'Lấy bút làm kiếm, lấy mực làm khí; mỗi nét vung ra đều ẩn chứa kiếm ý sơn thủy.'
  },
  {
    id: 'tech_thai_co_luyen_the',
    name: 'Thái Cổ Luyện Thể Đồ',
    tier: 'Địa Giai Hạ Phẩm',
    cost: 200,
    expBonusPct: 38,
    bonusPower: 750,
    bonusLife: 40,
    desc: 'Rèn gân cốt theo cổ đồ thượng cổ, tăng mạnh Thọ Nguyên và khả năng kháng thiên kiếp.'
  },
  {
    id: 'tech_cuu_thien_loi',
    name: 'Cửu Thiên Thần Lôi Quyết',
    tier: 'Địa Giai Thượng Phẩm',
    cost: 280,
    expBonusPct: 52,
    bonusPower: 1250,
    bonusLife: 50,
    desc: 'Hấp thu thiên lôi rèn luyện nguyên thần, tăng vượt bậc tốc độ bế quan và sát thương trảm yêu.'
  },
  {
    id: 'tech_vo_cuc_dao_kinh',
    name: 'Vô Cực Đạo Kinh',
    tier: 'Thiên Giai Cực Phẩm',
    cost: 360,
    expBonusPct: 70,
    bonusPower: 2100,
    bonusLife: 80,
    desc: 'Bí điển chí cao của đạo môn, diễn hóa vô cực trong một niệm, vạn pháp quy tông.'
  }
];

const THUY_MAC_ADVENTURES = [
  {
    id: 'co_tu_dong_phu',
    title: 'Cổ Tu Động Phủ Giữa Biển Mây',
    subtitle: 'Sương trắng cuộn quanh vách đá, lộ ra cửa động phủ khắc cổ ấn đã phủ rêu ngàn năm.',
    choices: [
      { id: 'enter_deep', label: 'Phá trận tiến sâu tìm truyền thừa', hint: 'Cần Ngộ Tính — Thưởng Tu Vi lớn hoặc Đan Dược' },
      { id: 'harvest_outer', label: 'Thu thập linh thạch ngoài thạch thất', hint: 'An toàn — Nhận Linh Thạch & Tu Vi ổn định' },
      { id: 'meditate_gate', label: 'Ngồi thiền cảm ngộ cổ ấn trước cửa', hint: 'Tăng vĩnh viễn Ngộ Tính & Tâm Cảnh' }
    ]
  },
  {
    id: 'hac_thi_dau_gia',
    title: 'Hắc Thị Tiên Giới Đêm Trăng Mờ',
    subtitle: 'Trong khu chợ ẩn của tán tu, một thương nhân che mặt bày bán chiếc hộp ngọc tỏa linh khí lạ.',
    choices: [
      { id: 'buy_box', label: 'Mở hộp ngọc thử vận may', hint: 'Cần Khí Vận — Có thể ra Độ Kiếp Phù hoặc hoàn Linh Thạch' },
      { id: 'trade_info', label: 'Đàm đạo trao đổi tâm đắc tu luyện', hint: 'Nhận Tu Vi & tăng Khí Vận' }
    ]
  },
  {
    id: 'lao_an_may',
    title: 'Lão Đạo Sĩ Bên Bến Sông Sương',
    subtitle: 'Một lão đạo sĩ áo vải sờn vai ngồi câu cá không lưỡi, mỉm cười mời đạo hữu uống chén trà sen.',
    choices: [
      { id: 'drink_tea', label: 'Kính cẩn ngồi xuống đối ẩm luận đạo', hint: 'Tăng Tâm Cảnh & lĩnh ngộ nhiều Tu Vi' },
      { id: 'gift_respect', label: 'Hành lễ thỉnh giáo bí quyết độ kiếp', hint: 'Có cơ hội nhận Độ Kiếp Phù hoặc Đan Dược' }
    ]
  },
  {
    id: 'tien_thao_coc',
    title: 'Tiên Thảo Dược Cốc',
    subtitle: 'Thung lũng tràn ngập hương linh thảo, giữa hồ sen mọc lên một gốc Cửu Diệp Linh Chi.',
    choices: [
      { id: 'pick_herb', label: 'Hái Cửu Diệp Linh Chi luyện đan', hint: 'Cần Căn Cốt — Nhận 1–2 Đan Dược & Tu Vi' },
      { id: 'absorb_mist', label: 'Hấp thu linh khí quanh hồ sen', hint: 'Nhận Tu Vi tinh thuần & tăng Căn Cốt' }
    ]
  },
  {
    id: 'kiem_trung_thuong_co',
    title: 'Thượng Cổ Kiếm Trủng',
    subtitle: 'Vạn thanh cổ kiếm cắm nghiêng trên đỉnh cô phong, kiếm ý rít gào như gió thu.',
    choices: [
      { id: 'comprehend_sword', label: 'Dùng thần thức cảm ngộ kiếm ý', hint: 'Tăng mạnh Tu Vi & Ngộ Tính' },
      { id: 'temper_body', label: 'Mượn sát khí cổ kiếm rèn gân cốt', hint: 'Tăng Căn Cốt & nhận Linh Thạch' }
    ]
  },
  {
    id: 'ma_tu_tap_kich',
    title: 'Huyết Ảnh Ma Tu Trên Sơn Đạo',
    subtitle: 'Một tên ma tu đang truy sát tiểu đệ tử mang theo túi càn khôn trên con đường núi vắng.',
    choices: [
      { id: 'fight_demon', label: 'Rút kiếm tương trợ trảm ma trừ hại', hint: 'Thưởng lớn Tu Vi, Linh Thạch & Khí Vận' },
      { id: 'stealth_save', label: 'Bày trận sương mù cứu người rồi rút lui', hint: 'An toàn — Nhận Đan Dược & Tâm Cảnh' }
    ]
  }
];

function ensureThuyMacState(user) {
  if (!user) return null;
  const realmId = Number(user.realmId) || 0;
  if (!user.thuyMac || typeof user.thuyMac !== 'object') {
    const seedIdx = String(user.id || user.email || '0')
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    user.thuyMac = {
      spiritRoot: THUY_MAC_SPIRIT_ROOTS[seedIdx % THUY_MAC_SPIRIT_ROOTS.length],
      age: 18,
      maxAge: 120 + realmId * 80,
      reincarnations: 0,
      stats: {
        canCot: 12,
        ngoTinh: 12,
        khiVan: 12,
        tamCanh: 12
      },
      techniques: [],
      activeEvent: null,
      logs: [
        {
          id: `log-init-${Date.now()}`,
          year: 18,
          type: 'system',
          text: `Đạo hữu ${user.displayName || user.name || 'Vô Danh'} bước chân vào Thủy Mặc Tiên Đồ, thức tỉnh ${THUY_MAC_SPIRIT_ROOTS[seedIdx % THUY_MAC_SPIRIT_ROOTS.length]}.`
        }
      ]
    };
  }
  if (!user.thuyMac.stats) {
    user.thuyMac.stats = { canCot: 12, ngoTinh: 12, khiVan: 12, tamCanh: 12 };
  }
  if (!Array.isArray(user.thuyMac.techniques)) user.thuyMac.techniques = [];
  if (!Array.isArray(user.thuyMac.logs)) user.thuyMac.logs = [];
  if (!Array.isArray(user.thuyMac.unlockedTalents)) {
    user.thuyMac.unlockedTalents = THUY_MAC_TALENTS.filter((t) => t.unlockCost === 0).map((t) => t.id);
  }
  if (!user.thuyMac.path) user.thuyMac.path = 'Kiếm Tu • Sát Thương';
  if (!user.thuyMac.sectId) user.thuyMac.sectId = null;
  if (!user.thuyMac.activeTalentId) user.thuyMac.activeTalentId = null;
  if (!user.thuyMac.towerFloor) user.thuyMac.towerFloor = 1;
  if (!user.thuyMac.elements) {
    user.thuyMac.elements = { kim: 30, moc: 10, thuy: 10, hoa: 10, tho: 10, bang: 5, loi: 15, phong: 30 };
  }
  const techLifeBonus = user.thuyMac.techniques.reduce((sum, id) => {
    const t = THUY_MAC_TECHNIQUES.find((item) => item.id === id);
    return sum + (t ? t.bonusLife || 0 : 0);
  }, 0);
  const minMaxAge = 120 + realmId * 80 + techLifeBonus;
  if (!user.thuyMac.maxAge || user.thuyMac.maxAge < minMaxAge) {
    user.thuyMac.maxAge = minMaxAge;
  }
  return user.thuyMac;
}

function appendThuyMacLog(user, type, text) {
  const tm = ensureThuyMacState(user);
  tm.logs.unshift({
    id: `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    year: tm.age,
    type,
    text,
    createdAt: new Date().toISOString()
  });
  if (tm.logs.length > 40) tm.logs = tm.logs.slice(0, 40);
}

function sanitizeUser(user) {
  if (!user) return null;
  const db = loadDb();
  const thuyMac = ensureThuyMacState(user);
  const realmProgress = ensureRealmProgress(user, REALMS);
  ensureHerbGarden(user);
  if (!user.gender) user.gender = 'male';
  if (!Array.isArray(user.defeatedBossIds)) user.defeatedBossIds = [];
  const { passwordHash, ...rest } = user;
  const realm = REALMS[user.realmId] || REALMS[0];
  const nextRealm = REALMS[user.realmId + 1] || null;
  const normalizedAvatar = normalizePublicUrl(user.avatar) || '/assets/skins/standing_default.jpg';
  const lastSeenMs = userLastActiveMap.get(user.id) || (user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0);
  const isOnline = Boolean(lastSeenMs && Date.now() - lastSeenMs < 5 * 60 * 1000);
  const isAdmin = user.role === 'admin';
  const allSkinIds = (db.skins || []).map((s) => s.id);
  const allFrameIds = GAME_AVATAR_FRAMES.map((f) => f.id);
  const allTableIds = GAME_TABLE_SKINS.map((t) => t.id);
  const allCardIds = GAME_CARD_SKINS.map((c) => c.id);
  const allWingIds = GAME_WINGS.map((w) => w.id);
  const allTailIds = GAME_TAILS.map((t) => t.id);
  const allWeaponIds = GAME_WEAPONS.map((w) => w.id);
  const allPetIds = GAME_PETS.map((p) => p.id);

  return {
    ...rest,
    thuyMac,
    avatar: normalizedAvatar,
    followers: isAdmin ? Math.max(1000000, Number(user.followers) || 0) : Number(user.followers) || 0,
    ownedSkins: isAdmin ? allSkinIds : Array.isArray(user.ownedSkins) ? user.ownedSkins : ['skin_default'],
    ownedFrames: isAdmin ? allFrameIds : Array.isArray(user.ownedFrames) ? user.ownedFrames : [],
    equippedFrame: user.equippedFrame || null,
    ownedTableSkins: isAdmin ? allTableIds : Array.isArray(user.ownedTableSkins) ? user.ownedTableSkins : ['table_jade'],
    equippedTableSkin: user.equippedTableSkin || 'table_jade',
    ownedCardSkins: isAdmin ? allCardIds : Array.isArray(user.ownedCardSkins) ? user.ownedCardSkins : ['card_seal'],
    equippedCardSkin: user.equippedCardSkin || 'card_seal',
    ownedWings: isAdmin ? allWingIds : Array.isArray(user.ownedWings) ? user.ownedWings : [],
    equippedWings: user.equippedWings || null,
    ownedTails: isAdmin ? allTailIds : Array.isArray(user.ownedTails) ? user.ownedTails : [],
    equippedTail: user.equippedTail || null,
    ownedWeapons: isAdmin ? allWeaponIds : Array.isArray(user.ownedWeapons) ? user.ownedWeapons : [],
    equippedWeapon: user.equippedWeapon || null,
    ownedPets: isAdmin ? allPetIds : Array.isArray(user.ownedPets) ? user.ownedPets : [],
    equippedPet: user.equippedPet || null,
    verified: Boolean(user.verified || isAdmin),
    isOnline,
    lastActiveAt: lastSeenMs ? new Date(lastSeenMs).toISOString() : user.createdAt || null,
    isVip: isUserVipActive(user),
    vipMultiplier: getVipMultiplier(user),
    aiTokenBalance: getAiTokenSummary(user),
    realm,
    nextRealm,
    realmProgress,
    combatPower: computeUserPower(user, db)
  };
}

function chargeAiTokens(db, user, cost) {
  const summary = getAiTokenSummary(user);
  if (summary.totalAvailable < cost) {
    return { error: getInsufficientAiTokensMessage(summary, cost) };
  }

  const now = new Date();
  const monthly = user.aiMonthlyPlan;
  let remainingCost = cost;
  if (summary.monthly && monthly) {
    const dateKey = getVietnamDateKey(now);
    if (monthly.usageDate !== dateKey) {
      monthly.usageDate = dateKey;
      monthly.dailyUsed = 0;
    }
    const monthlyAvailable = Math.max(0, Math.min(
      Number(monthly.dailyLimit) - (Number(monthly.dailyUsed) || 0),
      Number(monthly.total) - (Number(monthly.spent) || 0)
    ));
    const monthlyCharge = Math.min(monthlyAvailable, remainingCost);
    monthly.spent = (Number(monthly.spent) || 0) + monthlyCharge;
    monthly.dailyUsed = (Number(monthly.dailyUsed) || 0) + monthlyCharge;
    remainingCost -= monthlyCharge;
  }
  if (remainingCost > 0) user.aiTokens = Math.max(0, (Number(user.aiTokens) || 0) - remainingCost);
  saveDb();
  return { user: sanitizeUser(user), cost, summary: getAiTokenSummary(user) };
}

// Middleware
function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7));
    if (payload) {
      const db = loadDb();
      const user = db.users.find((u) => u.id === payload.userId);
      if (user) req.user = user;
    }
  }
  next();
}

function requireAuth(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục!' });
    }
    userLastActiveMap.set(req.user.id, Date.now());
    next();
  });
}

function requireAdmin(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Khu vực cấm địa! Chỉ Thiên Đạo Admin mới có quyền truy cập.' });
    }
    next();
  });
}

function normalizePublicUrl(url) {
  if (typeof url !== 'string') return url;
  return url
    .replace(/^https?:\/\/(?:localhost|127\.0\.0\.1):4000(?=\/)/i, '')
    .replace(/^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:4000(?=\/)/i, '');
}

function normalizeStoryUrls(story) {
  if (!story) return story;
  return {
    ...story,
    cover: normalizePublicUrl(story.cover),
    banner: normalizePublicUrl(story.banner),
    chapters: (story.chapters || []).map((chapter) => ({
      ...chapter,
      pages: (chapter.pages || []).map((page) => {
        if (typeof page === 'string') return normalizePublicUrl(page);
        return { ...page, imageUrl: normalizePublicUrl(page.imageUrl) };
      })
    }))
  };
}

const OTRUYEN_API = 'https://otruyenapi.com/v1/api';
const OTRUYEN_CDN = 'https://img.otruyenapi.com';

function decodeHtmlEntities(text) {
  return String(text || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function stripHtmlMarkup(html) {
  return decodeHtmlEntities(String(html || '')
    .replace(/<(script|style|nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r/g, '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n'))
    .trim();
}

function getHtmlMeta(html, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<meta[^>]+(?:property|name)=["'](?:og:)?${escaped}["'][^>]+content=["']([^"']+)`, 'i');
  const match = String(html).match(regex);
  if (match) return decodeHtmlEntities(match[1]);
  const reverse = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:)?${escaped}["']`, 'i');
  const reverseMatch = String(html).match(reverse);
  return reverseMatch ? decodeHtmlEntities(reverseMatch[1]) : '';
}

function absoluteLink(baseUrl, link) {
  try {
    return new URL(link, baseUrl).toString();
  } catch (_error) {
    return '';
  }
}

function inferImageReferer(targetUrl, explicitReferer = '') {
  const lower = String(targetUrl || '').toLowerCase();
  if (/mangadex\.org/i.test(lower)) return '';
  if (/truyenvua\.com|tintruyen\.net|hinhhinh\.com|truyenqq/i.test(lower)) return 'https://truyenqqko.com/';
  if (explicitReferer && /^https?:\/\//i.test(explicitReferer)) return explicitReferer;
  if (/metruyenchu\.com\.vn/i.test(lower)) return 'https://metruyenchu.com.vn/';
  if (/wattpad\.com/i.test(lower)) return 'https://www.wattpad.com/';
  try {
    return `${new URL(targetUrl).origin}/`;
  } catch (_error) {
    return '';
  }
}

function unwrapProxyImageUrl(rawUrl) {
  const str = String(rawUrl || '').trim();
  if (str.includes('/api/external/image-proxy?')) {
    try {
      const qs = str.split('?')[1] || '';
      const params = new URLSearchParams(qs);
      return params.get('url') || str;
    } catch (_error) {
      return str;
    }
  }
  return str;
}

async function fetchPublicHtml(url, refererUrl = '') {
  const referer = inferImageReferer(url, refererUrl);
  const response = await fetch(url, {
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
      'User-Agent': BROWSER_UA,
      ...(referer ? { Referer: referer } : {})
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000)
  });
  if (!response.ok) throw new Error(`Nguồn truyện trả HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
    throw new Error('Link không dẫn đến trang truyện HTML công khai');
  }
  const html = await response.text();
  const loginRequired = /Đăng nhập bằng tài khoản Google|Sign in with Google to continue/i.test(html)
    && !/<div[^>]+(?:chapter|truyen|page-chapter)/i.test(html);
  if (loginRequired) {
    throw new Error('Nguồn truyện yêu cầu đăng nhập Google; không thể tự động tải từ trang này.');
  }
  return html;
}

function isValidGeminiApiKey(key) {
  const value = String(key || '').trim();
  return /^(?:AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,})$/.test(value);
}

async function analyzeStoryHtmlWithGemini(html, sourceUrl) {
  if (!isValidGeminiApiKey(GEMINI_API_KEY)) return null;

  const cleaned = String(html || '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .slice(0, 220000);
  const prompt = `Bạn là trình phân tích truyện công khai. Hãy phân tích HTML đã làm sạch dưới đây và trả JSON duy nhất không kèm markdown.
Source URL: ${sourceUrl}
Yêu cầu JSON:
{
  "title": "tên truyện",
  "author": "tác giả hoặc Chuỗi rỗng",
  "description": "mô tả ngắn",
  "coverUrl": "URL ảnh bìa tuyệt đối nếu có",
  "type": "comic hoặc novel",
  "chapters": [{"number": 1, "title": "tên chương", "url": "URL chương tuyệt đối", "pageUrls": ["URL trang ảnh tuyệt đối"]}],
  "pageUrls": ["URL ảnh trang của trang hiện tại"]
}
Quy tắc:
- Chỉ lấy URL công khai, không đưa link đăng nhập/VIP/CAPTCHA.
- Nếu không chắc, để chuỗi rỗng hoặc mảng rỗng.
- Chuyển tất cả href/src thành URL tuyệt đối.
- Không tự sáng tạo URL không có trong HTML.
HTML:\n${cleaned}`;

  const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
    }),
    signal: AbortSignal.timeout(25_000)
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('\n') || '';
  if (!text) return null;

  const jsonText = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  return JSON.parse(jsonText);
}

function extractImportMetadata(html, sourceUrl) {
  const h1Match = String(html).match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const titleMatch = String(html).match(/<title[^>]*>([^<]+)<\/title>/i);
  const rawTitle =
    (h1Match ? stripHtmlMarkup(h1Match[1]) : '') ||
    getHtmlMeta(html, 'title') ||
    (titleMatch ? decodeHtmlEntities(titleMatch[1]) : '');
  const description = getHtmlMeta(html, 'description') || '';
  const cover = getHtmlMeta(html, 'image') || getHtmlMeta(html, 'image:url') || '';
  const authorMatch =
    String(html).match(/Tác giả\s*:\s*<\/span>\s*<a[^>]*>([\s\S]*?)<\/a>/i) ||
    String(html).match(/rel=["']author["'][^>]*>([\s\S]*?)<\/a>/i) ||
    String(html).match(/itemprop=["']author["'][^>]*>([\s\S]*?)<\//i);
  const author = authorMatch ? stripHtmlMarkup(authorMatch[1]) : '';

  const chapterLinks = [];
  const anchorRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let anchorMatch;
  while ((anchorMatch = anchorRegex.exec(String(html))) && chapterLinks.length < 300) {
    const rawHref = anchorMatch[1];
    if (!rawHref || /^javascript:|^#/i.test(rawHref)) continue;
    const label = stripHtmlMarkup(anchorMatch[2]);
    if (/chương cuối|đọc từ đầu|đọc tiếp/i.test(label) || /chuong-tiep/i.test(rawHref)) continue;
    if (!/(chapter|chap|chương|chuong|tập|tap)[-_/\s]*\d+/i.test(`${label} ${rawHref}`)) continue;
    const href = absoluteLink(sourceUrl, rawHref);
    if (!href || chapterLinks.some((item) => item.href === href)) continue;
    const numberMatch = `${label} ${href}`.match(/(?:chapter|chap|chương|chuong|tập|tap)[^\d]{0,6}(\d+(?:\.\d+)?)|[_-](\d+(?:\.\d+)?)(?:[/.-]|$)/i);
    chapterLinks.push({
      href,
      title: label || `Chương ${chapterLinks.length + 1}`,
      number: numberMatch ? Number(numberMatch[1] || numberMatch[2]) : chapterLinks.length + 1
    });
  }

  chapterLinks.sort((a, b) => a.number - b.number);

  return {
    title: rawTitle.replace(/\s*[-|]\s*(?:Đọc Truyện|TruyenQQ|Mê Truyện|NetTruyen).*$/i, '').trim() || 'Truyện Từ Link',
    author,
    description: stripHtmlMarkup(description).slice(0, 1500),
    cover: cover ? absoluteLink(sourceUrl, cover) : '',
    chapterLinks
  };
}

function extractPageImages(html, sourceUrl) {
  const images = [];
  const str = String(html || '');
  // Prefer dedicated comic reader containers first if present
  const containerMatch = str.match(
    /<div[^>]+class=["'][^"']*(?:page-chapter|reading-detail|box_doc|chapter-content|reading-content|list-image-detail|vung-doc)[^"']*["'][^>]*>[\s\S]*$/i
  );
  const targetHtml = containerMatch ? containerMatch[0] : str;
  const regex = /<img[^>]+(?:data-original|data-cdn|data-lazy-src|data-src|src)=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = regex.exec(targetHtml)) && images.length < 400) {
    const url = absoluteLink(sourceUrl, match[1].trim());
    if (!url || !/^https?:\/\//i.test(url)) continue;
    if (/avatar|logo|icon|banner|template\/frontend|no_image|ad-|ads|facebook|twitter|loading|spinner|\.svg(\?|$)/i.test(url)) continue;
    if (!images.includes(url)) images.push(url);
  }
  return images;
}

const importJobs = new Map();

function updateImportJob(jobId, patch) {
  if (!jobId) return;
  const current = importJobs.get(jobId) || {};
  importJobs.set(jobId, { ...current, ...patch, updatedAt: Date.now() });
}

async function saveImportImage(url, prefix, jobId = '', refererUrl = '') {
  const realUrl = unwrapProxyImageUrl(url);
  if (!realUrl || !/^https?:\/\//i.test(realUrl)) return '';
  const isMd = /mangadex\.org/i.test(realUrl);
  const referer = inferImageReferer(realUrl, refererUrl);
  const response = await fetch(realUrl, {
    headers: {
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      'User-Agent': isMd ? MANGADEX_UA : BROWSER_UA,
      ...(referer ? { Referer: referer } : {})
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(18_000)
  });
  if (!response.ok) throw new Error(`Không tải được ảnh HTTP ${response.status}`);
  const contentType = (response.headers.get('content-type') || 'image/jpeg').toLowerCase();
  const looksLikeImageExt = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(realUrl);
  if (!contentType.startsWith('image/') && !(contentType.includes('octet-stream') && looksLikeImageExt)) {
    throw new Error('Nguồn không trả dữ liệu ảnh hợp lệ');
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1200 && !prefix.startsWith('cover')) {
    throw new Error('Ảnh kích thước quá nhỏ (pixel ẩn/quảng cáo)');
  }
  const ext =
    contentType.includes('png') || /\.png(\?|$)/i.test(realUrl)
      ? '.png'
      : contentType.includes('webp') || /\.webp(\?|$)/i.test(realUrl)
      ? '.webp'
      : contentType.includes('gif') || /\.gif(\?|$)/i.test(realUrl)
      ? '.gif'
      : '.jpg';
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const filePath = path.join(UPLOADS_DIR, fileName);
  await fs.promises.writeFile(filePath, bytes);
  if (jobId) {
    const current = importJobs.get(jobId) || {};
    const prevPreviews = Array.isArray(current.previewImages) ? current.previewImages : [];
    const nextPreviews = prevPreviews.length < 8 ? [...prevPreviews, `/uploads/${fileName}`] : prevPreviews;
    updateImportJob(jobId, {
      downloadedBytes: (current.downloadedBytes || 0) + bytes.length,
      downloadedFiles: (current.downloadedFiles || 0) + 1,
      previewImages: nextPreviews
    });
  }
  return fileName;
}

async function fetchOTruyen(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) TEMV-Comic-Importer/1.0'
    },
    signal: AbortSignal.timeout(20_000)
  });
  if (!response.ok) {
    throw new Error(`Nguồn truyện phản hồi HTTP ${response.status}`);
  }
  return response.json();
}

function resolveOTruyenCover(thumbUrl) {
  if (!thumbUrl) return '';
  if (/^https?:\/\//i.test(thumbUrl)) return thumbUrl;
  return `${OTRUYEN_CDN}/uploads/comics/${thumbUrl}`;
}

// File upload endpoints (single + multi-page comic upload) — returns relative /uploads/... so it works on localhost, LAN & HTTPS hosting
app.post('/api/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Không tìm thấy tệp tải lên.' });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, filename: req.file.filename });
});

app.post('/api/upload-multiple', requireAuth, upload.array('files', 50), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Không có trang ảnh nào được chọn.' });
  }
  const urls = req.files.map((f) => `/uploads/${f.filename}`);
  res.json({ urls });
});

// ==================== AUTH (100% TÀI KHOẢN THẬT — ĐĂNG NHẬP BẰNG GMAIL / SĐT / USERNAME) ====================
function findUserByIdentifier(users, rawIdentifier) {
  const idf = String(rawIdentifier || '').trim().toLowerCase();
  if (!idf) return null;
  const digitsOnly = idf.replace(/\s+/g, '');
  return (users || []).find((u) => {
    const uname = String(u.username || '').trim().toLowerCase();
    const uemail = String(u.email || '').trim().toLowerCase();
    const uphone = String(u.phone || '').trim();
    return uname === idf || (uemail && uemail === idf) || (uphone && uphone === digitsOnly);
  });
}

app.post('/api/auth/register', (req, res) => {
  const { username, password, displayName, email, phone, avatar } = req.body || {};
  const gender = String(req.body?.gender || 'male').trim().toLowerCase();
  if (!['male', 'female'].includes(gender)) {
    return res.status(400).json({ error: 'Giới tính nhân vật không hợp lệ.' });
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim().replace(/\s+/g, '');
  const cleanUsername = String(username || cleanEmail).trim().toLowerCase();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Vui lòng nhập địa chỉ Email (Gmail) hợp lệ!' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu tối thiểu 6 ký tự.' });
  }
  if (cleanUsername.length < 3) {
    return res.status(400).json({ error: 'Tên tài khoản tối thiểu 3 ký tự.' });
  }

  const otpTarget = cleanPhone || cleanEmail;
  const otpCheck = verifyOtpOrFail(otpTarget, req.body?.otpCode);
  if (!otpCheck.ok) {
    return res.status(400).json({ error: otpCheck.error });
  }

  const db = loadDb();
  if (db.users.some((u) => String(u.email || '').toLowerCase() === cleanEmail)) {
    return res.status(400).json({ error: 'Địa chỉ Email này đã được đăng ký!' });
  }
  if (cleanPhone && db.users.some((u) => String(u.phone || '') === cleanPhone)) {
    return res.status(400).json({ error: 'Số điện thoại này đã được đăng ký!' });
  }
  if (db.users.some((u) => String(u.username || '').toLowerCase() === cleanUsername)) {
    return res.status(400).json({ error: 'Tên đăng nhập này đã tồn tại!' });
  }

  const newUser = {
    id: `user_${Date.now()}`,
    username: cleanUsername,
    displayName: displayName?.trim() || cleanEmail.split('@')[0],
    email: cleanEmail,
    phone: cleanPhone,
    passwordHash: hashPassword(password),
    role: 'user',
    avatar: avatar || db.avatarPresets[0],
    balance: 0,
    vipTier: 'none',
    vipExpiresAt: null,
    realmId: 0,
    realmProgressVersion: 1,
    realmSubrealmIndex: 0,
    exp: 0,
    gender,
    defeatedBossIds: [],
    items: { linhThach: 20, danDuoc: 1, doKiepPhu: 0 },
    ownedSkins: ['skin_default'],
    equippedSkin: 'skin_default',
    unlockedMovies: [],
    questCounts: { read: 0, watch: 0, meditate: 0, boss: 0 },
    claimedQuests: [],
    readHistory: [],
    watchHistory: [],
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: newUser.id,
    title: '🎉 Chào Mừng Thành Viên Mới!',
    message: 'Tài khoản chính thức của bạn đã được kích hoạt trên TEMV. Chúc bạn đọc truyện, xem phim & tu luyện vui vẻ!',
    type: 'game',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();

  const token = signToken({ userId: newUser.id, role: newUser.role });
  res.json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const { username, identifier, password, otpCode } = req.body || {};
  const loginKey = String(identifier || username || '').trim();
  const db = loadDb();
  const user = findUserByIdentifier(db.users, loginKey);
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Sai Email / Số điện thoại hoặc mật khẩu!' });
  }
  // Bắt buộc xác thực mã OTP gửi về máy trước khi vào tài khoản
  const otpCheck = verifyOtpOrFail(loginKey, otpCode);
  if (!otpCheck.ok) {
    // Thử kiểm tra thêm theo email hoặc SĐT gắn trên tài khoản
    const altCheck = (user.email && verifyOtpOrFail(user.email, otpCode).ok)
      || (user.phone && verifyOtpOrFail(user.phone, otpCode).ok);
    if (!altCheck) {
      return res.status(400).json({ error: otpCheck.error });
    }
  }
  const token = signToken({ userId: user.id, role: user.role });
  res.json({ token, user: sanitizeUser(user) });
});

// Quên mật khẩu: Xác thực OTP gửi về Gmail và đặt mật khẩu mới
app.post('/api/auth/reset-password', (req, res) => {
  const { email = '', identifier = '', otpCode = '', newPassword = '' } = req.body || {};
  const loginKey = String(email || identifier || '').trim().toLowerCase();
  if (!loginKey) return res.status(400).json({ error: 'Vui lòng nhập địa chỉ Gmail tài khoản!' });
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có tối thiểu 6 ký tự!' });
  }

  const db = loadDb();
  const user = findUserByIdentifier(db.users, loginKey);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản nào khớp với Gmail này!' });

  const otpOk = verifyOtpOrFail(loginKey, otpCode).ok
    || (user.email && verifyOtpOrFail(user.email, otpCode).ok);
  if (!otpOk) {
    return res.status(400).json({ error: 'Mã xác thực OTP không đúng hoặc đã hết hạn! Vui lòng bấm "Gửi Mã Về Gmail".' });
  }

  user.passwordHash = hashPassword(String(newPassword));
  saveDb();
  res.json({ ok: true, message: '✅ Đặt lại mật khẩu mới thành công! Bạn có thể đăng nhập ngay bây giờ.' });
});

app.post('/api/admin/login', (req, res) => {
  const { username, identifier, password } = req.body || {};
  const db = loadDb();
  const user = findUserByIdentifier(db.users, identifier || username);
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Thông tin đăng nhập Admin không chính xác!' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Tài khoản này không có quyền truy cập Web Admin độc lập!' });
  }
  const token = signToken({ userId: user.id, role: 'admin' });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const { displayName, avatar, coverImage, email, phone, bio, bgmName, bgmUrl, bgmArtist, bgmCover, sectName, titleBanner, gender } = req.body || {};
  let normalizedGender;
  if (gender !== undefined) {
    normalizedGender = String(gender).trim().toLowerCase();
    if (!['male', 'female'].includes(normalizedGender)) {
      return res.status(400).json({ error: 'Giới tính không hợp lệ.' });
    }
  }
  if (displayName !== undefined) req.user.displayName = String(displayName).trim();
  if (normalizedGender) req.user.gender = normalizedGender;
  if (avatar !== undefined) req.user.avatar = avatar;
  if (coverImage !== undefined) req.user.coverImage = String(coverImage || '').trim();
  if (email !== undefined && email.trim()) req.user.email = email.trim().toLowerCase();
  if (phone !== undefined) req.user.phone = String(phone).trim();
  if (bio !== undefined) req.user.bio = bio;
  if (bgmName !== undefined) req.user.bgmName = bgmName;
  if (bgmUrl !== undefined) req.user.bgmUrl = String(bgmUrl || '').trim();
  if (bgmArtist !== undefined) req.user.bgmArtist = String(bgmArtist || '').trim();
  if (bgmCover !== undefined) req.user.bgmCover = String(bgmCover || '').trim();
  if (sectName !== undefined) req.user.sectName = sectName;
  if (titleBanner !== undefined) req.user.titleBanner = titleBanner;
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: 'Cập nhật hồ sơ đạo hữu thành công!' });
});

// Xem trang cá nhân công khai của bất kỳ đạo hữu nào
app.get('/api/users/:id/public', optionalAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const target = (db.users || []).find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy trang cá nhân đạo hữu này.' });

  const safe = sanitizeUser(target);
  const me = req.user ? db.users.find((u) => u.id === req.user.id) : null;
  const isFriend = Boolean(me && Array.isArray(me.friends) && me.friends.includes(target.id));
  const friendRequestPending = Boolean(
    me &&
      (db.friendRequests || []).some(
        (r) =>
          r.status === 'pending' &&
          ((r.fromUserId === me.id && r.toUserId === target.id) ||
            (r.fromUserId === target.id && r.toUserId === me.id))
      )
  );
  const isFollowing = Boolean(me && Array.isArray(me.followingIds) && me.followingIds.includes(target.id));

  const friendsList = (Array.isArray(target.friends) ? target.friends : [])
    .map((fid) => (db.users || []).find((u) => u.id === fid))
    .filter(Boolean)
    .map((f) => {
      const sf = sanitizeUser(f);
      return {
        id: sf.id,
        displayName: sf.displayName,
        avatar: sf.avatar,
        verified: sf.verified,
        isOnline: sf.isOnline,
        realmName: sf.realm?.name || 'Ngưng Khí Kỳ',
        realmColor: sf.realm?.color || '#38bdf8'
      };
    });

  res.json({
    profile: {
      id: safe.id,
      displayName: safe.displayName,
      avatar: safe.avatar,
      coverImage: normalizePublicUrl(safe.coverImage || '') || '',
      verified: safe.verified,
      isOnline: safe.isOnline,
      lastActiveAt: safe.lastActiveAt,
      role: safe.role,
      realm: safe.realm,
      combatPower: safe.combatPower,
      bio: safe.bio || '',
      sectName: safe.sectName || '',
      titleBanner: safe.titleBanner || '',
      bgmName: safe.bgmName || '',
      bgmUrl: safe.bgmUrl || '',
      bgmArtist: safe.bgmArtist || '',
      bgmCover: safe.bgmCover || '',
      followers: Number(safe.followers) || 0,
      following: Number(safe.following) || 0,
      linhThach: Number(safe.items?.linhThach) || 0,
      posts: (safe.posts || []).slice(0, 30),
      friendsList,
      createdAt: safe.createdAt,
      isFriend,
      friendRequestPending,
      isFollowing
    }
  });
});

// Theo dõi / Bỏ theo dõi đạo hữu
app.post('/api/users/:id/follow', requireAuth, (req, res) => {
  const db = loadDb();
  const target = (db.users || []).find((u) => u.id === req.params.id);
  const me = (db.users || []).find((u) => u.id === req.user.id);
  if (!target || !me) return res.status(404).json({ error: 'Không tìm thấy đạo hữu.' });
  if (target.id === me.id) return res.status(400).json({ error: 'Không thể tự theo dõi chính mình!' });

  me.followingIds = Array.isArray(me.followingIds) ? me.followingIds : [];
  const exists = me.followingIds.includes(target.id);
  if (exists) {
    me.followingIds = me.followingIds.filter((id) => id !== target.id);
    me.following = Math.max(0, (Number(me.following) || 1) - 1);
    target.followers = Math.max(0, (Number(target.followers) || 1) - 1);
  } else {
    me.followingIds.push(target.id);
    me.following = (Number(me.following) || 0) + 1;
    target.followers = (Number(target.followers) || 0) + 1;
  }
  saveDb();
  res.json({
    isFollowing: !exists,
    followers: target.followers,
    message: !exists ? `Đã theo dõi ${target.displayName}!` : `Đã bỏ theo dõi ${target.displayName}.`
  });
});

// Chuyển Linh Thạch cho nhau (từ trang cá nhân hoặc trực tiếp trong khung Chat!)
app.post('/api/social/transfer-linhthach', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const targetUserId = String(req.body?.targetUserId || '').trim();
  const amount = Math.floor(Number(req.body?.amount) || 0);
  const note = String(req.body?.note || '').trim().slice(0, 150);

  if (!targetUserId || targetUserId === req.user.id) {
    return res.status(400).json({ error: 'Người nhận không hợp lệ!' });
  }
  if (!Number.isFinite(amount) || amount < 1) {
    return res.status(400).json({ error: 'Số Linh Thạch chuyển tối thiểu là 1!' });
  }

  const sender = db.users.find((u) => u.id === req.user.id);
  const receiver = db.users.find((u) => u.id === targetUserId);
  if (!sender || !receiver) return res.status(404).json({ error: 'Không tìm thấy tài khoản nhận Linh Thạch.' });

  sender.items = sender.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  receiver.items = receiver.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  if ((Number(sender.items.linhThach) || 0) < amount) {
    return res.status(400).json({
      error: `Bạn chỉ có ${(Number(sender.items.linhThach) || 0).toLocaleString('vi-VN')} Linh Thạch, không đủ để chuyển ${amount.toLocaleString('vi-VN')} Linh Thạch!`
    });
  }

  sender.items.linhThach -= amount;
  receiver.items.linhThach = (Number(receiver.items.linhThach) || 0) + amount;

  // Tự động gửi phiếu chuyển Linh Thạch vào hộp thư nhắn riêng 1-1
  const giftMsg = {
    id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    fromUserId: sender.id,
    fromName: sender.displayName,
    fromAvatar: normalizePublicUrl(sender.avatar) || '/assets/skins/standing_default.jpg',
    toUserId: receiver.id,
    kind: 'linhthach_transfer',
    transferAmount: amount,
    content: `💎 Đã chuyển tặng ${amount.toLocaleString('vi-VN')} Linh Thạch${note ? `: "${note}"` : '!'}`,
    createdAt: new Date().toISOString()
  };
  db.directMessages.push(giftMsg);

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: receiver.id,
    title: `💎 Nhận ${amount.toLocaleString('vi-VN')} Linh Thạch từ ${sender.displayName}!`,
    message: `${sender.displayName} vừa chuyển cho bạn ${amount.toLocaleString('vi-VN')} Linh Thạch${note ? ` với lời nhắn: "${note}"` : '.'}`,
    type: 'game',
    createdAt: new Date().toISOString(),
    readBy: []
  });

  saveDb();
  res.json({
    user: sanitizeUser(sender),
    dmMessage: giftMsg,
    message: `💎 Đã chuyển thành công ${amount.toLocaleString('vi-VN')} Linh Thạch cho ${receiver.displayName}!`
  });
});

// API Tìm Kiếm Âm Nhạc Thật Cho Trang Cá Nhân (iTunes Music API — Miễn Phí, Phát Thật .m4a!)
app.get('/api/music/search', async (req, res) => {
  const q = String(req.query?.q || 'nhạc cổ trang trung quốc').trim();
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=12&country=VN`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.json({ tracks: [] });
    const data = await r.json();
    const tracks = (data?.results || [])
      .filter((t) => t.previewUrl)
      .map((t) => ({
        id: String(t.trackId),
        name: t.trackName,
        artist: t.artistName,
        album: t.collectionName || '',
        cover: String(t.artworkUrl100 || '').replace('100x100', '300x300'),
        url: t.previewUrl
      }));
    res.json({ tracks });
  } catch (err) {
    res.status(502).json({ tracks: [], error: `Không tìm được nhạc lúc này: ${err.message}` });
  }
});

app.post('/api/user/posts', requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Nội dung bài viết không được để trống!' });
  }
  if (!req.user.posts) req.user.posts = [];
  const post = {
    id: `post_${Date.now()}`,
    content: content.trim(),
    createdAt: new Date().toISOString()
  };
  req.user.posts.unshift(post);
  saveDb();
  res.json({ user: sanitizeUser(req.user), post, message: 'Đã đăng bài viết lên trang cá nhân!' });
});

app.post('/api/user/bookmark', requireAuth, (req, res) => {
  const { itemId } = req.body;
  if (!itemId) return res.status(400).json({ error: 'Thiếu ID nội dung.' });
  if (!req.user.bookmarks) req.user.bookmarks = [];
  const exists = req.user.bookmarks.includes(itemId);
  if (exists) {
    req.user.bookmarks = req.user.bookmarks.filter((id) => id !== itemId);
  } else {
    req.user.bookmarks.unshift(itemId);
  }
  saveDb();
  res.json({
    user: sanitizeUser(req.user),
    bookmarked: !exists,
    message: !exists ? 'Đã thêm vào tủ Theo Dõi!' : 'Đã bỏ Theo Dõi.'
  });
});

// ==================== COMMENTS (HH3D GAMIFIED) ====================
app.get('/api/comments', (req, res) => {
  const db = loadDb();
  const { targetId } = req.query;
  if (!db.comments) db.comments = [];
  const list = targetId
    ? db.comments.filter((c) => c.targetId === targetId || c.targetId === 'global')
    : db.comments;
  res.json({ comments: list });
});

app.post('/api/comments', requireAuth, (req, res) => {
  const { targetId, episodeLabel, content, isSpoiler, sticker } = req.body;
  if ((!content || !content.trim()) && !sticker) {
    return res.status(400).json({ error: 'Vui lòng nhập nội dung bình luận hoặc chọn Sticker!' });
  }
  const db = loadDb();
  if (!db.comments) db.comments = [];

  const realmId = req.user.realmId || 0;
  const realm = REALMS[realmId] || REALMS[0];
  const vip = isUserVipActive(req.user);
  const isAdmin = req.user.role === 'admin';

  // Chỉ hiện thẻ Skin 2D khi người chơi thực sự mua thêm Skin ngoài skin_default (hoặc là Admin)
  const unlockedSkins = (req.user.ownedSkins || [])
    .filter((sid) => sid !== 'skin_default')
    .map((sid) => db.skins.find((s) => s.id === sid))
    .filter(Boolean)
    .map((s) => ({ name: s.name, image: s.standingImage || s.image }));

  const equippedObj = db.skins.find((s) => s.id === req.user.equippedSkin);

  const newCmt = {
    id: `cmt_${Date.now()}`,
    targetId: targetId || 'global',
    episodeLabel: episodeLabel || 'Mới nhất',
    userId: req.user.id,
    displayName: req.user.displayName,
    avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
    role: req.user.role,
    realmId,
    hasLeveledUp: realmId > 0, // Chỉ khi lên cấp ở game (realmId >= 1) mới mở khóa cấp độ cao!
    isHighTier: isAdmin || realmId >= 3 || vip,
    isVip: vip,
    verified: Boolean(req.user.verified || isAdmin), // Admin & người dùng được Admin cấp Tích Xanh!
    realmName: realm.name,
    realmColor: realm.color,
    titleBanner: realmId >= 2 || isAdmin ? req.user.titleBanner || null : null,
    sectName: realmId >= 1 || isAdmin ? req.user.sectName || null : null,
    phapTuong:
      (realmId >= 2 || isAdmin) && equippedObj && equippedObj.id !== 'skin_default'
        ? { name: equippedObj.name, image: equippedObj.standingImage || equippedObj.image }
        : null,
    collectibleSkins: unlockedSkins,
    content: (content || '').trim(),
    sticker: sticker || null,
    likes: 0,
    likedBy: [],
    isSpoiler: Boolean(isSpoiler),
    createdAt: new Date().toISOString(),
    replies: []
  };

  db.comments.unshift(newCmt);
  req.user.exp += 10;
  saveDb();
  res.json({ comment: newCmt, user: sanitizeUser(req.user), message: 'Đã gửi bình luận (+10 Tu Vi)!' });
});

app.post('/api/comments/:id/like', requireAuth, (req, res) => {
  const db = loadDb();
  const cmt = (db.comments || []).find((c) => c.id === req.params.id);
  if (!cmt) return res.status(404).json({ error: 'Không tìm thấy bình luận.' });
  if (!cmt.likedBy) cmt.likedBy = [];
  if (cmt.likedBy.includes(req.user.id)) {
    cmt.likedBy = cmt.likedBy.filter((uid) => uid !== req.user.id);
    cmt.likes = Math.max(0, (cmt.likes || 1) - 1);
  } else {
    cmt.likedBy.push(req.user.id);
    cmt.likes = (cmt.likes || 0) + 1;
  }
  saveDb();
  res.json({ comment: cmt });
});

app.post('/api/comments/:id/reply', requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: 'Nhập nội dung phản hồi!' });
  const db = loadDb();
  const cmt = (db.comments || []).find((c) => c.id === req.params.id);
  if (!cmt) return res.status(404).json({ error: 'Không tìm thấy bình luận.' });
  const realm = REALMS[req.user.realmId] || REALMS[0];
  if (!cmt.replies) cmt.replies = [];
  cmt.replies.push({
    id: `rep_${Date.now()}`,
    displayName: req.user.displayName,
    avatar: req.user.avatar,
    realmName: realm.name,
    realmColor: realm.color,
    content: content.trim(),
    createdAt: new Date().toISOString()
  });
  saveDb();
  res.json({ comment: cmt, message: 'Đã gửi phản hồi!' });
});

// ==================== WALLET, REAL QR & AUTO-VERIFIED BANK WEBHOOK ====================

function ensureWalletWebhookSecret() {
  if (process.env.WALLET_WEBHOOK_SECRET && process.env.WALLET_WEBHOOK_SECRET.length >= 16) {
    return process.env.WALLET_WEBHOOK_SECRET;
  }
  const generated = `temv_wh_${crypto.randomBytes(20).toString('hex')}`;
  process.env.WALLET_WEBHOOK_SECRET = generated;
  try {
    const envPath = path.join(__dirname, '.env');
    fs.appendFileSync(envPath, `\nWALLET_WEBHOOK_SECRET=${generated}\n`, 'utf8');
  } catch (_err) {
    // Keep in-memory secret if .env is read-only
  }
  return generated;
}
ensureWalletWebhookSecret();

function getSepayEncryptionKey() {
  const configured = String(process.env.SEPAY_CREDENTIALS_ENCRYPTION_KEY || '').trim();
  if (configured) {
    if (!/^[a-f0-9]{64}$/i.test(configured)) {
      throw new Error('SEPAY_CREDENTIALS_ENCRYPTION_KEY phải là chuỗi hex 64 ký tự.');
    }
    return Buffer.from(configured, 'hex');
  }

  const generated = crypto.randomBytes(32).toString('hex');
  const envPath = path.join(__dirname, '.env');
  try {
    fs.appendFileSync(envPath, `\nSEPAY_CREDENTIALS_ENCRYPTION_KEY=${generated}\n`, 'utf8');
  } catch (err) {
    throw new Error(`Không thể lưu khóa mã hóa thông tin SePay trên máy chủ: ${err.message}`);
  }
  process.env.SEPAY_CREDENTIALS_ENCRYPTION_KEY = generated;
  return Buffer.from(generated, 'hex');
}

function encryptSepaySecret(secretKey) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getSepayEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secretKey, 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('hex'),
    authTag: cipher.getAuthTag().toString('hex'),
    ciphertext: ciphertext.toString('hex')
  };
}

function decryptSepaySecret(encrypted) {
  if (!encrypted?.iv || !encrypted?.authTag || !encrypted?.ciphertext) return '';
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getSepayEncryptionKey(),
    Buffer.from(encrypted.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(encrypted.authTag, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, 'hex')),
    decipher.final()
  ]).toString('utf8');
}

function getSepayCredentials(paymentConfig = {}) {
  const secretKey = decryptSepaySecret(paymentConfig.sepaySecretEncrypted);
  if (!paymentConfig.sepayMerchantId || !secretKey) return null;
  return {
    merchantId: paymentConfig.sepayMerchantId,
    secretKey,
    environment: paymentConfig.sepayEnvironment === 'production' ? 'production' : 'sandbox'
  };
}

function getPublicPaymentConfig(paymentConfig = {}) {
  const {
    sepaySecretEncrypted: _sepaySecretEncrypted,
    sepayMerchantId: _sepayMerchantId,
    sepayEnvironment: _sepayEnvironment,
    ...publicConfig
  } = paymentConfig;
  return publicConfig;
}

function getSePayCheckoutBaseUrl(environment) {
  return environment === 'production' ? 'https://pay.sepay.vn' : 'https://pay-sandbox.sepay.vn';
}

function createSepayCheckoutFields(order, user, credentials) {
  const publicDomain = String(
    process.env.TEMV_PUBLIC_DOMAIN || 'https://temvtruyenhh3d.pages.dev'
  ).trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^/]+$/i.test(publicDomain)) {
    throw new Error('TEMV_PUBLIC_DOMAIN cần là domain HTTPS công khai để SePay chuyển khách về sau thanh toán.');
  }
  const returnUrl = `${publicDomain}/vip?sepay_order=${encodeURIComponent(order.orderCode)}`;
  const fields = {
    order_amount: String(order.amount),
    merchant: credentials.merchantId,
    currency: 'VND',
    operation: 'PURCHASE',
    order_description: `Nap vi TEMV ${order.orderCode}`,
    order_invoice_number: order.orderCode,
    payment_method: 'BANK_TRANSFER',
    customer_id: String(user.id),
    success_url: returnUrl,
    error_url: returnUrl,
    cancel_url: returnUrl,
    lang: 'vi'
  };
  const signedFields = [
    'order_amount',
    'merchant',
    'currency',
    'operation',
    'order_description',
    'order_invoice_number',
    'customer_id',
    'payment_method',
    'success_url',
    'error_url',
    'cancel_url'
  ];
  const signedText = signedFields
    .filter((name) => fields[name] !== '' && fields[name] !== '0')
    .map((name) => `${name}=${fields[name]}`)
    .join(',');
  fields.signature = crypto
    .createHmac('sha256', credentials.secretKey)
    .update(signedText)
    .digest('base64');
  return fields;
}

async function verifySepayCheckoutOrder(order, credentials) {
  const apiBase = credentials.environment === 'production'
    ? 'https://pgapi.sepay.vn'
    : 'https://pgapi-sandbox.sepay.vn';
  const response = await fetch(
    `${apiBase}/v1/order/detail/${encodeURIComponent(order.orderCode)}`,
    {
      headers: {
        Authorization: `Basic ${Buffer.from(`${credentials.merchantId}:${credentials.secretKey}`).toString('base64')}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(15000)
    }
  );
  if (!response.ok) {
    throw new Error(`SePay trả về HTTP ${response.status} khi kiểm tra trạng thái đơn.`);
  }
  const payload = await response.json();
  const sepayOrder = payload?.data?.order || payload?.data || payload?.order || payload;
  const invoice = String(
    sepayOrder.order_invoice_number || sepayOrder.invoice_number || sepayOrder.invoiceNumber || ''
  );
  const status = String(sepayOrder.order_status || sepayOrder.status || '').toUpperCase();
  const amount = Number(
    sepayOrder.order_amount ?? sepayOrder.amount ?? sepayOrder.captured_amount ?? sepayOrder.capturedAmount
  );
  return {
    paid: invoice === order.orderCode && status === 'CAPTURED' && amount === order.amount,
    invoice,
    status,
    amount
  };
}

async function testSepayConnection(credentials) {
  const apiBase = credentials.environment === 'production'
    ? 'https://pgapi.sepay.vn'
    : 'https://pgapi-sandbox.sepay.vn';
  const response = await fetch(`${apiBase}/v1/order?per_page=1`, {
    headers: {
      Authorization: `Basic ${Buffer.from(`${credentials.merchantId}:${credentials.secretKey}`).toString('base64')}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
    throw new Error(`SePay trả về HTTP ${response.status}. Kiểm tra Merchant ID, Secret Key và môi trường.`);
  }
  await response.json();
  return true;
}

function verifyWebhookSecretConstantTime(providedRaw, expectedRaw) {
  if (!providedRaw || !expectedRaw) return false;
  const d1 = crypto.createHash('sha256').update(String(providedRaw).trim()).digest();
  const d2 = crypto.createHash('sha256').update(String(expectedRaw).trim()).digest();
  return crypto.timingSafeEqual(d1, d2);
}

function extractIncomingWebhookSecret(req) {
  const direct = req.get('x-webhook-secret') || req.get('secure-token') || '';
  if (direct) return String(direct).trim();
  const auth = String(req.get('authorization') || '').trim();
  // SePay sends "Apikey <SECRET>", standard webhooks send "Bearer <SECRET>"
  const m = auth.match(/^(?:Apikey|Bearer|Token)\s+(.+)$/i);
  if (m) return m[1].trim();
  return String(req.query?.secret || '').trim();
}

function generateUniqueOrderCode(db) {
  const existing = new Set((db.transactions || []).map((t) => t.orderCode).filter(Boolean));
  for (let i = 0; i < 20; i++) {
    const digits = String(crypto.randomInt(100000, 999999));
    const code = `TEMV${digits}`;
    if (!existing.has(code)) return code;
  }
  return `TEMV${Date.now().toString().slice(-6)}`;
}

function activateVipPlanForUser(user, plan) {
  user.vipTier = plan.tier;
  const baseDate = isUserVipActive(user) ? new Date(user.vipExpiresAt) : new Date();
  user.vipExpiresAt = new Date(baseDate.getTime() + plan.days * 24 * 3600 * 1000).toISOString();
  user.items = user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  if (plan.bonusItems) {
    user.items.danDuoc = (user.items.danDuoc || 0) + (plan.bonusItems.danDuoc || 0);
    user.items.doKiepPhu = (user.items.doKiepPhu || 0) + (plan.bonusItems.doKiepPhu || 0);
  }
  user.ownedSkins = user.ownedSkins || ['skin_default'];
  if (plan.freeSkinId && !user.ownedSkins.includes(plan.freeSkinId)) {
    user.ownedSkins.push(plan.freeSkinId);
  }
}

function fulfillVerifiedOrder(db, tx, user, actualMoney, providerLabel = 'Bank Auto Webhook', eventId = '', realCinemaBookingCode = '') {
  const money = Math.round(Number(actualMoney) || 0);
  user.items = user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  let summaryTitle = '💎 Nạp Tiền Thành Công!';
  let summaryMsg = '';

  if (tx && tx.orderType === 'vip_direct' && tx.planId) {
    const plan = (db.vipPlans || []).find((p) => p.id === tx.planId);
    if (plan && money >= plan.price) {
      activateVipPlanForUser(user, plan);
      const leftover = money - plan.price;
      const linhThachBonus = Math.floor(money / 1000);
      user.items.linhThach = (user.items.linhThach || 0) + linhThachBonus;
      if (leftover > 0) {
        user.balance = (user.balance || 0) + leftover;
      }
      summaryTitle = `👑 Thanh Toán & Kích Hoạt ${plan.name} Thành Công!`;
      summaryMsg = `Đã xác nhận chuyển khoản ${money.toLocaleString('vi-VN')}đ (Mã đơn ${tx.orderCode}). Đã mở khóa ngay ${plan.badge} + tặng ${linhThachBonus} Linh Thạch${leftover > 0 ? ` và cộng ${leftover.toLocaleString('vi-VN')}đ tiền dư vào ví` : ''}!`;
    } else {
      // Transferred less than VIP plan price -> safely credit actual money to wallet balance so nothing is lost and no underpaid VIP is unlocked
      user.balance = (user.balance || 0) + money;
      const linhThachGain = Math.floor(money / 1000);
      user.items.linhThach = (user.items.linhThach || 0) + linhThachGain;
      summaryTitle = '💎 Đã Nhận Chuyển Khoản Vào Ví!';
      summaryMsg = `Hệ thống nhận được ${money.toLocaleString('vi-VN')}đ (nhỏ hơn mệnh giá gói VIP nên đã cộng toàn bộ vào Số Dư Ví + ${linhThachGain} Linh Thạch).`;
    }
  } else if (tx && tx.orderType === 'cinema_ticket' && tx.ticketId) {
    db.cinemaTickets = Array.isArray(db.cinemaTickets) ? db.cinemaTickets : [];
    const ticket = db.cinemaTickets.find((t) => t.id === tx.ticketId);
    if (ticket) {
      ticket.status = 'confirmed';
      ticket.eTicketCode = realCinemaBookingCode || ticket.eTicketCode || `VE-${crypto.randomInt(100000, 999999)}`;
      ticket.isRealPartnerCode = Boolean(realCinemaBookingCode);
      ticket.qrTicketUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(`TEMV-TICKET|${ticket.eTicketCode}|${ticket.movieTitle}|${ticket.cinema}|${ticket.showDate} ${ticket.showtime}|${(ticket.seats || []).join(',')}`)}`;
      ticket.confirmedAt = new Date().toISOString();
    }
    summaryTitle = '🎟️ Xuất Vé Xem Phim Thành Công!';
    summaryMsg = ticket
      ? `Admin đã xác nhận thanh toán ${money.toLocaleString('vi-VN')}đ và xuất vé thật! Mã vé vào rạp: ${ticket.eTicketCode} (${ticket.movieTitle} • ${ticket.cinema} • ${ticket.showtime} • Ghế ${ticket.seats.join(', ')}).`
      : `Đã xác nhận thanh toán vé xem phim ${money.toLocaleString('vi-VN')}đ!`;
  } else {
    user.balance = (user.balance || 0) + money;
    const linhThachGain = Math.floor(money / 1000);
    user.items.linhThach = (user.items.linhThach || 0) + linhThachGain;
    summaryMsg = `Đã xác nhận chuyển khoản thực tế ${money.toLocaleString('vi-VN')}đ và cộng +${linhThachGain} Linh Thạch vào tài khoản của bạn!`;
  }

  if (tx) {
    tx.status = 'completed';
    tx.paidAmount = money;
    tx.verifiedVia = providerLabel;
    tx.completedAt = new Date().toISOString();
    if (eventId) tx.providerEventId = eventId;
  } else {
    db.transactions.unshift({
      id: `tx_${Date.now()}`,
      orderCode: '',
      orderType: 'topup',
      userId: user.id,
      username: user.username,
      type: 'topup',
      amount: money,
      paidAmount: money,
      method: providerLabel,
      status: 'completed',
      verifiedVia: providerLabel,
      providerEventId: eventId || null,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    });
  }

  db.notifications.unshift({
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    title: summaryTitle,
    message: summaryMsg,
    type: 'vip',
    createdAt: new Date().toISOString(),
    readBy: []
  });
}

function parsePaymentEventsFromWebhookBody(body = {}) {
  // 1. Casso.vn array format: { error: 0, data: [{ id, tid, description, amount }] }
  if (Array.isArray(body.data)) {
    return body.data
      .map((item) => ({
        eventId: String(item.tid || item.id || item.reference || '').trim(),
        memo: String(item.description || item.content || ''),
        money: Number(item.amount || item.transferAmount || 0),
        isIncoming: Number(item.amount || 0) > 0,
        provider: 'Casso Bank Webhook'
      }))
      .filter((e) => e.isIncoming && e.money >= 1000);
  }

  // 2. Push Notification / SMS Auto-Forwarder from Owner's Phone (MoMo & Banking Apps!)
  const rawNotif = String(body.notificationText || body.smsText || body.rawMessage || '').trim();
  if (rawNotif && !body.transferAmount && !body.amount) {
    const lower = rawNotif.toLowerCase();
    // Reject outgoing payment notifications so owner paying someone else never triggers a credit
    if (/(?:bạn vừa chuyển|chuyển tiền thành công tới|thanh toán thành công|-\s*\d[\d.,]*\s*(?:đ|vnd|vnđ)|ps:\s*-\d)/i.test(lower)) {
      return [];
    }
    const isPositive = /(?:nhận được|cộng|\+\s*\d|ps:\s*\+\d|biến động số dư.*\+)/i.test(rawNotif);
    if (!isPositive) return [];
    const amtMatch =
      rawNotif.match(/(?:nhận được|\+|ps:\s*\+)\s*([\d.,]+)\s*(?:đ|d|vnd|vnđ)\b/i) ||
      rawNotif.match(/số tiền[:\s]+([\d.,]+)\s*(?:đ|d|vnd|vnđ)/i);
    const parsedMoney = amtMatch ? Number(amtMatch[1].replace(/[.,]/g, '')) : 0;
    if (!parsedMoney || parsedMoney < 1000) return [];
    const autoEventId =
      String(body.id || body.eventId || '').trim() ||
      `notif_${crypto.createHash('sha1').update(`${rawNotif.slice(0, 160)}_${Math.floor(Date.now() / 60000)}`).digest('hex').slice(0, 16)}`;
    return [
      {
        eventId: autoEventId,
        memo: rawNotif,
        money: parsedMoney,
        isIncoming: true,
        provider: 'MoMo / Bank Notification Auto-Sync'
      }
    ];
  }

  // 3. SePay.vn / PayOS / Standard JSON format
  if (body.transferType && String(body.transferType).toLowerCase() !== 'in') {
    return [];
  }
  const memo = String(body.content || body.description || body.addInfo || body.orderCode || '');
  const money = Number(body.transferAmount || body.amount || 0);
  const eventId = String(body.id || body.transactionId || body.referenceCode || body.orderCode || '').trim();
  if (!Number.isFinite(money) || money < 1000) return [];
  return [
    {
      eventId,
      memo,
      money,
      isIncoming: true,
      provider: body.gateway ? `SePay (${body.gateway})` : 'VietQR Bank Webhook'
    }
  ];
}

app.get('/api/vip/plans', (_req, res) => {
  const db = loadDb();
  res.json({
    plans: db.vipPlans,
    paymentConfig: getPublicPaymentConfig(db.paymentConfig || {
      qrImageUrl: '/assets/owner-qr.jpg',
      bankId: '971025',
      bankName: 'VietQR Đa Năng (MoMo / Liên Ngân Hàng 24/7)',
      accountNo: '0335823036',
      accountName: 'TUU TRAN TUAN'
    })
  });
});

app.get('/api/payment/qr-image', (_req, res) => {
  const db = loadDb();
  const fileName = String(db.paymentConfig?.qrImageFile || '');
  if (!/^payment-qr-[a-zA-Z0-9-]+\.(?:png|jpe?g|webp)$/i.test(fileName)) {
    return res.status(404).json({ error: 'Chưa có ảnh QR tùy chỉnh.' });
  }
  const filePath = path.join(UPLOADS_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Không tìm thấy ảnh QR đã tải lên.' });
  }
  res.set('Cache-Control', 'no-store');
  return res.sendFile(filePath);
});

// Webhook nhận xác nhận chuyển khoản THẬT tự động từ Ngân Hàng (SePay / Casso) & Thông báo MoMo/Bank
app.post('/api/wallet/webhook', (req, res) => {
  const expectedSecret = ensureWalletWebhookSecret();
  const receivedSecret = extractIncomingWebhookSecret(req);

  if (!verifyWebhookSecretConstantTime(receivedSecret, expectedSecret)) {
    return res.status(401).json({ error: 'Webhook nạp tiền không hợp lệ (Sai khóa xác thực).' });
  }

  const events = parsePaymentEventsFromWebhookBody(req.body || {});
  if (!events.length) {
    return res.json({ success: true, matched: 0, message: 'Không có biến động tiền vào cần xử lý.' });
  }

  const db = loadDb();
  db.processedPaymentEvents = Array.isArray(db.processedPaymentEvents) ? db.processedPaymentEvents : [];
  let matchedCount = 0;
  const processedSummaries = [];

  for (const ev of events) {
    if (ev.eventId && db.processedPaymentEvents.includes(ev.eventId)) {
      continue;
    }

    // Only a unique order code can safely identify which pending order to fulfill.
    const codeMatch = ev.memo.match(/TEMV(\d{6})\b/i);
    if (!codeMatch) continue;
    const fullCode = `TEMV${codeMatch[1]}`.toUpperCase();
    const targetTx = (db.transactions || []).find(
      (tx) => tx.orderCode === fullCode && tx.status === 'pending' && tx.amount === ev.money
    );
    if (!targetTx) continue;
    const targetUser = db.users.find((u) => u.id === targetTx.userId);
    if (!targetUser) continue;

    // Lưu thông tin biến động ngân hàng và CHỜ Admin xác nhận mới hoàn thành đơn (trừ khi bật AUTO_WEBHOOK_APPROVE=true)
    if (process.env.AUTO_WEBHOOK_APPROVE === 'true') {
      fulfillVerifiedOrder(db, targetTx, targetUser, ev.money, ev.provider, ev.eventId);
    } else {
      targetTx.webhookNotified = true;
      targetTx.webhookAmount = ev.money;
      targetTx.webhookProvider = ev.provider;
      targetTx.bankReferenceCode = targetTx.bankReferenceCode || ev.eventId || '';
      targetTx.webhookNotifiedAt = new Date().toISOString();
    }
    if (ev.eventId) db.processedPaymentEvents.push(ev.eventId);
    matchedCount += 1;
    processedSummaries.push({
      username: targetUser.username,
      orderCode: targetTx?.orderCode || null,
      credited: process.env.AUTO_WEBHOOK_APPROVE === 'true' ? ev.money : 0,
      status: targetTx.status
    });
  }

  if (matchedCount > 0) saveDb();
  res.json({ success: true, matched: matchedCount, orders: processedSummaries });
});

app.post('/api/wallet/sepay/ipn', async (req, res) => {
  const body = req.body || {};
  const payloads = [body, body.data, body.order, body.payment].filter(
    (value) => value && typeof value === 'object' && !Array.isArray(value)
  );
  const invoice = payloads
    .map((payload) =>
      String(
        payload.order_invoice_number ||
        payload.invoice_number ||
        payload.invoiceNumber ||
        payload.invoice ||
        payload.orderCode ||
        payload.order_code ||
        ''
      ).trim()
    )
    .find((value) => /^TEMV\d{6}$/i.test(value));
  if (!invoice) return res.json({ success: true, matched: false });

  const db = loadDb();
  const order = (db.transactions || []).find(
    (tx) =>
      tx.orderCode === invoice.toUpperCase() &&
      tx.method === 'SePay Checkout' &&
      tx.status === 'pending'
  );
  if (!order) return res.json({ success: true, matched: false });

  let credentials;
  try {
    credentials = getSepayCredentials(db.paymentConfig || {});
  } catch (err) {
    console.error('Unable to load SePay IPN verification credentials:', err.message);
    return res.status(503).json({ error: 'SePay IPN chưa thể xác minh cấu hình thanh toán.' });
  }
  if (!credentials) return res.status(503).json({ error: 'SePay IPN chưa được cấu hình.' });

  try {
    const verified = await verifySepayCheckoutOrder(order, credentials);
    order.sepayStatus = verified.status || 'UNKNOWN';
    if (!verified.paid) {
      saveDb();
      return res.json({ success: true, paid: false });
    }

    if (order.status === 'pending') {
      const targetUser = db.users.find((u) => u.id === order.userId);
      if (!targetUser) return res.status(404).json({ error: 'Không tìm thấy tài khoản của đơn thanh toán.' });
      fulfillVerifiedOrder(db, order, targetUser, verified.amount, 'SePay Payment Gateway', order.orderCode);
    }
    saveDb();
    return res.json({ success: true, paid: true });
  } catch (err) {
    console.error(`SePay IPN verification failed for ${order.orderCode}:`, err.message);
    return res.status(502).json({ error: 'Chưa thể xác minh IPN với SePay; vui lòng gửi lại thông báo.' });
  }
});

// Tạo đơn Nạp Tiền hoặc đơn Thanh Toán Chuyển Khoản Trực Tiếp Gói VIP (BẮT BUỘC chờ tiền về mới hoàn thành!)
function createStrictTransferOrder(req, res) {
  const { amount, method, orderType = 'topup', planId = '' } = req.body || {};
  const db = loadDb();
  const sepayCredentials = getSepayCredentials(db.paymentConfig || {});

  let finalAmount = Number(amount);
  let targetPlan = null;
  if (orderType === 'vip_direct') {
    targetPlan = (db.vipPlans || []).find((p) => p.id === planId);
    if (!targetPlan) return res.status(404).json({ error: 'Gói VIP không tồn tại!' });
    finalAmount = targetPlan.price;
  }

  if (!Number.isFinite(finalAmount) || finalAmount < 10000) {
    return res.status(400).json({ error: 'Số tiền thanh toán tối thiểu là 10.000đ.' });
  }

  // Reuse an active recent pending order (< 20 mins old) with exact same user, type, amount & plan so user doesn't spam duplicates
  const twentyMinsAgo = Date.now() - 20 * 60 * 1000;
  let existingOrder = (db.transactions || []).find(
    (tx) =>
      tx.userId === req.user.id &&
      tx.status === 'pending' &&
      tx.orderType === orderType &&
      tx.amount === finalAmount &&
      (tx.planId || '') === (targetPlan?.id || '') &&
      tx.orderCode &&
      new Date(tx.createdAt).getTime() > twentyMinsAgo
  );

  if (!existingOrder) {
    const orderCode = generateUniqueOrderCode(db);
    existingOrder = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderCode,
      orderType: targetPlan ? 'vip_direct' : 'topup',
      planId: targetPlan?.id || null,
      planName: targetPlan?.name || null,
      userId: req.user.id,
      username: req.user.username,
      displayName: req.user.displayName,
      userPhone: req.user.phone || '',
      type: targetPlan ? 'vip_qr_order' : 'topup',
      amount: finalAmount,
      method: sepayCredentials ? 'SePay Checkout' : method || 'Quét Mã QR Chuyển Khoản',
      status: 'pending',
      customerMarkedPaid: false,
      bankRefCode: '',
      proofImageUrl: '',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    };
    db.transactions.unshift(existingOrder);
    saveDb();
  }

  if (sepayCredentials && existingOrder.method !== 'SePay Checkout') {
    existingOrder.method = 'SePay Checkout';
    saveDb();
  }
  const checkout = sepayCredentials
    ? {
        url: `${getSepayCheckoutBaseUrl(sepayCredentials.environment)}/v1/checkout/init`,
        fields: createSepayCheckoutFields(existingOrder, req.user, sepayCredentials)
      }
    : null;

  res.json({
    pending: true,
    order: existingOrder,
    transactionId: existingOrder.id,
    paymentConfig: getPublicPaymentConfig(db.paymentConfig || {}),
    checkout,
    user: sanitizeUser(req.user),
    message: checkout
      ? `Đã tạo đơn ${existingOrder.orderCode}. Đang chuyển bạn đến cổng thanh toán SePay.`
      : `Đã tạo đơn ${existingOrder.orderCode}. Vui lòng quét mã QR và nhập đúng nội dung "${existingOrder.orderCode}" — hệ thống sẽ tự động hoàn thành đơn ngay khi nhận được chuyển khoản!`
  });
}

app.post('/api/wallet/orders', requireAuth, createStrictTransferOrder);
app.post('/api/wallet/topup', requireAuth, createStrictTransferOrder);

// Người dùng lấy danh sách đơn & kiểm tra trạng thái đơn theo thời gian thực
app.get('/api/wallet/orders/my', requireAuth, (req, res) => {
  const db = loadDb();
  const orders = (db.transactions || [])
    .filter((tx) => tx.userId === req.user.id)
    .slice(0, 20);
  res.json({ orders });
});

app.get('/api/wallet/orders/:id', requireAuth, async (req, res) => {
  const db = loadDb();
  const order = (db.transactions || []).find(
    (tx) => (tx.id === req.params.id || tx.orderCode === req.params.id) && tx.userId === req.user.id
  );
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn thanh toán.' });
  let verificationMessage = '';
  if (order.status === 'pending' && order.method === 'SePay Checkout') {
    const credentials = getSepayCredentials(db.paymentConfig || {});
    if (!credentials) {
      return res.status(503).json({ error: 'Cấu hình SePay chưa sẵn sàng để xác minh thanh toán.' });
    }
    try {
      const verified = await verifySepayCheckoutOrder(order, credentials);
      order.sepayStatus = verified.status || 'UNKNOWN';
      if (verified.invoice && verified.invoice !== order.orderCode) {
        console.error(`SePay invoice mismatch while checking ${order.orderCode}.`);
      }
      if (verified.paid) {
        if (order.status === 'pending') {
          const targetUser = db.users.find((u) => u.id === order.userId);
          if (!targetUser) return res.status(404).json({ error: 'Không tìm thấy tài khoản của đơn thanh toán.' });
          fulfillVerifiedOrder(db, order, targetUser, verified.amount, 'SePay Payment Gateway', order.orderCode);
        }
      }
      saveDb();
    } catch (err) {
      console.error(`SePay order verification failed for ${order.orderCode}:`, err.message);
      verificationMessage = 'Chưa thể xác minh với SePay lúc này; đơn vẫn đang chờ và chưa cộng tiền.';
    }
  }
  res.json({ order, user: sanitizeUser(req.user), verificationMessage });
});

// Người dùng báo đã chuyển khoản (KHÔNG TỰ CỘNG TIỀN — chỉ đính kèm mã giao dịch/ảnh biên lai nếu có và tiếp tục chờ xác nhận tiền về thật!)
app.post('/api/wallet/orders/:id/mark-transferred', requireAuth, (req, res) => {
  const db = loadDb();
  const order = (db.transactions || []).find(
    (tx) => (tx.id === req.params.id || tx.orderCode === req.params.id) && tx.userId === req.user.id
  );
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn thanh toán.' });

  if (order.status === 'completed') {
    return res.json({
      completed: true,
      order,
      user: sanitizeUser(req.user),
      message: 'Đơn thanh toán đã được xác nhận hoàn thành!'
    });
  }

  const { bankRefCode = '', bankReferenceCode = '', proofImageUrl = '' } = req.body || {};
  const finalRef = String(bankReferenceCode || bankRefCode || '').trim();
  order.customerMarkedPaid = true;
  order.userMarkedTransferred = true;
  order.markedPaidAt = new Date().toISOString();
  if (finalRef) {
    order.bankRefCode = finalRef;
    order.bankReferenceCode = finalRef;
  }
  if (proofImageUrl && String(proofImageUrl).trim()) order.proofImageUrl = String(proofImageUrl).trim();
  saveDb();

  res.json({
    completed: false,
    order,
    user: sanitizeUser(req.user),
    message:
      'Đã ghi nhận thông báo chuyển khoản! Hệ thống đang chờ xác nhận biến động số dư thực tế từ Ngân hàng / MoMo để tự động hoàn thành đơn.'
  });
});

app.post('/api/vip/buy', requireAuth, (req, res) => {
  const { planId } = req.body;
  const db = loadDb();
  const plan = db.vipPlans.find((p) => p.id === planId);
  if (!plan) return res.status(404).json({ error: 'Gói VIP không tồn tại.' });

  if (req.user.balance < plan.price) {
    return res.status(400).json({ error: 'Số dư không đủ! Vui lòng nạp thêm tiền vào ví.' });
  }

  req.user.balance -= plan.price;
  req.user.vipTier = plan.tier;

  const baseDate = isUserVipActive(req.user) ? new Date(req.user.vipExpiresAt) : new Date();
  req.user.vipExpiresAt = new Date(baseDate.getTime() + plan.days * 24 * 3600 * 1000).toISOString();

  if (plan.bonusItems) {
    req.user.items.danDuoc += plan.bonusItems.danDuoc || 0;
    req.user.items.doKiepPhu += plan.bonusItems.doKiepPhu || 0;
  }
  if (plan.freeSkinId && !req.user.ownedSkins.includes(plan.freeSkinId)) {
    req.user.ownedSkins.push(plan.freeSkinId);
  }

  db.transactions.unshift({
    id: `tx_${Date.now()}`,
    userId: req.user.id,
    username: req.user.username,
    type: 'vip_purchase',
    amount: plan.price,
    planName: plan.name,
    createdAt: new Date().toISOString()
  });

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: req.user.id,
    title: `👑 Kích Hoạt ${plan.name} Thành Công!`,
    message: `Chúc mừng đạo hữu thăng cấp ${plan.badge}! Giờ đây bạn có thể đọc trước mọi chương truyện VIP và xem phim sớm nhất!`,
    type: 'vip',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    message: `Kích hoạt thành công ${plan.name}!`
  });
});

app.get('/api/ai-tokens/packages', (_req, res) => {
  const db = loadDb();
  const config = ensureAiTokenConfig(db);
  res.json({
    packages: config.packages
      .filter((item) => item.active && Number(item.price) > 0)
      .map(({ id, name, kind, tokens, dailyLimit, price }) => ({ id, name, kind, tokens, dailyLimit, price })),
    costs: config.costs
  });
});

app.get('/api/ai-tokens/me', requireAuth, (req, res) => {
  const db = loadDb();
  req.user.aiTokens = Math.max(0, Number(req.user.aiTokens) || 0);
  res.json({ aiTokenBalance: getAiTokenSummary(req.user), walletBalance: Number(req.user.balance) || 0 });
});

app.post('/api/ai-tokens/purchase', requireAuth, (req, res) => {
  const db = loadDb();
  const config = ensureAiTokenConfig(db);
  const plan = config.packages.find((item) => item.id === req.body?.packageId && item.active && Number(item.price) > 0);
  if (!plan) return res.status(404).json({ error: 'Gói token không còn khả dụng.' });
  const price = Number(plan.price);
  if (!Number.isSafeInteger(price) || price < 1) return res.status(400).json({ error: 'Giá gói token không hợp lệ.' });
  if ((Number(req.user.balance) || 0) < price) {
    return res.status(400).json({ error: 'Số dư ví không đủ. Vui lòng nạp tiền vào ví trước khi mua token AI.' });
  }

  const now = new Date();
  const monthKey = getVietnamMonthKey(now);
  if (plan.kind === 'monthly' && req.user.aiMonthlyPlan?.monthKey === monthKey) {
    return res.status(409).json({ error: 'Bạn đã mua gói tháng trong tháng này. Gói không tự gia hạn; hãy mua gói mới vào tháng sau.' });
  }

  req.user.balance -= price;
  req.user.aiTokens = Math.max(0, Number(req.user.aiTokens) || 0);
  if (plan.kind === 'monthly') {
    req.user.aiMonthlyPlan = {
      packageId: plan.id,
      monthKey,
      total: Number(plan.tokens),
      spent: 0,
      dailyLimit: Number(plan.dailyLimit),
      dailyUsed: 0,
      usageDate: getVietnamDateKey(now),
      expiresAt: getVietnamMonthEnd(now)
    };
  } else {
    req.user.aiTokens += Number(plan.tokens);
  }

  db.transactions.unshift({
    id: `tx_${Date.now()}`,
    userId: req.user.id,
    username: req.user.username,
    type: 'ai_token_purchase',
    amount: price,
    packageId: plan.id,
    packageName: plan.name,
    tokenAmount: Number(plan.tokens),
    createdAt: now.toISOString()
  });
  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: req.user.id,
    title: 'Mua gói Token AI thành công',
    message: plan.kind === 'monthly'
      ? `Gói ${plan.name} đã được kích hoạt đến hết tháng này, cấp tối đa ${plan.dailyLimit} token mỗi ngày.`
      : `Đã cộng ${Number(plan.tokens).toLocaleString('vi-VN')} token AI vào tài khoản.`,
    type: 'info',
    createdAt: now.toISOString(),
    readBy: []
  });
  saveDb();
  res.json({
    user: sanitizeUser(req.user),
    aiTokenBalance: getAiTokenSummary(req.user),
    message: `Đã mua ${plan.name} thành công.`
  });
});

app.get('/api/admin/ai-token-config', requireAdmin, (_req, res) => {
  const db = loadDb();
  const config = ensureAiTokenConfig(db);
  res.json({ costs: config.costs, packages: config.packages });
});

app.put('/api/admin/ai-token-config', requireAdmin, (req, res) => {
  const costs = req.body?.costs;
  const packages = req.body?.packages;
  if (!costs || typeof costs !== 'object' || Array.isArray(costs) || !Array.isArray(packages) || packages.length > 30) {
    return res.status(400).json({ error: 'Cấu hình token không hợp lệ.' });
  }

  const nextCosts = {};
  for (const [mode, defaultCost] of Object.entries(DEFAULT_AI_ACTION_COSTS)) {
    const cost = Number(costs[mode] ?? defaultCost);
    if (!Number.isInteger(cost) || cost < 1 || cost > 10) {
      return res.status(400).json({ error: `Chi phí ${mode} phải từ 1 đến 10 token.` });
    }
    nextCosts[mode] = cost;
  }

  const nextPackages = [];
  for (const item of packages) {
    const id = String(item?.id || '').trim();
    const name = String(item?.name || '').trim();
    const kind = item?.kind;
    const tokens = Number(item?.tokens);
    const price = Number(item?.price);
    const dailyLimit = Number(item?.dailyLimit);
    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id) || name.length < 2 || name.length > 80 ||
        !['topup', 'monthly'].includes(kind) || !Number.isSafeInteger(tokens) || tokens < 1 || tokens > 1000000 ||
        !Number.isSafeInteger(price) || price < 0 || price > 1000000000 ||
        (kind === 'monthly' && (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > tokens))) {
      return res.status(400).json({ error: `Thông tin gói "${name || id || 'mới'}" không hợp lệ.` });
    }
    nextPackages.push({
      id,
      name,
      kind,
      tokens,
      ...(kind === 'monthly' ? { dailyLimit } : {}),
      price,
      active: Boolean(item.active) && price > 0
    });
  }
  if (new Set(nextPackages.map((item) => item.id)).size !== nextPackages.length) {
    return res.status(400).json({ error: 'Mã gói token không được trùng nhau.' });
  }

  const db = loadDb();
  db.aiTokenConfig = { costs: nextCosts, packages: nextPackages };
  saveDb();
  res.json({ success: true, costs: nextCosts, packages: nextPackages });
});

// ==================== STORIES ====================
app.get('/api/stories', (_req, res) => {
  const db = loadDb();
  const list = db.stories.map((s) => ({
    ...normalizeStoryUrls(s),
    type: s.type || 'novel',
    chapterCount: s.chapters.length,
    hasVipEarly: s.chapters.some((c) => c.isVipEarly && new Date(c.releaseAt) > new Date()),
    chapters: s.chapters.map(({ content, contentHtml, pages, audioVersions, ...meta }) => ({
      ...meta,
      hasAudio: Object.keys(audioVersions || {}).length > 0
    }))
  }));
  res.json({ stories: list });
});

app.get('/api/stories/:id', (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy bộ truyện này.' });
  res.json({
    story: {
      ...normalizeStoryUrls(story),
      type: story.type || 'novel',
      chapters: story.chapters.map(({ content, contentHtml, pages, audioVersions, ...meta }) => ({
        ...meta,
        hasAudio: Object.keys(audioVersions || {}).length > 0,
        pageCount: pages ? pages.length : 0,
        isCurrentlyVipLocked: Boolean(meta.isVipEarly && new Date(meta.releaseAt) > new Date())
      }))
    }
  });
});

app.get('/api/stories/:id/chapters/:chapterId', optionalAuth, async (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy truyện.' });

  const chapter = story.chapters.find((c) => c.id === req.params.chapterId);
  if (!chapter) return res.status(404).json({ error: 'Không tìm thấy chương truyện.' });

  const isEarlyWindow = chapter.isVipEarly && new Date(chapter.releaseAt) > new Date();
  if (isEarlyWindow && !isUserVipActive(req.user)) {
    return res.status(403).json({
      lockedByVip: true,
      title: chapter.title,
      number: chapter.number,
      releaseAt: chapter.releaseAt,
      error: 'Chương này đang trong thời gian Đọc Trước dành riêng cho thành viên VIP!'
    });
  }

  // On-demand lazy load of CDN comic pages OR external novel chapter text
  let resolvedPages = chapter.pages || [];
  let resolvedContent = chapter.content || '';
  const needsComicPages = story.type === 'comic' && (chapter.dynamicPages || resolvedPages.length === 0) && chapter.chapterApiUrl;
  const needsNovelContent = story.type !== 'comic' && (!resolvedContent || chapter.dynamicContent) && chapter.chapterApiUrl;

  if (needsComicPages || needsNovelContent) {
    try {
      const fetched = await storyApiFetchChapterContent(chapter.chapterApiUrl);
      if (fetched.type === 'comic') {
        resolvedPages = fetched.pages || [];
        if (!chapter.dynamicPages) {
          chapter.pages = resolvedPages;
        }
      } else {
        resolvedContent = fetched.content || '';
        if (resolvedContent) {
          chapter.content = resolvedContent;
          chapter.dynamicContent = false;
        }
      }
    } catch (err) {
      return res.status(502).json({
        error: `Không tải được nội dung chương: ${err.message}`
      });
    }
  }

  story.views = (story.views || 0) + 1;
  let cultivationReward = null;

  if (req.user) {
    const mult = getVipMultiplier(req.user);
    const expGain = Math.round(35 * mult);
    const storyRewardKey = `story:${story.id}`;
    const linhThachGain = req.user.readHistory.includes(storyRewardKey) ? 0 : 10;
    const dropPill = Math.random() < 0.35 ? 1 : 0;

    req.user.exp += expGain;
    req.user.items.linhThach += linhThachGain;
    req.user.items.danDuoc += dropPill;
    req.user.questCounts.read = (req.user.questCounts.read || 0) + 1;

    if (!req.user.readHistory.includes(chapter.id)) req.user.readHistory.push(chapter.id);
    if (!req.user.readHistory.includes(storyRewardKey)) req.user.readHistory.push(storyRewardKey);

    cultivationReward = {
      exp: expGain,
      linhThach: linhThachGain,
      danDuoc: dropPill
    };
  }

  saveDb();
  const storyReferer = inferImageReferer(story.sourceUrl || '');
  const refParam = storyReferer ? `&referer=${encodeURIComponent(storyReferer)}` : '';
  const publicPages = resolvedPages.map((page) => {
    const rawUrl = typeof page === 'string' ? page : page?.imageUrl;
    if (!rawUrl) return page;
    if (typeof page === 'object') {
      return {
        ...page,
        imageUrl:
          /^https?:\/\//i.test(rawUrl) && !rawUrl.includes('/api/external/image-proxy')
            ? `/api/external/image-proxy?url=${encodeURIComponent(rawUrl)}${refParam}`
            : rawUrl
      };
    }
    return /^https?:\/\//i.test(rawUrl) && !rawUrl.includes('/api/external/image-proxy')
      ? `/api/external/image-proxy?url=${encodeURIComponent(rawUrl)}${refParam}`
      : rawUrl;
  });

  const { audioVersions, ...publicChapter } = chapter;
  res.json({
    chapter: { ...publicChapter, hasAudio: Object.keys(audioVersions || {}).length > 0, content: resolvedContent, pages: publicPages },
    storyTitle: story.title,
    chapters: story.chapters.map(({ content, contentHtml, pages, audioVersions: chapterAudioVersions, ...m }) => ({
      ...m,
      hasAudio: Object.keys(chapterAudioVersions || {}).length > 0
    })),
    cultivationReward,
    user: req.user ? sanitizeUser(req.user) : null
  });
});

const STORY_AUDIO_VOICES = new Set(['Kore', 'Puck']);
const STORY_AUDIO_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
const STORY_AUDIO_MAX_CHARS = 24000;
const STORY_AUDIO_CHUNK_CHARS = 3800;

function getStoryAudioFilePath(fileName) {
  const safeFileName = path.basename(String(fileName || ''));
  if (!/^[a-f0-9]{36}\.wav$/i.test(safeFileName)) return '';
  return path.join(STORY_AUDIO_DIR, safeFileName);
}

function getStoryAudioText(chapter) {
  return richHtmlToPlainText(chapter.contentHtml || chapter.content || '');
}

function splitStoryAudioText(text) {
  const paragraphs = String(text).split(/\n{2,}/);
  const chunks = [];
  let current = '';
  for (const paragraph of paragraphs) {
    let remaining = paragraph.trim();
    while (remaining.length > STORY_AUDIO_CHUNK_CHARS) {
      const splitAt = remaining.lastIndexOf(' ', STORY_AUDIO_CHUNK_CHARS);
      const boundary = splitAt > STORY_AUDIO_CHUNK_CHARS * 0.6 ? splitAt : STORY_AUDIO_CHUNK_CHARS;
      const piece = remaining.slice(0, boundary).trim();
      if (current) chunks.push(current);
      chunks.push(piece);
      current = '';
      remaining = remaining.slice(boundary).trim();
    }
    if (!remaining) continue;
    if (current && current.length + remaining.length + 2 > STORY_AUDIO_CHUNK_CHARS) {
      chunks.push(current);
      current = remaining;
    } else {
      current = current ? `${current}\n\n${remaining}` : remaining;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function extractWavPcm(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Gemini không trả audio WAV hợp lệ.');
  }
  let offset = 12;
  let format = null;
  let audioData = null;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + chunkSize > buffer.length) break;
    if (chunkId === 'fmt ' && chunkSize >= 16) {
      format = {
        audioFormat: buffer.readUInt16LE(start),
        channels: buffer.readUInt16LE(start + 2),
        sampleRate: buffer.readUInt32LE(start + 4),
        bitsPerSample: buffer.readUInt16LE(start + 14)
      };
    } else if (chunkId === 'data') {
      audioData = buffer.subarray(start, start + chunkSize);
    }
    offset = start + chunkSize + (chunkSize % 2);
  }
  if (!format || !audioData || format.audioFormat !== 1) {
    throw new Error('Định dạng audio Gemini trả về chưa được hỗ trợ.');
  }
  return { format, audioData };
}

function buildStoryAudioWav(format, pcmData) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(format.channels, 22);
  header.writeUInt32LE(format.sampleRate, 24);
  const bytesPerSample = format.bitsPerSample / 8;
  header.writeUInt32LE(format.sampleRate * format.channels * bytesPerSample, 28);
  header.writeUInt16LE(format.channels * bytesPerSample, 32);
  header.writeUInt16LE(format.bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]);
}

async function generateStoryAudioChunk(text, voice) {
  const response = await fetch(`${GEMINI_BASE_URL}/interactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_API_KEY
    },
    body: JSON.stringify({
      model: STORY_AUDIO_MODEL,
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text,
          annotations: [{
            type: 'speech_metadata',
            style: 'Đọc truyện tiếng Việt tự nhiên, rõ ràng, truyền cảm, nhịp điệu vừa phải.'
          }]
        }]
      }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice }] }
    }),
    signal: AbortSignal.timeout(90_000)
  });
  if (!response.ok) {
    const providerError = await response.text();
    console.error(`Gemini TTS request failed (${response.status}):`, providerError.slice(0, 500));
    throw new Error(`Gemini chưa tạo được audio (HTTP ${response.status}). Kiểm tra model TTS và quyền API.`);
  }
  const payload = await response.json();
  const audioStep = [...(payload.steps || [])]
    .reverse()
    .find((step) => step.type === 'model_output')
    ?.content?.find((item) => item.type === 'audio' && item.data);
  if (!audioStep?.data) throw new Error('Gemini không trả về dữ liệu audio.');
  return Buffer.from(audioStep.data, 'base64');
}

function canAccessStoryChapter(req, res, story, chapter) {
  if (!story || !chapter) {
    res.status(404).json({ error: 'Không tìm thấy truyện hoặc chương.' });
    return false;
  }
  const isEarlyWindow = chapter.isVipEarly && new Date(chapter.releaseAt) > new Date();
  if (isEarlyWindow && !isUserVipActive(req.user)) {
    res.status(403).json({ error: 'Chương này đang mở Đọc Trước dành riêng cho hội viên VIP.' });
    return false;
  }
  return true;
}

app.get('/api/stories/:id/chapters/:chapterId/audio', optionalAuth, (req, res) => {
  const voice = String(req.query.voice || 'Kore');
  if (!STORY_AUDIO_VOICES.has(voice)) return res.status(400).json({ error: 'Giọng đọc không hợp lệ.' });
  const db = loadDb();
  const story = db.stories.find((item) => item.id === req.params.id);
  const chapter = story?.chapters?.find((item) => item.id === req.params.chapterId);
  if (!canAccessStoryChapter(req, res, story, chapter)) return;
  const text = getStoryAudioText(chapter);
  const textHash = crypto.createHash('sha256').update(text).digest('hex');
  const audio = chapter.audioVersions?.[voice];
  const audioPath = getStoryAudioFilePath(audio?.fileName);
  if (!audio || audio.textHash !== textHash || !audioPath || !fs.existsSync(audioPath)) {
    return res.json({ available: false, voice });
  }
  res.json({
    available: true,
    voice,
    url: `/api/stories/${encodeURIComponent(story.id)}/chapters/${encodeURIComponent(chapter.id)}/audio/file?voice=${encodeURIComponent(voice)}`,
    generatedAt: audio.generatedAt
  });
});

app.get('/api/stories/:id/chapters/:chapterId/audio/file', optionalAuth, (req, res) => {
  const voice = String(req.query.voice || 'Kore');
  if (!STORY_AUDIO_VOICES.has(voice)) return res.status(400).json({ error: 'Giọng đọc không hợp lệ.' });
  const db = loadDb();
  const story = db.stories.find((item) => item.id === req.params.id);
  const chapter = story?.chapters?.find((item) => item.id === req.params.chapterId);
  if (!canAccessStoryChapter(req, res, story, chapter)) return;
  const text = getStoryAudioText(chapter);
  const textHash = crypto.createHash('sha256').update(text).digest('hex');
  const audio = chapter.audioVersions?.[voice];
  const audioPath = getStoryAudioFilePath(audio?.fileName);
  if (!audio || audio.textHash !== textHash || !audioPath || !fs.existsSync(audioPath)) {
    return res.status(404).json({ error: 'Audio chương này hiện không khả dụng.' });
  }
  res.type('audio/wav');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(audioPath);
});

app.post('/api/stories/:id/chapters/:chapterId/audio', requireAuth, async (req, res) => {
  const voice = String(req.body?.voice || 'Kore');
  if (!STORY_AUDIO_VOICES.has(voice)) return res.status(400).json({ error: 'Giọng đọc không hợp lệ.' });

  const db = loadDb();
  const story = db.stories.find((item) => item.id === req.params.id);
  const chapter = story?.chapters?.find((item) => item.id === req.params.chapterId);
  if (!canAccessStoryChapter(req, res, story, chapter)) return;
  if (story.type === 'comic') return res.status(400).json({ error: 'Studio đọc audio hiện chỉ hỗ trợ truyện chữ.' });
  if (!story.isUserAuthored || story.authorId !== req.user.id) {
    return res.status(403).json({ error: 'Chỉ tác giả của truyện tự sáng tác mới có thể tạo audio cho chương này.' });
  }

  const text = getStoryAudioText(chapter);
  if (!text) return res.status(400).json({ error: 'Chương này chưa có nội dung để đọc.' });
  if (text.length > STORY_AUDIO_MAX_CHARS) {
    return res.status(413).json({ error: `Chương quá dài để tạo audio một lần (tối đa ${STORY_AUDIO_MAX_CHARS.toLocaleString('vi-VN')} ký tự).` });
  }
  if (!isValidGeminiApiKey(GEMINI_API_KEY)) {
    return res.status(503).json({ error: 'Quản trị viên chưa cấu hình Gemini API key.' });
  }

  const textHash = crypto.createHash('sha256').update(text).digest('hex');
  const existing = chapter.audioVersions?.[voice];
  const existingPath = getStoryAudioFilePath(existing?.fileName);
  if (existing?.textHash === textHash && existingPath && fs.existsSync(existingPath)) {
    return res.json({
      available: true,
      voice,
      url: `/api/stories/${encodeURIComponent(story.id)}/chapters/${encodeURIComponent(chapter.id)}/audio/file?voice=${encodeURIComponent(voice)}`,
      generatedAt: existing.generatedAt,
      cached: true
    });
  }

  const lockKey = `${story.id}:${chapter.id}:${voice}`;
  if (storyAudioLocks.has(lockKey)) return res.status(409).json({ error: 'Audio chương này đang được tạo. Vui lòng đợi một chút.' });
  const lastGeneratedAt = storyAudioGenerations.get(req.user.id) || 0;
  if (Date.now() - lastGeneratedAt < 30_000) {
    return res.status(429).json({ error: 'Vui lòng đợi 30 giây trước khi tạo audio chương tiếp theo.' });
  }
  storyAudioLocks.set(lockKey, true);
  storyAudioGenerations.set(req.user.id, Date.now());
  let outputPath = '';
  try {
    const chunks = splitStoryAudioText(text);
    const pcmChunks = [];
    let audioFormat = null;
    for (const chunk of chunks) {
      const wav = await generateStoryAudioChunk(chunk, voice);
      const decoded = extractWavPcm(wav);
      if (audioFormat && JSON.stringify(audioFormat) !== JSON.stringify(decoded.format)) {
        throw new Error('Gemini trả các đoạn audio có định dạng không đồng nhất.');
      }
      audioFormat = decoded.format;
      pcmChunks.push(decoded.audioData);
    }

    const pcm = Buffer.concat(pcmChunks);
    const audioBuffer = buildStoryAudioWav(audioFormat, pcm);
    const fileName = `${crypto.randomBytes(18).toString('hex')}.wav`;
    outputPath = path.join(STORY_AUDIO_DIR, fileName);
    fs.writeFileSync(outputPath, audioBuffer);

    const previousFile = chapter.audioVersions?.[voice]?.fileName;
    if (!chapter.audioVersions) chapter.audioVersions = {};
    const audioRecord = {
      voice,
      textHash,
      fileName,
      generatedAt: new Date().toISOString(),
      model: STORY_AUDIO_MODEL
    };
    chapter.audioVersions[voice] = audioRecord;
    saveDb();
    if (previousFile && previousFile !== fileName) {
      const oldPath = getStoryAudioFilePath(previousFile);
      if (oldPath && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    res.json({
      available: true,
      voice,
      url: `/api/stories/${encodeURIComponent(story.id)}/chapters/${encodeURIComponent(chapter.id)}/audio/file?voice=${encodeURIComponent(voice)}`,
      generatedAt: audioRecord.generatedAt,
      cached: false
    });
  } catch (err) {
    if (outputPath && fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    console.error('Story audio generation error:', err.message);
    res.status(502).json({ error: err.message || 'Không thể tạo audio chương này. Vui lòng thử lại sau.' });
  } finally {
    storyAudioLocks.delete(lockKey);
  }
});

// Download story or chapter offline (.txt for reading offline / re-importing, or .json full TEMV package)
app.get('/api/stories/:id/download', optionalAuth, async (req, res) => {
  try {
    const db = loadDb();
    const story = db.stories.find((s) => s.id === req.params.id);
    if (!story) return res.status(404).json({ error: 'Không tìm thấy truyện để tải xuống.' });

    const format = String(req.query.format || (story.type === 'comic' ? 'json' : 'txt')).toLowerCase();
    const chapterId = String(req.query.chapterId || '').trim();
    const maxChapters = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const userHasVip = isUserVipActive(req.user);

    let targetChapters = (story.chapters || []).filter((ch) => {
      if (chapterId && ch.id !== chapterId) return false;
      const locked = ch.isVipEarly && new Date(ch.releaseAt) > new Date();
      return !locked || userHasVip;
    });

    if (!chapterId) {
      targetChapters = targetChapters.slice(0, maxChapters);
    }

    // Resolve dynamic chapter text or comic pages before exporting (concurrency 5)
    let dbUpdated = false;
    const batchSize = 5;
    for (let i = 0; i < targetChapters.length; i += batchSize) {
      const batch = targetChapters.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (ch) => {
          if (!ch.chapterApiUrl) return;
          try {
            if (story.type === 'comic' && (!ch.pages || ch.pages.length === 0)) {
              const fetched = await storyApiFetchChapterContent(ch.chapterApiUrl);
              ch.pages = fetched.pages || [];
            } else if (story.type !== 'comic' && (!ch.content || ch.dynamicContent)) {
              const fetched = await storyApiFetchChapterContent(ch.chapterApiUrl);
              if (fetched.content) {
                ch.content = fetched.content;
                ch.dynamicContent = false;
                dbUpdated = true;
              }
            }
          } catch (_err) {
            // Keep existing cached content if upstream fails
          }
        })
      );
    }
    if (dbUpdated) saveDb();

    const safeFileBase = (story.title || 'truyen-temv')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'truyen-temv';

    if (format === 'json') {
      const exportPayload = {
        temvFormat: '1.0',
        exportedAt: new Date().toISOString(),
        story: {
          type: story.type || 'novel',
          title: story.title,
          author: story.author,
          cover: story.cover,
          genres: story.genres || [],
          description: story.description || '',
          status: story.status || 'Đang Ra',
          sourceUrl: story.sourceUrl || '',
          chapters: targetChapters.map((ch) => ({
            number: ch.number,
            title: ch.title,
            content: ch.content || '',
            pages: ch.pages || [],
            chapterApiUrl: ch.chapterApiUrl || ''
          }))
        }
      };
      const fileName = `${safeFileBase}${chapterId ? `-chap-${targetChapters[0]?.number || 1}` : ''}.temv.json`;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.send(JSON.stringify(exportPayload, null, 2));
    }

    // TXT format
    const lines = [
      `TÊN TRUYỆN: ${story.title}`,
      `TÁC GIẢ: ${story.author || 'Đang cập nhật'}`,
      `LOẠI: ${story.type === 'comic' ? 'Truyện Tranh' : 'Truyện Chữ'}`,
      `THỂ LOẠI: ${(story.genres || []).join(', ')}`,
      `GIỚI THIỆU: ${story.description || ''}`,
      '============================================================',
      ''
    ];

    for (const ch of targetChapters) {
      const heading = /^chương\s+\d+/i.test(ch.title || '')
        ? ch.title
        : `Chương ${ch.number}: ${ch.title || ''}`;
      lines.push(heading);
      lines.push('------------------------------------------------------------');
      if (story.type === 'comic') {
        const pageLines = (ch.pages || []).map((p, idx) =>
          `[Trang ${idx + 1}] ${typeof p === 'string' ? p : p?.imageUrl || ''}`
        );
        lines.push(pageLines.join('\n') || '(Chương truyện tranh lưu trên CDN)');
      } else {
        lines.push(ch.content || '(Chưa có nội dung chữ)');
      }
      lines.push('\n============================================================\n');
    }

    const txtFileName = `${safeFileBase}${chapterId ? `-chuong-${targetChapters[0]?.number || 1}` : ''}.txt`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${txtFileName}"`);
    return res.send(lines.join('\n'));
  } catch (err) {
    res.status(500).json({ error: `Lỗi tải file truyện: ${err.message}` });
  }
});

// ==================== MOVIES ====================
app.get('/api/movies', (_req, res) => {
  const db = loadDb();
  const list = db.movies.map((m) => ({
    ...m,
    episodeCount: m.episodes.length,
    isVip: Boolean(m.isVip),
    hasVipEarly: m.episodes.some((e) => e.isVipEarly && new Date(e.releaseAt) > new Date())
  }));
  res.json({ movies: list });
});

app.get('/api/movies/:id', (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((m) => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy bộ phim này.' });
  res.json({
    movie: {
      ...movie,
      episodes: movie.episodes.map(({ videoUrl, embedUrl, m3u8Url, backupEmbedUrl, ...meta }) => ({
        ...meta,
        isCurrentlyVipLocked: Boolean(meta.isVipEarly && new Date(meta.releaseAt) > new Date())
      }))
    }
  });
});

app.post('/api/movies/:id/unlock', requireAuth, (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((item) => item.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy bộ phim.' });

  req.user.unlockedMovies = Array.isArray(req.user.unlockedMovies) ? req.user.unlockedMovies : [];
  if (req.user.unlockedMovies.includes(movie.id)) {
    return res.json({ success: true, alreadyUnlocked: true, user: sanitizeUser(req.user), message: 'Bộ phim đã được mở khóa.' });
  }

  if (!movie.isVip) {
    return res.status(400).json({ error: 'Bộ phim này được xem miễn phí, không cần mở khóa.' });
  }

  const cost = MOVIE_VIP_UNLOCK_COST;
  if ((req.user.items.linhThach || 0) < cost) {
    return res.status(400).json({
      lockedByMovie: true,
      cost,
      current: req.user.items.linhThach || 0,
      error: `Không đủ Linh Thạch! Cần ${cost} Linh Thạch để mở khóa bộ phim.`
    });
  }

  req.user.items.linhThach -= cost;
  req.user.unlockedMovies.push(movie.id);
  saveDb();
  res.json({
    success: true,
    alreadyUnlocked: false,
    user: sanitizeUser(req.user),
    message: `Đã mở khóa bộ phim bằng ${cost} Linh Thạch!`
  });
});

app.post('/api/movies/:id/unlock-4k', requireAuth, (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((item) => item.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy bộ phim.' });

  req.user.unlockedMovies = Array.isArray(req.user.unlockedMovies) ? req.user.unlockedMovies : [];
  if (movie.isVip && !req.user.unlockedMovies.includes(movie.id)) {
    return res.status(403).json({
      lockedByMovie: true,
      error: 'Hãy mở khóa bộ phim VIP trước khi mở server 4K HDR.'
    });
  }

  req.user.unlocked4kMovies = Array.isArray(req.user.unlocked4kMovies) ? req.user.unlocked4kMovies : [];
  if (req.user.unlocked4kMovies.includes(movie.id)) {
    return res.json({
      success: true,
      alreadyUnlocked: true,
      user: sanitizeUser(req.user),
      message: 'Server 4K HDR của bộ phim đã được mở khóa.'
    });
  }

  if ((req.user.items.linhThach || 0) < MOVIE_4K_UNLOCK_COST) {
    return res.status(400).json({
      lockedBy4K: true,
      cost: MOVIE_4K_UNLOCK_COST,
      current: req.user.items.linhThach || 0,
      error: `Không đủ Linh Thạch! Cần ${MOVIE_4K_UNLOCK_COST} Linh Thạch để mở server 4K HDR.`
    });
  }

  req.user.items.linhThach -= MOVIE_4K_UNLOCK_COST;
  req.user.unlocked4kMovies.push(movie.id);
  saveDb();
  res.json({
    success: true,
    alreadyUnlocked: false,
    user: sanitizeUser(req.user),
    message: `Đã mở khóa server 4K HDR bằng ${MOVIE_4K_UNLOCK_COST} Linh Thạch cho bộ phim này!`
  });
});

app.get('/api/movies/:id/episodes/:episodeId', optionalAuth, (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((m) => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy bộ phim.' });

  const episode = movie.episodes.find((e) => e.id === req.params.episodeId);
  if (!episode) return res.status(404).json({ error: 'Không tìm thấy tập phim.' });

  const unlockedMovies = req.user?.unlockedMovies || [];
  if (movie.isVip && (!req.user || !unlockedMovies.includes(movie.id))) {
    return res.status(403).json({
      lockedByMovie: true,
      movieId: movie.id,
      cost: MOVIE_VIP_UNLOCK_COST,
      title: movie.title,
      error: `Bộ phim VIP này cần mở khóa bằng ${MOVIE_VIP_UNLOCK_COST} Linh Thạch!`
    });
  }

  const isEarlyWindow = episode.isVipEarly && new Date(episode.releaseAt) > new Date();
  if (isEarlyWindow && !isUserVipActive(req.user)) {
    return res.status(403).json({
      lockedByVip: true,
      title: episode.title,
      number: episode.number,
      releaseAt: episode.releaseAt,
      error: 'Tập phim này đang mở Xem Trước 4K dành riêng cho thành viên VIP!'
    });
  }

  movie.views = (movie.views || 0) + 1;
  let cultivationReward = null;

  if (req.user) {
    const mult = getVipMultiplier(req.user);
    const expGain = Math.round(45 * mult);
    const movieRewardKey = `movie:${movie.id}`;
    const linhThachGain = req.user.watchHistory.includes(movieRewardKey) ? 0 : 10;
    const dropTalisman = Math.random() < 0.25 ? 1 : 0;

    req.user.exp += expGain;
    req.user.items.linhThach += linhThachGain;
    req.user.items.doKiepPhu += dropTalisman;
    req.user.questCounts.watch = (req.user.questCounts.watch || 0) + 1;

    if (!req.user.watchHistory.includes(episode.id)) req.user.watchHistory.push(episode.id);
    if (!req.user.watchHistory.includes(movieRewardKey)) req.user.watchHistory.push(movieRewardKey);

    cultivationReward = {
      exp: expGain,
      linhThach: linhThachGain,
      doKiepPhu: dropTalisman
    };
  }

  const canWatch4K = req.user?.unlocked4kMovies?.includes(movie.id);
  const episodeForPlayback = { ...episode };
  if (!canWatch4K) delete episodeForPlayback.backupEmbedUrl;

  saveDb();
  res.json({
    episode: episodeForPlayback,
    movieTitle: movie.title,
    cultivationReward,
    user: req.user ? sanitizeUser(req.user) : null
  });
});

// ==================== 2D TU TIÊN GAME ====================
function getGameMaintenance(db) {
  if (!db.gameMaintenance || typeof db.gameMaintenance !== 'object') {
    db.gameMaintenance = {
      enabled: false,
      message: 'Server game Tu Luyện đang bảo trì nâng cấp đại cảnh giới, vui lòng quay lại sau!',
      durationMinutes: 30,
      startedAt: null,
      endAt: null
    };
  }
  // Auto-open game when countdown timer finishes
  if (db.gameMaintenance.enabled && db.gameMaintenance.endAt) {
    const endMs = new Date(db.gameMaintenance.endAt).getTime();
    if (Number.isFinite(endMs) && Date.now() >= endMs) {
      db.gameMaintenance.enabled = false;
      db.gameMaintenance.endAt = null;
      saveDb();
    }
  }
  return db.gameMaintenance;
}

const GAME_AVATAR_FRAMES = [
  { id: 'frame_mecha', name: 'Cơ Giáp Máy Móc', rarity: 'Huyền Phẩm', priceLinhThach: 400, image: '/assets/thuymac/frames/frame_mecha.png', fx: 'pulse_cyan', desc: 'Khung cơ giáp tương lai phát sáng năng lượng xanh lam.' },
  { id: 'frame_xianxia', name: 'Tu Tiên Tiên Hiệp', rarity: 'Địa Phẩm', priceLinhThach: 600, image: '/assets/thuymac/frames/frame_xianxia.png', fx: 'orbit_jade', desc: 'Bát Quái, Song Kiếm và Vân Mây Ngọc Bích xoay nhẹ.' },
  { id: 'frame_demon', name: 'Ma Đạo Hắc Ám', rarity: 'Thiên Phẩm', priceLinhThach: 900, image: '/assets/thuymac/frames/frame_demon.png', fx: 'hellfire_glow', desc: 'Hắc Ma Giác rực cháy huyết hỏa tà dị uy áp.' },
  { id: 'frame_divine_gold', name: 'Thần Thoại Kim Quang', rarity: 'Tiên Phẩm', priceLinhThach: 1200, image: '/assets/thuymac/frames/frame_divine_gold.png', fx: 'holy_shine', desc: 'Đôi cánh thiên thần kim quang cùng vầng thái dương rực rỡ.' },
  { id: 'frame_astral', name: 'Ma Pháp Tinh Tú', rarity: 'Tiên Phẩm', priceLinhThach: 1500, image: '/assets/thuymac/frames/frame_astral.png', fx: 'astral_spin', desc: 'Vòng tinh tú nguyệt luân xoay chuyển cùng tinh thể tím.' },
  { id: 'frame_phoenix', name: 'Phượng Hoàng Niết Bàn', rarity: 'Chí Tôn', priceLinhThach: 2500, image: null, fx: 'phoenix_wings', desc: 'Đôi Cánh Phượng Hoàng Lửa vỗ nhịp phát hào quang kim-đỏ rực rỡ!' },
  { id: 'frame_ink_dragon', name: 'Hắc Long Thủy Mặc', rarity: 'Tiên Phẩm', priceLinhThach: 100, image: '/assets/thuymac/frames/frame_ink_dragon.gif', fx: 'ink_dragon', desc: 'Khung avatar Hắc Long nét mực thủy mặc chuyển động (GIF).' },
  { id: 'frame_cyber_titan', name: 'Chiến Giáp Cơ Lõi', rarity: 'Thần Thoại', priceLinhThach: 1600, image: '/assets/thuymac/frames/frame_cyber_titan.gif', fx: 'cyber_titan', desc: 'Khung cơ giáp Chiến Thần với bánh răng và lõi năng lượng xanh cam chuyển động (GIF).' },
  { id: 'frame_aqua_dragon', name: 'Thanh Long Thủy Triều', rarity: 'Thần Thoại', priceLinhThach: 1500, image: '/assets/thuymac/frames/frame_aqua_dragon.gif', fx: 'aqua_dragon', desc: 'Khung Thanh Long uốn lượn trên sóng nước bích ngọc chuyển động (GIF 16F).' },
  { id: 'frame_naruto_kyuubi', name: 'Hỏa Ảnh Cửu Vĩ', rarity: 'Linh Phẩm', priceLinhThach: 600, image: '/assets/thuymac/frames/frame_naruto_kyuubi.webp', fx: 'pulse', desc: 'Khung Cửu Vĩ Hồ Ly rực lửa cam cùng Rasengan xanh dương.' },
  { id: 'frame_pirate_king', name: 'Hải Tặc Mũ Rơm', rarity: 'Linh Phẩm', priceLinhThach: 600, image: '/assets/thuymac/frames/frame_pirate_king.webp', fx: 'shine', desc: 'Khung Vua Hải Tặc Mũ Rơm cùng tia sét Haki Bá Vương đỏ đen.' },
  { id: 'frame_phoenix_fire', name: 'Phượng Hoàng Hỏa Dực', rarity: 'Chí Tôn', priceLinhThach: 2200, image: '/assets/thuymac/frames/frame_phoenix_fire.gif', fx: 'phoenix_fire', desc: 'Khung vòng lửa Phượng Hoàng với đôi cánh lửa vỗ nhịp chuyển động (GIF 16F).' }
];

const GAME_TABLE_SKINS = [
  { id: 'table_jade', name: 'Bàn Ngọc Bích Cổ Điển', rarity: 'Mặc Định', priceLinhThach: 0, bgClass: 'from-[#0f3d3e] via-[#134e4a] to-[#0a292a]', borderColor: '#6d4c2f', accent: '#c4933b', desc: 'Mặt bàn ngọc bích cổ phong chuẩn Tiên Giới.' },
  { id: 'table_ink_mountain', name: 'Bàn Thủy Mặc Sơn Hà', rarity: 'Tiên Phẩm', priceLinhThach: 500, bgClass: 'from-[#1e293b] via-[#334155] to-[#0f172a]', borderColor: '#94a3b8', accent: '#f8fafc', desc: 'Phong cách cổ họa thủy mặc trang nhã thanh tao.' },
  { id: 'table_golden_dragon', name: 'Bàn Hoàng Kim Long Đế', rarity: 'Chí Tôn', priceLinhThach: 1200, bgClass: 'from-[#451a03] via-[#78350f] to-[#270e02]', borderColor: '#f59e0b', accent: '#fde047', desc: 'Long án hoàng kim tỏa đế khí uy nghiêm cho chủ phòng.' },
  { id: 'table_blood_moon', name: 'Bàn Ma Vực Huyết Nguyệt', rarity: 'Siêu Thoát', priceLinhThach: 1800, bgClass: 'from-[#3b0712] via-[#580a1c] to-[#1a0308]', borderColor: '#e11d48', accent: '#fda4af', desc: 'Đấu trường huyết nguyệt rực cháy ma khí Độ Thế Ma Vực.' },
  { id: 'table_mecha', name: 'Bàn Cơ Giáp Lõi Năng Lượng', rarity: 'Thần Thoại', priceLinhThach: 1600, image: '/assets/thuymac/tables/table_mecha.jpg', fx: 'mecha_core', bgClass: 'from-[#0f172a] via-[#1e293b] to-[#020617]', borderColor: '#38bdf8', accent: '#38bdf8', desc: 'Bàn đấu cơ giáp khoa học viễn tưởng với lõi năng lượng xanh cam xoay rực sáng!' },
  { id: 'table_tiger_ink', name: 'Bàn Họa Khắc Sư Hổ (Mực Bay)', rarity: 'Siêu Thoát', priceLinhThach: 2200, image: '/assets/thuymac/tables/table_tiger_ink.jpg', fx: 'ink_storm', bgClass: 'from-[#1c1917] via-[#292524] to-[#0c0a09]', borderColor: '#d97706', accent: '#fde047', desc: 'Bàn khắc họa Sư Hổ thủy mặc kèm hiệu ứng nét mực đen tung bay huyền ảo!' }
];

const GAME_CARD_SKINS = [
  { id: 'card_seal', name: 'Lưng Bài Tiên Ấn', rarity: 'Mặc Định', priceLinhThach: 0, bg: 'from-[#133838] via-[#1a4d4c] to-[#0d2224]', border: '#c4933b', emblem: '仙', fx: 'none', desc: 'Lưng bài ngọc bích khắc ấn Tiên cổ điển.' },
  { id: 'card_black_dragon', name: 'Lưng Bài Hắc Long Họa Cổ', rarity: 'Tiên Phẩm', priceLinhThach: 400, bg: 'from-[#0f172a] via-[#1e293b] to-[#020617]', border: '#f59e0b', emblem: '龍', fx: 'shimmer_gold', desc: 'Mực đen huyền bí khắc ấn Hắc Long phát ánh kim.' },
  { id: 'card_phoenix_flame', name: 'Lưng Bài Chu Tước Phượng Hoàng', rarity: 'Chí Tôn', priceLinhThach: 900, bg: 'from-[#7f1d1d] via-[#b91c1c] to-[#450a0a]', border: '#fde047', emblem: '鳳', fx: 'fire_pulse', desc: 'Hỏa diễm Chu Tước rực đỏ phát quang cháy rực.' },
  { id: 'card_cosmos_star', name: 'Lưng Bài Tinh Hà Cổ Thần', rarity: 'Siêu Thoát', priceLinhThach: 1500, bg: 'from-[#1e1b4b] via-[#4c1d95] to-[#0f172a]', border: '#e879f9', emblem: '星', fx: 'cosmos_glow', desc: 'Tinh vân vũ trụ lấp lánh ánh tím xoay chuyển.' },
  { id: 'card_toxic_lotus', name: 'Lưng Bài Hoa Độc Mạn Đà La', rarity: 'Tiên Phẩm', priceLinhThach: 700, bg: 'from-[#14532d] via-[#581c87] to-[#052e16]', border: '#4ade80', emblem: '毒', fx: 'toxic_pulse', desc: 'Sắc tím xanh hoa độc Bách Thảo lấp lánh phấn ma.' },
  { id: 'card_thunder_emperor', name: 'Lưng Bài Cửu Thiên Tử Lôi', rarity: 'Chí Tôn', priceLinhThach: 1100, bg: 'from-[#1e1b4b] via-[#312e81] to-[#020617]', border: '#38bdf8', emblem: '雷', fx: 'lightning_pulse', desc: 'Tia sét xanh tím nhấp nháy uy áp Lôi Đạo.' },
  { id: 'card_frost_jade', name: 'Lưng Bài Hàn Băng Tuyết Liên', rarity: 'Tiên Phẩm', priceLinhThach: 800, bg: 'from-[#0c4a6e] via-[#0891b2] to-[#082f49]', border: '#bae6fd', emblem: '冰', fx: 'frost_shine', desc: 'Hàn băng tinh khiết lấp lánh ánh sương tuyết.' },
  { id: 'card_mecha_cyber', name: 'Lưng Bài Cơ Giáp Lõi Xanh', rarity: 'Thần Thoại', priceLinhThach: 1300, bg: 'from-[#18181b] via-[#27272a] to-[#09090b]', border: '#06b6d4', emblem: '⚡', fx: 'cyber_scan', desc: 'Lưng bài hợp kim cơ giáp phát tia quét năng lượng.' }
];

const GAME_WINGS = [
  { id: 'wing_toxic_flower', name: 'Cánh Hoa Độc', rarity: 'Chí Tôn', priceLinhThach: 1200, color: '#a855f7', accent: '#22c55e', desc: 'Đôi cánh hoa mạn đà la tím lục tỏa phấn độc lung linh sau lưng.' },
  { id: 'wing_eagle', name: 'Cánh Ưng Hoàng Kim', rarity: 'Chí Tôn', priceLinhThach: 1500, color: '#f59e0b', accent: '#fef08a', desc: 'Đôi cánh Đại Bàng sải rộng vỗ nhịp uy dũng giữa tầng mây.' },
  { id: 'wing_phoenix', name: 'Cánh Phượng Hoàng Niết Bàn', rarity: 'Siêu Thoát', priceLinhThach: 2400, color: '#ef4444', accent: '#fde047', desc: 'Đôi cánh Phượng Hoàng hỏa diễm bùng cháy rực rỡ.' }
];

const GAME_TAILS = [
  { id: 'tail_nine_fox', name: 'Cửu Vĩ Hồ Ly (9 Đuôi)', rarity: 'Chí Tôn', priceLinhThach: 1100, color: '#f8fafc', accent: '#fb7185', desc: 'Chín chiếc đuôi tuyết hồ phấp phới ánh lửa hoa bỉ ngạn.' },
  { id: 'tail_ink_dragon', name: 'Đuôi Hắc Long Họa Cổ', rarity: 'Siêu Thoát', priceLinhThach: 1400, color: '#1e293b', accent: '#f59e0b', desc: 'Đuôi rồng thủy mặc uốn lượn tỏa kim quang uy nghiêm.' }
];

const GAME_WEAPONS = [
  { id: 'sword_celestial', name: 'Tiên Kiếm Ngọc Bích', rarity: 'Tiên Phẩm', priceLinhThach: 950, image: '/assets/thuymac/accessories/sword_celestial.png', color: '#22d3ee', desc: 'Thanh phi kiếm ngọc bích lơ lửng hộ chủ bên cạnh nhân vật.' },
  { id: 'sword_blood_demon', name: 'Huyết Ma Cự Kiếm', rarity: 'Chí Tôn', priceLinhThach: 1350, color: '#dc2626', desc: 'Ma kiếm huyết sát rực cháy hắc hỏa xoay quanh đạo hữu.' }
];

const GAME_PETS = [
  { id: 'pet_jade_qilin', name: 'Tiểu Kỳ Lân Ngọc Bích', rarity: 'Tiên Phẩm', priceLinhThach: 800, color: '#10b981', accent: '#fde047', desc: 'Linh thú Kỳ Lân chạy lon ton qua lại dưới chân, tăng +10% tốc độ tu vi!' },
  { id: 'pet_snow_fox', name: 'Tiểu Tuyết Hồ Bỉ Ngạn', rarity: 'Chí Tôn', priceLinhThach: 1200, color: '#f8fafc', accent: '#f43f5e', desc: 'Hồ ly tuyết nhỏ nhảy nhót lanh lợi, kéo may mắn khi đánh Boss!' },
  { id: 'pet_mini_dragon', name: 'Tiểu Hắc Long Họa Cổ', rarity: 'Siêu Thoát', priceLinhThach: 1800, color: '#334155', accent: '#f59e0b', desc: 'Rồng mực nhỏ bay lượn qua lại quanh đạo đài, tỏa hào quang cổ họa!' }
];

const BOSS_SKINS = [
  { id: 'boss_skin_default', name: 'Nguyên Bản Thủy Mặc', filter: 'none', glow: '#14b8a6' },
  { id: 'boss_skin_crimson', name: 'Huyết Sát Ma Hóa', filter: 'hue-rotate(-40deg) saturate(1.75) contrast(1.12)', glow: '#ef4444' },
  { id: 'boss_skin_golden', name: 'Hoàng Kim Thái Cổ', filter: 'sepia(0.75) saturate(2.1) brightness(1.08)', glow: '#f59e0b' },
  { id: 'boss_skin_frost', name: 'Hàn Băng Tuyệt Địa', filter: 'hue-rotate(155deg) saturate(1.45) brightness(1.1)', glow: '#38bdf8' }
];

// In-memory live Online Game Rooms for Đánh Bài Tu Tiên & Ma Sói Tu Tiên
const onlineGameRooms = new Map();
const onlineCardGames = new Map();

const savedOnlineRooms = loadDb().onlineGameRooms;
const savedOnlineCardGames = loadDb().onlineCardGames;
if (Array.isArray(savedOnlineRooms)) {
  for (const room of savedOnlineRooms) {
    if (room?.id && Date.now() - (room.updatedAt || 0) < 45 * 60 * 1000) onlineGameRooms.set(room.id, room);
  }
}
if (Array.isArray(savedOnlineCardGames)) {
  for (const [roomId, game] of savedOnlineCardGames) {
    if (onlineGameRooms.has(roomId) && game?.playerIds?.length === 2) onlineCardGames.set(roomId, game);
  }
}

function persistOnlineGameState() {
  const db = loadDb();
  db.onlineGameRooms = [...onlineGameRooms.values()];
  db.onlineCardGames = [...onlineCardGames.entries()];
  saveDb();
}

function pruneOldGameRooms() {
  const cutoff = Date.now() - 45 * 60 * 1000;
  let changed = false;
  for (const [id, room] of onlineGameRooms.entries()) {
    if ((room.updatedAt || 0) < cutoff || (room.players || []).length === 0) {
      onlineGameRooms.delete(id);
      onlineCardGames.delete(id);
      changed = true;
    }
  }
  if (changed) persistOnlineGameState();
}

function ensureGameCosmetics(db) {
  if (!db.gameCosmetics || typeof db.gameCosmetics !== 'object') {
    db.gameCosmetics = {
      avatarFrames: JSON.parse(JSON.stringify(GAME_AVATAR_FRAMES)),
      tableSkins: JSON.parse(JSON.stringify(GAME_TABLE_SKINS)),
      cardSkins: JSON.parse(JSON.stringify(GAME_CARD_SKINS))
    };
  }
  const syncList = (existing, defaults) => {
    const arr = Array.isArray(existing) ? existing : [];
    return defaults.map((def) => {
      const prev = arr.find((x) => x.id === def.id);
      return prev ? { ...def, priceLinhThach: Number(prev.priceLinhThach ?? def.priceLinhThach) } : { ...def };
    });
  };
  db.gameCosmetics.avatarFrames = syncList(db.gameCosmetics.avatarFrames, GAME_AVATAR_FRAMES);
  db.gameCosmetics.tableSkins = syncList(db.gameCosmetics.tableSkins, GAME_TABLE_SKINS);
  db.gameCosmetics.cardSkins = syncList(db.gameCosmetics.cardSkins, GAME_CARD_SKINS);
  return db.gameCosmetics;
}

app.get('/api/game/config', (_req, res) => {
  const db = loadDb();
  const cosmetics = ensureGameCosmetics(db);
  const leaderboard = [...db.users]
    .sort((a, b) => b.realmId - a.realmId || b.exp - a.exp)
    .slice(0, 10)
    .map((u) => ({
      id: u.id,
      displayName: u.displayName,
      avatar: u.avatar,
      equippedFrame: u.equippedFrame || null,
      realmName: (REALMS[u.realmId] || REALMS[0]).name,
      realmColor: (REALMS[u.realmId] || REALMS[0]).color,
      combatPower: computeUserPower(u, db),
      isVip: isUserVipActive(u)
    }));

  res.json({
    realms: REALMS,
    skins: db.skins,
    bosses: db.bosses,
    quests: db.quests,
    avatarPresets: db.avatarPresets,
    avatarFrames: cosmetics.avatarFrames,
    tableSkins: cosmetics.tableSkins,
    cardSkins: cosmetics.cardSkins,
    wings: GAME_WINGS,
    tails: GAME_TAILS,
    weapons: GAME_WEAPONS,
    pets: GAME_PETS,
    bossSkins: BOSS_SKINS,
    techniques: THUY_MAC_TECHNIQUES,
    talents: THUY_MAC_TALENTS,
    sects: THUY_MAC_SECTS,
    sectLeaders: db.sectLeaders || {},
    gameMaintenance: getGameMaintenance(db),
    leaderboard
  });
});

// ==================== ADMIN: GAME SHOP PRICING & GRANT ITEMS / LINH THẠCH ====================
app.get('/api/admin/game/shop-items', requireAdmin, (_req, res) => {
  const db = loadDb();
  const cosmetics = ensureGameCosmetics(db);
  res.json({
    skins: db.skins || [],
    avatarFrames: cosmetics.avatarFrames,
    tableSkins: cosmetics.tableSkins,
    cardSkins: cosmetics.cardSkins
  });
});

app.put('/api/admin/game/shop-items/price', requireAdmin, (req, res) => {
  const { category, itemId, priceLinhThach } = req.body || {};
  const price = Math.max(0, Math.round(Number(priceLinhThach) || 0));
  const db = loadDb();
  const cosmetics = ensureGameCosmetics(db);
  let target = null;
  if (category === 'skin') target = (db.skins || []).find((x) => x.id === itemId);
  else if (category === 'frame') target = cosmetics.avatarFrames.find((x) => x.id === itemId);
  else if (category === 'table') target = cosmetics.tableSkins.find((x) => x.id === itemId);
  else if (category === 'card') target = cosmetics.cardSkins.find((x) => x.id === itemId);

  if (!target) return res.status(404).json({ error: 'Không tìm thấy vật phẩm trong Shop Game.' });
  target.priceLinhThach = price;
  saveDb();
  res.json({ ok: true, item: target, message: `Đã cập nhật giá 【${target.name}】 thành ${price.toLocaleString('vi-VN')} Linh Thạch!` });
});

app.post('/api/admin/game/grant', requireAdmin, (req, res) => {
  const {
    userId,
    linhThach = 0,
    danDuoc = 0,
    doKiepPhu = 0,
    skinIds = [],
    frameIds = [],
    tableSkinIds = [],
    cardSkinIds = [],
    note = ''
  } = req.body || {};
  const db = loadDb();
  const targetUser = (db.users || []).find((u) => u.id === userId);
  if (!targetUser) return res.status(404).json({ error: 'Không tìm thấy tài khoản người chơi!' });

  targetUser.items = targetUser.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  const addLT = Math.round(Number(linhThach) || 0);
  const addDan = Math.round(Number(danDuoc) || 0);
  const addPhu = Math.round(Number(doKiepPhu) || 0);

  if (addLT !== 0) targetUser.items.linhThach = Math.max(0, (targetUser.items.linhThach || 0) + addLT);
  if (addDan !== 0) targetUser.items.danDuoc = Math.max(0, (targetUser.items.danDuoc || 0) + addDan);
  if (addPhu !== 0) targetUser.items.doKiepPhu = Math.max(0, (targetUser.items.doKiepPhu || 0) + addPhu);

  const grantedLabels = [];
  if (addLT > 0) grantedLabels.push(`+${addLT.toLocaleString('vi-VN')} Linh Thạch`);
  if (addDan > 0) grantedLabels.push(`+${addDan.toLocaleString('vi-VN')} Đan Dược`);
  if (addPhu > 0) grantedLabels.push(`+${addPhu.toLocaleString('vi-VN')} Độ Kiếp Phù`);

  const mergeOwned = (key, ids, labelPrefix) => {
    if (!Array.isArray(ids) || !ids.length) return;
    targetUser[key] = Array.isArray(targetUser[key]) ? targetUser[key] : [];
    ids.forEach((id) => {
      if (id && !targetUser[key].includes(id)) {
        targetUser[key].push(id);
        grantedLabels.push(`${labelPrefix}:${id}`);
      }
    });
  };

  mergeOwned('ownedSkins', skinIds, 'Skin');
  mergeOwned('ownedFrames', frameIds, 'Khung');
  mergeOwned('ownedTableSkins', tableSkinIds, 'Bàn');
  mergeOwned('ownedCardSkins', cardSkinIds, 'Bài');

  const summaryText = grantedLabels.length ? grantedLabels.join(', ') : 'Cập nhật kho đồ';
  appendThuyMacLog(targetUser, 'reward', `🎁 Thiên Đạo Admin cấp phát: ${summaryText}${note ? ` (${note})` : ''}`);
  db.notifications = Array.isArray(db.notifications) ? db.notifications : [];
  db.notifications.unshift({
    id: `notif_grant_${Date.now()}`,
    userId: targetUser.id,
    title: '🎁 Nhận Quà Cấp Phát Từ Admin!',
    message: `Admin vừa cấp cho bạn: ${summaryText}${note ? ` • ${note}` : ''}`,
    read: false,
    createdAt: new Date().toISOString()
  });
  saveDb();

  res.json({
    ok: true,
    user: sanitizeUser(targetUser),
    message: `Đã cấp thành công cho ${targetUser.displayName}: ${summaryText}!`
  });
});

app.use('/api/game', (req, res, next) => {
  if (req.method === 'OPTIONS' || (req.method === 'GET' && req.path === '/config')) {
    return next();
  }
  const db = loadDb();
  const maint = getGameMaintenance(db);
  if (!maint.enabled) {
    return next();
  }
  // When maintenance is enabled, only Admin accounts may access /api/game/*
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const payload = token ? verifyToken(token) : null;
  const user = payload ? db.users.find((u) => u.id === payload.userId) : null;
  if (user && user.role === 'admin') {
    return next();
  }
  return res.status(503).json({
    error: maint.message || 'Hệ thống Tu Luyện đang bảo trì, vui lòng quay lại sau!',
    maintenance: true
  });
});

app.get('/api/admin/game/maintenance', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ gameMaintenance: getGameMaintenance(db) });
});

app.put('/api/admin/game/maintenance', requireAdmin, (req, res) => {
  const db = loadDb();
  const maint = getGameMaintenance(db);
  if (typeof req.body?.enabled === 'boolean') {
    maint.enabled = req.body.enabled;
  }
  if (typeof req.body?.message === 'string' && req.body.message.trim()) {
    maint.message = req.body.message.trim().slice(0, 300);
  }
  if (req.body?.durationMinutes !== undefined) {
    const mins = Math.max(0, Math.min(10080, Math.floor(Number(req.body.durationMinutes) || 0)));
    maint.durationMinutes = mins;
  }
  if (maint.enabled) {
    maint.startedAt = new Date().toISOString();
    maint.endAt = maint.durationMinutes > 0
      ? new Date(Date.now() + maint.durationMinutes * 60 * 1000).toISOString()
      : null;
  } else {
    maint.endAt = null;
  }
  maint.updatedAt = new Date().toISOString();
  saveDb();
  res.json({
    gameMaintenance: maint,
    message: maint.enabled
      ? `🔧 Đã BẬT bảo trì Game Tu Luyện${maint.durationMinutes > 0 ? ` (${maint.durationMinutes} phút)` : ' (không giới hạn thời gian)'}!`
      : '🟢 Đã TẮT bảo trì & MỞ LẠI Game Tu Luyện cho toàn bộ người chơi!'
  });
});

app.post('/api/game/wisdom-trial/start', requireAuth, (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  if (req.user.lastWisdomTrialAt === today) {
    return res.status(400).json({ error: 'Đạo hữu đã hoàn thành Khảo nghiệm Đạo Tâm hôm nay. Hãy quay lại vào ngày mai!' });
  }

  const now = Date.now();
  for (const [id, trial] of wisdomTrials) {
    if (trial.expiresAt <= now) wisdomTrials.delete(id);
  }

  const questionPool = [...WISDOM_TRIAL_QUESTIONS];
  for (let i = questionPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questionPool[i], questionPool[j]] = [questionPool[j], questionPool[i]];
  }
  const questions = questionPool.slice(0, 5).map((item) => {
      const options = item.options.map((text, index) => ({ text, index }));
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      return {
        question: item.question,
        options: options.map((option) => option.text),
        correctIndex: options.findIndex((option) => option.index === 0)
      };
    });

  const trialId = crypto.randomUUID();
  for (const [id, trial] of wisdomTrials) {
    if (trial.userId === req.user.id) wisdomTrials.delete(id);
  }
  wisdomTrials.set(trialId, {
    userId: req.user.id,
    questions,
    expiresAt: now + 10 * 60 * 1000
  });

  res.json({
    trialId,
    questions: questions.map(({ question, options }) => ({ question, options })),
    expiresInSeconds: 600
  });
});

app.post('/api/game/wisdom-trial/submit', requireAuth, (req, res) => {
  const { trialId, answers } = req.body;
  const trial = wisdomTrials.get(trialId);
  if (!trial || trial.userId !== req.user.id) {
    return res.status(404).json({ error: 'Lượt khảo nghiệm không tồn tại hoặc đã hết hạn. Hãy bắt đầu lượt mới.' });
  }
  if (trial.expiresAt <= Date.now()) {
    wisdomTrials.delete(trialId);
    return res.status(410).json({ error: 'Lượt khảo nghiệm đã hết hạn. Hãy bắt đầu lượt mới.' });
  }
  if (
    !Array.isArray(answers) ||
    answers.length !== trial.questions.length ||
    answers.some((answer) => !Number.isInteger(answer) || answer < 0 || answer > 3)
  ) {
    return res.status(400).json({ error: 'Câu trả lời không hợp lệ. Vui lòng chọn một đáp án cho mỗi câu.' });
  }

  const today = new Date().toISOString().slice(0, 10);
  if (req.user.lastWisdomTrialAt === today) {
    wisdomTrials.delete(trialId);
    return res.status(400).json({ error: 'Đạo hữu đã nhận thưởng khảo nghiệm hôm nay.' });
  }

  const correctCount = answers.reduce(
    (total, answer, index) => total + (answer === trial.questions[index].correctIndex ? 1 : 0),
    0
  );
  const expGain = Math.round(correctCount * 20 * getVipMultiplier(req.user));
  req.user.exp += expGain;
  req.user.lastWisdomTrialAt = today;
  wisdomTrials.delete(trialId);
  saveDb();

  res.json({
    correctCount,
    totalQuestions: trial.questions.length,
    rewards: { exp: expGain },
    user: sanitizeUser(req.user),
    message: `Khảo nghiệm hoàn tất: đúng ${correctCount}/${trial.questions.length} câu, nhận +${expGain} Tu Vi!`
  });
});

function beginMeditation(req, res, { kind, mode = 'normal', durationMinutes = 10 }) {
  const duration = Number(durationMinutes);
  if (!isValidMeditationDuration(duration)) {
    return res.status(400).json({ error: 'Thời gian bế quan chỉ được chọn 10, 15, 50 phút hoặc 1 giờ.' });
  }
  if (req.user.meditationSession) {
    return res.status(409).json({ error: 'Đạo hữu đang trong một lần bế quan. Hoàn tất hoặc hủy lần đó trước.' });
  }

  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  if (kind === 'thuymac' && mode === 'array' && (req.user.items.linhThach || 0) < 10) {
    return res.status(400).json({ error: `Cần 10 Linh Thạch để kích hoạt Tụ Linh Trận! Hiện có ${req.user.items.linhThach || 0} Linh Thạch.` });
  }
  if (kind === 'thuymac' && mode === 'array') req.user.items.linhThach -= 10;

  req.user.meditationSession = {
    id: `med_${crypto.randomUUID()}`,
    kind,
    mode,
    durationMinutes: duration,
    durationSeconds: duration * 60,
    elapsedSeconds: 0,
    lastHeartbeatAt: Date.now()
  };
  saveDb();
  return res.json({
    user: sanitizeUser(req.user),
    message: `Bế quan ${duration === 60 ? '1 giờ' : `${duration} phút`} đã bắt đầu. Thời gian chỉ trôi khi đạo hữu đang trực tuyến.`
  });
}

app.post('/api/game/meditate', requireAuth, (req, res) => {
  const action = String(req.body?.action || 'start');
  if (action === 'start') {
    return beginMeditation(req, res, {
      kind: 'classic',
      durationMinutes: req.body?.durationMinutes || 10
    });
  }

  const session = req.user.meditationSession;
  if (!session) return res.status(400).json({ error: 'Không có lần bế quan nào đang diễn ra.' });
  if (req.body?.sessionId && req.body.sessionId !== session.id) {
    return res.status(409).json({ error: 'Lần bế quan đã thay đổi. Hãy tải lại trạng thái nhân vật.' });
  }

  if (action === 'heartbeat') {
    const completed = recordMeditationHeartbeat(session);
    saveDb();
    return res.json({
      user: sanitizeUser(req.user),
      completed
    });
  }

  if (action !== 'claim') return res.status(400).json({ error: 'Thao tác bế quan không hợp lệ.' });
  if (session.elapsedSeconds < session.durationSeconds) {
    return res.status(400).json({ error: 'Thời gian bế quan chưa hoàn tất.' });
  }

  let expGain = 0;
  let linhThachGain = 0;
  let danDuocGain = 0;
  let reincarnated = false;
  const vipMultiplier = getVipMultiplier(req.user);
  if (session.kind === 'thuymac') {
    const tm = ensureThuyMacState(req.user);
    const techSpeedBonus = tm.techniques.reduce((sum, id) => {
      const technique = THUY_MAC_TECHNIQUES.find((item) => item.id === id);
      return sum + (technique ? technique.expBonusPct : 0);
    }, 0);
    const baseExp = 35 + (tm.stats.ngoTinh || 12) * 3 + (req.user.realmId || 0) * 18;
    const modeMultiplier = session.mode === 'array' ? 3 : 1;
    expGain = Math.round(
      baseExp *
      (1 + techSpeedBonus / 100) *
      vipMultiplier *
      (session.durationMinutes / 10) *
      modeMultiplier
    );
    tm.age = (Number(tm.age) || 18) + 1;
    if (tm.age >= tm.maxAge) {
      tm.reincarnations = (tm.reincarnations || 0) + 1;
      tm.age = 18;
      tm.stats.ngoTinh += 2;
      tm.stats.tamCanh += 2;
      reincarnated = true;
      appendThuyMacLog(req.user, 'milestone', `Đại hạn đã tới! Đạo hữu chuyển thế trọng tu lần thứ ${tm.reincarnations} (giữ nguyên Cảnh Giới & Tu Vi, +2 Ngộ Tính, +2 Tâm Cảnh).`);
    }

    const luckChance = Math.min(0.45, 0.16 + (tm.stats.khiVan || 12) * 0.005);
    if (Math.random() < luckChance) {
      linhThachGain = session.mode === 'array' ? crypto.randomInt(2, 6) : crypto.randomInt(1, 3);
      req.user.items.linhThach = (req.user.items.linhThach || 0) + linhThachGain;
    }
    if (Math.random() < 0.25) {
      const keys = ['canCot', 'ngoTinh', 'khiVan', 'tamCanh'];
      const picked = keys[crypto.randomInt(0, keys.length)];
      tm.stats[picked] = (tm.stats[picked] || 12) + 1;
    }
    appendThuyMacLog(
      req.user,
      session.mode === 'array' ? 'array' : 'train',
      `Bế quan ${session.durationMinutes} phút${session.mode === 'array' ? ' trong Tụ Linh Trận' : ''}. Thu hoạch +${expGain} Tu Vi${linhThachGain ? `, +${linhThachGain} Linh Thạch` : ''}.`
    );
  } else {
    expGain = Math.round((25 + req.user.realmId * 12) * vipMultiplier * (session.durationMinutes / 10));
    danDuocGain = Math.random() < 0.2 ? 1 : 0;
    req.user.items.danDuoc = (req.user.items.danDuoc || 0) + danDuocGain;
    req.user.questCounts = req.user.questCounts || {};
    req.user.questCounts.meditate = (req.user.questCounts.meditate || 0) + 1;
  }

  req.user.exp = (Number(req.user.exp) || 0) + expGain;
  delete req.user.meditationSession;
  saveDb();
  return res.json({
    user: sanitizeUser(req.user),
    rewards: { exp: expGain, linhThach: linhThachGain, danDuoc: danDuocGain, reincarnated },
    message: `Bế quan hoàn tất! +${expGain} Tu Vi${linhThachGain ? `, +${linhThachGain} Linh Thạch` : ''}${danDuocGain ? ', +1 Đan Dược' : ''}${reincarnated ? ', chuyển thế thành công' : ''}.`
  });
});

app.post('/api/game/use-pill', requireAuth, (req, res) => {
  if ((req.user.items.danDuoc || 0) < 1) {
    return res.status(400).json({ error: 'Túi trữ vật không còn Đan Dược! Hãy đọc truyện, làm nhiệm vụ hoặc săn Boss để thu thập.' });
  }
  req.user.items.danDuoc -= 1;
  const expGain = Math.round((120 + req.user.realmId * 45) * getVipMultiplier(req.user));
  req.user.exp += expGain;
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    expGain,
    message: `Luyện hóa thành công 1 viên Tuyệt Phẩm Đan Dược! Tu vi tăng vọt +${expGain}!`
  });
});

app.post('/api/game/breakthrough', requireAuth, (req, res) => {
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  let realmProgress = ensureRealmProgress(req.user, REALMS);
  if (!REALMS[req.user.realmId + 1]) {
    return res.status(400).json({ error: 'Đạo hữu đã đạt tới Đế Hư Không tối thượng!' });
  }

  let subLevelsGained = 0;
  let majorRealmsGained = 0;
  let lastMajorRealm = null;
  let blockedByItemsMsg = '';

  // Auto-breakthrough ALL affordable sub-realms & major realms in ONE click based on current EXP!
  let safety = 0;
  while (safety < 1200) {
    safety += 1;
    realmProgress = ensureRealmProgress(req.user, REALMS);
    const nextRealm = REALMS[req.user.realmId + 1];
    if (!nextRealm) break;

    if (!realmProgress.isPeak) {
      const expRequired = Math.max(1, Number(realmProgress.nextExpRequired) || 1);
      if ((Number(req.user.exp) || 0) >= expRequired) {
        req.user.exp = (Number(req.user.exp) || 0) - expRequired;
        req.user.realmSubrealmIndex += 1;
        subLevelsGained += 1;
        continue;
      }
      break;
    }

    // At peak: attempt major realm tribulation if materials suffice
    const reqItems = nextRealm.itemsRequired || {};
    const needLT = reqItems.linhThach || 0;
    const needDan = reqItems.danDuoc || 0;
    const needPhu = reqItems.doKiepPhu || 0;
    if (
      (req.user.items.linhThach || 0) >= needLT &&
      (req.user.items.danDuoc || 0) >= needDan &&
      (req.user.items.doKiepPhu || 0) >= needPhu
    ) {
      req.user.items.linhThach -= needLT;
      req.user.items.danDuoc -= needDan;
      req.user.items.doKiepPhu -= needPhu;
      req.user.realmId += 1;
      req.user.realmSubrealmIndex = 0;
      majorRealmsGained += 1;
      lastMajorRealm = nextRealm;
      continue;
    }
    blockedByItemsMsg = `Đạt đỉnh phong ${REALMS[req.user.realmId]?.name || ''}! Thiếu vật phẩm Độ Kiếp lên ${nextRealm.name}: cần ${needLT} Linh Thạch, ${needDan} Đan Dược, ${needPhu} Độ Kiếp Phù.`;
    break;
  }

  if (subLevelsGained === 0 && majorRealmsGained === 0) {
    if (blockedByItemsMsg) {
      return res.status(400).json({ error: blockedByItemsMsg });
    }
    return res.status(400).json({
      error: `Tu vi chưa đủ đột phá tiểu cảnh giới! Cần ${realmProgress.nextExpRequired} Tu Vi (hiện có ${req.user.exp}).`
    });
  }

  const finalProgress = ensureRealmProgress(req.user, REALMS);
  const finalRealm = REALMS[req.user.realmId] || REALMS[0];

  if (majorRealmsGained > 0 && lastMajorRealm) {
    const db = loadDb();
    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: req.user.id,
      title: `Độ Kiếp Thành Công: ${finalRealm.name}!`,
      message: `Chúc mừng đạo hữu đột phá thẳng +${majorRealmsGained} đại cảnh giới & +${subLevelsGained} tiểu tầng, tiến vào [${finalRealm.stepName} - ${finalRealm.name}]!`,
      type: 'game',
      createdAt: new Date().toISOString(),
      readBy: []
    });
  }
  saveDb();

  const msgParts = [`Đột phá thành công!`];
  if (majorRealmsGained > 0) msgParts.push(`+${majorRealmsGained} đại cảnh giới`);
  if (subLevelsGained > 0) msgParts.push(`+${subLevelsGained} tiểu tầng`);
  msgParts.push(`→ Hiện đạt ${finalRealm.name} (${finalProgress.stageName}, ${finalProgress.star} sao)!`);
  if (blockedByItemsMsg) msgParts.push(blockedByItemsMsg);

  res.json({
    success: true,
    newRealm: lastMajorRealm || undefined,
    realmProgress: finalProgress,
    subLevelsGained,
    majorRealmsGained,
    user: sanitizeUser(req.user),
    message: msgParts.join(' ')
  });
});

app.post('/api/game/skins/buy', requireAuth, (req, res) => {
  const { skinId } = req.body;
  const db = loadDb();
  const skin = db.skins.find((s) => s.id === skinId);
  if (!skin) return res.status(404).json({ error: 'Không tìm thấy Pháp Y / Skin này.' });

  req.user.ownedSkins = Array.isArray(req.user.ownedSkins) ? req.user.ownedSkins : ['skin_default'];
  if (req.user.ownedSkins.includes(skin.id)) {
    return res.status(400).json({ error: 'Đạo hữu đã sở hữu Skin này rồi!' });
  }

  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  const costLT = Number(skin.priceLinhThach ?? skin.price ?? 0);
  if ((req.user.items.linhThach || 0) < costLT) {
    return res.status(400).json({
      error: `Không đủ Linh Thạch! Cần ${costLT.toLocaleString('vi-VN')} Linh Thạch (hiện có ${(req.user.items.linhThach || 0).toLocaleString('vi-VN')}).`
    });
  }
  req.user.items.linhThach = Math.max(0, (req.user.items.linhThach || 0) - costLT);

  req.user.ownedSkins.push(skin.id);
  req.user.equippedSkin = skin.id;
  appendThuyMacLog(req.user, 'milestone', `Sở hữu Pháp Y 【${skin.name}】 (-${costLT.toLocaleString('vi-VN')} Linh Thạch)!`);
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    message: `Đã sở hữu và trang bị pháp y [${skin.name}]!`
  });
});

app.post('/api/game/skins/equip', requireAuth, (req, res) => {
  const { skinId, equippedAccessory } = req.body;
  if (skinId) {
    req.user.ownedSkins = Array.isArray(req.user.ownedSkins) ? req.user.ownedSkins : ['skin_default'];
    if (req.user.role !== 'admin' && !req.user.ownedSkins.includes(skinId)) {
      return res.status(400).json({ error: 'Đạo hữu chưa sở hữu Mô Hình này!' });
    }
    if (req.user.role === 'admin' && !req.user.ownedSkins.includes(skinId)) {
      req.user.ownedSkins.push(skinId);
    }
    req.user.equippedSkin = skinId;
  }
  if (equippedAccessory !== undefined) {
    req.user.equippedAccessory = equippedAccessory;
  }
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: 'Đã trang bị Mô Hình & Pháp Khí Hộ Đạo!' });
});

app.post('/api/game/quests/claim', requireAuth, (req, res) => {
  const { questId } = req.body;
  const db = loadDb();
  const quest = db.quests.find((q) => q.id === questId);
  if (!quest) return res.status(404).json({ error: 'Không tìm thấy nhiệm vụ.' });

  if (req.user.claimedQuests.includes(quest.id)) {
    return res.status(400).json({ error: 'Nhiệm vụ này đã nhận thưởng rồi!' });
  }

  const progress = req.user.questCounts[quest.type] || 0;
  if (progress < quest.target) {
    return res.status(400).json({ error: `Chưa hoàn thành yêu cầu (${progress}/${quest.target})!` });
  }

  req.user.claimedQuests.push(quest.id);
  req.user.exp += quest.rewards.exp || 0;
  req.user.items.danDuoc += quest.rewards.danDuoc || 0;
  req.user.items.doKiepPhu += quest.rewards.doKiepPhu || 0;
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    rewards: quest.rewards,
    message: `Nhận thưởng nhiệm vụ [${quest.title}] thành công!`
  });
});

app.post('/api/game/checkin', requireAuth, (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  if (req.user.lastCheckIn === today) {
    return res.status(400).json({ error: 'Hôm nay đạo hữu đã Điểm Danh nhận bổng lộc rồi!' });
  }
  req.user.lastCheckIn = today;
  const mult = getVipMultiplier(req.user);
  const exp = Math.round(100 * mult);
  req.user.exp += exp;
  req.user.items.danDuoc += 2;
  saveDb();
  res.json({
    user: sanitizeUser(req.user),
    message: `Điểm danh thành công! Nhận +${exp} Tu Vi và +2 Đan Dược!`
  });
});

const cardBotRequestTimes = new Map();

app.post('/api/game/card-bot', requireAuth, async (req, res) => {
  if (!isValidGeminiApiKey(GEMINI_API_KEY)) {
    return res.status(503).json({ error: 'AI Gemini chưa được cấu hình trên máy chủ.' });
  }

  const now = Date.now();
  const recentRequests = (cardBotRequestTimes.get(req.user.id) || []).filter((timestamp) => now - timestamp < 60000);
  if (recentRequests.length >= 30) {
    return res.status(429).json({ error: 'AI đánh bài đang được gọi quá nhanh. Vui lòng chờ một phút rồi thử lại.' });
  }
  recentRequests.push(now);
  cardBotRequestTimes.set(req.user.id, recentRequests);
  if (cardBotRequestTimes.size > 5000) {
    for (const [userId, timestamps] of cardBotRequestTimes) {
      if (!timestamps.some((timestamp) => now - timestamp < 60000)) cardBotRequestTimes.delete(userId);
    }
  }

  const mode = String(req.body?.mode || '');
  const hand = Array.isArray(req.body?.hand) ? req.body.hand.slice(0, 13) : [];
  if (!['tlmn', 'tlmb', 'samloc'].includes(mode) || hand.length === 0) {
    return res.status(400).json({ error: 'Trạng thái ván bài không hợp lệ.' });
  }

  const safeHand = hand.map((card) => ({
    id: String(card?.id || '').slice(0, 32),
    rank: String(card?.rank || '').slice(0, 3),
    suit: String(card?.suit || '').slice(0, 12),
    val: Number(card?.val) || 0
  }));
  if (safeHand.some((card) => !card.id || card.val < 3 || card.val > 15) ||
      new Set(safeHand.map((card) => card.id)).size !== safeHand.length) {
    return res.status(400).json({ error: 'Danh sách bài trên tay không hợp lệ.' });
  }

  const combo = req.body?.tableCombo;
  const safeCombo = combo && typeof combo === 'object'
    ? {
        type: String(combo.type || '').slice(0, 24),
        label: String(combo.label || '').slice(0, 60),
        high: Number(combo.high) || 0,
        cards: Array.isArray(combo.cards)
          ? combo.cards.slice(0, 5).map((card) => ({
              rank: String(card?.rank || '').slice(0, 3),
              suit: String(card?.suit || '').slice(0, 12),
              val: Number(card?.val) || 0
            }))
          : []
      }
    : null;
  const prompt = `Bạn là đối thủ chơi bài ${mode === 'samloc' ? 'Sâm Lốc' : mode === 'tlmb' ? 'Tiến Lên Miền Bắc' : 'Tiến Lên Miền Nam'}.
Chọn nước đi chiến thuật từ đúng các lá trong hand. Nếu tableCombo là null thì phải mở lượt bằng bài hợp lệ; nếu không có cách chặn hợp lệ thì được bỏ lượt.
Ưu tiên nước đi hợp luật, giữ lại lá lớn và bộ mạnh khi có thể. Luật chi tiết sẽ được kiểm tra lại bởi trò chơi.
Trả duy nhất JSON: {"pass":boolean,"cardIds":["id"],"reason":"ngắn gọn"}.
Khi pass=true, cardIds phải là mảng rỗng. Không bịa id.
hand=${JSON.stringify(safeHand)}
tableCombo=${JSON.stringify(safeCombo)}`;

  try {
    const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.25 }
      }),
      signal: AbortSignal.timeout(10000)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error(`Gemini card bot failed (HTTP ${response.status}):`, payload?.error?.message || 'No provider details.');
      return res.status(502).json({ error: 'Gemini chưa thể chọn nước đi lúc này.' });
    }

    const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('\n') || '';
    const move = parseGeminiCardMove(text, safeHand);
    return res.json(move);
  } catch (error) {
    console.error('Gemini card bot request failed:', error.name);
    return res.status(502).json({ error: 'Không thể nhận nước đi từ Gemini; hãy dùng bot thường hoặc thử lại.' });
  }
});

app.post('/api/game/dothach', requireAuth, (_req, res) => {
  return res.status(400).json({ error: 'Đã tắt hệ thống cắt Nguyên Thạch để Linh Thạch chỉ dùng mở khóa xem phim.' });
  const roll = Math.random();
  let prizeMsg = '';
  if (roll < 0.18) {
    const win = cost * 3;
    req.user.items.linhThach += win;
    req.user.items.doKiepPhu += 2;
    prizeMsg = `🎉 ĐẠI BẠO! Cắt trúng Cực Phẩm Thần Nguyên: +${win} Tinh Thạch & +2 Độ Kiếp Phù!`;
  } else if (roll < 0.55) {
    const win = Math.round(cost * 1.5);
    req.user.items.linhThach += win;
    req.user.items.danDuoc += 1;
    prizeMsg = `✨ Cắt trúng Băng Chủng Linh Ngọc: +${win} Tinh Thạch & +1 Đan Dược!`;
  } else {
    const expGain = cost * 2;
    req.user.exp += expGain;
    prizeMsg = `💨 Phế thạch hóa tro, nhưng hấp thu tàn dư linh khí nhận +${expGain} Tu Vi!`;
  }
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: prizeMsg });
});

app.post('/api/game/world-activity', requireAuth, (req, res) => {
  const { activity } = req.body; // 'fishing' | 'bell' | 'hotspring'
  if (activity === 'herb' || activity === 'alchemy') {
    return res.status(400).json({ error: 'Hãy dùng giao diện Linh Điền và Đan Lò để gieo, thu hoạch hoặc luyện đan.' });
  }
  const mult = getVipMultiplier(req.user);
  let expGain = 0;
  let stoneGain = 0;
  let pillGain = 0;
  let phuGain = 0;
  let msg = '';

  if (activity === 'fishing') {
    const rare = Math.random() < 0.25;
    expGain = Math.round((rare ? 90 : 40) * mult);
    stoneGain = Math.round((rare ? 45 : 18) * mult);
    if (rare) phuGain = 1;
    msg = rare
      ? `🎣 Câu trúng Thái Cổ Kim Long Ngư! +${expGain} Tu Vi, +${stoneGain} Tinh Thạch, +1 Độ Kiếp Phù!`
      : `🐟 Câu được Thanh Ngọc Linh Ngư! +${expGain} Tu Vi, +${stoneGain} Tinh Thạch!`;
  } else if (activity === 'bell') {
    expGain = Math.round(65 * mult);
    msg = `🔔 Tiếng Đại Hồng Chung Thái Hư Điện vang vọng cửu thiên! Đạo tâm thông suốt +${expGain} Tu Vi!`;
  } else {
    expGain = Math.round(30 * mult);
    stoneGain = Math.round(10 * mult);
    msg = `♨️ Ngâm Linh Tuyền hấp thu thiên địa linh khí: +${expGain} Tu Vi, +${stoneGain} Tinh Thạch!`;
  }

  req.user.exp += expGain;
  req.user.items.danDuoc += pillGain;
  req.user.items.doKiepPhu += phuGain;
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    rewards: { exp: expGain, linhThach: stoneGain, danDuoc: pillGain, doKiepPhu: phuGain },
    message: msg
  });
});

app.get('/api/game/herb-garden', requireAuth, (req, res) => {
  const garden = ensureHerbGarden(req.user);
  saveDb();
  return res.json({ user: sanitizeUser(req.user), garden });
});

app.post('/api/game/herb-garden/plant', requireAuth, (req, res) => {
  const result = plantHerb(req.user, String(req.body?.plotId || ''));
  if (result.error) return res.status(400).json({ error: result.error });

  saveDb();
  return res.json({
    user: sanitizeUser(req.user),
    garden: result.garden,
    plantingCost: result.plantingCost,
    readyAt: result.readyAt,
    message: 'Đã gieo Linh Thảo, cây sẽ chín sau 10 phút kể cả khi đạo hữu offline.'
  });
});

app.post('/api/game/herb-garden/harvest', requireAuth, (req, res) => {
  const result = harvestHerb(req.user, String(req.body?.plotId || ''));
  if (result.error) return res.status(400).json({ error: result.error });

  saveDb();
  return res.json({
    user: sanitizeUser(req.user),
    garden: result.garden,
    herbs: result.herbs,
    message: `Thu hoạch thành công +${result.herbs} Linh Thảo.`
  });
});

app.post('/api/game/herb-garden/brew', requireAuth, (req, res) => {
  const result = brewHerbPill(req.user);
  if (result.error) return res.status(400).json({ error: result.error });

  saveDb();
  return res.json({
    user: sanitizeUser(req.user),
    garden: result.garden,
    danDuoc: result.danDuoc,
    message: `Luyện đan thành công: dùng ${result.herbsUsed} Linh Thảo nhận +${result.danDuoc} Đan Dược.`
  });
});

// ==================== ONLINE PVP PK MATCHMAKING ====================
const pvpQueue = [];
const pvpMatches = new Map();
const PVP_MATCHMAKING_WINDOW_MS = 1200;
const PVP_QUEUE_STALE_MS = 30000;

function buildPvpFighter(u) {
  const canCot = u?.thuyMac?.stats?.canCot || 12;
  const maxHp = Math.max(300, 220 + canCot * 18);
  return {
    userId: u.id,
    name: u.displayName || u.username || 'Đạo Hữu',
    equippedSkin: u.equippedSkin || 'skin_default',
    combatPower: Math.max(150, Number(u.combatPower) || 180),
    maxHp,
    hp: maxHp,
    mp: 100,
    guarding: false
  };
}

function findUserPvpMatch(userId) {
  for (const m of pvpMatches.values()) {
    if (m.players.some((p) => p.userId === userId)) return m;
  }
  return null;
}

function prunePvpQueue(now = Date.now()) {
  for (let i = pvpQueue.length - 1; i >= 0; i -= 1) {
    const ticket = pvpQueue[i];
    if (now - ticket.lastSeenAt > PVP_QUEUE_STALE_MS || findUserPvpMatch(ticket.userId)) {
      pvpQueue.splice(i, 1);
    }
  }
}

function createPvpMatch(user1, user2) {
  const matchId = `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const match = {
    id: matchId,
    players: [buildPvpFighter(user1), buildPvpFighter(user2)],
    turnUserId: user1.id,
    winnerId: null,
    lastLog: `⚔️ ${user1.displayName || user1.username} chạm trán ${user2.displayName || user2.username} trên Luận Kiếm Đài!`,
    updatedAt: Date.now()
  };
  pvpMatches.set(matchId, match);
  return match;
}

function runPvpMatchmaking() {
  const now = Date.now();
  prunePvpQueue(now);
  const db = loadDb();
  let pair = pickRandomPvpPair(pvpQueue, now, PVP_MATCHMAKING_WINDOW_MS);

  while (pair) {
    const [ticket1, ticket2] = pair;
    const pairUserIds = new Set([ticket1.userId, ticket2.userId]);
    for (let i = pvpQueue.length - 1; i >= 0; i -= 1) {
      if (pairUserIds.has(pvpQueue[i].userId)) pvpQueue.splice(i, 1);
    }

    const user1 = db.users.find((user) => user.id === ticket1.userId);
    const user2 = db.users.find((user) => user.id === ticket2.userId);
    if (user1 && user2 && user1.id !== user2.id) {
      createPvpMatch(user1, user2);
    }

    pair = pickRandomPvpPair(pvpQueue, now, PVP_MATCHMAKING_WINDOW_MS);
  }
}

setInterval(() => {
  try {
    runPvpMatchmaking();
  } catch (error) {
    console.error('PvP matchmaking failed:', error);
  }
}, 500);

app.get('/api/game/pvp/status', requireAuth, (req, res) => {
  const now = Date.now();
  prunePvpQueue(now);
  const match = findUserPvpMatch(req.user.id);
  if (match) return res.json({ state: 'matched', match, queueCount: pvpQueue.length });
  const ticket = pvpQueue.find((q) => q.userId === req.user.id);
  const queued = Boolean(ticket);
  if (ticket) ticket.lastSeenAt = now;
  return res.json({ state: queued ? 'queued' : 'idle', match: null, queueCount: pvpQueue.length });
});

app.post('/api/game/pvp/queue', requireAuth, (req, res) => {
  const existing = findUserPvpMatch(req.user.id);
  if (existing) return res.json({ state: 'matched', match: existing, message: 'Đang trong trận PK!' });

  const now = Date.now();
  const ticket = pvpQueue.find((q) => q.userId === req.user.id);
  if (ticket) {
    ticket.lastSeenAt = now;
  } else {
    pvpQueue.push({ userId: req.user.id, joinedAt: now, lastSeenAt: now });
  }
  return res.json({ state: 'queued', match: null, queueCount: pvpQueue.length, message: '⏳ Đã vào hàng chờ PK, đang ghép ngẫu nhiên với đạo hữu cùng tìm trận...' });
});

app.post('/api/game/pvp/leave', requireAuth, (req, res) => {
  prunePvpQueue();
  const idx = pvpQueue.findIndex((q) => q.userId === req.user.id);
  if (idx >= 0) pvpQueue.splice(idx, 1);
  const match = findUserPvpMatch(req.user.id);
  if (match) {
    if (!match.winnerId) {
      const opp = match.players.find((p) => p.userId !== req.user.id);
      if (opp) {
        match.winnerId = opp.userId;
        match.lastLog = `🏳️ ${req.user.displayName || req.user.username} đã rời đài! ${opp.name} thắng cuộc.`;
      }
    }
    pvpMatches.delete(match.id);
  }
  return res.json({ ok: true });
});

app.post('/api/game/pvp/action', requireAuth, (req, res) => {
  const { matchId, moveName, mult = 1, mpCost = 0, healPct = 0, guard = false } = req.body || {};
  const match = pvpMatches.get(matchId);
  if (!match) return res.status(404).json({ error: 'Trận PK không tồn tại hoặc đã kết thúc.' });
  if (match.winnerId) return res.json({ match });
  if (match.turnUserId !== req.user.id) return res.status(400).json({ error: 'Chưa đến lượt của bạn!' });

  const me = match.players.find((p) => p.userId === req.user.id);
  const opp = match.players.find((p) => p.userId !== req.user.id);
  if (!me || !opp) return res.status(400).json({ error: 'Thiếu người chơi.' });

  const cost = Math.max(0, Number(mpCost) || 0);
  if (me.mp < cost) return res.status(400).json({ error: 'Không đủ Linh Lực (MP)!' });
  me.mp = Math.min(100, me.mp - cost + (cost === 0 ? 18 : 10));
  me.guarding = Boolean(guard);

  let logParts = [`✨ ${me.name} tung 【${moveName || 'Kiếm Khí'}】`];
  if (healPct > 0) {
    const heal = Math.round(me.maxHp * Number(healPct));
    me.hp = Math.min(me.maxHp, me.hp + heal);
    logParts.push(`hồi +${heal} HP`);
  }
  if (Number(mult) > 0) {
    const baseDmg = Math.round(me.combatPower * Number(mult) * 0.28 * (0.9 + Math.random() * 0.2));
    const dmg = Math.max(15, opp.guarding ? Math.round(baseDmg * 0.55) : baseDmg);
    opp.hp = Math.max(0, opp.hp - dmg);
    opp.guarding = false;
    logParts.push(`gây -${dmg} sát thương cho ${opp.name}!`);
  }

  if (opp.hp <= 0) {
    match.winnerId = me.userId;
    logParts.push(`🏆 ${me.name} TOÀN THẮNG!`);
    const winnerUser = db.users.find((u) => u.id === me.userId);
    if (winnerUser) {
      winnerUser.exp = (Number(winnerUser.exp) || 0) + 150;
      winnerUser.items = winnerUser.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
      winnerUser.items.linhThach = (Number(winnerUser.items.linhThach) || 0) + 25;
      saveDb();
    }
  } else {
    match.turnUserId = opp.userId;
  }

  match.lastLog = logParts.join(' ');
  match.updatedAt = Date.now();
  return res.json({ match });
});

app.post('/api/game/boss/victory', requireAuth, (req, res) => {
  const { bossId } = req.body;
  const db = loadDb();
  const boss = db.bosses.find((b) => b.id === bossId);
  if (!boss) return res.status(404).json({ error: 'Không tìm thấy Yêu Vương này!' });

  const victory = recordBossDefeat(db.bosses, req.user, bossId);
  if (victory.status === 'locked') {
    return res.status(403).json({
      error: `Hãy đánh bại ${victory.nextBoss?.name || 'Yêu Vương trước'} trước khi khiêu chiến boss này.`
    });
  }
  const rollBlackDragonDrop = () => {
    req.user.thuyMac = req.user.thuyMac || {};
    if (!Array.isArray(req.user.thuyMac.learnedSkills)) req.user.thuyMac.learnedSkills = [];
    if (!req.user.thuyMac.learnedSkills.includes('skill_black_dragon_slash') && Math.random() < 0.10) {
      req.user.thuyMac.learnedSkills.push('skill_black_dragon_slash');
      saveDb();
      return true;
    }
    return false;
  };

  if (victory.status === 'already_defeated') {
    const droppedSkill = rollBlackDragonDrop();
    return res.json({
      user: sanitizeUser(req.user),
      rewards: { exp: 0, linhThach: 0, danDuoc: 0, doKiepPhu: 0 },
      alreadyDefeated: true,
      droppedSkill: droppedSkill ? 'skill_black_dragon_slash' : null,
      message: droppedSkill
        ? `🐉 CƠ DUYÊN NGHỊCH THIÊN (10%)! Từ xác [${boss.name}] rơi ra tuyệt kỹ 【Hắc Long Diệt Thiên Trảm】! Đã lĩnh hội!`
        : `Đạo hữu đã trảm diệt [${boss.name}] trước đó.`
    });
  }

  const mult = getVipMultiplier(req.user);
  const rewards = {
    exp: Math.round(boss.rewards.exp * mult),
    linhThach: Number(boss.rewards?.linhThach) || 0,
    danDuoc: Number(boss.rewards?.danDuoc) || 0,
    doKiepPhu: Number(boss.rewards?.doKiepPhu) || 0
  };

  req.user.exp = (Number(req.user.exp) || 0) + rewards.exp;
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  req.user.items.linhThach = (Number(req.user.items.linhThach) || 0) + rewards.linhThach;
  req.user.items.danDuoc = (Number(req.user.items.danDuoc) || 0) + rewards.danDuoc;
  req.user.items.doKiepPhu = (Number(req.user.items.doKiepPhu) || 0) + rewards.doKiepPhu;
  req.user.questCounts = req.user.questCounts || {};
  req.user.questCounts.boss = (req.user.questCounts.boss || 0) + 1;
  const droppedSkill = rollBlackDragonDrop();
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    rewards,
    droppedSkill: droppedSkill ? 'skill_black_dragon_slash' : null,
    message: droppedSkill
      ? `🏆 Toàn thắng [${boss.name}]! +${rewards.exp} Tu Vi, +${rewards.linhThach} Linh Thạch & RƠI TUYỆT KỸ 【Hắc Long Diệt Thiên Trảm】 (10%)!`
      : `🏆 Toàn thắng [${boss.name}]! Nhận +${rewards.exp} Tu Vi, +${rewards.linhThach} Linh Thạch, +${rewards.danDuoc} Đan Dược, +${rewards.doKiepPhu} Độ Kiếp Phù!`
  });
});

// ==================== THỦY MẶC TIÊN ĐỒ (TA MÔ PHỎNG TU TIÊN) ====================
app.post('/api/game/thuymac/train', requireAuth, (req, res) => {
  const mode = String(req.body?.mode || 'normal');
  if (!['normal', 'array'].includes(mode)) {
    return res.status(400).json({ error: 'Phương thức bế quan không hợp lệ.' });
  }
  return beginMeditation(req, res, {
    kind: 'thuymac',
    mode,
    durationMinutes: req.body?.durationMinutes || 10
  });
});

app.post('/api/game/thuymac/adventure', requireAuth, (req, res) => {
  const tm = ensureThuyMacState(req.user);
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  if (tm.activeEvent) {
    return res.json({ user: sanitizeUser(req.user), event: tm.activeEvent, message: 'Đạo hữu đang có một kỳ ngộ chưa giải quyết!' });
  }

  const cost = 5;
  if ((req.user.items.linhThach || 0) < cost) {
    return res.status(400).json({ error: `Cần ${cost} Linh Thạch làm lộ phí du lịch hồng trần! Hiện có ${req.user.items.linhThach || 0} Linh Thạch.` });
  }

  req.user.items.linhThach -= cost;
  const picked = THUY_MAC_ADVENTURES[crypto.randomInt(0, THUY_MAC_ADVENTURES.length)];
  tm.activeEvent = {
    ...picked,
    startedAt: new Date().toISOString()
  };
  appendThuyMacLog(req.user, 'adventure', `Tiêu hao 5 Linh Thạch xuất sơn du lịch, tình cờ gặp kỳ ngộ: 【${picked.title}】.`);
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    event: tm.activeEvent,
    message: `Xuất sơn du lịch thành công! Gặp kỳ ngộ: ${picked.title}`
  });
});

app.post('/api/game/thuymac/resolve', requireAuth, (req, res) => {
  const { choiceId } = req.body || {};
  const tm = ensureThuyMacState(req.user);
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  const ev = tm.activeEvent;
  if (!ev) {
    return res.status(400).json({ error: 'Hiện không có kỳ ngộ nào đang diễn ra.' });
  }
  const choice = (ev.choices || []).find((c) => c.id === choiceId) || ev.choices?.[0];
  const luckBonus = ((tm.stats.khiVan || 12) + (tm.stats.ngoTinh || 12)) / 200;
  const roll = Math.random() + Math.min(0.25, luckBonus);
  const mult = getVipMultiplier(req.user);
  const baseExp = Math.round((80 + (req.user.realmId || 0) * 35 + (tm.stats.ngoTinh || 12) * 4) * mult);

  let expGain = 0;
  let stoneGain = 0;
  let danGain = 0;
  let phuGain = 0;
  let statGainText = '';
  let storyText = '';

  if (choice.id === 'enter_deep' || choice.id === 'fight_demon') {
    if (roll >= 0.55) {
      expGain = Math.round(baseExp * 1.8);
      stoneGain = crypto.randomInt(6, 15);
      danGain = 1;
      tm.stats.khiVan += 1;
      statGainText = '+1 Khí Vận';
      storyText = `Đại thắng kỳ ngộ tại 【${ev.title}】! Thu hoạch +${expGain} Tu Vi, +${stoneGain} Linh Thạch, +1 Đan Dược và +1 Khí Vận.`;
    } else {
      expGain = Math.round(baseExp * 0.9);
      tm.stats.canCot += 1;
      statGainText = '+1 Căn Cốt';
      storyText = `Trải qua một phen kịch chiến tại 【${ev.title}】, tuy hao tổn chút linh lực nhưng lĩnh ngộ +${expGain} Tu Vi và +1 Căn Cốt.`;
    }
  } else if (choice.id === 'buy_box' || choice.id === 'gift_respect') {
    if (roll >= 0.65) {
      phuGain = 1;
      stoneGain = crypto.randomInt(4, 10);
      expGain = Math.round(baseExp * 0.8);
      storyText = `Cơ duyên nghịch thiên tại 【${ev.title}】! Nhận được +1 Độ Kiếp Phù quý hiếm, +${stoneGain} Linh Thạch và +${expGain} Tu Vi.`;
    } else {
      danGain = 1;
      expGain = Math.round(baseExp * 1.1);
      storyText = `Thu hoạch khá tại 【${ev.title}】! Nhận +1 Đan Dược và +${expGain} Tu Vi.`;
    }
  } else if (choice.id === 'pick_herb' || choice.id === 'stealth_save') {
    danGain = roll >= 0.72 ? 2 : 1;
    expGain = Math.round(baseExp * 1.0);
    tm.stats.tamCanh += 1;
    statGainText = '+1 Tâm Cảnh';
    storyText = `Thu thập linh thảo thuận lợi tại 【${ev.title}】! Nhận +${danGain} Đan Dược, +${expGain} Tu Vi và +1 Tâm Cảnh.`;
  } else if (choice.id === 'meditate_gate' || choice.id === 'drink_tea' || choice.id === 'comprehend_sword') {
    expGain = Math.round(baseExp * 1.35);
    tm.stats.ngoTinh += 2;
    tm.stats.tamCanh += 1;
    statGainText = '+2 Ngộ Tính, +1 Tâm Cảnh';
    storyText = `Đạo tâm thông suốt tại 【${ev.title}】! Lĩnh ngộ +${expGain} Tu Vi, +2 Ngộ Tính và +1 Tâm Cảnh.`;
  } else {
    expGain = Math.round(baseExp * 1.1);
    stoneGain = crypto.randomInt(5, 12);
    tm.stats.canCot += 1;
    statGainText = '+1 Căn Cốt';
    storyText = `Thu hoạch vững chắc tại 【${ev.title}】! Nhận +${expGain} Tu Vi, +${stoneGain} Linh Thạch và +1 Căn Cốt.`;
  }

  req.user.exp = (Number(req.user.exp) || 0) + expGain;
  req.user.items.linhThach = (req.user.items.linhThach || 0) + stoneGain;
  req.user.items.danDuoc = (req.user.items.danDuoc || 0) + danGain;
  req.user.items.doKiepPhu = (req.user.items.doKiepPhu || 0) + phuGain;
  tm.activeEvent = null;

  appendThuyMacLog(req.user, 'resolve', storyText);
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    outcome: {
      exp: expGain,
      linhThach: stoneGain,
      danDuoc: danGain,
      doKiepPhu: phuGain,
      statGainText,
      storyText
    },
    message: storyText
  });
});

app.post('/api/game/thuymac/upgrade', requireAuth, (req, res) => {
  const { action, techniqueId } = req.body || {};
  const tm = ensureThuyMacState(req.user);
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  if (action === 'tay_tuy') {
    const cost = 20;
    if ((req.user.items.linhThach || 0) < cost) {
      return res.status(400).json({ error: `Cần ${cost} Linh Thạch để Tẩy Tủy Dịch Cốt!` });
    }
    req.user.items.linhThach -= cost;
    tm.stats.canCot += 2;
    tm.stats.ngoTinh += 2;
    tm.stats.khiVan += 1;
    tm.stats.tamCanh += 2;
    const msg = 'Dùng 20 Linh Thạch Tẩy Tủy Dịch Cốt thành công! (+2 Căn Cốt, +2 Ngộ Tính, +1 Khí Vận, +2 Tâm Cảnh).';
    appendThuyMacLog(req.user, 'upgrade', msg);
    saveDb();
    return res.json({ user: sanitizeUser(req.user), message: msg });
  }

  if (action === 'craft_dan') {
    const cost = 30;
    if ((req.user.items.linhThach || 0) < cost) {
      return res.status(400).json({ error: `Cần ${cost} Linh Thạch để Luyện Đan!` });
    }
    req.user.items.linhThach -= cost;
    const bonusCrit = Math.random() < Math.min(0.35, 0.1 + (tm.stats.ngoTinh || 12) * 0.004) ? 2 : 1;
    req.user.items.danDuoc = (req.user.items.danDuoc || 0) + bonusCrit;
    const msg = bonusCrit > 1
      ? 'Lò đan tỏa kim quang! Xuất lò cực phẩm +2 Đan Dược (tốn 30 Linh Thạch).'
      : 'Luyện đan thành công! Thu được +1 Đan Dược (tốn 30 Linh Thạch).';
    appendThuyMacLog(req.user, 'upgrade', msg);
    saveDb();
    return res.json({ user: sanitizeUser(req.user), message: msg });
  }

  if (action === 'craft_phu') {
    const cost = 60;
    if ((req.user.items.linhThach || 0) < cost) {
      return res.status(400).json({ error: `Cần ${cost} Linh Thạch để Vẽ Độ Kiếp Phù!` });
    }
    req.user.items.linhThach -= cost;
    req.user.items.doKiepPhu = (req.user.items.doKiepPhu || 0) + 1;
    const msg = 'Chấm chu sa vẽ thành công +1 Độ Kiếp Phù (tốn 60 Linh Thạch).';
    appendThuyMacLog(req.user, 'upgrade', msg);
    saveDb();
    return res.json({ user: sanitizeUser(req.user), message: msg });
  }

  if (action === 'extend_life') {
    const cost = 40;
    if ((req.user.items.linhThach || 0) < cost) {
      return res.status(400).json({ error: `Cần ${cost} Linh Thạch để luyện Thọ Nguyên Đan!` });
    }
    req.user.items.linhThach -= cost;
    tm.maxAge = (Number(tm.maxAge) || 120) + 30;
    const msg = `Phục dụng Thọ Nguyên Đan thành công! Thọ nguyên tăng thêm +30 năm (tối đa ${tm.maxAge} năm).`;
    appendThuyMacLog(req.user, 'upgrade', msg);
    saveDb();
    return res.json({ user: sanitizeUser(req.user), message: msg });
  }

  if (action === 'learn_technique') {
    const tech = THUY_MAC_TECHNIQUES.find((t) => t.id === techniqueId);
    if (!tech) return res.status(404).json({ error: 'Không tìm thấy công pháp này!' });
    if (tm.techniques.includes(tech.id)) {
      return res.status(400).json({ error: `Đạo hữu đã lĩnh ngộ 【${tech.name}】 rồi!` });
    }
    if ((req.user.items.linhThach || 0) < tech.cost) {
      return res.status(400).json({ error: `Cần ${tech.cost} Linh Thạch để lĩnh ngộ 【${tech.name}】!` });
    }
    req.user.items.linhThach -= tech.cost;
    tm.techniques.push(tech.id);
    tm.maxAge = (Number(tm.maxAge) || 120) + (tech.bonusLife || 0);
    const msg = `Lĩnh ngộ thành công 【${tech.name}】! (+${tech.expBonusPct}% tốc độ Tu Vi, +${tech.bonusPower} Chiến Lực, +${tech.bonusLife || 0} Thọ Nguyên).`;
    appendThuyMacLog(req.user, 'milestone', msg);
    saveDb();
    return res.json({ user: sanitizeUser(req.user), message: msg });
  }

  return res.status(400).json({ error: 'Hành động tu luyện không hợp lệ.' });
});

// ==================== MÔ PHỎNG LUÂN HỒI (3-STEP TEXT-RPG) ====================
app.post('/api/game/thuymac/sim/start', requireAuth, (req, res) => {
  const { points = {}, talentId } = req.body || {};
  const tm = ensureThuyMacState(req.user);
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  const pCanCot = Math.max(0, Math.min(10, Number(points.canCot) || 0));
  const pNgoTinh = Math.max(0, Math.min(10, Number(points.ngoTinh) || 0));
  const pKhiVan = Math.max(0, Math.min(10, Number(points.khiVan) || 0));
  if (pCanCot + pNgoTinh + pKhiVan > 10) {
    return res.status(400).json({ error: 'Tổng điểm Tiên Thiên không được vượt quá 10!' });
  }

  const talent = THUY_MAC_TALENTS.find((t) => t.id === talentId) || THUY_MAC_TALENTS[1];
  if (!tm.unlockedTalents.includes(talent.id)) {
    const cost = talent.unlockCost || 0;
    if ((req.user.items.linhThach || 0) < cost) {
      return res.status(400).json({ error: `Cần ${cost} Linh Thạch để thức tỉnh 【${talent.name}】!` });
    }
    if (cost > 0) req.user.items.linhThach -= cost;
    tm.unlockedTalents.push(talent.id);
  }
  tm.activeTalentId = talent.id;

  const b = talent.bonuses || {};
  const baseStats = {
    sucManh: 12 + pCanCot * 2 + (b.sucManh || 0),
    phongNgu: 10 + pCanCot * 2 + (b.phongNgu || 0),
    huyetKhi: 110 + pCanCot * 12 + (b.huyetKhi || 0),
    thanPhap: 12 + pNgoTinh * 2 + (b.thanPhap || 0),
    tinhThan: 15 + pNgoTinh * 3 + (b.tinhThan || 0),
    khiVan: 4 + pKhiVan + (b.khiVan || 0),
    canCot: pCanCot + (b.canCot || 0),
    ngoTinh: pNgoTinh + (b.ngoTinh || 0)
  };

  const firstChapter = THUY_MAC_SIM_CHAPTERS[0];
  tm.simRun = {
    startedAt: new Date().toISOString(),
    stepIndex: 0,
    year: 1,
    finished: false,
    talentId: talent.id,
    talentName: talent.name,
    stats: baseStats,
    bag: { exp: 0, linhThach: 0, danDuoc: 0, doKiepPhu: 0 },
    currentChapter: firstChapter,
    lastResult: null,
    chronicle: [
      {
        id: `sim-start-${Date.now()}`,
        year: 1,
        title: `Khởi Tạo Chân Thân • ${talent.name}`,
        summary: `Phân bổ Tiên Thiên: Căn Cốt ${pCanCot}, Ngộ Tính ${pNgoTinh}, Khí Vận ${pKhiVan}. Bắt đầu nhập mộng luân hồi!`
      }
    ]
  };

  saveDb();
  res.json({ user: sanitizeUser(req.user), simRun: tm.simRun, message: `Đã khai mở luân hồi với 【${talent.name}】!` });
});

app.post('/api/game/thuymac/sim/choose', requireAuth, (req, res) => {
  const { choiceId } = req.body || {};
  const tm = ensureThuyMacState(req.user);
  const run = tm.simRun;
  if (!run || run.finished) return res.status(400).json({ error: 'Chưa có lượt mô phỏng nào đang diễn ra.' });
  if (run.lastResult) return res.status(400).json({ error: 'Hãy bấm "Tiếp Tục Đạo Lộ" để sang sự kiện kế tiếp!' });

  const chapter = run.currentChapter;
  const choice = (chapter?.choices || []).find((c) => c.id === choiceId) || chapter?.choices?.[0];
  if (!choice) return res.status(400).json({ error: 'Lựa chọn không hợp lệ.' });

  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  if (choice.costLinhThach) {
    if ((req.user.items.linhThach || 0) < choice.costLinhThach) {
      return res.status(400).json({ error: `Lựa chọn ẩn cần ${choice.costLinhThach} Linh Thạch!` });
    }
    req.user.items.linhThach -= choice.costLinhThach;
  }
  if (choice.reqStat && (run.stats[choice.reqStat] || 0) < (choice.reqVal || 0)) {
    return res.status(400).json({ error: `Chưa đủ chỉ số yêu cầu cho lựa chọn ẩn này!` });
  }

  const mult = getVipMultiplier(req.user);
  const baseExp = Math.round((95 + run.stepIndex * 38 + (run.stats.ngoTinh || 3) * 8) * mult);
  let expGain = baseExp;
  let stoneGain = crypto.randomInt(4, 11);
  let danGain = 0;
  let phuGain = 0;
  const statChanges = [];

  if (choice.hidden) {
    expGain = Math.round(baseExp * 1.65);
    stoneGain = crypto.randomInt(8, 16);
    if (choice.id === 'c_hidden_jade') {
      danGain = 2;
      run.stats.tinhThan += 6;
      statChanges.push('+6 Tinh Thần');
    } else if (choice.id === 'c_hidden_trade') {
      phuGain = 1;
      run.stats.sucManh += 8;
      statChanges.push('+8 Sức Mạnh');
    } else {
      danGain = 1;
      run.stats.ngoTinh += 2;
      run.stats.khiVan += 3;
      statChanges.push('+2 Ngộ Tính', '+3 Khí Vận');
    }
  } else if (choice.id === 'c_show' || choice.id === 'c_counter' || choice.id === 'c_duel_all' || choice.id === 'c_buy_sword') {
    expGain = Math.round(baseExp * 1.4);
    run.stats.sucManh += 6;
    run.stats.huyetKhi += 18;
    danGain = 1;
    statChanges.push('+6 Sức Mạnh', '+18 Huyết Khí');
  } else if (choice.id === 'c_endure_thunder') {
    expGain = Math.round(baseExp * 1.8);
    phuGain = 1;
    run.stats.huyetKhi += 25;
    statChanges.push('+25 Huyết Khí');
  } else if (choice.id === 'c_bottle' || choice.id === 'c_wait_loot') {
    danGain = 1;
    run.stats.khiVan += 3;
    run.stats.phongNgu += 4;
    statChanges.push('+3 Khí Vận', '+4 Phòng Ngự');
  } else {
    run.stats.phongNgu += 5;
    run.stats.tinhThan += 5;
    run.stats.thanPhap += 4;
    statChanges.push('+5 Phòng Ngự', '+5 Tinh Thần', '+4 Thần Pháp');
  }

  run.bag.exp += expGain;
  run.bag.linhThach += stoneGain;
  run.bag.danDuoc += danGain;
  run.bag.doKiepPhu += phuGain;

  const outcomeSummary = `Đạo hữu chọn 【${choice.label}】. Thu hoạch +${expGain} Tu Vi, +${stoneGain} Linh Thạch${danGain ? `, +${danGain} Đan Dược` : ''}${phuGain ? `, +${phuGain} Độ Kiếp Phù` : ''}.`;

  run.lastResult = {
    choiceLabel: choice.label,
    hidden: Boolean(choice.hidden),
    expGain,
    stoneGain,
    danGain,
    phuGain,
    statChanges,
    summary: outcomeSummary
  };

  run.chronicle.unshift({
    id: `sim-ev-${Date.now()}`,
    year: run.year,
    title: chapter.title,
    summary: outcomeSummary
  });

  saveDb();
  res.json({ user: sanitizeUser(req.user), simRun: run, message: outcomeSummary });
});

app.post('/api/game/thuymac/sim/next', requireAuth, (req, res) => {
  const tm = ensureThuyMacState(req.user);
  const run = tm.simRun;
  if (!run) return res.status(400).json({ error: 'Chưa có lượt mô phỏng nào.' });

  const nextIdx = (run.stepIndex || 0) + 1;
  if (nextIdx >= THUY_MAC_SIM_CHAPTERS.length) {
    run.finished = true;
    run.lastResult = null;
    saveDb();
    return res.json({ user: sanitizeUser(req.user), simRun: run, message: 'Đã hoàn thành tất cả biến cố kiếp này! Hãy bấm Kết Toán để nhận toàn bộ cơ duyên!' });
  }

  run.stepIndex = nextIdx;
  run.year += crypto.randomInt(2, 6);
  run.currentChapter = THUY_MAC_SIM_CHAPTERS[nextIdx];
  run.lastResult = null;
  saveDb();
  res.json({ user: sanitizeUser(req.user), simRun: run });
});

app.post('/api/game/thuymac/sim/finish', requireAuth, (req, res) => {
  const tm = ensureThuyMacState(req.user);
  const run = tm.simRun;
  if (!run) return res.status(400).json({ error: 'Không có lượt mô phỏng nào để kết toán.' });

  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  const bag = run.bag || { exp: 0, linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  req.user.exp = (Number(req.user.exp) || 0) + (bag.exp || 0);
  req.user.items.linhThach = (req.user.items.linhThach || 0) + (bag.linhThach || 0);
  req.user.items.danDuoc = (req.user.items.danDuoc || 0) + (bag.danDuoc || 0);
  req.user.items.doKiepPhu = (req.user.items.doKiepPhu || 0) + (bag.doKiepPhu || 0);

  tm.reincarnations = (tm.reincarnations || 0) + 1;
  tm.stats.canCot += 1;
  tm.stats.ngoTinh += 1;
  tm.stats.khiVan += 1;
  tm.stats.tamCanh += 1;

  const msg = `Kết toán Luân Hồi lần ${tm.reincarnations} thành công! Nhận +${bag.exp} Tu Vi, +${bag.linhThach} Linh Thạch, +${bag.danDuoc} Đan Dược, +${bag.doKiepPhu} Độ Kiếp Phù và +1 toàn bộ Tứ Đại Thuộc Tính!`;
  appendThuyMacLog(req.user, 'milestone', msg);
  tm.simRun = null;
  saveDb();

  res.json({ user: sanitizeUser(req.user), rewards: bag, message: msg });
});

// ==================== TÔNG MÔN, HƯỚNG TU LUYỆN & LỊCH LUYỆN ====================
app.post('/api/game/thuymac/sect/join', requireAuth, (req, res) => {
  const { sectId, silentRestore } = req.body || {};
  const sect = THUY_MAC_SECTS.find((s) => s.id === sectId);
  if (!sect) return res.status(404).json({ error: 'Không tìm thấy tông môn này!' });
  const tm = ensureThuyMacState(req.user);
  if (tm.sectId) {
    if (tm.sectId === sect.id || silentRestore) {
      return res.json({ user: sanitizeUser(req.user), sect: THUY_MAC_SECTS.find((s) => s.id === tm.sectId) || sect });
    }
    const existing = THUY_MAC_SECTS.find((s) => s.id === tm.sectId);
    return res.status(400).json({
      error: `Đạo hữu đã bái nhập 【${existing?.name || tm.sectId}】 rồi! Cơ chế bái tông chỉ áp dụng duy nhất 1 lần cho tài khoản mới.`
    });
  }
  tm.sectId = sect.id;
  if (!silentRestore) {
    appendThuyMacLog(req.user, 'milestone', `Bái nhập 【${sect.name}】 (${sect.tag} • ${sect.alignment}), lĩnh hội ${sect.manualName}!`);
  }
  saveDb();
  res.json({
    user: sanitizeUser(req.user),
    sect,
    message: silentRestore ? undefined : `Chúc mừng đạo hữu đã bái nhập ${sect.name}! (Tông môn gắn bó trọn đời)`
  });
});

// ==================== SECT MEMBERS & PLAYER LEADER ELECTION ====================
const SECT_LEADER_REQUIREMENTS = {
  minRealmId: 3,       // Nguyên Anh Kỳ trở lên
  minCombatPower: 2500,
  minBosses: 2,
  costLinhThach: 500
};

app.get('/api/game/thuymac/sect/members/:sectId', (req, res) => {
  const { sectId } = req.params;
  const db = loadDb();
  const leaders = db.sectLeaders || {};
  const leaderId = leaders[sectId] || null;
  const members = (db.users || [])
    .filter((u) => u.thuyMac?.sectId === sectId)
    .map((u) => ({
      id: u.id,
      displayName: u.displayName || u.username || 'Đạo Hữu',
      avatar: u.avatar || '/assets/skins/standing_default.jpg',
      equippedFrame: u.equippedFrame || null,
      realmName: (REALMS[u.realmId] || REALMS[0]).name,
      combatPower: computeUserPower(u, db),
      isLeader: u.id === leaderId
    }))
    .sort((a, b) => (b.isLeader ? 1 : 0) - (a.isLeader ? 1 : 0) || b.combatPower - a.combatPower);
  res.json({
    sectId,
    leader: members.find((m) => m.isLeader) || null,
    requirements: SECT_LEADER_REQUIREMENTS,
    members
  });
});

app.post('/api/game/thuymac/sect/claim-leader', requireAuth, (req, res) => {
  const { sectId } = req.body || {};
  const tm = ensureThuyMacState(req.user);
  if (!tm.sectId || tm.sectId !== sectId) {
    return res.status(400).json({ error: 'Đạo hữu phải là đệ tử trong Tông Môn này mới được đăng ký Chưởng Môn!' });
  }
  const db = loadDb();
  const power = computeUserPower(req.user, db);
  const bossCount = Array.isArray(req.user.defeatedBossIds) ? req.user.defeatedBossIds.length : 0;
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin) {
    if ((req.user.realmId || 0) < SECT_LEADER_REQUIREMENTS.minRealmId) {
      return res.status(400).json({ error: `Cần đạt cảnh giới ${REALMS[SECT_LEADER_REQUIREMENTS.minRealmId]?.name} trở lên!` });
    }
    if (power < SECT_LEADER_REQUIREMENTS.minCombatPower) {
      return res.status(400).json({ error: `Cần Lực Chiến ≥ ${SECT_LEADER_REQUIREMENTS.minCombatPower.toLocaleString('vi-VN')}!` });
    }
    if (bossCount < SECT_LEADER_REQUIREMENTS.minBosses) {
      return res.status(400).json({ error: `Cần trảm diệt tối thiểu ${SECT_LEADER_REQUIREMENTS.minBosses} Yêu Vương!` });
    }
    if ((req.user.items?.linhThach || 0) < SECT_LEADER_REQUIREMENTS.costLinhThach) {
      return res.status(400).json({ error: `Cần ${SECT_LEADER_REQUIREMENTS.costLinhThach} Linh Thạch làm lễ nhậm chức!` });
    }
    req.user.items.linhThach -= SECT_LEADER_REQUIREMENTS.costLinhThach;
  }
  db.sectLeaders = db.sectLeaders || {};
  db.sectLeaders[sectId] = req.user.id;
  saveDb();
  const sect = THUY_MAC_SECTS.find((s) => s.id === sectId);
  return res.json({
    ok: true,
    user: sanitizeUser(req.user),
    leaderId: req.user.id,
    message: `Chúc mừng đạo hữu ${req.user.displayName} chính thức kế vị Chưởng Môn 【${sect?.name || sectId}】!`
  });
});

// ==================== MINIGAME LINH THẠCH SETTLE (ĐÁNH BÀI TU TIÊN & MA SÓI) ====================
app.post('/api/game/minigame/settle', requireAuth, (req, res) => {
  const { game = 'card', mode = '', delta = 0, note = '' } = req.body || {};
  const numericDelta = Math.round(Number(delta) || 0);
  if (numericDelta < -50000 || numericDelta > 100000) {
    return res.status(400).json({ error: 'Giá trị Linh Thạch không hợp lệ.' });
  }
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  const currentLT = Number(req.user.items.linhThach) || 0;
  if (numericDelta < 0 && currentLT + numericDelta < 0) {
    return res.status(400).json({ error: 'Không đủ Linh Thạch để đặt cược!' });
  }
  req.user.items.linhThach = Math.max(0, currentLT + numericDelta);
  if (numericDelta !== 0) {
    const sign = numericDelta > 0 ? `+${numericDelta}` : `${numericDelta}`;
    const label = game === 'werewolf' ? 'Ma Sói Tu Tiên' : `Đánh Bài Tu Tiên (${mode || 'Tú Lơ Khơ'})`;
    appendThuyMacLog(req.user, numericDelta > 0 ? 'reward' : 'event', `${label}: ${sign} Linh Thạch${note ? ` • ${note}` : ''}`);
  }
  saveDb();
  res.json({
    user: sanitizeUser(req.user),
    linhThach: req.user.items.linhThach,
    message: note || (numericDelta >= 0 ? `Nhận +${numericDelta} Linh Thạch!` : `Cược ${numericDelta} Linh Thạch`)
  });
});

// ==================== GAME COSMETICS SHOP (AVATAR FRAMES / TABLE / CARD / WINGS / TAILS / WEAPONS / PETS) ====================
app.post('/api/game/cosmetics/buy', requireAuth, (req, res) => {
  const { category, itemId } = req.body || {};
  const db = loadDb();
  const cosmetics = ensureGameCosmetics(db);
  const map = {
    frame: { catalog: cosmetics.avatarFrames, ownedKey: 'ownedFrames', equipKey: 'equippedFrame' },
    table: { catalog: cosmetics.tableSkins, ownedKey: 'ownedTableSkins', equipKey: 'equippedTableSkin' },
    card: { catalog: cosmetics.cardSkins, ownedKey: 'ownedCardSkins', equipKey: 'equippedCardSkin' },
    wing: { catalog: GAME_WINGS, ownedKey: 'ownedWings', equipKey: 'equippedWings' },
    tail: { catalog: GAME_TAILS, ownedKey: 'ownedTails', equipKey: 'equippedTail' },
    weapon: { catalog: GAME_WEAPONS, ownedKey: 'ownedWeapons', equipKey: 'equippedWeapon' },
    pet: { catalog: GAME_PETS, ownedKey: 'ownedPets', equipKey: 'equippedPet' }
  };
  if (!Object.prototype.hasOwnProperty.call(map, category)) {
    return res.status(400).json({ error: 'Danh mục vật phẩm không hợp lệ.' });
  }
  const cfg = map[category];
  const item = cfg.catalog.find((x) => x.id === itemId);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy vật phẩm này.' });

  const { ownedKey, equipKey } = cfg;
  req.user[ownedKey] = Array.isArray(req.user[ownedKey]) ? req.user[ownedKey] : [];
  if (req.user[ownedKey].includes(item.id)) {
    return res.status(400).json({ error: 'Đạo hữu đã sở hữu vật phẩm này rồi!' });
  }

  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  const cost = Number(item.priceLinhThach || 0);
  if ((req.user.items.linhThach || 0) < cost) {
    return res.status(400).json({ error: `Không đủ Linh Thạch! Cần ${cost.toLocaleString('vi-VN')} Linh Thạch.` });
  }
  req.user.items.linhThach = Math.max(0, (req.user.items.linhThach || 0) - cost);
  req.user[ownedKey].push(item.id);
  req.user[equipKey] = item.id;
  appendThuyMacLog(req.user, 'milestone', `Mua vật phẩm 【${item.name}】 (-${cost.toLocaleString('vi-VN')} Linh Thạch)!`);
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: `Đã sở hữu và trang bị 【${item.name}】!` });
});

app.post('/api/game/cosmetics/equip', requireAuth, (req, res) => {
  const { category, itemId } = req.body || {};
  const cosmetics = ensureGameCosmetics(loadDb());
  const map = {
    frame: { catalog: cosmetics.avatarFrames, ownedKey: 'ownedFrames', equipKey: 'equippedFrame', defaults: [] },
    table: { catalog: cosmetics.tableSkins, ownedKey: 'ownedTableSkins', equipKey: 'equippedTableSkin', defaults: ['table_jade'] },
    card: { catalog: cosmetics.cardSkins, ownedKey: 'ownedCardSkins', equipKey: 'equippedCardSkin', defaults: ['card_seal'] },
    wing: { catalog: GAME_WINGS, ownedKey: 'ownedWings', equipKey: 'equippedWings', defaults: [] },
    tail: { catalog: GAME_TAILS, ownedKey: 'ownedTails', equipKey: 'equippedTail', defaults: [] },
    weapon: { catalog: GAME_WEAPONS, ownedKey: 'ownedWeapons', equipKey: 'equippedWeapon', defaults: [] },
    pet: { catalog: GAME_PETS, ownedKey: 'ownedPets', equipKey: 'equippedPet', defaults: [] }
  };
  if (!Object.prototype.hasOwnProperty.call(map, category)) {
    return res.status(400).json({ error: 'Danh mục không hợp lệ.' });
  }
  const cfg = map[category];

  if (!itemId && ['frame', 'wing', 'tail', 'weapon', 'pet'].includes(category)) {
    req.user[cfg.equipKey] = null;
    saveDb();
    return res.json({ user: sanitizeUser(req.user), message: 'Đã tháo trang bị.' });
  }

  if (!cfg.catalog.some((item) => item.id === itemId)) {
    return res.status(404).json({ error: 'Không tìm thấy vật phẩm này.' });
  }
  const owned = [...new Set([...cfg.defaults, ...(Array.isArray(req.user[cfg.ownedKey]) ? req.user[cfg.ownedKey] : [])])];
  if (req.user.role !== 'admin' && !owned.includes(itemId)) {
    return res.status(400).json({ error: 'Bạn cần mua bằng Linh Thạch hoặc nhận từ Sự Kiện mới có thể trang bị!' });
  }
  req.user[cfg.equipKey] = itemId;
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: 'Đã trang bị thành công!' });
});

// ==================== HỌC CHIÊU THỨC & LUYỆN HÓA CHIÊU NGOẠI TÔNG ====================
const THUY_MAC_SECT_SKILLS = Object.freeze({
  luu_van_tram: { name: 'Lưu Vân Trảm', sectId: 'lac_van_tong', tier: 1 },
  van_bo_phieu_mieu: { name: 'Vân Bộ Phiêu Miểu', sectId: 'lac_van_tong', tier: 2 },
  lac_vu_kiem_tran: { name: 'Lạc Vũ Kiếm Trận', sectId: 'lac_van_tong', tier: 3 },
  van_van_quy_tong: { name: 'Tuyệt Kỹ: Vạn Vân Quy Tông', sectId: 'lac_van_tong', tier: 4 },
  dang_man_trien_than: { name: 'Đằng Mạn Triền Thân', sectId: 'bach_thao_tien_tong', tier: 1 },
  bach_hoa_chua_lanh: { name: 'Bách Hoa Chữa Lành', sectId: 'bach_thao_tien_tong', tier: 2 },
  that_thai_doc_vu: { name: 'Thất Thải Độc Vụ', sectId: 'bach_thao_tien_tong', tier: 3 },
  cuu_u_man_da_la: { name: 'Tuyệt Kỹ: Cửu U Mạn Đà La', sectId: 'bach_thao_tien_tong', tier: 4 },
  hac_hoa_phan_tam: { name: 'Hắc Hỏa Phần Tâm', sectId: 'do_the_ma_vuc', tier: 1 },
  ma_lien_tran_ap: { name: 'Ma Liên Trấn Áp', sectId: 'do_the_ma_vuc', tier: 2 },
  huyet_anh_phan_than: { name: 'Huyết Ảnh Phân Thân', sectId: 'do_the_ma_vuc', tier: 3 },
  hong_lien_nghiep_hoa: { name: 'Tuyệt Kỹ: Hồng Liên Nghiệp Hỏa', sectId: 'do_the_ma_vuc', tier: 4 },
  pha_ma_am_ba: { name: 'Phá Ma Âm Ba', sectId: 'dieu_am_mon', tier: 1 },
  thanh_tam_khuc: { name: 'Thanh Tâm Khúc', sectId: 'dieu_am_mon', tier: 2 },
  me_hon_dieu_khuc: { name: 'Mê Hồn Diệu Khúc', sectId: 'dieu_am_mon', tier: 3 },
  thap_dien_mai_phuc: { name: 'Tuyệt Kỹ: Thập Diện Mai Phục', sectId: 'dieu_am_mon', tier: 4 },
  sa_bao_quyen_thien: { name: 'Sa Bạo Quyển Thiên', sectId: 'hoang_phong_coc', tier: 1 },
  hoang_kim_ho_the: { name: 'Hoàng Kim Hộ Thể', sectId: 'hoang_phong_coc', tier: 2 },
  dia_liet_son_bang: { name: 'Địa Liệt Sơn Băng', sectId: 'hoang_phong_coc', tier: 3 },
  hoang_phong_thien_tran: { name: 'Tuyệt Kỹ: Hoàng Phong Thiên Trận', sectId: 'hoang_phong_coc', tier: 4 },
  han_suong_kiem_vu: { name: 'Hàn Sương Kiếm Vũ', sectId: 'han_bang_tong', tier: 1 },
  ngoc_bang_lien_hoa: { name: 'Ngọc Băng Liên Hoa', sectId: 'han_bang_tong', tier: 2 },
  bang_phong_toa_mach: { name: 'Băng Phong Tỏa Mạch', sectId: 'han_bang_tong', tier: 3 },
  van_ly_bang_phong: { name: 'Tuyệt Kỹ: Vạn Lý Băng Phong', sectId: 'han_bang_tong', tier: 4 }
});

app.post('/api/game/thuymac/skill/learn', requireAuth, (req, res) => {
  const skillId = String(req.body?.skillId || '');
  const skill = Object.prototype.hasOwnProperty.call(THUY_MAC_SECT_SKILLS, skillId)
    ? THUY_MAC_SECT_SKILLS[skillId]
    : null;
  if (!skill) return res.status(404).json({ error: 'Không tìm thấy chiêu thức trong bí tịch.' });
  const tm = ensureThuyMacState(req.user);
  tm.learnedSkills = Array.isArray(tm.learnedSkills) ? tm.learnedSkills : [];
  tm.equippedSkills = Array.isArray(tm.equippedSkills) ? tm.equippedSkills : [];

  if (!tm.sectId) {
    return res.status(400).json({ error: 'Hãy gia nhập một tông môn trước khi lĩnh hội chiêu thức.' });
  }
  if (tm.learnedSkills.includes(skillId)) {
    return res.status(400).json({ error: 'Đạo hữu đã lĩnh hội chiêu thức này rồi!' });
  }

  const isCrossSect = skill.sectId !== tm.sectId;
  const t = skill.tier;
  const costLT = isCrossSect ? t * 140 : (t - 1) * 60;
  const costDan = isCrossSect ? t * 4 : (t - 1) * 2;
  const costPhu = isCrossSect ? Math.max(1, t - 1) : (t === 4 ? 1 : 0);

  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  if (req.user.role !== 'admin') {
    const linhThach = Number(req.user.items.linhThach) || 0;
    const danDuoc = Number(req.user.items.danDuoc) || 0;
    const doKiepPhu = Number(req.user.items.doKiepPhu) || 0;
    if (linhThach < costLT || danDuoc < costDan || doKiepPhu < costPhu) {
      return res.status(400).json({
        error: `Chưa đủ nguyên liệu luyện hóa! Cần: ${costLT} Linh Thạch, ${costDan} Đan Dược${costPhu > 0 ? `, ${costPhu} Độ Kiếp Phù` : ''}.`
      });
    }
    req.user.items.linhThach = linhThach - costLT;
    req.user.items.danDuoc = danDuoc - costDan;
    req.user.items.doKiepPhu = doKiepPhu - costPhu;
  }

  tm.learnedSkills.push(skillId);
  if (tm.equippedSkills.length < 4 && !tm.equippedSkills.includes(skillId)) {
    tm.equippedSkills.push(skillId);
  }
  appendThuyMacLog(
    req.user,
    'milestone',
    `${isCrossSect ? '🔥 Luyện Hóa Ngoại Tông' : '📖 Lĩnh Hội Chiêu Thức'}: 【${skill.name}】!`
  );
  saveDb();
  res.json({
    user: sanitizeUser(req.user),
    message: `✨ Đã ${isCrossSect ? 'luyện hóa thành công chiêu ngoại tông' : 'học thành công'} 【${skill.name}】!`
  });
});

app.post('/api/game/thuymac/skill/equip', requireAuth, (req, res) => {
  const { skillIds } = req.body || {};
  if (!Array.isArray(skillIds)) return res.status(400).json({ error: 'Danh sách chiêu không hợp lệ.' });
  if (skillIds.length > 4 || skillIds.some(
    (id) => typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(THUY_MAC_SECT_SKILLS, id)
  )) {
    return res.status(400).json({ error: 'Chỉ có thể trang bị tối đa 4 chiêu thức hợp lệ.' });
  }
  const tm = ensureThuyMacState(req.user);
  const learned = Array.isArray(tm.learnedSkills) ? tm.learnedSkills : [];
  const uniqueSkillIds = [...new Set(skillIds)];
  if (req.user.role !== 'admin' && uniqueSkillIds.some((id) => !learned.includes(id))) {
    return res.status(400).json({ error: 'Bạn chỉ có thể trang bị chiêu thức đã lĩnh hội.' });
  }
  tm.equippedSkills = uniqueSkillIds;
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: `Đã trang bị ${uniqueSkillIds.length}/4 chiêu thức xuất chiến!` });
});

// ==================== ONLINE ROOMS & MATCHMAKING (ĐÁNH BÀI & MA SÓI) ====================
function buildRoomPlayer(u) {
  return {
    id: u.id,
    displayName: u.displayName || u.username || 'Đạo Hữu',
    avatar: normalizePublicUrl(u.avatar) || '/assets/skins/standing_default.jpg',
    equippedFrame: u.equippedFrame || null,
    equippedSkin: u.equippedSkin || 'skin_default',
    realmName: (REALMS[u.realmId] || REALMS[0]).name,
    ready: true,
    joinedAt: Date.now()
  };
}

function startOnlineCardGame(room) {
  if (room.gameType !== 'card') return null;
  const existing = onlineCardGames.get(room.id);
  if (existing) return existing;
  if (room.status !== 'waiting' || room.players.length !== 2) return null;
  if (!ONLINE_CARD_MODES.has(room.mode)) throw new Error('Thể loại bài Online không hợp lệ.');

  const db = loadDb();
  const users = room.players.map((player) => db.users.find((user) => user.id === player.id));
  if (users.some((user) => !user)) throw new Error('Không tìm thấy tài khoản người chơi trong phòng.');
  const stake = Math.max(0, Number(room.stake) || 0);
  const insufficient = users.find((user) => (Number(user.items?.linhThach) || 0) < stake);
  if (insufficient) throw new Error(`${insufficient.displayName || insufficient.username} không đủ Linh Thạch để đặt cược.`);

  for (const user of users) {
    user.items = user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
    user.items.linhThach = Math.max(0, (Number(user.items.linhThach) || 0) - stake);
    appendThuyMacLog(user, 'event', `PK Bài Online: tạm giữ ${stake.toLocaleString('vi-VN')} Linh Thạch tiền cược.`);
  }
  const game = createOnlineCardGame(room.players, room.mode, stake, room.liengSub);
  onlineCardGames.set(room.id, game);
  room.status = 'playing';
  room.startedAt = Date.now();
  room.updatedAt = Date.now();
  persistOnlineGameState();
  return game;
}

function settleOnlineCardGame(room, game) {
  if (!game || game.status !== 'ended' || game.settled) return;
  const db = loadDb();
  const players = game.playerIds.map((id) => db.users.find((user) => user.id === id)).filter(Boolean);
  if (players.length !== 2) throw new Error('Không thể thanh toán ván bài: thiếu tài khoản người chơi.');

  if (game.result?.draw) {
    for (const player of players) {
      player.items = player.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
      const refund = Number(game.contributions?.[player.id] ?? game.stake) || 0;
      player.items.linhThach = (Number(player.items.linhThach) || 0) + refund;
      appendThuyMacLog(player, 'reward', `PK Bài Online: hoàn cược ${refund.toLocaleString('vi-VN')} Linh Thạch do hòa.`);
    }
  } else {
    const winner = players.find((player) => player.id === game.winnerId);
    if (!winner) throw new Error('Không thể thanh toán ván bài: không xác định được người thắng.');
    winner.items = winner.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
    const payout = Number(game.pot) || game.stake * 2;
    winner.items.linhThach = (Number(winner.items.linhThach) || 0) + payout;
    appendThuyMacLog(winner, 'reward', `PK Bài Online thắng ván, nhận ${payout.toLocaleString('vi-VN')} Linh Thạch.`);
  }

  game.settled = true;
  game.updatedAt = Date.now();
  room.status = 'ended';
  room.updatedAt = Date.now();
}

function roomForOnlineCardPlayer(room, userId) {
  const game = onlineCardGames.get(room.id);
  const currentUser = loadDb().users.find((user) => user.id === userId);
  return {
    ...room,
    currentUser: currentUser ? sanitizeUser(currentUser) : null,
    cardGame: game ? projectOnlineCardGame(game, userId) : null
  };
}

app.get('/api/game/rooms', requireAuth, (req, res) => {
  pruneOldGameRooms();
  const gameType = String(req.query.gameType || '');
  const list = [...onlineGameRooms.values()]
    .filter((r) => (!gameType || r.gameType === gameType) && (r.gameType !== 'card' || (r.status === 'waiting' && r.players.length < r.maxPlayers)))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  res.json({ rooms: list });
});

app.post('/api/game/rooms/create', requireAuth, (req, res) => {
  pruneOldGameRooms();
  const { gameType = 'card', mode = 'tlmn', stake = 50, maxPlayers = 4, title = '', speedMode = 'classic', revealOnDeath = true, liengSub = 'lieng' } = req.body || {};
  if (gameType === 'card' && !ONLINE_CARD_MODES.has(mode)) return res.status(400).json({ error: 'Thể loại bài Online không hợp lệ.' });
  const roomStake = Math.max(0, Number(stake) || 0);
  if (gameType === 'card' && (Number(req.user.items?.linhThach) || 0) < roomStake) {
    return res.status(400).json({ error: 'Bạn không đủ Linh Thạch để đặt cược mức này.' });
  }
  const id = `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const room = {
    id,
    code,
    gameType,
    mode,
    stake: roomStake,
    liengSub: liengSub === 'bacay' ? 'bacay' : 'lieng',
    maxPlayers: gameType === 'card' ? 2 : Math.max(2, Math.min(16, Number(maxPlayers) || 9)),
    title: title.trim() || (gameType === 'werewolf' ? `Phòng Ma Sói #${code}` : `Sòng Bài Tiên Giới #${code}`),
    speedMode,
    revealOnDeath: Boolean(revealOnDeath),
    hostId: req.user.id,
    hostName: req.user.displayName,
    hostTableSkin: req.user.equippedTableSkin || 'table_jade',
    hostCardSkin: req.user.equippedCardSkin || 'card_seal',
    status: 'waiting', // 'waiting' | 'playing'
    players: [buildRoomPlayer(req.user)],
    messages: [{ id: `m_${Date.now()}`, sender: 'Hệ Thống', text: `Chủ phòng ${req.user.displayName} đã mở phòng #${code}!`, time: new Date().toISOString() }],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  onlineGameRooms.set(id, room);
  persistOnlineGameState();
  res.json({ room });
});

app.post('/api/game/rooms/match', requireAuth, (req, res) => {
  pruneOldGameRooms();
  const { gameType = 'card', mode = 'tlmn', stake = 50, maxPlayers = 4, liengSub = 'lieng' } = req.body || {};
  const roomStake = Math.max(0, Number(stake) || 0);
  if (gameType === 'card' && !ONLINE_CARD_MODES.has(mode)) return res.status(400).json({ error: 'Thể loại bài Online không hợp lệ.' });
  if (gameType === 'card' && (Number(req.user.items?.linhThach) || 0) < roomStake) {
    return res.status(400).json({ error: 'Bạn không đủ Linh Thạch để đặt cược mức này.' });
  }
  let room = [...onlineGameRooms.values()].find(
    (r) =>
      r.gameType === gameType &&
      r.status === 'waiting' &&
      (!mode || r.mode === mode) &&
      (gameType !== 'card' || r.stake === roomStake) &&
      (gameType !== 'card' || r.mode !== 'lieng' || r.liengSub === (liengSub === 'bacay' ? 'bacay' : 'lieng')) &&
      r.players.length < r.maxPlayers &&
      !r.players.some((p) => p.id === req.user.id)
  );
  if (!room) {
    const id = `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
    const code = String(Math.floor(100000 + Math.random() * 900000));
    room = {
      id,
      code,
      gameType,
      mode,
      stake: roomStake,
      liengSub: liengSub === 'bacay' ? 'bacay' : 'lieng',
      maxPlayers: gameType === 'card' ? 2 : Math.max(2, Math.min(16, Number(maxPlayers) || 9)),
      title: gameType === 'werewolf' ? `Ghép Nhanh Ma Sói #${code}` : `Ghép Nhanh Bài #${code}`,
      speedMode: 'classic',
      revealOnDeath: true,
      hostId: req.user.id,
      hostName: req.user.displayName,
      hostTableSkin: req.user.equippedTableSkin || 'table_jade',
      hostCardSkin: req.user.equippedCardSkin || 'card_seal',
      status: 'waiting',
      players: [buildRoomPlayer(req.user)],
      messages: [{ id: `m_${Date.now()}`, sender: 'Hệ Thống', text: `${req.user.displayName} đã tạo phòng ghép trận nhanh #${code}!`, time: new Date().toISOString() }],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    onlineGameRooms.set(id, room);
  } else {
    room.players.push(buildRoomPlayer(req.user));
    room.messages.push({ id: `m_${Date.now()}`, sender: 'Hệ Thống', text: `${req.user.displayName} đã ghép trận vào phòng!`, time: new Date().toISOString() });
    room.updatedAt = Date.now();
  }
  if (room.gameType === 'card' && room.players.length === 2) {
    try {
      startOnlineCardGame(room);
    } catch (error) {
      room.players = room.players.filter((player) => player.id !== req.user.id);
      return res.status(400).json({ error: error.message });
    }
  }
  persistOnlineGameState();
  res.json({ room: roomForOnlineCardPlayer(room, req.user.id) });
});

app.get('/api/game/rooms/:roomId', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại hoặc đã đóng.' });
  const game = onlineCardGames.get(room.id);
  const isPlayer = room.players.some((player) => player.id === req.user.id) || game?.playerIds.includes(req.user.id);
  if (!isPlayer) return res.status(403).json({ error: 'Bạn không thuộc phòng bài này.' });
  res.json({ room: roomForOnlineCardPlayer(room, req.user.id) });
});

app.post('/api/game/rooms/:roomId/join', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại hoặc đã đóng.' });
  if (room.gameType === 'card' && room.status !== 'waiting') return res.status(400).json({ error: 'Ván bài đã bắt đầu hoặc đã kết thúc.' });
  if (!room.players.some((p) => p.id === req.user.id)) {
    if (room.players.length >= room.maxPlayers) return res.status(400).json({ error: 'Phòng đã đầy!' });
    if (room.gameType === 'card' && (Number(req.user.items?.linhThach) || 0) < room.stake) {
      return res.status(400).json({ error: 'Bạn không đủ Linh Thạch để đặt cược mức này.' });
    }
    room.players.push(buildRoomPlayer(req.user));
    room.messages.push({ id: `m_${Date.now()}`, sender: 'Hệ Thống', text: `${req.user.displayName} đã tham gia phòng!`, time: new Date().toISOString() });
    room.updatedAt = Date.now();
  }
  if (room.gameType === 'card' && room.players.length === 2) {
    try {
      startOnlineCardGame(room);
    } catch (error) {
      room.players = room.players.filter((player) => player.id !== req.user.id);
      return res.status(400).json({ error: error.message });
    }
  }
  persistOnlineGameState();
  res.json({ room: roomForOnlineCardPlayer(room, req.user.id) });
});

app.post('/api/game/rooms/:roomId/leave', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room) return res.json({ ok: true });
  if (!room.players.some((player) => player.id === req.user.id)) {
    return res.status(403).json({ error: 'Bạn không thuộc phòng này.' });
  }
  const game = onlineCardGames.get(room.id);
  if (game?.status === 'playing') {
    const winnerId = game.playerIds.find((id) => id !== req.user.id);
    game.status = 'ended';
    game.winnerId = winnerId;
    game.result = { winnerId, draw: false, text: 'Đối thủ rời phòng. Bạn thắng ván.' };
    game.lastLog = game.result.text;
    game.updatedAt = Date.now();
    settleOnlineCardGame(room, game);
  }
  room.players = room.players.filter((p) => p.id !== req.user.id);
  if (room.players.length === 0) {
    onlineGameRooms.delete(room.id);
    onlineCardGames.delete(room.id);
  } else {
    if (room.hostId === req.user.id) {
      room.hostId = room.players[0].id;
      room.hostName = room.players[0].displayName;
    }
    room.updatedAt = Date.now();
  }
  persistOnlineGameState();
  const currentUser = loadDb().users.find((user) => user.id === req.user.id);
  res.json({ ok: true, user: currentUser ? sanitizeUser(currentUser) : null });
});

app.post('/api/game/rooms/:roomId/chat', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại.' });
  if (!room.players.some((player) => player.id === req.user.id)) return res.status(403).json({ error: 'Bạn không thuộc phòng này.' });
  const text = String(req.body?.text || '').trim().slice(0, 240);
  if (text) {
    room.messages = [...room.messages.slice(-50), { id: `m_${Date.now()}`, sender: req.user.displayName, senderId: req.user.id, text, time: new Date().toISOString() }];
    room.updatedAt = Date.now();
  }
  persistOnlineGameState();
  res.json({ room });
});

app.post('/api/game/rooms/:roomId/prank', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại.' });
  if (!room.players.some((player) => player.id === req.user.id)) return res.status(403).json({ error: 'Bạn không thuộc phòng này.' });
  const { targetId, itemId } = req.body || {};
  room.lastPrank = {
    id: `prk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    fromId: req.user.id,
    fromName: req.user.displayName,
    targetId: String(targetId || ''),
    itemId: String(itemId || 'egg'),
    at: Date.now()
  };
  room.updatedAt = Date.now();
  persistOnlineGameState();
  res.json({ room, prank: room.lastPrank });
});

app.post('/api/game/rooms/:roomId/start', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại.' });
  if (room.gameType === 'card') {
    if (!room.players.some((player) => player.id === req.user.id)) {
      return res.status(403).json({ error: 'Bạn không thuộc phòng bài này.' });
    }
    try {
      const game = startOnlineCardGame(room);
      if (!game) return res.status(400).json({ error: 'Cần đủ 2 người chơi trong phòng để bắt đầu ván bài.' });
      return res.json({ room: roomForOnlineCardPlayer(room, req.user.id) });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }
  if (room.hostId !== req.user.id) return res.status(403).json({ error: 'Chỉ chủ phòng mới được bắt đầu.' });
  room.status = 'playing';
  room.startedAt = Date.now();
  room.updatedAt = Date.now();
  res.json({ room });
});

app.post('/api/game/rooms/:roomId/action', requireAuth, (req, res) => {
  const room = onlineGameRooms.get(req.params.roomId);
  if (!room || room.gameType !== 'card') return res.status(404).json({ error: 'Không tìm thấy bàn bài Online.' });
  const game = onlineCardGames.get(room.id);
  if (!game) return res.status(409).json({ error: 'Ván bài chưa bắt đầu.' });
  if (!game.playerIds.includes(req.user.id)) return res.status(403).json({ error: 'Bạn không thuộc ván bài này.' });

  const action = req.body || {};
  const nextGame = JSON.parse(JSON.stringify(game));
  const additionalStake =
    action.type === 'raise' && ['lieng', 'xito'].includes(nextGame.mode)
      ? nextGame.stake
      : action.type === 'allin' && nextGame.mode === 'xito'
        ? nextGame.stake * 3
        : 0;
  const db = loadDb();
  const actingUser = db.users.find((user) => user.id === req.user.id);
  if (!actingUser) return res.status(404).json({ error: 'Không tìm thấy tài khoản người chơi.' });
  if ((Number(actingUser.items?.linhThach) || 0) < additionalStake) {
    return res.status(400).json({ error: 'Bạn không đủ Linh Thạch để theo mức tố này.' });
  }
  try {
    applyOnlineCardAction(nextGame, req.user.id, action);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  if (additionalStake > 0) {
    actingUser.items = actingUser.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
    actingUser.items.linhThach -= additionalStake;
    nextGame.contributions[req.user.id] = (Number(nextGame.contributions[req.user.id]) || 0) + additionalStake;
    nextGame.pot += additionalStake;
    nextGame.currentBet += additionalStake;
    appendThuyMacLog(actingUser, 'event', `PK Bài Online: đã tố thêm ${additionalStake.toLocaleString('vi-VN')} Linh Thạch.`);
  }
  onlineCardGames.set(room.id, nextGame);
  settleOnlineCardGame(room, nextGame);
  room.updatedAt = Date.now();
  persistOnlineGameState();
  res.json({ room: roomForOnlineCardPlayer(room, req.user.id) });
});

app.post('/api/game/thuymac/path', requireAuth, (req, res) => {
  const { path: nextPath } = req.body || {};
  const allowed = ['Kiếm Tu • Sát Thương', 'Pháp Tu • Ngũ Hành', 'Thể Tu • Khí Huyết', 'Đan Tu • Trường Sinh'];
  if (!allowed.includes(nextPath)) return res.status(400).json({ error: 'Hướng tu luyện không hợp lệ.' });
  const tm = ensureThuyMacState(req.user);
  tm.path = nextPath;
  saveDb();
  res.json({ user: sanitizeUser(req.user), message: `Đã chuyển hướng tu luyện sang 【${nextPath}】!` });
});

app.post('/api/game/thuymac/expedition', requireAuth, (req, res) => {
  const { type } = req.body || {};
  const tm = ensureThuyMacState(req.user);
  req.user.items = req.user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  const cost = 5;
  if ((req.user.items.linhThach || 0) < cost) {
    return res.status(400).json({ error: `Cần ${cost} Linh Thạch làm lộ phí Lịch Luyện!` });
  }
  req.user.items.linhThach -= cost;

  const mult = getVipMultiplier(req.user);
  let expGain = Math.round((110 + (req.user.realmId || 0) * 35) * mult);
  let stoneGain = 0;
  let danGain = 0;
  let title = '';

  if (type === 'tran_yeu_thap') {
    const floor = tm.towerFloor || 1;
    tm.towerFloor = floor + 1;
    expGain = Math.round(expGain * (1 + floor * 0.08));
    stoneGain = crypto.randomInt(7, 14);
    title = `Chinh phục Trấn Yêu Tháp Tầng ${floor}! Thu hoạch +${expGain} Tu Vi, +${stoneGain} Linh Thạch.`;
  } else if (type === 'thu_trieu') {
    danGain = crypto.randomInt(1, 3);
    stoneGain = crypto.randomInt(4, 9);
    title = `Đẩy lùi Thú Triều ngoài sơn môn! Thu hoạch +${expGain} Tu Vi, +${danGain} Đan Dược, +${stoneGain} Linh Thạch.`;
  } else if (type === 'ho_tong') {
    stoneGain = crypto.randomInt(9, 18);
    title = `Hộ Tống Tiêu Cục bình an tới đích! Nhận thù lao +${stoneGain} Linh Thạch và +${expGain} Tu Vi.`;
  } else {
    tm.stats.canCot += 1;
    tm.stats.ngoTinh += 1;
    stoneGain = crypto.randomInt(3, 7);
    title = `Hoàn thành Thí Luyện Khí! Nhận +${expGain} Tu Vi, +${stoneGain} Linh Thạch, +1 Căn Cốt, +1 Ngộ Tính.`;
  }

  req.user.exp = (Number(req.user.exp) || 0) + expGain;
  req.user.items.linhThach += stoneGain;
  req.user.items.danDuoc = (req.user.items.danDuoc || 0) + danGain;
  appendThuyMacLog(req.user, 'adventure', title);
  saveDb();

  res.json({
    user: sanitizeUser(req.user),
    rewards: { exp: expGain, linhThach: stoneGain, danDuoc: danGain },
    message: title
  });
});

// ==================== NOTIFICATIONS ====================
app.get('/api/notifications', optionalAuth, (req, res) => {
  const db = loadDb();
  const userId = req.user ? req.user.id : null;
  const list = db.notifications
    .filter((n) => n.userId === null || (userId && n.userId === userId))
    .slice(0, 40)
    .map((n) => ({
      ...n,
      isRead: userId ? (n.readBy || []).includes(userId) : false
    }));

  const unreadCount = userId ? list.filter((n) => !n.isRead).length : 0;
  res.json({ notifications: list, unreadCount });
});

app.post('/api/notifications/read-all', requireAuth, (req, res) => {
  const db = loadDb();
  db.notifications.forEach((n) => {
    if (n.userId === null || n.userId === req.user.id) {
      if (!n.readBy) n.readBy = [];
      if (!n.readBy.includes(req.user.id)) n.readBy.push(req.user.id);
    }
  });
  saveDb();
  res.json({ success: true });
});

// ==================== ADMIN PORTAL API ====================
app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const db = loadDb();
  const totalChapters = db.stories.reduce((sum, s) => sum + s.chapters.length, 0);
  const totalEpisodes = db.movies.reduce((sum, m) => sum + m.episodes.length, 0);
  const vipUsers = db.users.filter((u) => isUserVipActive(u)).length;
  const totalRevenue = db.transactions
    .filter((t) => t.type === 'topup')
    .reduce((sum, t) => sum + t.amount, 0);

  res.json({
    totalUsers: db.users.length,
    vipUsers,
    totalStories: db.stories.length,
    totalChapters,
    totalMovies: db.movies.length,
    totalEpisodes,
    totalSkins: db.skins.length,
    totalBosses: db.bosses.length,
    totalRevenue,
    recentTransactions: db.transactions.slice(0, 15)
  });
});

app.get('/api/admin/stories', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ stories: db.stories });
});

app.get('/api/admin/comic-import/search', requireAdmin, async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) return res.status(400).json({ error: 'Vui lòng nhập tên truyện cần tìm.' });

  try {
    const payload = await fetchOTruyen(`${OTRUYEN_API}/tim-kiem?keywords=${encodeURIComponent(query)}`);
    const items = payload?.data?.items || payload?.data?.comics || payload?.items || [];
    res.json({
      items: items.map((item) => ({
        id: item._id || item.id || '',
        slug: item.slug || '',
        title: item.name || item.title || '',
        cover: resolveOTruyenCover(item.thumb_url || item.thumbUrl || ''),
        author: Array.isArray(item.author) ? item.author.join(', ') : (item.author || ''),
        status: item.status || ''
      }))
    });
  } catch (error) {
    res.status(502).json({ error: `Không thể kết nối API truyện: ${error.message}` });
  }
});

app.post('/api/admin/comic-import', requireAdmin, async (req, res) => {
  const slug = String(req.body?.slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (!slug) return res.status(400).json({ error: 'Vui lòng nhập slug truyện.' });

  try {
    const detail = await fetchOTruyen(`${OTRUYEN_API}/truyen-tranh/${encodeURIComponent(slug)}`);
    const item = detail?.data?.item;
    if (!item) return res.status(404).json({ error: 'Không tìm thấy truyện trong nguồn API.' });

    const db = loadDb();
    const existing = db.stories.find((story) => story.externalSlug === item.slug || story.externalId === item._id);
    const genres = (item.category || item.genres || [])
      .map((category) => typeof category === 'string' ? category : category.name)
      .filter(Boolean);

    const chapterGroups = Array.isArray(item.chapters) ? item.chapters : [];
    const chapterEntries = chapterGroups.flatMap((group) =>
      Array.isArray(group.server_data) ? group.server_data : []
    ).slice(0, 300);

    const chapters = [];
    for (const [index, entry] of chapterEntries.entries()) {
      const number = Number(entry.chapter_name) || index + 1;
      const pages = [];

      if (entry.chapter_api_data) {
        try {
          const chapterPayload = await fetchOTruyen(entry.chapter_api_data);
          const chapterItem = chapterPayload?.data?.item;
          const domainCdn = chapterPayload?.data?.domain_cdn || 'https://sv1.otruyencdn.com';
          const chapterPath = chapterItem?.chapter_path || '';
          for (const image of (chapterItem?.chapter_image || [])) {
            if (!image?.image_file) continue;
            pages.push({
              imageUrl: `${domainCdn}/${chapterPath}/${image.image_file}`.replace(/([^:]\/+)\/+/g, '$1'),
              caption: ''
            });
          }
        } catch (_error) {
          // Keep the chapter metadata even if an old chapter page is unavailable.
        }
      }

      chapters.push({
        id: `chap_${Date.now()}_${index}_${number}`,
        number,
        title: entry.chapter_title ? `Chương ${number}: ${entry.chapter_title}` : `Chương ${number}`,
        content: '',
        pages,
        isVipEarly: false,
        releaseAt: new Date().toISOString(),
        createdAt: item.updatedAt || new Date().toISOString()
      });
    }

    chapters.sort((a, b) => a.number - b.number);

    if (existing) {
      existing.externalId = item._id || existing.externalId;
      existing.externalSlug = item.slug || slug;
      existing.title = item.name || existing.title;
      existing.author = Array.isArray(item.author) ? item.author.join(', ') : (item.author || existing.author);
      existing.cover = resolveOTruyenCover(item.thumb_url) || existing.cover;
      existing.description = item.content || existing.description;
      existing.genres = genres.length ? genres : existing.genres;
      existing.status = item.status === 'ongoing' ? 'Đang cập nhật' : (item.status === 'completed' ? 'Hoàn thành' : (existing.status || 'Đang cập nhật'));

      const existingNumbers = new Set(existing.chapters.map((chapter) => chapter.number));
      let added = 0;
      for (const chapter of chapters) {
        if (!existingNumbers.has(chapter.number)) {
          existing.chapters.push(chapter);
          added += 1;
        }
      }
      existing.chapters.sort((a, b) => a.number - b.number);
      saveDb();
      return res.json({ story: existing, added, message: `Đã đồng bộ truyện: ${added} chương mới.` });
    }

    const newStory = {
      id: `comic_${Date.now()}`,
      type: 'comic',
      externalId: item._id || '',
      externalSlug: item.slug || slug,
      title: item.name || slug,
      author: Array.isArray(item.author) ? item.author.join(', ') : (item.author || 'Đang cập nhật'),
      cover: resolveOTruyenCover(item.thumb_url),
      genres: genres.length ? genres : ['Truyện Tranh', 'Tiên Hiệp'],
      description: item.content || '',
      status: item.status === 'completed' ? 'Hoàn thành' : 'Đang cập nhật',
      isFeatured: false,
      wordCount: 'Manhua Màu',
      views: 0,
      chapters
    };

    db.stories.unshift(newStory);
    saveDb();
    res.json({ story: newStory, added: chapters.length, message: `Đã nhập truyện với ${chapters.length} chương.` });
  } catch (error) {
    res.status(502).json({ error: `Không thể nhập truyện: ${error.message}` });
  }
});

app.post('/api/admin/stories', requireAdmin, (req, res) => {
  const { title, type, author, cover, banner, genres, status, description, isFeatured } = req.body;
  if (!title) return res.status(400).json({ error: 'Vui lòng nhập tên truyện.' });
  const db = loadDb();
  const storyType = type === 'comic' ? 'comic' : 'novel';
  const newStory = {
    id: `${storyType}_${Date.now()}`,
    type: storyType,
    title: title.trim(),
    author: author?.trim() || 'Vô Danh Tiên Tôn',
    cover: cover || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    banner: banner || cover || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1400&q=80',
    genres: Array.isArray(genres) ? genres : (genres || (storyType === 'comic' ? 'Truyện Tranh, Tiên Hiệp' : 'Tiên Hiệp')).split(',').map((g) => g.trim()).filter(Boolean),
    status: status || 'Đang ra',
    wordCount: storyType === 'comic' ? 'Manhua Màu' : 'Đang cập nhật',
    rating: 5.0,
    views: 1,
    isFeatured: Boolean(isFeatured),
    description: description || '',
    chapters: []
  };
  db.stories.unshift(newStory);

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: null,
    title: `${storyType === 'comic' ? '🎨 Truyện Tranh Mới:' : '📚 Truyện Chữ Mới:'} ${newStory.title}`,
    message: `Siêu phẩm "${newStory.title}" (${storyType === 'comic' ? 'Manhua Màu' : 'Truyện Chữ'}) vừa ra mắt trên TEMV!`,
    type: 'story',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();
  res.json({ story: newStory, message: `Đã thêm bộ ${storyType === 'comic' ? 'Truyện Tranh' : 'Truyện Chữ'} mới!` });
});

app.put('/api/admin/stories/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy truyện.' });
  const { title, author, cover, banner, genres, status, description, isFeatured } = req.body;
  if (title !== undefined) story.title = title;
  if (author !== undefined) story.author = author;
  if (cover !== undefined) story.cover = cover;
  if (banner !== undefined) story.banner = banner;
  if (genres !== undefined) {
    story.genres = Array.isArray(genres) ? genres : String(genres).split(',').map((g) => g.trim()).filter(Boolean);
  }
  if (status !== undefined) story.status = status;
  if (description !== undefined) story.description = description;
  if (isFeatured !== undefined) story.isFeatured = Boolean(isFeatured);
  saveDb();
  res.json({ story, message: 'Đã cập nhật thông tin truyện!' });
});

app.delete('/api/admin/stories/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.stories = db.stories.filter((s) => s.id !== req.params.id);
  saveDb();
  res.json({ success: true });
});

app.post('/api/admin/stories/:id/chapters', requireAdmin, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy truyện.' });

  const { number, title, content, pages, isVipEarly, earlyHours } = req.body;
  const isComic = story.type === 'comic';
  if (!title || (!isComic && !content) || (isComic && (!Array.isArray(pages) || pages.length === 0))) {
    return res.status(400).json({
      error: isComic
        ? 'Vui lòng nhập tiêu đề Chap và tải lên ít nhất 1 trang ảnh Truyện Tranh!'
        : 'Vui lòng nhập tiêu đề và nội dung chữ của chương!'
    });
  }

  const chapNum = Number(number) || story.chapters.length + 1;
  const hours = Number(earlyHours) || 48;
  const releaseAt = isVipEarly
    ? new Date(Date.now() + hours * 3600 * 1000).toISOString()
    : new Date().toISOString();

  const newChap = {
    id: `chap_${Date.now()}`,
    number: chapNum,
    title: title.trim(),
    content: content || '',
    pages: isComic
      ? pages.map((p) => (typeof p === 'string' ? { imageUrl: p, caption: '' } : p))
      : undefined,
    isVipEarly: Boolean(isVipEarly),
    releaseAt,
    createdAt: new Date().toISOString()
  };
  story.chapters.push(newChap);
  story.chapters.sort((a, b) => a.number - b.number);

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: null,
    title: `${isComic ? '🎨 Chap Tranh Mới:' : '📖 Chương Mới:'} ${story.title}`,
    message: `${newChap.title} vừa đăng tải${isVipEarly ? ` (Mở đọc sớm ${hours}h cho VIP!)` : '!'}`,
    type: isVipEarly ? 'vip' : 'story',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();
  res.json({ chapter: newChap, story, message: 'Đã xuất bản chương mới thành công!' });
});

// Gemini integration status for Admin
function readAiConnectionStatus() {
  if (!fs.existsSync(AI_CONNECTION_STATUS_PATH)) return null;
  return JSON.parse(fs.readFileSync(AI_CONNECTION_STATUS_PATH, 'utf8'));
}

function saveAiConnectionStatus(status) {
  fs.writeFileSync(AI_CONNECTION_STATUS_PATH, JSON.stringify(status, null, 2), 'utf8');
}

function updateEnvFileValue(envText, key, value) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^\\s*${key}\\s*=.*$`, 'm');
  return pattern.test(envText)
    ? envText.replace(pattern, line)
    : `${envText}${envText && !envText.endsWith('\n') ? '\n' : ''}${line}\n`;
}

app.get('/api/admin/ai/status', requireAdmin, (_req, res) => {
  try {
    const lastTest = readAiConnectionStatus();
    res.json({
      provider: 'gemini',
      configured: isValidGeminiApiKey(GEMINI_API_KEY),
      baseUrl: GEMINI_BASE_URL,
      model: GEMINI_MODEL,
      lastTest
    });
  } catch (err) {
    res.status(500).json({ error: `Không đọc được trạng thái kết nối AI: ${err.message}` });
  }
});

app.put('/api/admin/ai/config', requireAdmin, (req, res) => {
  const apiKey = String(req.body?.apiKey || '').trim();
  const model = String(req.body?.model || GEMINI_MODEL).trim();
  const nextApiKey = apiKey || GEMINI_API_KEY;
  if (!isValidGeminiApiKey(nextApiKey)) {
    return res.status(400).json({ error: 'Định dạng key chưa hợp lệ. Hãy dán đầy đủ key Gemini dạng AIza... hoặc AQ....' });
  }
  if (!/^[a-zA-Z0-9._-]{1,100}$/.test(model)) {
    return res.status(400).json({ error: 'Tên model không hợp lệ.' });
  }

  try {
    const envPath = path.join(__dirname, '.env');
    let envText = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    envText = updateEnvFileValue(envText, 'GEMINI_API_KEY', nextApiKey);
    envText = updateEnvFileValue(envText, 'GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta');
    envText = updateEnvFileValue(envText, 'GEMINI_MODEL', model);
    fs.writeFileSync(envPath, envText, 'utf8');

    GEMINI_API_KEY = nextApiKey;
    GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
    GEMINI_MODEL = model;
    process.env.GEMINI_API_KEY = GEMINI_API_KEY;
    process.env.GEMINI_BASE_URL = GEMINI_BASE_URL;
    process.env.GEMINI_MODEL = GEMINI_MODEL;
    saveAiConnectionStatus({
      success: false,
      checkedAt: new Date().toISOString(),
      durationMs: 0,
      message: 'Cấu hình vừa thay đổi; cần kiểm tra kết nối lại.'
    });

    res.json({ success: true, configured: true, model: GEMINI_MODEL, message: 'Đã lưu cấu hình AI an toàn trên máy chủ.' });
  } catch (err) {
    res.status(500).json({ error: `Không lưu được cấu hình AI trên máy chủ: ${err.message}` });
  }
});

app.post('/api/admin/ai/test', requireAdmin, async (_req, res) => {
  const checkedAt = new Date().toISOString();
  const startedAt = Date.now();
  if (!isValidGeminiApiKey(GEMINI_API_KEY)) {
    const lastTest = {
      success: false,
      checkedAt,
      durationMs: Date.now() - startedAt,
      message: 'Chưa cấu hình Gemini API key.'
    };
    try {
      saveAiConnectionStatus(lastTest);
    } catch (err) {
      return res.status(500).json({ error: `Không lưu được kết quả kiểm tra AI: ${err.message}` });
    }
    return res.status(400).json({ error: lastTest.message, lastTest });
  }

  let lastTest;
  try {
    const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }],
        generationConfig: { maxOutputTokens: 8, temperature: 0 }
      }),
      signal: AbortSignal.timeout(15_000)
    });
    const payload = await response.json().catch(() => ({}));
    const responseText = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!response.ok || !responseText) {
      const providerMessage = payload?.error?.message || `Gemini API trả về HTTP ${response.status}.`;
      lastTest = {
        success: false,
        checkedAt,
        durationMs: Date.now() - startedAt,
        message: providerMessage
      };
    } else {
      lastTest = {
        success: true,
        checkedAt,
        durationMs: Date.now() - startedAt,
        message: 'Kết nối Gemini thành công.'
      };
    }
    saveAiConnectionStatus(lastTest);
    if (!lastTest.success) return res.status(502).json({ error: lastTest.message, lastTest });
    res.json({ success: true, lastTest, message: lastTest.message });
  } catch (err) {
    lastTest = {
      success: false,
      checkedAt,
      durationMs: Date.now() - startedAt,
      message: err.name === 'TimeoutError' ? 'Hết thời gian chờ khi kết nối Gemini.' : `Không kết nối được Gemini: ${err.message}`
    };
    try {
      saveAiConnectionStatus(lastTest);
    } catch (saveErr) {
      return res.status(500).json({ error: `Kết nối AI thất bại và không lưu được kết quả: ${saveErr.message}` });
    }
    res.status(502).json({ error: lastTest.message, lastTest });
  }
});

// Import from a public story link: downloads cover/pages or extracts novel chapter text.
app.get('/api/admin/import-story-link/progress/:jobId', requireAdmin, (req, res) => {
  const job = importJobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Không tìm thấy tiến trình tải.' });
  res.json({ job });
});

app.post('/api/admin/import-story-link/cancel/:jobId', requireAdmin, (req, res) => {
  const job = importJobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Không tìm thấy tiến trình tải.' });
  updateImportJob(req.params.jobId, {
    cancelled: true,
    status: 'error',
    percent: 100,
    phase: 'Đã dừng tiến trình tải',
    error: 'Admin đã dừng tải truyện.'
  });
  res.json({ ok: true, job: importJobs.get(req.params.jobId) });
});

// Import downloaded .temv.json or .txt file back into TEMV Web
app.post('/api/admin/import-story-file', requireAdmin, (req, res) => {
  try {
    const { fileName = '', rawContent = '', targetStoryId = '' } = req.body || {};
    if (!rawContent || !String(rawContent).trim()) {
      return res.status(400).json({ error: 'Tệp tải lên đang trống!' });
    }
    const db = loadDb();
    const text = String(rawContent).trim();

    // Case 1: JSON (.temv.json)
    if (text.startsWith('{')) {
      const parsed = JSON.parse(text);
      const src = parsed.story || parsed;
      if (!src.title) {
        return res.status(400).json({ error: 'Tệp JSON không đúng định dạng truyện TEMV!' });
      }
      let story = targetStoryId ? db.stories.find((s) => s.id === targetStoryId) : null;
      const incomingChaps = (src.chapters || []).map((ch, idx) => ({
        id: `chap_file_${Date.now()}_${idx}`,
        number: Number(ch.number) || idx + 1,
        title: ch.title || `Chương ${idx + 1}`,
        content: ch.content || '',
        pages: Array.isArray(ch.pages) ? ch.pages : [],
        chapterApiUrl: ch.chapterApiUrl || '',
        dynamicPages: Boolean(src.type === 'comic' && ch.chapterApiUrl && (!ch.pages || !ch.pages.length)),
        dynamicContent: Boolean(src.type !== 'comic' && ch.chapterApiUrl && !ch.content),
        isVipEarly: false,
        releaseAt: new Date().toISOString()
      }));

      if (story) {
        for (const ch of incomingChaps) {
          const ex = story.chapters.findIndex((c) => c.number === ch.number);
          if (ex >= 0) story.chapters[ex] = { ...story.chapters[ex], ...ch, id: story.chapters[ex].id };
          else story.chapters.push(ch);
        }
        story.chapters.sort((a, b) => a.number - b.number);
      } else {
        story = {
          id: `story_file_${Date.now()}`,
          type: src.type || 'novel',
          title: src.title,
          author: src.author || 'Nhập từ tệp',
          cover: src.cover || '/assets/skins/skin_default.jpg',
          genres: Array.isArray(src.genres) && src.genres.length ? src.genres : ['Tiên Hiệp'],
          description: src.description || `Nhập từ tệp ${fileName || 'offline'}`,
          status: src.status || 'Đang Ra',
          sourceUrl: src.sourceUrl || '',
          isFeatured: true,
          views: 1200,
          rating: 4.9,
          chapters: incomingChaps
        };
        db.stories.unshift(story);
      }
      saveDb();
      return res.json({
        story,
        message: `Đã nhập thành công "${story.title}" (${incomingChaps.length} chương) từ tệp vào Web!`
      });
    }

    // Case 2: Plain TXT file exported by TEMV or external novel TXT
    const titleHeader = (text.match(/^TÊN TRUYỆN:\s*(.+)$/im) || [])[1]?.trim();
    const authorHeader = (text.match(/^TÁC GIẢ:\s*(.+)$/im) || [])[1]?.trim();
    const genreHeader = (text.match(/^THỂ LOẠI:\s*(.+)$/im) || [])[1]?.trim();
    const descHeader = (text.match(/^GIỚI THIỆU:\s*(.+)$/im) || [])[1]?.trim();

    const bodyStart = text.indexOf('============================================================');
    const cleanBody = bodyStart >= 0 ? text.slice(bodyStart + 60).trim() : text;
    const rawParts = cleanBody
      .split(/(?=^(?:Chương|Chap|Hồi)\s+\d+[:.\s-]*)/gim)
      .map((p) => p.trim())
      .filter((p) => p.length > 20);

    const parsedChapters = (rawParts.length ? rawParts : [cleanBody]).map((part, idx) => {
      const lines = part
        .replace(/={20,}/g, '')
        .replace(/-{20,}/g, '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const firstLine = lines[0] || `Chương ${idx + 1}`;
      const isHeading = /^(?:Chương|Chap|Hồi)\s+(\d+(?:\.\d+)?)/i.test(firstLine);
      const numMatch = firstLine.match(/(\d+(?:\.\d+)?)/);
      const number = isHeading && numMatch ? Number(numMatch[1]) : idx + 1;
      const title = isHeading ? firstLine : `Chương ${number}`;
      const content = (isHeading ? lines.slice(1) : lines).join('\n\n').trim();
      return {
        id: `chap_txt_${Date.now()}_${idx}`,
        number,
        title,
        content,
        pages: [],
        isVipEarly: false,
        releaseAt: new Date().toISOString()
      };
    }).filter((ch) => ch.content.length > 10);

    if (!parsedChapters.length) {
      return res.status(400).json({ error: 'Không tìm thấy nội dung chương hợp lệ trong tệp .TXT!' });
    }

    let story = targetStoryId ? db.stories.find((s) => s.id === targetStoryId) : null;
    if (story) {
      for (const ch of parsedChapters) {
        const ex = story.chapters.findIndex((c) => c.number === ch.number);
        if (ex >= 0) story.chapters[ex] = { ...story.chapters[ex], ...ch, id: story.chapters[ex].id };
        else story.chapters.push(ch);
      }
      story.chapters.sort((a, b) => a.number - b.number);
    } else {
      const fallbackTitle = String(fileName || 'Truyện Nhập Từ File')
        .replace(/\.(temv\.json|json|txt)$/i, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      story = {
        id: `story_txt_${Date.now()}`,
        type: 'novel',
        title: titleHeader || fallbackTitle || 'Truyện Chữ Mới',
        author: authorHeader || 'Tác giả Tiên Hiệp',
        cover: '/assets/skins/skin_white_sword.jpg',
        genres: genreHeader ? genreHeader.split(',').map((g) => g.trim()).filter(Boolean) : ['Truyện Chữ', 'Tiên Hiệp'],
        description: descHeader || `Bộ truyện được nhập từ tệp ${fileName || '.TXT'}.`,
        status: 'Đang Ra',
        isFeatured: true,
        views: 1000,
        rating: 4.9,
        chapters: parsedChapters
      };
      db.stories.unshift(story);
    }

    saveDb();
    return res.json({
      story,
      message: `Đã đọc tệp & nhập thành công "${story.title}" (${parsedChapters.length} chương) lên Web!`
    });
  } catch (err) {
    res.status(400).json({ error: `Lỗi nhập tệp truyện: ${err.message}` });
  }
});

app.post('/api/admin/import-story-link', requireAdmin, async (req, res) => {
  const rawInput = String(req.body?.sourceUrl || req.body?.slug || '').trim();
  const explicitProvider = String(req.body?.provider || '').trim();
  const targetMode = String(req.body?.targetMode || 'new').trim(); // 'new' (default) | 'existing'
  const storyId = targetMode === 'existing' ? String(req.body?.storyId || '').trim() : '';
  const requestedMax = Number(req.body?.maxChapters);
  const maxChapters = Number.isFinite(requestedMax) && requestedMax >= 0 ? requestedMax : 20;
  const downloadOffline = req.body?.downloadOffline !== false;

  if (!rawInput) {
    return res.status(400).json({ error: 'Vui lòng dán link truyện hoặc nhập tên bộ truyện (VD: Tôi Thăng Cấp Một Mình)!' });
  }

  const isHttpUrl = /^https?:\/\//i.test(rawInput);
  const sourceUrl = rawInput;

  const jobId = `import_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  updateImportJob(jobId, {
    jobId,
    status: 'running',
    phase: '🤖 AI đang đọc trang truyện tranh / truyện chữ & phân tích khung ảnh...',
    percent: 5,
    downloadedBytes: 0,
    downloadedFiles: 0,
    totalFiles: 0,
    completedChapters: 0,
    totalChapters: 0,
    previewImages: [],
    storyId: '',
    storyTitle: '',
    startedAt: Date.now()
  });

  res.json({ jobId, status: 'accepted', message: 'Đang bắt đầu AI đọc & tải ảnh/nội dung nhập về Web...' });

  const watchdog = setTimeout(() => {
    const current = importJobs.get(jobId);
    if (current?.status === 'running') {
      updateImportJob(jobId, {
        status: 'error',
        percent: 100,
        phase: 'Hết thời gian tải',
        error: 'Nguồn truyện phản hồi quá chậm hoặc đang chặn kết nối.'
      });
    }
  }, 900_000);

  const isCancelled = () => Boolean(importJobs.get(jobId)?.cancelled);

  try {
    const sourceOriginReferer = isHttpUrl ? inferImageReferer(sourceUrl) : 'https://truyenqqko.com/';
    const detectedApiProvider = !isHttpUrl
      ? explicitProvider || 'truyenqq_vi'
      : explicitProvider ||
        (/mangadex\.org|truyenqq|metruyenchu\.com\.vn|wattpad\.com/i.test(sourceUrl)
          ? detectStoryProviderFromInput(sourceUrl, '')
          : '');

    // ==================== PATH A: KNOWN COMIC/NOVEL SOURCES OR SEARCH BY TITLE (MANGADEX / TRUYENQQ / METRUYENCHU / WATTPAD) ====================
    if (detectedApiProvider) {
      updateImportJob(jobId, {
        percent: 12,
        phase: `🤖 AI đang đọc mục lục & dò chương ảnh từ ${
          detectedApiProvider === 'truyenqq_vi'
            ? 'TruyenQQ'
            : detectedApiProvider === 'mangadex_vi'
            ? 'MangaDex VI (kèm dự phòng TruyenQQ)'
            : detectedApiProvider === 'metruyen_vi'
            ? 'Mê Truyện Chữ'
            : 'Wattpad VI'
        }...`
      });

      const detailPayload = await storyApiGetDetail(sourceUrl, detectedApiProvider);
      const mapped = mapExternalToStory(detailPayload, { vipLastCount: 0 });
      if (!mapped.chapters.length) {
        throw new Error('Không tìm thấy chương công khai nào trong link truyện này.');
      }

      // Download cover to /uploads if offline mode enabled
      if (downloadOffline && mapped.cover) {
        try {
          const savedCover = await saveImportImage(mapped.cover, 'cover-import', jobId, sourceOriginReferer);
          if (savedCover) mapped.cover = `/uploads/${savedCover}`;
        } catch (_e) {
          // Keep proxy cover URL
        }
      }

      const db = loadDb();
      let story;
      if (storyId) {
        story = db.stories.find((s) => s.id === storyId);
      }
      if (story) {
        story.sourceUrl = sourceUrl;
        story.cover = story.cover || mapped.cover;
        const existingByNum = new Map((story.chapters || []).map((c) => [c.number, c]));
        for (const ch of mapped.chapters) {
          if (!existingByNum.has(ch.number)) {
            story.chapters.push(ch);
          }
        }
        story.chapters.sort((a, b) => a.number - b.number);
      } else {
        const upserted = upsertStoryIntoDb(db, { ...mapped, sourceUrl });
        story = upserted.story;
      }
      saveDb();

      const sliceLimit = maxChapters > 0 ? Math.min(maxChapters, story.chapters.length) : story.chapters.length;
      const chaptersToCache = downloadOffline ? story.chapters.slice(0, sliceLimit) : [];

      updateImportJob(jobId, {
        storyId: story.id,
        storyTitle: story.title,
        totalChapters: chaptersToCache.length || story.chapters.length,
        totalFiles: chaptersToCache.length || story.chapters.length,
        percent: 20,
        phase: `Đã nhận "${story.title}" (${story.chapters.length} chương). Đang tải offline ${chaptersToCache.length} chương...`
      });

      let cachedChapters = 0;
      const batchConcurrency = story.type === 'comic' ? 2 : 5;

      for (let i = 0; i < chaptersToCache.length; i += batchConcurrency) {
        if (isCancelled()) {
          clearTimeout(watchdog);
          return;
        }
        const batch = chaptersToCache.slice(i, i + batchConcurrency);
        await Promise.all(
          batch.map(async (chap) => {
            if (!chap.chapterApiUrl || isCancelled()) return;
            try {
              const fetched = await storyApiFetchChapterContent(chap.chapterApiUrl);
              if (fetched.type === 'novel' && fetched.content) {
                chap.content = fetched.content;
                chap.dynamicContent = false;
                const cur = importJobs.get(jobId) || {};
                updateImportJob(jobId, {
                  downloadedBytes: (cur.downloadedBytes || 0) + Buffer.byteLength(fetched.content, 'utf8'),
                  downloadedFiles: (cur.downloadedFiles || 0) + 1
                });
              } else if (fetched.type === 'comic' && fetched.pages?.length) {
                const savedPages = [];
                const imgConcurrency = 6;
                for (let pStart = 0; pStart < fetched.pages.length; pStart += imgConcurrency) {
                  if (isCancelled()) break;
                  const pBatch = fetched.pages.slice(pStart, pStart + imgConcurrency);
                  const dl = await Promise.all(
                    pBatch.map(async (imgUrl, idxInside) => {
                      const pageIdx = pStart + idxInside;
                      try {
                        const fname = await saveImportImage(
                          imgUrl,
                          `comic-${chap.number}-${pageIdx + 1}`,
                          jobId,
                          sourceOriginReferer
                        );
                        return fname ? { pageIdx, page: { imageUrl: `/uploads/${fname}`, caption: '' } } : null;
                      } catch (_err) {
                        return null;
                      }
                    })
                  );
                  dl.filter(Boolean)
                    .sort((a, b) => a.pageIdx - b.pageIdx)
                    .forEach(({ page }) => savedPages.push(page));
                }
                if (savedPages.length > 0) {
                  chap.pages = savedPages;
                  chap.dynamicPages = false;
                }
              }
              cachedChapters += 1;
            } catch (_err) {
              // Keep dynamic chapterApiUrl fallback so reader still opens online seamlessly
            }
          })
        );

        saveDb();
        const doneSoFar = Math.min(i + batch.length, chaptersToCache.length);
        updateImportJob(jobId, {
          completedChapters: doneSoFar,
          percent: Math.min(96, 20 + Math.round((doneSoFar / Math.max(chaptersToCache.length, 1)) * 76)),
          phase: `Đang tải về máy chủ: ${doneSoFar}/${chaptersToCache.length} chương (${story.title})...`
        });
      }

      clearTimeout(watchdog);
      updateImportJob(jobId, {
        status: 'success',
        percent: 100,
        storyId: story.id,
        storyTitle: story.title,
        completedChapters: cachedChapters || story.chapters.length,
        totalChapters: story.chapters.length,
        phase: `Hoàn tất! Đã nhập "${story.title}" (${story.chapters.length} chương, lưu offline ${cachedChapters} chương)`,
        completedAt: Date.now()
      });
      return;
    }

    // ==================== PATH B: GENERIC HTML / TRUYENQQ / OTHER PUBLIC WEBSITES + AI ====================
    updateImportJob(jobId, {
      percent: 10,
      phase: isValidGeminiApiKey(GEMINI_API_KEY)
        ? 'AI đang đọc & phân tích cấu trúc trang truyện...'
        : 'Trình phân tích thông minh đang quét trang truyện...'
    });

    let mainHtml = await fetchPublicHtml(sourceUrl);
    let metadata = extractImportMetadata(mainHtml, sourceUrl);

    // Special support for TruyenQQ family (truyenqqgo.com, truyenqqto.com, truyenqqko.com...)
    try {
      const parsedSource = new URL(sourceUrl);
      const sourceHost = parsedSource.hostname.toLowerCase();
      if (sourceHost.includes('truyenqq')) {
        // Handle both /truyen-tranh/<slug>-chap-12(.html) and /truyen-tranh/<slug>/chapter-12
        const isSingleChapUrl = /-chap-\d+(?:\.html)?$|\/chapter-\d+(?:\.html)?$/i.test(parsedSource.pathname);
        const storyRootUrl = isSingleChapUrl
          ? sourceUrl
              .replace(/-chap-\d+(?:\.html)?$/i, '')
              .replace(/\/chapter-\d+(?:\.html)?$/i, '')
          : sourceUrl;

        const storyHtml = storyRootUrl === sourceUrl ? mainHtml : await fetchPublicHtml(storyRootUrl, sourceUrl);
        const truyenMeta = extractImportMetadata(storyHtml, storyRootUrl);
        const chapMatches = [
          ...storyHtml.matchAll(/href=["']([^"']*(?:-chap-\d+|\/chapter-\d+)(?:\.html)?)["']/gi)
        ];
        const truyenLinks = [];
        for (const m of chapMatches) {
          const href = absoluteLink(storyRootUrl, m[1]);
          const numMatch = href.match(/(?:-chap-|\/chapter-)(\d+(?:\.\d+)?)/i);
          if (!href || truyenLinks.some((it) => it.href === href)) continue;
          const num = numMatch ? Number(numMatch[1]) : truyenLinks.length + 1;
          truyenLinks.push({
            href,
            title: `Chap ${num}`,
            number: num
          });
        }
        truyenLinks.sort((a, b) => a.number - b.number);
        if (truyenLinks.length > 0) {
          mainHtml = storyHtml;
          metadata = {
            ...truyenMeta,
            aiType: 'comic',
            chapterLinks: isSingleChapUrl && maxChapters === 1
              ? truyenLinks.filter((l) => l.href === sourceUrl)
              : truyenLinks
          };
        }
      }
    } catch (_qqErr) {
      // Continue with AI & generic HTML parser
    }

    // Optional Gemini AI HTML analyzer (only runs if a Gemini API key is configured)
    try {
      const aiData = await analyzeStoryHtmlWithGemini(mainHtml, sourceUrl);
      if (aiData) {
        const aiChapters = Array.isArray(aiData.chapters)
          ? aiData.chapters
              .map((chapter, index) => ({
                href: absoluteLink(sourceUrl, chapter.url || ''),
                title: chapter.title || `Chương ${index + 1}`,
                number: Number(chapter.number) || index + 1,
                aiPageUrls: Array.isArray(chapter.pageUrls)
                  ? chapter.pageUrls.map((u) => absoluteLink(sourceUrl, u)).filter(Boolean)
                  : []
              }))
              .filter((chapter) => chapter.href)
          : [];
        metadata = {
          title: aiData.title || metadata.title,
          author: aiData.author || metadata.author || 'Nguồn công khai',
          description: aiData.description || metadata.description,
          cover: aiData.coverUrl ? absoluteLink(sourceUrl, aiData.coverUrl) : metadata.cover,
          chapterLinks: aiChapters.length > metadata.chapterLinks.length ? aiChapters : metadata.chapterLinks,
          aiType: aiData.type || metadata.aiType,
          aiPageUrls: Array.isArray(aiData.pageUrls)
            ? aiData.pageUrls.map((u) => absoluteLink(sourceUrl, u)).filter(Boolean)
            : []
        };
      }
    } catch (_aiErr) {
      // Silently continue with deterministic HTML parser
    }

    let chapterUrls = metadata.chapterLinks.length
      ? metadata.chapterLinks
      : [{ href: sourceUrl, title: metadata.title || 'Chương 1', number: 1 }];

    if (maxChapters > 0 && chapterUrls.length > maxChapters) {
      chapterUrls = chapterUrls.slice(0, maxChapters);
    }

    updateImportJob(jobId, {
      totalChapters: chapterUrls.length,
      totalFiles: chapterUrls.length,
      percent: 18,
      phase: `Đã phân tích "${metadata.title}" (${chapterUrls.length} chương cần tải). Đang tải dữ liệu...`
    });

    let coverUrl = '';
    if (metadata.cover) {
      try {
        const coverName = await saveImportImage(metadata.cover, 'cover-import', jobId, sourceUrl);
        coverUrl = coverName ? `/uploads/${coverName}` : metadata.cover;
      } catch (_error) {
        coverUrl = `/api/external/image-proxy?url=${encodeURIComponent(metadata.cover)}&referer=${encodeURIComponent(sourceOriginReferer)}`;
      }
    }

    const db = loadDb();
    let story = storyId ? db.stories.find((item) => item.id === storyId) : null;
    if (story) {
      story.status = 'Đang Ra';
      story.sourceUrl = sourceUrl;
      if (coverUrl && !story.cover) story.cover = coverUrl;
    } else {
      story = {
        id: `story_link_${Date.now()}`,
        type: metadata.aiType === 'comic' ? 'comic' : 'novel',
        title: metadata.title || 'Truyện Nhập Từ Link',
        author: metadata.author || 'Nguồn công khai',
        cover: coverUrl || '/assets/skins/skin_white_sword.jpg',
        genres: metadata.aiType === 'comic' ? ['Truyện Tranh'] : ['Truyện Chữ', 'Tiên Hiệp'],
        description: metadata.description || `Đồng bộ từ ${sourceUrl}`,
        sourceUrl,
        status: 'Đang Ra',
        isFeatured: true,
        views: 1000,
        rating: 4.9,
        chapters: []
      };
      db.stories.unshift(story);
    }

    let importedCount = 0;
    let comicMode = metadata.aiType === 'comic';
    const chapterConcurrency = 4;

    for (let batchStart = 0; batchStart < chapterUrls.length; batchStart += chapterConcurrency) {
      if (isCancelled()) {
        clearTimeout(watchdog);
        return;
      }
      const batch = chapterUrls.slice(batchStart, batchStart + chapterConcurrency);

      await Promise.all(
        batch.map(async (chapterInfo, batchIdx) => {
          if (isCancelled()) return;
          const index = batchStart + batchIdx;
          try {
            const chapterHtml =
              chapterInfo.href === sourceUrl && mainHtml && chapterUrls.length === 1
                ? mainHtml
                : await fetchPublicHtml(chapterInfo.href, sourceUrl);

            let images =
              Array.isArray(chapterInfo.aiPageUrls) && chapterInfo.aiPageUrls.length
                ? chapterInfo.aiPageUrls
                : extractPageImages(chapterHtml, chapterInfo.href);

            // Check novel content first so novel pages with sidebar thumbnails aren't misclassified as comics
            const novelBody = extractNovelChapterTextFromHtml(chapterHtml);
            const isDefinitelyComic =
              metadata.aiType === 'comic' ||
              /truyenqq|nettruyen|truyen-tranh/i.test(chapterInfo.href) ||
              (images.length >= 5 && novelBody.length < 400);

            const pages = [];
            if (isDefinitelyComic && images.length >= 2) {
              comicMode = true;
              const selectedImages = images.slice(0, 250);
              const imgConc = 6;
              for (let pStart = 0; pStart < selectedImages.length; pStart += imgConc) {
                if (isCancelled()) break;
                const imgBatch = selectedImages.slice(pStart, pStart + imgConc);
                const downloadedPages = await Promise.all(
                  imgBatch.map(async (imageUrl, idxInside) => {
                    const pageIndex = pStart + idxInside;
                    if (!downloadOffline) {
                      return {
                        pageIndex,
                        page: {
                          imageUrl: `/api/external/image-proxy?url=${encodeURIComponent(imageUrl)}&referer=${encodeURIComponent(inferImageReferer(imageUrl, chapterInfo.href))}`,
                          caption: ''
                        }
                      };
                    }
                    try {
                      const imageName = await saveImportImage(
                        imageUrl,
                        `comic-${chapterInfo.number}-${pageIndex + 1}`,
                        jobId,
                        chapterInfo.href
                      );
                      return imageName
                        ? { pageIndex, page: { imageUrl: `/uploads/${imageName}`, caption: '' } }
                        : null;
                    } catch (_error) {
                      // Fallback to proxied image URL so no page is missing!
                      return {
                        pageIndex,
                        page: {
                          imageUrl: `/api/external/image-proxy?url=${encodeURIComponent(imageUrl)}&referer=${encodeURIComponent(inferImageReferer(imageUrl, chapterInfo.href))}`,
                          caption: ''
                        }
                      };
                    }
                  })
                );
                downloadedPages
                  .filter(Boolean)
                  .sort((a, b) => a.pageIndex - b.pageIndex)
                  .forEach(({ page }) => pages.push(page));
              }
            }

            const content = !pages.length
              ? (novelBody || stripHtmlMarkup(chapterHtml).slice(0, 50000))
              : '';

            if (!pages.length && content.length < 60) return;

            if (content) {
              const cur = importJobs.get(jobId) || {};
              updateImportJob(jobId, {
                downloadedBytes: (cur.downloadedBytes || 0) + Buffer.byteLength(content, 'utf8'),
                downloadedFiles: (cur.downloadedFiles || 0) + 1
              });
            }

            const number = Number(chapterInfo.number) || index + 1;
            const existingIndex = story.chapters.findIndex((c) => c.number === number);
            const importedChapter = {
              id: existingIndex >= 0 ? story.chapters[existingIndex].id : `chap_link_${Date.now()}_${index}`,
              number,
              title: chapterInfo.title || `${pages.length ? 'Chap' : 'Chương'} ${number}`,
              content,
              pages,
              isVipEarly: false,
              releaseAt: new Date().toISOString(),
              createdAt: new Date().toISOString()
            };
            if (existingIndex >= 0) story.chapters[existingIndex] = importedChapter;
            else story.chapters.push(importedChapter);
            importedCount += 1;
          } catch (_chapErr) {
            // Continue next chapter
          }
        })
      );

      story.chapters.sort((a, b) => a.number - b.number);
      saveDb();
      const processed = Math.min(batchStart + batch.length, chapterUrls.length);
      updateImportJob(jobId, {
        storyId: story.id,
        storyTitle: story.title,
        completedChapters: importedCount,
        percent: Math.min(96, 18 + Math.round((processed / Math.max(chapterUrls.length, 1)) * 78)),
        phase: `Đã đọc & tải ${processed}/${chapterUrls.length} chương (${importedCount} chương thành công)...`
      });
    }

    clearTimeout(watchdog);
    if (!importedCount) {
      // Remove empty newly-created shell story so DB stays clean
      if (!storyId && story.chapters.length === 0) {
        db.stories = db.stories.filter((s) => s.id !== story.id);
        saveDb();
      }
      updateImportJob(jobId, {
        status: 'error',
        percent: 100,
        phase: 'Không thể trích xuất nội dung chương',
        error: 'Trang đích có bật chống bot/Cloudflare hoặc yêu cầu đăng nhập. Hãy thử link từ MangaDex, Mê Truyện Chữ, Wattpad, TruyenQQ hoặc tải file .TXT!'
      });
      return;
    }

    story.type = comicMode ? 'comic' : 'novel';
    story.genres = comicMode
      ? [...new Set([...(story.genres || []).filter((g) => g !== 'Truyện Chữ'), 'Truyện Tranh'])]
      : [...new Set([...(story.genres || []).filter((g) => g !== 'Truyện Tranh'), 'Truyện Chữ'])];
    story.status = 'Đang Ra';
    story.wordCount = String(story.chapters.length);
    story.chapters.sort((a, b) => a.number - b.number);
    saveDb();

    updateImportJob(jobId, {
      status: 'success',
      percent: 100,
      storyId: story.id,
      storyTitle: story.title,
      completedChapters: importedCount,
      totalChapters: chapterUrls.length,
      phase: `Hoàn thành! Đã tải & nhập "${story.title}" (${importedCount} chương) vào Web!`,
      completedAt: Date.now()
    });
  } catch (error) {
    clearTimeout(watchdog);
    updateImportJob(jobId, {
      status: 'error',
      percent: 100,
      phase: 'Tải thất bại',
      error: error.message
    });
  }
});

// Bulk import nhiều chương Truyện Chữ cùng lúc từ văn bản (tự tách theo chữ "Chương 1:", "Chương 2:"...)
app.post('/api/admin/stories/:id/bulk-import', requireAdmin, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy truyện.' });
  const { rawText } = req.body;
  if (!rawText || !rawText.trim()) {
    return res.status(400).json({ error: 'Vui lòng dán nội dung nhiều chương cần tách tự động!' });
  }

  const parts = rawText.split(/(?=^Chương\s+\d+[:.-]?)/gim).map((p) => p.trim()).filter(Boolean);
  let added = 0;
  parts.forEach((block) => {
    const lines = block.split('\n');
    const firstLine = lines[0].trim();
    const body = lines.slice(1).join('\n').trim() || firstLine;
    const numMatch = firstLine.match(/Chương\s+(\d+)/i);
    const chapNum = numMatch ? Number(numMatch[1]) : story.chapters.length + 1;
    story.chapters.push({
      id: `chap_${Date.now()}_${added}`,
      number: chapNum,
      title: firstLine.startsWith('Chương') ? firstLine : `Chương ${chapNum}: ${firstLine.slice(0, 50)}`,
      content: body,
      isVipEarly: false,
      releaseAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    });
    added++;
  });
  story.chapters.sort((a, b) => a.number - b.number);
  saveDb();
  res.json({ added, story, message: `Đã tách và nhập tự động ${added} chương truyện!` });
});

app.get('/api/admin/payment-settings', requireAdmin, (_req, res) => {
  const db = loadDb();
  pruneExpiredCinemaState(db);
  const publicDomain = String(process.env.TEMV_PUBLIC_DOMAIN || 'https://temvtruyenhh3dvn.pages.dev').trim().replace(/\/+$/, '');
  const paymentConfig = db.paymentConfig || {};
  const allTx = db.transactions || [];
  const pendingTransactions = allTx.filter((t) => t.status === 'pending');
  res.json({
    paymentConfig: getPublicPaymentConfig(paymentConfig),
    sepay: {
      merchantId: paymentConfig.sepayMerchantId || '',
      environment: paymentConfig.sepayEnvironment === 'production' ? 'production' : 'sandbox',
      secretConfigured: Boolean(paymentConfig.sepaySecretEncrypted?.ciphertext)
    },
    sepayIpnUrl: publicDomain ? `${publicDomain}/api/wallet/sepay/ipn` : '',
    webhookUrl: publicDomain ? `${publicDomain}/api/wallet/webhook` : '',
    webhookSecret: ensureWalletWebhookSecret(),
    pendingTransactions,
    recentTransactions: allTx.slice(0, 50),
    transactions: allTx.slice(0, 80)
  });
});

app.put('/api/admin/payment-config', requireAdmin, (req, res) => {
  const db = loadDb();
  const { bankId, bankName, accountNo, accountName } = req.body || {};
  db.paymentConfig = {
    ...(db.paymentConfig || {}),
    bankId: String(bankId || '').trim(),
    bankName: String(bankName || '').trim(),
    accountNo: String(accountNo || '').trim(),
    accountName: String(accountName || '').trim()
  };
  saveDb();
  res.json({
    paymentConfig: getPublicPaymentConfig(db.paymentConfig),
    message: 'Đã cập nhật cấu hình Mã QR & Ngân hàng nhận tiền!'
  });
});

app.put('/api/admin/payment-sepay', requireAdmin, (req, res) => {
  const { merchantId, secretKey, environment } = req.body || {};
  const normalizedMerchantId = String(merchantId || '').trim();
  const normalizedSecretKey = String(secretKey || '').trim();
  const normalizedEnvironment = environment === 'production' ? 'production' : environment === 'sandbox' ? 'sandbox' : '';
  if (!normalizedMerchantId || !/^[A-Za-z0-9_-]{4,80}$/.test(normalizedMerchantId)) {
    return res.status(400).json({ error: 'Merchant ID SePay không hợp lệ.' });
  }
  if (!normalizedEnvironment) {
    return res.status(400).json({ error: 'Chọn môi trường SePay Sandbox hoặc Production.' });
  }
  const db = loadDb();
  const hasSavedSecret = Boolean(db.paymentConfig?.sepaySecretEncrypted?.ciphertext);
  if (!normalizedSecretKey && !hasSavedSecret) {
    return res.status(400).json({ error: 'Nhập Secret Key SePay để lưu cấu hình lần đầu.' });
  }
  if (normalizedSecretKey && (normalizedSecretKey.length < 16 || normalizedSecretKey.length > 512)) {
    return res.status(400).json({ error: 'Secret Key SePay có độ dài không hợp lệ.' });
  }

  let encryptedSecret = db.paymentConfig?.sepaySecretEncrypted;
  if (normalizedSecretKey) {
    try {
      encryptedSecret = encryptSepaySecret(normalizedSecretKey);
    } catch (err) {
      return res.status(500).json({ error: `Không thể bảo vệ Secret Key trên máy chủ: ${err.message}` });
    }
  }

  db.paymentConfig = {
    ...(db.paymentConfig || {}),
    sepayMerchantId: normalizedMerchantId,
    sepayEnvironment: normalizedEnvironment,
    sepaySecretEncrypted: encryptedSecret
  };
  saveDb();
  return res.json({
    sepay: {
      merchantId: db.paymentConfig.sepayMerchantId,
      environment: db.paymentConfig.sepayEnvironment,
      secretConfigured: true
    },
    message: `Đã lưu cấu hình SePay ${normalizedEnvironment === 'sandbox' ? 'Sandbox' : 'Production'} an toàn trên máy chủ.`
  });
});

app.post('/api/admin/payment-sepay/test', requireAdmin, async (_req, res) => {
  const db = loadDb();
  let credentials;
  try {
    credentials = getSepayCredentials(db.paymentConfig || {});
  } catch (err) {
    return res.status(500).json({ error: `Không thể đọc cấu hình SePay đã lưu: ${err.message}` });
  }
  if (!credentials) {
    return res.status(400).json({ error: 'Hãy lưu Merchant ID và Secret Key SePay trước khi kiểm tra.' });
  }
  try {
    await testSepayConnection(credentials);
    return res.json({
      success: true,
      message: `Kết nối SePay ${credentials.environment === 'sandbox' ? 'Sandbox' : 'Production'} thành công.`
    });
  } catch (err) {
    return res.status(502).json({ error: `Không kết nối được SePay: ${err.message}` });
  }
});

app.post(
  '/api/admin/payment-qr',
  requireAdmin,
  (req, res, next) => {
    paymentQrUpload.single('file')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message || 'Không thể tải ảnh QR lên.' });
      next();
    });
  },
  (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Chọn ảnh PNG, JPG hoặc WebP để tải lên.' });

    const bytes = req.file.buffer;
    let extension = '';
    if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
      extension = 'png';
    } else if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      extension = 'jpg';
    } else if (
      bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP'
    ) {
      extension = 'webp';
    }
    if (!extension) return res.status(400).json({ error: 'Tệp không phải ảnh PNG, JPG hoặc WebP hợp lệ.' });

    const db = loadDb();
    const previousFile = String(db.paymentConfig?.qrImageFile || '');
    const fileName = `payment-qr-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${extension}`;
    const filePath = path.join(UPLOADS_DIR, fileName);
    fs.writeFileSync(filePath, bytes, { flag: 'wx' });

    db.paymentConfig = {
      ...(db.paymentConfig || {}),
      qrImageFile: fileName,
      qrImageUrl: '/api/payment/qr-image'
    };
    saveDb();

    if (/^payment-qr-[a-zA-Z0-9-]+\.(?:png|jpe?g|webp)$/i.test(previousFile)) {
      const previousPath = path.join(UPLOADS_DIR, previousFile);
      if (fs.existsSync(previousPath)) {
        try {
          fs.unlinkSync(previousPath);
        } catch (err) {
          console.error('Unable to remove previous payment QR image:', err.message);
        }
      }
    }

    return res.json({
      paymentConfig: getPublicPaymentConfig(db.paymentConfig),
      message: 'Đã cập nhật ảnh mã QR thanh toán.'
    });
  }
);

// Admin duyệt thủ công đơn khi khách quên ghi mã đơn TEMVxxxxxx (sau khi Admin đã kiểm tra tiền vào tài khoản)
app.post('/api/admin/transactions/:id/approve', requireAdmin, (req, res) => {
  const db = loadDb();
  const tx = (db.transactions || []).find((t) => t.id === req.params.id);
  if (!tx) return res.status(404).json({ error: 'Không tìm thấy đơn giao dịch.' });
  if (tx.status === 'completed') return res.status(400).json({ error: 'Đơn này đã hoàn thành trước đó rồi!' });

  const targetUser = db.users.find((u) => u.id === tx.userId);
  if (!targetUser) return res.status(404).json({ error: 'Không tìm thấy tài khoản người dùng của đơn này.' });

  const { realCinemaBookingCode = '' } = req.body || {};
  fulfillVerifiedOrder(
    db,
    tx,
    targetUser,
    tx.amount,
    'Admin Đối Soát Ngân Hàng',
    `admin_${Date.now()}`,
    String(realCinemaBookingCode || '').trim()
  );
  saveDb();
  res.json({
    transaction: tx,
    message: `✅ Đã xác nhận tiền về & hoàn thành đơn ${tx.orderCode || tx.id} (${tx.amount.toLocaleString('vi-VN')}đ)!`
  });
});

app.post('/api/admin/transactions/:id/reject', requireAdmin, (req, res) => {
  const db = loadDb();
  const tx = (db.transactions || []).find((t) => t.id === req.params.id);
  if (!tx) return res.status(404).json({ error: 'Không tìm thấy đơn giao dịch.' });
  if (tx.status === 'completed') return res.status(400).json({ error: 'Không thể hủy đơn đã hoàn thành.' });

  tx.status = 'rejected';
  tx.rejectReason = String(req.body?.reason || '').trim();
  tx.rejectedAt = new Date().toISOString();
  if (tx.orderType === 'cinema_ticket' && tx.ticketId) {
    const ticket = (db.cinemaTickets || []).find((t) => t.id === tx.ticketId);
    if (ticket) ticket.status = 'rejected';
  }
  saveDb();
  res.json({ transaction: tx, message: `Đã từ chối đơn ${tx.orderCode || tx.id}.` });
});

app.delete('/api/admin/stories/:id/chapters/:chapterId', requireAdmin, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy truyện.' });
  story.chapters = story.chapters.filter((c) => c.id !== req.params.chapterId);
  saveDb();
  res.json({ story });
});

// Admin Movies
app.get('/api/admin/movies', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ movies: db.movies });
});

app.post('/api/admin/movies', requireAdmin, (req, res) => {
  const { title, director, poster, backdrop, genres, year, description, isFeatured, isVip } = req.body;
  if (!title) return res.status(400).json({ error: 'Vui lòng nhập tên bộ phim.' });
  const db = loadDb();
  const newMovie = {
    id: `movie_${Date.now()}`,
    title: title.trim(),
    director: director?.trim() || 'Tiên Giới Studio',
    poster: poster || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    backdrop: backdrop || poster || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1400&q=80',
    genres: Array.isArray(genres) ? genres : (genres || 'Hoạt Hình 3D, Tu Tiên').split(',').map((g) => g.trim()).filter(Boolean),
    year: Number(year) || 2026,
    rating: 9.5,
    views: 1,
    isFeatured: Boolean(isFeatured),
    isVip: Boolean(isVip),
    description: description || '',
    episodes: []
  };
  db.movies.unshift(newMovie);

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: null,
    title: `🎬 Siêu Phẩm Phim Mới: ${newMovie.title}`,
    message: `Bộ phim "${newMovie.title}" đã chính thức công chiếu trên Tiên Giới Các!`,
    type: 'movie',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();
  res.json({ movie: newMovie, message: 'Đã thêm bộ phim mới thành công!' });
});

app.put('/api/admin/movies/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((m) => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy phim.' });
  const { title, director, poster, backdrop, genres, year, description, isFeatured, isVip } = req.body;
  if (title !== undefined) movie.title = title;
  if (director !== undefined) movie.director = director;
  if (poster !== undefined) movie.poster = poster;
  if (backdrop !== undefined) movie.backdrop = backdrop;
  if (genres !== undefined) {
    movie.genres = Array.isArray(genres) ? genres : String(genres).split(',').map((g) => g.trim()).filter(Boolean);
  }
  if (year !== undefined) movie.year = Number(year);
  if (description !== undefined) movie.description = description;
  if (isFeatured !== undefined) movie.isFeatured = Boolean(isFeatured);
  if (isVip !== undefined) movie.isVip = Boolean(isVip);
  saveDb();
  res.json({ movie, message: 'Đã cập nhật thông tin phim!' });
});

app.delete('/api/admin/movies/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.movies = db.movies.filter((m) => m.id !== req.params.id);
  saveDb();
  res.json({ success: true });
});

app.post('/api/admin/movies/:id/episodes', requireAdmin, (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((m) => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy phim.' });

  const { number, title, videoUrl, duration, isVipEarly, earlyHours } = req.body;
  if (!title || !videoUrl) {
    return res.status(400).json({ error: 'Vui lòng nhập tiêu đề tập và link/file Video!' });
  }

  const epNum = Number(number) || movie.episodes.length + 1;
  const hours = Number(earlyHours) || 48;
  const releaseAt = isVipEarly
    ? new Date(Date.now() + hours * 3600 * 1000).toISOString()
    : new Date().toISOString();

  const newEp = {
    id: `ep_${Date.now()}`,
    number: epNum,
    title: title.trim(),
    videoUrl: videoUrl.trim(),
    duration: duration || '24:00',
    isVipEarly: Boolean(isVipEarly),
    releaseAt,
    createdAt: new Date().toISOString()
  };
  movie.episodes.push(newEp);
  movie.episodes.sort((a, b) => a.number - b.number);

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: null,
    title: `🔥 Tập Phim Mới Lên Sóng: ${movie.title}`,
    message: `${newEp.title} đã cập nhật${isVipEarly ? ` (Đặc quyền VIP xem trước ${hours}h!)` : '!'}`,
    type: isVipEarly ? 'vip' : 'movie',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();
  res.json({ episode: newEp, movie, message: 'Đã đăng tải tập phim mới & phát thông báo!' });
});

app.delete('/api/admin/movies/:id/episodes/:episodeId', requireAdmin, (req, res) => {
  const db = loadDb();
  const movie = db.movies.find((m) => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Không tìm thấy phim.' });
  movie.episodes = movie.episodes.filter((e) => e.id !== req.params.episodeId);
  saveDb();
  res.json({ movie });
});

// Admin Users & Notifications & Skins & Bosses
app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ users: db.users.map(sanitizeUser) });
});

app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy người dùng.' });

  const { balance, vipTier, vipDays, realmId, linhThach, role, verified } = req.body;
  if (balance !== undefined) user.balance = Number(balance);
  if (realmId !== undefined) user.realmId = Math.max(0, Math.min(REALMS.length - 1, Number(realmId)));
  if (linhThach !== undefined) user.items.linhThach = Number(linhThach);
  if (role !== undefined) user.role = role;
  if (verified !== undefined) user.verified = Boolean(verified);
  if (vipTier !== undefined) {
    user.vipTier = vipTier;
    user.vipExpiresAt = vipTier === 'none'
      ? null
      : new Date(Date.now() + (Number(vipDays) || 30) * 86400 * 1000).toISOString();
  }
  saveDb();
  res.json({
    user: sanitizeUser(user),
    message:
      verified !== undefined
        ? user.verified
          ? `✅ Đã cấp Dấu Tích Xanh cho ${user.displayName}!`
          : `Đã gỡ Dấu Tích Xanh của ${user.displayName}.`
        : 'Đã cập nhật dữ liệu người dùng!'
  });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  if (target.role === 'admin') {
    return res.status(403).json({ error: 'Không thể xóa tài khoản Quản Trị Viên!' });
  }
  db.users = db.users.filter((u) => u.id !== target.id);
  userLastActiveMap.delete(target.id);
  saveDb();
  res.json({ deleted: true, message: `Đã xóa tài khoản ${target.displayName} (${target.email || target.username}).` });
});

// ==================== HỆ THỐNG MÃ QUÀ TẶNG GIFTCODE (CHỈ TẶNG TOKEN AI & LINH THẠCH) ====================
function ensureGiftCodes(db) {
  if (!Array.isArray(db.giftCodes)) {
    db.giftCodes = [];
    saveDb();
  }
}

app.get('/api/admin/giftcodes', requireAdmin, (_req, res) => {
  const db = loadDb();
  ensureGiftCodes(db);
  res.json({ giftCodes: db.giftCodes });
});

app.post('/api/admin/giftcodes/restore', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureGiftCodes(db);
  const incoming = Array.isArray(req.body?.giftCodes) ? req.body.giftCodes : [];
  let added = 0;
  for (const item of incoming) {
    const cleanCode = String(item?.code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (cleanCode.length < 3) continue;
    if (db.giftCodes.some((g) => g.code === cleanCode)) continue;
    db.giftCodes.push({
      id: item.id || `gc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      code: cleanCode,
      title: String(item.title || `Quà Tặng ${cleanCode}`).trim(),
      tokens: Math.max(0, Math.floor(Number(item.tokens) || 0)),
      linhThach: Math.max(0, Math.floor(Number(item.linhThach) || 0)),
      maxUses: Math.max(1, Math.floor(Number(item.maxUses) || 100)),
      usedBy: Array.isArray(item.usedBy) ? item.usedBy : [],
      active: item.active !== false,
      expiresAt: item.expiresAt || null,
      createdAt: item.createdAt || new Date().toISOString()
    });
    added++;
  }
  if (added > 0) saveDb();
  res.json({ giftCodes: db.giftCodes, restored: added });
});

app.post('/api/admin/giftcodes', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureGiftCodes(db);
  const { code = '', title = '', tokens = 0, linhThach = 0, maxUses = 100, expiresAt = '' } = req.body || {};
  const cleanCode = String(code || `TEMV${crypto.randomInt(10000, 99999)}`).trim().toUpperCase().replace(/\s+/g, '');
  const cleanTokens = Math.max(0, Math.floor(Number(tokens) || 0));
  const cleanLinhThach = Math.max(0, Math.floor(Number(linhThach) || 0));
  if (cleanCode.length < 3) return res.status(400).json({ error: 'Mã quà tặng tối thiểu 3 ký tự!' });
  if (cleanTokens === 0 && cleanLinhThach === 0) {
    return res.status(400).json({ error: 'Vui lòng nhập số Token AI hoặc Linh Thạch muốn tặng!' });
  }
  if (db.giftCodes.some((g) => g.code === cleanCode)) {
    return res.status(400).json({ error: `Mã quà tặng "${cleanCode}" đã tồn tại!` });
  }

  const gc = {
    id: `gc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    code: cleanCode,
    title: String(title || `Quà Tặng ${cleanCode}`).trim(),
    tokens: cleanTokens,
    linhThach: cleanLinhThach,
    maxUses: Math.max(1, Math.floor(Number(maxUses) || 100)),
    usedBy: [],
    active: true,
    expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
    createdAt: new Date().toISOString()
  };
  db.giftCodes.unshift(gc);

  // Tự động đẩy thông báo toàn hệ thống + cập nhật thanh chữ chạy trên màn hình!
  const rewardParts = [];
  if (gc.linhThach > 0) rewardParts.push(`${gc.linhThach.toLocaleString('vi-VN')} Linh Thạch`);
  if (gc.tokens > 0) rewardParts.push(`${gc.tokens.toLocaleString('vi-VN')} Token AI`);
  const rewardSummary = rewardParts.join(' + ');

  db.notifications = Array.isArray(db.notifications) ? db.notifications : [];
  db.notifications.unshift({
    id: `notif_gc_${Date.now()}`,
    userId: null,
    title: `🎁 Mã Quà Tặng Mới: ${gc.code}`,
    message: `Nhập mã [${gc.code}] tại mục Ví VIP để nhận ngay ${rewardSummary}! (Giới hạn ${gc.maxUses} lượt)`,
    type: 'reward',
    readBy: [],
    createdAt: new Date().toISOString()
  });

  db.marqueeConfig = {
    enabled: true,
    text: `🎁 CODE QUÀ TẶNG MỚI: [${gc.code}] — Nhận ngay ${rewardSummary} (${gc.maxUses} lượt)! Vào mục Ví VIP → Nhập Mã Quà Tặng ngay đạo hữu ơi! ✨`,
    speedSeconds: (db.marqueeConfig && db.marqueeConfig.speedSeconds) || 26,
    updatedAt: new Date().toISOString()
  };

  saveDb();
  res.json({ giftCode: gc, message: `🎁 Đã tạo mã "${gc.code}" (+${gc.tokens} Token AI, +${gc.linhThach} Linh Thạch) & tự động phát chữ chạy thông báo toàn web!` });
});

app.put('/api/admin/giftcodes/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureGiftCodes(db);
  const gc = db.giftCodes.find((g) => g.id === req.params.id);
  if (!gc) return res.status(404).json({ error: 'Không tìm thấy mã quà tặng.' });
  const { title, tokens, linhThach, maxUses, active, expiresAt } = req.body || {};
  if (title !== undefined) gc.title = String(title).trim();
  if (tokens !== undefined) gc.tokens = Math.max(0, Math.floor(Number(tokens) || 0));
  if (linhThach !== undefined) gc.linhThach = Math.max(0, Math.floor(Number(linhThach) || 0));
  if (maxUses !== undefined) gc.maxUses = Math.max(1, Math.floor(Number(maxUses) || 1));
  if (active !== undefined) gc.active = Boolean(active);
  if (expiresAt !== undefined) gc.expiresAt = expiresAt ? new Date(expiresAt).toISOString() : null;
  saveDb();
  res.json({ giftCode: gc, message: `✅ Đã cập nhật mã quà tặng "${gc.code}"!` });
});

app.delete('/api/admin/giftcodes/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureGiftCodes(db);
  db.giftCodes = db.giftCodes.filter((g) => g.id !== req.params.id);
  saveDb();
  res.json({ deleted: true, message: 'Đã xóa mã quà tặng.' });
});

app.post('/api/giftcodes/redeem', requireAuth, (req, res) => {
  const db = loadDb();
  ensureGiftCodes(db);
  const cleanCode = String(req.body?.code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!cleanCode) return res.status(400).json({ error: 'Vui lòng nhập mã quà tặng!' });

  const gc = db.giftCodes.find((g) => g.code === cleanCode);
  if (!gc) return res.status(404).json({ error: 'Mã quà tặng không tồn tại hoặc nhập sai!' });
  if (!gc.active) return res.status(400).json({ error: 'Mã quà tặng này đã bị tạm khóa!' });
  if (gc.expiresAt && new Date(gc.expiresAt) < new Date()) {
    return res.status(400).json({ error: 'Mã quà tặng này đã hết hạn sử dụng!' });
  }
  gc.usedBy = Array.isArray(gc.usedBy) ? gc.usedBy : [];
  if (gc.usedBy.includes(req.user.id)) {
    return res.status(400).json({ error: 'Bạn đã nhập mã quà tặng này trước đó rồi!' });
  }
  if (gc.usedBy.length >= gc.maxUses) {
    return res.status(400).json({ error: 'Mã quà tặng này đã hết lượt nhập!' });
  }

  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  user.items = user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };

  if (gc.tokens > 0) {
    user.aiTokens = Math.max(0, Number(user.aiTokens) || 0) + gc.tokens;
  }
  if (gc.linhThach > 0) {
    user.items.linhThach = Math.max(0, Number(user.items.linhThach) || 0) + gc.linhThach;
  }
  gc.usedBy.push(user.id);

  const rewardParts = [];
  if (gc.tokens > 0) rewardParts.push(`+${gc.tokens.toLocaleString('vi-VN')} Token AI`);
  if (gc.linhThach > 0) rewardParts.push(`+${gc.linhThach.toLocaleString('vi-VN')} Linh Thạch`);

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: user.id,
    title: `🎁 Nhận Quà Từ Mã ${gc.code} Thành Công!`,
    message: `Bạn vừa nhận được ${rewardParts.join(' và ')} từ mã quà tặng "${gc.title}"!`,
    type: 'game',
    createdAt: new Date().toISOString(),
    readBy: []
  });
  saveDb();

  res.json({
    user: sanitizeUser(user),
    reward: { tokens: gc.tokens, linhThach: gc.linhThach },
    message: `🎉 Nhập mã ${gc.code} thành công! Bạn nhận được ${rewardParts.join(' & ')}!`
  });
});

app.post('/api/admin/notifications', requireAdmin, (req, res) => {
  const { title, message, type, userId } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: 'Vui lòng nhập tiêu đề và nội dung thông báo!' });
  }
  const db = loadDb();
  const notif = {
    id: `notif_${Date.now()}`,
    userId: userId || null,
    title: title.trim(),
    message: message.trim(),
    type: type || 'info',
    createdAt: new Date().toISOString(),
    readBy: []
  };
  db.notifications.unshift(notif);
  saveDb();
  res.json({ notification: notif, message: 'Đã phát thông báo Thiên Đạo thành công!' });
});

app.post('/api/admin/skins', requireAdmin, (req, res) => {
  const { name, description, image, price, currency, rarity, auraColor, bonusPower } = req.body;
  if (!name) return res.status(400).json({ error: 'Vui lòng nhập tên Skin!' });
  const db = loadDb();
  const newSkin = {
    id: `skin_${Date.now()}`,
    name,
    tag: rarity || 'Tiên Phẩm',
    description: description || 'Mô hình 2D Tọa Thiền tuyệt mỹ.',
    image: image || '/assets/skins/skin_white_sword.jpg',
    price: Number(price) || 200,
    currency: 'balance',
    rarity: rarity || 'Tiên Phẩm',
    auraColor: auraColor || '#38bdf8',
    bonusPower: Number(bonusPower) || 500
  };
  db.skins.push(newSkin);
  saveDb();
  res.json({ skin: newSkin, message: 'Đã thêm Mô Hình 2D mới vào Kho Skin!' });
});

app.post('/api/admin/bosses', requireAdmin, (req, res) => {
  const { name, title, minRealmId, maxHp, attack, color, avatarEmoji, description, expReward, linhThachReward } = req.body;
  if (!name) return res.status(400).json({ error: 'Vui lòng nhập tên Boss!' });
  const db = loadDb();
  const newBoss = {
    id: `boss_${Date.now()}`,
    name,
    title: title || 'Thái Cổ Yêu Tôn',
    minRealmId: Number(minRealmId) || 0,
    recommendedPower: Math.floor((Number(maxHp) || 5000) / 10),
    maxHp: Number(maxHp) || 5000,
    attack: Number(attack) || 120,
    color: color || '#ef4444',
    avatarEmoji: avatarEmoji || '🐲',
    description: description || 'Đại yêu hung tàn trấn giữ bí cảnh.',
    rewards: {
      exp: Number(expReward) || 300,
      linhThach: Number(linhThachReward) || 120,
      danDuoc: 5,
      doKiepPhu: 2
    }
  };
  db.bosses.push(newBoss);
  saveDb();
  res.json({ boss: newBoss, message: 'Đã triệu hồi Boss mới vào Bí Cảnh!' });
});

// ==================== EXTERNAL API INTEGRATION (OTRUYEN + KKPHIM / OPHIM) ====================

function upsertStoryIntoDb(db, mappedStory) {
  const idx = db.stories.findIndex(
    (s) =>
      s.id === mappedStory.id ||
      (s.externalSlug &&
        s.externalSlug === mappedStory.externalSlug &&
        (!s.externalSource || !mappedStory.externalSource || s.externalSource === mappedStory.externalSource))
  );
  if (idx >= 0) {
    const existing = db.stories[idx];
    const oldChapMap = new Map((existing.chapters || []).map((c) => [c.id, c]));
    const mergedChapters = mappedStory.chapters.map((ch) => {
      const prev = oldChapMap.get(ch.id);
      if (!prev) return ch;
      return {
        ...ch,
        pages: prev.pages?.length > 0 ? prev.pages : ch.pages,
        dynamicPages: prev.pages?.length > 0 && prev.dynamicPages === false ? false : ch.dynamicPages,
        content: prev.content ? prev.content : ch.content,
        dynamicContent: prev.content ? false : ch.dynamicContent
      };
    });
    db.stories[idx] = {
      ...existing,
      ...mappedStory,
      id: existing.id,
      views: existing.views || mappedStory.views,
      chapters: mergedChapters
    };
    return { story: db.stories[idx], isNew: false };
  }
  db.stories.unshift(mappedStory);
  return { story: mappedStory, isNew: true };
}

function upsertMovieIntoDb(db, mappedMovie) {
  const idx = db.movies.findIndex(
    (m) =>
      m.id === mappedMovie.id ||
      (m.externalSlug &&
        m.externalSlug === mappedMovie.externalSlug &&
        m.externalSource === mappedMovie.externalSource)
  );
  if (idx >= 0) {
    const existing = db.movies[idx];
    db.movies[idx] = {
      ...existing,
      ...mappedMovie,
      id: existing.id,
      views: existing.views || mappedMovie.views
    };
    return { movie: db.movies[idx], isNew: false };
  }
  db.movies.unshift(mappedMovie);
  return { movie: mappedMovie, isNew: true };
}

// Cover & Page Image Proxy with smart Referer header so external comic/novel CDNs load 100% reliably
app.get('/api/external/image-proxy', async (req, res) => {
  try {
    const rawUrl = String(req.query.url || '');
    if (!/^https?:\/\//i.test(rawUrl)) return res.status(400).end();
    const isMd = /mangadex\.org/i.test(rawUrl);
    const referer = inferImageReferer(rawUrl, String(req.query.referer || ''));
    const upstream = await fetch(rawUrl, {
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        'User-Agent': isMd ? MANGADEX_UA : BROWSER_UA,
        ...(referer ? { Referer: referer } : {})
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15_000)
    });
    if (!upstream.ok) return res.status(upstream.status).end();
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch {
    res.status(502).end();
  }
});

// 1. Browse / Search Live Vietnamese Stories across 3 APIs (mangadex_vi | metruyen_vi | wattpad_vi)
app.get('/api/external/otruyen/categories', async (_req, res) => {
  try {
    const categories = await otruyenGetCategories();
    res.json({ categories });
  } catch (err) {
    res.status(502).json({ error: `Lỗi kết nối API Truyện: ${err.message}` });
  }
});

app.get('/api/external/otruyen', async (req, res) => {
  try {
    const {
      provider = 'mangadex_vi',
      mode = 'home',
      type = 'truyen-moi',
      slug = '',
      keyword = '',
      page = 1
    } = req.query;

    const data = await storyApiBrowse({
      provider: String(provider),
      mode: String(mode),
      type: String(type),
      slug: String(slug),
      keyword: String(keyword),
      page
    });

    const db = loadDb();
    const items = (data.items || []).map((it) => {
      const existing = db.stories.find(
        (s) =>
          s.externalSlug === it.slug ||
          s.truyenqqSlug === it.slug
      );
      return {
        ...it,
        provider: it.provider || String(provider),
        importedStoryId: existing?.id || null
      };
    });

    res.json({ items, pagination: data.pagination, provider: String(provider) });
  } catch (err) {
    res.status(502).json({ error: `Lỗi lấy danh sách từ API Truyện: ${err.message}` });
  }
});

// Reader 1-click open any Story from any of the 3 Vietnamese Story APIs directly inside TEMV Reader
app.post('/api/external/otruyen/open', async (req, res) => {
  try {
    const { slug, provider = 'mangadex_vi' } = req.body;
    if (!slug) return res.status(400).json({ error: 'Thiếu mã truyện!' });
    const resolvedProvider = detectStoryProviderFromInput(slug, String(provider));
    const normalizedSlug =
      resolvedProvider === 'mangadex_vi' ? await normalizeComicImportReference(slug) : String(slug).trim();

    const db = loadDb();
    const existing = db.stories.find(
      (s) =>
        s.externalSlug === normalizedSlug ||
        s.truyenqqSlug === normalizedSlug ||
        s.id === `story_md_${normalizedSlug}` ||
        s.id === `story_tqq_${normalizedSlug}` ||
        s.id === `story_mtc_${normalizedSlug}` ||
        s.id === `story_wp_${normalizedSlug}` ||
        s.id === `story_ot_${normalizedSlug}`
    );
    if (existing && (existing.chapters || []).length > 0) {
      return res.json({ storyId: existing.id, story: existing });
    }

    const detailPayload = await storyApiGetDetail(normalizedSlug, resolvedProvider);
    const mapped = mapExternalToStory(detailPayload, { vipLastCount: 0 });
    if (!mapped.chapters.length) {
      return res.status(404).json({
        error: 'Nguồn truyện hiện chưa có chương công khai nào cho bộ này.'
      });
    }
    const { story } = upsertStoryIntoDb(db, mapped);
    saveDb();
    res.json({ storyId: story.id, story });
  } catch (err) {
    res.status(502).json({ error: `Không thể mở truyện: ${err.message}` });
  }
});

// Admin Import / Sync Story (MangaDex VI / MeTruyenChu VN / Wattpad VI) with VIP Early-Access Lock control
app.post('/api/admin/external/import-otruyen', requireAdmin, async (req, res) => {
  try {
    const {
      slug,
      provider = 'mangadex_vi',
      vipLastCount = 2,
      vipEarlyHours = 48,
      announce = true
    } = req.body;
    if (!slug) return res.status(400).json({ error: 'Vui lòng nhập link/tên/mã truyện cần nhập!' });

    const resolvedProvider = detectStoryProviderFromInput(slug, String(provider));
    const detailPayload = await storyApiGetDetail(slug, resolvedProvider);
    const mapped = mapExternalToStory(detailPayload, {
      vipLastCount: Number(vipLastCount) || 0,
      vipEarlyHours: Number(vipEarlyHours) || 48
    });

    const db = loadDb();
    const { story, isNew } = upsertStoryIntoDb(db, mapped);

    if (announce) {
      db.notifications.unshift({
        id: `notif_${Date.now()}`,
        userId: null,
        title: `📚 ${isNew ? 'Truyện Mới Lên Sàn' : 'Cập Nhật Chương Mới'}: ${story.title}`,
        message: `Đã đồng bộ ${story.chapters.length} chương ${story.type === 'comic' ? 'truyện tranh' : 'truyện chữ'} "${story.title}"! Đọc ngay để nhận Tu Vi & Tinh Thạch!`,
        type: 'story',
        createdAt: new Date().toISOString(),
        readBy: []
      });
    }

    saveDb();
    res.json({
      story,
      message: `${isNew ? 'Đã nhập mới' : 'Đã cập nhật'} "${story.title}" (${story.chapters.length} chương, khóa VIP ${Number(vipLastCount) || 0} chương cuối)!`
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// 2. Browse / Search Live KKPhim & OPhim 3D Movies
app.get('/api/external/movies', async (req, res) => {
  try {
    const { type = 'hoat-hinh', keyword = '', page = 1, provider = 'kkophim' } = req.query;
    let data;
    if (provider === 'nguonc') {
      data = await nguoncMovieApiSearch(String(keyword || 'phim'), page);
    } else {
      data =
        keyword && String(keyword).trim()
          ? await movieApiSearch(String(keyword), page)
          : await movieApiGetList(String(type), page);
    }

    const db = loadDb();
    const supportedSources = provider === 'nguonc' ? ['nguonc'] : ['kkphim', 'ophim'];
    const items = (data.items || []).map((it) => {
      const importedMovie = db.movies.find(
        (movie) =>
          movie.externalSlug === it.slug &&
          supportedSources.includes(movie.externalSource)
      );
      return { ...it, importedMovieId: importedMovie?.id || null };
    });

    res.json({ items, pagination: data.pagination });
  } catch (err) {
    res.status(502).json({ error: `Lỗi kết nối API Phim: ${err.message}` });
  }
});

// Viewer 1-click open any 3D movie inside TEMV Cinema
app.post('/api/external/movies/open', async (req, res) => {
  try {
    const { slug, provider = 'kkophim' } = req.body;
    if (!slug) return res.status(400).json({ error: 'Thiếu slug phim!' });
    const db = loadDb();
    const supportedSources = provider === 'nguonc' ? ['nguonc'] : ['kkphim', 'ophim'];
    const existing = db.movies.find(
      (movie) =>
        movie.externalSlug === slug &&
        supportedSources.includes(movie.externalSource)
    );
    if (existing) {
      return res.json({ movieId: existing.id, movie: existing });
    }
    const detail = provider === 'nguonc'
      ? await nguoncMovieApiGetDetail(slug)
      : await movieApiGetDetail(slug);
    const mapped = provider === 'nguonc'
      ? mapNguoncToMovie(detail, { vipLastCount: 0 })
      : mapExternalToMovie(detail, { vipLastCount: 0 });
    const { movie } = upsertMovieIntoDb(db, mapped);
    saveDb();
    res.json({ movieId: movie.id, movie });
  } catch (err) {
    res.status(502).json({ error: `Không thể mở phim từ API: ${err.message}` });
  }
});

// Admin Import / Sync 3D Movie with VIP Early-Access Lock control
app.post('/api/admin/external/import-movie', requireAdmin, async (req, res) => {
  try {
    const { slug, provider = 'kkophim', vipLastCount = 2, vipEarlyHours = 48, announce = true } = req.body;
    if (!slug) return res.status(400).json({ error: 'Vui lòng nhập slug hoặc chọn phim cần nhập!' });

    const detail = provider === 'nguonc'
      ? await nguoncMovieApiGetDetail(slug)
      : await movieApiGetDetail(slug);
    const mapped = provider === 'nguonc'
      ? mapNguoncToMovie(detail, {
          vipLastCount: Number(vipLastCount) || 0,
          vipEarlyHours: Number(vipEarlyHours) || 48
        })
      : mapExternalToMovie(detail, {
          vipLastCount: Number(vipLastCount) || 0,
          vipEarlyHours: Number(vipEarlyHours) || 48
        });

    const db = loadDb();
    const existing = db.movies.find(
      (item) =>
        item.id === mapped.id ||
        (item.externalSlug === mapped.externalSlug &&
          item.externalSource === mapped.externalSource)
    );
    const previousEpisodeIds = new Set((existing?.episodes || []).map((episode) => episode.id));
    const { movie, isNew } = upsertMovieIntoDb(db, mapped);
    const newEpisodeCount = isNew
      ? movie.episodes.length
      : movie.episodes.filter((episode) => !previousEpisodeIds.has(episode.id)).length;

    if (announce) {
      db.notifications.unshift({
        id: `notif_${Date.now()}`,
        userId: null,
        title: `🎬 ${isNew ? 'Phim Mới Công Chiếu' : newEpisodeCount > 0 ? 'Tập Phim Mới' : 'Phim Được Cập Nhật'}: ${movie.title}`,
        message: isNew
          ? `Đã thêm ${movie.episodes.length} tập phim "${movie.title}" vào kho phim.`
          : newEpisodeCount > 0
            ? `Đã đồng bộ thông tin "${movie.title}" và thêm ${newEpisodeCount} tập phim mới.`
            : `Đã đồng bộ lại toàn bộ thông tin và ${movie.episodes.length} tập phim "${movie.title}".`,
        type: 'movie',
        createdAt: new Date().toISOString(),
        readBy: []
      });
    }

    saveDb();
    res.json({
      movie,
      message: isNew
        ? `Đã nhập mới "${movie.title}" với ${movie.episodes.length} tập phim.`
        : newEpisodeCount > 0
          ? `Đã cập nhật toàn bộ thông tin "${movie.title}" và thêm ${newEpisodeCount} tập mới (tổng ${movie.episodes.length} tập).`
          : `Đã làm mới toàn bộ thông tin và danh sách tập của "${movie.title}" (${movie.episodes.length} tập); API hiện chưa có tập mới.`
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Admin 1-Click Auto-Import Batch (Imports Top Cultivation Comics + Top 3D Donghua simultaneously!)
app.post('/api/admin/external/quick-pack', requireAdmin, async (req, res) => {
  try {
    const { vipLastCount = 2 } = req.body;
    const db = loadDb();
    let importedStories = 0;
    let importedMovies = 0;

    // 1. Grab 6 fresh Cultivation/Manhua comics
    const comicList = await otruyenGetByCategory('manhua', 1);
    for (const c of (comicList.items || []).slice(0, 6)) {
      try {
        const detailObj = await otruyenGetDetail(c.slug);
        const mapped = mapOTruyenToStory(detailObj, null, { vipLastCount: Number(vipLastCount) || 0 });
        upsertStoryIntoDb(db, mapped);
        importedStories++;
      } catch {}
    }

    // 2. Grab 6 fresh Animation / 3D Donghua from KKPhim 'hoat-hinh'
    const movieList = await movieApiGetList('hoat-hinh', 1);
    for (const m of (movieList.items || []).slice(0, 6)) {
      try {
        const detail = await movieApiGetDetail(m.slug);
        const mapped = mapExternalToMovie(detail, { vipLastCount: Number(vipLastCount) || 0 });
        upsertMovieIntoDb(db, mapped);
        importedMovies++;
      } catch {}
    }

    saveDb();
    res.json({
      importedStories,
      importedMovies,
      message: `⚡ Đã tự động nạp nhanh ${importedStories} bộ Truyện Tranh Manhua & ${importedMovies} bộ Phim Hoạt Hình vào hệ thống TEMV!`
    });
  } catch (err) {
    res.status(502).json({ error: `Lỗi nạp nhanh gói dữ liệu: ${err.message}` });
  }
});

// ==================== AUTHOR STUDIO & AI CO-WRITER API (CHO PHÉP MỌI NGƯỜI TỰ VIẾT & ĐĂNG TRUYỆN) ====================

function sanitizeRichStoryHtml(rawHtml = '') {
  return String(rawHtml || '')
    .replace(/<(script|style|iframe|object|embed|form|input|button|link|meta)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|input|button|link|meta)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .trim();
}

function richHtmlToPlainText(html = '') {
  return decodeHtmlEntities(
    String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<hr[^>]*>/gi, '\n❖ ────────── ✦ ────────── ❖\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function canManageStory(user, story) {
  if (!user || !story) return false;
  if (user.role === 'admin') return true;
  return Boolean(story.authorId && story.authorId === user.id);
}

// 1. Lấy danh sách tác phẩm do người dùng hiện tại sáng tác
app.get('/api/author/my-stories', requireAuth, (req, res) => {
  const db = loadDb();
  const list = db.stories
    .filter((s) => s.authorId === req.user.id || (req.user.role === 'admin' && s.isUserAuthored))
    .map((s) => normalizeStoryUrls(s));
  res.json({ stories: list });
});

// 2. Tạo bộ Truyện Chữ hoặc Truyện Tranh mới (tự động hiển thị ngay ở giao diện Truyện)
app.post('/api/author/stories', requireAuth, (req, res) => {
  const { title, type = 'novel', penName = '', cover = '', genres = '', status = 'Đang Ra', description = '' } = req.body || {};
  if (!title || String(title).trim().length < 2) {
    return res.status(400).json({ error: 'Vui lòng nhập tên bộ truyện (ít nhất 2 ký tự)!' });
  }

  const db = loadDb();
  const storyType = type === 'comic' ? 'comic' : 'novel';
  const parsedGenres = Array.isArray(genres)
    ? genres
    : String(genres || '')
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);
  const defaultTypeTag = storyType === 'comic' ? 'Truyện Tranh' : 'Truyện Chữ';
  const finalGenres = [...new Set([defaultTypeTag, 'Sáng Tác', ...(parsedGenres.length ? parsedGenres : ['Tiên Hiệp'])])];

  const authorName = String(penName || '').trim() || req.user.displayName || req.user.username;
  const defaultCover =
    storyType === 'comic'
      ? '/assets/skins/skin_purple_void.jpg'
      : '/assets/skins/skin_white_sword.jpg';

  const newStory = {
    id: `author_${storyType}_${Date.now()}`,
    type: storyType,
    isUserAuthored: true,
    authorId: req.user.id,
    authorUsername: req.user.username,
    title: String(title).trim(),
    author: authorName,
    cover: String(cover || '').trim() || defaultCover,
    banner: String(cover || '').trim() || defaultCover,
    genres: finalGenres,
    status: status || 'Đang Ra',
    wordCount: storyType === 'comic' ? 'Manhua Sáng Tác' : '0 chữ',
    rating: 5.0,
    views: 1,
    isFeatured: true,
    description:
      String(description || '').trim() ||
      `Tác phẩm ${storyType === 'comic' ? 'truyện tranh' : 'truyện chữ'} sáng tác bởi đạo hữu ${authorName} trên TEMV.`,
    createdAt: new Date().toISOString(),
    chapters: []
  };

  db.stories.unshift(newStory);

  // Thưởng khởi tạo tác phẩm cho Tác Giả
  req.user.exp = (req.user.exp || 0) + 100;
  req.user.items = req.user.items || {};
  req.user.items.linhThach = (req.user.items.linhThach || 0) + 20;

  db.notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: null,
    title: `✍️ Tác Phẩm Mới Lên Sàn: ${newStory.title}`,
    message: `Tác giả "${authorName}" vừa khai mở bộ ${storyType === 'comic' ? 'Truyện Tranh' : 'Truyện Chữ'} "${newStory.title}". Mời chư vị đạo hữu thưởng lãm!`,
    type: 'story',
    createdAt: new Date().toISOString(),
    readBy: []
  });

  saveDb();
  res.json({
    story: normalizeStoryUrls(newStory),
    user: sanitizeUser(req.user),
    message: `🎉 Đã tạo tác phẩm "${newStory.title}" (+100 Tu Vi, +20 Tinh Thạch)! Hãy viết chương đầu tiên ngay!`
  });
});

// 3. Cập nhật thông tin bộ truyện của tác giả
app.put('/api/author/stories/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
  if (!canManageStory(req.user, story)) {
    return res.status(403).json({ error: 'Bạn chỉ có thể chỉnh sửa tác phẩm do chính mình sáng tác!' });
  }

  const { title, penName, cover, genres, status, description } = req.body || {};
  if (title && String(title).trim()) story.title = String(title).trim();
  if (penName && String(penName).trim()) story.author = String(penName).trim();
  if (cover !== undefined && String(cover).trim()) {
    story.cover = String(cover).trim();
    story.banner = String(cover).trim();
  }
  if (genres !== undefined) {
    const parsed = Array.isArray(genres)
      ? genres
      : String(genres).split(',').map((g) => g.trim()).filter(Boolean);
    const defaultTag = story.type === 'comic' ? 'Truyện Tranh' : 'Truyện Chữ';
    story.genres = [...new Set([defaultTag, 'Sáng Tác', ...parsed])];
  }
  if (status) story.status = status;
  if (description !== undefined) story.description = String(description);

  saveDb();
  res.json({ story: normalizeStoryUrls(story), message: 'Đã lưu thông tin tác phẩm!' });
});

// 4. Xóa tác phẩm của tác giả
app.delete('/api/author/stories/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
  if (!canManageStory(req.user, story)) {
    return res.status(403).json({ error: 'Bạn không có quyền xóa tác phẩm này!' });
  }
  db.stories = db.stories.filter((s) => s.id !== story.id);
  saveDb();
  res.json({ success: true, message: 'Đã xóa tác phẩm.' });
});

// 4.5. AI Đọc Trang Truyện Tranh Từ Link Khác & Tải Toàn Bộ Ảnh Vào Chap Cho Tác Giả / Admin
app.post('/api/author/import-comic-chapter', requireAuth, async (req, res) => {
  try {
    const sourceUrl = String(req.body?.sourceUrl || '').trim();
    if (!/^https?:\/\//i.test(sourceUrl)) {
      return res.status(400).json({ error: 'Vui lòng dán link chap truyện tranh hợp lệ (http:// hoặc https://)!' });
    }

    let rawImageUrls = [];
    // Check if MangaDex chapter UUID URL
    const mdChapMatch = sourceUrl.match(/mangadex\.org\/chapter\/([0-9a-f-]{36})/i);
    if (mdChapMatch) {
      rawImageUrls = await otruyenFetchChapterPages(`md_chap:${mdChapMatch[1]}`);
    } else {
      const html = await fetchPublicHtml(sourceUrl);
      rawImageUrls = extractPageImages(html, sourceUrl);
    }

    if (!rawImageUrls.length) {
      return res.status(404).json({ error: 'Không tìm thấy khung ảnh truyện tranh nào tại đường link này!' });
    }

    const selected = rawImageUrls.slice(0, 180);
    const downloadedPages = [];
    const batchSize = 6;
    for (let i = 0; i < selected.length; i += batchSize) {
      const batch = selected.slice(i, i + batchSize);
      const saved = await Promise.all(
        batch.map(async (imgUrl, idxInside) => {
          const pageIndex = i + idxInside;
          try {
            const fname = await saveImportImage(imgUrl, `author-comic-${pageIndex + 1}`, '', sourceUrl);
            return fname ? { pageIndex, imageUrl: `/uploads/${fname}`, caption: '' } : null;
          } catch {
            return {
              pageIndex,
              imageUrl: `/api/external/image-proxy?url=${encodeURIComponent(imgUrl)}&referer=${encodeURIComponent(inferImageReferer(imgUrl, sourceUrl))}`,
              caption: ''
            };
          }
        })
      );
      saved
        .filter(Boolean)
        .sort((a, b) => a.pageIndex - b.pageIndex)
        .forEach(({ imageUrl, caption }) => downloadedPages.push({ imageUrl, caption }));
    }

    res.json({
      pages: downloadedPages,
      message: `🤖 AI đã đọc & tải thành công ${downloadedPages.length} trang ảnh truyện tranh về máy chủ!`
    });
  } catch (err) {
    res.status(502).json({ error: `Không thể đọc ảnh từ link: ${err.message}` });
  }
});

// 5. Đăng mới hoặc cập nhật Chương (hỗ trợ cả Rich HTML như Word cho Truyện Chữ & Khung Tranh + Thoại cho Truyện Tranh)
app.post('/api/author/stories/:id/chapters', requireAuth, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
  if (!canManageStory(req.user, story)) {
    return res.status(403).json({ error: 'Bạn chỉ có thể đăng chương cho tác phẩm của mình!' });
  }

  const {
    chapterId = '',
    number,
    title = '',
    contentHtml = '',
    content = '',
    pages = [],
    isVipEarly = false,
    earlyHours = 48
  } = req.body || {};

  const isComic = story.type === 'comic';
  const cleanHtml = sanitizeRichStoryHtml(contentHtml);
  const plainContent = String(content || '').trim() || richHtmlToPlainText(cleanHtml);

  const normalizedPages = Array.isArray(pages)
    ? pages
        .map((p) => {
          if (typeof p === 'string') return p.trim() ? { imageUrl: p.trim(), caption: '' } : null;
          if (p && p.imageUrl) return { imageUrl: String(p.imageUrl).trim(), caption: String(p.caption || '').trim() };
          return null;
        })
        .filter(Boolean)
    : [];

  if (isComic && normalizedPages.length === 0) {
    return res.status(400).json({ error: 'Vui lòng tải lên ít nhất 1 trang tranh cho chương Truyện Tranh!' });
  }
  if (!isComic && plainContent.length < 10) {
    return res.status(400).json({ error: 'Nội dung chương truyện chữ quá ngắn (tối thiểu 10 ký tự)!' });
  }

  const nextNum = Number(number) > 0 ? Number(number) : (story.chapters.reduce((m, c) => Math.max(m, c.number || 0), 0) + 1);
  const finalTitle = String(title || '').trim() || `${isComic ? 'Chap' : 'Chương'} ${nextNum}`;
  const releaseAt = isVipEarly
    ? new Date(Date.now() + (Number(earlyHours) || 48) * 3600 * 1000).toISOString()
    : new Date().toISOString();

  const existingIdx = chapterId
    ? story.chapters.findIndex((c) => c.id === chapterId)
    : story.chapters.findIndex((c) => c.number === nextNum);

  const chapterObj = {
    id: existingIdx >= 0 ? story.chapters[existingIdx].id : `chap_au_${Date.now()}`,
    number: nextNum,
    title: finalTitle,
    content: isComic ? '' : plainContent,
    contentHtml: isComic ? '' : cleanHtml,
    pages: isComic ? normalizedPages : [],
    isVipEarly: Boolean(isVipEarly),
    releaseAt,
    updatedAt: new Date().toISOString()
  };

  const isEditing = existingIdx >= 0;
  if (isEditing) {
    story.chapters[existingIdx] = chapterObj;
  } else {
    story.chapters.push(chapterObj);
    req.user.exp = (req.user.exp || 0) + 60;
    req.user.items = req.user.items || {};
    req.user.items.linhThach = (req.user.items.linhThach || 0) + 15;
  }

  story.chapters.sort((a, b) => (a.number || 0) - (b.number || 0));
  const totalWords = story.chapters.reduce(
    (sum, c) => sum + (c.content ? c.content.split(/\s+/).filter(Boolean).length : 0),
    0
  );
  story.wordCount = isComic ? `${story.chapters.length} chap màu` : `${totalWords.toLocaleString('vi-VN')} chữ`;
  story.updatedAt = new Date().toISOString();

  if (!isEditing) {
    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: null,
      title: `📖 Chương Mới: ${story.title} — ${finalTitle}`,
      message: `Tác giả ${story.author} vừa đăng "${finalTitle}". Đọc ngay trên giao diện Truyện!`,
      type: 'story',
      createdAt: new Date().toISOString(),
      readBy: []
    });
  }

  saveDb();
  res.json({
    story: normalizeStoryUrls(story),
    chapter: chapterObj,
    user: sanitizeUser(req.user),
    message: isEditing
      ? `✅ Đã cập nhật "${finalTitle}" thành công!`
      : `🚀 Đã xuất bản "${finalTitle}" lên giao diện Truyện (+60 Tu Vi, +15 Tinh Thạch)!`
  });
});

// 6. Xóa chương của tác giả
app.delete('/api/author/stories/:id/chapters/:chapterId', requireAuth, (req, res) => {
  const db = loadDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
  if (!canManageStory(req.user, story)) {
    return res.status(403).json({ error: 'Bạn không có quyền xóa chương này!' });
  }
  story.chapters = story.chapters.filter((c) => c.id !== req.params.chapterId);
  saveDb();
  res.json({ story: normalizeStoryUrls(story), message: 'Đã xóa chương truyện.' });
});

// 7. Trợ Lý AI Đồng Sáng Tác (Tự viết tiếp lời thoại nhân vật, Mở rộng chi tiết, Viết tiếp cốt truyện, Chat với AI)
function buildSmartLocalCoWriterResponse({
  mode = 'chat',
  storyTitle = 'Tác Phẩm Mới',
  storyType = 'novel',
  genres = [],
  characterName = '',
  characterTone = 'Trầm ổn',
  currentContent = '',
  selectedText = '',
  userPrompt = ''
}) {
  const plainDraft = richHtmlToPlainText(currentContent || '');
  const focusSnippet = richHtmlToPlainText(selectedText || '').trim() || plainDraft.split(/\n+/).filter(Boolean).slice(-2).join(' ').slice(-320);

  // Detect character name from input or draft
  let mainChar = String(characterName || '').trim();
  if (!mainChar) {
    const nameMatch = `${userPrompt} ${focusSnippet}`.match(/\b([A-ZÀ-Ỹ][a-zà-ỹ]+\s+[A-ZÀ-Ỹ][a-zà-ỹ]+)\b/);
    mainChar = nameMatch ? nameMatch[1] : 'Hàn Phong';
  }

  const genreText = (Array.isArray(genres) ? genres.join(' ') : String(genres || '')).toLowerCase();
  const isRomantic = /ngôn tình|tình cảm|cung đấu|sủng/i.test(`${genreText} ${userPrompt}`);
  const isModern = /đô thị|hiện đại|học đường|tổng tài/i.test(`${genreText} ${userPrompt}`);
  const tone = String(characterTone || 'Trầm ổn').toLowerCase();

  const toneGesture =
    tone.includes('lạnh')
      ? 'ánh mắt sâu thẳm lạnh tựa sương hàn, thanh âm trầm thấp mà sắc bén vang lên'
      : tone.includes('bá')
      ? 'khẽ nhếch môi, uy áp vô hình quanh thân chấn động khiến không gian như ngưng đọng lại'
      : tone.includes('phẫn') || tone.includes('giận')
      ? 'nắm chặt song quyền, tia lửa lạnh lóe lên nơi đáy mắt, từng chữ bật ra như sấm rền'
      : tone.includes('dịu')
      ? 'khẽ thở dài một tiếng, ánh nhìn dịu lại như gió xuân lướt qua mặt hồ tĩnh lặng'
      : tone.includes('hài')
      ? 'phe phẩy tà áo, khóe miệng cong lên nụ cười nửa đùa nửa thật'
      : 'chắp tay sau lưng, thần sắc bình thản không gợn sóng, chậm rãi cất lời';

  const topicHint = String(userPrompt || '').trim();

  if (mode === 'continue_dialogue') {
    const contextAnchor = focusSnippet
      ? `Nghe dư âm vừa dứt, ${mainChar} dừng bước, ${toneGesture}:`
      : `Giữa không gian tĩnh mịch, ${mainChar} khẽ xoay người, ${toneGesture}:`;

    const lines = isRomantic
      ? [
          contextAnchor,
          `— "${topicHint ? `${topicHint}... ` : ''}Từ khoảnh khắc bước chân vào nhân duyên này, ta vốn chưa từng có ý định buông tay. Dù thiên hạ có quay lưng, lời hứa năm ấy của ta vẫn vẹn nguyên như thuở ban đầu."`,
          `Đối phương thoáng sững người, hàng mi khẽ rung động dưới ánh trăng mờ ảo:`,
          `— "Huynh biết rõ con đường phía trước đầy rẫy hiểm nguy, cớ sao vẫn cố chấp vì một lời hẹn ước?"`,
          `${mainChar} tiến lên nửa bước, giọng nói trầm ấm nhưng dứt khoát không thể lay chuyển:`,
          `— "Bởi vì trên thế gian rộng lớn này, cảnh giới cao đến đâu mà thiếu vắng người bên cạnh, cũng chỉ là vạn năm cô tịch mà thôi."`
        ]
      : isModern
      ? [
          contextAnchor,
          `— "${topicHint ? `${topicHint}? ` : ''}Các người tưởng chỉ bằng chút thủ đoạn ấy là có thể ép tôi lùi bước sao? Ván cờ này bây giờ mới thực sự bắt đầu."`,
          `Không khí trong căn phòng lập tức chùng xuống. Ánh mắt mọi người xung quanh đồng loạt đổ dồn về phía ${mainChar}. Một kẻ đứng đối diện khẽ nhíu mày hỏi ngược lại:`,
          `— "Anh lấy đâu ra sự tự tin như vậy khi mọi con đường lui đều đã bị khóa chặt?"`,
          `${mainChar} bình thản đặt tập hồ sơ xuống bàn, từng lời rành mạch vang lên:`,
          `— "Vì con át chủ bài thực sự chưa bao giờ nằm trong tầm mắt của các người."`
        ]
      : [
          contextAnchor,
          `— "${topicHint ? `${topicHint}... ` : ''}Đạo tâm của ta đã định, dù phía trước là cửu trọng lôi kiếp hay vạn trượng vực sâu, một kiếm này quyết không thu hồi!"`,
          `Hư không đối diện khẽ gợn sóng, một luồng khí tức cổ xưa truyền tới kèm theo tiếng cười khàn đặc:`,
          `— "Khẩu khí lớn lắm! Chỉ dựa vào tu vi hiện tại của ngươi mà cũng dám nghịch thiên cải mệnh sao?"`,
          `${mainChar} khẽ nâng cổ tay, linh quang hội tụ nơi đầu ngón tay hóa thành từng đạo kiếm mang sắc lạnh:`,
          `— "Nghịch thiên hay thuận thiên, đợi sau khi tiếp trọn một chiêu này của ta rồi hãy phán xét!"`
        ];

    const insertableText = lines.join('\n\n');
    return {
      reply: `Mình đã viết tiếp đoạn đối thoại cho nhân vật **${mainChar}** (phong cách *${characterTone}*), có sẵn dấu gạch đầu dòng lời thoại \`— \` để bạn chèn trực tiếp vào trang viết:`,
      insertableText
    };
  }

  if (mode === 'expand_detail') {
    const seed = focusSnippet || topicHint || `${mainChar} vận chuyển linh lực bước vào đại điện`;
    const insertableText = isModern
      ? `${seed}\n\nÁnh đèn vàng hắt qua khung cửa kính cao vút, phủ lên gương mặt góc cạnh của ${mainChar} một tầng sáng tối đan xen đầy chiều sâu. Từng nhịp thở, từng tiếng bước chân vang lên trên nền đá lạnh lẽo đều rõ mồn một như đếm từng nhịp đập căng thẳng trong lồng ngực. Gió đêm từ bên ngoài ùa vào mang theo hơi lạnh se sắt, nhưng ánh mắt của ${mainChar} vẫn sắc bén và kiên định đến lạ thường — tựa như mọi biến số hỗn loạn trước mặt đều đã sớm nằm gọn trong toan tính.`
      : `${seed}\n\nNgay khoảnh khắc ấy, thiên địa linh khí trong bán kính trăm trượng bỗng nhiên cuồn cuộn dậy sóng! Từng luồng sương mù bạc trắng từ dưới chân núi dâng trào, quấn quanh tà áo đang tung bay phấp phới trong gió lốc của ${mainChar}. Giữa bầu trời tối sầm, những tia chớp tím xé toạc tầng mây dày đặc, phản chiếu đôi đồng tử sâu thẳm tựa tinh không vạn cổ. Một cỗ uy áp thuần khiết mà hùng hồn từ đan điền chậm rãi lan tỏa ra tứ chi bách hài, khiến từng phiến đá cổ dưới chân cũng phải khẽ ngân lên tiếng cộng hưởng trầm đục.`;

    return {
      reply: `Mình đã mở rộng bối cảnh, ánh sáng, khí tức và thần thái nhân vật để đoạn văn chi tiết, giàu hình ảnh hơn:`,
      insertableText
    };
  }

  if (mode === 'polish_style') {
    const raw = richHtmlToPlainText(selectedText || focusSnippet || topicHint);
    const polishedLines = raw
      .split(/\n+/)
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        if (/^[-–—"]/.test(trimmed)) {
          return `— ${trimmed.replace(/^[-–—]\s*/, '')}`;
        }
        return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      })
      .filter(Boolean);

    const insertableText =
      polishedLines.join('\n\n') +
      `\n\nDư âm vừa lắng xuống, bầu không khí xung quanh càng thêm phần ngưng trọng, báo hiệu một biến cố lớn sắp sửa bùng nổ.`;
    return {
      reply: `Đã chuẩn hóa dấu gạch đầu dòng lời thoại (\`— \`) và chau chuốt nhịp văn mượt mà hơn:`,
      insertableText
    };
  }

  if (mode === 'comic_script' || storyType === 'comic') {
    const sceneTopic = topicHint || focusSnippet || `${mainChar} xuất hiện giải cứu và tung tuyệt kỹ`;
    const insertableText = [
      `【KHUNG TRANH 1 — Góc rộng toàn cảnh】`,
      `• Hình ảnh: Bầu trời rực sáng hiệu ứng năng lượng, bụi đá bay mù mịt. Bóng dáng ${mainChar} đứng ngược sáng trên đỉnh tháp cổ, tà áo bay mạnh.`,
      `• SFX: ẦM ẦM!! Xẹt —!`,
      `• Thoại (${mainChar}): — "Xem ra ta đến vừa đúng lúc!"`,
      ``,
      `【KHUNG TRANH 2 — Cận cảnh ánh mắt (Close-up)】`,
      `• Hình ảnh: Đôi mắt ${mainChar} phát sáng sắc lạnh, luồng hào quang hội tụ quanh bàn tay phải.`,
      `• Nội tâm: 「Lần này tuyệt đối không nương tay nữa...」`,
      ``,
      `【KHUNG TRANH 3 — Khung đôi cao trào (Splash Panel)】`,
      `• Hình ảnh: ${sceneTopic} — hào quang bùng nổ chéo khung tranh với tốc độ cực nhanh!`,
      `• Thoại (${mainChar}): — "Phá cho ta!!"`
    ].join('\n');

    return {
      reply: `Đây là kịch bản phân khung & lời thoại Truyện Tranh (Manhua) chi tiết cho phân cảnh của bạn:`,
      insertableText
    };
  }

  // Default: continue_plot OR free-form chat co-writing
  const ask = topicHint.toLowerCase();
  if (mode === 'chat' && (ask.includes('đặt tên') || ask.includes('tên nhân vật') || ask.includes('chiêu thức'))) {
    const insertableText = [
      `✦ Gợi ý Tên Nhân Vật: Hàn Thiên Tuyệt, Diệp Vân Tiêu, Sở Thanh Hàn, Lãnh Nguyệt Dao, Bạch Nhược Tuyết.`,
      `✦ Gợi ý Chiêu Thức / Pháp Bảo: Thái Hư Kiếm Điển, Cửu Thiên Lôi Ngục Ấn, Vạn Cổ Tinh Hà Kiếm, Phá Không Thần Thương.`
    ].join('\n');
    return {
      reply: `Dưới đây là bộ tên nhân vật và chiêu thức hợp với tác phẩm **"${storyTitle}"** của bạn:\n\n${insertableText}\n\nBạn muốn mình viết luôn một phân cảnh xuất chiêu hay đoạn đối thoại cho nhân vật nào không?`,
      insertableText
    };
  }

  const plotLead = topicHint
    ? `Theo đúng ý tưởng *"${topicHint}"* của bạn, mình viết đoạn tiếp theo thật chi tiết để nối mạch truyện:`
    : `Mình đã đọc mạch truyện hiện tại của **"${storyTitle}"** và viết tiếp diễn biến kế tiếp cho bạn:`;

  const insertableText = [
    `Bóng tối nơi chân trời bỗng chốc bị xé rách bởi một luồng hào quang chói lọi. ${mainChar} hít sâu một hơi, cảm nhận rõ ràng từng luồng biến động khác thường đang âm thầm lan tới từ phía trước.${topicHint ? ` ${topicHint.charAt(0).toUpperCase() + topicHint.slice(1)}.` : ''}`,
    `— "Đã ẩn nấp theo dõi suốt dọc đường như vậy, chẳng lẽ định đợi ta mở lời mời mới chịu lộ diện sao?"`,
    `Lời vừa dứt, ${mainChar} đột ngột xoay người điểm nhẹ mũi chân, một đạo khí kình sắc bén lướt thẳng về phía rặng tùng cổ thụ cách đó ba mươi trượng! Tiếng cành lá gãy vụn vang lên, theo sau là một bóng người khoác hắc bào chầm chậm bước ra khỏi màn sương mù dày đặc:`,
    `— "Giác quan nhạy bén lắm... Thảo nào các trưởng lão lại dặn ta phải đặc biệt dè chừng ngươi!"`,
    `Ánh mắt hai người chạm nhau giữa không trung, sát cơ vô hình lập tức bùng lên như ngọn lửa gặp gió lớn, mở màn cho một cuộc chạm trán không khoan nhượng.`
  ].join('\n\n');

  return {
    reply: plotLead,
    insertableText
  };
}

app.post('/api/author/ai-assist', requireAuth, async (req, res) => {
  const {
    mode = 'chat',
    storyTitle = '',
    storyType = 'novel',
    genres = [],
    characterName = '',
    characterTone = 'Trầm ổn',
    currentContent = '',
    selectedText = '',
    userPrompt = '',
    chatHistory = [],
  } = req.body || {};

  const db = loadDb();
  const tokenConfig = ensureAiTokenConfig(db);
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_AI_ACTION_COSTS, mode)) {
    return res.status(400).json({ error: 'Thao tác AI không hợp lệ.' });
  }
  const tokenCost = Number(tokenConfig.costs[mode] || DEFAULT_AI_ACTION_COSTS[mode]);
  const activeGeminiKey = isValidGeminiApiKey(GEMINI_API_KEY) ? GEMINI_API_KEY : '';
  if (!activeGeminiKey) {
    return res.status(503).json({
      error: 'AI chat chưa được cấu hình. Hãy thêm Gemini API Key trong phần cài đặt AI để bắt đầu trò chuyện.'
    });
  }
  const availableTokens = getAiTokenSummary(req.user).totalAvailable;
  if (availableTokens < tokenCost) {
    const tokenSummary = getAiTokenSummary(req.user);
    return res.status(402).json({
      error: getInsufficientAiTokensMessage(tokenSummary, tokenCost),
      tokenCost,
      aiTokenBalance: tokenSummary
    });
  }
  const sendChargedResponse = (payload) => {
    const charged = chargeAiTokens(db, req.user, tokenCost);
    if (charged.error) {
      return res.status(402).json({ error: charged.error, tokenCost, aiTokenBalance: getAiTokenSummary(req.user) });
    }
    return res.json({ ...payload, tokenCost, user: charged.user, aiTokenBalance: charged.summary });
  };

  try {
      const plainDraft = richHtmlToPlainText(currentContent).slice(-4500);
      const plainSelected = richHtmlToPlainText(selectedText).slice(0, 2000);
      const historyText = (Array.isArray(chatHistory) ? chatHistory.slice(-12) : [])
        .map((m) => `${m.role === 'user' ? 'Tác giả' : 'AI'}: ${m.text}`)
        .join('\n');

      const taskInstruction =
        mode === 'story_chat'
          ? `Trò chuyện tự nhiên với tác giả như một người đồng sáng tác đang lắng nghe ý tưởng. Phản hồi trực tiếp vào điều họ vừa nói, ghi nhớ các lựa chọn đã thống nhất trong lịch sử. Không dùng bảng hỏi, không ép tác giả điền mẫu, không tự quyết định thay tác giả và không tự viết cả chương/đoạn văn nếu họ chưa yêu cầu. Nếu ý tưởng còn mơ hồ, chỉ hỏi một câu ngắn, đúng trọng tâm. Nếu tác giả yêu cầu viết thử, hãy viết phần họ yêu cầu và có thể đặt nội dung đó trong insertableText.`
          : mode === 'story_setup'
          ? `Dựa CHỈ trên ý tưởng tác giả đã chia sẻ trong cuộc trò chuyện, hãy tổng hợp thông tin để tạo một bản ghi tác phẩm. Tôn trọng lựa chọn của tác giả; không thêm tình tiết lớn chưa được thống nhất. Tự đặt một tiêu đề gợi nhớ đúng ý tưởng nếu tác giả chưa có tên. Chọn type là "novel" trừ khi tác giả rõ ràng muốn làm truyện tranh, khi đó chọn "comic". Tạo genres dưới dạng mảng ngắn và description là văn án cô đọng từ những gì đã thống nhất.`
          : mode === 'continue_dialogue'
          ? `Hãy tự động viết tiếp 3-5 lượt LỜI THOẠI NHÂN VẬT sống động (dùng dấu gạch đầu dòng "— " cho mỗi câu thoại, kèm miêu tả thần thái/cử chỉ). Nhân vật trọng tâm: ${characterName || 'nhân vật trong đoạn'}, khí chất: ${characterTone}.`
          : mode === 'expand_detail'
          ? `Hãy viết RÕ HƠN VÀ CHI TIẾT HƠN đoạn văn được chọn (hoặc đoạn cuối), miêu tả sâu sắc bối cảnh, tâm lý, chuyển động, khí tức sao cho lôi cuốn gấp 3 lần.`
          : mode === 'polish_style'
          ? `Hãy chau chuốt lại văn phong mượt mà, giàu chất văn học, chuẩn hóa dấu gạch đầu dòng lời thoại "— ".`
          : mode === 'comic_script'
          ? `Hãy chuyển ý tưởng/đoạn truyện thành kịch bản phân khung Truyện Tranh (Khung 1, Khung 2, Khung 3: Hình ảnh, Hiệu ứng SFX, Lời thoại bóng thoại).`
          : mode === 'continue_plot'
          ? `Hãy viết tiếp 2-3 đoạn cốt truyện nối tiếp tự nhiên, kịch tính và cuốn hút từ đoạn nháp hiện tại.`
          : `Hãy trả lời yêu cầu của tác giả và viết đoạn văn mẫu chi tiết để tác giả có thể chèn ngay vào truyện.`;

      const prompt = `Bạn là Đại Sư Đồng Sáng Tác Truyện Tiếng Việt trên nền tảng TEMV.
Tên truyện: ${storyTitle || 'Chưa đặt tên'} (${storyType === 'comic' ? 'Truyện Tranh' : 'Truyện Chữ'})
Thể loại: ${Array.isArray(genres) ? genres.join(', ') : genres}
Lịch sử trao đổi gần đây:
${historyText || '(Mới bắt đầu)'}

Đoạn nháp hiện tại:
${plainDraft || '(Trang viết đang mở đầu)'}

${plainSelected ? `Đoạn văn tác giả đang bôi đen:\n${plainSelected}\n` : ''}
Yêu cầu thêm từ tác giả: ${userPrompt || '(Thực hiện theo chế độ hỗ trợ)'}

Nhiệm vụ: ${taskInstruction}
Trả về JSON đúng cấu trúc:
{
  "reply": "lời trao đổi ngắn gọn, thân thiện với tác giả",
  "insertableText": "với chế độ story_chat, để trống nếu tác giả chỉ đang trò chuyện; chỉ điền khi họ yêu cầu viết nội dung có thể đưa vào truyện",
  "story": {
    "title": "chỉ trả về khi chế độ story_setup",
    "type": "novel hoặc comic",
    "genres": ["thể loại đã thống nhất"],
    "description": "văn án ngắn gọn phù hợp ý tưởng"
  }
}`;

      const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(activeGeminiKey)}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.75 }
        }),
        signal: AbortSignal.timeout(25_000)
      });

      if (!response.ok) {
        return res.status(502).json({ error: `AI chưa thể phản hồi lúc này (HTTP ${response.status}). Vui lòng thử lại sau.` });
      }

      const payload = await response.json();
      const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      const parsed = JSON.parse(cleaned);
      if (mode === 'story_setup' && parsed?.story?.title && parsed?.story?.description) {
        return sendChargedResponse({
          engine: 'gemini',
          story: {
            title: String(parsed.story.title).trim(),
            type: parsed.story.type === 'comic' ? 'comic' : 'novel',
            genres: Array.isArray(parsed.story.genres) ? parsed.story.genres : [],
            description: String(parsed.story.description).trim()
          }
        });
      }
      if (mode === 'story_setup') {
        return res.status(502).json({ error: 'AI trả về thông tin tác phẩm chưa đầy đủ. Vui lòng thử lại.' });
      }
      if (parsed?.reply || parsed?.insertableText) {
        return sendChargedResponse({
          engine: 'gemini',
          reply: parsed.reply || 'Đây là đoạn văn AI vừa đồng sáng tác cùng bạn:',
          insertableText: mode === 'story_chat'
            ? parsed.insertableText || ''
            : parsed.insertableText || parsed.reply || ''
        });
      }
      return res.status(502).json({ error: 'AI trả về nội dung chưa đúng định dạng. Vui lòng thử lại.' });
  } catch (err) {
    console.error('Author AI assist error:', err.message);
    return res.status(502).json({ error: 'Không thể nhận phản hồi từ AI. Kiểm tra cấu hình Gemini hoặc thử lại sau.' });
  }
});

// ==================== OTP VERIFICATION & GOOGLE / FACEBOOK LOGIN ====================
const otpStore = new Map(); // normalizedIdentifier -> { code, expiresAt, purpose }

function getGmailSmtpConfig(db) {
  const saved = db.smtpConfig || {};
  const gmailUser = String(saved.gmailUser || process.env.SMTP_GMAIL_USER || 'tuutranntuann@gmail.com').trim();
  const gmailAppPassword = String(saved.gmailAppPassword || process.env.SMTP_GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const senderName = String(saved.senderName || 'TEMV — Xác Thực Bảo Mật').trim();
  return { gmailUser, gmailAppPassword, senderName, configured: Boolean(gmailUser && gmailAppPassword) };
}

async function sendGmailOtpEmail(db, toEmail, code, purpose = 'auth') {
  const cfg = getGmailSmtpConfig(db);
  if (!cfg.configured) return { sent: false, reason: 'not_configured' };

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: cfg.gmailUser,
      pass: cfg.gmailAppPassword
    }
  });

  const actionLabel = purpose === 'register' ? 'Đăng Ký Tài Khoản' : 'Đăng Nhập Tài Khoản';
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#0f172a;color:#f8fafc;border-radius:16px;padding:28px;border:1px solid #334155">
      <h2 style="margin:0 0 8px;color:#fbbf24;text-align:center">✨ TEMV — Mã Xác Thực OTP</h2>
      <p style="font-size:14px;color:#cbd5e1;text-align:center;margin:0 0 20px">
        Bạn vừa yêu cầu mã xác thực <strong>${actionLabel}</strong> trên hệ thống TEMV.
      </p>
      <div style="background:#1e293b;border:2px dashed #38bdf8;border-radius:12px;padding:18px;text-align:center;margin:16px 0">
        <div style="font-size:34px;font-weight:900;letter-spacing:10px;color:#38bdf8">${code}</div>
      </div>
      <p style="font-size:12px;color:#94a3b8;text-align:center;margin:14px 0 0">
        Mã có hiệu lực trong <strong>5 phút</strong>. Tuyệt đối không chia sẻ mã này cho bất kỳ ai!
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"${cfg.senderName}" <${cfg.gmailUser}>`,
    to: toEmail,
    subject: `[TEMV] Mã xác thực OTP của bạn là ${code}`,
    text: `Mã xác thực OTP TEMV của bạn là: ${code} (có hiệu lực trong 5 phút).`,
    html
  });

  return { sent: true };
}

app.get('/api/admin/smtp-config', requireAdmin, (_req, res) => {
  const db = loadDb();
  const cfg = getGmailSmtpConfig(db);
  res.json({
    gmailUser: cfg.gmailUser,
    senderName: cfg.senderName,
    configured: cfg.configured
  });
});

app.put('/api/admin/smtp-config', requireAdmin, (req, res) => {
  const db = loadDb();
  const prev = db.smtpConfig || {};
  const gmailUser = String(req.body?.gmailUser || prev.gmailUser || 'tuutranntuann@gmail.com').trim();
  const senderName = String(req.body?.senderName || prev.senderName || 'TEMV — Xác Thực Bảo Mật').trim();
  const newPass = String(req.body?.gmailAppPassword || '').replace(/\s+/g, '');
  db.smtpConfig = {
    gmailUser,
    senderName,
    gmailAppPassword: newPass || prev.gmailAppPassword || ''
  };
  saveDb();
  const cfg = getGmailSmtpConfig(db);
  res.json({
    gmailUser: cfg.gmailUser,
    senderName: cfg.senderName,
    configured: cfg.configured,
    message: '✅ Đã lưu cấu hình gửi mã OTP qua Gmail!'
  });
});

app.post('/api/admin/smtp-test', requireAdmin, async (req, res) => {
  const db = loadDb();
  const cfg = getGmailSmtpConfig(db);
  if (!cfg.configured) {
    return res.status(400).json({ error: 'Vui lòng nhập Mật Khẩu Ứng Dụng Google (16 ký tự) và bấm Lưu trước khi gửi thử!' });
  }
  const testTo = String(req.body?.toEmail || cfg.gmailUser).trim();
  try {
    const testCode = String(crypto.randomInt(100000, 999999));
    await sendGmailOtpEmail(db, testTo, testCode, 'test');
    res.json({ ok: true, message: `✅ Đã gửi email thử nghiệm (mã ${testCode}) tới ${testTo}! Hãy kiểm tra hộp thư Gmail của bạn.` });
  } catch (err) {
    res.status(500).json({ error: `Lỗi gửi Gmail SMTP: ${err.message}. Hãy kiểm tra lại Mật Khẩu Ứng Dụng 16 ký tự!` });
  }
});

app.post('/api/auth/send-otp', async (req, res) => {
  const rawTarget = String(req.body?.identifier || req.body?.email || req.body?.phone || '').trim().toLowerCase();
  const purpose = String(req.body?.purpose || 'auth');
  if (!rawTarget || rawTarget.length < 4) {
    return res.status(400).json({ error: 'Vui lòng nhập Gmail hoặc Số điện thoại để nhận mã xác thực!' });
  }

  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = Date.now() + 5 * 60 * 1000;
  otpStore.set(rawTarget, { code, expiresAt, purpose });

  const db = loadDb();
  db.otpLogs = Array.isArray(db.otpLogs) ? db.otpLogs : [];
  db.otpLogs.unshift({
    id: `otp_${Date.now()}`,
    target: rawTarget,
    code,
    purpose,
    createdAt: new Date().toISOString()
  });
  db.otpLogs = db.otpLogs.slice(0, 50);
  saveDb();

  // Xác định địa chỉ Gmail đích (nếu nhập SĐT/username thì tự tra Gmail gắn trên tài khoản đó!)
  let targetEmail = rawTarget.includes('@') ? rawTarget : '';
  if (!targetEmail) {
    const matchedUser = findUserByIdentifier(db.users, rawTarget);
    if (matchedUser?.email && matchedUser.email.includes('@')) {
      targetEmail = matchedUser.email;
      otpStore.set(targetEmail.toLowerCase(), { code, expiresAt, purpose });
    }
  }

  const masked = (targetEmail || rawTarget).includes('@')
    ? (targetEmail || rawTarget).replace(/^(.{2})(.*)(@.*)$/, '$1***$3')
    : rawTarget.replace(/^(\d{3})\d+(\d{3})$/, '$1****$2');

  if (!targetEmail) {
    return res.status(400).json({ error: 'Vui lòng nhập địa chỉ Gmail hợp lệ để hệ thống gửi mã OTP về hộp thư Gmail!' });
  }

  const smtpCfg = getGmailSmtpConfig(db);
  if (!smtpCfg.configured) {
    return res.status(503).json({
      error: 'Chưa kết nối Gmail gửi thư! Admin hãy vào Web Admin → Cấu Hình OAuth (GG / FB) → dán Mật Khẩu Ứng Dụng Google (16 ký tự từ myaccount.google.com/apppasswords) để gửi mã thật về Gmail.'
    });
  }

  try {
    await sendGmailOtpEmail(db, targetEmail, code, purpose);
  } catch (err) {
    return res.status(500).json({ error: `Không gửi được mã OTP về Gmail (${masked}): ${err.message}` });
  }

  res.json({
    sent: true,
    sentViaGmail: true,
    maskedTarget: masked,
    expiresInSeconds: 300,
    message: `📧 Đã gửi mã OTP 6 số thật về hộp thư Gmail (${masked})! Hãy mở ứng dụng Gmail để lấy mã (hiệu lực 5 phút).`
  });
});

function verifyOtpOrFail(identifier, providedCode) {
  const key = String(identifier || '').trim().toLowerCase();
  const record = otpStore.get(key);
  if (!record) return { ok: false, error: 'Chưa yêu cầu mã xác thực OTP cho tài khoản này! Vui lòng bấm "Gửi Mã Về Máy".' };
  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return { ok: false, error: 'Mã OTP đã hết hạn (5 phút). Vui lòng gửi lại mã mới!' };
  }
  if (String(providedCode || '').trim() !== record.code) {
    return { ok: false, error: 'Mã xác thực OTP không chính xác!' };
  }
  otpStore.delete(key);
  return { ok: true };
}

app.get('/api/auth/oauth-config', (_req, res) => {
  const db = loadDb();
  const saved = db.oauthConfig || {};
  res.json({
    googleClientId: String(saved.googleClientId || process.env.GOOGLE_CLIENT_ID || '').trim(),
    facebookAppId: String(saved.facebookAppId || process.env.FACEBOOK_APP_ID || '').trim()
  });
});

app.put('/api/admin/oauth-config', requireAdmin, (req, res) => {
  const db = loadDb();
  db.oauthConfig = {
    googleClientId: String(req.body?.googleClientId || '').trim(),
    facebookAppId: String(req.body?.facebookAppId || '').trim()
  };
  saveDb();
  res.json({
    oauthConfig: db.oauthConfig,
    message: '✅ Đã lưu cấu hình Đăng Nhập Trực Tiếp Google & Facebook OAuth!'
  });
});

// Đăng nhập / Đăng ký TRỰC TIẾP qua Popup OAuth thật của Google & Facebook
app.post('/api/auth/social', async (req, res) => {
  const {
    provider = 'google',
    idToken = '',
    accessToken = '',
    fbAccessToken = ''
  } = req.body || {};
  const cleanProvider = provider === 'facebook' ? 'facebook' : 'google';
  let cleanEmail = '';
  let finalName = '';
  let finalAvatar = '';

  if (cleanProvider === 'google') {
    if (accessToken) {
      try {
        const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(8000)
        });
        if (r.ok) {
          const info = await r.json();
          if (info.email) cleanEmail = String(info.email).trim().toLowerCase();
          if (info.name) finalName = String(info.name).trim();
          if (info.picture) finalAvatar = String(info.picture).trim();
        }
      } catch {}
    } else if (idToken) {
      try {
        const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
          signal: AbortSignal.timeout(8000)
        });
        if (r.ok) {
          const info = await r.json();
          if (info.email) cleanEmail = String(info.email).trim().toLowerCase();
          if (info.name) finalName = String(info.name).trim();
          if (info.picture) finalAvatar = String(info.picture).trim();
        }
      } catch {}
    }
    if (!cleanEmail) {
      return res.status(400).json({ error: 'Không xác thực được tài khoản Google. Vui lòng thử lại qua cửa sổ đăng nhập Google!' });
    }
  } else {
    const tokenToUse = fbAccessToken || accessToken;
    if (!tokenToUse) {
      return res.status(400).json({ error: 'Không nhận được phiên đăng nhập từ Facebook!' });
    }
    try {
      const r = await fetch(`https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(tokenToUse)}`, {
        signal: AbortSignal.timeout(8000)
      });
      if (r.ok) {
        const info = await r.json();
        if (info.email) cleanEmail = String(info.email).trim().toLowerCase();
        else if (info.id) cleanEmail = `fb_${info.id}@facebook.temv.vn`;
        if (info.name) finalName = String(info.name).trim();
        if (info.picture?.data?.url) finalAvatar = String(info.picture.data.url).trim();
      }
    } catch {}
    if (!cleanEmail) {
      return res.status(400).json({ error: 'Không xác thực được tài khoản Facebook. Vui lòng thử lại!' });
    }
  }

  const db = loadDb();
  let user = findUserByIdentifier(db.users, cleanEmail);
  let isNewUser = false;

  if (!user) {
    isNewUser = true;
    const baseName = finalName || cleanEmail.split('@')[0];
    user = {
      id: `user_${cleanProvider}_${Date.now()}`,
      username: cleanEmail,
      displayName: baseName,
      email: cleanEmail,
      phone: '',
      authProvider: cleanProvider,
      passwordHash: hashPassword(crypto.randomBytes(12).toString('hex')),
      role: 'user',
      verified: false,
      avatar: finalAvatar || db.avatarPresets[0],
      balance: 0,
      vipTier: 'none',
      vipExpiresAt: null,
      realmId: 0,
      exp: 0,
      items: { linhThach: 20, danDuoc: 1, doKiepPhu: 0 },
      ownedSkins: ['skin_default'],
      equippedSkin: 'skin_default',
      unlockedMovies: [],
      questCounts: { read: 0, watch: 0, meditate: 0, boss: 0 },
      claimedQuests: [],
      bookmarks: [],
      posts: [],
      readHistory: [],
      watchHistory: [],
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    saveDb();
  }

  const token = signToken({ userId: user.id, role: user.role });
  res.json({
    token,
    user: sanitizeUser(user),
    isNewUser,
    message: `Đăng nhập trực tiếp bằng ${cleanProvider === 'google' ? 'Google' : 'Facebook'} thành công!`
  });
});

// ==================== PHÒNG ĐỌC TRUYỆN CHUNG & XEM PHIM CHUNG (CHAT + VOICE MIC WEBRTC) ====================
const sharedRooms = new Map();

function pruneRoomState(room) {
  const now = Date.now();
  room.members = (room.members || []).filter((m) => now - m.lastSeen < 45_000);
  room.signals = (room.signals || []).filter((s) => now - s.ts < 30_000);
  room.typingUsers = (room.typingUsers || []).filter((t) => now < t.expiresAt);
  if (room.messages.length > 100) room.messages = room.messages.slice(-100);
}

app.get('/api/rooms', (_req, res) => {
  const list = [];
  for (const [code, room] of sharedRooms.entries()) {
    pruneRoomState(room);
    if (Date.now() - room.updatedAt > 3 * 3600 * 1000 && room.members.length === 0) {
      sharedRooms.delete(code);
      continue;
    }
    list.push({
      code: room.code,
      name: room.name,
      mode: room.mode,
      hostId: room.hostId,
      hostName: room.hostName,
      isLocked: Boolean(room.isLocked),
      mediaId: room.mediaId,
      mediaTitle: room.mediaTitle,
      mediaCover: room.mediaCover,
      chapterOrEpisodeTitle: room.chapterOrEpisodeTitle,
      memberCount: room.members.length,
      voiceCount: room.members.filter((m) => m.micOn).length,
      updatedAt: room.updatedAt
    });
  }
  res.json({ rooms: list.sort((a, b) => b.updatedAt - a.updatedAt) });
});

app.post('/api/rooms', requireAuth, (req, res) => {
  const { name = '', mode = 'movie', mediaId = '', mediaTitle = '', mediaCover = '', chapterOrEpisodeId = '', chapterOrEpisodeTitle = '' } = req.body || {};
  const code = `P${crypto.randomInt(10000, 99999)}`;
  const welcomeText = `🎉 ${req.user.displayName} vừa mở phòng ${mode === 'story' ? 'Đọc Truyện Chung' : 'Xem Phim Chung'} (Mã phòng: ${code}). Mời bạn bè vào chat và bật Mic nói chuyện cùng nhau!`;
  const room = {
    code,
    name: String(name || '').trim() || `Phòng ${mode === 'story' ? 'Đọc Truyện' : 'Xem Phim'} của ${req.user.displayName}`,
    mode: mode === 'story' ? 'story' : 'movie',
    hostId: req.user.id,
    hostName: req.user.displayName,
    isLocked: false,
    mediaId: String(mediaId || ''),
    mediaTitle: String(mediaTitle || ''),
    mediaCover: normalizePublicUrl(mediaCover || ''),
    chapterOrEpisodeId: String(chapterOrEpisodeId || ''),
    chapterOrEpisodeTitle: String(chapterOrEpisodeTitle || ''),
    videoTime: 0,
    isPlaying: true,
    playbackUpdatedAt: Date.now(),
    members: [
      {
        userId: req.user.id,
        displayName: req.user.displayName,
        avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
        verified: Boolean(req.user.verified || req.user.role === 'admin'),
        micOn: false,
        speaking: false,
        lastSeen: Date.now()
      }
    ],
    messages: [
      {
        id: `rm_${Date.now()}`,
        userId: 'system',
        displayName: 'Hệ Thống Phòng Chung',
        avatar: '/assets/logo-temv.jpg',
        verified: true,
        text: welcomeText,
        content: welcomeText,
        createdAt: new Date().toISOString()
      }
    ],
    typingUsers: [],
    signals: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  sharedRooms.set(code, room);
  res.json({ room });
});

app.get('/api/rooms/:code', optionalAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại hoặc chủ phòng đã tắt phòng!' });
  pruneRoomState(room);

  let incomingSignals = [];
  if (req.user) {
    const existing = room.members.find((m) => m.userId === req.user.id);
    if (existing) {
      existing.lastSeen = Date.now();
    } else {
      if (room.isLocked && room.hostId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Phòng này đang được chủ phòng khóa cửa, không thể tham gia lúc này!' });
      }
      room.members.push({
        userId: req.user.id,
        displayName: req.user.displayName,
        avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
        verified: Boolean(req.user.verified || req.user.role === 'admin'),
        micOn: false,
        speaking: false,
        lastSeen: Date.now()
      });
    }
    incomingSignals = room.signals.filter((s) => s.toUserId === req.user.id);
    room.signals = room.signals.filter((s) => s.toUserId !== req.user.id);
  }

  const liveVideoTime = room.isPlaying
    ? Math.max(0, (Number(room.videoTime) || 0) + (Date.now() - (room.playbackUpdatedAt || Date.now())) / 1000)
    : Number(room.videoTime) || 0;

  res.json({
    room: {
      ...room,
      liveVideoTime: Math.floor(liveVideoTime),
      signals: incomingSignals
    },
    signals: incomingSignals
  });
});

// Lấy trực tiếp nguồn phát (phim / chương truyện) đang chiếu trong phòng cho mọi thành viên (không bị treo xoay trên ĐT)
app.get('/api/rooms/:code/media', optionalAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại hoặc đã đóng!' });
  const db = loadDb();

  const liveVideoTime = room.isPlaying
    ? Math.max(0, (Number(room.videoTime) || 0) + (Date.now() - (room.playbackUpdatedAt || Date.now())) / 1000)
    : Number(room.videoTime) || 0;

  if (room.mode === 'story') {
    const story = (db.stories || []).find((s) => s.id === room.mediaId);
    if (!story) return res.json({ mode: 'story', media: null, part: null, liveVideoTime: 0 });
    const chapters = story.chapters || [];
    const chap = chapters.find((c) => c.id === room.chapterOrEpisodeId) || chapters[0] || null;
    return res.json({
      mode: 'story',
      media: { id: story.id, title: story.title, cover: normalizePublicUrl(story.cover), chapters: chapters.map((c) => ({ id: c.id, number: c.number, title: c.title })) },
      part: chap,
      liveVideoTime: 0
    });
  }

  const movie = (db.movies || []).find((m) => m.id === room.mediaId);
  if (!movie) return res.json({ mode: 'movie', media: null, part: null, liveVideoTime: Math.floor(liveVideoTime) });
  const episodes = movie.episodes || [];
  const ep = episodes.find((e) => e.id === room.chapterOrEpisodeId) || episodes[0] || null;
  return res.json({
    mode: 'movie',
    media: { id: movie.id, title: movie.title, poster: normalizePublicUrl(movie.poster), episodes: episodes.map((e) => ({ id: e.id, number: e.number, title: e.title })) },
    part: ep,
    liveVideoTime: Math.floor(liveVideoTime),
    isPlaying: Boolean(room.isPlaying)
  });
});

// Proxy luồng HLS (.m3u8 & .ts) vượt CORS để Phòng Xem Chung phát trực tiếp trên thẻ <video> (PC + iOS Safari) và đồng bộ chính xác từng giây!
app.get('/api/stream/hls-proxy', async (req, res) => {
  const rawUrl = String(req.query?.url || '').trim();
  if (!/^https?:\/\//i.test(rawUrl)) {
    return res.status(400).send('Invalid stream URL');
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).send('Malformed URL');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return res.status(403).send('Forbidden host');
  }

  try {
    const upstream = await fetch(rawUrl, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: '*/*',
        Referer: `${parsed.origin}/`,
        Origin: parsed.origin
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000)
    });
    if (!upstream.ok) {
      return res.status(upstream.status).send(`Upstream HTTP ${upstream.status}`);
    }

    const contentType = upstream.headers.get('content-type') || '';
    const isPlaylist = /\.m3u8(\?|$)/i.test(parsed.pathname) || /mpegurl|m3u8/i.test(contentType);

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', isPlaylist ? 'no-cache' : 'public, max-age=300');

    if (isPlaylist) {
      const text = await upstream.text();
      const baseUrl = upstream.url || rawUrl;
      const rewritten = text
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed) return line;
          // Rewrite URI="..." inside #EXT-X-KEY or #EXT-X-MAP
          if (trimmed.startsWith('#')) {
            return line.replace(/URI="([^"]+)"/gi, (_m, uri) => {
              try {
                const abs = new URL(uri, baseUrl).toString();
                return `URI="/api/stream/hls-proxy?url=${encodeURIComponent(abs)}"`;
              } catch {
                return `URI="${uri}"`;
              }
            });
          }
          try {
            const abs = new URL(trimmed, baseUrl).toString();
            return `/api/stream/hls-proxy?url=${encodeURIComponent(abs)}`;
          } catch {
            return line;
          }
        })
        .join('\n');

      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      return res.send(rewritten);
    }

    // Stream binary video segment (.ts / .m4s / key)
    res.setHeader('Content-Type', contentType || 'video/mp2t');
    const buf = Buffer.from(await upstream.arrayBuffer());
    return res.send(buf);
  } catch (err) {
    return res.status(502).send(`Stream proxy error: ${err.message}`);
  }
});

// Chủ phòng khóa/mở cửa phòng
app.post('/api/rooms/:code/toggle-lock', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
  if (room.hostId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Chỉ chủ phòng mới có quyền khóa/mở phòng!' });
  }
  room.isLocked = !room.isLocked;
  const notice = room.isLocked
    ? `🔒 Chủ phòng ${req.user.displayName} đã đóng cửa phòng (không nhận thêm thành viên mới).`
    : `🔓 Chủ phòng ${req.user.displayName} đã mở lại cửa phòng.`;
  room.messages.push({
    id: `rm_${Date.now()}`,
    userId: 'system',
    displayName: 'Hệ Thống Phòng Chung',
    avatar: '/assets/logo-temv.jpg',
    verified: true,
    text: notice,
    content: notice,
    createdAt: new Date().toISOString()
  });
  room.updatedAt = Date.now();
  res.json({ room, message: notice });
});

// Chủ phòng tắt & đóng hẳn phòng
app.delete('/api/rooms/:code', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Phòng không tồn tại hoặc đã tắt.' });
  if (room.hostId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Chỉ chủ phòng mới có quyền tắt & đóng phòng!' });
  }
  sharedRooms.delete(code);
  res.json({ closed: true, message: `🛑 Đã tắt và đóng phòng ${code} thành công!` });
});

app.post('/api/rooms/:code/sync', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
  const { mode, mediaId, mediaTitle, mediaCover, chapterOrEpisodeId, chapterOrEpisodeTitle, videoTime, isPlaying } = req.body || {};
  if (mode) room.mode = mode === 'story' ? 'story' : 'movie';
  if (mediaId !== undefined) room.mediaId = String(mediaId);
  if (mediaTitle !== undefined) room.mediaTitle = String(mediaTitle);
  if (mediaCover !== undefined) room.mediaCover = normalizePublicUrl(mediaCover);
  if (chapterOrEpisodeId !== undefined) room.chapterOrEpisodeId = String(chapterOrEpisodeId);
  if (chapterOrEpisodeTitle !== undefined) room.chapterOrEpisodeTitle = String(chapterOrEpisodeTitle);
  if (videoTime !== undefined) {
    room.videoTime = Math.max(0, Number(videoTime) || 0);
    room.playbackUpdatedAt = Date.now();
  }
  if (isPlaying !== undefined) {
    room.isPlaying = Boolean(isPlaying);
    room.playbackUpdatedAt = Date.now();
  }
  if (mediaId !== undefined || chapterOrEpisodeId !== undefined) {
    if (videoTime === undefined) room.videoTime = 0;
    room.isPlaying = true;
    room.playbackUpdatedAt = Date.now();
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, room: { ...room, liveVideoTime: Math.floor(room.videoTime || 0), signals: [] } });
});

// Báo trạng thái đang nhập tin (Bong bóng đang nhập kèm tên người nhập)
app.post('/api/rooms/:code/typing', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
  pruneRoomState(room);
  const isTyping = req.body?.typing !== false;
  room.typingUsers = (room.typingUsers || []).filter((t) => t.userId !== req.user.id);
  if (isTyping) {
    room.typingUsers.push({
      userId: req.user.id,
      displayName: req.user.displayName,
      avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
      expiresAt: Date.now() + 4500
    });
  }
  res.json({ ok: true, typingUsers: room.typingUsers });
});

app.post('/api/rooms/:code/chat', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
  const text = String(req.body?.content || req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Nhập nội dung tin nhắn!' });
  const safeText = text.slice(0, 500);
  const msg = {
    id: `rm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    userId: req.user.id,
    displayName: req.user.displayName,
    avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
    verified: Boolean(req.user.verified || req.user.role === 'admin'),
    text: safeText,
    content: safeText,
    createdAt: new Date().toISOString()
  };
  room.messages.push(msg);
  room.typingUsers = (room.typingUsers || []).filter((t) => t.userId !== req.user.id);
  room.updatedAt = Date.now();
  res.json({ message: msg, room: { ...room, signals: [] } });
});

app.post('/api/rooms/:code/voice', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = sharedRooms.get(code);
  if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });

  const { micOn, speaking, toUserId, signal } = req.body || {};
  let member = room.members.find((m) => m.userId === req.user.id);
  if (!member) {
    member = {
      userId: req.user.id,
      displayName: req.user.displayName,
      avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
      verified: Boolean(req.user.verified || req.user.role === 'admin'),
      micOn: false,
      speaking: false,
      lastSeen: Date.now()
    };
    room.members.push(member);
  }
  member.lastSeen = Date.now();
  if (micOn !== undefined) member.micOn = Boolean(micOn);
  if (speaking !== undefined) member.speaking = Boolean(speaking);

  const targetUserId = toUserId || signal?.toUserId;
  if (targetUserId && signal) {
    room.signals.push({
      id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromUserId: req.user.id,
      fromName: req.user.displayName,
      toUserId: targetUserId,
      signal,
      type: signal.type || 'signal',
      payload: signal.payload || signal,
      ts: Date.now()
    });
  }

  room.updatedAt = Date.now();
  res.json({ ok: true, members: room.members });
});

// ==================== CON TRỢ LÝ AI TÌM TRUYỆN, PHIM & HỖ TRỢ NGƯỜI DÙNG ====================
app.post('/api/assistant/chat', optionalAuth, async (req, res) => {
  const rawMessage = String(req.body?.message || '').trim();
  if (!rawMessage) return res.status(400).json({ error: 'Hãy nhập câu hỏi hoặc tên truyện/phim cần tìm!' });

  const lower = rawMessage.toLowerCase();
  const db = loadDb();
  const results = [];

  // 1. Support & Navigation Intents
  if (/nạp tiền|chuyển khoản|qr|mua vip|lỗi nạp/i.test(lower)) {
    return res.json({
      reply:
        '💎 **Hướng dẫn Nạp Tiền & Mua VIP trên TEMV:**\n1. Vào mục **Nạp / VIP** trên thanh menu.\n2. Chọn số tiền hoặc Gói VIP muốn mua → Bấm **Tạo Mã QR Thanh Toán**.\n3. Quét mã QR và ghi đúng **Mã đơn (VD: TEMV123456)**, sau đó bấm **"Tôi Đã Chuyển Khoản"**.\n4. Sau khi Admin xác nhận tiền đã về ngân hàng, đơn sẽ tự động hoàn thành và cộng số dư / mở VIP ngay!',
      quickLinks: [{ label: '💳 Mở Trang Nạp Tiền & VIP', to: '/vip' }],
      results: []
    });
  }

  if (/phòng chung|xem chung|đọc chung|gọi mic|voice/i.test(lower)) {
    return res.json({
      reply:
        '🎙️ **Phòng Đọc Truyện & Xem Phim Chung:**\nBạn có thể tạo phòng mới hoặc nhập Mã Phòng bạn bè gửi để cùng đọc truyện / xem phim 3D đồng bộ, chat trực tiếp và bật Mic nói chuyện ngay trong phòng!',
      quickLinks: [{ label: '🎙️ Vào Phòng Chung Ngay', to: '/phong-chung' }],
      results: []
    });
  }

  if (/shop|đồ chơi|mô hình|mua hàng/i.test(lower)) {
    return res.json({
      reply:
        '🛍️ **Cửa Hàng Đồ Chơi & Mô Hình TEMV:**\nMời bạn ghé Shop Đồ Chơi & Mô Hình Anime/Tiên Hiệp với hàng loạt sản phẩm tuyển chọn, đặt mua nhanh qua liên kết chính hãng!',
      quickLinks: [{ label: '🛍️ Ghé Shop Đồ Chơi Ngay', to: '/shop' }],
      results: []
    });
  }

  if (/viết truyện|tác giả|đăng truyện/i.test(lower)) {
    return res.json({
      reply:
        '✍️ **Studio Viết Truyện TEMV:**\nBạn có thể tự đăng Truyện Chữ (bàn soạn thảo như Word kèm AI viết tiếp lời thoại) hoặc Truyện Tranh ngay tại mục **Viết Truyện**!',
      quickLinks: [{ label: '✍️ Mở Studio Viết Truyện', to: '/viet-truyen' }],
      results: []
    });
  }

  // 2. Story & Movie Search Intent
  const cleanedQuery = rawMessage
    .replace(/(?:tìm|kiếm|cho tôi|giúp tôi|gợi ý|truyện tranh|truyện chữ|truyện|phim 3d|phim|bộ|xem|đọc)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const searchKey = cleanedQuery.length >= 2 ? cleanedQuery : rawMessage;
  const wantsMovie = /phim|hoạt hình|video|3d|donghua/i.test(lower);
  const wantsNovel = /truyện chữ|tiểu thuyết|tiên hiệp chữ/i.test(lower);

  // Search local DB first
  const localStories = (db.stories || [])
    .filter((s) => s.title.toLowerCase().includes(searchKey.toLowerCase()) || (s.genres || []).some((g) => g.toLowerCase().includes(searchKey.toLowerCase())))
    .slice(0, 4)
    .map((s) => ({
      kind: 'story',
      id: s.id,
      title: s.title,
      cover: normalizePublicUrl(s.cover),
      sub: `${s.type === 'comic' ? '🎨 Truyện Tranh' : '📖 Truyện Chữ'} • ${s.chapters?.length || 0} chương`,
      to: `/stories/${s.id}`
    }));

  const localMovies = (db.movies || [])
    .filter((m) => m.title.toLowerCase().includes(searchKey.toLowerCase()))
    .slice(0, 3)
    .map((m) => ({
      kind: 'movie',
      id: m.id,
      title: m.title,
      cover: normalizePublicUrl(m.poster),
      sub: `🎬 Phim 3D • ${m.episodes?.length || 0} tập`,
      to: `/movies/${m.id}`
    }));

  results.push(...(wantsMovie ? [...localMovies, ...localStories] : [...localStories, ...localMovies]));

  // Live external API search if fewer than 4 local matches
  if (results.length < 4 && cleanedQuery.length >= 2) {
    try {
      if (wantsMovie) {
        const mvExt = await movieApiSearch(cleanedQuery, 1);
        for (const it of (mvExt.items || []).slice(0, 4)) {
          results.push({
            kind: 'ext_movie',
            slug: it.slug,
            provider: 'kkophim',
            title: it.title,
            cover: it.poster,
            sub: `🎬 ${it.episodeCurrent || 'Vietsub'} • ${it.year || ''}`
          });
        }
      } else {
        const provider = wantsNovel ? 'metruyen_vi' : 'truyenqq_vi';
        const stExt = await storyApiBrowse({ provider, keyword: cleanedQuery, page: 1 });
        for (const it of (stExt.items || []).slice(0, 4)) {
          results.push({
            kind: 'ext_story',
            slug: it.slug,
            provider: it.provider || provider,
            title: it.title,
            cover: it.cover,
            sub: `${it.type === 'novel' ? '📖 Truyện Chữ' : '🎨 Truyện Tranh'} • ${it.latestChapter || 'Mới'}`
          });
        }
      }
    } catch {
      // Ignore upstream errors
    }
  }

  // Tích hợp thêm Gemini AI API (CHỈ THÊM để câu trả lời thông minh hơn, giữ nguyên toàn bộ kết quả tìm truyện/phim cũ!)
  async function generateSmartAssistantReply(userText, foundItems) {
    const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || !isValidGeminiApiKey(apiKey)) return '';
    try {
      const baseUrl = String(process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
      const model = String(process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
      const itemSummary = foundItems.slice(0, 4).map((x) => `- ${x.title} (${x.sub || x.kind})`).join('\n');
      const prompt = `Bạn là Trợ Lý AI TEMV (nền tảng đọc truyện tranh, truyện chữ tiên hiệp, xem phim hoạt hình 3D, phòng xem chung có gọi mic, shop & đặt vé xem phim, game tu luyện). Trả lời ngắn gọn, thân thiện, tiếng Việt tự nhiên (tối đa 3-4 câu).\nCâu hỏi người dùng: "${userText}"\n${itemSummary ? `Các bộ truyện/phim hệ thống vừa tìm thấy để gắn thẻ bên dưới:\n${itemSummary}\nHãy giới thiệu ngắn gọn các bộ này cho người dùng.` : 'Hãy trả lời trực tiếp câu hỏi hoặc gợi ý tính năng phù hợp trên TEMV (có thể nhắc người dùng bấm "Gặp Admin Thật" nếu cần hỗ trợ giao dịch).'}`;
      const r = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 280 }
        }),
        signal: AbortSignal.timeout(7000)
      });
      if (!r.ok) return '';
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return String(text).trim();
    } catch {
      return '';
    }
  }

  // Fallback recommendations if nothing matched
  if (results.length === 0) {
    const topPicks = (db.stories || []).slice(0, 4).map((s) => ({
      kind: 'story',
      id: s.id,
      title: s.title,
      cover: normalizePublicUrl(s.cover),
      sub: `${s.type === 'comic' ? '🎨 Truyện Tranh' : '📖 Truyện Chữ'} • ${s.chapters?.length || 0} chương`,
      to: `/stories/${s.id}`
    }));
    const aiReply = await generateSmartAssistantReply(rawMessage, []);
    return res.json({
      reply: aiReply || `Mình chưa thấy chính xác bộ "${rawMessage}", nhưng đây là vài siêu phẩm đang rất hot trên TEMV để bạn đọc thử nhé! Bạn cũng có thể gõ tên ngắn hơn (VD: *"Tìm Tôi Thăng Cấp Một Mình"* hoặc *"Tìm phim Tiên Nghịch"*).`,
      results: topPicks,
      aiPowered: Boolean(aiReply)
    });
  }

  const aiReply = await generateSmartAssistantReply(rawMessage, results);
  res.json({
    reply: aiReply || `✨ Linh Thú Trợ Lý TEMV đã tìm thấy **${results.length} kết quả** phù hợp với *"${rawMessage}"* — bấm vào thẻ bên dưới để mở đọc/xem ngay nhé!`,
    results: results.slice(0, 6),
    aiPowered: Boolean(aiReply)
  });
});

// ==================== CHAT THẾ GIỚI, KẾT BẠN, NHẮN TIN RIÊNG & HỖ TRỢ TRỰC TIẾP VỚI ADMIN ====================
function ensureSocialData(db) {
  let changed = false;
  if (!Array.isArray(db.worldChat)) {
    db.worldChat = [
      {
        id: 'wc_welcome',
        userId: 'system',
        displayName: 'Thiên Đạo Thông Báo',
        avatar: '/assets/logo-temv.jpg',
        verified: true,
        realmName: 'Quản Trị Hệ Thống',
        content: '🌍 Chào mừng các đạo hữu đến với Kênh Chat Thế Giới TEMV! Hãy giao lưu, kết bạn và rủ nhau vào Phòng Xem Chung nhé!',
        createdAt: new Date().toISOString()
      }
    ];
    changed = true;
  }
  if (!Array.isArray(db.friendRequests)) {
    db.friendRequests = [];
    changed = true;
  }
  if (!Array.isArray(db.directMessages)) {
    db.directMessages = [];
    changed = true;
  }
  if (!Array.isArray(db.supportSessions)) {
    db.supportSessions = [];
    changed = true;
  }
  if (changed) saveDb();
}

// Trạng thái đang soạn tin (Bong bóng chat kèm tên người soạn tin cho Chat Thế Giới & Nhắn Riêng)
const worldTypingMap = new Map(); // userId -> { userId, displayName, avatar, expiresAt }
const dmTypingMap = new Map(); // `${fromUserId}->${toUserId}` -> { userId, displayName, avatar, expiresAt }

// 1. Chat Thế Giới Tổng Quan
app.get('/api/chat/world', (_req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const now = Date.now();
  const typingUsers = [];
  for (const [uid, info] of worldTypingMap.entries()) {
    if (now >= info.expiresAt) worldTypingMap.delete(uid);
    else typingUsers.push(info);
  }
  res.json({ messages: (db.worldChat || []).slice(-80), typingUsers });
});

app.post('/api/chat/world/typing', requireAuth, (req, res) => {
  const isTyping = req.body?.typing !== false;
  if (isTyping) {
    worldTypingMap.set(req.user.id, {
      userId: req.user.id,
      displayName: req.user.displayName,
      avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
      expiresAt: Date.now() + 4500
    });
  } else {
    worldTypingMap.delete(req.user.id);
  }
  res.json({ ok: true });
});

app.post('/api/chat/world', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const content = String(req.body?.content || req.body?.text || '').trim().slice(0, 400);
  if (!content) return res.status(400).json({ error: 'Nhập nội dung tin nhắn!' });
  worldTypingMap.delete(req.user.id);
  const realm = REALMS[req.user.realmId] || REALMS[0];
  const msg = {
    id: `wc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    userId: req.user.id,
    displayName: req.user.displayName,
    avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
    verified: Boolean(req.user.verified || req.user.role === 'admin'),
    realmName: realm.name,
    content,
    createdAt: new Date().toISOString()
  };
  db.worldChat.push(msg);
  if (db.worldChat.length > 150) db.worldChat = db.worldChat.slice(-150);
  saveDb();
  res.json({ message: msg, messages: db.worldChat.slice(-80) });
});

// 2. Tìm kiếm người dùng & Kết bạn
app.get('/api/social/users', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const q = String(req.query?.q || '').trim().toLowerCase();
  const list = (db.users || [])
    .filter((u) => u.id !== req.user.id)
    .filter((u) => !q || String(u.displayName || '').toLowerCase().includes(q) || String(u.username || '').toLowerCase().includes(q))
    .slice(0, 20)
    .map((u) => ({
      id: u.id,
      displayName: u.displayName,
      username: u.username,
      avatar: normalizePublicUrl(u.avatar) || '/assets/skins/standing_default.jpg',
      verified: Boolean(u.verified || u.role === 'admin'),
      realmName: (REALMS[u.realmId] || REALMS[0]).name
    }));
  res.json({ users: list });
});

app.get('/api/social/friends', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const me = db.users.find((u) => u.id === req.user.id);
  const friendIds = Array.isArray(me?.friends) ? me.friends : [];
  const toMini = (u) => ({
    id: u.id,
    displayName: u.displayName,
    username: u.username,
    avatar: normalizePublicUrl(u.avatar) || '/assets/skins/standing_default.jpg',
    verified: Boolean(u.verified || u.role === 'admin'),
    realmName: (REALMS[u.realmId] || REALMS[0]).name
  });

  const friends = friendIds
    .map((fid) => db.users.find((u) => u.id === fid))
    .filter(Boolean)
    .map(toMini);

  const incomingRequests = (db.friendRequests || [])
    .filter((r) => r.toUserId === req.user.id && r.status === 'pending')
    .map((r) => {
      const fromUser = db.users.find((u) => u.id === r.fromUserId);
      return fromUser ? { id: r.id, fromUser: toMini(fromUser), createdAt: r.createdAt } : null;
    })
    .filter(Boolean);

  const outgoingRequests = (db.friendRequests || [])
    .filter((r) => r.fromUserId === req.user.id && r.status === 'pending')
    .map((r) => r.toUserId);

  res.json({ friends, incomingRequests, outgoingRequests });
});

app.post('/api/social/friends/request', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const targetUserId = String(req.body?.targetUserId || '').trim();
  if (!targetUserId || targetUserId === req.user.id) {
    return res.status(400).json({ error: 'Người dùng không hợp lệ.' });
  }
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy người dùng này.' });
  const me = db.users.find((u) => u.id === req.user.id);
  if (Array.isArray(me?.friends) && me.friends.includes(targetUserId)) {
    return res.status(400).json({ error: 'Hai bạn đã là bạn bè rồi!' });
  }
  const exists = (db.friendRequests || []).find(
    (r) =>
      r.status === 'pending' &&
      ((r.fromUserId === req.user.id && r.toUserId === targetUserId) ||
        (r.fromUserId === targetUserId && r.toUserId === req.user.id))
  );
  if (exists) return res.status(400).json({ error: 'Đã có lời mời kết bạn đang chờ xác nhận!' });

  const fr = {
    id: `fr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    fromUserId: req.user.id,
    toUserId: targetUserId,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  db.friendRequests.unshift(fr);
  saveDb();
  res.json({ request: fr, message: `Đã gửi lời mời kết bạn tới ${target.displayName}!` });
});

app.post('/api/social/friends/respond', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const { requestId, action } = req.body || {};
  const fr = (db.friendRequests || []).find((r) => r.id === requestId && r.toUserId === req.user.id && r.status === 'pending');
  if (!fr) return res.status(404).json({ error: 'Không tìm thấy lời mời kết bạn.' });

  if (action === 'accept') {
    fr.status = 'accepted';
    const me = db.users.find((u) => u.id === req.user.id);
    const other = db.users.find((u) => u.id === fr.fromUserId);
    if (me && other) {
      me.friends = Array.isArray(me.friends) ? me.friends : [];
      other.friends = Array.isArray(other.friends) ? other.friends : [];
      if (!me.friends.includes(other.id)) me.friends.push(other.id);
      if (!other.friends.includes(me.id)) other.friends.push(me.id);
    }
    saveDb();
    return res.json({ accepted: true, message: `🎉 Bạn và ${other?.displayName || 'đạo hữu'} đã trở thành bạn bè! Giờ có thể nhắn tin riêng rồi.` });
  }

  fr.status = 'rejected';
  saveDb();
  res.json({ accepted: false, message: 'Đã từ chối lời mời kết bạn.' });
});

// 3. Nhắn Tin Riêng 1-1 Giữa Bạn Bè
app.get('/api/social/dm/:peerId', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const peerId = String(req.params.peerId || '').trim();
  const messages = (db.directMessages || [])
    .filter(
      (m) =>
        (m.fromUserId === req.user.id && m.toUserId === peerId) ||
        (m.fromUserId === peerId && m.toUserId === req.user.id)
    )
    .slice(-80);
  const peerKey = `${peerId}->${req.user.id}`;
  const typingRec = dmTypingMap.get(peerKey);
  const peerTyping = typingRec && Date.now() < typingRec.expiresAt ? typingRec : null;
  if (typingRec && Date.now() >= typingRec.expiresAt) dmTypingMap.delete(peerKey);
  res.json({ messages, peerTyping });
});

app.post('/api/social/dm/:peerId/typing', requireAuth, (req, res) => {
  const peerId = String(req.params.peerId || '').trim();
  const key = `${req.user.id}->${peerId}`;
  if (req.body?.typing !== false) {
    dmTypingMap.set(key, {
      userId: req.user.id,
      displayName: req.user.displayName,
      avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
      expiresAt: Date.now() + 4500
    });
  } else {
    dmTypingMap.delete(key);
  }
  res.json({ ok: true });
});

app.post('/api/social/dm/:peerId', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const peerId = String(req.params.peerId || '').trim();
  const content = String(req.body?.content || req.body?.text || '').trim().slice(0, 500);
  if (!content) return res.status(400).json({ error: 'Nhập nội dung tin nhắn!' });
  const peer = db.users.find((u) => u.id === peerId);
  if (!peer) return res.status(404).json({ error: 'Không tìm thấy người nhận.' });
  dmTypingMap.delete(`${req.user.id}->${peerId}`);

  const msg = {
    id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    fromUserId: req.user.id,
    fromName: req.user.displayName,
    fromAvatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
    toUserId: peerId,
    content,
    createdAt: new Date().toISOString()
  };
  db.directMessages.push(msg);
  if (db.directMessages.length > 1000) db.directMessages = db.directMessages.slice(-1000);
  saveDb();
  res.json({ message: msg });
});

// 4. Chat Hỗ Trợ Trực Tiếp Với Admin (Gửi yêu cầu từ Trợ Lý AI -> Chờ Admin Chấp Nhận mới nhắn được!)
app.post('/api/support/request', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const topic = String(req.body?.topic || 'Cần Quản Trị Viên hỗ trợ trực tiếp').trim().slice(0, 200);

  // Tái sử dụng phiên đang chờ hoặc đang mở nếu có
  let session = (db.supportSessions || []).find(
    (s) => s.userId === req.user.id && (s.status === 'waiting_admin' || s.status === 'active')
  );
  if (!session) {
    session = {
      id: `sup_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      userId: req.user.id,
      displayName: req.user.displayName,
      username: req.user.username,
      avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
      topic,
      status: 'waiting_admin', // 'waiting_admin' | 'active' | 'closed'
      messages: [
        {
          id: `sm_${Date.now()}`,
          senderRole: 'system',
          senderName: 'Trợ Lý AI TEMV',
          content: `🤖 Trợ lý đã gửi yêu cầu kết nối hỗ trợ ("${topic}") tới Quản Trị Viên. Vui lòng chờ Admin chấp nhận để bắt đầu nhắn tin trực tiếp!`,
          createdAt: new Date().toISOString()
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.supportSessions.unshift(session);
    saveDb();
  }
  res.json({ session, message: 'Đã gửi yêu cầu kết nối tới Quản Trị Viên! Vui lòng chờ Admin chấp nhận.' });
});

app.get('/api/support/my', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const session = (db.supportSessions || []).find(
    (s) => s.userId === req.user.id && s.status !== 'closed'
  ) || null;
  res.json({ session });
});

app.post('/api/support/:id/message', requireAuth, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const session = (db.supportSessions || []).find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hỗ trợ.' });
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && session.userId !== req.user.id) {
    return res.status(403).json({ error: 'Không có quyền truy cập phiên hỗ trợ này.' });
  }
  if (session.status === 'waiting_admin' && !isAdmin) {
    return res.status(403).json({ error: 'Vui lòng chờ Quản Trị Viên chấp nhận yêu cầu hỗ trợ trước khi nhắn tin!' });
  }
  if (session.status === 'closed') {
    return res.status(400).json({ error: 'Phiên hỗ trợ này đã kết thúc.' });
  }

  const content = String(req.body?.content || req.body?.text || '').trim().slice(0, 600);
  if (!content) return res.status(400).json({ error: 'Nhập nội dung tin nhắn!' });

  const msg = {
    id: `sm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    senderId: req.user.id,
    senderRole: isAdmin ? 'admin' : 'user',
    senderName: isAdmin ? `Admin ${req.user.displayName}` : req.user.displayName,
    avatar: normalizePublicUrl(req.user.avatar) || '/assets/skins/standing_default.jpg',
    content,
    createdAt: new Date().toISOString()
  };
  session.messages.push(msg);
  session.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ message: msg, session });
});

app.get('/api/admin/support/sessions', requireAdmin, (_req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  res.json({ sessions: (db.supportSessions || []).slice(0, 50) });
});

app.post('/api/admin/support/:id/accept', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const session = (db.supportSessions || []).find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy yêu cầu hỗ trợ.' });
  session.status = 'active';
  session.acceptedBy = req.user.displayName;
  session.messages.push({
    id: `sm_${Date.now()}`,
    senderRole: 'system',
    senderName: 'Hệ Thống Hỗ Trợ',
    content: `✅ Quản Trị Viên ${req.user.displayName} đã chấp nhận kết nối hỗ trợ! Hai bên đã có thể nhắn tin trực tiếp ngay bây giờ.`,
    createdAt: new Date().toISOString()
  });
  session.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ session, message: `Đã chấp nhận hỗ trợ cho ${session.displayName}!` });
});

app.post('/api/admin/support/:id/close', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureSocialData(db);
  const session = (db.supportSessions || []).find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hỗ trợ.' });
  session.status = 'closed';
  session.messages.push({
    id: `sm_${Date.now()}`,
    senderRole: 'system',
    senderName: 'Hệ Thống Hỗ Trợ',
    content: `🔒 Quản Trị Viên đã kết thúc phiên hỗ trợ. Cảm ơn bạn đã liên hệ TEMV!`,
    createdAt: new Date().toISOString()
  });
  session.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ session, message: 'Đã đóng phiên hỗ trợ.' });
});

// ==================== SHOP KHO HÀNG AFFILIATE HOA HỒNG THẬT & ĐẶT VÉ XEM PHIM RẠP ====================
const DEFAULT_SHOP_PRODUCTS = [
  {
    id: 'prod_1',
    name: 'Mô Hình Figure Sung Jin Woo (Tôi Thăng Cấp Một Mình) Cao 28cm PVC Cao Cấp',
    title: 'Mô Hình Figure Sung Jin Woo (Tôi Thăng Cấp Một Mình) Cao 28cm PVC Cao Cấp',
    category: 'figure',
    description: 'Mô hình nhân vật Anime / Manhwa sắc nét, full hộp màu, thích hợp trưng bày góc gaming.',
    price: 389000,
    originalPrice: 520000,
    commissionRate: 12,
    partner: 'Shopee Mall • AccessTrade',
    image: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=mo%20hinh%20solo%20leveling',
    badge: 'Hoa Hồng 12%',
    rating: 4.9,
    clicks: 0
  },
  {
    id: 'prod_2',
    name: 'Kiếm Đồ Chơi Thanh Trúc Phong Vân Kiếm Cổ Trang Có Đèn LED Phát Sáng',
    title: 'Kiếm Đồ Chơi Thanh Trúc Phong Vân Kiếm Cổ Trang Có Đèn LED Phát Sáng',
    category: 'accessory',
    description: 'Kiếm mô hình hợp kim + đèn LED nhiều màu, an toàn cho fan Tu Tiên & Cosplay.',
    price: 249000,
    originalPrice: 350000,
    commissionRate: 15,
    partner: 'TikTok Shop • AccessTrade',
    image: 'https://images.unsplash.com/photo-1589254065878-42c9da997008?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=kiem%20do%20choi%20led',
    badge: 'Bán Chạy #1',
    rating: 4.8,
    clicks: 0
  },
  {
    id: 'prod_3',
    name: 'Bộ Lắp Ráp Lego Mecha Chiến Giáp 1200 Mảnh Ghép Sáng Tạo',
    title: 'Bộ Lắp Ráp Lego Mecha Chiến Giáp 1200 Mảnh Ghép Sáng Tạo',
    category: 'toy',
    description: 'Bộ lắp ráp robot chiến giáp 1200 chi tiết nhựa ABS cao cấp, tặng kèm đế trưng bày.',
    price: 420000,
    originalPrice: 590000,
    commissionRate: 10,
    partner: 'Lazada • AccessTrade',
    image: 'https://images.unsplash.com/photo-1585366119957-e9730b6d0f60?w=600&q=80',
    affiliateUrl: 'https://www.lazada.vn/catalog/?q=lego+mecha+robot',
    badge: 'Giảm 29%',
    rating: 4.9,
    clicks: 0
  },
  {
    id: 'prod_4',
    name: 'Blind Box Mô Hình Nhân Vật Hoạt Hình 3D Tu Tiên Chính Hãng',
    title: 'Blind Box Mô Hình Nhân Vật Hoạt Hình 3D Tu Tiên Chính Hãng',
    category: 'figure',
    description: 'Hộp mù sưu tầm nhân vật 3D Phàm Nhân Tu Tiên / Tiên Nghịch / Đấu Phá cực đẹp.',
    price: 165000,
    originalPrice: 230000,
    commissionRate: 14,
    partner: 'Shopee • AccessTrade',
    image: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=blind%20box%20mo%20hinh%20anime',
    badge: 'Hot Trend',
    rating: 4.9,
    clicks: 0
  },
  {
    id: 'prod_5',
    name: 'Tai Nghe Bluetooth Gaming Không Dây Độ Trễ Thấp Xem Phim 3D Cực Đã',
    title: 'Tai Nghe Bluetooth Gaming Không Dây Độ Trễ Thấp Xem Phim 3D Cực Đã',
    category: 'tech',
    description: 'Âm thanh vòm sống động, pin 30 giờ, đèn LED RGB chuẩn gaming & xem hoạt hình 3D.',
    price: 299000,
    originalPrice: 450000,
    commissionRate: 11,
    partner: 'Shopee • AccessTrade',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=tai%20nghe%20gaming%20bluetooth',
    badge: 'Giảm 34%',
    rating: 4.8,
    clicks: 0
  },
  {
    id: 'prod_6',
    name: 'Đèn Ngủ 3D Mica Khắc Laser Nhân Vật Anime / Tiên Hiệp 16 Màu RGB',
    title: 'Đèn Ngủ 3D Mica Khắc Laser Nhân Vật Anime / Tiên Hiệp 16 Màu RGB',
    category: 'accessory',
    description: 'Đèn trang trí bàn học / phòng ngủ kèm điều khiển từ xa 16 màu cực lung linh.',
    price: 129000,
    originalPrice: 199000,
    commissionRate: 16,
    partner: 'Shopee Mall • AccessTrade',
    image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=den%20ngu%203d%20anime',
    badge: 'Hoa Hồng 16%',
    rating: 4.9,
    clicks: 0
  },
  {
    id: 'prod_7',
    name: 'Combo Truyện Tranh Bản In Chính Hãng NXB Kim Đồng / Trẻ (Solo Leveling, One Piece, Conan)',
    title: 'Combo Truyện Tranh Bản In Chính Hãng NXB Kim Đồng / Trẻ (Solo Leveling, One Piece, Conan)',
    category: 'toy',
    description: 'Sách giấy bản quyền chính hãng từ Tiki Trading / Fahasa / Shopee Mall, bọc chống sốc cẩn thận.',
    price: 145000,
    originalPrice: 185000,
    commissionRate: 10,
    partner: 'Tiki Trading • AccessTrade',
    image: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=600&q=80',
    affiliateUrl: 'https://tiki.vn/search?q=truyen+tranh+nxb+kim+dong',
    badge: 'Sách Bản Quyền',
    rating: 5.0,
    clicks: 0
  },
  {
    id: 'prod_8',
    name: 'Bàn Phím Cơ Không Dây LED RGB Hot-Swap Gõ Cực Êm Cho Tác Giả & Game Thủ',
    title: 'Bàn Phím Cơ Không Dây LED RGB Hot-Swap Gõ Cực Êm Cho Tác Giả & Game Thủ',
    category: 'tech',
    description: 'Bàn phím cơ chính hãng kết nối 3 chế độ (Bluetooth / 2.4G / Dây), pin trâu, bảo hành 12 tháng.',
    price: 549000,
    originalPrice: 790000,
    commissionRate: 11,
    partner: 'Shopee Mall • AccessTrade',
    image: 'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=ban%20phim%20co%20khong%20day%20rgb',
    badge: 'Giảm 31%',
    rating: 4.9,
    clicks: 0
  },
  {
    id: 'prod_9',
    name: 'Chuột Gaming Không Dây Siêu Nhẹ DPI Cao Pin Sạc Type-C Chính Hãng',
    title: 'Chuột Gaming Không Dây Siêu Nhẹ DPI Cao Pin Sạc Type-C Chính Hãng',
    category: 'tech',
    description: 'Cảm biến chính xác, không tiếng click ồn ào, phù hợp cày game Tu Tiên & làm việc ban đêm.',
    price: 219000,
    originalPrice: 320000,
    commissionRate: 12,
    partner: 'Lazada Mall • AccessTrade',
    image: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=600&q=80',
    affiliateUrl: 'https://www.lazada.vn/catalog/?q=chuot+gaming+khong+day',
    badge: 'Chính Hãng',
    rating: 4.8,
    clicks: 0
  },
  {
    id: 'prod_10',
    name: 'Balo Thời Trang In Hình Anime / Tiên Hiệp Chống Nước Đựng Laptop 15.6 Inch',
    title: 'Balo Thời Trang In Hình Anime / Tiên Hiệp Chống Nước Đựng Laptop 15.6 Inch',
    category: 'accessory',
    description: 'Vải Oxford chống thấm nước, cổng sạc USB tiện lợi, nhiều ngăn rộng rãi đi học & đi chơi.',
    price: 189000,
    originalPrice: 279000,
    commissionRate: 14,
    partner: 'TikTok Shop • AccessTrade',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=balo%20anime%20chong%20nuoc',
    badge: 'Bán Chạy',
    rating: 4.9,
    clicks: 0
  },
  {
    id: 'prod_11',
    name: 'Mô Hình Figure Vương Lâm / Hàn Lập / Tiêu Viêm Hoạt Hình 3D Bản Giới Hạn',
    title: 'Mô Hình Figure Vương Lâm / Hàn Lập / Tiêu Viêm Hoạt Hình 3D Bản Giới Hạn',
    category: 'figure',
    description: 'Tượng mô hình nhân vật Hoạt Hình 3D Trung Quốc sắc nét từng chi tiết, kèm hiệu ứng linh khí.',
    price: 459000,
    originalPrice: 650000,
    commissionRate: 13,
    partner: 'Shopee Mall • AccessTrade',
    image: 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=mo%20hinh%20pham%20nhan%20tu%20tien',
    badge: 'Hàng Thật 100%',
    rating: 5.0,
    clicks: 0
  },
  {
    id: 'prod_12',
    name: 'Giá Đỡ Điện Thoại / Máy Tính Bảng Xoay 360 Độ Hợp Kim Nhôm Đọc Truyện & Xem Phim',
    title: 'Giá Đỡ Điện Thoại / Máy Tính Bảng Xoay 360 Độ Hợp Kim Nhôm Đọc Truyện & Xem Phim',
    category: 'accessory',
    description: 'Hợp kim nhôm chắc chắn, xoay 360 độ chống mỏi cổ khi đọc truyện hoặc xem hoạt hình 3D.',
    price: 89000,
    originalPrice: 149000,
    commissionRate: 15,
    partner: 'Shopee Mall • AccessTrade',
    image: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=600&q=80',
    affiliateUrl: 'https://shopee.vn/search?keyword=gia%20do%20dien%20thoai%20xoay%20360',
    badge: 'Giảm 40%',
    rating: 4.9,
    clicks: 0
  }
];

let externalShopCache = { ts: 0, items: [] };
let cinemaMoviesCache = { ts: 0, items: [] };

function buildRealAffiliateUrl(rawUrl, cfg = {}, productId = 'temv') {
  const base = String(rawUrl || 'https://shopee.vn').trim();
  const network = String(cfg.affiliateNetwork || 'accesstrade').toLowerCase();
  const pubId = String(cfg.publisherId || cfg.accesstradePublisherId || cfg.shopeeAffiliateId || '').trim();
  const utm = String(cfg.utmSource || 'temvtruyenhh3dvn').trim();

  // Nếu người dùng đã điền AccessTrade Publisher ID -> tự động bọc DeepLink nhận hoa hồng tiền thật về ngân hàng VN!
  if (pubId && network === 'accesstrade') {
    return `https://go.isclix.com/deep_link/${encodeURIComponent(pubId)}?url=${encodeURIComponent(base)}&utm_source=${encodeURIComponent(utm)}&utm_campaign=${encodeURIComponent(productId)}`;
  }
  try {
    const u = new URL(base);
    u.searchParams.set('utm_source', pubId ? `an_${pubId}` : utm);
    u.searchParams.set('utm_medium', 'affiliates');
    u.searchParams.set('utm_campaign', productId);
    if (pubId && network === 'shopee') u.searchParams.set('af_siteid', pubId);
    if (pubId && network === 'tiktok') u.searchParams.set('tt_aff_id', pubId);
    return u.toString();
  } catch {
    return base;
  }
}

function normalizeShopProduct(p, cfg = {}) {
  const price = Number(p.price) || 199000;
  const originalPrice = Number(p.originalPrice) || Math.round(price * 1.25);
  const discountPercent = originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  const rawUrl = p.affiliateUrl || `https://shopee.vn/search?keyword=${encodeURIComponent(p.name || p.title || '')}`;
  return {
    ...p,
    name: p.name || p.title || 'Sản phẩm Shop TEMV',
    title: p.title || p.name || 'Sản phẩm Shop TEMV',
    partner: p.partner || p.platform || 'Shopee Affiliate',
    platform: p.platform || p.partner || 'Shopee Affiliate',
    description: p.description || 'Sản phẩm chính hãng từ kho đối tác Affiliate Việt Nam, giao hàng toàn quốc.',
    price,
    originalPrice,
    discountPercent,
    rating: p.rating || 4.9,
    rawAffiliateUrl: rawUrl,
    affiliateUrl: buildRealAffiliateUrl(rawUrl, cfg, p.id || 'item')
  };
}

function ensureShopData(db) {
  let changed = false;
  if (!Array.isArray(db.shopProducts) || db.shopProducts.length === 0) {
    db.shopProducts = DEFAULT_SHOP_PRODUCTS;
    changed = true;
  }
  if (!db.shopConfig) {
    db.shopConfig = {
      storeName: 'TEMV Shop — Kho Hàng Chính Hãng & Đặt Vé Xem Phim',
      commissionRate: 12,
      affiliateNetwork: 'accesstrade',
      publisherId: '',
      shopeeAffiliateId: '',
      tiktokAffiliateId: '',
      lazadaAffiliateId: '',
      utmSource: 'temvtruyenhh3dvn'
    };
    changed = true;
  }
  if (!Array.isArray(db.cinemaTickets)) {
    db.cinemaTickets = [];
    changed = true;
  }
  if (!db.marqueeConfig) {
    db.marqueeConfig = {
      enabled: true,
      text: '🔥 Chào mừng đạo hữu đến với TEMV! Trải nghiệm Phòng Đọc Truyện & Xem Phim Chung có gọi Mic, Shop & Đặt Vé Xem Phim Rạp, Studio Giọng Đọc Truyện AI siêu mượt!',
      speedSeconds: 26,
      theme: 'gold'
    };
    changed = true;
  }
  if (changed) saveDb();
}

app.get('/api/shop/products', async (_req, res) => {
  const db = loadDb();
  ensureShopData(db);

  // Chỉ sử dụng 100% sản phẩm thật trên các sàn TMĐT Việt Nam (Shopee Mall / Lazada Mall / Tiki Trading / TikTok Shop)
  const existingIds = new Set((db.shopProducts || []).map((p) => p.id));
  const merged = [...(db.shopProducts || [])];
  for (const def of DEFAULT_SHOP_PRODUCTS) {
    if (!existingIds.has(def.id)) merged.push(def);
  }
  const allNormalized = merged.map((item) => normalizeShopProduct(item, db.shopConfig));

  res.json({
    products: allNormalized,
    config: db.shopConfig,
    shopConfig: db.shopConfig,
    affiliateReady: Boolean(db.shopConfig?.publisherId || db.shopConfig?.shopeeAffiliateId)
  });
});

app.post('/api/shop/products/:id/click', (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  const item = (db.shopProducts || []).find((p) => p.id === req.params.id)
    || externalShopCache.items.find((p) => p.id === req.params.id);
  if (item) {
    item.clicks = (item.clicks || 0) + 1;
    if (!String(item.id).startsWith('ext_')) saveDb();
  }
  const rawUrl = item?.affiliateUrl || String(req.body?.fallbackUrl || 'https://shopee.vn');
  const finalUrl = buildRealAffiliateUrl(rawUrl, db.shopConfig, req.params.id);
  res.json({ url: finalUrl, affiliateUrl: finalUrl, clicks: item?.clicks || 1 });
});

app.post('/api/admin/shop/products', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  const { name, title, category, price, originalPrice, commissionRate, partner, platform, image, affiliateUrl, description, badge } = req.body || {};
  const finalTitle = String(name || title || '').trim();
  if (!finalTitle || !affiliateUrl) {
    return res.status(400).json({ error: 'Vui lòng nhập Tên sản phẩm và Link sản phẩm / Link Affiliate!' });
  }
  const prod = {
    id: `prod_${Date.now()}`,
    name: finalTitle,
    title: finalTitle,
    category: String(category || 'figure').trim(),
    description: String(description || 'Sản phẩm chính hãng nhận hoa hồng Affiliate.').trim(),
    price: Number(price) || 199000,
    originalPrice: Number(originalPrice) || Math.round((Number(price) || 199000) * 1.25),
    commissionRate: Number(commissionRate) || db.shopConfig?.commissionRate || 12,
    partner: String(partner || platform || 'Shopee Affiliate'),
    platform: String(platform || partner || 'Shopee Affiliate'),
    image: String(image || '/assets/logo-temv.jpg').trim(),
    affiliateUrl: String(affiliateUrl).trim(),
    badge: String(badge || `Hoa Hồng ${Number(commissionRate) || 12}%`),
    rating: 4.9,
    clicks: 0,
    createdAt: new Date().toISOString()
  };
  db.shopProducts.unshift(prod);
  saveDb();
  res.json({ product: normalizeShopProduct(prod, db.shopConfig), message: `Đã thêm "${prod.name}" vào Shop!` });
});

app.delete('/api/admin/shop/products/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  db.shopProducts = (db.shopProducts || []).filter((p) => p.id !== req.params.id);
  saveDb();
  res.json({ success: true, message: 'Đã xóa sản phẩm khỏi Shop.' });
});

app.put('/api/admin/shop/config', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  db.shopConfig = { ...db.shopConfig, ...(req.body || {}) };
  saveDb();
  res.json({
    config: db.shopConfig,
    shopConfig: db.shopConfig,
    message: 'Đã lưu cấu hình Shop & Mã nhận Hoa Hồng Affiliate!'
  });
});

// ==================== ĐẶT VÉ XEM PHIM RẠP VIỆT NAM (API PHIM ĐANG CHIẾU + ĐẶT VÉ TẠI WEB) ====================
const VIETNAM_CINEMAS = [
  { id: 'cgv_hn', name: 'CGV Vincom Bà Triệu', chain: 'CGV', city: 'Hà Nội', standardPrice: 85000, vipPrice: 105000 },
  { id: 'cgv_hcm', name: 'CGV Landmark 81 IMAX', chain: 'CGV', city: 'TP.HCM', standardPrice: 95000, vipPrice: 115000 },
  { id: 'lotte_hcm', name: 'Lotte Cinema Gò Vấp', chain: 'Lotte Cinema', city: 'TP.HCM', standardPrice: 75000, vipPrice: 95000 },
  { id: 'beta_hn', name: 'Beta Cinemas Mỹ Đình', chain: 'Beta Cinemas', city: 'Hà Nội', standardPrice: 55000, vipPrice: 70000 },
  { id: 'galaxy_hcm', name: 'Galaxy Nguyễn Du', chain: 'Galaxy Cinema', city: 'TP.HCM', standardPrice: 75000, vipPrice: 90000 },
  { id: 'bhd_dn', name: 'CGV Vincom Đà Nẵng', chain: 'CGV', city: 'Đà Nẵng', standardPrice: 75000, vipPrice: 95000 }
];

const FALLBACK_CINEMA_MOVIES = [
  {
    id: 'cin_1',
    title: 'Na Tra 2: Ma Đồng Náo Hải (Bản Chiếu Rạp 3D)',
    originName: 'Ne Zha 2',
    poster: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&q=80',
    year: 2025,
    duration: '144 phút',
    format: '3D / IMAX Phụ Đề',
    rating: '9.6',
    ageLimit: 'T13'
  },
  {
    id: 'cin_2',
    title: 'Thanh Gươm Diệt Quỷ: Vô Hạn Thành (Movie)',
    originName: 'Demon Slayer: Infinity Castle',
    poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=500&q=80',
    year: 2025,
    duration: '132 phút',
    format: '2D / IMAX Vietsub',
    rating: '9.5',
    ageLimit: 'T16'
  },
  {
    id: 'cin_3',
    title: 'Phàm Nhân Tu Tiên: Đại Chiến Loạn Tinh Hải (Bản Rạp)',
    originName: 'A Record of a Mortal Journey',
    poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&q=80',
    year: 2026,
    duration: '126 phút',
    format: '3D 4K Vietsub',
    rating: '9.4',
    ageLimit: 'T13'
  }
];

app.get('/api/cinema/movies', async (_req, res) => {
  if (Date.now() - cinemaMoviesCache.ts > 15 * 60 * 1000 || cinemaMoviesCache.items.length === 0) {
    const collected = [];
    const seen = new Set();
    const pushUnique = (item) => {
      const key = String(item.title || '').trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      collected.push(item);
    };

    // Nguồn 1: KKPhim (phimapi.com) — Phim Chiếu Rạp
    try {
      const r1 = await fetch('https://phimapi.com/v1/api/danh-sach/phim-chieu-rap?page=1&limit=16', {
        signal: AbortSignal.timeout(8000)
      });
      if (r1.ok) {
        const j1 = await r1.json();
        const cdn = j1?.data?.APP_DOMAIN_CDN_IMAGE || 'https://phimimg.com';
        (j1?.data?.items || []).forEach((m, idx) => {
          const posterRaw = m.poster_url || m.thumb_url || '';
          const poster = posterRaw.startsWith('http') ? posterRaw : `${cdn}/${posterRaw.replace(/^\/+/, '')}`;
          pushUnique({
            id: `cin_kk_${m.slug || idx}`,
            slug: m.slug,
            title: m.name || 'Phim Chiếu Rạp',
            originName: m.origin_name || '',
            poster,
            year: m.year || 2026,
            duration: m.time || '118 phút',
            format: `${m.quality || '2D HD'} • ${m.lang || 'Vietsub'}`,
            rating: (8.6 + ((idx % 10) * 0.1)).toFixed(1),
            ageLimit: idx % 3 === 0 ? 'T16' : 'T13',
            source: 'KKPhim Rạp',
            showtimes: ['10:30', '13:15', '15:45', '18:20', '20:30', '22:15']
          });
        });
      }
    } catch {}

    // Nguồn 2: OPhim (ophim1.com) — Phim Chiếu Rạp
    try {
      const r2 = await fetch('https://ophim1.com/v1/api/danh-sach/phim-chieu-rap?page=1', {
        signal: AbortSignal.timeout(8000)
      });
      if (r2.ok) {
        const j2 = await r2.json();
        const cdn = j2?.data?.APP_DOMAIN_CDN_IMAGE || 'https://img.ophim.live';
        (j2?.data?.items || []).slice(0, 12).forEach((m, idx) => {
          const raw = m.thumb_url || m.poster_url || '';
          const poster = raw.startsWith('http') ? raw : `${cdn}/uploads/movies/${raw.replace(/^\/+/, '')}`;
          pushUnique({
            id: `cin_op_${m.slug || idx}`,
            slug: m.slug,
            title: m.name || 'Phim Chiếu Rạp',
            originName: m.origin_name || '',
            poster,
            year: m.year || 2026,
            duration: m.time || '120 phút',
            format: `${m.quality || '2D HD'} • ${m.lang || 'Vietsub'}`,
            rating: (8.7 + ((idx % 9) * 0.1)).toFixed(1),
            ageLimit: idx % 2 === 0 ? 'T13' : 'T16',
            source: 'OPhim Rạp',
            showtimes: ['09:45', '12:30', '15:15', '18:00', '20:45', '22:30']
          });
        });
      }
    } catch {}

    // Nguồn 3: NguonC (phim.nguonc.com) — Phim Đang Chiếu
    try {
      const r3 = await fetch('https://phim.nguonc.com/api/films/danh-sach/phim-dang-chieu?page=1', {
        signal: AbortSignal.timeout(8000)
      });
      if (r3.ok) {
        const j3 = await r3.json();
        (j3?.items || []).slice(0, 10).forEach((m, idx) => {
          pushUnique({
            id: `cin_nc_${m.slug || idx}`,
            slug: m.slug,
            title: m.name || 'Phim Đang Chiếu',
            originName: m.original_name || '',
            poster: m.thumb_url || m.poster_url || '',
            year: 2026,
            duration: m.time || '115 phút',
            format: `${m.quality || 'HD'} • ${m.language || 'Vietsub'}`,
            rating: (8.5 + ((idx % 9) * 0.1)).toFixed(1),
            ageLimit: 'T13',
            source: 'NguonC Rạp',
            showtimes: ['10:00', '13:45', '16:30', '19:15', '21:30']
          });
        });
      }
    } catch {}

    if (collected.length > 0) {
      cinemaMoviesCache = { ts: Date.now(), items: collected.slice(0, 32) };
    }
  }

  const movies = (cinemaMoviesCache.items.length > 0 ? cinemaMoviesCache.items : FALLBACK_CINEMA_MOVIES).map((m) => ({
    ...m,
    showtimes: m.showtimes || ['10:30', '13:15', '15:45', '18:20', '20:30', '22:15']
  }));

  res.json({
    movies,
    cinemas: VIETNAM_CINEMAS
  });
});

// ==================== GIỮ GHẾ 5 PHÚT & HẾT HẠN THANH TOÁN 5 PHÚT ====================
const CINEMA_HOLD_MS = 5 * 60 * 1000; // 5 phút giữ ghế & 5 phút thanh toán
const cinemaSeatHolds = new Map(); // key: `${showKey}|${seat}` -> { userId, expiresAt }

function makeShowKey(movieId, cinemaId, showDate, showtime) {
  return `${String(movieId || '')}|${String(cinemaId || '')}|${String(showDate || '')}|${String(showtime || '')}`;
}

function pruneExpiredCinemaState(db) {
  const now = Date.now();
  for (const [k, v] of cinemaSeatHolds.entries()) {
    if (now >= v.expiresAt) cinemaSeatHolds.delete(k);
  }
  let changed = false;
  for (const t of db.cinemaTickets || []) {
    if (t.status === 'pending' && t.expiresAt && now >= new Date(t.expiresAt).getTime()) {
      t.status = 'expired';
      changed = true;
    }
  }
  for (const tx of db.transactions || []) {
    if (tx.orderType === 'cinema_ticket' && tx.status === 'pending' && tx.expiresAt && now >= new Date(tx.expiresAt).getTime()) {
      tx.status = 'expired';
      changed = true;
    }
  }
  if (changed) saveDb();
}

app.get('/api/cinema/seats/status', (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  pruneExpiredCinemaState(db);
  const { movieId = '', cinemaId = '', showDate = '', showtime = '' } = req.query || {};
  const showKey = makeShowKey(movieId, cinemaId, showDate, showtime);
  const cinema = VIETNAM_CINEMAS.find((c) => c.id === cinemaId);
  const cinemaFull = cinema ? `${cinema.name} (${cinema.city})` : '';

  const bookedSeats = [];
  for (const t of db.cinemaTickets || []) {
    if (t.status !== 'confirmed' && t.status !== 'pending') continue;
    if (t.movieId === movieId && (t.cinemaId === cinemaId || t.cinema === cinemaFull) && t.showDate === showDate && t.showtime === showtime) {
      bookedSeats.push(...(t.seats || []));
    }
  }

  const heldSeats = [];
  const prefix = `${showKey}|`;
  for (const [k, v] of cinemaSeatHolds.entries()) {
    if (k.startsWith(prefix)) {
      heldSeats.push({ seat: k.slice(prefix.length), userId: v.userId, expiresAt: v.expiresAt });
    }
  }

  res.json({ bookedSeats: [...new Set(bookedSeats)], heldSeats, holdSeconds: 300 });
});

app.post('/api/cinema/seats/hold', requireAuth, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  pruneExpiredCinemaState(db);
  const { movieId = '', cinemaId = '', showDate = '', showtime = '', seats = [] } = req.body || {};
  const showKey = makeShowKey(movieId, cinemaId, showDate, showtime);
  const cleanSeats = [...new Set((seats || []).map((s) => String(s).trim().toUpperCase()).filter(Boolean))].slice(0, 8);
  const cinema = VIETNAM_CINEMAS.find((c) => c.id === cinemaId);
  const cinemaFull = cinema ? `${cinema.name} (${cinema.city})` : '';

  // Release previous holds by this user for this show
  const prefix = `${showKey}|`;
  for (const [k, v] of cinemaSeatHolds.entries()) {
    if (k.startsWith(prefix) && v.userId === req.user.id) {
      cinemaSeatHolds.delete(k);
    }
  }

  // Check if any requested seat is already booked or held by another user
  for (const seat of cleanSeats) {
    const alreadyBooked = (db.cinemaTickets || []).some(
      (t) =>
        (t.status === 'confirmed' || t.status === 'pending') &&
        t.movieId === movieId &&
        (t.cinemaId === cinemaId || t.cinema === cinemaFull) &&
        t.showDate === showDate &&
        t.showtime === showtime &&
        (t.seats || []).includes(seat)
    );
    if (alreadyBooked) {
      return res.status(409).json({ error: `Ghế ${seat} đã có người đặt rồi! Vui lòng chọn ghế khác.` });
    }
    const existingHold = cinemaSeatHolds.get(`${showKey}|${seat}`);
    if (existingHold && existingHold.userId !== req.user.id) {
      return res.status(409).json({ error: `Ghế ${seat} đang được người khác giữ (trong 5 phút). Vui lòng chọn ghế khác.` });
    }
  }

  const expiresAt = Date.now() + CINEMA_HOLD_MS;
  for (const seat of cleanSeats) {
    cinemaSeatHolds.set(`${showKey}|${seat}`, { userId: req.user.id, expiresAt });
  }

  res.json({ heldSeats: cleanSeats, expiresAt, holdSeconds: 300 });
});

app.post('/api/cinema/seats/release', requireAuth, (req, res) => {
  const { movieId = '', cinemaId = '', showDate = '', showtime = '' } = req.body || {};
  const prefix = `${makeShowKey(movieId, cinemaId, showDate, showtime)}|`;
  for (const [k, v] of cinemaSeatHolds.entries()) {
    if (k.startsWith(prefix) && v.userId === req.user.id) {
      cinemaSeatHolds.delete(k);
    }
  }
  res.json({ released: true });
});

app.get('/api/cinema/my-tickets', requireAuth, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  pruneExpiredCinemaState(db);
  const tickets = (db.cinemaTickets || []).filter((t) => t.userId === req.user.id);
  res.json({ tickets });
});

app.post('/api/cinema/book', requireAuth, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  pruneExpiredCinemaState(db);
  const {
    movieId = '',
    movieTitle = '',
    moviePoster = '',
    cinemaId = '',
    showDate = '',
    showtime = '20:30',
    seats = [],
    paymentMethod = 'qr'
  } = req.body || {};

  if (!movieTitle || !Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({ error: 'Vui lòng chọn phim và ít nhất 1 ghế ngồi!' });
  }

  const cinema = VIETNAM_CINEMAS.find((c) => c.id === cinemaId) || VIETNAM_CINEMAS[0];
  const finalDate = showDate || getVietnamDateKey();
  const cleanSeats = [...new Set(seats.map((s) => String(s).trim().toUpperCase()).filter(Boolean))].slice(0, 8);
  const showKey = makeShowKey(movieId, cinema.id, finalDate, showtime);
  const cinemaFull = `${cinema.name} (${cinema.city})`;

  // Double-check seats are still available & not held by someone else
  for (const seat of cleanSeats) {
    const taken = (db.cinemaTickets || []).some(
      (t) =>
        (t.status === 'confirmed' || t.status === 'pending') &&
        t.movieId === movieId &&
        (t.cinemaId === cinema.id || t.cinema === cinemaFull) &&
        t.showDate === finalDate &&
        t.showtime === showtime &&
        (t.seats || []).includes(seat)
    );
    if (taken) {
      return res.status(409).json({ error: `Ghế ${seat} vừa có người đặt! Vui lòng chọn ghế khác.` });
    }
    const hold = cinemaSeatHolds.get(`${showKey}|${seat}`);
    if (hold && hold.userId !== req.user.id) {
      return res.status(409).json({ error: `Ghế ${seat} đang được người khác giữ!` });
    }
  }

  const totalAmount = cleanSeats.reduce((sum, seat) => {
    const isVipSeat = /^[DE]/i.test(seat);
    return sum + (isVipSeat ? cinema.vipPrice : cinema.standardPrice);
  }, 0);

  const ticketId = `tkt_${Date.now()}_${crypto.randomInt(100, 999)}`;
  const orderCode = generateUniqueOrderCode(db);

  // Clear temporary holds since seats are now attached to the ticket order
  for (const seat of cleanSeats) {
    cinemaSeatHolds.delete(`${showKey}|${seat}`);
  }

  if (paymentMethod === 'wallet') {
    if ((req.user.balance || 0) < totalAmount) {
      return res.status(400).json({
        error: `Số dư ví (${(req.user.balance || 0).toLocaleString('vi-VN')}đ) không đủ để thanh toán ${totalAmount.toLocaleString('vi-VN')}đ. Hãy chọn "Quét Mã QR" hoặc nạp thêm ví!`
      });
    }
    req.user.balance -= totalAmount;
    const eTicketCode = `VE-${crypto.randomInt(100000, 999999)}`;
    const qrTicketUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(`TEMV-TICKET|${eTicketCode}|${movieTitle}|${cinemaFull}|${finalDate} ${showtime}|${cleanSeats.join(',')}`)}`;
    const ticket = {
      id: ticketId,
      orderCode,
      eTicketCode,
      qrTicketUrl,
      userId: req.user.id,
      username: req.user.username,
      displayName: req.user.displayName,
      movieId,
      movieTitle,
      moviePoster,
      cinemaId: cinema.id,
      cinema: cinemaFull,
      showDate: finalDate,
      showtime,
      seats: cleanSeats,
      totalAmount,
      paymentMethod: 'wallet',
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };
    db.cinemaTickets.unshift(ticket);
    db.transactions.unshift({
      id: `tx_${Date.now()}`,
      orderCode,
      orderType: 'cinema_ticket',
      ticketId,
      planName: `🎟️ Vé Rạp: ${movieTitle} (${cleanSeats.join(', ')})`,
      userId: req.user.id,
      username: req.user.username,
      amount: totalAmount,
      method: 'Ví TEMV',
      status: 'completed',
      createdAt: new Date().toISOString()
    });
    saveDb();
    return res.json({
      ticket,
      user: sanitizeUser(req.user),
      message: `🎟️ Đặt vé thành công! Mã vé điện tử: ${eTicketCode}`
    });
  }

  // Thanh toán qua QR chính chủ -> Hạn thanh toán 5 PHÚT, hết 5 phút tự hủy đơn & nhả ghế!
  const expiresAt = new Date(Date.now() + CINEMA_HOLD_MS).toISOString();
  const ticket = {
    id: ticketId,
    orderCode,
    eTicketCode: null,
    userId: req.user.id,
    username: req.user.username,
    displayName: req.user.displayName,
    movieId,
    movieTitle,
    moviePoster,
    cinemaId: cinema.id,
    cinema: cinemaFull,
    showDate: finalDate,
    showtime,
    seats: cleanSeats,
    totalAmount,
    paymentMethod: 'qr',
    status: 'pending',
    expiresAt,
    createdAt: new Date().toISOString()
  };
  db.cinemaTickets.unshift(ticket);

  const tx = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    orderCode,
    orderType: 'cinema_ticket',
    ticketId,
    planName: `🎟️ Vé Rạp: ${movieTitle} • ${cinema.name} (${cleanSeats.join(', ')})`,
    userId: req.user.id,
    username: req.user.username,
    displayName: req.user.displayName,
    type: 'cinema_ticket',
    amount: totalAmount,
    method: 'Quét Mã QR Đặt Vé Rạp (Hạn 5 Phút)',
    status: 'pending',
    expiresAt,
    customerMarkedPaid: false,
    userMarkedTransferred: false,
    createdAt: new Date().toISOString()
  };
  db.transactions.unshift(tx);
  saveDb();

  res.json({
    pending: true,
    ticket,
    order: tx,
    expiresAt,
    paymentTimeoutSeconds: 300,
    paymentConfig: getPublicPaymentConfig(db.paymentConfig || {}),
    message: `Đã giữ ghế ${cleanSeats.join(', ')} trong 5 phút! Quét QR chuyển ${totalAmount.toLocaleString('vi-VN')}đ với nội dung ${orderCode} trước khi hết giờ.`
  });
});

// ==================== THÔNG BÁO CHỮ CHẠY TRÊN MÀN HÌNH (MARQUEE) ====================
app.get('/api/marquee', (_req, res) => {
  const db = loadDb();
  ensureShopData(db);
  res.json({ marquee: db.marqueeConfig });
});

app.put('/api/admin/marquee', requireAdmin, (req, res) => {
  const db = loadDb();
  ensureShopData(db);
  const { enabled, text, speed, speedSeconds, theme } = req.body || {};
  const finalSpeed = Number(speedSeconds || speed);
  db.marqueeConfig = {
    enabled: enabled !== undefined ? Boolean(enabled) : db.marqueeConfig.enabled,
    text: text !== undefined ? String(text).trim() : db.marqueeConfig.text,
    speedSeconds: finalSpeed > 5 ? finalSpeed : db.marqueeConfig.speedSeconds || db.marqueeConfig.speed || 26,
    theme: theme || db.marqueeConfig.theme || 'gold'
  };
  saveDb();
  res.json({ marquee: db.marqueeConfig, message: 'Đã cập nhật thanh Thông Báo Chữ Chạy trên màn hình!' });
});

// ==================== SEO: ROBOTS.TXT & DYNAMIC SITEMAP.XML (ĐỂ WEB ĐƯỢC ĐỀ XUẤT) ====================
app.get('/robots.txt', (_req, res) => {
  const domain = (process.env.TEMV_PUBLIC_DOMAIN || 'https://temvtruyenhh3dvn.pages.dev').replace(/\/+$/, '');
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${domain}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (_req, res) => {
  const domain = (process.env.TEMV_PUBLIC_DOMAIN || 'https://temvtruyenhh3d.pages.dev').replace(/\/+$/, '');
  const db = loadDb();
  const urls = [
    `${domain}/`,
    `${domain}/stories`,
    `${domain}/movies`,
    `${domain}/phong-chung`,
    `${domain}/viet-truyen`,
    `${domain}/shop`,
    `${domain}/tu-luyen`,
    ...(db.stories || []).slice(0, 200).map((s) => `${domain}/stories/${encodeURIComponent(s.id)}`),
    ...(db.movies || []).slice(0, 200).map((m) => `${domain}/movies/${encodeURIComponent(m.id)}`)
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'temv-server',
    uptime: Math.round(process.uptime()),
    cloudDb: getCloudDbStatus(),
    time: new Date().toISOString()
  });
});

app.get('/api/admin/db/backup', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ ok: true, cloudDb: getCloudDbStatus(), data: db });
});

app.post('/api/admin/db/restore', requireAdmin, async (req, res) => {
  try {
    const payload = req.body?.data || req.body;
    await replaceDb(payload);
    res.json({ ok: true, message: '✅ Đã khôi phục dữ liệu và đồng bộ lên Cloud Database!' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== ALL-IN-ONE PRODUCTION HOSTING (CLIENT + ADMIN + API ON SINGLE DOMAIN) ====================
const CLIENT_DIST_DIR = path.join(__dirname, '../client/dist');
const ADMIN_DIST_DIR = path.join(__dirname, '../admin/dist');

if (fs.existsSync(ADMIN_DIST_DIR)) {
  app.use('/admin', express.static(ADMIN_DIST_DIR));
  app.get(/^\/admin(?:\/.*)?$/, (_req, res) => {
    res.sendFile(path.join(ADMIN_DIST_DIR, 'index.html'));
  });
}

if (fs.existsSync(CLIENT_DIST_DIR)) {
  app.use(express.static(CLIENT_DIST_DIR));
  app.get(/^(?!\/(?:api|uploads|admin)(?:\/|$)).*$/, (_req, res) => {
    res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  loadDb();
  console.log(`⚡ Tiên Giới Các Server đang chạy tại http://localhost:${PORT}`);
  initCloudDb()
    .then(() => {
      console.log('☁️ Cloud DB đồng bộ hoàn tất sau khi mở cổng.');
    })
    .catch((err) => console.error('Cloud DB startup error:', err));
});
