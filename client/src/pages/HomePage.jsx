import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Crown,
  Sparkles,
  Trophy,
  Clock,
  Eye,
  Star,
  Film,
  ChevronRight,
  BookmarkCheck,
  Menu,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import HomeGameShopSection from '../components/HomeGameShopSection';
import IllustratedIcon from '../components/IllustratedIcon';

const HOME_SHORTCUTS = [
  { label: 'Viết Truyện / Bút', detail: 'Bắt đầu sáng tác', icon: 'author', to: '/viet-truyen' },
  { label: 'Sách / Truyện Chữ', detail: 'Đọc truyện chữ', icon: 'novel', to: '/stories?type=novel' },
  { label: 'Tủ Truyện', detail: 'Khám phá thư viện', icon: 'bookshelf', to: '/stories?filter=catalog' },
  { label: 'Trang Chủ', detail: 'Về TEMV', icon: 'home', to: '/' },
  { label: 'Kho Truyện', detail: 'Tất cả tác phẩm', icon: 'catalog', to: '/stories?filter=catalog' },
  { label: 'Truyện Tranh', detail: 'Đọc truyện tranh', icon: 'comic', to: '/stories?type=comic' },
  { label: 'Thể Loại', detail: 'Chọn gu truyện', icon: 'genres', to: '/stories' },
  { label: 'BXH Truyện / Trophy', detail: 'Truyện nổi bật', icon: 'ranking', to: '/stories?sort=top' },
  { label: 'Truyện VIP', detail: 'Tác phẩm VIP', icon: 'vip', to: '/stories?sort=vip' },
  { label: 'Kho Phim', detail: 'Phim chuyển thể', icon: 'movies', to: '/movies?filter=catalog' },
  { label: 'Tu Luyện', detail: 'Khám phá tiên giới', icon: 'cultivation', to: '/tu-luyen' },
  { label: 'Xem Phim 3D', detail: 'Vào rạp TEMV', icon: 'watch', to: '/movies' },
  { label: 'Trợ Lý AI / Chat AI', detail: 'Đồng sáng tác', icon: 'ai', to: '/viet-truyen' },
  { label: 'Tạo Truyện Mới', detail: 'Mở phòng viết', icon: 'create', to: '/viet-truyen' },
  { label: 'Mục Lục', detail: 'Danh sách truyện', icon: 'chapters', to: '/stories?filter=catalog' },
  { label: 'Tìm Kiếm', detail: 'Tìm truyện & phim', icon: 'search', to: '/stories' },
  { label: 'Thông Báo', detail: 'Tin mới TEMV', icon: 'notifications', to: '/profile' },
  { label: 'Xu Thưởng', detail: 'Ví & đặc quyền', icon: 'rewards', to: '/vip' },
  { label: 'Tin Nhắn', detail: 'Ghé hồ sơ', icon: 'messages', to: '/profile' },
  { label: 'Trò Chuyện', detail: 'Chat cùng AI', icon: 'chat', to: '/viet-truyen' }
];

const HOME_API_CATS = [
  { label: '🔥 Mới Cập Nhật', provider: 'mangadex_vi', mode: 'home', slug: '' },
  { label: '📖 Truyện Chữ Tiên Hiệp', provider: 'metruyen_vi', mode: 'category', slug: 'tu-tien' },
  { label: '📚 Truyện Chữ Wattpad', provider: 'wattpad_vi', mode: 'home', slug: '' },
  { label: '⚔️ Manhua Trung Quốc', provider: 'mangadex_vi', mode: 'category', slug: 'manhua' },
  { label: '🐉 Tiên Hiệp / Võ Hiệp', provider: 'mangadex_vi', mode: 'category', slug: 'tu-tien' },
  { label: '🏮 Cổ Trang', provider: 'mangadex_vi', mode: 'category', slug: 'co-trang' },
  { label: '🌌 Huyền Huyễn', provider: 'mangadex_vi', mode: 'category', slug: 'huyen-huyen' }
];

const CURATED_SHELF_TABS = [
  { label: 'Tất cả', provider: 'mangadex_vi', mode: 'list', slug: 'top' },
  { label: 'Truyện Chữ Tiên Hiệp', provider: 'metruyen_vi', mode: 'list', slug: 'top' },
  { label: 'Truyện Chữ Full', provider: 'wattpad_vi', mode: 'list', slug: 'hoan-thanh' },
  { label: 'Manhua', provider: 'mangadex_vi', mode: 'category', slug: 'manhua' },
  { label: 'Cổ Trang', provider: 'mangadex_vi', mode: 'category', slug: 'co-trang' },
  { label: 'Huyền Huyễn', provider: 'mangadex_vi', mode: 'category', slug: 'huyen-huyen' }
];

