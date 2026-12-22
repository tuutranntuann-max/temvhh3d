import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Play, ChevronLeft, ChevronRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

function PreviewMediaPlayer({ videoUrl, poster, title, muted }) {
  const videoRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [readyToStream, setReadyToStream] = useState(false);

  const isDirectVideo = Boolean(videoUrl && /\.(mp4|webm|ogg)(\?|$)/i.test(videoUrl));
  const isHls = Boolean(videoUrl && /\.m3u8(\?|$)/i.test(videoUrl));
  const isEmbed = Boolean(videoUrl && !isDirectVideo && !isHls && /^https?:\/\//i.test(videoUrl));

  // Delay video/iframe mount slightly so the card scale/fade animation stays locked at 60fps
  useEffect(() => {
    setFailed(false);
    setReadyToStream(false);
    if (!videoUrl) return;
    const t = setTimeout(() => setReadyToStream(true), 220);
    return () => clearTimeout(t);
  }, [videoUrl]);

  useEffect(() => {
    if (!readyToStream) return;
    if (isHls && videoRef.current && videoUrl) {
      if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        videoRef.current.src = videoUrl;
        videoRef.current.play().catch(() => {});
      } else {
        setFailed(true);
      }
    }
  }, [readyToStream, isHls, videoUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  const posterLayer = (
    <img
      src={poster}
      alt={title}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover"
    />
  );

  if (!videoUrl || failed || !readyToStream) {
    return posterLayer;
  }

  if (isDirectVideo || isHls) {
    return (
      <div className="relative w-full h-full">
        {posterLayer}
        <motion.video
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          ref={videoRef}
          src={isDirectVideo ? videoUrl : undefined}
          poster={poster}
          autoPlay
          muted={muted}
          loop
          playsInline
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover bg-black"
        />
      </div>
    );
  }

  if (isEmbed) {
    const sep = videoUrl.includes('?') ? '&' : '?';
    return (
      <div className="relative w-full h-full">
        {posterLayer}
        <motion.iframe
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          src={`${videoUrl}${sep}autoplay=1&mute=1`}
          title={title}
          allow="autoplay; encrypted-media"
          className="absolute inset-0 w-full h-full border-0 bg-black pointer-events-none"
        />
      </div>
    );
  }

  return posterLayer;
}

const EXT_MOVIE_TABS = [
  { label: '🐉 Hoạt Hình 3D / Anime', type: 'hoat-hinh' },
  { label: '🔥 Phim Mới Cập Nhật', type: 'phim-moi-cap-nhat' },
  { label: '📺 Phim Bộ Dài Tập', type: 'phim-bo' },
  { label: '🎬 Phim Lẻ Đặc Sắc', type: 'phim-le' }
];

export default function MoviesPage() {
  const { movies, refreshContent, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const filter = searchParams.get('filter') || 'all';
  const genre = searchParams.get('genre') || '';

  // Live KKPhim / OPhim API State
  const [extProvider, setExtProvider] = useState('kkophim');
  const [extType, setExtType] = useState('hoat-hinh');
  const [extInput, setExtInput] = useState('');
  const [extQuery, setExtQuery] = useState('');
  const [extPage, setExtPage] = useState(1);
  const [extMovies, setExtMovies] = useState([]);
  const [extLoading, setExtLoading] = useState(false);
  const [openingSlug, setOpeningSlug] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [previewMuted, setPreviewMuted] = useState(true);
  const hoverTimerRef = useRef(null);
  const leaveTimerRef = useRef(null);

  const handleCardEnter = (cardId) => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => setHoveredId(cardId), 140);
  };

  const handleCardLeave = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => setHoveredId(null), 90);
  };

  useEffect(() => {
    let mounted = true;
    setExtLoading(true);
    const params = new URLSearchParams({
      type: extType,
      provider: extProvider,
      page: String(extPage)
    });
    if (extQuery.trim()) params.set('keyword', extQuery.trim());

    apiFetch(`/api/external/movies?${params.toString()}`)
      .then((res) => {
        if (mounted) setExtMovies(res.items || []);
      })
      .catch(() => {
        if (mounted) setExtMovies([]);
      })
      .finally(() => {
        if (mounted) setExtLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [extProvider, extType, extQuery, extPage]);

  const handleOpenExtMovie = async (item) => {
    if (item.importedMovieId) {
      navigate(`/movies/${item.importedMovieId}`);
      return;
    }
    setOpeningSlug(item.slug);
    try {
      const res = await apiFetch('/api/external/movies/open', {
        method: 'POST',
        body: JSON.stringify({ slug: item.slug, provider: extProvider })
      });
      await refreshContent();
      navigate(`/movies/${res.movieId}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setOpeningSlug(null);
    }
  };

  let list = [...movies];
  let heading = 'KHO PHIM HOẠT HÌNH 3D 4K';

  if (genre) {
    list = list.filter((m) => (m.genres || []).includes(genre));
    heading = `THỂ LOẠI: ${genre.toUpperCase()}`;
  } else if (filter === 'single') {
    list = list.filter((m) => m.isSingleMovie || (m.genres || []).includes('Phim Lẻ'));
    heading = 'PHIM LẺ ĐẶC SẮC';
  } else if (filter === 'ongoing') {
    list = list.filter((m) => m.status !== 'Hoàn Thành');
    heading = 'PHIM ĐANG CHIẾU';
  } else if (filter === 'completed') {
    list = list.filter((m) => m.status === 'Hoàn Thành');
    heading = 'PHIM ĐÃ HOÀN THÀNH';
  } else if (filter === 'top10') {
    list = list.sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10);
    heading = 'BẢNG XẾP HẠNG TOP 10 TEMV';
  } else if (filter === 'rating') {
    list = list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    heading = 'PHIM ĐÁNH GIÁ CAO NHẤT';
  } else if (filter === 'schedule') {
    heading = 'LỊCH CHIẾU PHIM TRONG TUẦN';
  }

  if (list.length === 0) list = movies;

  return (
    <div className="space-y-8 pb-16">
      {/* ==================== 1. PHIM ĐÃ GHIM TRÊN HỆ THỐNG TEMV (Ẩn khi bấm thẳng vào tab Kho Phim để hiện Kho Phim ngay đầu trang) ==================== */}
      {filter !== 'catalog' && (
      <div className="space-y-5">
        <div className="inline-flex items-center gap-2 border-b-2 border-amber-500 pb-1.5">
          <h1 className="text-lg sm:text-xl font-extrabold text-white uppercase">{heading}</h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {list.map((movie, idx) => {
            const isHovered = hoveredId === `local_${movie.id}`;
            const previewUrl = movie.trailerUrl || movie.previewUrl || movie.episodes?.[0]?.videoUrl || '';
            const alignRight = (idx + 1) % 5 === 0;
            const alignLeft = idx % 5 === 0;
            return (
              <div
                key={movie.id}
                onMouseEnter={() => handleCardEnter(`local_${movie.id}`)}
                onMouseLeave={handleCardLeave}
                className="relative"
              >
                <Link
                  to={`/movies/${movie.id}`}
                  className="hh-card rounded-2xl overflow-hidden group block relative"
                >
                  <div className="relative aspect-[2/2.8] overflow-hidden">
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                    {filter === 'top10' && (
                      <span className="absolute top-2.5 left-2.5 w-7 h-7 rounded-lg bg-amber-500 text-[#111216] font-black text-xs flex items-center justify-center z-10">
                        #{idx + 1}
                      </span>
                    )}
                    {(movie.isVip || movie.hasVipEarly) && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-amber-500 text-[#111216] text-[10px] font-black flex items-center gap-0.5 z-10">
                        <Crown className="w-2.5 h-2.5" /> {movie.isVip ? 'VIP · 30💎' : 'VIP SỚM'}
                      </span>
                    )}
                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 text-amber-400 text-xs font-bold">
                      ★ {movie.rating}
                    </span>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition truncate">
                      {movie.title}
                    </h3>
                    <p className="text-xs text-gray-400 truncate">
                      {movie.scheduleDay ? `Chiếu: ${movie.scheduleDay}` : movie.director}
                    </p>
                  </div>
                </Link>

                {/* WIDE LANDSCAPE HOVER CARD WITH SILKY 60FPS BLOOM & AUTO-PLAY PREVIEW */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.86, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 8 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      style={{
                        transformOrigin: alignRight ? 'right center' : alignLeft ? 'left center' : 'center center',
                        willChange: 'transform, opacity'
                      }}
                      className={`hidden md:block absolute -top-6 z-40 w-[390px] rounded-2xl overflow-hidden bg-[#121521] border border-cyan-400/50 shadow-[0_28px_70px_rgba(0,0,0,0.92)] ${
                        alignRight ? 'right-0' : alignLeft ? 'left-0' : 'left-1/2 -translate-x-1/2'
                      }`}
                    >
                      <div className="relative aspect-video w-full bg-black overflow-hidden">
                        <PreviewMediaPlayer
                          videoUrl={previewUrl}
                          poster={movie.backdrop || movie.poster}
                          title={movie.title}
                          muted={previewMuted}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#121521] via-transparent to-black/30 pointer-events-none" />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-cyan-500/90 text-slate-950 text-[10px] font-black">
                            {movie.episodes?.length ? `${movie.episodes.length} Tập` : 'Full HD'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-black/75 text-amber-300 text-[10px] font-black">
                            ★ {movie.rating || '9.5'}
                          </span>
                        </div>
                        {previewUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setPreviewMuted((m) => !m);
                            }}
                            className="absolute bottom-2.5 right-2.5 p-1.5 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 cursor-pointer transition-transform hover:scale-110"
                            title={previewMuted ? 'Bật tiếng preview' : 'Tắt tiếng preview'}
                          >
                            {previewMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.06, ease: 'easeOut' }}
                        className="p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-sm font-black text-white line-clamp-1">{movie.title}</h4>
                            <p className="text-[11px] text-amber-300 font-semibold">
                              {movie.director || 'Hoạt Hình 3D'} • {movie.year || 2026}
                            </p>
                          </div>
                          <Link
                            to={`/movies/${movie.id}`}
                            className="shrink-0 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 shadow transition-transform hover:scale-105"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" /> Xem Ngay
                          </Link>
                        </div>
                        <p className="text-xs text-gray-300 line-clamp-2 leading-relaxed">
                          {movie.description || 'Phim hoạt hình 3D sắc nét, phát mượt không giật lag trên TEMV.'}
                        </p>
                        {Array.isArray(movie.genres) && movie.genres.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {movie.genres.slice(0, 4).map((g) => (
                              <span key={g} className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] text-cyan-200 font-semibold">
                                {g}
                              </span>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* ==================== 2. KHO PHIM ==================== */}
      <section className="hh-surface rounded-2xl p-5 sm:p-6 space-y-5 border border-cyan-500/25">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-black text-white">
            Kho Phim
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setExtPage(1);
              setExtQuery(extInput);
            }}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <input
              type="text"
              value={extInput}
              onChange={(e) => setExtInput(e.target.value)}
              placeholder="Tìm phim 3D (VD: Tiên Nghịch, Phàm Nhân, Đấu Phá...)"
              className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-[#13151d] border border-[#2c3040] focus:border-cyan-400 outline-none text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold shrink-0 cursor-pointer"
            >
              Tìm Phim
            </button>
          </form>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <select
            value={extProvider}
            onChange={(e) => {
              setExtProvider(e.target.value);
              setExtQuery('');
              setExtInput('');
              setExtPage(1);
            }}
            className="px-3.5 py-2 rounded-xl bg-[#171923] border border-cyan-400/30 text-xs font-bold text-cyan-300 shrink-0"
            aria-label="Nguồn API phim"
          >
            <option value="kkophim">KKPhim + OPhim</option>
            <option value="nguonc">Nguonc</option>
          </select>
          {EXT_MOVIE_TABS.map((t) => {
            const active = !extQuery && extType === t.type;
            return (
              <button
                key={t.type}
                onClick={() => {
                  setExtQuery('');
                  setExtInput('');
                  setExtPage(1);
                  setExtType(t.type);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                  active
                    ? 'bg-cyan-500 text-[#091118] shadow'
                    : 'bg-[#171923] text-gray-300 border border-white/10 hover:bg-[#222534]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {extLoading ? (
          <div className="py-12 text-center text-xs font-bold text-cyan-300 animate-pulse">
            Đang tải...
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {extMovies.map((mv) => (
              <button
                key={mv.slug}
                onClick={() => handleOpenExtMovie(mv)}
                disabled={openingSlug === mv.slug}
                className="hh-card temv-hover-zoom rounded-2xl overflow-hidden text-left group flex flex-col justify-between cursor-pointer relative"
              >
                <div className="relative aspect-[2/2.8] w-full overflow-hidden bg-[#12141c]">
                  <img
                    src={mv.poster}
                    alt={mv.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-cyan-300 text-[10px] font-extrabold z-10">
                    {mv.episodeCurrent}
                  </span>
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-amber-500 text-[#111216] text-[9px] font-black z-10 group-hover:opacity-0 transition-opacity">
                    {mv.quality}
                  </span>

                  {/* Animated Hover Preview Info Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-[#0b1122]/85 to-black/35 opacity-0 group-hover:opacity-100 transition-all duration-300 p-2.5 flex flex-col justify-between z-20">
                    <div className="flex justify-end">
                      <span className="px-1.5 py-0.5 rounded bg-amber-500 text-[#111216] text-[9px] font-black">
                        {mv.quality || 'HD'} {mv.year ? `• ${mv.year}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-center my-auto">
                      <div className="w-10 h-10 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.7)] scale-90 group-hover:scale-100 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                    <div className="space-y-0.5 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                      <p className="text-[11px] font-black text-cyan-300 line-clamp-1">{mv.title}</p>
                      {mv.originName && (
                        <p className="text-[9px] text-gray-300 line-clamp-1">{mv.originName}</p>
                      )}
                      <p className="text-[9px] text-amber-300 font-bold">▶ Nhấn để xem ngay</p>
                    </div>
                  </div>

                  {openingSlug === mv.slug && (
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center text-[11px] font-extrabold text-amber-300 p-2 text-center z-30">
                      ⚡ Đang mở rạp...
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <h3 className="text-xs sm:text-[13px] font-extrabold text-white group-hover:text-cyan-300 line-clamp-2">
                    {mv.title}
                  </h3>
                  <p className="text-[10px] font-semibold text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> +10 Linh Thạch / Bộ
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            disabled={extPage <= 1 || extLoading}
            onClick={() => setExtPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl bg-[#1b1e28] disabled:opacity-35 text-xs font-bold text-gray-200 flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Trang trước
          </button>
          <span className="text-xs font-extrabold text-cyan-300">Trang {extPage}</span>
          <button
            disabled={extLoading || extMovies.length === 0}
            onClick={() => setExtPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-35 text-xs font-extrabold text-white flex items-center gap-1 cursor-pointer"
          >
            Trang tiếp <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
