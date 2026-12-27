import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BookOpen,
  Crown,
  Lock,
  ChevronLeft,
  ChevronRight,
  Type,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  Heart,
  Download,
  PenTool,
  Headphones,
  Play,
  Pause,
  Square,
  Volume2,
  LoaderCircle
} from 'lucide-react';
import { apiFetch } from '../api';
import { useApp } from '../context/AppContext';
import GamifiedCommentSection from '../components/GamifiedCommentSection';
import ExpandableText from '../components/ExpandableText';

export default function StoryReaderPage() {
  const { id } = useParams();
  const { user, setUser, showToast, setAuthModalOpen } = useApp();
  const [story, setStory] = useState(null);
  const [activeChapter, setActiveChapter] = useState(null);
  const [vipLockedInfo, setVipLockedInfo] = useState(null);
  const [rewardBanner, setRewardBanner] = useState(null);
  const [fontSize, setFontSize] = useState(19);
  const [comicWidth, setComicWidth] = useState(760);
  const [readerTheme, setReaderTheme] = useState('dark');
  const [loading, setLoading] = useState(true);
  const [chapterLoading, setChapterLoading] = useState(false);
  const [audioVoice, setAudioVoice] = useState('Kore');
  const [audioSpeed, setAudioSpeed] = useState(1);
  const [chapterAudio, setChapterAudio] = useState(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioGenerating, setAudioGenerating] = useState(false);
  const audioRef = React.useRef(null);
  const audioApiBase = import.meta.env.VITE_API_URL || '';

  // Built-in Studio Giọng Đọc Truyện (Web Speech API Vietnamese TTS)
  const [ttsVoices, setTtsVoices] = useState([]);
  const [selectedTtsVoice, setSelectedTtsVoice] = useState('');
  const [ttsRate, setTtsRate] = useState(1.0);
  const [ttsPitch, setTtsPitch] = useState(1.0);
  const [ttsStatus, setTtsStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [ttsAutoNext, setTtsAutoNext] = useState(true);
  const ttsChunksRef = React.useRef([]);
  const ttsIndexRef = React.useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const sorted = [...all].sort((a, b) => {
        const aVi = /vi/i.test(a.lang) ? 0 : 1;
        const bVi = /vi/i.test(b.lang) ? 0 : 1;
        return aVi - bVi;
      });
      setTtsVoices(sorted);
      if (!selectedTtsVoice && sorted.length > 0) {
        setSelectedTtsVoice(sorted[0].name);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    };
  }, []);

  const stopTts = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    ttsChunksRef.current = [];
    ttsIndexRef.current = 0;
    setTtsStatus('idle');
  };

  useEffect(() => {
    stopTts();
  }, [activeChapter?.id]);

  const speakChunkAt = (idx) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const chunks = ttsChunksRef.current;
    if (idx >= chunks.length) {
      setTtsStatus('idle');
      if (ttsAutoNext && story?.chapters) {
        const curIdx = story.chapters.findIndex((c) => c.id === activeChapter?.id);
        if (curIdx >= 0 && curIdx < story.chapters.length - 1) {
          loadChapter(story.id, story.chapters[curIdx + 1].id);
        }
      }
      return;
    }
    ttsIndexRef.current = idx;
    const utter = new SpeechSynthesisUtterance(chunks[idx]);
    utter.lang = 'vi-VN';
    utter.rate = ttsRate;
    utter.pitch = ttsPitch;
    const chosen = ttsVoices.find((v) => v.name === selectedTtsVoice);
    if (chosen) utter.voice = chosen;
    utter.onend = () => {
      if (ttsChunksRef.current.length > 0) speakChunkAt(idx + 1);
    };
    utter.onerror = () => setTtsStatus('idle');
    window.speechSynthesis.speak(utter);
  };

  const handlePlayTts = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showToast('Trình duyệt của bạn chưa hỗ trợ Studio Giọng Đọc trực tiếp.', 'error');
      return;
    }
    if (ttsStatus === 'paused') {
      window.speechSynthesis.resume();
      setTtsStatus('playing');
      return;
    }
    if (ttsStatus === 'playing') {
      window.speechSynthesis.pause();
      setTtsStatus('paused');
      return;
    }
    const rawHtml = String(activeChapter?.content || story?.description || '');
    const plain = rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!plain) {
      showToast('Chương này chưa có nội dung chữ để đọc giọng.', 'error');
      return;
    }
    const sentences = plain.match(/[^.!?\n]+[.!?\n]*/g) || [plain];
    const chunks = [];
    let buf = '';
    for (const s of sentences) {
      if ((buf + ' ' + s).length > 260) {
        if (buf.trim()) chunks.push(buf.trim());
        buf = s;
      } else {
        buf += ' ' + s;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
    window.speechSynthesis.cancel();
    ttsChunksRef.current = chunks;
    setTtsStatus('playing');
    speakChunkAt(0);
  };

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch(`/api/stories/${id}`)
      .then((res) => {
        if (!mounted) return;
        setStory(res.story);
        if (res.story.chapters?.length > 0) {
          loadChapter(res.story.id, res.story.chapters[0].id);
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!activeChapter || !story || story.type === 'comic') {
      setChapterAudio(null);
      return undefined;
    }
    let mounted = true;
    setChapterAudio(null);
    setAudioLoading(true);
    if (audioRef.current) audioRef.current.pause();
    apiFetch(`/api/stories/${story.id}/chapters/${activeChapter.id}/audio?voice=${encodeURIComponent(audioVoice)}`)
      .then((result) => {
        if (mounted) setChapterAudio(result.available ? result : null);
      })
      .catch((error) => {
        if (mounted) showToast(error.message, 'error');
      })
      .finally(() => mounted && setAudioLoading(false));
    return () => { mounted = false; };
  }, [activeChapter?.id, story?.id, story?.type, audioVoice, showToast]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = audioSpeed;
  }, [audioSpeed, chapterAudio]);

  const loadChapter = async (storyId, chapterId) => {
    setVipLockedInfo(null);
    setRewardBanner(null);
    setChapterLoading(true);
    try {
      const res = await apiFetch(`/api/stories/${storyId}/chapters/${chapterId}`);
      setActiveChapter(res.chapter);
      if (res.user) setUser(res.user);
      if (res.cultivationReward) setRewardBanner(res.cultivationReward);
      window.scrollTo({ top: 220, behavior: 'smooth' });
    } catch (err) {
      if (err.status === 403 && err.data?.lockedByVip) {
        setActiveChapter(null);
        setVipLockedInfo(err.data);
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setChapterLoading(false);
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
        body: JSON.stringify({ itemId: story.id })
      });
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleGenerateAudio = async () => {
    if (!story || !activeChapter) return;
    const confirmed = window.confirm('Tạo audio qua Gemini có thể phát sinh phí API trên tài khoản quản trị. Tiếp tục tạo audio cho chương này?');
    if (!confirmed) return;
    setAudioGenerating(true);
    try {
      const result = await apiFetch(`/api/stories/${story.id}/chapters/${activeChapter.id}/audio`, {
        method: 'POST',
        body: JSON.stringify({ voice: audioVoice })
      });
      setChapterAudio(result);
      showToast(result.cached ? 'Đã tìm thấy bản audio đã tạo trước đó.' : 'Đã tạo audio cho chương này thành công.');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setAudioGenerating(false);
    }
  };

  if (loading || !story) {
    return <div className="p-12 text-center text-gray-400">Đang mở quyển truyện...</div>;
  }

  const isComic = story.type === 'comic' || (activeChapter?.pages && activeChapter.pages.length > 0);
  const isBookmarked = (user?.bookmarks || []).includes(story.id);
  const chapters = story.chapters || [];
  const currentIndex = chapters.findIndex((c) => c.id === activeChapter?.id);
  const canGenerateAudio = Boolean(
    story.type !== 'comic' &&
    story.isUserAuthored &&
    story.authorId &&
    story.authorId === user?.id
  );

  const themeClasses =
    readerTheme === 'parchment'
      ? 'bg-[#f3ead6] text-[#2a211b] border-[#d6c7a9]'
      : readerTheme === 'jade'
      ? 'bg-[#11221c] text-[#d1fae5] border-emerald-800/50'
      : 'bg-[#16171d] text-[#e5e7eb] border-[#262832]';

  return (
    <div className="space-y-6 pb-16">
      {/* Story Info Banner */}
      <div className="hh-surface rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row gap-5">
        <img
          src={story.cover}
          alt={story.title}
          className="w-32 h-44 object-cover rounded-xl shrink-0 mx-auto md:mx-0 border border-white/10"
        />
        <div className="space-y-2.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-extrabold ${
                isComic
                  ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
              }`}
            >
              {isComic ? '🎨 TRUYỆN TRANH (MANHUA)' : '📖 TRUYỆN CHỮ'}
            </span>
            <button
              onClick={handleBookmark}
              className={`px-3 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 border cursor-pointer ${
                isBookmarked
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                  : 'bg-[#202431] border-white/10 text-gray-300 hover:text-white'
              }`}
            >
              <Heart className={`w-3 h-3 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? 'Đang Theo Dõi' : 'Theo Dõi Truyện'}
            </button>
            <a
              href={`/api/stories/${story.id}/download?format=${isComic ? 'json' : 'txt'}&limit=50`}
              download
              className="px-3 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 border bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25"
            >
              <Download className="w-3 h-3" />
              {isComic ? 'Tải Gói Truyện (.JSON)' : 'Tải Truyện Offline (.TXT)'}
            </a>
            {activeChapter && (
              <a
                href={`/api/stories/${story.id}/download?format=${isComic ? 'json' : 'txt'}&chapterId=${encodeURIComponent(activeChapter.id)}`}
                download
                className="px-3 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 border bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25"
              >
                <Download className="w-3 h-3" />
                Tải Chương Đang Đọc
              </a>
            )}
            {user && (story.authorId === user.id || (user.role === 'admin' && story.isUserAuthored)) && (
              <Link
                to={`/viet-truyen?storyId=${encodeURIComponent(story.id)}`}
                className="px-3 py-0.5 rounded-md text-[11px] font-extrabold flex items-center gap-1 border bg-purple-500/20 border-purple-400/40 text-purple-200 hover:bg-purple-500/30"
              >
                <PenTool className="w-3 h-3" />
                Viết Thêm Chương / Chỉnh Sửa
              </Link>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-white">{story.title}</h1>
          <p className="text-xs font-semibold text-amber-400">Tác giả: {story.author}</p>
          <ExpandableText text={story.description} maxLength={160} className="text-xs sm:text-sm text-gray-400" />

          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-gray-300">
                Danh sách chương ({chapters.length} chương):
              </span>
              {chapters.length > 8 && (
                <select
                  value={activeChapter?.id || ''}
                  onChange={(e) => e.target.value && loadChapter(story.id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[#1f222d] border border-amber-500/40 text-xs font-bold text-amber-300 outline-none cursor-pointer"
                >
                  {chapters.map((chap) => (
                    <option key={chap.id} value={chap.id}>
                      {isComic ? `Chap ${chap.number}` : `Chương ${chap.number}`}
                      {chap.isCurrentlyVipLocked ? ' (VIP)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
              {chapters.map((chap) => (
                <button
                  key={chap.id}
                  onClick={() => loadChapter(story.id, chap.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                    activeChapter?.id === chap.id
                      ? 'bg-[#d99b1e] text-[#111216] border-amber-300'
                      : 'bg-[#20222b] text-gray-200 border-[#2d303e] hover:bg-[#2a2d3a]'
                  }`}
                >
                  <span>{isComic ? `Chap ${chap.number}` : `Chương ${chap.number}`}</span>
                  {chap.isCurrentlyVipLocked && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#111216] text-[9px] font-black">
                      VIP
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Cultivation Drop Banner */}
      {rewardBanner && (
        <div className="p-3.5 rounded-xl bg-[#181c24] border border-amber-500/35 flex items-center justify-between text-xs">
          <span className="font-bold text-amber-300">
            ✨ Đọc truyện nhận linh khí: +{rewardBanner.exp} Tu Vi, +{rewardBanner.linhThach} Tinh Thạch
            {rewardBanner.danDuoc ? `, +${rewardBanner.danDuoc} Đan Dược!` : '!'}
          </span>
          <Link to="/tu-luyen" className="font-extrabold text-sky-400 hover:underline">
            Vào Tu Luyện →
          </Link>
        </div>
      )}

      {/* VIP Early Lock */}
      {vipLockedInfo && (
        <div className="hh-surface rounded-2xl p-10 text-center space-y-4">
          <Lock className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-xl font-extrabold text-white">{vipLockedInfo.title}</h2>
          <p className="text-sm text-gray-400">
            Chương này đang mở Đọc Trước dành riêng cho hội viên VIP đến{' '}
            <span className="text-amber-300 font-bold">
              {new Date(vipLockedInfo.releaseAt).toLocaleString('vi-VN')}
            </span>
          </p>
          <Link
            to="/vip"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 text-[#111216] font-extrabold text-sm"
          >
            <Crown className="w-4 h-4" /> Mua Thẻ VIP Đọc Trước Ngay
          </Link>
        </div>
      )}

      {/* Loading Chapter Indicator */}
      {chapterLoading && (
        <div className="p-8 rounded-2xl bg-[#13151d] border border-amber-500/30 text-center text-xs sm:text-sm font-bold text-amber-300 animate-pulse">
          Đang tải...
        </div>
      )}

      {/* ==================== READER VIEW: TRUYỆN TRANH (MANHUA) vs TRUYỆN CHỮ (NOVEL) ==================== */}
      {!chapterLoading && activeChapter && (
        <div className={`rounded-2xl p-5 sm:p-8 border ${isComic ? 'bg-[#0b0c10] border-[#252834]' : themeClasses}`}>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-white/10">
            <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
              {isComic ? (
                <ImageIcon className="w-5 h-5 text-fuchsia-400" />
              ) : (
                <BookOpen className="w-5 h-5 text-amber-400" />
              )}
              <span>{activeChapter.title}</span>
            </h2>

            {isComic ? (
              <div className="flex items-center gap-2 text-xs font-bold text-gray-300">
                <button
                  onClick={() => setComicWidth((w) => Math.max(480, w - 120))}
                  className="p-2 rounded-lg bg-[#1a1d26] hover:bg-[#252936] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span>Khổ tranh</span>
                <button
                  onClick={() => setComicWidth((w) => Math.min(1080, w + 120))}
                  className="p-2 rounded-lg bg-[#1a1d26] hover:bg-[#252936] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-black/20 text-xs font-bold">
                  <Type className="w-3.5 h-3.5" />
                  <button onClick={() => setFontSize((f) => Math.max(15, f - 2))} className="px-2 cursor-pointer">
                    A-
                  </button>
                  <span>{fontSize}</span>
                  <button onClick={() => setFontSize((f) => Math.min(28, f + 2))} className="px-2 cursor-pointer">
                    A+
                  </button>
                </div>
                <button
                  onClick={() => setReaderTheme('dark')}
                  className="w-5 h-5 rounded-full bg-[#16171d] border border-gray-400 cursor-pointer"
                />
                <button
                  onClick={() => setReaderTheme('parchment')}
                  className="w-5 h-5 rounded-full bg-[#f3ead6] border border-amber-700 cursor-pointer"
                />
                <button
                  onClick={() => setReaderTheme('jade')}
                  className="w-5 h-5 rounded-full bg-[#11221c] border border-emerald-400 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* 🎙️ STUDIO GIỌNG ĐỌC TRUYỆN (TTS AUDIO STUDIO CHO MỌI BỘ TRUYỆN) */}
          <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-[#131a2c] via-[#17162a] to-[#1a1824] border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                <Volume2 className={`w-5 h-5 ${ttsStatus === 'playing' ? 'animate-pulse text-emerald-400' : ''}`} />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5">
                  🎙️ Studio Giọng Đọc Truyện
                  {ttsStatus === 'playing' && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">
                      Đang đọc...
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-gray-400">Nghe truyện rảnh tay • Tùy chỉnh giọng, tốc độ & tự chuyển chương</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ttsVoices.length > 0 && (
                <select
                  value={selectedTtsVoice}
                  onChange={(e) => setSelectedTtsVoice(e.target.value)}
                  className="max-w-[175px] px-2.5 py-1.5 rounded-lg bg-[#0d111d] border border-white/15 text-[11px] text-gray-200 outline-none"
                >
                  {ttsVoices.slice(0, 12).map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              )}

              <select
                value={ttsRate}
                onChange={(e) => setTtsRate(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg bg-[#0d111d] border border-white/15 text-[11px] text-cyan-300 font-bold outline-none"
                title="Tốc độ đọc"
              >
                {[0.75, 0.9, 1.0, 1.15, 1.3, 1.5, 1.8].map((r) => (
                  <option key={r} value={r}>{r}x</option>
                ))}
              </select>

              <select
                value={ttsPitch}
                onChange={(e) => setTtsPitch(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg bg-[#0d111d] border border-white/15 text-[11px] text-amber-300 font-bold outline-none"
                title="Cao độ giọng"
              >
                <option value={0.8}>Giọng Trầm</option>
                <option value={1.0}>Giọng Chuẩn</option>
                <option value={1.2}>Giọng Thanh</option>
              </select>

              <label className="flex items-center gap-1 text-[11px] text-gray-300 cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={ttsAutoNext}
                  onChange={(e) => setTtsAutoNext(e.target.checked)}
                  className="accent-cyan-400"
                />
                Tự qua chương
              </label>

              <button
                type="button"
                onClick={handlePlayTts}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow"
              >
                {ttsStatus === 'playing' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {ttsStatus === 'playing' ? 'Tạm Dừng' : ttsStatus === 'paused' ? 'Đọc Tiếp' : 'Nghe Truyện'}
              </button>

              {ttsStatus !== 'idle' && (
                <button
                  type="button"
                  onClick={stopTts}
                  className="p-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 cursor-pointer"
                  title="Dừng hẳn"
                >
                  <Square className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {!isComic && (
            <section className="mb-5 rounded-xl border border-cyan-400/20 bg-gradient-to-r from-cyan-500/[0.08] to-violet-500/[0.06] p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-200">
                    <Headphones className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">Nghe chương truyện</h3>
                    <p className="text-[11px] text-gray-400">
                      {chapterAudio ? 'Audio AI đã sẵn sàng phát lại.' : 'Giọng đọc Gemini AI · Có thể phát sinh phí API khi tạo audio.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-gray-400">
                    Giọng
                    <select
                      value={audioVoice}
                      onChange={(event) => setAudioVoice(event.target.value)}
                      className="rounded-lg border border-white/10 bg-[#151721] px-2 py-1.5 text-xs font-bold text-gray-200 outline-none"
                    >
                      <option value="Kore">Kore</option>
                      <option value="Puck">Puck</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] text-gray-400">
                    Tốc độ
                    <select
                      value={audioSpeed}
                      onChange={(event) => setAudioSpeed(Number(event.target.value))}
                      className="rounded-lg border border-white/10 bg-[#151721] px-2 py-1.5 text-xs font-bold text-gray-200 outline-none"
                    >
                      <option value="0.75">0.75×</option>
                      <option value="1">1×</option>
                      <option value="1.25">1.25×</option>
                      <option value="1.5">1.5×</option>
                    </select>
                  </label>
                  {!chapterAudio && canGenerateAudio && (
                    <button
                      type="button"
                      onClick={handleGenerateAudio}
                      disabled={audioGenerating || audioLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-60"
                    >
                      {audioGenerating ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                      {audioGenerating ? 'Đang tạo audio...' : 'Tạo giọng đọc AI'}
                    </button>
                  )}
                  {!chapterAudio && !canGenerateAudio && !audioLoading && (
                    <span className="text-[11px] text-gray-500">Tác giả chưa tạo audio cho chương này.</span>
                  )}
                </div>
              </div>
              {chapterAudio && (
                <audio
                  ref={audioRef}
                  controls
                  preload="none"
                  src={`${audioApiBase}${chapterAudio.url}`}
                  className="mt-3 h-10 w-full"
                >
                  Trình duyệt của bạn không hỗ trợ phát audio.
                </audio>
              )}
            </section>
          )}

          {/* Content Body */}
          {isComic && activeChapter.pages?.length > 0 ? (
            <div style={{ maxWidth: comicWidth }} className="mx-auto space-y-1">
              {activeChapter.pages.map((pg, idx) => {
                const url = typeof pg === 'string' ? pg : pg.imageUrl;
                const cap = typeof pg === 'string' ? '' : pg.caption;
                return (
                  <div key={idx} className="bg-[#0e1017] rounded-lg overflow-hidden border border-white/5">
                    <img
                      src={url}
                      alt={`Trang ${idx + 1}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(event) => {
                        const proxyMarker = '/api/external/image-proxy?url=';
                        const currentSrc = event.currentTarget.getAttribute('src') || '';
                        if (!currentSrc.includes(proxyMarker) || event.currentTarget.dataset.retried) return;
                        event.currentTarget.dataset.retried = '1';
                        event.currentTarget.src = `${currentSrc}&retry=${Date.now()}`;
                      }}
                      className="w-full h-auto block mx-auto"
                    />
                    {cap && (
                      <p className="p-3.5 text-center text-xs sm:text-sm italic font-medium text-amber-200/90 bg-[#13151f] border-t border-white/5">
                        {cap}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : activeChapter.contentHtml ? (
            <article
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.95 }}
              className="max-w-3xl mx-auto space-y-3 [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
              dangerouslySetInnerHTML={{ __html: activeChapter.contentHtml }}
            />
          ) : (
            <article
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.95 }}
              className="max-w-3xl mx-auto whitespace-pre-line"
            >
              {activeChapter.content}
            </article>
          )}

          {/* Chapter Navigation */}
          <div className="flex items-center justify-between pt-8 mt-8 border-t border-white/10 max-w-3xl mx-auto">
            <button
              disabled={currentIndex <= 0}
              onClick={() => loadChapter(story.id, chapters[currentIndex - 1].id)}
              className="px-4 py-2 rounded-xl bg-white/10 disabled:opacity-30 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Chương trước
            </button>
            <button
              disabled={currentIndex < 0 || currentIndex >= chapters.length - 1}
              onClick={() => loadChapter(story.id, chapters[currentIndex + 1].id)}
              className="px-4 py-2 rounded-xl bg-[#d99b1e] text-[#111216] disabled:opacity-30 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              Chương tiếp <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <GamifiedCommentSection
        targetId={story.id}
        episodeLabel={
          activeChapter
            ? `${isComic ? 'Chap' : 'Chương'} ${activeChapter.number}`
            : 'Mới nhất'
        }
      />
    </div>
  );
}
