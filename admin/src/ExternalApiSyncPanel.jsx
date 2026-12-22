import React, { useState, useEffect, useRef } from 'react';
import { Globe, Search, Download, RefreshCw, Crown, CheckCircle2, Film, BookOpen, Zap, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { adminFetch } from './api';

const STORY_PROVIDERS = [
  { id: 'mangadex_vi', label: '🎨 Nguồn 1: MangaDex VI (Truyện Tranh)' },
  { id: 'truyenqq_vi', label: '🔥 Nguồn 2: TruyenQQ Việt (Solo Leveling / Manhua Hot)' },
  { id: 'metruyen_vi', label: '📖 Nguồn 3: Mê Truyện Chữ VN (Tiên Hiệp)' },
  { id: 'wattpad_vi', label: '📚 Nguồn 4: Wattpad Tiếng Việt API (Truyện Chữ)' }
];

const COMIC_FILTERS = [
  { label: '🔥 Mới Cập Nhật', mode: 'home', slug: '' },
  { label: '⚔️ Manhua Trung Quốc', mode: 'category', slug: 'manhua' },
  { label: '🐉 Tiên Hiệp / Võ Hiệp', mode: 'category', slug: 'tu-tien' },
  { label: '🏮 Cổ Trang', mode: 'category', slug: 'co-trang' },
  { label: '🌌 Huyền Huyễn', mode: 'category', slug: 'huyen-huyen' },
  { label: '⚡ Chuyển Sinh', mode: 'category', slug: 'chuyen-sinh' },
  { label: '💥 Hành Động', mode: 'category', slug: 'action' },
  { label: '✅ Hoàn Thành', mode: 'list', slug: 'hoan-thanh' }
];

const MOVIE_FILTERS = [
  { label: '🐉 Hoạt Hình 3D / Anime', type: 'hoat-hinh' },
  { label: '🔥 Mới Cập Nhật', type: 'phim-moi-cap-nhat' },
  { label: '📺 Phim Bộ', type: 'phim-bo' },
  { label: '🎬 Phim Lẻ', type: 'phim-le' }
];

export default function ExternalApiSyncPanel({ notify, onReloadAll }) {
  const [sourceTab, setSourceTab] = useState('otruyen'); // 'otruyen' | 'movies'
  const [vipLastCount, setVipLastCount] = useState(2);
  const [vipEarlyHours, setVipEarlyHours] = useState(48);
  const [announce, setAnnounce] = useState(true);
  const [directSlug, setDirectSlug] = useState('');
  const [busySlug, setBusySlug] = useState(null);
  const [movieImportStartedAt, setMovieImportStartedAt] = useState(null);
  const [movieImportElapsed, setMovieImportElapsed] = useState(0);
  const [quickPackBusy, setQuickPackBusy] = useState(false);

  // Story API browser state (4 sources + AI Image Downloader Job)
  const [storyProvider, setStoryProvider] = useState('mangadex_vi');
  const [comicFilter, setComicFilter] = useState(COMIC_FILTERS[0]);
  const [aiDownloadJob, setAiDownloadJob] = useState(null);
  const [aiDownloadChapters, setAiDownloadChapters] = useState(15);
  const aiPollRef = useRef(null);

  useEffect(() => {
    return () => {
      if (aiPollRef.current) clearInterval(aiPollRef.current);
    };
  }, []);
  const [comicSearchInput, setComicSearchInput] = useState('');
  const [comicQuery, setComicQuery] = useState('');
  const [comicPage, setComicPage] = useState(1);
  const [comicItems, setComicItems] = useState([]);
  const [comicLoading, setComicLoading] = useState(false);

  // Movie browser state
  const [movieProvider, setMovieProvider] = useState('kkophim');
  const [movieType, setMovieType] = useState('hoat-hinh');
  const [movieSearchInput, setMovieSearchInput] = useState('');
  const [movieQuery, setMovieQuery] = useState('');
  const [moviePage, setMoviePage] = useState(1);
  const [movieItems, setMovieItems] = useState([]);
  const [movieLoading, setMovieLoading] = useState(false);

  useEffect(() => {
    if (!movieImportStartedAt) return undefined;
    const updateElapsed = () => {
      setMovieImportElapsed(Math.floor((Date.now() - movieImportStartedAt) / 1000));
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [movieImportStartedAt]);

  const formatElapsed = (seconds) => {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const remainingSeconds = (seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${remainingSeconds}`;
  };

  const fetchComics = () => {
    setComicLoading(true);
    const params = new URLSearchParams({
      provider: storyProvider,
      page: String(comicPage)
    });
    if (comicQuery.trim()) {
      params.set('keyword', comicQuery.trim());
    } else if (comicFilter.mode === 'category') {
      params.set('mode', 'category');
      params.set('slug', comicFilter.slug);
    } else if (comicFilter.mode === 'list') {
      params.set('mode', 'list');
      params.set('type', comicFilter.slug);
    } else {
      params.set('mode', 'home');
    }

    adminFetch(`/api/external/otruyen?${params.toString()}`)
      .then((res) => setComicItems(res.items || []))
      .catch((err) => notify(err.message, true))
      .finally(() => setComicLoading(false));
  };

  const fetchMovies = () => {
    setMovieLoading(true);
    const params = new URLSearchParams({
      type: movieType,
      provider: movieProvider,
      page: String(moviePage)
    });
    if (movieQuery.trim()) params.set('keyword', movieQuery.trim());

    adminFetch(`/api/external/movies?${params.toString()}`)
      .then((res) => setMovieItems(res.items || []))
      .catch((err) => notify(err.message, true))
      .finally(() => setMovieLoading(false));
  };

  useEffect(() => {
    if (sourceTab === 'otruyen') fetchComics();
  }, [sourceTab, storyProvider, comicFilter, comicQuery, comicPage]);

  useEffect(() => {
    if (sourceTab === 'movies') fetchMovies();
  }, [sourceTab, movieProvider, movieType, movieQuery, moviePage]);

  const handleAiDownloadImagesAndImport = async (slug, explicitProvider = '') => {
    if (!slug) return;
    if (aiPollRef.current) clearInterval(aiPollRef.current);
    setBusySlug(slug);
    setAiDownloadJob({
      status: 'running',
      percent: 6,
      phase: '🤖 AI đang đọc trang truyện tranh & dò toàn bộ ảnh...',
      downloadedFiles: 0,
      previewImages: []
    });

    try {
      const res = await adminFetch('/api/admin/import-story-link', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          provider: explicitProvider || storyProvider,
          targetMode: 'new',
          maxChapters: Number(aiDownloadChapters) || 15,
          downloadOffline: true
        })
      });

      if (res.jobId) {
        aiPollRef.current = setInterval(async () => {
          try {
            const p = await adminFetch(`/api/admin/import-story-link/progress/${res.jobId}`);
            if (!p.job) return;
            setAiDownloadJob(p.job);
            if (p.job.status === 'success' || p.job.status === 'error') {
              clearInterval(aiPollRef.current);
              aiPollRef.current = null;
              setBusySlug(null);
              if (p.job.status === 'success') {
                notify(p.job.phase || 'Đã tải ảnh truyện tranh & nhập lên Web!');
                fetchComics();
                onReloadAll();
              } else {
                notify(p.job.error || 'Lỗi tải ảnh truyện tranh!', true);
              }
            }
          } catch {
            // Keep polling across transient blips
          }
        }, 650);
      } else {
        setBusySlug(null);
      }
    } catch (err) {
      setBusySlug(null);
      setAiDownloadJob({ status: 'error', percent: 100, phase: 'Thất bại', error: err.message });
      notify(err.message, true);
    }
  };

  const handleImportComic = async (slug, explicitProvider = '') => {
    if (!slug) return;
    setBusySlug(slug);
    try {
      const res = await adminFetch('/api/admin/external/import-otruyen', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          provider: explicitProvider || storyProvider,
          vipLastCount: Number(vipLastCount) || 0,
          vipEarlyHours: Number(vipEarlyHours) || 48,
          announce
        })
      });
      notify(res.message);
      setDirectSlug('');
      fetchComics();
      onReloadAll();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setBusySlug(null);
    }
  };

  const handleImportMovie = async (slug) => {
    if (!slug) return;
    setBusySlug(slug);
    setMovieImportElapsed(0);
    setMovieImportStartedAt(Date.now());
    try {
      const res = await adminFetch('/api/admin/external/import-movie', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          provider: movieProvider,
          vipLastCount: Number(vipLastCount) || 0,
          vipEarlyHours: Number(vipEarlyHours) || 48,
          announce
        })
      });
      notify(res.message);
      setDirectSlug('');
      fetchMovies();
      onReloadAll();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setBusySlug(null);
      setMovieImportStartedAt(null);
    }
  };

  const handleQuickPack = async () => {
    setQuickPackBusy(true);
    try {
      const res = await adminFetch('/api/admin/external/quick-pack', {
        method: 'POST',
        body: JSON.stringify({ vipLastCount: Number(vipLastCount) || 0 })
      });
      notify(res.message);
      if (sourceTab === 'otruyen') fetchComics();
      else fetchMovies();
      onReloadAll();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setQuickPackBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & 1-Click Quick Pack */}
      <div className="admin-card rounded-2xl p-6 border border-amber-400/30 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <Globe className="w-4 h-4" /> TRUNG TÂM ĐỒNG BỘ API TRUYỆNGG (OTRUYEN) & PHIM 3D (KKPHIM/OPHIM)
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-1">
            Lấy Truyện Tranh & Phim Hoạt Hình 3D Tự Động 1-Click
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Tự động đồng bộ bìa, mô tả, toàn bộ danh sách chương ảnh CDN & link phát phim HLS/Embed kèm khóa VIP Đọc/Xem Trước.
          </p>
        </div>

        <button
          onClick={handleQuickPack}
          disabled={quickPackBusy}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg hover:opacity-95 cursor-pointer disabled:opacity-50"
        >
          <Zap className="w-4 h-4" />
          {quickPackBusy ? 'Đang nạp gói 12 bộ...' : '⚡ Nạp Nhanh 6 Truyện Manhua + 6 Phim 3D Hot'}
        </button>
      </div>

      {/* VIP Lock & Direct Slug Settings */}
      <div className="admin-card rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold text-amber-300 mb-1 flex items-center gap-1">
            <Crown className="w-3.5 h-3.5" /> Khóa VIP X chương/tập mới nhất
          </label>
          <input
            type="number"
            min="0"
            max="50"
            value={vipLastCount}
            onChange={(e) => setVipLastCount(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-300 mb-1">
            Mở Free sau (giờ)
          </label>
          <input
            type="number"
            min="1"
            max="720"
            value={vipEarlyHours}
            onChange={(e) => setVipEarlyHours(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
          />
        </div>

        <div className="md:col-span-2 flex items-center gap-2 pb-2">
          <input
            id="announceCheck"
            type="checkbox"
            checked={announce}
            onChange={(e) => setAnnounce(e.target.checked)}
            className="accent-amber-400 w-4 h-4 cursor-pointer"
          />
          <label htmlFor="announceCheck" className="text-xs font-bold text-slate-200 cursor-pointer">
            Phát Thông Báo Mới
          </label>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!directSlug.trim()) return;
            if (sourceTab === 'otruyen') handleImportComic(directSlug.trim());
            else handleImportMovie(directSlug.trim());
          }}
          className="md:col-span-5 flex gap-2"
        >
          <input
            type="text"
            value={directSlug}
            onChange={(e) => setDirectSlug(e.target.value)}
            placeholder={
              sourceTab === 'otruyen'
                ? 'Dán link MangaDex /title/... hoặc slug truyện...'
                : 'Dán link hoặc slug Phim (VD: tien-nghich)'
            }
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
          />
          <button
            type="submit"
            disabled={Boolean(busySlug)}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            {sourceTab === 'movies' && movieImportStartedAt
              ? `Đang tải phim · ${formatElapsed(movieImportElapsed)}`
              : sourceTab === 'otruyen'
                ? 'Tải Truyện Từ Link'
                : 'Tải Phim Từ Link'}
          </button>
        </form>
      </div>

      {/* Switch Source: OTruyen vs KKPhim/OPhim */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setSourceTab('otruyen')}
          className={`px-5 py-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
            sourceTab === 'otruyen'
              ? 'bg-fuchsia-500 text-white shadow-lg'
              : 'bg-slate-900 text-slate-300 border border-white/10'
          }`}
        >
          <BookOpen className="w-4 h-4" /> Kho Truyện Tiếng Việt (3 Nguồn API Trực Tuyến)
        </button>

        <button
          onClick={() => setSourceTab('movies')}
          className={`px-5 py-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
            sourceTab === 'movies'
              ? 'bg-cyan-500 text-slate-950 shadow-lg'
              : 'bg-slate-900 text-slate-300 border border-white/10'
          }`}
        >
          <Film className="w-4 h-4" /> Kho Phim Hoạt Hình 3D (KKPhim / OPhim API)
        </button>
      </div>

      {/* ==================== TAB A: OTRUYEN COMICS ==================== */}
      {sourceTab === 'otruyen' && (
        <div className="admin-card rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              {STORY_PROVIDERS.map((prov) => (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => {
                    setStoryProvider(prov.id);
                    setComicPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                    storyProvider === prov.id
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-slate-950 text-slate-300 border border-white/10 hover:bg-slate-800'
                  }`}
                >
                  {prov.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold">Số chap AI tải ảnh về máy:</span>
              <select
                value={aiDownloadChapters}
                onChange={(e) => setAiDownloadChapters(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-cyan-400/40 text-cyan-300 font-extrabold text-xs"
              >
                <option value={5}>5 chap đầu</option>
                <option value={15}>15 chap đầu</option>
                <option value={30}>30 chap đầu</option>
                <option value={0}>Toàn bộ chap</option>
              </select>
            </div>
          </div>

          {aiDownloadJob && (
            <div className="rounded-2xl p-4 bg-slate-950/90 border border-cyan-400/35 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-cyan-300">{aiDownloadJob.phase}</span>
                <span className="text-sm font-black text-white">{Math.round(aiDownloadJob.percent || 0)}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${aiDownloadJob.status === 'error' ? 'bg-rose-500' : aiDownloadJob.status === 'success' ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-fuchsia-500'}`}
                  style={{ width: `${Math.min(100, aiDownloadJob.percent || 0)}%` }}
                />
              </div>
              {Array.isArray(aiDownloadJob.previewImages) && aiDownloadJob.previewImages.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pt-1">
                  {aiDownloadJob.previewImages.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt="Comic page"
                      className="w-12 h-16 object-cover rounded border border-fuchsia-400/40 shrink-0"
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {COMIC_FILTERS.map((f) => {
                const active = !comicQuery && comicFilter.label === f.label;
                return (
                  <button
                    key={f.label}
                    onClick={() => {
                      setComicQuery('');
                      setComicSearchInput('');
                      setComicPage(1);
                      setComicFilter(f);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-fuchsia-500 text-white'
                        : 'bg-slate-900 text-slate-300 border border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setComicPage(1);
                setComicQuery(comicSearchInput);
              }}
              className="flex gap-2 w-full sm:w-auto"
            >
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={comicSearchInput}
                  onChange={(e) => setComicSearchInput(e.target.value)}
                  placeholder="Tìm tên truyện trên API đang chọn..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-fuchsia-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Tìm
              </button>
            </form>
          </div>

          {comicLoading ? (
            <div className="py-12 text-center text-xs font-bold text-fuchsia-300 animate-pulse">
              Đang tải...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {comicItems.map((it) => {
                const isBusy = busySlug === it.slug;
                return (
                  <div
                    key={it.slug}
                    className="rounded-2xl bg-slate-900/90 border border-white/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[2/2.7] bg-slate-950">
                        <img
                          src={it.cover}
                          alt={it.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-fuchsia-300 text-[10px] font-bold">
                          {it.latestChapter}
                        </span>
                        {it.importedStoryId && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-black flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> Đã Nhập
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <h3 className="text-xs font-extrabold text-white line-clamp-2">{it.title}</h3>
                        <p className="text-[10px] text-slate-400 mt-1 truncate">
                          {(it.genres || []).slice(0, 2).join(', ') || it.status}
                        </p>
                      </div>
                    </div>

                    <div className="px-3 pb-3 space-y-1.5">
                      <button
                        onClick={() => handleImportComic(it.slug, it.provider || storyProvider)}
                        disabled={isBusy}
                        className={`w-full py-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                          it.importedStoryId
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30'
                            : 'bg-fuchsia-500 hover:bg-fuchsia-400 text-white'
                        }`}
                      >
                        {isBusy ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Đang xử lý...
                          </>
                        ) : it.importedStoryId ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5" /> Cập Nhật Nhanh
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" /> Nhập Nhanh Vào Web
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAiDownloadImagesAndImport(it.slug, it.provider || storyProvider)}
                        disabled={isBusy}
                        className="w-full py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <ImageIcon className="w-3 h-3" />
                        {it.type === 'novel' ? '🤖 Tải Chữ Offline & Nhập' : '🤖 AI Đọc & Tải Ảnh Nhập Web'}
                      </button>
                      {it.importedStoryId && (
                        <a
                          href={`/api/stories/${it.importedStoryId}/download?format=${it.type === 'comic' ? 'json' : 'txt'}&limit=50`}
                          download
                          className="w-full py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[10px] font-extrabold flex items-center justify-center gap-1 hover:bg-amber-500/25"
                        >
                          <Download className="w-3 h-3" /> Tải Xuống Máy
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              disabled={comicPage <= 1 || comicLoading}
              onClick={() => setComicPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Trang trước
            </button>
            <span className="text-xs font-extrabold text-fuchsia-300">Trang {comicPage}</span>
            <button
              disabled={comicLoading || comicItems.length === 0}
              onClick={() => setComicPage((p) => p + 1)}
              className="px-4 py-2 rounded-xl bg-fuchsia-500 text-white disabled:opacity-40 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              Trang tiếp <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== TAB B: KKPHIM / OPHIM 3D MOVIES ==================== */}
      {sourceTab === 'movies' && (
        <div className="admin-card rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              {STORY_PROVIDERS.map((prov) => (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => {
                    setStoryProvider(prov.id);
                    setComicPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                    storyProvider === prov.id
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-slate-950 text-slate-300 border border-white/10 hover:bg-slate-800'
                  }`}
                >
                  {prov.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold">Số chap AI tải ảnh về máy:</span>
              <select
                value={aiDownloadChapters}
                onChange={(e) => setAiDownloadChapters(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-cyan-400/40 text-cyan-300 font-extrabold text-xs"
              >
                <option value={5}>5 chap đầu</option>
                <option value={15}>15 chap đầu</option>
                <option value={30}>30 chap đầu</option>
                <option value={0}>Toàn bộ chap</option>
              </select>
            </div>
          </div>

          {aiDownloadJob && (
            <div className="rounded-2xl p-4 bg-slate-950/90 border border-cyan-400/35 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-cyan-300">{aiDownloadJob.phase}</span>
                <span className="text-sm font-black text-white">{Math.round(aiDownloadJob.percent || 0)}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${aiDownloadJob.status === 'error' ? 'bg-rose-500' : aiDownloadJob.status === 'success' ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-fuchsia-500'}`}
                  style={{ width: `${Math.min(100, aiDownloadJob.percent || 0)}%` }}
                />
              </div>
              {Array.isArray(aiDownloadJob.previewImages) && aiDownloadJob.previewImages.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pt-1">
                  {aiDownloadJob.previewImages.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt="Comic page"
                      className="w-12 h-16 object-cover rounded border border-fuchsia-400/40 shrink-0"
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={movieProvider}
                onChange={(e) => {
                  setMovieProvider(e.target.value);
                  setMovieQuery('');
                  setMovieSearchInput('');
                  setMoviePage(1);
                }}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs font-bold text-cyan-300"
                aria-label="Nguồn API phim"
              >
                <option value="kkophim">KKPhim + OPhim</option>
                <option value="nguonc">Nguonc</option>
              </select>
              {MOVIE_FILTERS.map((f) => {
                const active = !movieQuery && movieType === f.type;
                return (
                  <button
                    key={f.type}
                    onClick={() => {
                      setMovieQuery('');
                      setMovieSearchInput('');
                      setMoviePage(1);
                      setMovieType(f.type);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setMoviePage(1);
                setMovieQuery(movieSearchInput);
              }}
              className="flex gap-2 w-full sm:w-auto"
            >
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={movieSearchInput}
                  onChange={(e) => setMovieSearchInput(e.target.value)}
                  placeholder="Tìm phim (VD: Tiên Nghịch, Đấu Phá...)"
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Tìm
              </button>
            </form>
          </div>

          {movieLoading ? (
            <div className="py-12 text-center text-xs font-bold text-cyan-300 animate-pulse">
              Đang tải...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {movieItems.map((mv) => {
                const isBusy = busySlug === mv.slug;
                return (
                  <div
                    key={mv.slug}
                    className="rounded-2xl bg-slate-900/90 border border-white/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[2/2.7] bg-slate-950">
                        <img
                          src={mv.poster}
                          alt={mv.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-cyan-300 text-[10px] font-bold">
                          {mv.episodeCurrent}
                        </span>
                        {mv.importedMovieId && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-black flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> Đã Nhập
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <h3 className="text-xs font-extrabold text-white line-clamp-2">{mv.title}</h3>
                        <p className="text-[10px] text-slate-400 mt-1 truncate">
                          {mv.year} • {mv.quality} • {mv.lang}
                        </p>
                      </div>
                    </div>

                    <div className="px-3 pb-3">
                      <button
                        onClick={() => handleImportMovie(mv.slug)}
                        disabled={isBusy}
                        className={`w-full py-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                          mv.importedMovieId
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30'
                            : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                        }`}
                      >
                        {isBusy ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Đang đồng bộ...
                          </>
                        ) : mv.importedMovieId ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5" /> Cập Nhật Tập
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" /> Nhập Phim
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              disabled={moviePage <= 1 || movieLoading}
              onClick={() => setMoviePage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Trang trước
            </button>
            <span className="text-xs font-extrabold text-cyan-300">Trang {moviePage}</span>
            <button
              disabled={movieLoading || movieItems.length === 0}
              onClick={() => setMoviePage((p) => p + 1)}
              className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 disabled:opacity-40 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              Trang tiếp <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
