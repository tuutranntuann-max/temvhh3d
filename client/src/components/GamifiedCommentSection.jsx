import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThumbsUp, CornerDownRight, Clock, Smile, Send, Eye, MessageSquarePlus } from 'lucide-react';
import { apiFetch } from '../api';
import { useApp } from '../context/AppContext';

const STICKER_LIST = [
  { id: 'st1', label: 'Đạo hữu xin dừng bước!', emoji: '🙏⚡' },
  { id: 'st2', label: 'Bái kiến Lão Tổ!', emoji: '🙇‍♂️👑' },
  { id: 'st3', label: 'Giao bảo vật ra!', emoji: '😈🔥' },
  { id: 'st4', label: 'Độ kiếp thành công!', emoji: '🧘‍♂️✨' },
  { id: 'st5', label: 'Một kiếm trảm thiên địa!', emoji: '🗡️🌌' },
  { id: 'st6', label: 'Cẩn thận Thiên Lôi!', emoji: '⛈️💀' },
  { id: 'st7', label: 'Truyện cuốn thực sự!', emoji: '📖💯' },
  { id: 'st8', label: 'Hóng chương mới', emoji: '🍉👀' }
];

function timeAgo(iso) {
  if (!iso) return 'Vừa xong';
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} giờ trước`;
  return `${Math.floor(diffH / 24)} ngày trước`;
}

export default function GamifiedCommentSection({ targetId = 'global', episodeLabel = 'Chương hiện tại' }) {
  const { user, setUser, showToast, setAuthModalOpen } = useApp();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState(null);
  const [stickerModal, setStickerModal] = useState(false);
  const [filterMode, setFilterMode] = useState('all');
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [revealedSpoilers, setRevealedSpoilers] = useState({});

  const [hoveredSkinCard, setHoveredSkinCard] = useState(null);
  const [hoveredPhapTuong, setHoveredPhapTuong] = useState(null);
  const [hoveredRealm, setHoveredRealm] = useState(null);

  const loadComments = async () => {
    try {
      const res = await apiFetch(`/api/comments?targetId=${encodeURIComponent(targetId)}`);
      setComments(res.comments || []);
    } catch {}
  };

  useEffect(() => {
    loadComments();
  }, [targetId]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await apiFetch('/api/comments', {
        method: 'POST',
        body: JSON.stringify({
          targetId,
          episodeLabel,
          content: text,
          isSpoiler,
          sticker: selectedSticker
        })
      });
      setComments((prev) => [res.comment, ...prev]);
      if (res.user) setUser(res.user);
      setText('');
      setSelectedSticker(null);
      setIsSpoiler(false);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLike = async (cmtId) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await apiFetch(`/api/comments/${cmtId}/like`, { method: 'POST' });
      setComments((prev) => prev.map((c) => (c.id === cmtId ? res.comment : c)));
    } catch {}
  };

  const handleSendReply = async (cmtId) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await apiFetch(`/api/comments/${cmtId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ content: replyText })
      });
      setComments((prev) => prev.map((c) => (c.id === cmtId ? res.comment : c)));
      setReplyingId(null);
      setReplyText('');
      showToast('Đã gửi phản hồi!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const displayedComments =
    filterMode === 'ep'
      ? comments.filter((c) => c.episodeLabel === episodeLabel)
      : comments;

  return (
    <section className="hh-surface rounded-2xl p-5 sm:p-7 space-y-6">
      {/* Comment Composer */}
      <form onSubmit={handlePostComment} className="space-y-3">
        <div className="flex items-start gap-3.5">
          <img
            src={user?.avatar || '/assets/skins/standing_default.jpg'}
            alt="avatar"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover ring-2 ring-[#2d303c] shrink-0"
          />
          <div className="flex-1 relative">
            <textarea
              rows={3}
              maxLength={2000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Viết bình luận cảm nhận của đạo hữu..."
              className="w-full p-3.5 pr-16 rounded-xl bg-[#111319] border border-[#2a2e3d] focus:border-amber-500/60 outline-none text-sm text-gray-100 placeholder-gray-500 resize-none"
            />
            <span className="absolute top-2.5 right-3 text-[11px] text-gray-500">
              {2000 - text.length}
            </span>

            {selectedSticker && (
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#22242e] border border-amber-500/30 text-xs">
                <span className="text-lg">{selectedSticker.emoji}</span>
                <span className="font-semibold text-amber-300">{selectedSticker.label}</span>
                <button
                  type="button"
                  onClick={() => setSelectedSticker(null)}
                  className="text-gray-400 hover:text-white ml-1 cursor-pointer"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pl-0 sm:pl-[68px]">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isSpoiler}
              onChange={(e) => setIsSpoiler(e.target.checked)}
              className="accent-amber-500 w-4 h-4 rounded"
            />
            <span>Tiết lộ nội dung (Spoiler)?</span>
          </label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStickerModal(!stickerModal)}
              className="px-3.5 py-2 rounded-xl bg-[#202431] hover:bg-[#292e3f] border border-[#32374a] text-xs font-semibold text-gray-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Smile className="w-4 h-4 text-amber-400" /> Stickers
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#d99b1e] hover:bg-[#eab308] text-[#111216] font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Gửi Bình Luận
            </button>
          </div>
        </div>

        <AnimatePresence>
          {stickerModal && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="ml-0 sm:ml-[68px] p-3.5 rounded-2xl bg-[#111319] border border-[#2c3040] grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {STICKER_LIST.map((st) => (
                <button
                  type="button"
                  key={st.id}
                  onClick={() => {
                    setSelectedSticker(st);
                    setStickerModal(false);
                  }}
                  className="p-2.5 rounded-xl bg-[#1a1d26] hover:bg-[#252936] border border-[#2a2e3d] text-left flex items-center gap-2 cursor-pointer"
                >
                  <span className="text-xl">{st.emoji}</span>
                  <span className="text-[11px] font-medium text-gray-200 leading-tight">{st.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#252936]">
        <div className="inline-flex items-center gap-2 border-b-2 border-amber-500 pb-1.5">
          <span className="text-sm font-extrabold tracking-wide text-white uppercase">
            {displayedComments.length} BÌNH LUẬN
          </span>
        </div>

        <div className="inline-flex rounded-xl bg-[#111319] p-1 border border-[#272b38] text-xs font-bold">
          <button
            onClick={() => setFilterMode('ep')}
            className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              filterMode === 'ep' ? 'bg-[#d99b1e] text-[#111216]' : 'text-gray-400 hover:text-white'
            }`}
          >
            {episodeLabel}
          </button>
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              filterMode === 'all' ? 'bg-[#d99b1e] text-[#111216]' : 'text-gray-400 hover:text-white'
            }`}
          >
            Tất cả
          </button>
        </div>
      </div>

      {/* Empty State when no real user has commented yet */}
      {displayedComments.length === 0 ? (
        <div className="py-12 text-center space-y-2.5">
          <div className="w-14 h-14 rounded-full bg-[#1d202b] flex items-center justify-center mx-auto text-gray-500">
            <MessageSquarePlus className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-gray-300">Chưa có đạo hữu nào bình luận tại đây</p>
          <p className="text-xs text-gray-500">
            Hãy gửi bình luận đầu tiên! Khi bạn Độ Kiếp lên cấp ở mục Tu Luyện, huy hiệu Cảnh Giới và hiệu ứng tên rực rỡ sẽ tự động khai mở.
          </p>
        </div>
      ) : (
        <div className="space-y-7 pt-2">
          {displayedComments.map((cmt) => {
            const isAdmin = cmt.role === 'admin' || cmt.verified === true;
            const hasLeveledUp = isAdmin || Boolean(cmt.hasLeveledUp || (cmt.realmId && cmt.realmId > 0));
            const isHighCard = isAdmin || Boolean(cmt.isHighTier);
            const spoilerHidden = cmt.isSpoiler && !revealedSpoilers[cmt.id];

            return (
              <div key={cmt.id} className="space-y-2 relative">
                {/* ==================== TOP AVATAR & REALM ROW ==================== */}
                {/* Người mới (chưa lên cấp): Hiện gọn gàng như Ảnh 2; Chỉ khi lên cấp trong game (realmId >= 1) hoặc Admin mới hiện cấp độ! */}
                <div className="flex flex-wrap items-end gap-3 pl-1 relative z-20">
                  {/* Avatar */}
                  <div
                    className={`w-13 h-13 rounded-full p-[2px] ${
                      isHighCard
                        ? 'bg-gradient-to-tr from-amber-300 via-fuchsia-500 to-cyan-400 shadow-[0_0_16px_rgba(232,121,249,0.5)]'
                        : 'bg-[#2b2f3d]'
                    }`}
                  >
                    <img
                      src={cmt.avatar}
                      alt={cmt.displayName}
                      className="w-full h-full rounded-full object-cover bg-[#111216]"
                    />
                  </div>

                  {/* Pháp Tướng Hover (Chỉ mở khóa khi lên cấp Kết Đan+ / Admin và trang bị Skin) */}
                  {isHighCard && cmt.phapTuong && (
                    <div
                      onMouseEnter={() => setHoveredPhapTuong(cmt.id)}
                      onMouseLeave={() => setHoveredPhapTuong(null)}
                      className="relative cursor-pointer"
                    >
                      <img
                        src={cmt.phapTuong.image}
                        alt={cmt.phapTuong.name}
                        className="w-13 h-13 rounded-full object-cover border border-amber-400/50 shadow-[0_0_14px_rgba(251,191,36,0.4)] hover:scale-110 transition"
                      />
                      <AnimatePresence>
                        {hoveredPhapTuong === cmt.id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.75, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="absolute bottom-14 left-1/2 -translate-x-1/2 w-52 p-3 rounded-2xl bg-[#0d0e12] border border-amber-400/60 shadow-2xl z-50 pointer-events-none text-center"
                          >
                            <img
                              src={cmt.phapTuong.image}
                              alt={cmt.phapTuong.name}
                              className="w-44 h-44 mx-auto rounded-xl object-cover"
                            />
                            <p className="font-calligraphy italic font-bold text-xs text-amber-200 mt-2">
                              {cmt.phapTuong.name}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Realm Badge: CHỈ HIỆN KHI NGƯỜI CHƠI ĐÃ LÊN CẤP TRONG GAME (hasLeveledUp) */}
                  {hasLeveledUp ? (
                    <div
                      onMouseEnter={() => setHoveredRealm(cmt.id)}
                      onMouseLeave={() => setHoveredRealm(null)}
                      className="relative cursor-pointer"
                    >
                      <span
                        className="inline-block px-3.5 py-1 rounded-lg text-xs font-extrabold tracking-wide border shadow"
                        style={{
                          color: '#fff',
                          borderColor: `${cmt.realmColor || '#38bdf8'}88`,
                          background: `linear-gradient(90deg, #171821 0%, ${cmt.realmColor || '#38bdf8'}40 50%, #171821 100%)`,
                          boxShadow: `0 0 12px ${cmt.realmColor || '#38bdf8'}35`
                        }}
                      >
                        {cmt.realmName}
                      </span>
                      {hoveredRealm === cmt.id && (
                        <span className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md bg-[#0d0e12] border border-white/15 text-[11px] font-bold text-amber-300 whitespace-nowrap z-40 shadow-xl">
                          Cảnh giới Tu Luyện: {cmt.realmName}
                        </span>
                      )}
                    </div>
                  ) : (
                    /* Người mới chưa lên cấp (Giống Ảnh 2 gọn gàng): hiện nhãn Ngưng Khí Sơ Nhập nhẹ nhàng */
                    <span className="inline-block px-3 py-1 rounded-lg text-xs font-bold bg-[#1a242d] border border-[#294356] text-[#7dd3fc]">
                      Ngưng Khí Kỳ
                    </span>
                  )}

                  {/* Danh Hiệu Banner (Khi lên cấp cao & có cài danh hiệu) */}
                  {hasLeveledUp && cmt.titleBanner && (
                    <div className="px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-900/60 via-orange-600/50 to-amber-900/60 border border-amber-400/60">
                      <span className="font-calligraphy italic font-bold text-xs text-amber-200">
                        🔥 {cmt.titleBanner} ✨
                      </span>
                    </div>
                  )}
                </div>

                {/* ==================== COMMENT BOX ==================== */}
                <div
                  className={
                    isHighCard
                      ? 'vip-comment-box rounded-2xl p-4 sm:p-5 space-y-3'
                      : 'bg-[#1c1e26] border border-[#292d3a] rounded-2xl p-4 space-y-2.5'
                  }
                >
                  {isHighCard && (
                    <>
                      <span className="vip-corner-tl" />
                      <span className="vip-corner-tr" />
                      <span className="vip-corner-bl" />
                      <span className="vip-corner-br" />
                    </>
                  )}

                  {/* Username Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        isAdmin
                          ? 'font-calligraphy text-base sm:text-lg font-black flashy-admin-name'
                          : hasLeveledUp || cmt.isVip
                          ? 'font-calligraphy text-base font-extrabold flashy-level-name'
                          : 'text-sm font-bold text-[#38bdf8]'
                      }
                    >
                      {cmt.displayName}
                    </span>

                    {/* DẤU TÍCH XANH CHỈ DUY NHẤT ADMIN MỚI CÓ! */}
                    {isAdmin && (
                      <span
                        title="Quản Trị Viên Chính Thức TEMV"
                        className="w-4 h-4 rounded-full bg-[#0866ff] text-white text-[10px] font-black inline-flex items-center justify-center shadow-[0_0_10px_#0866ff]"
                      >
                        ✓
                      </span>
                    )}

                    {hasLeveledUp && cmt.sectName && (
                      <span className="font-calligraphy italic font-bold text-xs text-rose-400 ml-1">
                        {cmt.sectName}
                      </span>
                    )}

                    <span className="text-[11px] text-gray-500 flex items-center gap-1 ml-auto">
                      <Clock className="w-3 h-3" /> {timeAgo(cmt.createdAt)}
                    </span>
                  </div>

                  {/* Owned 2D Skins Showcase Row (chỉ hiện các Skin người chơi thực sự sở hữu!) */}
                  {(cmt.collectibleSkins || []).length > 0 && (
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {cmt.collectibleSkins.map((skinItem, sIdx) => {
                        const isHovered =
                          hoveredSkinCard?.cmtId === cmt.id && hoveredSkinCard?.idx === sIdx;
                        return (
                          <div
                            key={sIdx}
                            onMouseEnter={() => setHoveredSkinCard({ cmtId: cmt.id, idx: sIdx })}
                            onMouseLeave={() => setHoveredSkinCard(null)}
                            className="relative cursor-pointer group"
                          >
                            <div className="w-15 h-15 rounded-xl overflow-hidden border border-amber-400/45 bg-[#0e0f14] group-hover:scale-105 transition">
                              <img
                                src={skinItem.image}
                                alt={skinItem.name}
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <AnimatePresence>
                              {isHovered && (
                                <motion.div
                                  initial={{ opacity: 0, y: 10, scale: 0.92 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.94 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute bottom-[70px] left-0 sm:left-1/2 sm:-translate-x-1/2 w-[236px] p-3 rounded-2xl bg-[#0c0d11] border border-[#2c303d] shadow-[0_25px_65px_rgba(0,0,0,0.95)] z-50 pointer-events-none"
                                >
                                  <div className="w-[210px] h-[210px] mx-auto rounded-xl overflow-hidden bg-[#0e0f14] border border-amber-400/30">
                                    <img
                                      src={skinItem.image}
                                      alt={skinItem.name}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <p className="text-center text-xs font-extrabold text-white mt-2.5">
                                    {skinItem.name}
                                  </p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Comment Body */}
                  <div>
                    {spoilerHidden ? (
                      <button
                        onClick={() =>
                          setRevealedSpoilers((prev) => ({ ...prev, [cmt.id]: true }))
                        }
                        className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Bình luận ẩn Spoiler (Bấm để xem)
                      </button>
                    ) : (
                      <div className="space-y-2">
                        {cmt.content && (
                          <p className="text-sm text-gray-100 leading-relaxed whitespace-pre-line">
                            {cmt.content}
                          </p>
                        )}
                        {cmt.sticker && (
                          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#14151c] border border-white/10">
                            <span className="text-2xl">{cmt.sticker.emoji}</span>
                            <span className="text-xs font-bold text-amber-300">{cmt.sticker.label}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Like & Reply */}
                  <div className="flex items-center gap-5 pt-1 text-xs font-semibold text-gray-400">
                    <button
                      onClick={() => handleLike(cmt.id)}
                      className="flex items-center gap-1.5 hover:text-amber-400 transition cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{cmt.likes || 0}</span>
                    </button>
                    <button
                      onClick={() => setReplyingId(replyingId === cmt.id ? null : cmt.id)}
                      className="flex items-center gap-1.5 hover:text-white transition cursor-pointer"
                    >
                      <CornerDownRight className="w-3.5 h-3.5" />
                      <span>Phản hồi</span>
                    </button>
                  </div>

                  {replyingId === cmt.id && (
                    <div className="pt-2 flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Phản hồi ${cmt.displayName}...`}
                        className="flex-1 px-3.5 py-2 rounded-xl bg-[#111319] border border-[#2d303c] text-xs text-white outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendReply(cmt.id)}
                        className="px-4 py-2 rounded-xl bg-[#d99b1e] text-[#111216] text-xs font-extrabold cursor-pointer"
                      >
                        Gửi
                      </button>
                    </div>
                  )}

                  {(cmt.replies || []).length > 0 && (
                    <div className="mt-3 pl-4 border-l-2 border-[#2d3140] space-y-2.5">
                      {cmt.replies.map((rep) => (
                        <div key={rep.id} className="p-3 rounded-xl bg-[#13151d] space-y-1">
                          <div className="flex items-center gap-2">
                            <img src={rep.avatar} alt={rep.displayName} className="w-6 h-6 rounded-full object-cover" />
                            <span className="text-xs font-bold text-sky-300">{rep.displayName}</span>
                            <span className="text-[10px] text-gray-500 ml-auto">{timeAgo(rep.createdAt)}</span>
                          </div>
                          <p className="text-xs text-gray-200 pl-8">{rep.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
