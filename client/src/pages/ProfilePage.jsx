import React, { useState, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Settings,
  Calendar,
  Music,
  Edit3,
  Newspaper,
  Upload,
  X,
  Save,
  Volume2,
  VolumeX,
  BadgeCheck,
  Search,
  Play,
  Pause
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

const BGM_TRACKS = [
  { name: 'Tiên Nghịch Cổ Cầm Khúc', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { name: 'Thanh Vân Sơn Tiêu Thanh', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { name: 'Vấn Đạo Trường Sinh Nhạc', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

export default function ProfilePage() {
  const { user, setUser, gameConfig, showToast } = useApp();
  const [activeTab, setActiveTab] = useState('posts'); // posts | comments | friends | messages
  const [postContent, setPostContent] = useState('');
  const [editModal, setEditModal] = useState(false);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [sectName, setSectName] = useState(user?.sectName || '');
  const [titleBanner, setTitleBanner] = useState(user?.titleBanner || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [bgmName, setBgmName] = useState(user?.bgmName || '');
  const [bgmUrl, setBgmUrl] = useState(user?.bgmUrl || '');
  const [bgmArtist, setBgmArtist] = useState(user?.bgmArtist || '');
  const [bgmCover, setBgmCover] = useState(user?.bgmCover || '');
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState([]);
  const [musicSearching, setMusicSearching] = useState(false);
  const [playingBgm, setPlayingBgm] = useState(false);
  const audioRef = useRef(null);

  const handleSearchMusic = async () => {
    const q = musicQuery.trim() || 'nhạc cổ trang trung quốc';
    setMusicSearching(true);
    try {
      const res = await apiFetch(`/api/music/search?q=${encodeURIComponent(q)}`);
      setMusicResults(res?.tracks || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setMusicSearching(false);
    }
  };

  if (!user) return <Navigate to="/" replace />;

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/upload', { method: 'POST', body: fd });
      setAvatar(res.url);
      showToast('Đã tải ảnh Avatar lên! Bấm Lưu để áp dụng.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ displayName, bio, sectName, titleBanner, avatar, bgmName, bgmUrl, bgmArtist, bgmCover })
      });
      setUser(res.user);
      setEditModal(false);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postContent.trim()) return;
    try {
      const res = await apiFetch('/api/user/posts', {
        method: 'POST',
        body: JSON.stringify({ content: postContent })
      });
      setUser(res.user);
      setPostContent('');
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleBgm = () => {
    if (!audioRef.current) return;
    if (playingBgm) {
      audioRef.current.pause();
      setPlayingBgm(false);
    } else {
      audioRef.current.play().catch(() => {});
      setPlayingBgm(true);
    }
  };

  const fallbackTrack = BGM_TRACKS.find((t) => t.name === (user.bgmName || bgmName)) || BGM_TRACKS[0];
  const currentTrackUrl = user.bgmUrl || bgmUrl || fallbackTrack.url;
  const currentTrackName = user.bgmName || bgmName || fallbackTrack.name;
  const posts = user.posts || [];

  return (
    <div className="max-w-[1120px] mx-auto space-y-4 pb-16">
      <audio ref={audioRef} src={currentTrackUrl} loop />

      {/* ==================== TOP PROFILE BANNER CARD (EXACT IMAGE 8) ==================== */}
      <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-6 sm:p-8 relative flex flex-col sm:flex-row items-center sm:items-end gap-6">
        <div className="relative">
          <img
            src={user.avatar || '/assets/skins/standing_default.jpg'}
            alt={user.displayName}
            onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover bg-[#0f6b58] ring-4 ring-[#242731]"
          />
          {user.verified && (
            <span
              title="Tài khoản chính chủ Tích Xanh"
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-sky-500 text-white flex items-center justify-center ring-4 ring-[#16171d] shadow-lg"
            >
              <BadgeCheck className="w-5 h-5" />
            </span>
          )}
        </div>

        <div className="text-center sm:text-left pb-2 flex-1">
          <h1 className="text-2xl sm:text-[26px] font-bold text-white flex items-center justify-center sm:justify-start gap-2">
            <span>{user.displayName}</span>
            {user.verified && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold">
                <BadgeCheck className="w-3.5 h-3.5" /> Tích Xanh
              </span>
            )}
          </h1>
          <p className="text-sm font-semibold mt-1" style={{ color: user.realm?.color || '#9ca3af' }}>
            {user.realm?.name || 'Phàm Nhân'}
          </p>
        </div>

        <button
          onClick={() => setEditModal(true)}
          title="Chỉnh sửa trang cá nhân & Avatar"
          className="absolute top-6 right-6 p-2.5 rounded-xl bg-[#22242d] hover:bg-[#2c2f3b] text-gray-300 hover:text-white transition cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* ==================== FOLLOWERS / FOLLOWING ROW (EXACT IMAGE 8) ==================== */}
      <div className="bg-[#16171d] border border-[#242630] rounded-2xl grid grid-cols-2 divide-x divide-[#242630]">
        <div className="p-4 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            NGƯỜI THEO DÕI
          </p>
          <p className="text-lg font-extrabold text-white mt-0.5">{user.followers || 0}</p>
        </div>
        <div className="p-4 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            ĐANG THEO DÕI
          </p>
          <p className="text-lg font-extrabold text-white mt-0.5">{user.following || 0}</p>
        </div>
      </div>

      {/* ==================== TABS ROW (Bài viết | Bình luận | Bằng hữu | Tin nhắn) ==================== */}
      <div className="bg-[#16171d] border border-[#242630] rounded-2xl px-4 flex items-center gap-6 overflow-x-auto">
        {[
          { id: 'posts', label: 'Bài viết' },
          { id: 'comments', label: 'Bình luận' },
          { id: 'friends', label: 'Bằng hữu' },
          { id: 'messages', label: 'Tin nhắn' }
        ].map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`relative py-3.5 text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                active ? 'text-[#3b82f6]' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t.label}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#3b82f6] rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== 2-COLUMN BODY (EXACT IMAGE 8) ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Giới thiệu */}
          <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Giới thiệu</h3>
              <button
                onClick={() => setEditModal(true)}
                className="text-xs font-semibold text-[#3b82f6] hover:underline cursor-pointer"
              >
                Chỉnh sửa
              </button>
            </div>
            <p className="text-xs sm:text-sm text-gray-400">
              {user.bio || `${user.displayName} chưa thêm giới thiệu.`}
            </p>
            <div className="flex items-center gap-2 text-xs text-gray-400 pt-1">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span>Tham gia {new Date(user.createdAt).toLocaleDateString('vi-VN')}</span>
            </div>
          </div>

          {/* Nhạc nền */}
          <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-white">Nhạc nền</h3>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  onClick={toggleBgm}
                  className="w-9 h-9 rounded-full bg-[#23252f] flex items-center justify-center text-gray-300 hover:text-amber-400 shrink-0 cursor-pointer"
                >
                  {playingBgm ? <Volume2 className="w-4 h-4 text-amber-400" /> : <Music className="w-4 h-4" />}
                </button>
                <span className="text-xs text-gray-400 truncate">
                  {user.bgmName || 'Chưa có nhạc nền'}
                </span>
              </div>
              <button
                onClick={() => setEditModal(true)}
                className="px-3 py-1.5 rounded-lg bg-[#252732] hover:bg-[#2f3240] text-xs font-semibold text-gray-200 flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" /> Đặt
              </button>
            </div>
          </div>

          {/* Bằng hữu */}
          <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-2">
            <h3 className="text-base font-bold text-white">Bằng hữu</h3>
            <p className="text-xs text-gray-400">Chưa có bằng hữu hiển thị.</p>
          </div>
        </div>

        {/* Right Column (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Status Composer */}
          <form
            onSubmit={handleCreatePost}
            className="bg-[#16171d] border border-[#242630] rounded-2xl p-4 flex items-center gap-3"
          >
            <img
              src={user.avatar}
              alt={user.displayName}
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
            <input
              type="text"
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder={`Bạn đang nghĩ gì, ${user.displayName}?`}
              className="flex-1 px-4 py-2.5 rounded-full bg-[#22242d] border border-[#2d303c] focus:border-amber-500/50 outline-none text-xs sm:text-sm text-gray-200 placeholder-gray-400"
            />
            {postContent.trim() && (
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#3b82f6] text-white text-xs font-bold cursor-pointer"
              >
                Đăng
              </button>
            )}
          </form>

          {/* Feed or Empty State */}
          {posts.length === 0 ? (
            <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-12 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#22242d] flex items-center justify-center mx-auto text-gray-500">
                <Newspaper className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-white">Chưa có bài viết</h3>
              <p className="text-xs text-gray-400">
                Bạn chưa đăng bài nào. Hãy chia sẻ suy nghĩ đầu tiên!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((p) => (
                <div
                  key={p.id}
                  className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <img src={user.avatar} alt={user.displayName} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <p className="text-sm font-bold text-white">{user.displayName}</p>
                      <p className="text-[11px] text-gray-500">
                        {new Date(p.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">{p.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ==================== EDIT PROFILE & AVATAR MODAL ==================== */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#181920] border border-[#2d303c] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#262832]">
              <h3 className="text-base font-bold text-white">Chỉnh Sửa Trang Cá Nhân & Avatar</h3>
              <button onClick={() => setEditModal(false)} className="text-gray-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-300">Chọn Mô Hình 2D làm Avatar</label>
                  <label className="px-3 py-1.5 rounded-lg bg-[#252834] hover:bg-[#303443] text-xs font-semibold text-amber-300 flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Tải ảnh riêng
                    <input type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
                  </label>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {(gameConfig.avatarPresets || []).map((av, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setAvatar(av)}
                      className={`p-0.5 rounded-xl border-2 transition cursor-pointer ${
                        avatar === av ? 'border-amber-400 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={av} alt="preset" className="w-12 h-12 rounded-lg object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Tên hiển thị</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#111216] border border-[#2b2e3a] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Tông Môn</label>
                  <input
                    type="text"
                    value={sectName}
                    onChange={(e) => setSectName(e.target.value)}
                    placeholder="VD: Chiến Thần Điện"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#111216] border border-[#2b2e3a] text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Danh hiệu Bình Luận</label>
                  <input
                    type="text"
                    value={titleBanner}
                    onChange={(e) => setTitleBanner(e.target.value)}
                    placeholder="VD: Tuế Nguyệt Bình An"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#111216] border border-[#2b2e3a] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">🎵 Tìm Nhạc Nền Trang Cá Nhân (API Âm Nhạc)</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={musicQuery}
                      onChange={(e) => setMusicQuery(e.target.value)}
                      placeholder="Tìm bài hát (VD: Sơn Tùng, Cổ Trang, Anime)..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[#111216] border border-[#2b2e3a] text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={handleSearchMusic}
                      className="px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" /> {musicSearching ? '...' : 'Tìm'}
                    </button>
                  </div>
                  {bgmName && (
                    <p className="text-[11px] text-emerald-300 mt-1 truncate">
                      ✅ Đang chọn: <strong>{bgmName}</strong> {bgmArtist ? `— ${bgmArtist}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {musicResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-[#111216] border border-purple-500/30">
                  {musicResults.map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => {
                        setBgmName(tr.name);
                        setBgmUrl(tr.url);
                        setBgmArtist(tr.artist);
                        setBgmCover(tr.cover);
                        showToast(`Đã chọn bài "${tr.name}"! Bấm Lưu để gắn lên trang cá nhân.`);
                      }}
                      className={`w-full p-2 rounded-lg flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                        bgmUrl === tr.url ? 'bg-purple-500/25 border border-purple-400' : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={tr.cover} alt="" className="w-8 h-8 rounded object-cover shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{tr.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{tr.artist}</p>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 font-bold shrink-0">
                        Chọn
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">Giới thiệu bản thân</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#111216] border border-[#2b2e3a] text-sm text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#3b82f6] hover:bg-[#2563eb] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Lưu Hồ Sơ
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
