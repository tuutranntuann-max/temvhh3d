import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';

const EMBERS = [
  { x: -20, delay: 0, dur: 1.8, size: 5, color: '#fb923c' },
  { x: -8, delay: 0.4, dur: 1.5, size: 4, color: '#facc15' },
  { x: 6, delay: 0.8, dur: 1.9, size: 5, color: '#f97316' },
  { x: 18, delay: 0.2, dur: 1.6, size: 4, color: '#fde047' },
  { x: 0, delay: 1.1, dur: 1.7, size: 6, color: '#ef4444' }
];

export default function FloatingTuLuyenOrb() {
  const location = useLocation();
  if (location.pathname.startsWith('/tu-luyen')) return null;

  return (
    <div className="fixed bottom-[124px] left-3 sm:bottom-[76px] sm:left-5 z-[75]">
      <Link
        to="/tu-luyen"
        title="Vào Game Tu Luyện Thủy Mặc Tiên Đồ & Đánh Boss"
        className="group relative flex flex-col items-center select-none"
      >
        {/* Outer Blazing Fire Glow */}
        <motion.div
          animate={{ scale: [1, 1.18, 1.05, 1.2, 1], opacity: [0.65, 0.95, 0.7, 0.9, 0.65] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -inset-2 rounded-full bg-gradient-to-t from-red-600/75 via-orange-500/65 to-amber-300/50 blur-md pointer-events-none"
        />

        {/* Flickering Flame Ring SVG behind sitting cultivator */}
        <motion.svg
          viewBox="0 0 100 100"
          animate={{ rotate: [0, 4, -4, 2, 0], scale: [1, 1.06, 0.98, 1.05, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)] pointer-events-none"
        >
          <defs>
            <radialGradient id="tuLuyenFireGrad" cx="50%" cy="60%" r="52%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#f97316" stopOpacity="0.85" />
              <stop offset="80%" stopColor="#dc2626" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path
            d="M50 4 C58 18 72 16 74 30 C86 34 94 48 88 64 C94 78 78 92 64 92 C56 98 44 98 36 92 C22 92 6 78 12 64 C6 48 14 34 26 30 C28 16 42 18 50 4 Z"
            fill="url(#tuLuyenFireGrad)"
          />
        </motion.svg>

        {/* Rising Fire Ember Sparks */}
        <div className="absolute inset-0 pointer-events-none overflow-visible">
          {EMBERS.map((e, idx) => (
            <motion.span
              key={idx}
              initial={{ x: e.x, y: 12, opacity: 0, scale: 0.6 }}
              animate={{ x: [e.x, e.x + (idx % 2 === 0 ? 7 : -7), e.x], y: [14, -26, -42], opacity: [0, 1, 0], scale: [0.6, 1.15, 0.2] }}
              transition={{ duration: e.dur, delay: e.delay, repeat: Infinity, ease: 'easeOut' }}
              className="absolute left-1/2 bottom-3 rounded-full"
              style={{
                width: e.size,
                height: e.size,
                backgroundColor: e.color,
                boxShadow: `0 0 8px ${e.color}`
              }}
            />
          ))}
        </div>

        {/* Sitting Cultivator Medallion */}
        <motion.div
          whileHover={{ scale: 1.09 }}
          whileTap={{ scale: 0.95 }}
          className="relative w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full bg-gradient-to-b from-[#2b1810] via-[#1c1412] to-[#120d0c] border-2 border-amber-400 shadow-[0_0_22px_rgba(249,115,22,0.85)] flex items-center justify-center overflow-hidden"
        >
          <motion.img
            src="/assets/thuymac/cultivator_sit.png"
            alt="Tu Luyện"
            animate={{ y: [0, -4, 0], scaleY: [1, 1.03, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="w-[56px] h-[56px] sm:w-[62px] sm:h-[62px] object-contain drop-shadow-[0_0_8px_rgba(251,146,60,0.9)]"
          />
        </motion.div>

        {/* Label Pill */}
        <span className="relative -mt-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white text-[10px] sm:text-[11px] font-extrabold shadow-lg border border-amber-200/80 flex items-center gap-1 tracking-wide">
          <Flame className="w-3 h-3 text-yellow-200 fill-yellow-200" />
          Tu Luyện
        </span>
      </Link>
    </div>
  );
}
