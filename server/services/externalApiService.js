// Live Multi-Source Vietnamese Story APIs (1. MangaDex VI Comics, 2. MeTruyenChu VN Novels, 3. Wattpad VI Novels)
// & 3D Donghua Movie APIs (KKPhim / OPhim / NguonC)

const MANGADEX_BASE = 'https://api.mangadex.org';
const TRUYENQQ_BASE = 'https://truyenqqko.com';
const METRUYEN_BASE = 'https://metruyenchu.com.vn';
const WATTPAD_API_BASE = 'https://api.wattpad.com';
const KKPHIM_BASE = 'https://phimapi.com';
const OPHIM_BASE = 'https://ophim1.com';
const NGUONC_BASE = 'https://phim.nguonc.com/api';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MANGADEX_UA = 'TEMV-Platform/2.0 (Vietnamese Story & Donghua Portal)';

const DEFAULT_HEADERS = {
  Accept: 'application/json',
  'User-Agent': BROWSER_UA
};

const MD_TAG_MAP = {
  'tu-tien': 'acc803a4-c95a-4c22-86fc-eb6b582d82a2', // Wuxia / Tiên Hiệp
  'vo-thuat': '799c202e-7daa-44eb-9cf7-8a3c0441531e', // Martial Arts
  'co-trang': '33771934-028e-4cb3-8744-691e866a923e', // Historical / Cổ Trang
  'huyen-huyen': 'cdc58593-87dd-415e-bbc0-2ec27bf404cc', // Fantasy / Huyền Huyễn
  'chuyen-sinh': '0bc90acb-ccc1-44ca-a34a-b9f3a73259d0', // Reincarnation / Chuyển Sinh
  'xuyen-khong': 'ace04997-f6bd-436e-b261-779182193d3d', // Isekai
  action: '391b0423-d847-456f-aff0-8b0cfc03066b' // Action
};

const VI_GENRE_LABELS = {
  Wuxia: 'Tiên Hiệp / Võ Hiệp',
  'Martial Arts': 'Tu Luyện / Võ Thuật',
  Historical: 'Cổ Trang',
  Fantasy: 'Huyền Huyễn',
  Reincarnation: 'Chuyển Sinh',
  Isekai: 'Xuyên Không',
  Action: 'Hành Động',
  Adventure: 'Phiêu Lưu',
  Romance: 'Ngôn Tình',
  Comedy: 'Hài Hước',
  Drama: 'Kịch Tính',
  Supernatural: 'Linh Dị'
};

const dns = require('dns');
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

// 10-minute in-memory cache for chapter pages, novel chapter text & 3-minute browse list cache
const chapterPageCache = new Map();
const chapterTextCache = new Map();
const browseCache = new Map();

function decodeEntities(text = '') {
  return String(text || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return _m;
      }
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return _m;
      }
    });
}

