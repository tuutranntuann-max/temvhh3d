import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';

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
        {/* Pro Painted Fire Aura Ring (Pure Black -> 100% Transparent via mix-blend-screen!) */}
        <motion.img
          src="/assets/thuymac/fire_aura_ring.jpg"
          alt=""
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          className="absolute -inset-5 w-[calc(100%+40px)] h-[calc(100%+40px)] object-contain mix-blend-screen pointer-events-none opacity-95"
        />

        {/* Still Isolated Sitting Cultivator Medallion */}
        <div className="relative w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full bg-gradient-to-b from-[#231510] via-[#171110] to-[#0f0b0a] border-2 border-amber-400/90 shadow-[0_0_24px_rgba(249,115,22,0.85)] flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-105">
          <img
            src="/assets/thuymac/cultivator_sit.png"
            alt="Tu Luyện"
            className="w-[54px] h-[54px] sm:w-[60px] sm:h-[60px] object-contain"
          />
        </div>

        {/* Crisp Label Pill */}
        <span className="relative -mt-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white text-[10px] sm:text-[11px] font-extrabold shadow-lg border border-amber-200/80 flex items-center gap-1 tracking-wide">
          <Flame className="w-3 h-3 text-yellow-200 fill-yellow-200" />
          Tu Luyện
        </span>
      </Link>
    </div>
  );
}
