import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { BookOpen, Search, Crown, Eye, Globe, ChevronLeft, ChevronRight, Sparkles, PenTool } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

const STORY_API_PROVIDERS = [
  { id: 'mangadex_vi', label: '🎨 Truyện Tranh (MangaDex VI)', typeLabel: '🎨 Tranh' },
  { id: 'truyenqq_vi', label: '🔥 Truyện Tranh Hot (TruyenQQ Việt)', typeLabel: '🎨 Tranh' },
  { id: 'metruyen_vi', label: '📖 Truyện Chữ Tiên Hiệp (Mê Truyện)', typeLabel: '📖 Chữ' },
  { id: 'wattpad_vi', label: '📚 Truyện Chữ Việt (Wattpad API)', typeLabel: '📖 Chữ' }
];

const OTRUYEN_QUICK_CATS = [
  { label: '🔥 Mới Cập Nhật', mode: 'home', slug: '' },
  { label: '⚔️ Manhua Trung Quốc', mode: 'category', slug: 'manhua' },
  { label: '🐉 Tiên Hiệp / Võ Hiệp', mode: 'category', slug: 'tu-tien' },
  { label: '🏮 Cổ Trang', mode: 'category', slug: 'co-trang' },
  { label: '🌌 Huyền Huyễn', mode: 'category', slug: 'huyen-huyen' },
  { label: '⚡ Chuyển Sinh', mode: 'category', slug: 'chuyen-sinh' },
  { label: '💥 Hành Động', mode: 'category', slug: 'action' },
  { label: '✅ Đã Hoàn Thành', mode: 'list', slug: 'hoan-thanh' }
];

