import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { InkIcon } from './InkWashTabIcons';

export default function FloatingTuLuyenOrb() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(true);
  if (location.pathname.startsWith('/tu-luyen')) return null;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        title="Mở nút Tu Luyện"
        className="fixed bottom-24 left-0 z-[70] flex items-center gap-1 pl-2 pr-1.5 py-2 rounded-r-full bg-[#1c1610]/90 hover:bg-[#2a2117] border border-l-0 border-[#c89b3c]/70 text-[#fde68a] shadow-lg backdrop-blur-sm cursor-pointer transition opacity-80 hover:opacity-100"
      >
        <InkIcon name="tu_luyen" className="w-4 h-4" />
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-24 left-2 sm:left-4 z-[70] flex items-center gap-1">
      <Link
        to="/tu-luyen"
        title="Vào Game Tu Luyện Thủy Mặc Tiên Đồ"
        className="group relative flex flex-col items-center select-none"
      >
        <div className="relative w-[54px] h-[54px] rounded-full bg-gradient-to-b from-[#1e3536] via-[#142326] to-[#0f171a] border-2 border-[#d4a548] shadow-[0_6px_22px_rgba(212,165,72,0.45)] flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-105">
          <img
            src="/assets/thuymac/cultivator_sit.png"
            alt="Tu Luyện"
            className="w-[46px] h-[46px] object-contain"
          />
        </div>
        <span className="relative -mt-1.5 px-2 py-0.5 rounded-full bg-[#1c1610] text-[#fde68a] text-[10px] font-extrabold shadow-lg border border-[#c89b3c]/80">
          Tu Luyện
        </span>
      </Link>
      <button
        type="button"
        onClick={() => setCollapsed(true)}
        title="Thu gọn"
        className="w-6 h-6 rounded-full bg-black/70 hover:bg-black text-[#fde68a] flex items-center justify-center border border-[#c89b3c]/50 cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
