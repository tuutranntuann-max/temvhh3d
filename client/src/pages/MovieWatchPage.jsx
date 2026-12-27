import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Play,
  Crown,
  Lock,
  Heart,
  Star,
  SkipBack,
  SkipForward,
  Lightbulb,
  Users,
  Maximize2,
  Clock,
  Calendar
} from 'lucide-react';
import { apiFetch } from '../api';
import { useApp } from '../context/AppContext';
import GamifiedCommentSection from '../components/GamifiedCommentSection';
import ExpandableText from '../components/ExpandableText';

function getYoutubeEmbed(url) {
  if (!url) return null;
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/
  );
  return ytMatch ? `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1` : null;
}

function HlsOrNativeVideo({ src }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    let hlsInstance = null;
    const isM3u8 = /\.m3u8(\?|$)/i.test(src);

    if (!isM3u8) {
      video.src = src;
      return;
    }

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      return;
    }

    const attachHls = () => {
      if (window.Hls && window.Hls.isSupported()) {
        hlsInstance = new window.Hls();
        hlsInstance.loadSource(src);
        hlsInstance.attachMedia(video);
      } else {
        video.src = src;
      }
    };

    if (window.Hls) {
      attachHls();
    } else {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.15/dist/hls.min.js';
      script.async = true;
      script.onload = attachHls;
      document.head.appendChild(script);
    }

    return () => {
      if (hlsInstance) hlsInstance.destroy();
    };
  }, [src]);

  return (
    <video
      ref={videoRef}
      controls
      autoPlay
      className="w-full h-full object-contain bg-black"
    />
  );
}

