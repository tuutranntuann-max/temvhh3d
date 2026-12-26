import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  BookMarked,
  Bell,
  BookOpen,
  LayoutGrid,
  Film,
  Radio,
  Calendar,
  CheckCircle2,
  Trophy,
  Star,
  Zap,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Info,
  LogOut,
  Crown,
  Dices,
  CalendarCheck,
  PlusSquare,
  Sparkles,
  Flame,
  Clock,
  X,
  Plus,
  PenTool,
  Bot,
  BadgeCheck,
  Users,
  ShoppingBag
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import IllustratedIcon from './IllustratedIcon';
import AvatarWithFrame from './AvatarWithFrame';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    setUser,
    logout,
    stories,
    movies,
    notifications,
    unreadCount,
    refreshContent,
    setAuthModalOpen,
    showToast
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activePopover, setActivePopover] = useState(null); // 'account' | 'notif' | 'bookshelf' | 'genres'
  const [bookshelfTab, setBookshelfTab] = useState('bookmarks'); // 'bookmarks' | 'history'
  const [accountSubView, setAccountSubView] = useState('main'); // 'main' | 'activities'
  const navRef = useRef(null);

  // Check if user is inside the secondary Movie section
  const isMovieSection = location.pathname.startsWith('/movies');

  useEffect(() => {
    const onClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const togglePopover = async (name) => {
    if (name === 'account' && !user) {
      setAuthModalOpen(true);
      return;
    }
    const next = activePopover === name ? null : name;
    setActivePopover(next);
    if (next === 'account') setAccountSubView('main');
    if (next === 'notif' && user && unreadCount > 0) {
      try {
        await apiFetch('/api/notifications/read-all', { method: 'POST' });
        refreshContent();
      } catch {}
    }
  };

  const handleDailyCheckIn = async () => {
    try {
      const res = await apiFetch('/api/game/checkin', { method: 'POST' });
      setUser(res.user);
      showToast(res.message);
      setActivePopover(null);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Search prioritizes Stories first!
  const searchResults =
    searchQuery.trim().length > 0
      ? [
          ...stories
            .filter(
              (s) =>
                s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.author.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .map((s) => ({
              id: s.id,
              title: s.title,
              sub: `Truyện Chữ • ${s.author}`,
              img: s.cover,
              to: `/stories/${s.id}`
            })),
          ...movies
            .filter((m) => m.title.toLowerCase().includes(searchQuery.toLowerCase()))
            .map((m) => ({
              id: m.id,
              title: m.title,
              sub: 'Phim Chuyển Thể 3D',
              img: m.poster,
              to: `/movies/${m.id}`
            }))
        ].slice(0, 7)
      : [];

  const storyGenres = [...new Set(stories.flatMap((s) => s.genres || []))];
  const movieGenres = [...new Set(movies.flatMap((m) => m.genres || []))];

  const bookmarkedItems = user
    ? [
        ...stories
          .filter((s) => (user.bookmarks || []).includes(s.id))
          .map((s) => ({ ...s, kind: 'Truyện', to: `/stories/${s.id}`, thumb: s.cover })),
        ...movies
          .filter((m) => (user.bookmarks || []).includes(m.id))
          .map((m) => ({ ...m, kind: 'Phim', to: `/movies/${m.id}`, thumb: m.poster }))
      ]
    : [];

  const tienNgoc = user ? Math.floor((user.balance || 0) / 1000) : 0;

  return (
    <div ref={navRef} className="w-full z-40 relative">
      {/* ==================== TOP HEADER (TEMV NOVEL-FIRST DESIGN) ==================== */}
      <header className="bg-[#12141c] border-b border-amber-500/15">
        <div className="max-w-[1340px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Left: TEMV Brand Logo + Tagline */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <div className="h-11 w-32 overflow-hidden rounded-lg flex items-center justify-center bg-[#0f1014]">
              <img
                src="/assets/logo-temv.jpg"
                alt="TEMV"
                className="h-13 w-auto object-cover mix-blend-lighten group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="hidden xl:block border-l border-[#282c3a] pl-3">
              <p className="text-xs font-extrabold tracking-wide text-amber-400">THƯ VIỆN TRUYỆN TIÊN HIỆP</p>
              <p className="text-[11px] text-gray-400">Đọc Truyện • Tu Luyện • Phim Chuyển Thể</p>
            </div>
          </Link>

          {/* Center: Literary Search Bar */}
          <div className="relative flex-1 max-w-md order-3 md:order-2 w-full">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              <IllustratedIcon name="search" size={28} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isMovieSection
                  ? 'Tìm tên bộ phim chuyển thể...'
                  : 'Tìm tên truyện chữ, tác giả, tiên hiệp...'
              }
              className="w-full pl-11 pr-9 py-2.5 rounded-xl bg-[#1a1d27] border border-[#2c3142] focus:border-amber-500/60 outline-none text-xs sm:text-sm text-gray-100 placeholder-gray-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-[#181b24] border border-[#2e3346] rounded-2xl shadow-2xl overflow-hidden z-50">
                {searchResults.map((item) => (
                  <Link
                    key={item.id}
                    to={item.to}
                    onClick={() => setSearchQuery('')}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#232736] transition"
                  >
                    <img src={item.img} alt={item.title} className="w-9 h-12 rounded object-cover" />
                    <div>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="text-[11px] text-amber-400">{item.sub}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right: DISTINCTIVE TEMV CAPSULE BAR (Custom original layout, NOT 5 grey square boxes!) */}
          <div className="flex items-center gap-2.5 order-2 md:order-3 relative">
            {/* 1. Tủ Sách Capsule (Combines Bookmarks + Reading History cleanly) */}
            <button
              onClick={() => togglePopover('bookshelf')}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activePopover === 'bookshelf'
                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                  : 'bg-[#1a1d27] hover:bg-[#232735] border-[#2c3142] text-gray-200'
              }`}
            >
              <IllustratedIcon name="bookshelf" size={28} />
              <span className="hidden sm:inline">Tủ Truyện</span>
              {bookmarkedItems.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[10px]">
                  {bookmarkedItems.length}
                </span>
              )}
            </button>

            {/* 2. Quick Tinh Thạch / VIP Balance Pill */}
            {user && (
              <Link
                to="/vip"
                className="hidden lg:flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full bg-gradient-to-r from-[#241f14] to-[#1c202d] border border-amber-500/35 hover:border-amber-400 transition"
              >
                <span className="text-xs font-extrabold text-amber-300">
                  <img src="/assets/thuymac/items/linh_thach.png" alt="Linh Thạch" className="w-4 h-4 object-contain inline-block mr-1 align-middle" />
                  {(user.items?.linhThach || 0).toLocaleString('vi-VN')}
                </span>
                <span className="w-5 h-5 rounded-full bg-amber-500 text-[#111216] flex items-center justify-center">
                  <Plus className="w-3 h-3 stroke-[3]" />
                </span>
              </Link>
            )}
            {user && (
              <Link
                to="/ai-tokens"
                className="hidden xl:flex items-center gap-1.5 px-3 py-2 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-200 text-xs font-bold hover:bg-cyan-500/20 transition"
              >
                <IllustratedIcon name="ai" size={28} />
                <span>Token AI</span>
              </Link>
            )}

            {/* 3. Circular Glowing Notification Bell */}
            <button
              onClick={() => togglePopover('notif')}
              className={`relative w-10 h-10 rounded-full border flex items-center justify-center transition cursor-pointer ${
                activePopover === 'notif'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#1a1d27] hover:bg-[#232735] border-[#2c3142] text-gray-300'
              }`}
            >
              <IllustratedIcon name="notifications" size={28} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-[10px] font-black text-white flex items-center justify-center shadow">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* 4. Wide User Profile Capsule (Avatar + Name + Realm/Login) */}
            <button
              onClick={() => togglePopover('account')}
              className={`pl-1.5 pr-3.5 py-1.5 rounded-full border flex items-center gap-2.5 transition cursor-pointer ${
                activePopover === 'account'
                  ? 'bg-[#252938] border-amber-400 text-white'
                  : 'bg-[#1a1d27] hover:bg-[#232735] border-[#2c3142] text-gray-200'
              }`}
            >
              {user ? (
                <>
                  <AvatarWithFrame
                    src={user.avatar || '/assets/skins/standing_default.jpg'}
                    alt={user.displayName}
                    frameId={user.equippedFrame}
                    size={34}
                  />
                  <div className="text-left hidden sm:block">
                    <p className="text-xs font-bold text-white leading-none truncate max-w-[120px] flex items-center gap-1">
                      <span className="truncate">{user.displayName}</span>
                      {user.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" title="Tài khoản đã xác minh Tích Xanh" />}
                    </p>
                    <p className="text-[10px] font-semibold text-amber-400 leading-tight mt-0.5">
                      {user.realmId > 0 ? user.realm?.name : 'Tân Thủ'}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </>
              ) : (
                <>
                  <div className="w-7 h-7 rounded-full bg-amber-500 text-[#111216] font-black text-xs flex items-center justify-center">
                    ĐH
                  </div>
                  <span className="text-xs font-bold text-amber-300">Đăng Nhập</span>
                </>
              )}
            </button>

            {/* ==================== POPOVER: TỦ TRUYỆN (BOOKMARKS + LỊCH SỬ ĐỌC) ==================== */}
            <AnimatePresence>
              {activePopover === 'bookshelf' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="absolute right-0 top-[54px] w-80 sm:w-96 bg-[#181a22] border border-[#2d3244] rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="grid grid-cols-2 p-1.5 bg-[#12141b] border-b border-[#262a38] text-xs font-bold">
                    <button
                      onClick={() => setBookshelfTab('bookmarks')}
                      className={`py-2 rounded-xl cursor-pointer ${
                        bookshelfTab === 'bookmarks' ? 'bg-amber-500 text-[#111216]' : 'text-gray-400'
                      }`}
                    >
                      🔖 Đang Theo Dõi ({bookmarkedItems.length})
                    </button>
                    <button
                      onClick={() => setBookshelfTab('history')}
                      className={`py-2 rounded-xl cursor-pointer ${
                        bookshelfTab === 'history' ? 'bg-amber-500 text-[#111216]' : 'text-gray-400'
                      }`}
                    >
                      🕒 Lịch Sử Đọc/Xem
                    </button>
                  </div>

                  <div className="p-4 max-h-72 overflow-y-auto">
                    {bookshelfTab === 'bookmarks' ? (
                      bookmarkedItems.length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-6">
                          Tủ truyện đang trống. Hãy nhấn "Theo dõi" ở truyện hoặc phim bạn yêu thích!
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {bookmarkedItems.map((b) => (
                            <Link
                              key={b.id}
                              to={b.to}
                              onClick={() => setActivePopover(null)}
                              className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#232736]"
                            >
                              <img src={b.thumb} alt={b.title} className="w-10 h-13 rounded-lg object-cover" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{b.title}</p>
                                <p className="text-[10px] text-amber-400">
                                  {b.kind} • {b.status}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    ) : !user ? (
                      <p className="text-xs text-gray-400 text-center py-6">
                        Vui lòng đăng nhập để đồng bộ lịch sử đọc chương truyện.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs text-gray-300">
                        <div className="p-3 rounded-xl bg-[#12141c] flex items-center justify-between">
                          <span>📖 Chương truyện đã đọc:</span>
                          <span className="font-bold text-amber-400">{(user.readHistory || []).length} chương</span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#12141c] flex items-center justify-between">
                          <span>🎬 Tập phim đã xem:</span>
                          <span className="font-bold text-sky-400">{(user.watchHistory || []).length} tập</span>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* ==================== POPOVER: ACCOUNT & HOẠT ĐỘNG ==================== */}
              {activePopover === 'account' && user && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-[54px] w-[295px] bg-[#181a22] border border-[#2d3244] rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden z-50"
                >
                  {accountSubView === 'main' ? (
                    <div className="p-4 space-y-3">
                      <p className="text-center text-sm font-bold text-white truncate flex items-center justify-center gap-1.5">
                        <span>{user.displayName}</span>
                        {user.role === 'admin' && (
                          <span className="w-4 h-4 rounded-full bg-[#0866ff] text-white text-[10px] font-black inline-flex items-center justify-center">
                            ✓
                          </span>
                        )}
                      </p>

                      <div className="flex items-center gap-4 px-2 py-2 border-b border-[#272b3a]">
                        <AvatarWithFrame
                          src={user.avatar}
                          alt={user.displayName}
                          frameId={user.equippedFrame}
                          size={58}
                        />
                        <div className="space-y-1 text-xs font-bold">
                          <p className="text-[#f59e0b]">✨ Tu Vi: {(user.exp || 0).toLocaleString('vi-VN')}</p>
                          <p className="text-[#fbbf24]">
                            <img src="/assets/thuymac/items/linh_thach.png" alt="Linh Thạch" className="w-4 h-4 object-contain inline-block mr-1 align-middle" />
                            Tinh Thạch: {(user.items?.linhThach || 0).toLocaleString('vi-VN')}
                          </p>
                          <p className="text-emerald-400">🟢 Tiên Ngọc: {tienNgoc.toLocaleString('vi-VN')}</p>
                        </div>
                      </div>

                      <div className="space-y-1 text-sm font-semibold">
                        <button
                          onClick={() => {
                            setActivePopover(null);
                            navigate('/profile');
                          }}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-[#232634] flex items-center justify-between text-white cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-[#252938] flex items-center justify-center">
                              <Info className="w-4 h-4 text-amber-300" />
                            </span>
                            Trang Cá Nhân
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </button>

                        <button
                          onClick={() => setAccountSubView('activities')}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-[#232634] flex items-center justify-between text-white cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-[#252938] flex items-center justify-center">
                              <Zap className="w-4 h-4 text-purple-400" />
                            </span>
                            Hoạt Động Tu Luyện
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </button>

                        <button
                          onClick={() => {
                            setActivePopover(null);
                            navigate('/stories?sort=top');
                          }}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-[#232634] flex items-center justify-between text-white cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-[#252938] flex items-center justify-center">
                              <Trophy className="w-4 h-4 text-amber-400" />
                            </span>
                            Bảng Xếp Hạng Truyện
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </button>

                        <button
                          onClick={() => {
                            setActivePopover(null);
                            navigate('/shop');
                          }}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-emerald-500/10 flex items-center justify-between text-emerald-300 cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center">
                              <ShoppingBag className="w-4 h-4 text-emerald-400" />
                            </span>
                            Shop Bán Hàng &amp; Vé Xem Phim
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </button>

                        <button
                          onClick={() => {
                            setActivePopover(null);
                            navigate('/vip');
                          }}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-[#232634] flex items-center justify-between text-amber-300 cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-[#2e2616] flex items-center justify-center">
                              <Crown className="w-4 h-4 text-amber-400" />
                            </span>
                            Nạp Tiên Ngọc & Mua VIP
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </button>
                        <button
                          onClick={() => {
                            setActivePopover(null);
                            navigate('/ai-tokens');
                          }}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-cyan-500/10 flex items-center justify-between text-cyan-200 cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-cyan-500/10 flex items-center justify-center">
                              <Bot className="w-4 h-4 text-cyan-300" />
                            </span>
                            Mua Token AI
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </button>

                        <button
                          onClick={() => {
                            setActivePopover(null);
                            logout();
                          }}
                          className="w-full px-2.5 py-2.5 rounded-xl hover:bg-rose-500/15 flex items-center gap-3 text-gray-300 hover:text-rose-300 cursor-pointer"
                        >
                          <span className="w-8 h-8 rounded-full bg-[#252938] flex items-center justify-center">
                            <LogOut className="w-4 h-4" />
                          </span>
                          Đăng Xuất
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 space-y-2.5">
                      <button
                        onClick={() => setAccountSubView('main')}
                        className="w-full flex items-center gap-3 pb-3 border-b border-[#2c2f3a] text-base font-bold text-white cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4 text-gray-300" />
                        <span>Hoạt Động</span>
                      </button>

                      <button
                        onClick={() => {
                          setActivePopover(null);
                          navigate('/viet-truyen');
                        }}
                        className="w-full p-3 rounded-xl bg-[#1a2418] hover:bg-[#22301f] border border-[#2f5e27] flex items-center gap-3 text-[#4ade80] font-bold text-sm cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#244220] flex items-center justify-center">
                          <PenTool className="w-4 h-4 text-[#4ade80]" />
                        </span>
                        Viết Truyện & AI Tác Giả
                      </button>

                      <button
                        onClick={() => {
                          setActivePopover(null);
                          navigate('/tu-luyen?tab=quests');
                        }}
                        className="w-full p-3 rounded-xl bg-[#242016] hover:bg-[#2e281b] border border-[#59481d] flex items-center gap-3 text-[#facc15] font-bold text-sm cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#3a3016] flex items-center justify-center">
                          <CheckCircle2 className="w-4 h-4 text-[#fbbf24]" />
                        </span>
                        Nhiệm Vụ Hằng Ngày
                      </button>

                      <button
                        onClick={() => {
                          setActivePopover(null);
                          navigate('/tu-luyen?tab=world');
                        }}
                        className="w-full p-3 rounded-xl bg-[#16222a] hover:bg-[#1c2c36] border border-[#244c63] flex items-center gap-3 text-[#38bdf8] font-bold text-sm cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#1b3544] flex items-center justify-center">
                          <PlusSquare className="w-4 h-4 text-[#38bdf8]" />
                        </span>
                        Tiên Giới TEMV
                      </button>

                      <button
                        onClick={() => {
                          setActivePopover(null);
                          navigate('/tu-luyen?tab=realms');
                        }}
                        className="w-full p-3 rounded-xl bg-[#22172a] hover:bg-[#2c1d36] border border-[#56286e] flex items-center gap-3 text-[#c084fc] font-bold text-sm cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#371f47] flex items-center justify-center">
                          <Zap className="w-4 h-4 text-[#c084fc] fill-current" />
                        </span>
                        Độ Kiếp Đài
                      </button>

                      {user?.role === 'admin' && (
                        <button
                          onClick={handleDailyCheckIn}
                          className="w-full px-3 py-2.5 rounded-xl hover:bg-[#242630] flex items-center gap-3 text-white font-bold text-sm cursor-pointer"
                        >
                          <span className="w-8 h-8 rounded-full bg-[#262832] flex items-center justify-center">
                            <CalendarCheck className="w-4 h-4 text-gray-200" />
                          </span>
                          Điểm Danh
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setActivePopover(null);
                          navigate('/tu-luyen?tab=dothach');
                        }}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-[#242630] flex items-center gap-3 text-white font-bold text-sm cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#262832] flex items-center justify-center">
                          <Dices className="w-4 h-4 text-gray-200" />
                        </span>
                        Đổ Thạch
                      </button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* POPOVER: NOTIFICATIONS */}
              {activePopover === 'notif' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="absolute right-0 top-[54px] w-80 sm:w-96 bg-[#181a22] border border-[#2d3244] rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-[#262a38] flex items-center justify-between">
                    <span className="text-sm font-bold text-amber-400">🔔 Thông Báo Tiên Giới</span>
                    <span className="text-[11px] text-gray-400">{notifications.length} tin</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#232735]">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-3.5 hover:bg-[#202431] transition">
                        <p className="text-xs font-bold text-white">{n.title}</p>
                        <p className="text-xs text-gray-400 mt-1 leading-relaxed">{n.message}</p>
                        <p className="text-[10px] text-gray-500 mt-1">
                          {new Date(n.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ==================== CONDITIONAL SUB-NAVIGATION BAR ==================== */}
      {!isMovieSection ? (
        /* 1. DEFAULT MAIN NAVIGATION: WEB ĐỌC TRUYỆN LÀ CHÍNH! */
        <nav className="bg-[#161821] border-b border-[#252938] sticky top-0 z-30">
          <div className="max-w-[1340px] mx-auto px-4 flex items-center justify-between gap-2">
            <div className="flex items-center min-w-0 flex-1 overflow-x-auto no-scrollbar">
              {[
                { label: 'Trang Chủ', to: '/', icon: BookOpen, art: 'home', match: (p) => p === '/' },
                {
                  label: 'Kho Truyện',
                  to: '/stories?filter=catalog',
                  icon: PlusSquare,
                  art: 'catalog',
                  match: (p, s) => p === '/stories' && s.includes('filter=catalog')
                },
                {
                  label: 'Truyện Tranh',
                  to: '/stories?type=comic',
                  icon: Sparkles,
                  art: 'comic',
                  match: (p, s) => p === '/stories' && s.includes('type=comic')
                },
                {
                  label: 'Truyện Chữ',
                  to: '/stories?type=novel',
                  icon: BookMarked,
                  art: 'novel',
                  match: (p, s) => p === '/stories' && s.includes('type=novel')
                },
                {
                  label: 'Viết Truyện',
                  to: '/viet-truyen',
                  icon: PenTool,
                  art: 'author',
                  highlightAuthor: true,
                  match: (p) => p.startsWith('/viet-truyen')
                },
                { label: 'Thể Loại', isGenreDropdown: true, icon: LayoutGrid, art: 'genres' },
                {
                  label: 'BXH Truyện',
                  to: '/stories?sort=top',
                  icon: Trophy,
                  art: 'ranking',
                  match: (p, s) => p === '/stories' && s.includes('sort=top')
                },
                {
                  label: 'Truyện VIP',
                  to: '/stories?sort=vip',
                  icon: Crown,
                  art: 'vip',
                  match: (p, s) => p === '/stories' && s.includes('sort=vip')
                },
                {
                  label: 'Kho Phim',
                  to: '/movies?filter=catalog',
                  icon: Film,
                  art: 'movies',
                  match: (p, s) => p === '/movies' && s.includes('filter=catalog')
                },
                {
                  label: 'Phòng Chung',
                  to: '/phong-chung',
                  icon: Users,
                  art: 'featured',
                  highlight: true,
                  match: (p) => p.startsWith('/phong-chung')
                }
              ].map((tab, idx) => {
                if (tab.isGenreDropdown) {
                  return (
                    <div key="story-genres" className="relative shrink-0">
                      <button
                        onClick={() => togglePopover('genres')}
                        className="px-2.5 py-2.5 text-[10px] sm:text-[11px] font-semibold text-gray-300 hover:text-amber-300 flex items-center gap-1 transition cursor-pointer"
                      >
                        <IllustratedIcon name={tab.art} size={23} />
                        <span>{tab.label}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                      </button>
                      {activePopover === 'genres' && (
                        <div className="fixed sm:absolute left-4 sm:left-0 mt-1 w-64 bg-[#181b24] border border-[#2d3244] rounded-xl shadow-2xl p-3 grid grid-cols-2 gap-1.5 z-50">
                          {storyGenres.map((g) => (
                            <Link
                              key={g}
                              to={`/stories?genre=${encodeURIComponent(g)}`}
                              onClick={() => setActivePopover(null)}
                              className="px-3 py-2 rounded-lg text-xs font-semibold text-gray-200 hover:bg-[#252938] hover:text-amber-400 transition"
                            >
                              {g}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                const active = tab.match ? tab.match(location.pathname, location.search) : false;
                return (
                  <Link
                    key={idx}
                    to={tab.to}
                    className={`relative px-2.5 py-2.5 text-[10px] sm:text-[11px] font-semibold shrink-0 flex items-center gap-1 transition ${
                      active
                        ? 'text-amber-400 bg-[#1d202c]'
                        : tab.highlightAuthor
                        ? 'text-emerald-300 hover:text-emerald-200'
                        : tab.highlight
                        ? 'text-cyan-300 hover:text-cyan-200'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <IllustratedIcon name={tab.art} size={23} />
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-amber-400 rounded-full" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Secondary Switch Button to Open Movie Sub-Portal */}
            <Link
              to="/movies"
              className="my-1.5 ml-2 px-2.5 py-1.5 rounded-xl bg-[#202432] hover:bg-[#292e40] border border-[#343a4f] text-[10px] font-bold text-gray-200 hover:text-amber-300 flex items-center gap-1 shrink-0 transition"
            >
              <IllustratedIcon name="watch" size={22} />
              <span>Xem Phim 3D</span>
            </Link>
          </div>
        </nav>
      ) : (
        /* 2. MOVIE NAVIGATION BAR — ONLY APPEARS WHEN USER CLICKS INTO XEM PHIM! */
        <motion.nav
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#17181e] border-b border-[#252730] sticky top-0 z-30"
        >
          <div className="max-w-[1340px] mx-auto px-4 flex items-center overflow-x-auto no-scrollbar">
            {/* Back to Main Novel Portal Button */}
            <Link
              to="/"
              className="px-3 py-3 text-[11px] font-extrabold text-amber-400 hover:bg-[#22242e] border-r border-[#262833] flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Về Đọc Truyện</span>
            </Link>

            {[
              {
                label: 'Trang chủ Phim',
                to: '/movies',
                icon: Film,
                art: 'movies',
                match: (p, s) => p === '/movies' && !s
              },
              {
                label: 'Kho Phim',
                to: '/movies?filter=catalog',
                icon: PlusSquare,
                art: 'catalog',
                match: (_p, s) => s.includes('filter=catalog')
              },
              { label: 'Thể Loại', isMovieGenre: true, icon: LayoutGrid, art: 'genres' },
              {
                label: 'Phim Lẻ',
                to: '/movies?filter=single',
                icon: Film,
                art: 'watch',
                match: (_p, s) => s.includes('filter=single')
              },
              {
                label: 'Đang Chiếu',
                to: '/movies?filter=ongoing',
                icon: Radio,
                art: 'featured',
                match: (_p, s) => s.includes('filter=ongoing')
              },
              {
                label: 'Lịch Chiếu',
                to: '/movies?filter=schedule',
                icon: Calendar,
                art: 'schedule',
                match: (_p, s) => s.includes('filter=schedule')
              },
              {
                label: 'Hoàn Thành',
                to: '/movies?filter=completed',
                icon: CheckCircle2,
                art: 'completed',
                match: (_p, s) => s.includes('filter=completed')
              },
              {
                label: 'Top 10 Phim',
                to: '/movies?filter=top10',
                icon: Trophy,
                art: 'ranking',
                match: (_p, s) => s.includes('filter=top10')
              },
              {
                label: 'Đánh Giá Cao',
                to: '/movies?filter=rating',
                icon: Star,
                art: 'vip',
                match: (_p, s) => s.includes('filter=rating')
              },
              {
                label: 'Phòng Xem Chung',
                to: '/phong-chung',
                icon: Users,
                art: 'featured',
                match: (p) => p.startsWith('/phong-chung')
              }
            ].map((tab, idx) => {
              if (tab.isMovieGenre) {
                return (
                  <div key="movie-genres" className="relative shrink-0">
                    <button
                      onClick={() => togglePopover('genres')}
                      className="px-3 py-3 text-[11px] font-semibold text-gray-300 hover:text-white border-r border-[#23252e] flex items-center gap-1 cursor-pointer"
                    >
                      <IllustratedIcon name={tab.art} size={23} />
                      <span>Thể Loại</span>
                      <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                    {activePopover === 'genres' && (
                      <div className="fixed sm:absolute left-4 sm:left-0 mt-1 w-64 bg-[#1a1b22] border border-[#2d303b] rounded-xl shadow-2xl p-3 grid grid-cols-2 gap-1.5 z-50">
                        {movieGenres.map((g) => (
                          <Link
                            key={g}
                            to={`/movies?genre=${encodeURIComponent(g)}`}
                            onClick={() => setActivePopover(null)}
                            className="px-3 py-2 rounded-lg text-xs font-medium text-gray-300 hover:bg-[#272a35] hover:text-amber-400"
                          >
                            {g}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              const active = tab.match ? tab.match(location.pathname, location.search) : false;
              return (
                <Link
                  key={idx}
                  to={tab.to}
                  className={`relative px-3 py-3 text-[11px] font-semibold shrink-0 border-r border-[#23252e] flex items-center gap-1 transition ${
                    active ? 'text-[#f97316] bg-[#20222a]' : 'text-gray-200 hover:text-white hover:bg-[#20222a]'
                  }`}
                >
                  <IllustratedIcon name={tab.art} size={23} />
                  <span>{tab.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#f97316]" />
                  )}
                </Link>
              );
            })}
          </div>
        </motion.nav>
      )}
    </div>
  );
}
