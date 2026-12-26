import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const OPEN_FRAMES = 16;
const OPEN_FRAME_URLS = Array.from({ length: OPEN_FRAMES }, (_, i) =>
  `/assets/thuymac/scroll/open_${String(i + 1).padStart(2, '0')}.png`
);
const IDLE_SCROLL_URL = '/assets/thuymac/scroll/scroll_idle.gif';

export function isRewardMessage(message, type = 'success') {
  if (!message || typeof message !== 'string') return false;
  if (type === 'error' || type === 'warning') return false;
  return /(\+\s*\d+|tu vi|linh thạch|đan dược|độ kiếp phù|linh thảo|mã quà|gift\s*code|nhận thưởng|thu hoạch|luyện đan thành công|toàn thắng|đột phá thành công|token|cơ duyên)/i.test(
    message
  );
}

function getScrollTitle(message = '') {
  if (/mã quà|gift\s*code|code/i.test(message)) return '🎁 CƠ DUYÊN MÃ QUÀ TẶNG';
  if (/đột phá/i.test(message)) return '⚡ ĐỘT PHÁ CẢNH GIỚI';
  if (/luyện đan/i.test(message)) return '🔥 LUYỆN ĐAN THÀNH CÔNG';
  if (/thu hoạch|linh thảo/i.test(message)) return '🌿 THU HOẠCH LINH THẢO';
  if (/toàn thắng|trảm diệt|boss|pk/i.test(message)) return '🏆 ĐẠI THẮNG CHIẾN LỢI PHẨM';
  return '✨ THU HOẠCH TU VI & VẬT PHẨM';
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

  // Preload all 16 HD frames + idle GIF once
  useEffect(() => {
    [...OPEN_FRAME_URLS, IDLE_SCROLL_URL].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Unroll animation (01 -> 16) when reward arrives
  useEffect(() => {
    if (!reward) return;
    setFrame(1);
    setPhase('opening');
    let current = 1;
    const timer = setInterval(() => {
      current += 1;
      if (current >= OPEN_FRAMES) {
        setFrame(OPEN_FRAMES);
        setPhase('open');
        clearInterval(timer);
      } else {
        setFrame(current);
      }
    }, 48);
    return () => clearInterval(timer);
  }, [reward?.id]);

  const handleClose = () => {
    if (phase === 'closing') return;
    setPhase('closing');
    let current = OPEN_FRAMES;
    setFrame(OPEN_FRAMES);
    const timer = setInterval(() => {
      current -= 2;
      if (current < 1) {
        clearInterval(timer);
        onClose?.();
      } else {
        setFrame(current);
      }
    }, 45);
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
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4 select-none"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[540px] aspect-square flex items-center justify-center -mt-12"
        >
          {/* 16-Frame HD Transparent Scroll Sprite (open_01..16 -> scroll_idle.gif) */}
          <img
            src={phase === 'open' ? IDLE_SCROLL_URL : OPEN_FRAME_URLS[Math.max(0, Math.min(OPEN_FRAMES - 1, frame - 1))]}
            alt="Cuốn Kinh Thư Phần Thưởng"
            className="w-full h-full object-contain drop-shadow-[0_18px_35px_rgba(245,158,11,0.45)] pointer-events-none"
          />

          {/* Parchment Content Overlay (aligned with the scroll parchment in the lower half of the 1:1 HD canvas) */}
          <AnimatePresence>
            {phase === 'open' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.22 }}
                className="absolute inset-x-[23%] top-[43%] bottom-[19%] flex flex-col items-center justify-center text-center"
              >
                <img
                  src={getRewardIcon(reward.message)}
                  alt="Vật phẩm"
                  className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-[0_4px_12px_rgba(245,158,11,0.65)] mb-1"
                />
                <div className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#8c3b14]">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>{title}</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                </div>

                <p
                  className="mt-2 text-xs sm:text-sm font-bold text-[#3b2313] leading-relaxed line-clamp-3"
                  style={{ fontFamily: "'Charm', 'Be Vietnam Pro', serif" }}
                >
                  {reward.message}
                </p>

                {highlights.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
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
                  className="mt-3 sm:mt-4 px-5 py-1.5 rounded-full bg-gradient-to-r from-[#8b2615] to-[#b45309] hover:from-[#991b1b] hover:to-[#d97706] text-[#fef3c7] text-xs font-extrabold tracking-wide shadow-md border border-amber-300/60 cursor-pointer transition-transform active:scale-95"
                >
                  Thu Nhận
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