export default function MovieWatchPage() {
  const { id } = useParams();
  const { user, setUser, showToast, setAuthModalOpen } = useApp();
  const [movie, setMovie] = useState(null);
  const [activeEpisode, setActiveEpisode] = useState(null);
  const [vipLockedInfo, setVipLockedInfo] = useState(null);
  const [rewardBanner, setRewardBanner] = useState(null);
  const [lightsOff, setLightsOff] = useState(false);
  const [cinemaWide, setCinemaWide] = useState(false);
  const [server, setServer] = useState('VIP 1');
  const [epSearch, setEpSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [movieLocked, setMovieLocked] = useState(false);
  const [unlockCost, setUnlockCost] = useState(30);
  const [unlocking, setUnlocking] = useState(false);
  const [fourKPrompt, setFourKPrompt] = useState(false);
  const [unlocking4K, setUnlocking4K] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setMovieLocked(false);
    setVipLockedInfo(null);
    apiFetch(`/api/movies/${id}`)
      .then((res) => {
        if (!mounted) return;
        setMovie(res.movie);
        if (res.movie.episodes?.length > 0) {
          loadEpisode(res.movie.id, res.movie.episodes[0].id);
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  const loadEpisode = async (movieId, episodeId) => {
    setVipLockedInfo(null);
    setRewardBanner(null);
    try {
      const res = await apiFetch(`/api/movies/${movieId}/episodes/${episodeId}`);
      setActiveEpisode(res.episode);
      if (res.user) setUser(res.user);
      if (res.cultivationReward) setRewardBanner(res.cultivationReward);
    } catch (err) {
      if (err.status === 403 && err.data?.lockedByVip) {
        setActiveEpisode(null);
        setVipLockedInfo(err.data);
      } else if (err.status === 403 && err.data?.lockedByMovie) {
        setActiveEpisode(null);
        setMovieLocked(true);
        setUnlockCost(err.data.cost || 300);
      } else {
        showToast(err.message, 'error');
      }
    }
  };

  const handleUnlockMovie = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setUnlocking(true);
    try {
      const res = await apiFetch(`/api/movies/${movie.id}/unlock`, { method: 'POST' });
      setMovieLocked(false);
      if (res.user) setUser(res.user);
      showToast(res.message);
      const firstEpisode = movie.episodes?.[0];
      if (firstEpisode) loadEpisode(movie.id, firstEpisode.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUnlocking(false);
    }
  };

  const handleServerChange = (nextServer) => {
    if (nextServer !== '4K HDR') {
      setServer(nextServer);
      return;
    }

    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    if (user.unlocked4kMovies?.includes(movie.id)) {
      setServer(nextServer);
      if (activeEpisode) loadEpisode(movie.id, activeEpisode.id);
      return;
    }

    setFourKPrompt(true);
  };

  const handleUnlock4K = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setUnlocking4K(true);
    try {
      const res = await apiFetch(`/api/movies/${movie.id}/unlock-4k`, { method: 'POST' });
      if (res.user) setUser(res.user);
      setFourKPrompt(false);
      setServer('4K HDR');
      showToast(res.message);
      if (activeEpisode) await loadEpisode(movie.id, activeEpisode.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUnlocking4K(false);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await apiFetch('/api/user/bookmark', {
        method: 'POST',
        body: JSON.stringify({ itemId: movie.id })
      });
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !movie) {
    return <div className="p-12 text-center text-gray-400">Đang tải phòng chiếu TEMV...</div>;
  }

  const episodes = movie.episodes || [];
  const currentIdx = episodes.findIndex((e) => e.id === activeEpisode?.id);
  const filteredEpisodes = epSearch
    ? episodes.filter((e) => String(e.number).includes(epSearch))
    : [...episodes].reverse();

  const isBookmarked = (user?.bookmarks || []).includes(movie.id);
  const ytEmbed = getYoutubeEmbed(activeEpisode?.videoUrl);
  const activeEmbedSrc =
    ytEmbed ||
    (server === 'VIP 2' && activeEpisode?.m3u8Url
      ? null
      : server === '4K HDR' && activeEpisode?.backupEmbedUrl
      ? activeEpisode.backupEmbedUrl
      : activeEpisode?.embedUrl || null);
  const directVideoSrc = activeEpisode?.m3u8Url || activeEpisode?.videoUrl || '';

  return (
    <div className="space-y-6 pb-16 relative">
      {/* Dark Overlay when Đèn (Lights Off) is active */}
      {lightsOff && (
        <div
          onClick={() => setLightsOff(false)}
          className="fixed inset-0 bg-black/90 z-30 cursor-pointer"
        />
      )}

      {/* ==================== VIDEO PLAYER & HH3D ACTION BAR ==================== */}
      <div className={`relative ${lightsOff ? 'z-40' : ''} ${cinemaWide ? 'max-w-none' : ''}`}>
        <div className="rounded-2xl overflow-hidden bg-black border border-[#262832] shadow-2xl">
          {movieLocked ? (
            <div className="aspect-video flex flex-col items-center justify-center p-8 text-center bg-[#121318] space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Lock className="w-8 h-8" />
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-500 text-[#111216] text-xs font-black">
                MỞ KHÓA BỘ PHIM
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">{movie.title}</h2>
              <p className="text-sm text-gray-400">Đây là phim VIP. Mở khóa một lần để xem toàn bộ phim.</p>
              <button
                type="button"
                onClick={handleUnlockMovie}
                disabled={unlocking}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111216] font-extrabold text-sm cursor-pointer disabled:opacity-50"
              >
                {unlocking ? 'Đang mở khóa...' : `Mở khóa - ${unlockCost} Linh Thạch`}
              </button>
            </div>
          ) : vipLockedInfo ? (
            <div className="aspect-video flex flex-col items-center justify-center p-8 text-center bg-[#121318] space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Lock className="w-8 h-8" />
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-500 text-[#111216] text-xs font-black flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" /> TẬP PHIM XEM SỚM 4K VIP
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">{vipLockedInfo.title}</h2>
              <p className="text-xs sm:text-sm text-gray-400 max-w-lg">
                Tập phim đang mở công chiếu sớm cho Hội Viên VIP. Sẽ mở miễn phí vào lúc:{' '}
                <span className="text-amber-300 font-bold">
                  {new Date(vipLockedInfo.releaseAt).toLocaleString('vi-VN')}
                </span>
              </p>
              <Link
                to="/vip"
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111216] font-extrabold text-sm flex items-center gap-2"
              >
                <Crown className="w-4 h-4" /> Mua Thẻ VIP Mở Khóa Xem Ngay
              </Link>
            </div>
          ) : activeEpisode ? (
            <div className="aspect-video w-full bg-black">
              {activeEmbedSrc ? (
                <iframe
                  key={`${activeEmbedSrc}-${server}`}
                  src={activeEmbedSrc}
                  title={activeEpisode.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <HlsOrNativeVideo
                  key={`${directVideoSrc}-${server}`}
                  src={directVideoSrc}
                />
              )}
            </div>
          ) : null}

          {/* HH3D Player Control Bar Underneath */}
          <div className="bg-[#181920] border-t border-[#262832] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-gray-300">
            <div className="flex items-center gap-4">
              <button
                onClick={handleBookmark}
                className={`flex flex-col items-center gap-1 hover:text-white cursor-pointer ${
                  isBookmarked ? 'text-rose-400' : ''
                }`}
              >
                <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                <span className="text-[11px]">Theo dõi</span>
              </button>
              <button
                onClick={() => showToast(`Cảm ơn bạn đã đánh giá 5 sao cho ${movie.title}!`)}
                className="flex flex-col items-center gap-1 hover:text-amber-400 cursor-pointer"
              >
                <Star className="w-4 h-4" />
                <span className="text-[11px]">Đánh giá</span>
              </button>
            </div>

            <div className="flex items-center gap-4 border-x border-[#2b2e3a] px-5">
              <button
                disabled={currentIdx <= 0}
                onClick={() => currentIdx > 0 && loadEpisode(movie.id, episodes[currentIdx - 1].id)}
                className="flex flex-col items-center gap-1 disabled:opacity-35 hover:text-white cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
                <span className="text-[11px]">Trước</span>
              </button>
              <button
                disabled={currentIdx < 0 || currentIdx >= episodes.length - 1}
                onClick={() =>
                  currentIdx < episodes.length - 1 &&
                  loadEpisode(movie.id, episodes[currentIdx + 1].id)
                }
                className="flex flex-col items-center gap-1 disabled:opacity-35 hover:text-white cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
                <span className="text-[11px]">Tiếp</span>
              </button>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setLightsOff(!lightsOff)}
                className={`flex flex-col items-center gap-1 cursor-pointer ${
                  lightsOff ? 'text-amber-400' : 'hover:text-white'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span className="text-[11px]">Đèn</span>
              </button>
              <button
                onClick={() => showToast('Đã tạo phòng Xem Chung! Mời bằng hữu cùng vào xem.')}
                className="flex flex-col items-center gap-1 hover:text-emerald-400 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span className="text-[11px]">Xem chung</span>
              </button>
              <button
                onClick={() => setCinemaWide(!cinemaWide)}
                className={`flex flex-col items-center gap-1 cursor-pointer ${
                  cinemaWide ? 'text-cyan-400' : 'hover:text-white'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
                <span className="text-[11px]">Rạp phim</span>
              </button>
            </div>
          </div>
        </div>

        {/* Server Switcher Row */}
        <div className="flex items-center justify-center gap-2 pt-3">
          <span className="text-xs font-semibold text-gray-400">Đổi Server:</span>
          {['VIP 1', 'VIP 2', '4K HDR'].map((sv) => (
            <button
              key={sv}
              onClick={() => handleServerChange(sv)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                server === sv
                  ? 'bg-[#d99b1e] text-[#111216]'
                  : 'bg-[#1e2028] text-gray-300 hover:bg-[#282b36]'
              }`}
            >
              {sv}
            </button>
          ))}
        </div>
        {fourKPrompt && (
          <div className="mt-4 mx-auto max-w-md rounded-2xl border border-amber-400/30 bg-[#171920] p-5 text-center shadow-xl">
            <div className="mx-auto mb-3 w-11 h-11 rounded-xl bg-amber-400/10 flex items-center justify-center text-amber-300">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-white">Mở khóa server 4K HDR</h3>
            <p className="mt-2 text-sm text-gray-300">
              Mở khóa server 4K HDR cho riêng bộ phim này với giá{' '}
              <span className="font-black text-amber-300">50 Linh Thạch</span>. Mở một lần, xem các tập khác của phim này không mất thêm phí.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setFourKPrompt(false)}
                disabled={unlocking4K}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-bold text-gray-200 cursor-pointer disabled:opacity-50"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={handleUnlock4K}
                disabled={unlocking4K}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-sm font-extrabold text-[#17130b] cursor-pointer disabled:opacity-50"
              >
                {unlocking4K ? 'Đang mở khóa...' : 'Mở khóa · 50 Linh Thạch'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cultivation Drop Banner */}
      {rewardBanner && (
        <div className="p-3.5 rounded-xl bg-[#181c24] border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-amber-300">
            ✨ Xem phim nhận linh khí: +{rewardBanner.exp} Tu Vi, +{rewardBanner.linhThach} Tinh Thạch
            {rewardBanner.doKiepPhu ? `, +${rewardBanner.doKiepPhu} Độ Kiếp Phù!` : '!'}
          </span>
          <Link to="/tu-luyen" className="font-extrabold text-sky-400 hover:underline">
            Vào Tu Luyện Độ Kiếp →
          </Link>
        </div>
      )}

      {/* ==================== EPISODE LIST & SCHEDULE CARD ==================== */}
      <section className="hh-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#262832]">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Calendar className="w-4 h-4" />
            <span>Lịch chiếu vào {movie.scheduleDay || 'Thứ Bảy'} hàng tuần</span>
          </div>
          <input
            type="text"
            value={epSearch}
            onChange={(e) => setEpSearch(e.target.value)}
            placeholder="Nhập số tập..."
            className="w-36 px-3 py-1.5 rounded-lg bg-[#111216] border border-[#2b2e3a] text-xs text-white outline-none focus:border-amber-400"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1 rounded-lg bg-[#252834] text-white">Chọn tập ({episodes.length})</span>
            <span className="px-3 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
              4K Việt Sub • VIP Sớm
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
            {filteredEpisodes.map((ep) => {
              const isSelected = activeEpisode?.id === ep.id;
              return (
                <button
                  key={ep.id}
                  onClick={() => loadEpisode(movie.id, ep.id)}
                  className={`relative py-2.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#d99b1e] text-[#111216] border-amber-300 shadow'
                      : 'bg-[#20222b] hover:bg-[#2a2d39] text-gray-200 border-[#2c303e]'
                  }`}
                >
                  Tập {ep.number}
                  {ep.isCurrentlyVipLocked && (
                    <span className="absolute -top-1.5 -right-1 px-1 rounded bg-amber-400 text-[#111216] text-[8px] font-black">
                      VIP
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Movie Details */}
        <div className="pt-4 border-t border-[#262832] flex flex-col sm:flex-row gap-4">
          <img
            src={movie.poster || '/assets/skins/standing_white_sword.jpg'}
            alt={movie.title}
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/assets/skins/standing_white_sword.jpg'; }}
            className="w-24 h-32 rounded-xl object-cover shrink-0 bg-[#181a22]"
          />
          <div className="space-y-1.5">
            <h1 className="text-lg sm:text-xl font-extrabold text-white">
              {movie.title} | TEMV 4K Việt Sub
            </h1>
            <p className="text-xs text-amber-400 font-semibold">
              ⭐ {movie.rating} / 5 • Studio: {movie.director} • {movie.views?.toLocaleString('vi-VN')} lượt xem
            </p>
            <ExpandableText text={movie.description} maxLength={160} className="text-xs sm:text-sm text-gray-400" />
          </div>
        </div>
      </section>

      {/* ==================== GAMIFIED COMMENT SECTION WITH HOVER POPUPS ==================== */}
      <GamifiedCommentSection
        targetId={movie.id}
        episodeLabel={activeEpisode ? `Tập ${activeEpisode.number}` : 'Tập mới'}
      />
    </div>
  );
}