export default function HomePage() {
  const { refreshContent, showToast } = useApp();
  const navigate = useNavigate();

  // Hero & Ranking (Top Popular Vietnamese Stories)
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [topStories, setTopStories] = useState([]);

  // Section 1.5: Truyện Mới Cập Nhật
  const [apiCat, setApiCat] = useState(HOME_API_CATS[0]);
  const [liveStories, setLiveStories] = useState([]);
  const [liveLoading, setLiveLoading] = useState(true);

  // Section 2: Tủ Truyện Tuyển Chọn (2-Column Horizontal Book Shelf)
  const [shelfTab, setShelfTab] = useState(CURATED_SHELF_TABS[0]);
  const [shelfStories, setShelfStories] = useState([]);
  const [shelfLoading, setShelfLoading] = useState(true);

  // Section 4: Live 3D Movies Preview
  const [liveMovies, setLiveMovies] = useState([]);

  const [openingSlug, setOpeningSlug] = useState(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // 1. Load Hero Banner + Bảng Phong Vân (Top Followed Vietnamese Stories) & Live 3D Movies
  useEffect(() => {
    let mounted = true;
    apiFetch('/api/external/otruyen?mode=list&type=top&page=1')
      .then((res) => {
        if (mounted) setTopStories(res.items || []);
      })
      .catch(() => {});

    apiFetch('/api/external/movies?type=hoat-hinh&page=1')
      .then((res) => {
        if (mounted) setLiveMovies((res.items || []).slice(0, 4));
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  // 2. Load Truyện Mới Cập Nhật by Category & Provider
  useEffect(() => {
    let mounted = true;
    setLiveLoading(true);
    const params = new URLSearchParams({
      provider: apiCat.provider || 'mangadex_vi',
      page: '1'
    });
    if (apiCat.mode === 'category') {
      params.set('mode', 'category');
      params.set('slug', apiCat.slug);
    } else {
      params.set('mode', 'home');
    }

    apiFetch(`/api/external/otruyen?${params.toString()}`)
      .then((res) => {
        if (mounted) setLiveStories(res.items || []);
      })
      .catch(() => {
        if (mounted) setLiveStories([]);
      })
      .finally(() => {
        if (mounted) setLiveLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [apiCat]);

  // 3. Load Tủ Truyện Tuyển Chọn (2-Column Book Cards)
  useEffect(() => {
    let mounted = true;
    setShelfLoading(true);
    const params = new URLSearchParams({
      provider: shelfTab.provider || 'mangadex_vi',
      page: '1'
    });
    if (shelfTab.mode === 'category') {
      params.set('mode', 'category');
      params.set('slug', shelfTab.slug);
    } else {
      params.set('mode', 'list');
      params.set('type', shelfTab.slug);
    }

    apiFetch(`/api/external/otruyen?${params.toString()}`)
      .then((res) => {
        if (mounted) setShelfStories(res.items || []);
      })
      .catch(() => {
        if (mounted) setShelfStories([]);
      })
      .finally(() => {
        if (mounted) setShelfLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [shelfTab]);

  const handleOpenLiveStory = async (item) => {
    if (!item) return;
    if (item.importedStoryId) {
      navigate(`/stories/${item.importedStoryId}`);
      return;
    }
    setOpeningSlug(item.slug);
    try {
      const res = await apiFetch('/api/external/otruyen/open', {
        method: 'POST',
        body: JSON.stringify({
          slug: item.slug,
          provider: item.provider || 'mangadex_vi'
        })
      });
      await refreshContent();
      navigate(`/stories/${res.storyId}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setOpeningSlug(null);
    }
  };

  const handleOpenLiveMovie = async (mv) => {
    if (!mv) return;
    if (mv.importedMovieId) {
      navigate(`/movies/${mv.importedMovieId}`);
      return;
    }
    setOpeningSlug(mv.slug);
    try {
      const res = await apiFetch('/api/external/movies/open', {
        method: 'POST',
        body: JSON.stringify({ slug: mv.slug })
      });
      await refreshContent();
      navigate(`/movies/${res.movieId}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setOpeningSlug(null);
    }
  };

  const heroCandidates = topStories.slice(0, 6);
  const heroStory = heroCandidates[selectedIdx] || heroCandidates[0] || liveStories[0] || null;

  return (
    <div className="space-y-10 pb-16">
      <section aria-label="Lối tắt TEMV" className="space-y-2">
        <button
          type="button"
          aria-expanded={shortcutsOpen}
          aria-controls="temv-shortcuts"
          onClick={() => setShortcutsOpen((open) => !open)}
          className="flex w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-[#161821] px-3 py-2 text-left text-xs font-bold text-gray-200 transition hover:border-amber-300/30 hover:text-amber-200"
        >
          {shortcutsOpen ? <X className="h-4 w-4 text-amber-300" /> : <Menu className="h-4 w-4 text-amber-300" />}
          <span>Danh mục nhanh</span>
          <span className="text-[10px] font-medium text-gray-500">20 lối tắt</span>
          <ChevronRight className={`ml-auto h-3.5 w-3.5 text-gray-500 transition-transform ${shortcutsOpen ? 'rotate-90' : ''}`} />
        </button>
        {shortcutsOpen && (
          <div id="temv-shortcuts" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
            {HOME_SHORTCUTS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setShortcutsOpen(false)}
                className="group flex min-h-12 items-center gap-2 rounded-lg border border-white/[0.07] bg-gradient-to-br from-[#1a1c27] to-[#14151c] px-2 py-1.5 transition hover:border-amber-300/30 hover:bg-[#202330]"
              >
                <IllustratedIcon name={item.icon} size={34} />
                <span className="min-w-0">
                  <span className="block truncate text-[10px] sm:text-[11px] font-bold leading-tight text-gray-100 group-hover:text-amber-100">{item.label}</span>
                  <span className="hidden sm:block truncate text-[9px] leading-tight text-gray-500">{item.detail}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ==================== 1. LITERARY HERO SHOWCASE (ĐỀ CỬ TRỰC TIẾP TỪ KHO TRUYỆN API) ==================== */}
      {heroStory ? (
        <section className="hh-surface rounded-2xl p-6 sm:p-8 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-20 bg-cover bg-center pointer-events-none blur-md"
            style={{ backgroundImage: `url(${heroStory.cover})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#13151d] via-[#13151d]/95 to-[#13151d]/80 pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            {/* Main Book Cover + Thumbnails */}
            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-center gap-4">
              <button
                onClick={() => handleOpenLiveStory(heroStory)}
                className="relative w-44 sm:w-48 aspect-[3/4] rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.85)] border border-amber-500/35 group shrink-0 cursor-pointer"
              >
                <img
                  src={heroStory.cover}
                  alt={heroStory.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-amber-500 text-[#111216] text-[10px] font-black flex items-center gap-1">
                  <Crown className="w-3 h-3" /> HOT
                </span>
                {openingSlug === heroStory.slug && (
                  <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-xs font-extrabold text-amber-300">
                    Đang tải...
                  </div>
                )}
              </button>

              {/* Quick Switcher Thumbnails */}
              {heroCandidates.length > 1 && (
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  {heroCandidates.map((st, idx) => (
                    <button
                      key={st.slug}
                      onClick={() => setSelectedIdx(idx)}
                      className={`w-11 h-15 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                        idx === selectedIdx
                          ? 'border-amber-400 scale-105'
                          : 'border-transparent opacity-55 hover:opacity-90'
                      }`}
                    >
                      <img
                        src={st.cover}
                        alt={st.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Book Metadata & Synopsis */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-extrabold">
                  📖 BIÊN TẬP VIÊN ĐỀ CỬ
                </span>
                {(heroStory.genres || []).map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-1 rounded-md bg-[#202432] text-gray-300 text-xs font-semibold"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                  {heroStory.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-400 mt-2">
                  <span>
                    Tác giả: <strong className="text-amber-300">{heroStory.author || 'Đang cập nhật'}</strong>
                  </span>
                  <span>•</span>
                  <span>{heroStory.latestChapter}</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-semibold">{heroStory.status}</span>
                  <span>•</span>
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-current" /> {heroStory.rating || '4.9'}
                  </span>
                </div>
              </div>

              <p className="text-sm text-gray-300 leading-relaxed line-clamp-3">
                {heroStory.description}
              </p>

              <div className="p-3 rounded-xl bg-[#11131a]/90 border border-[#252938] flex items-center justify-between text-xs">
                <span className="text-gray-400 truncate">
                  Cập nhật:{' '}
                  <strong className="text-gray-200">{heroStory.latestChapter}</strong>
                </span>
                <span className="text-amber-400 font-bold shrink-0 ml-2">+10 Linh Thạch / Bộ truyện</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => handleOpenLiveStory(heroStory)}
                  disabled={openingSlug === heroStory.slug}
                  className="px-6 py-3 rounded-xl bg-[#d99b1e] hover:bg-[#eab308] text-[#111216] font-extrabold text-sm flex items-center gap-2 transition shadow-lg cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  {openingSlug === heroStory.slug ? 'Đang tải...' : 'Đọc Truyện Ngay'}
                </button>
                <Link
                  to="/tu-luyen"
                  className="px-5 py-3 rounded-xl bg-[#1e2230] hover:bg-[#272c3d] border border-[#32384e] text-cyan-300 font-bold text-sm flex items-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4" /> Động Phủ Tu Luyện & Săn Boss
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="hh-surface rounded-2xl p-12 text-center text-xs font-bold text-amber-300 animate-pulse">
          Đang tải...
        </div>
      )}

      {/* ==================== 1.5 TRUYỆN MỚI CẬP NHẬT ==================== */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252936] pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-extrabold text-white uppercase">
              TRUYỆN MỚI CẬP NHẬT
            </h2>
          </div>

          <Link
            to="/stories?filter=catalog"
            className="text-xs font-bold text-amber-400 hover:underline flex items-center gap-1"
          >
            Xem toàn bộ Kho Truyện <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {HOME_API_CATS.map((cat) => {
            const active = apiCat.label === cat.label;
            return (
              <button
                key={cat.label}
                onClick={() => setApiCat(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                  active
                    ? 'bg-[#d99b1e] text-[#111216] shadow'
                    : 'bg-[#181b25] text-gray-300 border border-white/10 hover:bg-[#222636]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {liveLoading ? (
          <div className="py-12 text-center text-xs font-bold text-amber-300 animate-pulse">
            Đang tải...
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {liveStories.slice(0, 12).map((it) => (
              <button
                key={it.slug}
                onClick={() => handleOpenLiveStory(it)}
                disabled={openingSlug === it.slug}
                className="hh-card rounded-2xl overflow-hidden text-left group flex flex-col justify-between cursor-pointer"
              >
                <div className="relative aspect-[2/2.8] w-full overflow-hidden bg-[#12141c]">
                  <img
                    src={it.cover}
                    alt={it.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-amber-300 text-[10px] font-extrabold">
                    {it.latestChapter}
                  </span>
                  {openingSlug === it.slug && (
                    <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[11px] font-extrabold text-amber-300 p-2 text-center">
                      Đang tải...
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <h3 className="text-xs sm:text-[13px] font-extrabold text-white group-hover:text-amber-400 line-clamp-2">
                    {it.title}
                  </h3>
                  <p className="text-[10px] font-semibold text-gray-400 truncate">
                    {(it.genres || []).slice(0, 2).join(' • ') || 'Truyện Tranh'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ==================== 2. TỦ TRUYỆN TUYỂN CHỌN + BẢNG PHONG VÂN (ĐỒNG BỘ 100% TỪ API) ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Left 8 Columns: 2-Column Rich Horizontal Book Cards */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252936] pb-3">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-extrabold text-white uppercase">
                TỦ TRUYỆN TUYỂN CHỌN
              </h2>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {CURATED_SHELF_TABS.map((tab) => (
                <button
                  key={tab.label}
                  onClick={() => setShelfTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition ${
                    shelfTab.label === tab.label
                      ? 'bg-amber-500 text-[#111216]'
                      : 'bg-[#1a1d26] text-gray-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {shelfLoading ? (
            <div className="py-12 text-center text-xs font-bold text-amber-300 animate-pulse">
              Đang tải...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shelfStories.slice(0, 6).map((story) => (
                <button
                  key={story.slug}
                  onClick={() => handleOpenLiveStory(story)}
                  disabled={openingSlug === story.slug}
                  className="hh-card rounded-2xl p-4 flex gap-4 group text-left cursor-pointer"
                >
                  <div className="relative w-24 h-32 rounded-xl overflow-hidden shrink-0 border border-white/10 bg-[#12141c]">
                    <img
                      src={story.cover}
                      alt={story.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {openingSlug === story.slug && (
                      <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[10px] font-extrabold text-amber-300">
                        Đang tải...
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white group-hover:text-amber-400 transition line-clamp-1">
                        {story.title}
                      </h3>
                      <p className="text-xs text-amber-400/90 font-medium mt-0.5 truncate">
                        ✍️ {story.author || 'Đang cập nhật'}
                      </p>
                      <p className="text-xs text-gray-400 line-clamp-2 mt-1.5 leading-relaxed">
                        {story.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-500 pt-2 border-t border-[#232734]">
                      <span className="px-2 py-0.5 rounded bg-[#202432] text-gray-300 font-semibold">
                        {(story.genres || [])[0] || 'Truyện Tranh'}
                      </span>
                      <span className="font-semibold text-amber-300/90">
                        {story.latestChapter}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right 4 Columns: Bảng Phong Vân (Top 6 Most-Followed Vietnamese Stories) */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#252936] pb-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-extrabold text-white uppercase">BẢNG PHONG VÂN</h2>
            </div>
            <Link
              to="/stories?filter=catalog"
              className="text-xs font-bold text-amber-400 hover:underline"
            >
              Xem thêm
            </Link>
          </div>

          <div className="hh-surface rounded-2xl p-4 divide-y divide-[#232736]">
            {topStories.slice(0, 6).map((st, index) => (
              <button
                key={st.slug}
                onClick={() => handleOpenLiveStory(st)}
                disabled={openingSlug === st.slug}
                className="w-full py-3 first:pt-1 last:pb-1 flex items-center gap-3.5 group text-left cursor-pointer"
              >
                <span
                  className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                    index === 0
                      ? 'bg-amber-400 text-[#111216]'
                      : index === 1
                      ? 'bg-slate-300 text-[#111216]'
                      : index === 2
                      ? 'bg-amber-700 text-white'
                      : 'bg-[#212533] text-gray-400'
                  }`}
                >
                  {index + 1}
                </span>

                <img
                  src={st.cover}
                  alt={st.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-10 h-14 rounded-lg object-cover shrink-0 bg-[#12141c]"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-400 transition truncate">
                    {st.title}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {st.author || 'Nhiều tác giả'}
                  </p>
                  <p className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                    <Eye className="w-3 h-3" /> {(st.views || 150000).toLocaleString('vi-VN')} đọc
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </section>

      {/* ==================== 3. BẢNG CHƯƠNG TRUYỆN VỪA LÊN SÓNG ==================== */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#252936] pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-extrabold text-white uppercase">
              CHƯƠNG TRUYỆN VỪA LÊN SÓNG
            </h2>
          </div>
          <Link
            to="/stories?filter=catalog"
            className="text-xs font-bold text-gray-400 hover:text-amber-400"
          >
            Tất cả truyện →
          </Link>
        </div>

        <div className="hh-surface rounded-2xl overflow-hidden divide-y divide-[#222634]">
          {liveStories.slice(0, 10).map((it) => (
            <button
              key={it.slug}
              onClick={() => handleOpenLiveStory(it)}
              className="w-full px-4 sm:px-6 py-3.5 hover:bg-[#1d212d] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-2 py-0.5 rounded bg-[#222736] text-gray-300 text-[11px] font-semibold shrink-0">
                  {(it.genres || [])[0] || 'Truyện Tranh'}
                </span>
                <span className="font-bold text-white hover:text-amber-400 truncate">
                  {it.title}
                </span>
              </div>

              <div className="flex items-center gap-6 text-xs text-gray-400">
                <span className="text-amber-300/90 font-bold truncate max-w-[200px]">
                  {it.latestChapter}
                </span>
                <span className="hidden md:inline text-emerald-400 text-[11px] font-semibold">
                  {it.status}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ==================== 4. KHO PHIM HOẠT HÌNH 3D ĐỀ CỬ ==================== */}
      {liveMovies.length > 0 && (
        <section className="hh-surface rounded-2xl p-6 space-y-4 border border-[#272b3a]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Film className="w-5 h-5 text-rose-400" />
              <h2 className="text-base font-extrabold text-white">
                Phim Hoạt Hình 3D Đề Cử
              </h2>
            </div>

            <Link
              to="/movies?filter=catalog"
              className="px-4 py-2 rounded-xl bg-[#232736] hover:bg-[#2c3144] border border-[#363c52] text-xs font-bold text-amber-300 flex items-center gap-1 transition"
            >
              Mở Kho Phim <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {liveMovies.map((m) => (
              <button
                key={m.slug}
                onClick={() => handleOpenLiveMovie(m)}
                className="group rounded-xl overflow-hidden bg-[#12141c] border border-[#242836] hover:border-amber-500/40 transition text-left cursor-pointer"
              >
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={m.thumb || m.poster}
                    alt={m.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-amber-400 text-[10px] font-bold">
                    {m.episodeCurrent} • {m.quality}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-bold text-gray-200 group-hover:text-amber-400 truncate">
                    {m.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ==================== SHOP VẬT PHẨM GAME TRỰC TIẾP TẠI TRANG CHỦ ==================== */}
      <HomeGameShopSection />
    </div>
  );
}
