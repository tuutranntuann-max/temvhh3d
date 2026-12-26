import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const TOTAL_OPEN_FRAMES = 8; // 01 -> 08 unroll
const TOTAL_FRAMES = 12;     // 09 -> 12 roll up

const FRAME_URLS = Array.from({ length: TOTAL_FRAMES }, (_, i) =>
  `/assets/thuymac/scroll/frame_${String(i + 1).padStart(2, '0')}.png`
);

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

export default function RewardScrollModal({ reward, onClose }) {
  const [frame, setFrame] = useState(1);
  const [phase, setPhase] = useState('opening'); // 'opening' | 'open' | 'closing'

  // Preload all 12 frames once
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
    }, 62);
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
    }, 58);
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
          className="relative w-full max-w-[560px] aspect-[16/10] flex items-center justify-center"
        >
          {/* 12-Frame Transparent Scroll Sprite */}
          <img
            src={FRAME_URLS[Math.max(0, Math.min(TOTAL_FRAMES - 1, frame - 1))]}
            alt="Cuốn Kinh Thư Phần Thưởng"
            className="w-full h-full object-contain drop-shadow-[0_18px_35px_rgba(245,158,11,0.45)] pointer-events-none"
          />

          {/* Parchment Content Overlay (only visible when scroll is fully open at frame 08) */}
          <AnimatePresence>
            {phase === 'open' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.22 }}
                className="absolute inset-0 flex flex-col items-center justify-center px-[18%] py-[14%] text-center"
              >
                <div className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#8c3b14]">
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
