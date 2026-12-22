import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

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
        {/* REAL 60-Frame HD Transparent Animated Fire Aura from ParticleFX Studio (ZERO Black Box!) */}
        <img
          src="/assets/thuymac/vfx/crimson-hellfire-aura.webp"
          alt=""
          aria-hidden="true"
          className="absolute -inset-6 w-[calc(100%+48px)] h-[calc(100%+48px)] object-contain pointer-events-none"
        />

        {/* Clean Sitting Cultivator Medallion */}
        <div className="relative w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full bg-gradient-to-b from-[#1e3536] via-[#142326] to-[#0f171a] border-2 border-[#d4a548] shadow-[0_6px_22px_rgba(212,165,72,0.45)] flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-105">
          <img
            src="/assets/thuymac/cultivator_sit.png"
            alt="Tu Luyện"
            className="w-[54px] h-[54px] sm:w-[60px] sm:h-[60px] object-contain"
          />
        </div>

        {/* Crisp Label Pill */}
        <span className="relative -mt-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#1a4d4c] to-[#b07d1a] text-[#faf7f0] text-[10px] sm:text-[11px] font-extrabold shadow-lg border border-amber-200/70 flex items-center gap-1 tracking-wide">
          <Sparkles className="w-3 h-3 text-amber-200" />
          Tu Luyện
        </span>
      </Link>
    </div>
  );
}
