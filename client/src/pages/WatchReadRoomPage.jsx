import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Film, BookOpen, Plus, LogIn, Mic, MicOff, Send, Copy, CheckCircle2,
  ArrowLeft, Volume2, Radio, Sparkles, BadgeCheck, RefreshCw, Lock, Unlock, Power
} from 'lucide-react';
import { api } from '../api';

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export default function WatchReadRoomPage({ user, onOpenAuth, notify }) {
  const [rooms, setRooms] = useState([]);
  const [stories, setStories] = useState([]);
  const [movies, setMovies] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [creating, setCreating] = useState(false);

  // Create form
  const [newName, setNewName] = useState('');
  const [newMode, setNewMode] = useState('movie');
  const [selectedMediaId, setSelectedMediaId] = useState('');

  // Active media detail + loaded full episode/chapter payload
  const [mediaDetail, setMediaDetail] = useState(null);
  const [loadedPart, setLoadedPart] = useState(null);
  const [partLoading, setPartLoading] = useState(false);
  const [playerMode, setPlayerMode] = useState('hls'); // 'hls' (đồng bộ chuẩn từng giây!) | 'embed' (dự phòng)
  const [embedSyncSeed, setEmbedSyncSeed] = useState(0);
  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerMode, setPickerMode] = useState('movie');

  // Voice Mic & WebRTC state
  const [micOn, setMicOn] = useState(false);
  const [remoteAudios, setRemoteAudios] = useState([]);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map());
  const processedSignalsRef = useRef(new Set());
  const lastTypingPingRef = useRef(0);
  const chatEndRef = useRef(null);

  const loadLobby = async () => {
    try {
      const [roomRes, storyRes, movieRes] = await Promise.all([
        api('/api/rooms'),
        api('/api/stories'),
        api('/api/movies')
      ]);
      setRooms(roomRes?.rooms || []);
      setStories(storyRes?.stories || []);
      setMovies(movieRes?.movies || []);
    } catch (_err) {
      // ignore lobby refresh error
    }
  };

  useEffect(() => {
    loadLobby();
    const t = setInterval(() => {
      if (!activeRoom) loadLobby();
    }, 8000);
    return () => clearInterval(t);
  }, [activeRoom]);

  // Cleanup WebRTC when leaving room or unmounting
  const stopVoice = async (codeToNotify) => {
    setMicOn(false);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    for (const pc of peersRef.current.values()) {
      try { pc.close(); } catch (_e) {}
    }
    peersRef.current.clear();
    setRemoteAudios([]);
    if (codeToNotify && user) {
      api(`/api/rooms/${encodeURIComponent(codeToNotify)}/voice`, {
        method: 'POST',
        body: JSON.stringify({ micOn: false, speaking: false })
      }).catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      stopVoice(null);
    };
  }, []);

  // Poll active room state & process WebRTC voice signals
  useEffect(() => {
    if (!activeRoom?.code) return;
    let alive = true;
    const poll = async () => {
      try {
        const res = await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}`);
        if (!alive || !res?.room) return;
        setActiveRoom(res.room);

        // Handle incoming WebRTC signals addressed to me (support both top-level & room.signals)
        const incomingSignals = Array.isArray(res.signals) ? res.signals : (Array.isArray(res.room.signals) ? res.room.signals : []);
        if (user && incomingSignals.length > 0) {
          for (const sig of incomingSignals) {
            if (sig.toUserId !== user.id || processedSignalsRef.current.has(sig.id)) continue;
            processedSignalsRef.current.add(sig.id);
            handleIncomingSignal(res.room.code, sig).catch(() => {});
          }
        }
      } catch (err) {
        if (err?.status === 404 && alive) {
          await stopVoice(null);
          setActiveRoom(null);
          notify?.('🛑 Chủ phòng đã tắt và đóng phòng này!', 'info');
        }
      }
    };

    const timer = setInterval(poll, 1600);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [activeRoom?.code, user?.id]);

  // Load room's active movie/story + full playable episode/chapter in ONE fast call (fixes mobile infinite spinner!)
  useEffect(() => {
    if (!activeRoom?.code || !activeRoom?.mediaId) {
      setMediaDetail(null);
      setLoadedPart(null);
      setPartLoading(false);
      return;
    }
    let alive = true;
    setPartLoading(true);
    api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/media`)
      .then((res) => {
        if (!alive) return;
        setMediaDetail(res?.media || null);
        setLoadedPart(res?.part || null);
      })
      .catch(() => {
        if (alive) {
          setLoadedPart(null);
        }
      })
      .finally(() => {
        if (alive) setPartLoading(false);
      });
    return () => { alive = false; };
  }, [activeRoom?.code, activeRoom?.mediaId, activeRoom?.chapterOrEpisodeId, activeRoom?.mode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeRoom?.messages?.length]);

  const sendSignal = async (roomCode, toUserId, signal) => {
    await api(`/api/rooms/${encodeURIComponent(roomCode)}/voice`, {
      method: 'POST',
      body: JSON.stringify({ micOn: true, toUserId, signal })
    });
  };

  const getOrCreatePeer = (roomCode, peerUserId) => {
    if (peersRef.current.has(peerUserId)) return peersRef.current.get(peerUserId);
    const pc = new RTCPeerConnection(RTC_CONFIG);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        sendSignal(roomCode, peerUserId, { type: 'candidate', candidate: e.candidate }).catch(() => {});
      }
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      if (!stream) return;
      setRemoteAudios((prev) => {
        const exists = prev.find((a) => a.userId === peerUserId);
        if (exists) return prev.map((a) => (a.userId === peerUserId ? { userId: peerUserId, stream } : a));
        return [...prev, { userId: peerUserId, stream }];
      });
    };
    peersRef.current.set(peerUserId, pc);
    return pc;
  };

  const handleIncomingSignal = async (roomCode, sig) => {
    const pc = getOrCreatePeer(roomCode, sig.fromUserId);
    const payload = sig.signal || sig.payload;
    if (!payload) return;
    if (payload.type === 'offer') {
      await pc.setRemoteDescription(new RTCSessionDescription(payload));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await sendSignal(roomCode, sig.fromUserId, answer);
    } else if (payload.type === 'answer') {
      if (pc.signalingState !== 'stable') {
        await pc.setRemoteDescription(new RTCSessionDescription(payload));
      }
    } else if (payload.type === 'candidate' && payload.candidate) {
      await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
    }
  };

  const toggleMic = async () => {
    if (!user) return onOpenAuth?.();
    if (!activeRoom) return;
    if (micOn) {
      await stopVoice(activeRoom.code);
      notify?.('Đã tắt micro thoại phòng chung.', 'info');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setMicOn(true);
      await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/voice`, {
        method: 'POST',
        body: JSON.stringify({ micOn: true, speaking: true })
      });
      // Initiate WebRTC offers to other voice-enabled members
      const others = (activeRoom.members || []).filter((m) => m.userId !== user.id);
      for (const peer of others) {
        const pc = getOrCreatePeer(activeRoom.code, peer.userId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await sendSignal(activeRoom.code, peer.userId, offer);
      }
      notify?.('🎙️ Đã bật micro gọi thoại cùng bạn bè trong phòng!', 'success');
    } catch (err) {
      notify?.(`Không mở được micro: ${err.message}. Vui lòng cấp quyền Microphone trên trình duyệt.`, 'error');
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!user) return onOpenAuth?.();
    setCreating(true);
    try {
      const list = newMode === 'story' ? stories : movies;
      const chosen = list.find((x) => x.id === selectedMediaId) || list[0];
      const firstPart = newMode === 'story' ? chosen?.chapters?.[0] : chosen?.episodes?.[0];
      const res = await api('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim() || `Phòng ${newMode === 'story' ? 'Đọc Truyện' : 'Xem Phim'} của ${user.displayName}`,
          mode: newMode,
          mediaId: chosen?.id || '',
          mediaTitle: chosen?.title || '',
          mediaCover: chosen?.cover || '',
          chapterOrEpisodeId: firstPart?.id || '',
          chapterOrEpisodeTitle: firstPart?.title || ''
        })
      });
      setActiveRoom(res.room);
      notify?.(`Đã tạo phòng ${res.room.code}! Gửi mã phòng cho bạn bè để vào cùng nhé.`, 'success');
    } catch (err) {
      notify?.(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    try {
      const res = await api(`/api/rooms/${encodeURIComponent(clean)}`);
      setActiveRoom(res.room);
      if (user) {
        await api(`/api/rooms/${encodeURIComponent(clean)}/chat`, {
          method: 'POST',
          body: JSON.stringify({ content: `👋 ${user.displayName} vừa tham gia phòng!` })
        }).catch(() => {});
      }
    } catch (err) {
      notify?.(err.message || 'Không tìm thấy mã phòng này.', 'error');
    }
  };

  const handleTypingChange = (val) => {
    setChatText(val);
    if (!user || !activeRoom) return;
    const now = Date.now();
    if (val.trim().length === 0) {
      api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/typing`, {
        method: 'POST',
        body: JSON.stringify({ typing: false })
      }).catch(() => {});
      return;
    }
    if (now - lastTypingPingRef.current > 1800) {
      lastTypingPingRef.current = now;
      api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/typing`, {
        method: 'POST',
        body: JSON.stringify({ typing: true })
      }).catch(() => {});
    }
  };

  const handleToggleLockRoom = async () => {
    if (!activeRoom) return;
    try {
      const res = await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/toggle-lock`, { method: 'POST' });
      if (res?.room) setActiveRoom(res.room);
      notify?.(res.message);
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const handleCloseRoom = async () => {
    if (!activeRoom) return;
    if (!window.confirm('Bạn có chắc muốn tắt & đóng hẳn phòng này cho tất cả mọi người không?')) return;
    try {
      const code = activeRoom.code;
      await stopVoice(code);
      const res = await api(`/api/rooms/${encodeURIComponent(code)}`, { method: 'DELETE' });
      setActiveRoom(null);
      notify?.(res.message || 'Đã tắt và đóng phòng!');
      loadLobby();
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!user) return onOpenAuth?.();
    if (!chatText.trim() || !activeRoom) return;
    const text = chatText.trim();
    setChatText('');
    try {
      const res = await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/chat`, {
        method: 'POST',
        body: JSON.stringify({ content: text, text })
      });
      if (res?.room) setActiveRoom(res.room);
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const handleSyncPlayback = async (videoTime, isPlaying) => {
    if (!user || !activeRoom) return;
    try {
      await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/sync`, {
        method: 'POST',
        body: JSON.stringify({ videoTime: Math.floor(videoTime || 0), isPlaying })
      });
    } catch {}
  };

  const formatTime = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  const handleSyncPart = async (partId, partTitle) => {
    if (!user || !activeRoom) return;
    try {
      const res = await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/sync`, {
        method: 'POST',
        body: JSON.stringify({ chapterOrEpisodeId: partId, chapterOrEpisodeTitle: partTitle })
      });
      if (res?.room) setActiveRoom(res.room);
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const handleSelectMediaInRoom = async (mode, item) => {
    if (!user || !activeRoom || !item) return;
    try {
      const firstPart = mode === 'story' ? item.chapters?.[0] : item.episodes?.[0];
      const res = await api(`/api/rooms/${encodeURIComponent(activeRoom.code)}/sync`, {
        method: 'POST',
        body: JSON.stringify({
          mode,
          mediaId: item.id,
          mediaTitle: item.title,
          mediaCover: item.poster || item.cover || '',
          chapterOrEpisodeId: firstPart?.id || '',
          chapterOrEpisodeTitle: firstPart?.title || ''
        })
      });
      if (res?.room) setActiveRoom(res.room);
      setPickerOpen(false);
      notify?.(`Đã chuyển phòng sang "${item.title}" cho tất cả mọi người!`, 'success');
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const copyCode = () => {
    if (!activeRoom?.code) return;
    navigator.clipboard?.writeText(activeRoom.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ==================== INSIDE ACTIVE ROOM ====================
  if (activeRoom) {
    const parts = activeRoom.mode === 'story' ? (mediaDetail?.chapters || []) : (mediaDetail?.episodes || []);
    const currentPart = parts.find((p) => p.id === activeRoom.chapterOrEpisodeId) || parts[0];
    const isHost = Boolean(user && (activeRoom.hostId === user.id || user.role === 'admin'));
    const activeTypers = (activeRoom.typingUsers || []).filter((t) => !user || t.userId !== user.id);

    return (
      <div className="max-w-[1500px] mx-auto px-4 py-5 space-y-4">
        {/* Audio elements for remote WebRTC streams */}
        {remoteAudios.map((ra) => (
          <RemoteAudioPlayer key={ra.userId} stream={ra.stream} onBlocked={() => setAudioBlocked(true)} />
        ))}

        {audioBlocked && (
          <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2">
            <span>🔊 Trình duyệt tạm chặn âm thanh thoại tự động. Bấm để nghe giọng nói từ phòng!</span>
            <button
              type="button"
              onClick={() => {
                document.querySelectorAll('audio[data-temv-voice]').forEach((el) => el.play().catch(() => {}));
                setAudioBlocked(false);
              }}
              className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer"
            >
              Bật Loa Ngay
            </button>
          </div>
        )}

        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#0e1528] border border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await stopVoice(activeRoom.code);
                setActiveRoom(null);
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-xs font-black border border-cyan-400/30">
                  MÃ: {activeRoom.code}
                </span>
                <h1 className="text-base sm:text-lg font-black text-white">{activeRoom.name}</h1>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeRoom.mode === 'story' ? '📖 Phòng Đọc Truyện Chung' : '🎬 Phòng Xem Phim Chung'} • Chủ phòng: {activeRoom.hostName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyCode}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Đã copy mã' : 'Mời bạn bè'}
            </button>
            <button
              type="button"
              onClick={toggleMic}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition shadow-lg cursor-pointer ${
                micOn
                  ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30'
                  : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:brightness-110'
              }`}
            >
              {micOn ? <Mic className="w-4 h-4 animate-pulse" /> : <MicOff className="w-4 h-4" />}
              {micOn ? 'Đang Bật Mic (Nhấn Tắt)' : 'Bật Mic Gọi Thoại'}
            </button>
            {isHost && (
              <>
                <button
                  type="button"
                  onClick={handleToggleLockRoom}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                    activeRoom.isLocked
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {activeRoom.isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {activeRoom.isLocked ? 'Mở Cửa Phòng' : 'Khóa Phòng'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseRoom}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" /> Tắt & Đóng Phòng
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Synced Movie Player OR Story Reader */}
          <div className="lg:col-span-8 space-y-3">
            <div className="rounded-2xl border border-white/10 bg-[#0b1020] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/[0.02]">
                <div className="font-bold text-sm text-white truncate">
                  {activeRoom.mediaTitle || 'Chưa chọn nội dung'}
                  {currentPart?.title ? <span className="text-cyan-300"> — {currentPart.title}</span> : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPickerMode(activeRoom.mode || 'movie');
                      setPickerOpen((v) => !v);
                    }}
                    className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold cursor-pointer"
                  >
                    🎬 Đổi Phim / Truyện
                  </button>
                  {parts.length > 0 && (
                    <select
                      value={currentPart?.id || ''}
                      onChange={(e) => {
                        const found = parts.find((p) => p.id === e.target.value);
                        if (found) handleSyncPart(found.id, found.title);
                      }}
                      className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    >
                      {parts.map((p, idx) => (
                        <option key={p.id} value={p.id}>
                          {p.title || `${activeRoom.mode === 'story' ? 'Chương' : 'Tập'} ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Bộ chọn phim / truyện trực tiếp ngay trong phòng */}
              {pickerOpen && (
                <div className="p-4 border-b border-white/10 bg-[#0d1428] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPickerMode('movie')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          pickerMode === 'movie' ? 'bg-cyan-500 text-slate-950' : 'bg-white/5 text-slate-300'
                        }`}
                      >
                        🎬 Chọn Phim ({movies.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickerMode('story')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          pickerMode === 'story' ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'
                        }`}
                      >
                        📖 Chọn Truyện ({stories.length})
                      </button>
                    </div>
                    <input
                      type="text"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Tìm nhanh phim hoặc truyện..."
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-xs text-white outline-none w-56"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-60 overflow-y-auto pr-1">
                    {(pickerMode === 'movie' ? movies : stories)
                      .filter((it) => !pickerSearch.trim() || String(it.title || '').toLowerCase().includes(pickerSearch.trim().toLowerCase()))
                      .slice(0, 24)
                      .map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => handleSelectMediaInRoom(pickerMode, it)}
                          className={`p-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                            activeRoom.mediaId === it.id
                              ? 'bg-cyan-500/20 border-cyan-400'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <img
                            src={it.poster || it.cover || '/assets/logo-temv.jpg'}
                            alt={it.title}
                            onError={(e) => { e.currentTarget.src = '/assets/logo-temv.jpg'; }}
                            className="w-10 h-14 rounded-lg object-cover shrink-0 bg-slate-800"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white line-clamp-2">{it.title}</p>
                            <p className="text-[10px] text-cyan-300 mt-0.5">
                              {pickerMode === 'movie' ? `${it.episodes?.length || 1} tập` : `${it.chapters?.length || 1} chương`}
                            </p>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {activeRoom.mode === 'movie' ? (
                <div className="space-y-0">
                  <div className="aspect-video bg-black flex items-center justify-center relative">
                    {partLoading ? (
                      <div className="text-cyan-300 text-xs font-bold animate-pulse">
                        ⚡ Đang kết nối luồng phim đồng bộ...
                      </div>
                    ) : (() => {
                      const ep = loadedPart || currentPart;
                      const embedSrc = ep?.embedUrl || '';
                      const directSrc = ep?.videoUrl || ep?.m3u8Url || '';
                      const liveSec = Math.max(0, Math.floor(Number(activeRoom.liveVideoTime ?? activeRoom.videoTime) || 0));

                      if (!embedSrc && !directSrc) {
                        return (
                          <div className="text-slate-400 text-sm p-8 text-center">
                            Phim chưa có link phát ở tập này. Hãy chọn tập khác hoặc bấm &quot;Đổi Phim / Truyện&quot; ở góc trên!
                          </div>
                        );
                      }

                      const useHls = (playerMode === 'hls' && directSrc) || (!embedSrc && directSrc);

                      if (useHls && (/\.m3u8(\?|$)/i.test(directSrc) || /\.(mp4|webm|ogg)(\?|$)/i.test(directSrc))) {
                        const proxiedSrc = /\.m3u8(\?|$)/i.test(directSrc)
                          ? `/api/stream/hls-proxy?url=${encodeURIComponent(directSrc)}`
                          : directSrc;
                        return (
                          <RoomHlsVideoPlayer
                            key={`${proxiedSrc}_${embedSyncSeed}`}
                            src={proxiedSrc}
                            liveTime={liveSec}
                            isPlaying={activeRoom.isPlaying !== false}
                            isHost={isHost}
                            formatTime={formatTime}
                            onReportTime={handleSyncPlayback}
                            onFatalFallback={() => embedSrc && setPlayerMode('embed')}
                          />
                        );
                      }

                      if (embedSrc) {
                        return (
                          <iframe
                            key={`${embedSrc}_${embedSyncSeed}`}
                            src={embedSrc}
                            title={ep?.title || 'Phim'}
                            referrerPolicy="no-referrer"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        );
                      }

                      const ytMatch = directSrc.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
                      if (ytMatch) {
                        return (
                          <iframe
                            key={`${directSrc}_${embedSyncSeed}`}
                            src={`https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&start=${liveSec}`}
                            title={ep?.title || 'Phim'}
                            allow="autoplay; fullscreen; encrypted-media"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        );
                      }

                      return (
                        <iframe
                          key={`${directSrc}_${embedSyncSeed}`}
                          src={directSrc}
                          title={ep?.title || 'Phim'}
                          referrerPolicy="no-referrer"
                          allow="autoplay; fullscreen; encrypted-media"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      );
                    })()}
                  </div>

                  {/* Live Sync & Mobile Server Switch Bar */}
                  <div className="px-3.5 py-2 bg-[#0f1526] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2 text-cyan-200 font-semibold">
                      <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      <span>Phòng đang xem tới: <strong className="font-mono text-amber-300">{formatTime(activeRoom.liveVideoTime ?? activeRoom.videoTime)}</strong></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEmbedSyncSeed((s) => s + 1)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold cursor-pointer"
                      >
                        ⏩ Đồng Bộ Mốc Đang Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlayerMode((m) => (m === 'hls' ? 'embed' : 'hls'))}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-bold cursor-pointer"
                        title="Chuyển giữa Server Đồng Bộ Từng Giây (HLS) và Server Embed Dự Phòng"
                      >
                        🔄 {playerMode === 'hls' ? 'Server Embed Dự Phòng' : 'Về Server Đồng Bộ Từng Giây'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="max-h-[68vh] overflow-y-auto p-5 space-y-4">
                  {partLoading ? (
                    <div className="text-amber-300 text-xs font-bold text-center py-10 animate-pulse">
                      ⚡ Đang tải nội dung chương truyện...
                    </div>
                  ) : (() => {
                    const chap = loadedPart || currentPart;
                    const imgs = chap?.pages || chap?.images || [];
                    if (Array.isArray(imgs) && imgs.length > 0) {
                      return (
                        <div className="flex flex-col items-center gap-2">
                          {imgs.map((img, i) => (
                            <img key={i} src={img} alt={`Trang ${i + 1}`} className="max-w-full rounded-lg" loading="lazy" />
                          ))}
                        </div>
                      );
                    }
                    return (
                      <div
                        className="prose prose-invert max-w-none text-slate-200 leading-8 text-[15px] whitespace-pre-line"
                        dangerouslySetInnerHTML={{
                          __html: chap?.content || 'Chưa có nội dung chương truyện. Hãy chọn chương hoặc bộ truyện khác!'
                        }}
                      />
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Right: Voice Members + Live Room Chat */}
          <div className="lg:col-span-4 flex flex-col gap-3 h-[72vh]">
            {/* Voice Members Card */}
            <div className="rounded-2xl border border-purple-500/25 bg-[#0e1528] p-3.5 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold text-purple-200">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  Thành viên trong phòng ({activeRoom.members?.length || 1})
                </span>
                <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                  <Radio className="w-3 h-3 animate-pulse" />
                  {(activeRoom.members || []).filter((m) => m.micOn).length} đang bật mic
                </span>
              </div>
              <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                {(activeRoom.members || []).map((m) => (
                  <div
                    key={m.userId}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
                      m.micOn
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <img
                      src={m.avatar || '/assets/skins/standing_default.jpg'}
                      alt={m.displayName}
                      onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <Link
                      to={`/profile/${m.userId}`}
                      className="font-semibold truncate max-w-[110px] hover:underline"
                      title="Xem trang cá nhân"
                    >
                      {m.displayName}
                    </Link>
                    {m.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    {m.micOn && <Mic className="w-3 h-3 text-emerald-400 animate-pulse" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Live Chat Box */}
            <div className="flex-1 rounded-2xl border border-white/10 bg-[#0e1528] flex flex-col overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 text-xs font-bold text-cyan-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Trò Chuyện Trực Tiếp
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {(activeRoom.messages || []).map((msg) => (
                  <div key={msg.id} className="flex items-start gap-2">
                    <img
                      src={msg.avatar || '/assets/skins/standing_default.jpg'}
                      alt={msg.displayName}
                      onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
                      className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                    />
                    <div className="min-w-0 flex-1 bg-white/[0.05] rounded-xl px-3 py-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-cyan-300">
                        {msg.userId && msg.userId !== 'system' ? (
                          <Link to={`/profile/${msg.userId}`} className="hover:underline">
                            {msg.displayName}
                          </Link>
                        ) : (
                          <span>{msg.displayName}</span>
                        )}
                        {msg.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400" />}
                      </div>
                      <p className="text-xs text-slate-200 break-words">{msg.content || msg.text}</p>
                    </div>
                  </div>
                ))}

                {/* Bong bóng đang nhập tin kèm tên người nhập ngay phía trên */}
                {activeTypers.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {activeTypers.map((typer) => (
                      <div key={typer.userId} className="flex items-end gap-2">
                        <img
                          src={typer.avatar || '/assets/skins/standing_default.jpg'}
                          alt={typer.displayName}
                          onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
                          className="w-6 h-6 rounded-full object-cover shrink-0"
                        />
                        <div className="flex flex-col items-start">
                          <span className="text-[10px] font-bold text-amber-300 px-1 mb-0.5">
                            {typer.displayName} đang nhập...
                          </span>
                          <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-cyan-500/15 border border-cyan-400/35 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-bounce [animation-delay:0ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-bounce [animation-delay:150ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-bounce [animation-delay:300ms]" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <form onSubmit={handleSendChat} className="p-2.5 border-t border-white/10 flex items-center gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  placeholder={user ? 'Nhắn chuyện cùng phòng...' : 'Đăng nhập để chat...'}
                  className="flex-1 bg-white/5 border border-white/10 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ROOM LOBBY ====================
  const selectableList = newMode === 'story' ? stories : movies;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-[#0e1930] via-[#13112c] to-[#1a1026] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/35 text-cyan-300 text-xs font-bold">
            <Users className="w-3.5 h-3.5" /> PHÒNG XEM PHIM & ĐỌC TRUYỆN CHUNG • CHAT + GỌI MIC
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white">
            Rủ Bạn Bè Cùng Đọc Truyện & Xem Phim 3D
          </h1>
          <p className="text-sm text-slate-300">
            Tạo phòng riêng theo mã, đồng bộ tập phim hoặc chương truyện theo thời gian thực, nhắn tin trực tiếp và bật micro gọi thoại ngay trên trình duyệt!
          </p>
        </div>

        {/* Join by code */}
        <div className="w-full md:w-auto flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10">
          <input
            type="text"
            value={roomCodeInput}
            onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
            placeholder="Nhập mã phòng (VD: P12345)"
            className="bg-transparent px-3 py-2 text-sm text-white placeholder-slate-400 outline-none w-48"
          />
          <button
            type="button"
            onClick={() => handleJoinRoom(roomCodeInput)}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
          >
            <LogIn className="w-4 h-4" /> Vào Phòng
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Room Form */}
        <form
          onSubmit={handleCreateRoom}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0d1426] p-6 space-y-4 h-fit"
        >
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Plus className="w-5 h-5 text-cyan-400" /> Tạo Phòng Mới
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => { setNewMode('movie'); setSelectedMediaId(''); }}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                newMode === 'movie'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <Film className="w-4 h-4" /> Xem Phim Chung
            </button>
            <button
              type="button"
              onClick={() => { setNewMode('story'); setSelectedMediaId(''); }}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                newMode === 'story'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <BookOpen className="w-4 h-4" /> Đọc Truyện Chung
            </button>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Tên phòng</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="VD: Cày Phàm Nhân Tu Tiên xuyên đêm..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:border-cyan-400 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Chọn {newMode === 'story' ? 'bộ truyện' : 'bộ phim'} phát trong phòng
            </label>
            <select
              value={selectedMediaId}
              onChange={(e) => setSelectedMediaId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white outline-none"
            >
              <option value="">-- Chọn tự động bộ đầu tiên --</option>
              {selectableList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-black text-sm shadow-lg shadow-cyan-500/25 transition"
          >
            {creating ? 'Đang mở phòng...' : '🚀 Mở Phòng Ngay'}
          </button>
        </form>

        {/* Active Rooms List */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-white">Phòng Đang Hoạt Động ({rooms.length})</h2>
            <button
              type="button"
              onClick={loadLobby}
              className="text-xs text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center text-slate-400 text-sm">
              Chưa có phòng nào đang mở. Hãy là người đầu tiên tạo phòng xem phim hoặc đọc truyện chung!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {rooms.map((r) => (
                <motion.div
                  key={r.code}
                  whileHover={{ y: -4 }}
                  className="rounded-2xl border border-white/10 hover:border-cyan-400/40 bg-[#0d1426] p-4 flex flex-col justify-between gap-3 transition"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={r.mediaCover || '/assets/logo-temv.jpg'}
                      alt={r.name}
                      onError={(e) => { e.currentTarget.src = '/assets/logo-temv.jpg'; }}
                      className="w-14 h-20 rounded-xl object-cover shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-black">
                          {r.code}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {r.mode === 'story' ? '📖 Truyện' : '🎬 Phim'}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white line-clamp-1 mt-1">{r.name}</h3>
                      <p className="text-xs text-slate-400 line-clamp-1">{r.mediaTitle}</p>
                      <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-300">
                        <span>👥 {r.memberCount} người</span>
                        <span className="text-emerald-400">🎙️ {r.voiceCount} mic</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleJoinRoom(r.code)}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-cyan-500 hover:text-slate-950 text-white font-bold text-xs transition"
                  >
                    Tham Gia Phòng
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RoomHlsVideoPlayer({ src, liveTime = 0, isPlaying = true, isHost = false, formatTime, onReportTime, onFatalFallback }) {
  const videoRef = useRef(null);
  const initialSyncedRef = useRef(false);
  const liveTimeRef = useRef(liveTime);
  const [needTapToPlay, setNeedTapToPlay] = useState(false);

  useEffect(() => {
    liveTimeRef.current = liveTime;
  }, [liveTime]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    initialSyncedRef.current = false;
    setNeedTapToPlay(false);
    let hlsInstance = null;
    const isM3u8 = /hls-proxy|\.m3u8(\?|$)/i.test(src);

    if (!isM3u8 || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
    } else {
      const attach = () => {
        if (window.Hls && window.Hls.isSupported()) {
          hlsInstance = new window.Hls({ enableWorker: true, lowLatencyMode: false });
          hlsInstance.loadSource(src);
          hlsInstance.attachMedia(video);
          hlsInstance.on(window.Hls.Events.ERROR, (_e, data) => {
            if (data?.fatal) {
              onFatalFallback?.();
            }
          });
        } else {
          video.src = src;
        }
      };
      if (window.Hls) {
        attach();
      } else {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.15/dist/hls.min.js';
        script.async = true;
        script.onload = attach;
        document.head.appendChild(script);
      }
    }
    return () => {
      if (hlsInstance) hlsInstance.destroy();
    };
  }, [src]);

  // Host periodic heartbeat every 4s so server always knows exact live timestamp
  useEffect(() => {
    if (!isHost) return;
    const t = setInterval(() => {
      const v = videoRef.current;
      if (v && !v.paused && v.readyState >= 2) {
        onReportTime?.(v.currentTime, true);
      }
    }, 4000);
    return () => clearInterval(t);
  }, [isHost, onReportTime]);

  // Viewers automatically seek & stay synced with Host within ±3.5s
  useEffect(() => {
    const video = videoRef.current;
    if (!video || isHost) return;
    if (video.readyState >= 1 && Math.abs(video.currentTime - liveTime) > 3.5) {
      try { video.currentTime = liveTime; } catch {}
    }
    if (isPlaying && video.paused && !needTapToPlay) {
      video.play().catch(() => setNeedTapToPlay(true));
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [liveTime, isPlaying, isHost, needTapToPlay]);

  const handleUserTapPlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (liveTimeRef.current > 2) {
      try { v.currentTime = liveTimeRef.current; } catch {}
    }
    v.play()
      .then(() => setNeedTapToPlay(false))
      .catch(() => {});
  };

  return (
    <div className="relative w-full h-full bg-black">
      <video
        ref={videoRef}
        controls
        autoPlay
        playsInline
        webkit-playsinline="true"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (!initialSyncedRef.current && liveTimeRef.current > 2) {
            initialSyncedRef.current = true;
            try { v.currentTime = liveTimeRef.current; } catch {}
          }
          v.play().catch(() => setNeedTapToPlay(true));
        }}
        onPlay={(e) => {
          setNeedTapToPlay(false);
          if (isHost) onReportTime?.(e.currentTarget.currentTime, true);
        }}
        onPause={(e) => isHost && onReportTime?.(e.currentTarget.currentTime, false)}
        onSeeked={(e) => isHost && onReportTime?.(e.currentTarget.currentTime, !e.currentTarget.paused)}
        className="w-full h-full object-contain bg-black"
      />
      {needTapToPlay && (
        <button
          type="button"
          onClick={handleUserTapPlay}
          className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-white cursor-pointer z-20"
        >
          <span className="px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 font-black text-xs sm:text-sm shadow-2xl">
            ▶ Chạm Để Xem Đồng Bộ Ngay ({formatTime ? formatTime(liveTime) : `${liveTime}s`})
          </span>
          <span className="text-[11px] text-cyan-200">Tự động tua đúng đoạn mọi người đang xem</span>
        </button>
      )}
    </div>
  );
}

function RemoteAudioPlayer({ stream, onBlocked }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && stream) {
      ref.current.srcObject = stream;
      ref.current.play().catch(() => {
        onBlocked?.();
      });
    }
  }, [stream]);
  return <audio ref={ref} data-temv-voice="true" autoPlay playsInline className="hidden" />;
}