function stripHtml(html = '') {
  return decodeEntities(
    String(html || '')
      .replace(/<(script|style|noscript|iframe)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractBalancedDiv(html, openTagRegex) {
  const str = String(html || '');
  const match = openTagRegex.exec(str);
  if (!match) return '';
  const startContent = match.index + match[0].length;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = startContent;
  let depth = 1;
  let m;
  while ((m = tagRe.exec(str)) !== null) {
    if (m[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return str.slice(startContent, m.index);
      }
    } else if (!m[0].endsWith('/>')) {
      depth += 1;
    }
  }
  return str.slice(startContent);
}

function wrapImageProxy(rawUrl, referer = '') {
  if (!rawUrl) return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80';
  if (rawUrl.startsWith('/api/external/image-proxy') || rawUrl.startsWith('/uploads/')) return rawUrl;
  const refParam = referer ? `&referer=${encodeURIComponent(referer)}` : '';
  return `/api/external/image-proxy?url=${encodeURIComponent(rawUrl)}${refParam}`;
}

async function fetchJson(url, timeoutMs = 15000, extraHeaders = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const isMangaDex = /mangadex\.org/i.test(url);
  try {
    const res = await fetch(url, {
      headers: {
        ...DEFAULT_HEADERS,
        ...(isMangaDex ? { 'User-Agent': MANGADEX_UA } : {}),
        ...extraHeaders
      },
      signal: controller.signal
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} khi gọi ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs = 22000, extraHeaders = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let originRef = '';
    try {
      originRef = `${new URL(url).origin}/`;
    } catch {}
    const res = await fetch(url, {
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
        'User-Agent': BROWSER_UA,
        ...(originRef ? { Referer: originRef } : {}),
        ...extraHeaders
      },
      redirect: 'follow',
      signal: controller.signal
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} khi tải ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// ==================== NGUỒN 1: VIETNAMESE COMIC API (MANGADEX VI) ====================

function extractViTitle(attrs = {}) {
  const alt = attrs.altTitles || [];
  const viAlt = alt.find((t) => t.vi)?.vi;
  if (viAlt) return viAlt;
  if (attrs.title?.vi) return attrs.title.vi;
  if (attrs.title?.en) return attrs.title.en;
  const firstMain = Object.values(attrs.title || {})[0];
  if (firstMain) return firstMain;
  const enAlt = alt.find((t) => t.en)?.en;
  return enAlt || 'Truyện Tranh Tiếng Việt';
}

function extractViDescription(attrs = {}) {
  const desc = attrs.description || {};
  return stripHtml(desc.vi || desc.en || Object.values(desc)[0] || '');
}

function extractMdCover(manga, proxyBase = '') {
  const cov = (manga.relationships || []).find((r) => r.type === 'cover_art');
  const fileName = cov?.attributes?.fileName;
  if (!fileName) {
    return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80';
  }
  const rawUrl = `https://uploads.mangadex.org/covers/${manga.id}/${fileName}.512.jpg`;
  return `${proxyBase}/api/external/image-proxy?url=${encodeURIComponent(rawUrl)}`;
}

function extractMdGenres(attrs = {}, origLang = '') {
  const list = [];
  if (origLang === 'zh' || origLang === 'zh-hk') list.push('Manhua');
  else if (origLang === 'ko') list.push('Manhwa');
  else if (origLang === 'ja') list.push('Manga');

  for (const tag of attrs.tags || []) {
    const enName = tag?.attributes?.name?.en;
    if (enName && VI_GENRE_LABELS[enName]) {
      list.push(VI_GENRE_LABELS[enName]);
    }
  }
  return list.length > 0 ? [...new Set(list)].slice(0, 4) : ['Truyện Tranh'];
}

function normalizeMdPreview(manga, idx = 0) {
  const attrs = manga.attributes || {};
  const lastCh = attrs.lastChapter ? `Chap ${attrs.lastChapter}` : 'Đang cập nhật';
  const authorRel = (manga.relationships || []).find((r) => r.type === 'author');
  const authorName = authorRel?.attributes?.name || 'Nhiều tác giả';
  const title = extractViTitle(attrs);
  const desc =
    extractViDescription(attrs) ||
    `Khám phá bộ truyện "${title}" bản dịch Tiếng Việt chất lượng cao trên hệ thống TEMV.`;
  const seedNum = manga.id
    .slice(0, 6)
    .split('')
    .reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const views = Math.max(12500, (320 - idx * 17) * 1000 + seedNum * 43);

  return {
    externalId: manga.id,
    slug: manga.id,
    provider: 'mangadex_vi',
    type: 'comic',
    title,
    author: authorName,
    description: desc,
    cover: extractMdCover(manga),
    status: attrs.status === 'completed' ? 'Hoàn Thành' : 'Đang Ra',
    genres: extractMdGenres(attrs, attrs.originalLanguage),
    latestChapter: lastCh,
    rating: (4.7 + (seedNum % 3) * 0.1).toFixed(1),
    views,
    updatedAt: attrs.updatedAt || null
  };
}

async function queryMangaDex({ page = 1, limit = 24, keyword = '', categorySlug = '', listType = '' } = {}) {
  const offset = Math.max(0, (Number(page) - 1) * limit);
  const qs = new URLSearchParams();
  qs.append('limit', String(limit));
  qs.append('offset', String(offset));
  qs.append('availableTranslatedLanguage[]', 'vi');
  qs.append('includes[]', 'cover_art');
  qs.append('includes[]', 'author');
  qs.append('contentRating[]', 'safe');
  qs.append('contentRating[]', 'suggestive');

  if (keyword && keyword.trim()) {
    qs.append('title', keyword.trim());
    qs.append('order[relevance]', 'desc');
  } else if (listType === 'top') {
    qs.append('order[followedCount]', 'desc');
  } else if (listType === 'hoan-thanh') {
    qs.append('status[]', 'completed');
    qs.append('order[followedCount]', 'desc');
  } else if (categorySlug === 'manhua') {
    qs.append('originalLanguage[]', 'zh');
    qs.append('originalLanguage[]', 'zh-hk');
    qs.append('order[followedCount]', 'desc');
  } else if (categorySlug && MD_TAG_MAP[categorySlug]) {
    qs.append('includedTags[]', MD_TAG_MAP[categorySlug]);
    qs.append('order[followedCount]', 'desc');
  } else {
    qs.append('order[latestUploadedChapter]', 'desc');
  }

  const json = await fetchJson(`${MANGADEX_BASE}/manga?${qs.toString()}`);
  const items = (json?.data || []).map((m, idx) => normalizeMdPreview(m, idx));
  return {
    items,
    pagination: {
      currentPage: Number(page),
      totalItems: json?.total || items.length
    }
  };
}

async function otruyenGetHome(page = 1) {
  return queryMangaDex({ page });
}

async function otruyenGetList(type = 'truyen-moi', page = 1) {
  return queryMangaDex({ page, listType: type });
}

async function otruyenGetCategories() {
  return [
    { slug: 'manhua', name: 'Manhua Trung Quốc' },
    { slug: 'tu-tien', name: 'Tiên Hiệp / Võ Hiệp' },
    { slug: 'co-trang', name: 'Cổ Trang' },
    { slug: 'huyen-huyen', name: 'Huyền Huyễn' },
    { slug: 'chuyen-sinh', name: 'Chuyển Sinh' },
    { slug: 'action', name: 'Hành Động' }
  ];
}

async function otruyenGetByCategory(slug, page = 1) {
  return queryMangaDex({ page, categorySlug: slug });
}

async function otruyenSearch(keyword, page = 1) {
  return queryMangaDex({ page, keyword });
}

async function normalizeComicImportReference(reference) {
  const raw = String(reference || '').trim();
  if (!raw) return '';

  const uuidMatch = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  if (!uuidMatch) return raw;

  let pathname = '';
  try {
    pathname = new URL(raw).pathname;
  } catch {
    pathname = '';
  }

  if (/\/chapter\//i.test(pathname)) {
    try {
      const chapter = await fetchJson(`${MANGADEX_BASE}/chapter/${uuidMatch[0]}?includes[]=manga`);
      const mangaRelationship = (chapter?.data?.relationships || []).find((r) => r.type === 'manga');
      if (mangaRelationship?.id) return mangaRelationship.id;
    } catch {
      // Keep UUID fallback
    }
  }

  return uuidMatch[0];
}

async function otruyenGetDetail(slugOrUrl) {
  let id = String(slugOrUrl || '').trim();
  const uuidMatch = id.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  if (uuidMatch) {
    id = uuidMatch[0];
  } else {
    const searchRes = await fetchJson(
      `${MANGADEX_BASE}/manga?title=${encodeURIComponent(id.replace(/-/g, ' '))}&availableTranslatedLanguage[]=vi&includes[]=cover_art&includes[]=author&limit=1`
    );
    if (!searchRes?.data?.length) {
      throw new Error(`Không tìm thấy bộ truyện "${slugOrUrl}" có bản dịch Tiếng Việt!`);
    }
    id = searchRes.data[0].id;
  }

  const mangaRes = await fetchJson(
    `${MANGADEX_BASE}/manga/${id}?includes[]=cover_art&includes[]=author`
  );
  const manga = mangaRes?.data;
  if (!manga) throw new Error('Không tìm thấy thông tin truyện!');

  const feedRes = await fetchJson(
    `${MANGADEX_BASE}/manga/${id}/feed?translatedLanguage[]=vi&order[chapter]=asc&limit=500&contentRating[]=safe&contentRating[]=suggestive`
  );

  let rawChapters = feedRes?.data || [];
  if (rawChapters.length === 0) {
    const enFeed = await fetchJson(
      `${MANGADEX_BASE}/manga/${id}/feed?translatedLanguage[]=en&order[chapter]=asc&limit=300`
    );
    rawChapters = enFeed?.data || [];
  }

  return { item: manga, rawChapters };
}

async function otruyenFetchChapterPages(chapterApiOrMdId) {
  const cached = chapterPageCache.get(chapterApiOrMdId);
  if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
    return cached.pages;
  }

  const mdId = String(chapterApiOrMdId).replace(/^md_chap:/, '');
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mdId);

  if (isUuid) {
    const atHome = await fetchJson(`${MANGADEX_BASE}/at-home/server/${mdId}`);
    const baseUrl = (atHome?.baseUrl || 'https://uploads.mangadex.org').replace(/\/$/, '');
    const hash = atHome?.chapter?.hash;
    const files =
      atHome?.chapter?.dataSaver?.length > 0
        ? { folder: 'data-saver', list: atHome.chapter.dataSaver }
        : { folder: 'data', list: atHome?.chapter?.data || [] };

    if (!hash || !files.list.length) {
      throw new Error('Chương này hiện chưa có trang ảnh trên máy chủ.');
    }

    const pages = files.list.map((f) => `${baseUrl}/${files.folder}/${hash}/${f}`);
    chapterPageCache.set(chapterApiOrMdId, { ts: Date.now(), pages });
    return pages;
  }

  const json = await fetchJson(chapterApiOrMdId);
  const domain = (json?.data?.domain_cdn || 'https://sv1.otruyencdn.com').replace(/\/$/, '');
  const item = json?.data?.item;
  const chapterPath = String(item?.chapter_path || '').replace(/^\/+|\/+$/g, '');
  return (item?.chapter_image || []).map((img) => `${domain}/${chapterPath}/${img.image_file}`);
}

function mapOTruyenToStory(detailObj, _unusedCdn, { vipLastCount = 0, vipEarlyHours = 48 } = {}) {
  const manga = detailObj.item || detailObj;
  const rawChapters = detailObj.rawChapters || [];
  const attrs = manga.attributes || {};

  const byChapNum = new Map();
  rawChapters.forEach((ch, idx) => {
    const chAttr = ch.attributes || {};
    if (chAttr.externalUrl) return;
    const chapKey = chAttr.chapter ? String(chAttr.chapter) : String(idx + 1);
    if (!byChapNum.has(chapKey) || (chAttr.pages || 0) > (byChapNum.get(chapKey).attributes?.pages || 0)) {
      byChapNum.set(chapKey, ch);
    }
  });

  const sorted = [...byChapNum.entries()].sort(
    (a, b) => (parseFloat(a[0]) || 0) - (parseFloat(b[0]) || 0)
  );

  const total = sorted.length;
  const lockStartIdx = vipLastCount > 0 ? Math.max(0, total - Number(vipLastCount)) : total + 1;
  const futureRelease = new Date(Date.now() + Number(vipEarlyHours || 48) * 3600 * 1000).toISOString();
  const pastRelease = new Date(Date.now() - 3600 * 1000).toISOString();

  const chapters = sorted.map(([chapStr, ch], idx) => {
    const chAttr = ch.attributes || {};
    const numVal = Number.isFinite(Number(chapStr)) ? Number(chapStr) : idx + 1;
    const isVip = idx >= lockStartIdx;
    const extraTitle = chAttr.title ? `: ${chAttr.title}` : '';
    return {
      id: `md_${manga.id}_c_${ch.id}`,
      number: numVal,
      title: `Chap ${chapStr}${extraTitle}`,
      content: '',
      pages: [],
      dynamicPages: true,
      chapterApiUrl: `md_chap:${ch.id}`,
      isVipEarly: isVip,
      releaseAt: isVip ? futureRelease : pastRelease
    };
  });

  const authorRel = (manga.relationships || []).find((r) => r.type === 'author');
  const authorName = authorRel?.attributes?.name || 'Đang cập nhật';
  const title = extractViTitle(attrs);

  return {
    id: `story_md_${manga.id}`,
    externalSource: 'mangadex_vi',
    externalSlug: manga.id,
    type: 'comic',
    title,
    author: authorName,
    cover: extractMdCover(manga),
    genres: extractMdGenres(attrs, attrs.originalLanguage),
    description:
      extractViDescription(attrs) ||
      `Bộ truyện tranh "${title}" bản dịch Tiếng Việt sắc nét.`,
    status: attrs.status === 'completed' ? 'Hoàn Thành' : 'Đang Ra',
    views: 1500 + Math.floor(Math.random() * 9000),
    rating: 4.9,
    isFeatured: true,
    chapters
  };
}

// ==================== NGUỒN 2: MÊ TRUYỆN CHỮ VN API (METRUYENCHU.COM.VN - TRUYỆN CHỮ TIÊN HIỆP) ====================

const METRUYEN_CAT_PATHS = {
  'tu-tien': '/the-loai/tien-hiep',
  'tien-hiep': '/the-loai/tien-hiep',
  'huyen-huyen': '/the-loai/huyen-huyen',
  action: '/the-loai/kiem-hiep',
  'co-trang': '/the-loai/da-su',
  'chuyen-sinh': '/the-loai/ky-ao',
  manhua: '/the-loai/dong-nhan'
};

function parseMeTruyenListHtml(html) {
  const items = [];
  const blocks = String(html || '').split(/<div\s+class=["']item["']\s*>/i).slice(1);
  for (let idx = 0; idx < blocks.length; idx++) {
    const block = blocks[idx].split(/<\/div>/i)[0] || blocks[idx].slice(0, 1500);
    const titleMatch = block.match(/<h3>[\s\S]*?<a[^>]+href=["']\/([^"'/?#]+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!titleMatch) continue;
    const slug = titleMatch[1].trim();
    const title = stripHtml(titleMatch[2]);
    if (!slug || !title) continue;

    const imgMatch = block.match(/<img[^>]+src=["']([^"']+)["']/i);
    const rawCover = imgMatch
      ? imgMatch[1].startsWith('http')
        ? imgMatch[1]
        : `${METRUYEN_BASE}/${imgMatch[1].replace(/^\/+/, '')}`
      : '';

    const authorMatch = block.match(/Tác giả\s*:\s*<\/span>\s*<a[^>]*>([\s\S]*?)<\/a>/i);
    const author = authorMatch ? stripHtml(authorMatch[1]) : 'Tác giả Tiên Hiệp';

    const genreMatches = [...block.matchAll(/href=['"]\/the-loai\/[^'"]+['"][^>]*>([\s\S]*?)<\/a>/gi)]
      .map((m) => stripHtml(m[1]))
      .filter(Boolean);

    const chapCountMatch = block.match(/Số chương\s*:\s*<\/span>\s*([\d.,]+)/i);
    const chapCount = chapCountMatch ? chapCountMatch[1].replace(/\./g, '') : '';

    const viewsMatch = block.match(/Lượt xem\s*:\s*<\/span>\s*([\d.,]+)/i);
    const views = viewsMatch ? Number(viewsMatch[1].replace(/[.,]/g, '')) || 15000 : 18000 - idx * 350;

    items.push({
      externalId: slug,
      slug,
      provider: 'metruyen_vi',
      type: 'novel',
      title,
      author,
      description: `Truyện chữ "${title}" của tác giả ${author} thuộc thể loại ${genreMatches.join(', ') || 'Tiên Hiệp, Huyền Huyễn'}.`,
      cover: wrapImageProxy(rawCover, `${METRUYEN_BASE}/`),
      status: 'Đang Ra',
      genres: genreMatches.length ? ['Truyện Chữ', ...genreMatches].slice(0, 4) : ['Truyện Chữ', 'Tiên Hiệp'],
      latestChapter: chapCount ? `${chapCount} chương` : 'Đang cập nhật',
      rating: '4.9',
      views
    });
  }
  return items;
}

async function queryMeTruyen({ page = 1, keyword = '', categorySlug = '', listType = '' } = {}) {
  const pageNum = Math.max(1, Number(page) || 1);
  let url;
  if (keyword && keyword.trim()) {
    url = `${METRUYEN_BASE}/search?q=${encodeURIComponent(keyword.trim())}&page=${pageNum}`;
  } else if (listType === 'hoan-thanh') {
    url = `${METRUYEN_BASE}/danh-sach/truyen-full?page=${pageNum}`;
  } else if (listType === 'top') {
    url = `${METRUYEN_BASE}/danh-sach/truyen-tien-hiep-hay?page=${pageNum}`;
  } else if (categorySlug && METRUYEN_CAT_PATHS[categorySlug]) {
    url = `${METRUYEN_BASE}${METRUYEN_CAT_PATHS[categorySlug]}?page=${pageNum}`;
  } else {
    url = `${METRUYEN_BASE}/the-loai/tien-hiep?page=${pageNum}`;
  }

  const html = await fetchText(url);
  const items = parseMeTruyenListHtml(html);
  return {
    items,
    pagination: {
      currentPage: pageNum,
      totalItems: items.length >= 15 ? pageNum * 24 + 120 : items.length
    }
  };
}

function normalizeMeTruyenSlug(slugOrUrl) {
  let raw = String(slugOrUrl || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const parts = parsed.pathname.split('/').filter(Boolean);
      // If user pasted a chapter link /<story-slug>/chuong-1-..., take parts[0]
      if (parts.length >= 1) raw = parts[0];
    } catch {}
  }
  return raw.replace(/^\/+|\/+$/g, '').replace(/\.html?$/i, '');
}

async function meTruyenGetDetail(slugOrUrl) {
  const slug = normalizeMeTruyenSlug(slugOrUrl);
  if (!slug) throw new Error('Thiếu mã truyện Mê Truyện Chữ!');
  const storyUrl = `${METRUYEN_BASE}/${slug}`;
  const html = await fetchText(storyUrl);

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const ogTitle = (html.match(/property=["']og:title["'][^>]+content=["']([^"']+)/i) || [])[1];
  const title = stripHtml(h1Match ? h1Match[1] : ogTitle || slug)
    .replace(/\s*-\s*Đọc Truyện.*$/i, '')
    .trim();

  const ogImg = (html.match(/property=["']og:image["'][^>]+content=["']([^"']+)/i) || [])[1] || '';
  const rawCover = ogImg
    ? ogImg.startsWith('http')
      ? ogImg
      : `${METRUYEN_BASE}/${ogImg.replace(/^\/+/, '')}`
    : '';

  const authorMatch = html.match(/href=["']\/tac-gia\/[^"']+["'][^>]*>([\s\S]*?)<\/a>/i);
  const author = authorMatch ? stripHtml(authorMatch[1]) : 'Tác giả Tiên Hiệp';

  const genres = [...html.matchAll(/href=['"]\/the-loai\/[^'"]+['"][^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => stripHtml(m[1]))
    .filter(Boolean);
  const uniqueGenres = [...new Set(['Truyện Chữ', ...genres])].slice(0, 5);

  const descBlock =
    extractBalancedDiv(html, /<div[^>]+class=["'][^"']*(?:book-desc|gioi-thieu|desc-text|mota|summary)[^"']*["'][^>]*>/i) ||
    (html.match(/name=["']description["'][^>]+content=["']([^"']+)/i) || [])[1] ||
    '';
  const description = stripHtml(descBlock) || `Đọc truyện chữ "${title}" của tác giả ${author}.`;

  // Extract chapter list from #chapter-list (and page 2 if available for rich catalog)
  const extractChapsFromHtml = (pageHtml) => {
    const listSection =
      extractBalancedDiv(pageHtml, /<div[^>]+id=["']chapter-list["'][^>]*>/i) || pageHtml;
    const regex = new RegExp(
      `<a[^>]+href=['"]((?:https?:\\/\\/metruyenchu\\.com\\.vn)?\\/${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\/chuong-[^'"]+)['"][^>]*>([\\s\\S]*?)<\\/a>`,
      'gi'
    );
    const found = [];
    let m;
    while ((m = regex.exec(listSection)) !== null) {
      const href = m[1].startsWith('http') ? m[1] : `${METRUYEN_BASE}${m[1]}`;
      const label = stripHtml(m[2]);
      if (!label || /chương cuối|đọc tiếp/i.test(label) || /chuong-tiep/i.test(href)) continue;
      const numMatch = `${label} ${href}`.match(/chuong-(\d+(?:\.\d+)?)|chương\s*(\d+(?:\.\d+)?)/i);
      const num = numMatch ? Number(numMatch[1] || numMatch[2]) : found.length + 1;
      found.push({ href, title: label, number: num });
    }
    return found;
  };

  const byHref = new Map();
  for (const ch of extractChapsFromHtml(html)) {
    if (!byHref.has(ch.href)) byHref.set(ch.href, ch);
  }

  // If page 2 exists in pagination, grab page 2 in parallel so readers get 100+ chapters immediately
  if (html.includes(`?page=2`) && byHref.size >= 40) {
    try {
      const page2Html = await fetchText(`${storyUrl}?page=2`, 8000);
      for (const ch of extractChapsFromHtml(page2Html)) {
        if (!byHref.has(ch.href)) byHref.set(ch.href, ch);
      }
    } catch {}
  }

  const rawChapters = [...byHref.values()].sort((a, b) => a.number - b.number);
  return {
    slug,
    title,
    author,
    cover: wrapImageProxy(rawCover, `${METRUYEN_BASE}/`),
    genres: uniqueGenres,
    description,
    sourceUrl: storyUrl,
    rawChapters
  };
}

function extractNovelChapterTextFromHtml(html) {
  const candidates = [
    /<div[^>]+class=["'][^"']*\btruyen\b[^"']*["'][^>]*>/i,
    /<div[^>]+id=["']chapter-c["'][^>]*>/i,
    /<div[^>]+class=["'][^"']*\bchapter-c\b[^"']*["'][^>]*>/i,
    /<div[^>]+id=["']js-truyencv-content["'][^>]*>/i,
    /<div[^>]+class=["'][^"']*\bchapter-content\b[^"']*["'][^>]*>/i,
    /<div[^>]+class=["'][^"']*\bbox-chap\b[^"']*["'][^>]*>/i,
    /<div[^>]+id=["']content["'][^>]*>/i
  ];
  for (const openRe of candidates) {
    const inner = extractBalancedDiv(html, openRe);
    if (inner) {
      const cleanedInner = inner.replace(/<div[^>]+class=["'][^"']*(?:ads|banner|ichapter|chapter_control)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '');
      const text = stripHtml(cleanedInner);
      if (text.length >= 120) return text;
    }
  }
  // Fallback: join all <p> tags with substantial text
  const paragraphs = [...String(html || '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => stripHtml(m[1]))
    .filter((t) => t.length > 25);
  if (paragraphs.join('\n\n').length >= 150) {
    return paragraphs.join('\n\n');
  }
  return '';
}

function mapMeTruyenToStory(detail, { vipLastCount = 0, vipEarlyHours = 48 } = {}) {
  const rawChapters = detail.rawChapters || [];
  const total = rawChapters.length;
  const lockStartIdx = vipLastCount > 0 ? Math.max(0, total - Number(vipLastCount)) : total + 1;
  const futureRelease = new Date(Date.now() + Number(vipEarlyHours || 48) * 3600 * 1000).toISOString();
  const pastRelease = new Date(Date.now() - 3600 * 1000).toISOString();

  const chapters = rawChapters.map((ch, idx) => {
    const isVip = idx >= lockStartIdx;
    const numVal = Number.isFinite(ch.number) ? ch.number : idx + 1;
    return {
      id: `mtc_${detail.slug}_c_${numVal}_${idx}`,
      number: numVal,
      title: ch.title || `Chương ${numVal}`,
      content: '',
      pages: [],
      dynamicContent: true,
      chapterApiUrl: `mtc_chap:${ch.href}`,
      isVipEarly: isVip,
      releaseAt: isVip ? futureRelease : pastRelease
    };
  });

  return {
    id: `story_mtc_${detail.slug}`,
    externalSource: 'metruyen_vi',
    externalSlug: detail.slug,
    sourceUrl: detail.sourceUrl,
    type: 'novel',
    title: detail.title,
    author: detail.author,
    cover: detail.cover,
    genres: detail.genres,
    description: detail.description,
    status: 'Đang Ra',
    views: 4200 + Math.floor(Math.random() * 15000),
    rating: 4.9,
    isFeatured: true,
    chapters
  };
}

// ==================== NGUỒN 3: WATTPAD TIẾNG VIỆT JSON API (WATTPAD_VI - TRUYỆN CHỮ) ====================

const WATTPAD_CAT_QUERIES = {
  'tu-tien': 'tu tiên tiên hiệp',
  'huyen-huyen': 'huyền huyễn dị giới',
  'co-trang': 'cổ trang xuyên không',
  'chuyen-sinh': 'trọng sinh hệ thống',
  manhua: 'đồng nhân tu tiên',
  action: 'kiếm hiệp võ hiệp'
};

async function queryWattpadVi({ page = 1, limit = 18, keyword = '', categorySlug = '', listType = '' } = {}) {
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 18));
  const offset = Math.max(0, (Number(page) - 1) * safeLimit);
  let searchTerm = 'tiên hiệp tu tiên';
  if (keyword && keyword.trim()) {
    searchTerm = keyword.trim();
  } else if (listType === 'hoan-thanh') {
    searchTerm = 'tiên hiệp hoàn full';
  } else if (listType === 'top') {
    searchTerm = 'tu tiên hay nhất';
  } else if (categorySlug && WATTPAD_CAT_QUERIES[categorySlug]) {
    searchTerm = WATTPAD_CAT_QUERIES[categorySlug];
  }

  const qs = new URLSearchParams({
    query: searchTerm,
    language: '19', // 19 = Tiếng Việt trên Wattpad API
    limit: String(safeLimit),
    offset: String(offset)
  });
  if (listType === 'hoan-thanh') {
    qs.set('filter', 'complete');
  }

  const fieldsLiteral = 'stories(id,title,description,cover,completed,readCount,numParts,user(name),tags),total';
  const json = await fetchJson(`${WATTPAD_API_BASE}/v4/search/stories?${qs.toString()}&fields=${fieldsLiteral}`);
  const items = (json?.stories || []).map((st) => ({
    externalId: String(st.id),
    slug: String(st.id),
    provider: 'wattpad_vi',
    type: 'novel',
    title: decodeEntities(st.title || 'Truyện Chữ Tiếng Việt'),
    author: st.user?.name || 'Tác giả Việt',
    description:
      stripHtml(st.description || '') ||
      `Bộ truyện chữ Tiếng Việt "${st.title}" (${st.numParts || 1} chương) trên kho Wattpad Việt Nam.`,
    cover: st.cover ? wrapImageProxy(st.cover, 'https://www.wattpad.com/') : '',
    status: st.completed ? 'Hoàn Thành' : 'Đang Ra',
    genres: ['Truyện Chữ', ...(st.tags || []).slice(0, 3)],
    latestChapter: `${st.numParts || 1} chương`,
    rating: '4.8',
    views: Number(st.readCount) || 8500
  }));

  return {
    items,
    pagination: {
      currentPage: Number(page),
      totalItems: Number(json?.total) || items.length
    }
  };
}

async function wattpadGetDetail(slugOrUrl) {
  let id = String(slugOrUrl || '').trim();
  const storyUrlMatch = id.match(/wattpad\.com\/story\/(\d+)/i) || id.match(/^(\d+)$/);
  if (storyUrlMatch) {
    id = storyUrlMatch[1];
  } else {
    const searchRes = await queryWattpadVi({ page: 1, limit: 1, keyword: id.replace(/-/g, ' ') });
    if (!searchRes.items.length) {
      throw new Error(`Không tìm thấy truyện "${slugOrUrl}" trên Wattpad Tiếng Việt!`);
    }
    id = searchRes.items[0].slug;
  }

  const detail = await fetchJson(
    `${WATTPAD_API_BASE}/api/v3/stories/${encodeURIComponent(id)}?fields=id,title,description,cover,completed,readCount,user(name),tags,parts(id,title,wordCount)`
  );
  if (!detail?.id) throw new Error('Không lấy được chi tiết truyện từ Wattpad API!');
  return detail;
}

function mapWattpadToStory(detail, { vipLastCount = 0, vipEarlyHours = 48 } = {}) {
  const parts = Array.isArray(detail.parts) ? detail.parts : [];
  const total = parts.length;
  const lockStartIdx = vipLastCount > 0 ? Math.max(0, total - Number(vipLastCount)) : total + 1;
  const futureRelease = new Date(Date.now() + Number(vipEarlyHours || 48) * 3600 * 1000).toISOString();
  const pastRelease = new Date(Date.now() - 3600 * 1000).toISOString();

  const chapters = parts.map((part, idx) => {
    const isVip = idx >= lockStartIdx;
    const numVal = idx + 1;
    const rawTitle = decodeEntities(part.title || `Chương ${numVal}`);
    return {
      id: `wp_${detail.id}_c_${part.id}`,
      number: numVal,
      title: /^chương\s+\d+/i.test(rawTitle) ? rawTitle : `Chương ${numVal}: ${rawTitle}`,
      content: '',
      pages: [],
      dynamicContent: true,
      chapterApiUrl: `wp_chap:${part.id}`,
      isVipEarly: isVip,
      releaseAt: isVip ? futureRelease : pastRelease
    };
  });

  return {
    id: `story_wp_${detail.id}`,
    externalSource: 'wattpad_vi',
    externalSlug: String(detail.id),
    sourceUrl: `https://www.wattpad.com/story/${detail.id}`,
    type: 'novel',
    title: decodeEntities(detail.title || 'Truyện Chữ Wattpad'),
    author: detail.user?.name || 'Tác giả Việt',
    cover: detail.cover ? wrapImageProxy(detail.cover, 'https://www.wattpad.com/') : '',
    genres: ['Truyện Chữ', ...(detail.tags || []).slice(0, 4)],
    description:
      stripHtml(detail.description || '') ||
      `Bộ truyện chữ "${detail.title}" được đồng bộ từ Wattpad Tiếng Việt.`,
    status: detail.completed ? 'Hoàn Thành' : 'Đang Ra',
    views: Number(detail.readCount) || 6800,
    rating: 4.8,
    isFeatured: true,
    chapters
  };
}

// ==================== NGUỒN 4: TRUYENQQ TIẾNG VIỆT COMIC API (TRUYENQQ_VI + DỰ PHÒNG MANGADEX) ====================

const TRUYENQQ_CAT_PATHS = {
  manhua: '/the-loai/manhua-35',
  'tu-tien': '/the-loai/tien-hiep-50',
  'co-trang': '/the-loai/co-dai-90',
  'huyen-huyen': '/the-loai/fantasy-30',
  'chuyen-sinh': '/the-loai/chuyen-sinh-91',
  action: '/the-loai/action-26'
};

function parseTruyenQQListHtml(html) {
  const items = [];
  const seen = new Set();

  // 1. Parse <ul class="list_grid grid"><li> cards
  const liBlocks = String(html || '').split(/<li>\s*<div\s+class=["']book_avatar["']>/i).slice(1);
  for (let idx = 0; idx < liBlocks.length; idx++) {
    const block = liBlocks[idx].slice(0, 2200);
    const linkMatch = block.match(/<a[^>]+href=["'](?:https?:\/\/[^/"']+)?\/truyen-tranh\/([^"'/?#]+)["']/i);
    if (!linkMatch) continue;
    const slug = linkMatch[1].trim();
    if (!slug || /-chap-\d+/i.test(slug) || seen.has(slug)) continue;
    seen.add(slug);

    const imgMatch = block.match(/<img[^>]+(?:src|data-original)=["']([^"']+)["'][^>]*alt=["']([^"']*)["']/i)
      || block.match(/<img[^>]+alt=["']([^"']*)["'][^>]+(?:src|data-original)=["']([^"']+)["']/i);
    let rawCover = '';
    let altTitle = '';
    if (imgMatch) {
      if (/^https?:\/\//i.test(imgMatch[1])) {
        rawCover = imgMatch[1];
        altTitle = imgMatch[2];
      } else {
        altTitle = imgMatch[1];
        rawCover = imgMatch[2];
      }
    }
    const h3Match = block.match(/<h3[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
    const title = stripHtml(h3Match ? h3Match[1] : altTitle || slug);
    const lastChapMatch = block.match(/<div\s+class=["']last_chapter["'][^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
    const latestChapter = lastChapMatch ? stripHtml(lastChapMatch[1]) : 'Mới cập nhật';

    items.push({
      externalId: slug,
      slug,
      provider: 'truyenqq_vi',
      type: 'comic',
      title,
      author: 'Truyện Tranh Màu',
      description: `Đọc truyện tranh "${title}" bản Tiếng Việt đầy đủ các chap trên TEMV.`,
      cover: wrapImageProxy(rawCover, `${TRUYENQQ_BASE}/`),
      status: 'Đang Ra',
      genres: ['Truyện Tranh', 'Manhua / Manhwa'],
      latestChapter,
      rating: '4.9',
      views: 48000 - idx * 620
    });
  }

  return items;
}

async function truyenqqSearch(keyword) {
  const q = String(keyword || '').trim();
  if (!q) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(`${TRUYENQQ_BASE}/frontend/search/search`, {
      method: 'POST',
      headers: {
        'User-Agent': BROWSER_UA,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: `${TRUYENQQ_BASE}/`
      },
      body: new URLSearchParams({ search: q, type: '0' }),
      signal: controller.signal
    });
    if (!res.ok) return [];
    const html = await res.text();
    const items = [];
    const liMatches = html.split(/<li>/i).slice(1);
    for (let idx = 0; idx < liMatches.length; idx++) {
      const li = liMatches[idx];
      const hrefMatch = li.match(/href=["'](?:https?:\/\/[^/"']+)?\/truyen-tranh\/([^"'/?#]+)["']/i);
      if (!hrefMatch) continue;
      const slug = hrefMatch[1].trim();
      const imgMatch = li.match(/<img[^>]+src=["']([^"']+)["']/i);
      const nameMatch =
        li.match(/<p\s+class=["']name["'][^>]*>([\s\S]*?)<\/p>/i) ||
        li.match(/<div\s+class=["']search_info["'][^>]*>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i);
      const chapMatch = li.match(/(?:Chương|Chap)\s*\d+(?:\.\d+)?/i);
      const title = stripHtml(nameMatch ? nameMatch[1] : slug.replace(/-\d+$/, '').replace(/-/g, ' '));
      items.push({
        externalId: slug,
        slug,
        provider: 'truyenqq_vi',
        type: 'comic',
        title,
        author: 'Truyện Tranh Việt',
        description: `Truyện tranh "${title}" bản dịch Tiếng Việt đầy đủ.`,
        cover: wrapImageProxy(imgMatch ? imgMatch[1] : '', `${TRUYENQQ_BASE}/`),
        status: 'Đang Ra',
        genres: ['Truyện Tranh'],
        latestChapter: chapMatch ? chapMatch[0] : 'Đầy đủ',
        rating: '4.9',
        views: 65000 - idx * 900
      });
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function queryTruyenQQ({ page = 1, keyword = '', categorySlug = '', listType = '' } = {}) {
  const pageNum = Math.max(1, Number(page) || 1);
  if (keyword && keyword.trim()) {
    const items = await truyenqqSearch(keyword.trim());
    return {
      items,
      pagination: { currentPage: 1, totalItems: items.length }
    };
  }

  let pathPart = `/truyen-moi-cap-nhat/trang-${pageNum}.html`;
  if (listType === 'hoan-thanh') {
    pathPart = `/truyen-hoan-thanh/trang-${pageNum}.html`;
  } else if (listType === 'top') {
    pathPart = `/top-thang/trang-${pageNum}.html`;
  } else if (categorySlug && TRUYENQQ_CAT_PATHS[categorySlug]) {
    pathPart = `${TRUYENQQ_CAT_PATHS[categorySlug]}/trang-${pageNum}.html`;
  }

  const html = await fetchText(`${TRUYENQQ_BASE}${pathPart}`);
  const items = parseTruyenQQListHtml(html);
  return {
    items,
    pagination: {
      currentPage: pageNum,
      totalItems: items.length >= 20 ? pageNum * 42 + 200 : items.length
    }
  };
}

function normalizeTruyenQQSlug(slugOrUrl) {
  let raw = String(slugOrUrl || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const p = new URL(raw).pathname;
      const m = p.match(/\/truyen-tranh\/([^/?#]+)/i);
      if (m) raw = m[1];
    } catch {}
  }
  return raw
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.html?$/i, '')
    .replace(/-chap-\d+(?:[.-]\d+)?$/i, '');
}

async function truyenqqGetDetail(slugOrUrl) {
  let slug = normalizeTruyenQQSlug(slugOrUrl);
  if (!slug || !/-\d+$/.test(slug)) {
    const found = await truyenqqSearch(slug.replace(/-/g, ' '));
    if (!found.length) {
      throw new Error(`Không tìm thấy truyện tranh "${slugOrUrl}" trên kho TruyenQQ!`);
    }
    slug = found[0].slug;
  }

  const storyUrl = `${TRUYENQQ_BASE}/truyen-tranh/${slug}`;
  const html = await fetchText(storyUrl);

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = stripHtml(h1Match ? h1Match[1] : slug);
  const ogImg =
    (html.match(/<div[^>]+class=["']book_avatar["'][\s\S]{0,400}?<img[^>]+src=["']([^"']+)["']/i) || [])[1] ||
    (html.match(/property=["']og:image["'][^>]+content=["']([^"']+)/i) || [])[1] ||
    '';
  const authorMatch = html.match(/class=["']org["'][^>]*>([\s\S]*?)<\/a>/i);
  const author = authorMatch ? stripHtml(authorMatch[1]) : 'Studio Manhua / Manhwa';

  const genres = [...html.matchAll(/class=["']list01["'][\s\S]*?<\/ul>/gi)]
    .flatMap((ul) => [...ul[0].matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((a) => stripHtml(a[1])))
    .filter(Boolean);

  const descBlock =
    extractBalancedDiv(html, /<div[^>]+class=["'][^"']*story-detail-info[^"']*["'][^>]*>/i) ||
    (html.match(/name=["']description["'][^>]+content=["']([^"']+)/i) || [])[1] ||
    '';
  const description = stripHtml(descBlock) || `Truyện tranh "${title}" bản Tiếng Việt sắc nét.`;

  const chapRegex = new RegExp(
    `<a[^>]+href=["']((?:https?:\\/\\/[^/"']+)?\\/truyen-tranh\\/${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-chap-[^"']+)["'][^>]*>([\\s\\S]*?)<\\/a>`,
    'gi'
  );
  const byNum = new Map();
  let m;
  while ((m = chapRegex.exec(html)) !== null) {
    const rawHref = m[1];
    const label = stripHtml(m[2]);
    if (/đọc từ đầu|đọc tiếp/i.test(label)) continue;
    const href = rawHref.startsWith('http') ? rawHref : `${TRUYENQQ_BASE}${rawHref}`;
    const numMatch = rawHref.match(/-chap-(\d+(?:[.-]\d+)?)/i);
    const numStr = numMatch ? numMatch[1].replace('-', '.') : String(byNum.size + 1);
    const num = Number(numStr);
    const key = Number.isFinite(num) ? num : byNum.size + 1;
    if (!byNum.has(key)) {
      byNum.set(key, {
        href,
        number: key,
        title: label || `Chap ${numStr}`
      });
    }
  }

  const rawChapters = [...byNum.values()].sort((a, b) => a.number - b.number);
  return {
    slug,
    title,
    author,
    cover: wrapImageProxy(ogImg, `${TRUYENQQ_BASE}/`),
    genres: [...new Set(['Truyện Tranh', ...genres])].slice(0, 5),
    description,
    sourceUrl: storyUrl,
    rawChapters
  };
}

async function truyenqqFetchChapterPages(chapterUrl) {
  const cached = chapterPageCache.get(`tqq:${chapterUrl}`);
  if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
    return cached.pages;
  }

  const html = await fetchText(chapterUrl, 20000, { Referer: `${TRUYENQQ_BASE}/` });
  const pages = [];
  const pageBlocks = [...html.matchAll(/<div[^>]+class=["'][^"']*page-chapter[^"']*["'][^>]*>([\s\S]{0,600}?)<\/div>/gi)];
  for (const pb of pageBlocks) {
    const imgMatch = pb[1].match(/<img[^>]+(?:data-original|src|data-cdn)=["']([^"']+)["']/i);
    if (imgMatch && /^https?:\/\//i.test(imgMatch[1])) {
      if (!/logo|banner|template\/frontend/i.test(imgMatch[1])) {
        pages.push(imgMatch[1]);
      }
    }
  }

  if (!pages.length) {
    throw new Error('Không tìm thấy trang ảnh nào trong chap truyện tranh này.');
  }
  chapterPageCache.set(`tqq:${chapterUrl}`, { ts: Date.now(), pages });
  return pages;
}

function mapTruyenQQToStory(detail, { vipLastCount = 0, vipEarlyHours = 48 } = {}) {
  const rawChapters = detail.rawChapters || [];
  const total = rawChapters.length;
  const lockStartIdx = vipLastCount > 0 ? Math.max(0, total - Number(vipLastCount)) : total + 1;
  const futureRelease = new Date(Date.now() + Number(vipEarlyHours || 48) * 3600 * 1000).toISOString();
  const pastRelease = new Date(Date.now() - 3600 * 1000).toISOString();

  const chapters = rawChapters.map((ch, idx) => {
    const isVip = idx >= lockStartIdx;
    return {
      id: `tqq_${detail.slug}_c_${ch.number}_${idx}`,
      number: ch.number,
      title: /^chap|chương/i.test(ch.title) ? ch.title : `Chap ${ch.number}`,
      content: '',
      pages: [],
      dynamicPages: true,
      chapterApiUrl: `tqq_chap:${ch.href}`,
      isVipEarly: isVip,
      releaseAt: isVip ? futureRelease : pastRelease
    };
  });

  return {
    id: `story_tqq_${detail.slug}`,
    externalSource: 'truyenqq_vi',
    externalSlug: detail.rescuedFromSlug || detail.slug,
    truyenqqSlug: detail.slug,
    sourceUrl: detail.sourceUrl,
    type: 'comic',
    title: detail.title,
    author: detail.author,
    cover: detail.cover,
    genres: detail.genres,
    description: detail.description,
    status: 'Đang Ra',
    views: 15800 + Math.floor(Math.random() * 25000),
    rating: 4.9,
    isFeatured: true,
    chapters
  };
}

// ==================== UNIFIED 4-SOURCE STORY DISPATCHER ====================

function detectStoryProviderFromInput(input, fallbackProvider = 'mangadex_vi') {
  const str = String(input || '').trim().toLowerCase();
  if (/truyenqq/i.test(str)) return 'truyenqq_vi';
  if (str.includes('metruyenchu.com.vn')) return 'metruyen_vi';
  if (str.includes('wattpad.com')) return 'wattpad_vi';
  if (str.includes('mangadex.org') || /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(str)) {
    return 'mangadex_vi';
  }
  return fallbackProvider || 'mangadex_vi';
}

async function storyApiBrowse({
  provider = 'mangadex_vi',
  mode = 'home',
  type = 'truyen-moi',
  slug = '',
  keyword = '',
  page = 1
} = {}) {
  const cacheKey = `${provider}|${mode}|${type}|${slug}|${String(keyword || '').trim().toLowerCase()}|${page}`;
  const cached = browseCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 3 * 60 * 1000) {
    return cached.data;
  }

  let data;
  if (provider === 'truyenqq_vi') {
    data = await queryTruyenQQ({
      page,
      keyword,
      categorySlug: mode === 'category' ? slug : '',
      listType: mode === 'list' ? type : ''
    });
  } else if (provider === 'metruyen_vi') {
    data = await queryMeTruyen({
      page,
      keyword,
      categorySlug: mode === 'category' ? slug : '',
      listType: mode === 'list' ? type : ''
    });
  } else if (provider === 'wattpad_vi') {
    data = await queryWattpadVi({
      page,
      keyword,
      categorySlug: mode === 'category' ? slug : '',
      listType: mode === 'list' ? type : ''
    });
  } else if (keyword && String(keyword).trim()) {
    data = await otruyenSearch(String(keyword), page);
  } else if (mode === 'category' && slug) {
    data = await otruyenGetByCategory(String(slug), page);
  } else if (mode === 'list') {
    data = await otruyenGetList(String(type), page);
  } else {
    data = await otruyenGetHome(page);
  }

  if (data?.items?.length) {
    browseCache.set(cacheKey, { ts: Date.now(), data });
  }
  return data;
}

async function findTruyenQQFallbackForTitles(candidateTitles = []) {
  for (const rawTitle of candidateTitles) {
    const clean = String(rawTitle || '').trim();
    if (!clean) continue;
    const queries = [clean];
    // If title begins with "Tôi " / "Ta ", also try trimmed core title (e.g. "Tôi Thăng Cấp Một Mình" -> "Thăng Cấp Một Mình")
    const stripped = clean.replace(/^(?:tôi|ta|chỉ\s+mình\s+tôi)\s+/i, '').trim();
    if (stripped && stripped !== clean && stripped.split(/\s+/).length >= 2) {
      queries.push(stripped);
    }
    for (const q of queries) {
      const matches = await truyenqqSearch(q);
      if (matches.length > 0) {
        return matches[0];
      }
    }
  }
  return null;
}

async function storyApiGetDetail(slugOrUrl, provider = 'mangadex_vi') {
  const resolvedProvider = detectStoryProviderFromInput(slugOrUrl, provider);
  if (resolvedProvider === 'truyenqq_vi') {
    return { provider: 'truyenqq_vi', data: await truyenqqGetDetail(slugOrUrl) };
  }
  if (resolvedProvider === 'metruyen_vi') {
    return { provider: 'metruyen_vi', data: await meTruyenGetDetail(slugOrUrl) };
  }
  if (resolvedProvider === 'wattpad_vi') {
    return { provider: 'wattpad_vi', data: await wattpadGetDetail(slugOrUrl) };
  }

  const normalizedSlug = await normalizeComicImportReference(slugOrUrl);
  try {
    const mdDetail = await otruyenGetDetail(normalizedSlug);
    const hostedCount = (mdDetail.rawChapters || []).filter((c) => !c?.attributes?.externalUrl).length;

    // Auto-rescue licensed/external-only comics on MangaDex (such as "Tôi Thăng Cấp Một Mình" / "Solo Leveling") via TruyenQQ!
    if (hostedCount === 0) {
      const attrs = mdDetail.item?.attributes || {};
      const candidateTitles = [
        extractViTitle(attrs),
        attrs.title?.en,
        ...(attrs.altTitles || []).map((t) => t.vi || t.en).filter(Boolean)
      ];
      const qqMatch = await findTruyenQQFallbackForTitles(candidateTitles);
      if (qqMatch) {
        const qqDetail = await truyenqqGetDetail(qqMatch.slug);
        if (qqDetail.rawChapters?.length > 0) {
          qqDetail.rescuedFromSlug = normalizedSlug;
          return { provider: 'truyenqq_vi', data: qqDetail };
        }
      }
    }

    return { provider: 'mangadex_vi', data: mdDetail };
  } catch (mdErr) {
    // Also try TruyenQQ fallback if user typed a Vietnamese title not on MangaDex!
    const qqMatch = await findTruyenQQFallbackForTitles([slugOrUrl]);
    if (qqMatch) {
      const qqDetail = await truyenqqGetDetail(qqMatch.slug);
      return { provider: 'truyenqq_vi', data: qqDetail };
    }
    throw mdErr;
  }
}

function mapExternalToStory(detailPayload, options = {}) {
  const provider = detailPayload?.provider || 'mangadex_vi';
  const data = detailPayload?.data || detailPayload;
  if (provider === 'truyenqq_vi') return mapTruyenQQToStory(data, options);
  if (provider === 'metruyen_vi') return mapMeTruyenToStory(data, options);
  if (provider === 'wattpad_vi') return mapWattpadToStory(data, options);
  return mapOTruyenToStory(data, null, options);
}

async function storyApiFetchChapterContent(chapterApiUrl) {
  const ref = String(chapterApiUrl || '').trim();
  if (!ref) return { type: 'novel', content: '', pages: [] };

  if (ref.startsWith('tqq_chap:')) {
    const chapUrl = ref.slice('tqq_chap:'.length);
    const pages = await truyenqqFetchChapterPages(chapUrl);
    return { type: 'comic', content: '', pages };
  }

  if (ref.startsWith('wp_chap:')) {
    const cached = chapterTextCache.get(ref);
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) {
      return { type: 'novel', content: cached.content, pages: [] };
    }
    const partId = ref.slice('wp_chap:'.length);
    const html = await fetchText(`${WATTPAD_API_BASE}/apiv2/storytext?id=${encodeURIComponent(partId)}`);
    const content = stripHtml(html);
    if (!content) throw new Error('Chương Wattpad này hiện chưa có nội dung chữ.');
    chapterTextCache.set(ref, { ts: Date.now(), content });
    return { type: 'novel', content, pages: [] };
  }

  if (ref.startsWith('mtc_chap:')) {
    const cached = chapterTextCache.get(ref);
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) {
      return { type: 'novel', content: cached.content, pages: [] };
    }
    const url = ref.slice('mtc_chap:'.length);
    const html = await fetchText(url);
    const content = extractNovelChapterTextFromHtml(html);
    if (!content) throw new Error('Không trích xuất được nội dung chương từ nguồn truyện chữ.');
    chapterTextCache.set(ref, { ts: Date.now(), content });
    return { type: 'novel', content, pages: [] };
  }

  // Comic chapter (md_chap:<uuid> or legacy URL)
  const pages = await otruyenFetchChapterPages(ref);
  return { type: 'comic', content: '', pages };
}

// ==================== 4. KKPHIM, OPHIM & NGUONC 3D MOVIE API ====================

function resolveMovieImg(url, domain = 'https://phimimg.com') {
  if (!url) return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80';
  if (/^https?:\/\//i.test(url)) return url;
  return `${domain.replace(/\/$/, '')}/${url.replace(/^\/+/, '')}`;
}

function normalizeMoviePreview(it, imgDomain = 'https://phimimg.com') {
  return {
    externalId: it._id || it.slug,
    slug: it.slug,
    title: it.name,
    originName: it.origin_name || '',
    poster: resolveMovieImg(it.poster_url || it.thumb_url, imgDomain),
    thumb: resolveMovieImg(it.thumb_url || it.poster_url, imgDomain),
    year: it.year || 2026,
    episodeCurrent: it.episode_current || 'Full',
    quality: it.quality || 'FHD',
    lang: it.lang || 'Vietsub',
    genres: (it.category || []).map((c) => c.name)
  };
}

async function movieApiGetList(listType = 'hoat-hinh', page = 1) {
  if (listType === 'phim-moi-cap-nhat') {
    const json = await fetchJson(
      `${KKPHIM_BASE}/danh-sach/phim-moi-cap-nhat?page=${encodeURIComponent(page)}`
    );
    const items = (json?.items || []).map((it) => normalizeMoviePreview(it, 'https://phimimg.com'));
    return {
      items,
      pagination: json?.pagination || { currentPage: Number(page), totalItems: items.length }
    };
  }

  const json = await fetchJson(
    `${KKPHIM_BASE}/v1/api/danh-sach/${encodeURIComponent(listType)}?page=${encodeURIComponent(page)}&limit=24`
  );
  const imgDomain = json?.data?.APP_DOMAIN_CDN_IMAGE || 'https://phimimg.com';
  const items = (json?.data?.items || []).map((it) => normalizeMoviePreview(it, imgDomain));
  return {
    items,
    pagination: json?.data?.params?.pagination || { currentPage: Number(page), totalItems: items.length }
  };
}

async function movieApiSearch(keyword, page = 1) {
  const q = encodeURIComponent(keyword.trim());
  const json = await fetchJson(
    `${KKPHIM_BASE}/v1/api/tim-kiem?keyword=${q}&page=${encodeURIComponent(page)}&limit=24`
  );
  const imgDomain = json?.data?.APP_DOMAIN_CDN_IMAGE || 'https://phimimg.com';
  const items = (json?.data?.items || []).map((it) => normalizeMoviePreview(it, imgDomain));
  return {
    items,
    pagination: json?.data?.params?.pagination || { currentPage: Number(page), totalItems: items.length }
  };
}

async function nguoncMovieApiSearch(keyword = '', page = 1) {
  const q = encodeURIComponent(String(keyword || 'phim').trim());
  const json = await fetchJson(
    `${NGUONC_BASE}/films/search?keyword=${q}&page=${encodeURIComponent(page)}`
  );
  if (json?.status && json.status !== 'success') {
    throw new Error(json.message || 'Nguonc API trả về dữ liệu không hợp lệ');
  }

  const items = (json?.items || []).map((it) => ({
    externalId: it.id,
    slug: it.slug,
    title: it.name,
    originName: it.original_name || '',
    poster: it.poster_url_webp || it.poster_url || it.thumb_url_webp || it.thumb_url || '',
    thumb: it.thumb_url_webp || it.thumb_url || it.poster_url_webp || it.poster_url || '',
    year: it.year || 2026,
    episodeCurrent: it.current_episode || 'Full',
    quality: it.quality || 'HD',
    lang: it.language || 'Vietsub',
    genres:
      typeof it.category === 'object'
        ? Object.values(it.category || {}).flatMap((group) => (group?.list || []).map((item) => item.name))
        : []
  }));

  const paginate = json?.paginate || {};
  return {
    items,
    pagination: {
      currentPage: Number(paginate.current_page || page),
      totalItems: Number(paginate.total_items || items.length),
      totalPages: Number(paginate.total_page || 1),
      itemsPerPage: Number(paginate.items_per_page || 10)
    }
  };
}

async function nguoncMovieApiGetDetail(slugOrUrl) {
  let slug = String(slugOrUrl || '').trim();
  if (slug.includes('/')) {
    const parts = slug.replace(/\/+$/, '').split('/');
    slug = parts[parts.length - 1].replace(/\.html?$/i, '');
  }

  const json = await fetchJson(`${NGUONC_BASE}/film/${encodeURIComponent(slug)}`);
  if (!json?.movie) throw new Error('Không tìm thấy phim trên Nguonc API');

  return { movie: json.movie, source: 'nguonc' };
}

function mapNguoncToMovie(detailPayload, { vipLastCount = 0, vipEarlyHours = 48 } = {}) {
  const { movie } = detailPayload;
  const episodeServers = Array.isArray(movie.episodes) ? movie.episodes : [];
  const episodes = [];

  episodeServers.forEach((server, serverIndex) => {
    (server.items || []).forEach((ep, epIndex) => {
      const name = String(ep.name || ep.slug || epIndex + 1).trim();
      const numMatch = name.match(/\d+(?:\.\d+)?/);
      episodes.push({
        id: `mv_nguonc_${movie.slug}_ep_${ep.slug || `${serverIndex}_${epIndex + 1}`}`,
        number: numMatch ? Number(numMatch[0]) : epIndex + 1,
        title: name.toLowerCase().startsWith('tập') ? name : `Tập ${name}`,
        videoUrl: '',
        embedUrl: ep.embed || '',
        m3u8Url: '',
        backupEmbedUrl: '',
        duration: movie.time || 'Đang cập nhật',
        isVipEarly: false,
        releaseAt: new Date().toISOString()
      });
    });
  });

  const categories =
    movie.category && typeof movie.category === 'object'
      ? Object.values(movie.category).flatMap((group) => (group?.list || []).map((item) => item.name))
      : [];
  const lockStartIdx =
    vipLastCount > 0 ? Math.max(0, episodes.length - Number(vipLastCount)) : episodes.length + 1;
  const futureRelease = new Date(Date.now() + Number(vipEarlyHours || 48) * 3600 * 1000).toISOString();
  const pastRelease = new Date(Date.now() - 3600 * 1000).toISOString();

  episodes.forEach((ep, idx) => {
    ep.isVipEarly = idx >= lockStartIdx;
    ep.releaseAt = ep.isVipEarly ? futureRelease : pastRelease;
  });

  return {
    id: `movie_nguonc_${movie.slug}`,
    externalSource: 'nguonc',
    externalSlug: movie.slug,
    title: movie.name,
    originName: movie.original_name || '',
    director: movie.director || 'Đang cập nhật',
    poster: movie.poster_url_webp || movie.poster_url || movie.thumb_url_webp || movie.thumb_url || '',
    banner: movie.thumb_url_webp || movie.thumb_url || movie.poster_url_webp || movie.poster_url || '',
    genres: categories,
    year: movie.year || 2026,
    rating: 4.9,
    views: 3500 + Math.floor(Math.random() * 18000),
    status: 'Đang Chiếu',
    isSingleMovie: episodes.length === 1,
    isFeatured: true,
    description: stripHtml(movie.description) || `${movie.name} — Chất lượng cao Vietsub.`,
    episodes
  };
}

async function movieApiGetDetail(slugOrUrl) {
  let slug = String(slugOrUrl || '').trim();
  if (slug.includes('/')) {
    const parts = slug.replace(/\/+$/, '').split('/');
    slug = parts[parts.length - 1].replace(/\.html?$/i, '');
  }

  try {
    const kk = await fetchJson(`${KKPHIM_BASE}/phim/${encodeURIComponent(slug)}`);
    if (kk?.movie) {
      return { movie: kk.movie, episodes: kk.episodes || [], source: 'kkphim' };
    }
  } catch {
    // Fallback to OPhim
  }

  const op = await fetchJson(`${OPHIM_BASE}/phim/${encodeURIComponent(slug)}`);
  if (op?.movie) {
    return {
      movie: op.movie,
      episodes: op.episodes || [],
      source: 'ophim',
      imgDomain: op.pathImage || 'https://img.ophim.live/uploads/movies/'
    };
  }
  throw new Error('Không tìm thấy bộ phim này trên hệ thống API!');
}

function mapExternalToMovie(detailPayload, { vipLastCount = 0, vipEarlyHours = 48 } = {}) {
  const { movie, episodes = [], source = 'kkphim', imgDomain = 'https://phimimg.com' } = detailPayload;
  const serverGroups = episodes
    .map((server) => server?.server_data || [])
    .filter((serverData) => serverData.length > 0);
  const episodeKey = (episode, index) =>
    String(episode.name || episode.slug || index + 1)
      .trim()
      .toLocaleLowerCase('vi')
      .replace(/^tập\s*/i, '')
      .replace(/\s+/g, ' ');
  const allEpisodeKeys = new Set();
  const serverData = [];

  for (const group of serverGroups) {
    group.forEach((episode, index) => {
      const key = episodeKey(episode, index);
      if (allEpisodeKeys.has(key)) return;
      allEpisodeKeys.add(key);
      serverData.push(episode);
    });
  }

  const getEpisodeNumber = (episode, fallback) => {
    const match = String(episode.name || '').match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : fallback;
  };
  serverData.sort(
    (left, right) =>
      getEpisodeNumber(left, Number.MAX_SAFE_INTEGER) -
      getEpisodeNumber(right, Number.MAX_SAFE_INTEGER)
  );

  const backupEpisodes = new Map(
    serverGroups
      .slice(1)
      .flatMap((group) => group.map((episode, index) => [episodeKey(episode, index), episode]))
  );

  const total = serverData.length;
  const lockStartIdx = vipLastCount > 0 ? Math.max(0, total - Number(vipLastCount)) : total + 1;
  const futureRelease = new Date(Date.now() + Number(vipEarlyHours || 48) * 3600 * 1000).toISOString();
  const pastRelease = new Date(Date.now() - 3600 * 1000).toISOString();

  const mappedEpisodes = serverData.map((ep, idx) => {
    const rawName = String(ep.name || idx + 1).trim();
    const numVal = getEpisodeNumber(ep, idx + 1);
    const isVip = idx >= lockStartIdx;
    const backupEp = backupEpisodes.get(episodeKey(ep, idx));

    return {
      id: `mv_${movie.slug}_ep_${ep.slug || idx + 1}`,
      number: numVal,
      title: rawName.toLowerCase().startsWith('tập') ? rawName : `Tập ${rawName}`,
      videoUrl: ep.link_m3u8 || ep.link_embed || '',
      embedUrl: ep.link_embed || '',
      m3u8Url: ep.link_m3u8 || '',
      backupEmbedUrl: backupEp?.link_embed || '',
      duration: movie.time || '24 phút',
      isVipEarly: isVip,
      releaseAt: isVip ? futureRelease : pastRelease
    };
  });

  const directors = Array.isArray(movie.director)
    ? movie.director.filter((d) => d && d.trim()).join(', ')
    : movie.director || '';

  return {
    id: `movie_${source}_${movie.slug}`,
    externalSource: source,
    externalSlug: movie.slug,
    title: movie.name,
    originName: movie.origin_name || '',
    director: directors || movie.origin_name || 'Studio 3D Donghua',
    poster: resolveMovieImg(movie.poster_url || movie.thumb_url, imgDomain),
    banner: resolveMovieImg(movie.thumb_url || movie.poster_url, imgDomain),
    genres: (movie.category || []).map((c) => c.name),
    year: movie.year || 2026,
    rating: 4.9,
    views: 3500 + Math.floor(Math.random() * 18000),
    status: movie.status === 'completed' ? 'Hoàn Thành' : 'Đang Chiếu',
    isSingleMovie: movie.type === 'single' || mappedEpisodes.length === 1,
    isFeatured: true,
    description:
      stripHtml(movie.content) || `${movie.name} (${movie.origin_name || ''}) — Chất lượng cao Vietsub.`,
    episodes: mappedEpisodes
  };
}

module.exports = {
  MANGADEX_UA,
  BROWSER_UA,
  extractBalancedDiv,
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
};
