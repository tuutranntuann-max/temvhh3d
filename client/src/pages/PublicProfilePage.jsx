import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BadgeCheck, UserPlus, Check, MessageSquare, Gem, Heart,
  Music, Play, Pause, ArrowLeft, Newspaper, Shield, Sparkles, X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

export default function PublicProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user, setUser, setAuthModalOpen, showToast } = useApp();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playingBgm, setPlayingBgm] = useState(false);
  const [transferModal, setTransferModal] = useState(false);
  const [transferAmount, setTransferAmount] = useState(50);
  const [transferNote, setTransferNote] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);
  const audioRef = useRef(null);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/users/${encodeURIComponent(userId)}/public`);
      setProfile(res.profile);
    } catch (err) {
      showToast(err.message || 'Không tìm thấy trang cá nhân!', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.id === userId) {
      navigate('/profile', { replace: true });
      return;
    }
    loadProfile();
  }, [userId, user?.id]);

  const toggleBgm = () => {
    if (!audioRef.current || !profile?.bgmUrl) return;
    if (playingBgm) {
      audioRef.current.pause();
      setPlayingBgm(false);
    } else {
      if (audioRef.current.src !== profile.bgmUrl) {
        audioRef.current.src = profile.bgmUrl;
        audioRef.current.load();
      }
      audioRef.current
        .play()
        .then(() => setPlayingBgm(true))
        .catch(() => showToast('Bấm lại nút Phát để nghe nhạc trang cá nhân!', 'error'));
    }
  };

  const handleAddFriend = async () => {
    if (!user) return setAuthModalOpen(true);
    try {
      const res = await apiFetch('/api/social/friends/request', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: profile.id })
      });
      showToast(res.message);
      loadProfile();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleFollow = async () => {
    if (!user) return setAuthModalOpen(true);
    try {
      const res = await apiFetch(`/api/users/${encodeURIComponent(profile.id)}/follow`, { method: 'POST' });
      setProfile((p) => (p ? { ...p, isFollowing: res.isFollowing, followers: res.followers } : p));
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenDm = () => {
    if (!user) return setAuthModalOpen(true);
    window.dispatchEvent(new CustomEvent('temv:open-dm', { detail: profile }));
  };

  const handleTransferLinhThach = async (e) => {
    e.preventDefault();
    if (!user) return setAuthModalOpen(true);
    setTransferBusy(true);
    try {
      const res = await apiFetch('/api/social/transfer-linhthach', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: profile.id,
          amount: Number(transferAmount),
          note: transferNote.trim()
        })
      });
      if (res.user) setUser(res.user);
      showToast(res.message);
      setTransferModal(false);
      setTransferNote('');
      loadProfile();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTransferBusy(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-cyan-300 animate-pulse">Đang mở trang cá nhân đạo hữu...</div>;
  }

  if (!profile) {
    return (
      <div className="py-20 text-center space-y-3">
        <p className="text-slate-400">Không tìm thấy hồ sơ đạo hữu này.</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer"
        >
          ← Quay lại
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto space-y-5 pb-16">
      {profile.bgmUrl && <audio ref={audioRef} src={profile.bgmUrl} loop onEnded={() => setPlayingBgm(false)} />}

      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Quay lại
      </button>

      {/* Top Banner Card with Cover Image */}
      <div className="bg-[#16171d] border border-[#242630] rounded-3xl overflow-hidden">
        <div className="relative h-40 sm:h-52 w-full bg-gradient-to-r from-[#13242b] via-[#1b1c29] to-[#271b24]">
          <img
            src={profile.coverImage || '/assets/thuymac/son_phong_bg.jpg'}
            alt="Ảnh bìa"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16171d] via-[#16171d]/25 to-transparent" />
        </div>
        <div className="px-6 sm:px-8 pb-6 -mt-14 relative z-10 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
          <div className="relative">
            <img
              src={profile.avatar || '/assets/skins/standing_default.jpg'}
              alt={profile.displayName}
              onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
              className="w-28 h-28 rounded-full object-cover ring-4 ring-[#242731] bg-slate-800"
            />
            <span
              title={profile.isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
              className={`absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full ring-4 ring-[#16171d] ${
                profile.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
          </div>

          <div className="text-center sm:text-left space-y-1">
            <h1 className="text-2xl font-black text-white flex items-center justify-center sm:justify-start gap-2">
              <span>{profile.displayName}</span>
              {profile.verified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold">
                  <BadgeCheck className="w-3.5 h-3.5" /> Tích Xanh
                </span>
              )}
            </h1>
            <p className="text-sm font-bold" style={{ color: profile.realm?.color || '#fbbf24' }}>
              {profile.realm?.name || 'Phàm Nhân'} • ⚔️ Chiến Lực: {(profile.combatPower || 0).toLocaleString('vi-VN')}
            </p>
            {profile.sectName && (
              <p className="text-xs text-cyan-300 font-semibold flex items-center justify-center sm:justify-start gap-1">
                <Shield className="w-3.5 h-3.5" /> Tông Môn: {profile.sectName}
              </p>
            )}
            {profile.bio && <p className="text-xs text-slate-300 max-w-md pt-1">{profile.bio}</p>}
          </div>
        </div>

        {/* Action Buttons: Kết Bạn + Nhắn Tin + Chuyển Linh Thạch + Theo Dõi */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {profile.isFriend ? (
            <span className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Bạn Bè
            </span>
          ) : profile.friendRequestPending ? (
            <span className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold">
              ⏳ Đã Gửi Kết Bạn
            </span>
          ) : (
            <button
              type="button"
              onClick={handleAddFriend}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Kết Bạn
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenDm}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" /> Nhắn Tin
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) return setAuthModalOpen(true);
              setTransferModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Gem className="w-4 h-4" /> Chuyển Linh Thạch
          </button>

          <button
            type="button"
            onClick={handleFollow}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              profile.isFollowing
                ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${profile.isFollowing ? 'fill-current' : ''}`} />
            {profile.isFollowing ? 'Đang Theo Dõi' : 'Theo Dõi'}
          </button>
        </div>
        </div>
      </div>

      {/* Bằng Hữu của đạo hữu này */}
      {Array.isArray(profile.friendsList) && profile.friendsList.length > 0 && (
        <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">👥 Bằng Hữu ({profile.friendsList.length})</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {profile.friendsList.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => navigate(`/profile/${f.id}`)}
                className="p-2.5 rounded-xl bg-[#1e2029] hover:bg-[#262936] flex items-center gap-2.5 text-left transition cursor-pointer"
              >
                <div className="relative shrink-0">
                  <img src={f.avatar || '/assets/skins/standing_default.jpg'} alt={f.displayName} className="w-9 h-9 rounded-full object-cover" />
                  {f.isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1e2029]" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{f.displayName}</div>
                  <div className="text-[10px] text-amber-300 truncate">{f.realmName}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stats + Profile Music Player */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5 bg-[#16171d] border border-[#242630] rounded-2xl p-5 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] uppercase text-slate-400 font-bold">Theo dõi</p>
            <p className="text-lg font-black text-white mt-0.5">
              {(profile.followers || 0) >= 1000000
                ? `${((profile.followers || 0) / 1000000).toFixed((profile.followers || 0) % 1000000 === 0 ? 0 : 1)}M`
                : (profile.followers || 0) >= 1000
                ? `${((profile.followers || 0) / 1000).toFixed(1)}K`
                : profile.followers || 0}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-slate-400 font-bold">Đang theo</p>
            <p className="text-lg font-black text-white mt-0.5">{profile.following || 0}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-amber-400 font-bold">Linh Thạch</p>
            <p className="text-lg font-black text-amber-300 mt-0.5">💎 {(profile.linhThach || 0).toLocaleString('vi-VN')}</p>
          </div>
        </div>

        <div className="md:col-span-7 bg-gradient-to-r from-[#161a2b] via-[#19162b] to-[#1d1725] border border-purple-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={profile.bgmCover || '/assets/logo-temv.jpg'}
              alt="BGM"
              className={`w-12 h-12 rounded-full object-cover ring-2 ring-purple-400/50 shrink-0 ${playingBgm ? 'animate-spin [animation-duration:8s]' : ''}`}
            />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-purple-300 font-bold flex items-center gap-1">
                <Music className="w-3 h-3" /> Âm Nhạc Trang Cá Nhân
              </p>
              <p className="text-sm font-extrabold text-white truncate">
                {profile.bgmName || 'Chưa gắn nhạc nền'}
              </p>
              {profile.bgmArtist && <p className="text-[11px] text-slate-400 truncate">{profile.bgmArtist}</p>}
            </div>
          </div>

          {profile.bgmUrl ? (
            <button
              type="button"
              onClick={toggleBgm}
              className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs flex items-center gap-1.5 shrink-0 cursor-pointer shadow"
            >
              {playingBgm ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              {playingBgm ? 'Tạm Dừng' : 'Nghe Nhạc'}
            </button>
          ) : (
            <span className="text-[11px] text-slate-500 shrink-0">Chưa có bài hát</span>
          )}
        </div>
      </div>

      {/* Posts Feed */}
      <div className="space-y-3">
        <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-400" /> Bài Viết Của {profile.displayName} ({profile.posts?.length || 0})
        </h2>
        {!profile.posts?.length ? (
          <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-10 text-center text-xs text-slate-400">
            <Newspaper className="w-7 h-7 mx-auto mb-2 opacity-40" />
            Đạo hữu này chưa đăng bài viết nào.
          </div>
        ) : (
          profile.posts.map((p) => (
            <div key={p.id} className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-2">
              <p className="text-[11px] text-slate-500">{new Date(p.createdAt).toLocaleString('vi-VN')}</p>
              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">{p.content}</p>
            </div>
          ))
        )}
      </div>

      {/* Transfer Linh Thạch Modal */}
      {transferModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleTransferLinhThach}
            className="w-full max-w-md bg-[#161925] border border-amber-500/40 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-amber-300 flex items-center gap-2">
                <Gem className="w-5 h-5" /> Chuyển Linh Thạch Cho {profile.displayName}
              </h3>
              <button type="button" onClick={() => setTransferModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Linh Thạch hiện có của bạn: <strong className="text-amber-300">💎 {(user?.items?.linhThach || 0).toLocaleString('vi-VN')}</strong>
            </p>
            <div className="flex gap-2">
              {[10, 50, 100, 500].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setTransferAmount(v)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    Number(transferAmount) === v
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-white/5 text-slate-300 border-white/10'
                  }`}
                >
                  {v} 💎
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              required
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder="Nhập số Linh Thạch muốn chuyển..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-amber-400/40 text-sm font-bold text-amber-300 outline-none"
            />
            <input
              type="text"
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              placeholder="Lời nhắn kèm theo (tùy chọn)..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white outline-none"
            />
            <button
              type="submit"
              disabled={transferBusy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs cursor-pointer"
            >
              {transferBusy ? 'Đang chuyển...' : `💎 Xác Nhận Chuyển ${Number(transferAmount || 0).toLocaleString('vi-VN')} Linh Thạch`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