export default function StoriesPage() {
  const { stories, refreshContent, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sort = searchParams.get('sort') || 'all';
  const filter = searchParams.get('filter') || '';
  const urlGenre = searchParams.get('genre') || '';
  const urlType = searchParams.get('type') || '';

  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState(urlGenre || 'Tất cả');

  // Live 3-Source Vietnamese Story API Catalog State
  const [extProvider, setExtProvider] = useState(urlType === 'novel' ? 'metruyen_vi' : 'mangadex_vi');
  const [extCat, setExtCat] = useState(OTRUYEN_QUICK_CATS[0]);
  const [extKeyword, setExtKeyword] = useState('');
  const [extQuery, setExtQuery] = useState('');
  const [extPage, setExtPage] = useState(1);
  const [extItems, setExtItems] = useState([]);
  const [extLoading, setExtLoading] = useState(false);
  const [openingSlug, setOpeningSlug] = useState(null);

  useEffect(() => {
    if (urlType === 'novel' && extProvider === 'mangadex_vi') {
      setExtProvider('metruyen_vi');
      setExtPage(1);
    } else if (urlType === 'comic' && extProvider !== 'mangadex_vi') {
      setExtProvider('mangadex_vi');
      setExtPage(1);
    }
  }, [urlType]);

  useEffect(() => {
    let mounted = true;
    setExtLoading(true);
    const params = new URLSearchParams({
      provider: extProvider,
      page: String(extPage)
    });
    if (extQuery.trim()) {
      params.set('keyword', extQuery.trim());
    } else if (extCat.mode === 'category') {
      params.set('mode', 'category');
      params.set('slug', extCat.slug);
    } else if (extCat.mode === 'list') {
      params.set('mode', 'list');
      params.set('type', extCat.slug);
    } else {
      params.set('mode', 'home');
    }

    apiFetch(`/api/external/otruyen?${params.toString()}`)
      .then((res) => {
        if (mounted) setExtItems(res.items || []);
      })
      .catch(() => {
        if (mounted) setExtItems([]);
      })
      .finally(() => {
        if (mounted) setExtLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [extProvider, extCat, extQuery, extPage]);

  const handleOpenOTruyen = async (item) => {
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
          provider: item.provider || extProvider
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

  const allGenres = ['Tất cả', ...new Set(stories.flatMap((s) => s.genres || []))];

  let filtered = stories.filter((s) => {
    const matchType = !urlType || (s.type || 'novel') === urlType;
    const matchSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.author.toLowerCase().includes(search.toLowerCase());
    const activeG = urlGenre || selectedGenre;
    const matchGenre = activeG === 'Tất cả' || (s.genres || []).includes(activeG);
    return matchType && matchSearch && matchGenre;
  });

  let heading =
    urlType === 'comic'
      ? 'KHO TRUYỆN TRANH MÀU (MANHUA)'
      : urlType === 'novel'
      ? 'THƯ VIỆN TRUYỆN CHỮ TIÊN HIỆP'
      : 'TỔNG HỢP TRUYỆN TRANH & TRUYỆN CHỮ';
  if (sort === 'top') {
    filtered = [...filtered].sort((a, b) => (b.views || 0) - (a.views || 0));
    heading = 'BẢNG XẾP HẠNG TRUYỆN ĐỌC NHIỀU NHẤT';
  } else if (sort === 'full') {
    filtered = filtered.filter(
      (s) => s.status === 'Hoàn Thành' || (s.genres || []).includes('Hoàn Thành')
    );
    heading = 'TRUYỆN ĐÃ HOÀN THÀNH (FULL)';
  } else if (sort === 'vip') {
    filtered = filtered.filter((s) => s.hasVipEarly);
    heading = 'TRUYỆN CÓ CHƯƠNG VIP ĐỌC TRƯỚC';
  } else if (sort === 'new') {
    heading = 'TRUYỆN MỚI CẬP NHẬT CHƯƠNG';
  }

  return (
    <div className="space-y-8 pb-16">
      {/* ==================== 1. TRUYỆN TRÊN HỆ THỐNG TEMV (Ẩn khi bấm thẳng vào Kho Truyện để hiện Kho Truyện ngay đầu trang) ==================== */}
      {filter !== 'catalog' && (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 border-b-2 border-amber-500 pb-1.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h1 className="text-lg sm:text-xl font-extrabold text-white uppercase">{heading}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <Link
              to="/viet-truyen"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#111216] text-xs font-black flex items-center gap-1.5 shadow hover:opacity-95 shrink-0"
            >
              <PenTool className="w-3.5 h-3.5" />
              Viết Truyện
            </Link>
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Lọc truyện đã ghim trên hệ thống..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#181a22] border border-[#2a2e3d] focus:border-amber-500/60 outline-none text-xs text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {allGenres.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGenre(g)}
              className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                (urlGenre || selectedGenre) === g
                  ? 'bg-[#d99b1e] text-[#111216]'
                  : 'bg-[#181a22] text-gray-300 border border-[#272b38] hover:bg-[#222634]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((story, idx) => (
            <Link
              key={story.id}
              to={`/stories/${story.id}`}
              className="hh-card rounded-2xl p-4 flex gap-4 group"
            >
              <div className="relative w-28 h-38 rounded-xl overflow-hidden shrink-0">
                <img
                  src={story.cover}
                  alt={story.title}
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/assets/skins/skin_default.jpg';
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {sort === 'top' && (
                  <span className="absolute top-1.5 left-1.5 w-6 h-6 rounded-md bg-amber-500 text-[#111216] font-black text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                )}
                {story.hasVipEarly && (
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-amber-500 text-[#111216] text-[9px] font-black flex items-center gap-0.5">
                    <Crown className="w-2.5 h-2.5" /> VIP
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <span
                    className={`inline-block mb-1 px-2 py-0.2 rounded text-[10px] font-black ${
                      story.type === 'comic'
                        ? 'bg-fuchsia-500/20 text-fuchsia-300'
                        : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {story.type === 'comic' ? '🎨 Truyện Tranh' : '📖 Truyện Chữ'}
                  </span>
                  {story.isUserAuthored && (
                    <span className="inline-block mb-1 ml-1 px-2 py-0.2 rounded text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/30">
                      ✍️ Sáng Tác
                    </span>
                  )}
                  <h3 className="text-base font-extrabold text-white group-hover:text-amber-400 transition line-clamp-1">
                    {story.title}
                  </h3>
                  <p className="text-xs text-amber-400 mt-0.5">Tác giả: {story.author}</p>
                  <p className="text-xs text-gray-400 line-clamp-3 mt-2 leading-relaxed">
                    {story.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-[#242836]">
                  <span className="font-bold text-gray-300">
                    {story.chapterCount || story.chapters?.length || 0} Chương
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {story.views?.toLocaleString('vi-VN')}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
      )}

      {/* ==================== 2. KHO TRUYỆN (3 NGUỒN API TIẾNG VIỆT) ==================== */}
      <section className="hh-surface rounded-2xl p-5 sm:p-6 space-y-5 border border-fuchsia-500/25">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg sm:text-xl font-black text-white">
                Kho Truyện
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {STORY_API_PROVIDERS.map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => {
                      setExtProvider(prov.id);
                      setExtPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                      extProvider === prov.id
                        ? 'bg-amber-500 text-[#111216] shadow'
                        : 'bg-[#171923] text-gray-300 border border-white/10 hover:bg-[#222534]'
                    }`}
                  >
                    {prov.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setExtPage(1);
                setExtQuery(extKeyword);
              }}
              className="flex items-center gap-2 w-full sm:w-auto"
            >
              <input
                type="text"
                value={extKeyword}
                onChange={(e) => setExtKeyword(e.target.value)}
                placeholder="Tìm truyện (VD: Tiên Nghịch, Phàm Nhân, Đấu Phá...)"
                className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-[#13151d] border border-[#2c3040] focus:border-fuchsia-400 outline-none text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold shrink-0 cursor-pointer"
              >
                Tìm Truyện
              </button>
            </form>
          </div>

          {/* Quick Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {OTRUYEN_QUICK_CATS.map((cat) => {
              const active = !extQuery && extCat.label === cat.label;
              return (
                <button
                  key={cat.label}
                  onClick={() => {
                    setExtQuery('');
                    setExtKeyword('');
                    setExtPage(1);
                    setExtCat(cat);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                    active
                      ? 'bg-fuchsia-500 text-white shadow'
                      : 'bg-[#171923] text-gray-300 border border-white/10 hover:bg-[#222534]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {extLoading ? (
            <div className="py-12 text-center text-xs font-bold text-fuchsia-300 animate-pulse">
              Đang tải...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {extItems.map((it) => (
                <button
                  key={it.slug}
                  onClick={() => handleOpenOTruyen(it)}
                  disabled={openingSlug === it.slug}
                  className="hh-card rounded-2xl overflow-hidden text-left group flex flex-col justify-between cursor-pointer"
                >
                  <div className="relative aspect-[2/2.8] w-full overflow-hidden bg-[#12141c]">
                    <img
                      src={it.cover}
                      alt={it.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = '/assets/skins/skin_default.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-fuchsia-300 text-[10px] font-extrabold">
                      {it.latestChapter}
                    </span>
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-amber-300 text-[9px] font-black">
                      {it.type === 'novel' ? '📖 Chữ' : '🎨 Tranh'}
                    </span>
                    {openingSlug === it.slug && (
                      <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[11px] font-extrabold text-amber-300 p-2 text-center">
                        ⚡ Đang mở...
                      </div>
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <h3 className="text-xs sm:text-[13px] font-extrabold text-white group-hover:text-fuchsia-300 line-clamp-2">
                      {it.title}
                    </h3>
                    <p className="text-[10px] font-semibold text-amber-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> +Tu Vi & Tinh Thạch
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              disabled={extPage <= 1 || extLoading}
              onClick={() => setExtPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl bg-[#1b1e28] disabled:opacity-35 text-xs font-bold text-gray-200 flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Trang trước
            </button>
            <span className="text-xs font-extrabold text-fuchsia-300">Trang {extPage}</span>
            <button
              disabled={extLoading || extItems.length === 0}
              onClick={() => setExtPage((p) => p + 1)}
              className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-35 text-xs font-extrabold text-white flex items-center gap-1 cursor-pointer"
            >
              Trang tiếp <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
    </div>
  );
}
