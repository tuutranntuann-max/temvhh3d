import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShoppingBag, Search, ExternalLink, Sparkles, Star, Tag, TrendingUp,
  Loader2, Ticket, MapPin, Clock, Calendar, QrCode, Wallet, Copy, X, CheckCircle2
} from 'lucide-react';
import { api } from '../api';

const CATEGORIES = [
  { id: 'all', label: 'Tất Cả' },
  { id: 'figure', label: 'Mô Hình Anime / Tiên Hiệp' },
  { id: 'toy', label: 'Đồ Chơi & Lắp Ráp' },
  { id: 'accessory', label: 'Phụ Kiện & Đèn 3D' },
  { id: 'tech', label: 'Đồ Công Nghệ & Gaming' }
];

const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E'];
const SEAT_COLS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function ToyShopPage({ user, onOpenAuth, notify }) {
  const [section, setSection] = useState('products'); // 'products' | 'cinema' | 'my_tickets'

  // Shop Products state
  const [products, setProducts] = useState([]);
  const [config, setConfig] = useState({ commissionRate: 12, storeName: 'TEMV Shop' });
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [clickingId, setClickingId] = useState('');

  // Cinema Ticket state
  const [cinemaMovies, setCinemaMovies] = useState([]);
  const [cinemas, setCinemas] = useState([]);
  const [cinemaLoading, setCinemaLoading] = useState(false);
  const [myTickets, setMyTickets] = useState([]);

  // Booking Modal state
  const [bookingMovie, setBookingMovie] = useState(null);
  const [selectedCinemaId, setSelectedCinemaId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedTime, setSelectedTime] = useState('20:30');
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [payMethod, setPayMethod] = useState('qr'); // 'qr' | 'wallet'
  const [bookingBusy, setBookingBusy] = useState(false);
  const [pendingTicketOrder, setPendingTicketOrder] = useState(null);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [otherHeldSeats, setOtherHeldSeats] = useState([]);
  const [holdExpiresAt, setHoldExpiresAt] = useState(0);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(0);
  const [paySecondsLeft, setPaySecondsLeft] = useState(0);

  const formatCountdown = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  // Load real-time seat lock status whenever movie / cinema / date / time changes
  useEffect(() => {
    if (!bookingMovie || !selectedCinemaId) return;
    let alive = true;
    const fetchSeats = async () => {
      try {
        const qs = new URLSearchParams({
          movieId: bookingMovie.id,
          cinemaId: selectedCinemaId,
          showDate: selectedDate,
          showtime: selectedTime
        });
        const res = await api(`/api/cinema/seats/status?${qs.toString()}`);
        if (!alive) return;
        setBookedSeats(res?.bookedSeats || []);
        setOtherHeldSeats(
          (res?.heldSeats || [])
            .filter((h) => !user || h.userId !== user.id)
            .map((h) => h.seat)
        );
      } catch {}
    };
    fetchSeats();
    const t = setInterval(fetchSeats, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [bookingMovie?.id, selectedCinemaId, selectedDate, selectedTime, user?.id]);

  // 5-Minute Seat Hold Countdown Timer
  useEffect(() => {
    if (!holdExpiresAt || pendingTicketOrder) {
      setHoldSecondsLeft(0);
      return;
    }
    const tick = () => {
      const left = Math.ceil((holdExpiresAt - Date.now()) / 1000);
      if (left <= 0) {
        setHoldSecondsLeft(0);
        setHoldExpiresAt(0);
        setSelectedSeats([]);
        notify?.('⏰ Đã hết 5 phút giữ ghế! Các ghế bạn chọn đã tự động hủy giữ để người khác đặt.', 'error');
      } else {
        setHoldSecondsLeft(left);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [holdExpiresAt, pendingTicketOrder]);

  // 5-Minute QR Payment Countdown Timer
  useEffect(() => {
    const expIso = pendingTicketOrder?.expiresAt || pendingTicketOrder?.order?.expiresAt;
    if (!expIso) {
      setPaySecondsLeft(0);
      return;
    }
    const expMs = new Date(expIso).getTime();
    const tick = () => {
      const left = Math.ceil((expMs - Date.now()) / 1000);
      if (left <= 0) {
        setPaySecondsLeft(0);
        setPendingTicketOrder(null);
        setSelectedSeats([]);
        notify?.('⏰ Đã hết 5 phút thanh toán! Đơn giữ ghế đã tự động hủy và nhả ghế.', 'error');
      } else {
        setPaySecondsLeft(left);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [pendingTicketOrder]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api('/api/shop/products')
      .then((res) => {
        if (!active) return;
        setProducts(Array.isArray(res?.products) ? res.products : []);
        if (res?.config || res?.shopConfig) setConfig(res.config || res.shopConfig);
      })
      .catch((err) => notify?.(`Không tải được Shop: ${err.message}`, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [notify]);

  const loadCinema = async () => {
    setCinemaLoading(true);
    try {
      const res = await api('/api/cinema/movies');
      setCinemaMovies(res?.movies || []);
      setCinemas(res?.cinemas || []);
      if (res?.cinemas?.length && !selectedCinemaId) {
        setSelectedCinemaId(res.cinemas[0].id);
      }
    } catch (err) {
      notify?.(`Không tải được lịch chiếu rạp: ${err.message}`, 'error');
    } finally {
      setCinemaLoading(false);
    }
  };

  const loadMyTickets = async () => {
    if (!user) return;
    try {
      const res = await api('/api/cinema/my-tickets');
      setMyTickets(res?.tickets || []);
    } catch {}
  };

  useEffect(() => {
    if (section === 'cinema' && cinemaMovies.length === 0) {
      loadCinema();
    }
    if (section === 'my_tickets' && user) {
      loadMyTickets();
    }
  }, [section, user?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === 'all' || String(p.category || '').toLowerCase() === category;
      const matchSearch = !q
        || String(p.name || p.title || '').toLowerCase().includes(q)
        || String(p.description || '').toLowerCase().includes(q)
        || String(p.partner || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, category, search]);

  const handleBuyAffiliate = async (product) => {
    setClickingId(product.id);
    try {
      const res = await api(`/api/shop/products/${encodeURIComponent(product.id)}/click`, {
        method: 'POST'
      });
      const targetUrl = res?.affiliateUrl || res?.url || product.affiliateUrl;
      if (targetUrl) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, clicks: (item.clicks || 0) + 1 } : item))
      );
      notify?.(`Đang mở trang mua hàng chính hãng (${product.partner || 'Affiliate'})!`, 'success');
    } catch {
      if (product.affiliateUrl) window.open(product.affiliateUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setClickingId('');
    }
  };

  const activeCinema = cinemas.find((c) => c.id === selectedCinemaId) || cinemas[0] || {
    name: 'CGV Vincom',
    city: 'Hà Nội',
    standardPrice: 85000,
    vipPrice: 105000
  };

  const totalTicketPrice = selectedSeats.reduce((sum, s) => {
    const isVip = /^[DE]/.test(s);
    return sum + (isVip ? activeCinema.vipPrice : activeCinema.standardPrice);
  }, 0);

  const toggleSeat = async (seatId) => {
    if (bookedSeats.includes(seatId) || otherHeldSeats.includes(seatId)) return;
    if (!user) return onOpenAuth?.();
    const nextSeats = selectedSeats.includes(seatId)
      ? selectedSeats.filter((x) => x !== seatId)
      : selectedSeats.length < 8
        ? [...selectedSeats, seatId]
        : selectedSeats;
    setSelectedSeats(nextSeats);

    if (nextSeats.length === 0) {
      setHoldExpiresAt(0);
      api('/api/cinema/seats/release', {
        method: 'POST',
        body: JSON.stringify({
          movieId: bookingMovie?.id,
          cinemaId: selectedCinemaId,
          showDate: selectedDate,
          showtime: selectedTime
        })
      }).catch(() => {});
      return;
    }

    try {
      const res = await api('/api/cinema/seats/hold', {
        method: 'POST',
        body: JSON.stringify({
          movieId: bookingMovie?.id,
          cinemaId: selectedCinemaId,
          showDate: selectedDate,
          showtime: selectedTime,
          seats: nextSeats
        })
      });
      if (res?.expiresAt) setHoldExpiresAt(res.expiresAt);
    } catch (err) {
      notify?.(err.message, 'error');
      setSelectedSeats(selectedSeats);
    }
  };

  const handleConfirmBooking = async () => {
    if (!user) return onOpenAuth?.();
    if (!bookingMovie || selectedSeats.length === 0) {
      notify?.('Vui lòng chọn ít nhất 1 ghế ngồi!', 'error');
      return;
    }
    setBookingBusy(true);
    try {
      const res = await api('/api/cinema/book', {
        method: 'POST',
        body: JSON.stringify({
          movieId: bookingMovie.id,
          movieTitle: bookingMovie.title,
          moviePoster: bookingMovie.poster,
          cinemaId: activeCinema.id,
          showDate: selectedDate,
          showtime: selectedTime,
          seats: selectedSeats,
          paymentMethod: payMethod
        })
      });
      if (res.pending && res.order) {
        setPendingTicketOrder(res);
        notify?.(res.message, 'info');
      } else {
        setBookingMovie(null);
        setSelectedSeats([]);
        notify?.(res.message || 'Đặt vé xem phim thành công!', 'success');
        setSection('my_tickets');
        loadMyTickets();
      }
    } catch (err) {
      notify?.(err.message, 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleMarkTicketPaid = async () => {
    if (!pendingTicketOrder?.order?.id) return;
    setBookingBusy(true);
    try {
      await api(`/api/wallet/orders/${pendingTicketOrder.order.id}/mark-transferred`, {
        method: 'POST',
        body: JSON.stringify({ bankReferenceCode: `VE_${pendingTicketOrder.order.orderCode}` })
      });
      notify?.('📩 Đã gửi báo chuyển khoản! Admin sẽ xác nhận thanh toán và xuất mã vé cho bạn.', 'success');
      setPendingTicketOrder(null);
      setBookingMovie(null);
      setSelectedSeats([]);
      setSection('my_tickets');
      loadMyTickets();
    } catch (err) {
      notify?.(err.message, 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-[#141129] via-[#10182b] to-[#1e1427] p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              TEMV SHOP • KHO HÀNG CHÍNH HÃNG & ĐẶT VÉ XEM PHIM RẠP
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {config.storeName || 'TEMV Shop'}
            </h1>
            <p className="text-slate-300 text-sm">
              Mua sắm sản phẩm từ kho hàng đối tác chính hãng (Shopee, Lazada, TikTok Shop, AccessTrade) và đặt vé xem phim đang chiếu tại CGV, Lotte, Beta, Galaxy ngay trên web!
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="px-4 py-3 rounded-2xl bg-black/35 border border-white/10 text-center">
              <div className="text-xs text-slate-400">Sản phẩm kho</div>
              <div className="text-xl font-black text-cyan-300">{products.length}+</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-black/35 border border-amber-500/25 text-center">
              <div className="text-xs text-slate-400">Hoa hồng đối tác</div>
              <div className="text-xl font-black text-amber-300 flex items-center justify-center gap-1">
                <TrendingUp className="w-4 h-4" /> {config.commissionRate || 12}%
              </div>
            </div>
          </div>
        </div>

        {/* Main Section Switcher: Kho Hàng vs Đặt Vé Xem Phim vs Vé Của Tôi */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setSection('products')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition cursor-pointer ${
              section === 'products'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg'
                : 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10'
            }`}
          >
            <ShoppingBag className="w-4 h-4" /> Kho Hàng Shop
          </button>
          <button
            type="button"
            onClick={() => setSection('cinema')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition cursor-pointer ${
              section === 'cinema'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg'
                : 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10'
            }`}
          >
            <Ticket className="w-4 h-4" /> Đặt Vé Xem Phim Rạp (Đang Chiếu)
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) return onOpenAuth?.();
              setSection('my_tickets');
            }}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition cursor-pointer ${
              section === 'my_tickets'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg'
                : 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" /> Vé Của Tôi ({myTickets.length})
          </button>
        </div>
      </motion.div>

      {/* ==================== TAB 1: KHO HÀNG AFFILIATE ==================== */}
      {section === 'products' && (
        <>
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition border cursor-pointer ${
                    category === c.id
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/25'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm sản phẩm trong Shop..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:border-amber-400 text-sm text-white placeholder-slate-400 outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
              <p className="text-sm">Đang đồng bộ kho hàng sản phẩm từ API...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-white/10 bg-white/[0.03] text-slate-400">
              Không tìm thấy sản phẩm phù hợp với từ khóa của bạn.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filtered.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                  whileHover={{ y: -6 }}
                  className="group rounded-2xl border border-white/10 hover:border-amber-400/50 bg-[#0d1324] overflow-hidden flex flex-col shadow-lg hover:shadow-[0_14px_35px_rgba(245,158,11,0.18)] transition-all"
                >
                  <div className="relative aspect-square overflow-hidden bg-slate-900">
                    <img
                      src={item.image || '/assets/logo-temv.jpg'}
                      alt={item.name}
                      onError={(e) => { e.currentTarget.src = '/assets/logo-temv.jpg'; }}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    {item.discountPercent > 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black shadow">
                        -{item.discountPercent}%
                      </span>
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/75 backdrop-blur text-amber-300 text-[10px] font-bold border border-amber-400/30">
                      {item.partner || 'Shopee Affiliate'}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" /> {item.rating || '4.9'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Tag className="w-3 h-3" /> {item.clicks || 0} lượt mua
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white line-clamp-2 group-hover:text-amber-300 transition">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-white/10">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black text-amber-400">
                          {Number(item.price || 0).toLocaleString('vi-VN')}đ
                        </span>
                        {item.originalPrice > item.price && (
                          <span className="text-xs text-slate-500 line-through">
                            {Number(item.originalPrice).toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={clickingId === item.id}
                        onClick={() => handleBuyAffiliate(item)}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        {clickingId === item.id ? 'Đang chuyển trang...' : 'Mua Ngay (Ưu Đãi)'}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ==================== TAB 2: ĐẶT VÉ XEM PHIM RẠP ==================== */}
      {section === 'cinema' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#0d1324] border border-cyan-500/25">
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                🎬 Phim Chiếu Rạp Đang Mở Bán Vé (Cập Nhật API Trực Tuyến)
              </h2>
              <p className="text-xs text-slate-400">
                Chọn bộ phim bạn thích, chọn rạp (CGV / Lotte / Beta / Galaxy), chọn ghế và thanh toán ngay trên web!
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {cinemas.slice(0, 4).map((c) => (
                <span key={c.id} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-cyan-200 font-semibold">
                  {c.chain} • {c.city}
                </span>
              ))}
            </div>
          </div>

          {cinemaLoading ? (
            <div className="py-16 flex flex-col items-center gap-3 text-cyan-300">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm">Đang tải danh sách phim chiếu rạp đang có vé...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {cinemaMovies.map((mv) => (
                <div
                  key={mv.id}
                  className="temv-hover-zoom rounded-2xl border border-white/10 hover:border-cyan-400/50 bg-[#0d1324] overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative aspect-[2/2.8] overflow-hidden bg-slate-900">
                    <img
                      src={mv.poster}
                      alt={mv.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.currentTarget.src = '/assets/logo-temv.jpg'; }}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                      {mv.ageLimit || 'T13'}
                    </span>
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 text-amber-400 text-xs font-black">
                      ★ {mv.rating}
                    </span>
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-cyan-500/90 text-slate-950 text-[10px] font-black">
                      {mv.format}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-black text-white line-clamp-2">{mv.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        ⏱️ {mv.duration} • {mv.year}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingMovie(mv);
                        setSelectedSeats([]);
                        setPendingTicketOrder(null);
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
                    >
                      <Ticket className="w-4 h-4" /> Chọn Ghế & Mua Vé Ngay
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: VÉ XEM PHIM CỦA TÔI ==================== */}
      {section === 'my_tickets' && (
        <div className="space-y-4">
          {myTickets.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] text-slate-400 text-sm">
              Bạn chưa đặt vé xem phim nào. Hãy chuyển sang tab &quot;Đặt Vé Xem Phim Rạp&quot; để chọn suất chiếu!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myTickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl border border-white/10 bg-[#0d1324] flex items-start gap-4"
                >
                  <img
                    src={t.moviePoster || '/assets/logo-temv.jpg'}
                    alt={t.movieTitle}
                    className="w-20 h-28 rounded-xl object-cover shrink-0 bg-slate-800"
                  />
                  <div className="flex-1 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-black text-amber-300">{t.orderCode}</span>
                      {t.status === 'confirmed' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">✅ Đã Xuất Vé Thật</span>
                      ) : t.status === 'expired' ? (
                        <span className="px-2 py-0.5 rounded bg-slate-600/40 text-slate-300 font-bold">⏰ Hết Hạn 5 Phút</span>
                      ) : t.status === 'rejected' ? (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">❌ Đã Hủy</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">⏳ Chờ Admin Xác Nhận</span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-white">{t.movieTitle}</h3>
                    <p className="text-slate-300">📍 {t.cinema}</p>
                    <p className="text-slate-300">📅 {t.showDate} • ⏰ {t.showtime} • 💺 Ghế: <strong className="text-cyan-300">{(t.seats || []).join(', ')}</strong></p>
                    <p className="text-amber-300 font-bold">Tổng tiền: {Number(t.totalAmount || 0).toLocaleString('vi-VN')}đ</p>
                    {t.eTicketCode && (
                      <div className="mt-2 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[10px] text-emerald-300 font-bold">🎫 MÃ VÉ VÀO RẠP CHÍNH THỨC</div>
                          <div className="text-sm font-mono font-black text-white">{t.eTicketCode}</div>
                        </div>
                        {t.qrTicketUrl && (
                          <img src={t.qrTicketUrl} alt="QR Vé Vào Rạp" className="w-16 h-16 rounded-lg bg-white p-1 shrink-0" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL CHỌN GHẾ & THANH TOÁN VÉ XEM PHIM ==================== */}
      {bookingMovie && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#111625] border border-cyan-500/40 rounded-3xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-white">{bookingMovie.title}</h3>
                <p className="text-xs text-cyan-300">{bookingMovie.format} • {bookingMovie.duration}</p>
              </div>
              <button
                type="button"
                onClick={() => { setBookingMovie(null); setPendingTicketOrder(null); }}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pendingTicketOrder ? (
              <div className="space-y-4 text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-black">
                  <Clock className="w-4 h-4 animate-pulse text-rose-400" />
                  Thời gian thanh toán còn lại: <span className="font-mono text-base text-amber-300">{formatCountdown(paySecondsLeft)}</span>
                </div>
                <p className="text-xs text-amber-200">
                  Quét mã QR chuyển khoản đúng <strong>{Number(pendingTicketOrder.order.amount).toLocaleString('vi-VN')}đ</strong> với nội dung{' '}
                  <strong className="text-cyan-300">{pendingTicketOrder.order.orderCode}</strong> trong vòng <strong>5 phút</strong>. Hết 5 phút ghế sẽ tự động hủy!
                </p>
                <div className="bg-white p-3 rounded-2xl w-56 mx-auto">
                  <img src="/assets/owner-qr.jpg" alt="QR Thanh Toán Vé" className="w-full h-auto rounded-lg" />
                </div>
                <div className="flex items-center justify-center gap-2 text-xs">
                  <span className="text-slate-400">Nội dung CK:</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(pendingTicketOrder.order.orderCode);
                      notify?.('Đã sao chép mã đơn vé!');
                    }}
                    className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-black flex items-center gap-1 cursor-pointer"
                  >
                    {pendingTicketOrder.order.orderCode} <Copy className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={bookingBusy}
                  onClick={handleMarkTicketPaid}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
                >
                  📩 Tôi Đã Chuyển Khoản — Gửi Admin Xác Nhận Xuất Vé
                </button>
              </div>
            ) : (
              <>
                {/* Cinema, Date & Showtime */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400" /> Chọn Cụm Rạp
                    </label>
                    <select
                      value={selectedCinemaId}
                      onChange={(e) => setSelectedCinemaId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                    >
                      {cinemas.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.city}) — {c.standardPrice.toLocaleString('vi-VN')}đ
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" /> Ngày Chiếu
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" /> Suất Chiếu Hôm Nay
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(bookingMovie.showtimes || ['10:30', '13:15', '15:45', '18:20', '20:30', '22:15']).map((tm) => (
                      <button
                        key={tm}
                        type="button"
                        onClick={() => setSelectedTime(tm)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          selectedTime === tm
                            ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {tm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Screen & Seat Map */}
                <div className="p-4 rounded-2xl bg-[#090d18] border border-white/10 space-y-3">
                  {holdSecondsLeft > 0 && (
                    <div className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                      Thời gian giữ ghế của bạn: <strong className="font-mono text-amber-300 text-sm">{formatCountdown(holdSecondsLeft)}</strong> (Hết 5p ghế sẽ tự động nhả)
                    </div>
                  )}
                  <div className="w-3/4 mx-auto h-2 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
                  <p className="text-center text-[10px] uppercase tracking-widest text-slate-400">Màn Hình Rạp Chiếu</p>
                  <div className="space-y-1.5">
                    {SEAT_ROWS.map((row) => {
                      const isVipRow = row === 'D' || row === 'E';
                      return (
                        <div key={row} className="flex items-center justify-center gap-1.5">
                          <span className="w-4 text-[10px] font-bold text-slate-400">{row}</span>
                          {SEAT_COLS.map((col) => {
                            const seatId = `${row}${col}`;
                            const picked = selectedSeats.includes(seatId);
                            const isTaken = bookedSeats.includes(seatId);
                            const isOtherHold = otherHeldSeats.includes(seatId);
                            return (
                              <button
                                key={seatId}
                                type="button"
                                disabled={isTaken || isOtherHold}
                                onClick={() => toggleSeat(seatId)}
                                title={isTaken ? 'Ghế đã có người đặt' : isOtherHold ? 'Ghế đang được người khác giữ (5p)' : `Ghế ${seatId}`}
                                className={`w-8 h-7 rounded-md text-[10px] font-bold transition ${
                                  isTaken
                                    ? 'bg-rose-900/60 border border-rose-500/40 text-rose-400/70 cursor-not-allowed line-through'
                                    : isOtherHold
                                      ? 'bg-slate-700/60 border border-slate-500/40 text-slate-400 cursor-not-allowed'
                                      : picked
                                        ? 'bg-emerald-400 text-slate-950 shadow cursor-pointer'
                                        : isVipRow
                                          ? 'bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/35 cursor-pointer'
                                          : 'bg-white/10 border border-white/10 text-slate-200 hover:bg-cyan-500/25 cursor-pointer'
                                }`}
                              >
                                {seatId}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 text-[10px] text-slate-400 pt-1">
                    <span>⬜ Thường: {activeCinema.standardPrice.toLocaleString('vi-VN')}đ</span>
                    <span className="text-amber-300">🟨 VIP (D-E): {activeCinema.vipPrice.toLocaleString('vi-VN')}đ</span>
                    <span className="text-emerald-400">🟩 Đang giữ (5p)</span>
                    <span className="text-rose-400">🟥 Đã đặt / Đang khóa</span>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPayMethod('qr')}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      payMethod === 'qr'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <QrCode className="w-4 h-4" /> Quét QR Ngân Hàng (Admin Duyệt)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod('wallet')}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      payMethod === 'wallet'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <Wallet className="w-4 h-4" /> Thanh Toán Bằng Ví TEMV
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <div className="text-xs">
                    <p className="text-slate-400">Ghế đã chọn: <strong className="text-cyan-300">{selectedSeats.join(', ') || 'Chưa chọn'}</strong></p>
                    <p className="text-base font-black text-amber-400">{totalTicketPrice.toLocaleString('vi-VN')}đ</p>
                  </div>
                  <button
                    type="button"
                    disabled={bookingBusy || selectedSeats.length === 0}
                    onClick={handleConfirmBooking}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs cursor-pointer shadow-lg"
                  >
                    {bookingBusy ? 'Đang xử lý...' : 'Thanh Toán & Đặt Vé'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
