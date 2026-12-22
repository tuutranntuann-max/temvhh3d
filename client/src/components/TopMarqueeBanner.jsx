import React, { useEffect, useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { api } from '../api';

export default function TopMarqueeBanner() {
  const [marquee, setMarquee] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      api('/api/marquee')
        .then((res) => {
          if (active && res?.marquee) setMarquee(res.marquee);
        })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  if (dismissed || !marquee || !marquee.enabled || !marquee.text) return null;

  const duration = Math.max(12, Math.min(60, Number(marquee.speedSeconds) || 26));
  const themeClass = marquee.theme === 'gold'
    ? 'from-amber-500/20 via-yellow-500/15 to-amber-500/20 border-amber-500/30 text-amber-200'
    : marquee.theme === 'emerald'
      ? 'from-emerald-500/20 via-teal-500/15 to-emerald-500/20 border-emerald-500/30 text-emerald-200'
      : 'from-cyan-500/20 via-purple-500/20 to-amber-500/20 border-cyan-500/30 text-cyan-100';

  return (
    <div className={`relative z-[60] w-full bg-gradient-to-r ${themeClass} border-b backdrop-blur-md overflow-hidden select-none`}>
      <div className="max-w-[1600px] mx-auto flex items-center h-9 px-3 gap-2">
        <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/40 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <Megaphone className="w-3.5 h-3.5 animate-pulse" />
          <span className="hidden sm:inline">Thông Báo</span>
        </div>

        <div className="flex-1 overflow-hidden relative h-full flex items-center group">
          <div
            className="temv-marquee-track whitespace-nowrap flex items-center gap-16 text-xs sm:text-sm font-medium group-hover:[animation-play-state:paused]"
            style={{ animationDuration: `${duration}s` }}
          >
            <span>{marquee.text}</span>
            <span aria-hidden="true" className="opacity-90">✦ {marquee.text}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          title="Ẩn thanh chữ chạy"
          className="shrink-0 p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
