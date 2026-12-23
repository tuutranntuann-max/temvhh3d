import React, { useState, useRef, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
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
  Pause,
  Image as ImageIcon,
  Users,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';
import AvatarWithFrame from '../components/AvatarWithFrame';

const COVER_PRESETS = [
  { name: 'Sơn Phong Thủy Mặc', url: '/assets/thuymac/son_phong_bg.jpg' },
  { name: 'Tông Môn Tiên Cảnh', url: '/assets/thuymac/tong_mon_bg.jpg' },
  { name: 'Hào Quang Liên Hoa', url: '/assets/thuymac/meditation_stage.jpg' },
  { name: 'Đấu Trường Bát Quái', url: '/assets/thuymac/boss_arena_bg.jpg' }
];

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
  const [coverImage, setCoverImage] = useState(user?.coverImage || '');
  const [coverModal, setCoverModal] = useState(false);
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);
  const [friends, setFriends] = useState([]);
  const [bgmName, setBgmName] = useState(user?.bgmName || '');
  const [bgmUrl, setBgmUrl] = useState(user?.bgmUrl || '');
  const [bgmArtist, setBgmArtist] = useState(user?.bgmArtist || '');
  const [bgmCover, setBgmCover] = useState(user?.bgmCover || '');
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState([]);
  const [musicSearching, setMusicSearching] = useState(false);
  const [playingBgm, setPlayingBgm] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    apiFetch('/api/social/friends')
      .then((res) => setFriends(res?.friends || []))
      .catch(() => {});
  }, [user?.id]);

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/upload', { method: 'POST', body: fd });
      const saved = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ coverImage: res.url })
      });
      setCoverImage(res.url);
      setUser(saved.user);
      setCoverModal(false);
      showToast('Đã cập nhật ảnh bìa trang cá nhân!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSelectCoverPreset = async (url) => {
    try {
      const saved = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ coverImage: url })
      });
      setCoverImage(url);
      setUser(saved.user);
      setCoverModal(false);
      showToast('Đã đổi ảnh bìa trang cá nhân!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSelectMusicTrack = async (track) => {
    try {
      const saved = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          bgmName: track.title || track.name,
          bgmUrl: track.previewUrl || track.url,
          bgmArtist: track.artist || '',
          bgmCover: track.cover || ''
        })
      });
      setBgmName(track.title || track.name);
      setBgmUrl(track.previewUrl || track.url);
      setBgmArtist(track.artist || '');
      setBgmCover(track.cover || '');
      setUser(saved.user);
      setMusicPickerOpen(false);
      showToast(`🎵 Đã đặt "${track.title || track.name}" làm nhạc nền trang cá nhân!`);
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.src = track.previewUrl || track.url;
          audioRef.current.load();
          audioRef.current.play().then(() => setPlayingBgm(true)).catch(() => {});
        }
      }, 120);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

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
      if (audioRef.current.src !== currentTrackUrl) {
        audioRef.current.src = currentTrackUrl;
        audioRef.current.load();
      }
      audioRef.current
        .play()
        .then(() => setPlayingBgm(true))
        .catch(() => showToast('Trình duyệt chặn phát tự động, bấm lại nút Phát nhạc nhé!', 'error'));
    }
  };

  const fallbackTrack = BGM_TRACKS.find((t) => t.name === (user.bgmName || bgmName)) || BGM_TRACKS[0];
  const currentTrackUrl = user.bgmUrl || bgmUrl || fallbackTrack.url;
  const currentTrackName = user.bgmName || bgmName || fallbackTrack.name;
  const posts = user.posts || [];

  return (
    <div className="max-w-[1120px] mx-auto space-y-4 pb-16">
      <audio ref={audioRef} src={currentTrackUrl} loop />

      {/* ==================== TOP PROFILE BANNER + COVER IMAGE ==================== */}
      <div className="bg-[#16171d] border border-[#242630] rounded-2xl overflow-hidden relative">
        {/* Cover Banner */}
        <div className="relative h-44 sm:h-56 w-full bg-gradient-to-r from-[#13242b] via-[#1b1c29] to-[#271b24] overflow-hidden">
          <img
            src={user.coverImage || coverImage || '/assets/thuymac/son_phong_bg.jpg'}
            alt="Ảnh bìa trang cá nhân"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16171d] via-[#16171d]/25 to-transparent" />
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              onClick={() => setCoverModal(true)}
              className="px-3 py-2 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition"
            >
              <ImageIcon className="w-4 h-4 text-amber-300" /> Đổi Ảnh Bìa
            </button>
            <button
              onClick={() => setEditModal(true)}
              title="Chỉnh sửa trang cá nhân & Avatar"
              className="p-2 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15 text-gray-200 hover:text-white transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-6 -mt-14 relative z-10 flex flex-col sm:flex-row items-center sm:items-end gap-5">
          <div className="relative">
            <AvatarWithFrame
              src={user.avatar || '/assets/skins/standing_default.jpg'}
              alt={user.displayName}
              frameId={user.equippedFrame}
              size={124}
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

          <div className="text-center sm:text-left pb-1 flex-1">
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
        </div>
      </div>

      {/* ==================== FOLLOWERS / FOLLOWING ROW (EXACT IMAGE 8) ==================== */}
      <div className="bg-[#16171d] border border-[#242630] rounded-2xl grid grid-cols-2 divide-x divide-[#242630]">
        <div className="p-4 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            NGƯỜI THEO DÕI
          </p>
          <p className="text-lg font-extrabold text-white mt-0.5">
            {(user.followers || 0) >= 1000000
              ? `${((user.followers || 0) / 1000000).toFixed((user.followers || 0) % 1000000 === 0 ? 0 : 1)}M`
              : (user.followers || 0) >= 1000
              ? `${((user.followers || 0) / 1000).toFixed(1)}K`
              : user.followers || 0}
          </p>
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

          {/* Nhạc nền + Chọn & Phát trực tiếp */}
          <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Music className="w-4 h-4 text-purple-400" /> Nhạc nền
              </h3>
              <button
                onClick={() => {
                  setMusicPickerOpen((v) => !v);
                  if (!musicPickerOpen && musicResults.length === 0) handleSearchMusic();
                }}
                className="px-3 py-1 rounded-lg bg-purple-600/25 hover:bg-purple-600/40 border border-purple-400/40 text-xs font-bold text-purple-200 flex items-center gap-1 cursor-pointer"
              >
                <Search className="w-3 h-3" /> {musicPickerOpen ? 'Đóng' : 'Chọn Nhạc'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e2029] border border-[#2a2d3a]">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={user.bgmCover || bgmCover || '/assets/logo-temv.jpg'}
                  alt="BGM"
                  className={`w-10 h-10 rounded-full object-cover ring-2 ring-purple-400/50 shrink-0 ${playingBgm ? 'animate-spin [animation-duration:8s]' : ''}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{currentTrackName}</div>
                  <div className="text-[11px] text-gray-400 truncate">{user.bgmArtist || bgmArtist || 'Nhạc nền trang cá nhân'}</div>
                </div>
              </div>
              <button
                onClick={toggleBgm}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer shadow"
              >
                {playingBgm ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playingBgm ? 'Tạm dừng' : 'Phát'}
              </button>
            </div>

            {musicPickerOpen && (
              <div className="space-y-2 pt-1">
                <div className="flex gap-1.5">
                  <input
                    value={musicQuery}
                    onChange={(e) => setMusicQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchMusic()}
                    placeholder="Tìm tên bài hát, ca sĩ (VD: Sơn Tùng, Cổ Trang)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#22242d] border border-[#303341] text-xs text-white focus:outline-none focus:border-purple-400"
                  />
                  <button
                    onClick={handleSearchMusic}
                    disabled={musicSearching}
                    className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
                  >
                    {musicSearching ? '...' : 'Tìm'}
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {musicResults.map((tr) => (
                    <div
                      key={tr.id || tr.previewUrl}
                      className="p-2 rounded-xl bg-[#1e2029] hover:bg-[#262936] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={tr.cover} alt="" className="w-8 h-8 rounded object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{tr.title}</div>
                          <div className="text-[10px] text-gray-400 truncate">{tr.artist}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSelectMusicTrack(tr)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Đặt Nhạc
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bằng hữu (Danh sách bạn bè thật) */}
          <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-cyan-400" /> Bằng hữu ({friends.length})
              </h3>
              {friends.length > 0 && (
                <button
                  onClick={() => setActiveTab('friends')}
                  className="text-xs font-semibold text-cyan-400 hover:underline cursor-pointer"
                >
                  Xem tất cả
                </button>
              )}
            </div>
            {friends.length === 0 ? (
              <p className="text-xs text-gray-400">Chưa có bằng hữu nào. Hãy kết bạn ở Chat Thế Giới hoặc Phòng Chung!</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {friends.slice(0, 6).map((f) => (
                  <Link
                    key={f.id}
                    to={`/profile/${f.id}`}
                    className="p-2 rounded-xl bg-[#1e2029] hover:bg-[#262936] flex items-center gap-2 transition"
                  >
                    <div className="relative shrink-0">
                      <img src={f.avatar || '/assets/skins/standing_default.jpg'} alt={f.displayName} className="w-8 h-8 rounded-full object-cover" />
                      {f.isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1e2029]" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{f.displayName}</div>
                      <div className="text-[10px] text-amber-300 truncate">{f.realmName || 'Tu Sĩ'}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Tab Bằng hữu full view */}
          {activeTab === 'friends' ? (
            <div className="bg-[#16171d] border border-[#242630] rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-white">Danh Sách Bằng Hữu ({friends.length})</h3>
              {friends.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">Bạn chưa kết bạn với đạo hữu nào.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {friends.map((f) => (
                    <div key={f.id} className="p-3 rounded-xl bg-[#1e2029] border border-[#2a2d3a] flex items-center justify-between gap-2">
                      <Link to={`/profile/${f.id}`} className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <img src={f.avatar || '/assets/skins/standing_default.jpg'} alt={f.displayName} className="w-11 h-11 rounded-full object-cover" />
                          {f.isOnline && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#1e2029]" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{f.displayName}</div>
                          <div className="text-xs text-amber-300 truncate">{f.realmName || 'Tu Sĩ'}</div>
                        </div>
                      </Link>
                      <button
                        onClick={() => window.dispatchEvent(new CustomEvent('temv:open-dm', { detail: f }))}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Nhắn
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
          <>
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
          </>
          )}
        </div>
      </div>

      {/* ==================== MODAL ĐỔI ẢNH BÌA ==================== */}
      {coverModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setCoverModal(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-[#16171d] border border-[#2b2e3b] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-300" /> Chọn Ảnh Bìa Trang Cá Nhân
              </h3>
              <button onClick={() => setCoverModal(false)} className="text-gray-400 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <label className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" /> Tải Ảnh Bìa Từ Máy Tính / Điện Thoại
              <input type="file" accept="image/*" onChange={handleUploadCover} className="hidden" />
            </label>
            <div className="text-xs font-bold text-gray-400">Hoặc chọn ảnh bìa Tiên Hiệp có sẵn:</div>
            <div className="grid grid-cols-2 gap-2.5">
              {COVER_PRESETS.map((p) => (
                <button
                  key={p.url}
                  onClick={() => handleSelectCoverPreset(p.url)}
                  className="group relative h-24 rounded-xl overflow-hidden border border-[#303341] hover:border-amber-400 cursor-pointer"
                >
                  <img src={p.url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-[11px] font-bold text-white">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== EDIT PROFILE & AVATAR MODAL ==================== */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#181920] border border-[#2d303c] rounded-2xl p-6 space-y-4">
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
                  {(gameConfig.avatarPresets || []).map((av, idx) => {
                    const matchedSkin = (gameConfig.skins || []).find((s) => s.standingImage === av || s.image === av);
                    const isStarter = idx === 0 || !matchedSkin || matchedSkin.id === 'skin_default';
                    const unlocked = user.role === 'admin' || isStarter || (user.ownedSkins || []).includes(matchedSkin?.id);
                    return (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => {
                          if (!unlocked) {
                            showToast(`Cần mua Pháp Y 【${matchedSkin?.name || 'Skin'}】 trong Shop Game hoặc nhận từ Sự Kiện để dùng Avatar này!`, 'error');
                            return;
                          }
                          setAvatar(av);
                        }}
                        className={`relative p-0.5 rounded-xl border-2 transition cursor-pointer ${
                          avatar === av
                            ? 'border-amber-400 scale-105'
                            : unlocked
                            ? 'border-transparent opacity-80 hover:opacity-100'
                            : 'border-transparent opacity-45 grayscale'
                        }`}
                        title={unlocked ? (matchedSkin?.name || 'Avatar') : `Khóa — Cần mua ${matchedSkin?.name || 'Skin'} ở Shop hoặc nhận từ Sự Kiện`}
                      >
                        <img src={av} alt="preset" className="w-12 h-12 rounded-lg object-cover" />
                        {!unlocked && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/45 rounded-lg text-xs">🔒</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CHỌN KHUNG AVATAR ĐẶC BIỆT */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-amber-300">🔥 Chọn Khung Avatar Đặc Biệt (Mua Shop / Sự Kiện)</label>
                  <span className="text-[11px] text-gray-400">
                    💎 {(user?.items?.linhThach || 0).toLocaleString('vi-VN')} Linh Thạch
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await apiFetch('/api/game/cosmetics/equip', {
                          method: 'POST',
                          body: JSON.stringify({ category: 'frame', itemId: null })
                        });
                        if (res.user) setUser(res.user);
                        showToast('Đã tháo khung Avatar.');
                      } catch (err) {
                        showToast(err.message, 'error');
                      }
                    }}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition ${
                      !user.equippedFrame
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-[#111216] border-[#2b2e3a] text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    <AvatarWithFrame src={avatar || user.avatar} alt="Không khung" frameId={null} size={46} />
                    <span className="text-[10px] font-bold">Không Khung</span>
                  </button>

                  {(gameConfig.avatarFrames || []).map((fr) => {
                    const owned = user.role === 'admin' || (user.ownedFrames || []).includes(fr.id);
                    const equipped = user.equippedFrame === fr.id;
                    return (
                      <button
                        type="button"
                        key={fr.id}
                        onClick={async () => {
                          try {
                            const endpoint = owned ? '/api/game/cosmetics/equip' : '/api/game/cosmetics/buy';
                            const res = await apiFetch(endpoint, {
                              method: 'POST',
                              body: JSON.stringify({ category: 'frame', itemId: fr.id })
                            });
                            if (res.user) setUser(res.user);
                            showToast(res.message || `Đã trang bị ${fr.name}!`);
                          } catch (err) {
                            showToast(err.message, 'error');
                          }
                        }}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition ${
                          equipped
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : owned
                            ? 'bg-[#111216] border-emerald-500/40 text-emerald-200 hover:border-emerald-400'
                            : 'bg-[#111216] border-[#2b2e3a] text-gray-300 hover:border-amber-400/60'
                        }`}
                      >
                        <div className="py-1">
                          <AvatarWithFrame src={avatar || user.avatar} alt={fr.name} frameId={fr.id} size={46} />
                        </div>
                        <span className="text-[10px] font-bold truncate w-full text-center">{fr.name}</span>
                        <span className={`text-[9px] font-bold ${equipped ? 'text-amber-300' : owned ? 'text-emerald-400' : 'text-rose-300'}`}>
                          {equipped ? '✓ Đang Dùng' : owned ? 'Trang Bị' : `🔒 Mua ${fr.priceLinhThach} LT`}
                        </span>
                      </button>
                    );
                  })}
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
