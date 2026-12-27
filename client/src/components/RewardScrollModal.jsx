import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TOTAL_OPEN_FRAMES = 8; // frame_01 -> frame_08 unroll
const TOTAL_FRAMES = 12;     // frame_09 -> frame_12 roll close

const FRAME_URLS = Array.from({ length: TOTAL_FRAMES }, (_, i) =>
  `/assets/thuymac/scroll/frame_${String(i + 1).padStart(2, '0')}.png`
);

export function isRewardMessage(message, type = 'success') {
  if (!message || typeof message !== 'string') return false;
  if (type === 'error' || type === 'warning') return false;
  return /(\+\s*\d+|tu vi|linh thạch|đan dược|độ kiếp phù|linh thảo|mã quà|gift\s*code|nhận thưởng|thu hoạch|luyện đan thành công|toàn thắng|đột phá thành công|vạn đạo triều bái|rơi tuyệt kỹ|token|cơ duyên|luân hồi)/i.test(
    message
  );
}

function getScrollTitle(message = '') {
  if (/mã quà|gift\s*code|code/i.test(message)) return 'CƠ DUYÊN MÃ QUÀ TẶNG';
  if (/đột phá|triều bái/i.test(message)) return 'ĐỘT PHÁ CẢNH GIỚI';
  if (/luyện đan/i.test(message)) return 'LUYỆN ĐAN THÀNH CÔNG';
  if (/thu hoạch|linh thảo/i.test(message)) return 'THU HOẠCH LINH THẢO';
  if (/toàn thắng|trảm diệt|boss|pk/i.test(message)) return 'ĐẠI THẮNG CHIẾN LỢI PHẨM';
  return 'THU HOẠCH TU VI & VẬT PHẨM';
}

function getRewardIcon(message = '') {
  if (/mã quà|gift\s*code|code/i.test(message)) return '/assets/thuymac/items/tui_can_khon.png';
  if (/độ kiếp phù/i.test(message)) return '/assets/thuymac/items/do_kiep_phu.png';
  if (/linh thảo|thu hoạch/i.test(message)) return '/assets/thuymac/items/linh_thao.png';
  if (/tẩy tủy/i.test(message)) return '/assets/thuymac/items/tay_tuy_dan.png';
  if (/thọ nguyên/i.test(message)) return '/assets/thuymac/items/tho_nguyen_dan.png';
  if (/đan dược|luyện đan/i.test(message)) return '/assets/thuymac/items/dan_duoc.png';
  if (/token|tiên ngọc/i.test(message)) return '/assets/thuymac/items/tien_ngoc.png';
  if (/linh thạch/i.test(message)) return '/assets/thuymac/items/linh_thach.png';
  if (/pk/i.test(message)) return '/assets/thuymac/items/chien_lenh_pk.png';
  return '/assets/thuymac/items/tu_vi.png';
}

export default function RewardScrollModal({ reward, onClose }) {
  const [frame, setFrame] = useState(1);
  const [phase, setPhase] = useState('opening'); // 'opening' | 'open' | 'closing'

  // Preload all 12 static scroll PNG frames once
  useEffect(() => {
    FRAME_URLS.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Unroll animation (01 -> 08) when reward arrives
  useEffect(() => {
    if (!reward) return;
    setFrame(1);
    setPhase('opening');
    let current = 1;
    const timer = setInterval(() => {
      current += 1;
      if (current >= TOTAL_OPEN_FRAMES) {
        setFrame(TOTAL_OPEN_FRAMES);
        setPhase('open');
        clearInterval(timer);
      } else {
        setFrame(current);
      }
    }, 58);
    return () => clearInterval(timer);
  }, [reward?.id]);

  const handleClose = () => {
    if (phase === 'closing') return;
    setPhase('closing');
    let current = 9;
    setFrame(9);
    const timer = setInterval(() => {
      current += 1;
      if (current > TOTAL_FRAMES) {
        clearInterval(timer);
        onClose?.();
      } else {
        setFrame(current);
      }
    }, 56);
  };

  if (!reward) return null;

  const title = reward.title || getScrollTitle(reward.message);
  const highlights = (reward.message || '').match(/\+\s*[\d.,]+\s*[A-Za-zÀ-ỹ]+(?:\s+[A-Za-zÀ-ỹ]+)?/g) || [];

  return (
    <AnimatePresence>
      <motion.div
        key={reward.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4 select-none"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[580px] aspect-[16/10] flex items-center justify-center"
        >
          {/* 12-Frame Classic Unroll/Roll Scroll Sprite (frame_01..12 PNG — NO GIF!) */}
          <img
            src={FRAME_URLS[Math.max(0, Math.min(TOTAL_FRAMES - 1, frame - 1))]}
            alt="Cuốn Kinh Thư Phần Thưởng"
            className="w-full h-full object-contain drop-shadow-[0_18px_36px_rgba(200,155,60,0.45)] pointer-events-none"
          />

          {/* Parchment Content Overlay (only visible when scroll is open at frame 08) */}
          <AnimatePresence>
            {phase === 'open' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 flex flex-col items-center justify-center px-[19%] py-[14%] text-center"
              >
                <img
                  src={getRewardIcon(reward.message)}
                  alt="Vật phẩm"
                  className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-[0_4px_12px_rgba(245,158,11,0.65)] mb-1"
                />
                <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-[#8b2615]">
                  {title}
                </div>

                <p
                  className="mt-1.5 text-xs sm:text-sm font-bold text-[#3b2313] leading-relaxed line-clamp-3"
                  style={{ fontFamily: "'Charm', 'Be Vietnam Pro', serif" }}
                >
                  {reward.message}
                </p>

                {highlights.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                    {highlights.slice(0, 4).map((tag, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-0.5 rounded-full bg-amber-800/15 border border-amber-800/35 text-[#7c2d12] text-[11px] font-extrabold shadow-sm"
                      >
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  onClick={handleClose}
                  className="mt-3 px-6 py-1.5 rounded-full bg-gradient-to-r from-[#8b2615] to-[#b45309] hover:from-[#991b1b] hover:to-[#d97706] text-[#fef3c7] text-xs font-extrabold tracking-wide shadow-md border border-[#e2b857]/80 cursor-pointer transition-transform active:scale-95"
                >
                  XÁC NHẬN
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
