import React from 'react';
import { motion } from 'framer-motion';

const FRAME_META = {
  frame_mecha: { image: '/assets/thuymac/frames/frame_mecha.png', glow: 'rgba(56,189,248,0.65)', fx: 'pulse' },
  frame_xianxia: { image: '/assets/thuymac/frames/frame_xianxia.png', glow: 'rgba(16,185,129,0.65)', fx: 'float' },
  frame_demon: { image: '/assets/thuymac/frames/frame_demon.png', glow: 'rgba(220,38,38,0.75)', fx: 'pulse' },
  frame_divine_gold: { image: '/assets/thuymac/frames/frame_divine_gold.png', glow: 'rgba(250,204,21,0.75)', fx: 'shine' },
  frame_astral: { image: '/assets/thuymac/frames/frame_astral.png', glow: 'rgba(168,85,247,0.75)', fx: 'spin_glow' },
  frame_phoenix: { image: null, glow: 'rgba(249,115,22,0.85)', fx: 'phoenix_wings' },
  frame_ink_dragon: { image: '/assets/thuymac/frames/frame_ink_dragon.gif', glow: 'rgba(148,163,184,0.7)', fx: 'ink_dragon' },
  frame_cyber_titan: { image: '/assets/thuymac/frames/frame_cyber_titan.gif', glow: 'rgba(56,189,248,0.8)', fx: 'cyber_titan' },
  frame_aqua_dragon: { image: '/assets/thuymac/frames/frame_aqua_dragon.png', glow: 'rgba(20,184,166,0.85)', fx: 'aqua_dragon' },
  frame_naruto_kyuubi: { image: '/assets/thuymac/frames/frame_naruto_kyuubi.webp', glow: 'rgba(249,115,22,0.85)', fx: 'pulse' },
  frame_pirate_king: { image: '/assets/thuymac/frames/frame_pirate_king.webp', glow: 'rgba(234,179,8,0.85)', fx: 'shine' },
  frame_phoenix_fire: { image: '/assets/thuymac/frames/frame_phoenix_fire.gif', glow: 'rgba(249,115,22,0.9)', fx: 'phoenix_fire' }
};

export default function AvatarWithFrame({
  src,
  alt = 'Avatar',
  frameId = null,
  size = 44,
  className = ''
}) {
  const meta = frameId ? FRAME_META[frameId] : null;
  const imgSrc = src || '/assets/skins/standing_default.jpg';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* PHOENIX WINGS ANIMATED FRAME */}
      {frameId === 'frame_phoenix' && (
        <>
          <motion.div
            animate={{ scale: [0.95, 1.12, 0.95], opacity: [0.55, 0.95, 0.55] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 -m-1.5 rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(251,146,60,0.45) 35%, rgba(220,38,38,0.35) 65%, transparent 80%)',
              filter: 'blur(4px)'
            }}
          />
          {/* Left Flapping Phoenix Wing */}
          <motion.svg
            viewBox="0 0 60 80"
            animate={{ rotate: [-6, 12, -6], scale: [0.98, 1.06, 0.98] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              width: size * 0.78,
              height: size * 1.05,
              left: -size * 0.42,
              transformOrigin: 'right center'
            }}
            className="absolute z-0 pointer-events-none drop-shadow-[0_0_8px_rgba(249,115,22,0.9)]"
          >
            <defs>
              <linearGradient id="phxL" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#b91c1c" />
              </linearGradient>
            </defs>
            <path d="M56 44 C38 38, 14 20, 4 6 C18 16, 26 22, 34 25 C22 25, 10 26, 2 22 C16 32, 26 36, 36 38 C22 42, 12 46, 6 54 C22 50, 34 48, 44 48 C34 56, 26 64, 22 74 C36 64, 48 56, 56 48 Z" fill="url(#phxL)" />
          </motion.svg>
          {/* Right Flapping Phoenix Wing */}
          <motion.svg
            viewBox="0 0 60 80"
            animate={{ rotate: [6, -12, 6], scale: [0.98, 1.06, 0.98] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              width: size * 0.78,
              height: size * 1.05,
              right: -size * 0.42,
              transformOrigin: 'left center'
            }}
            className="absolute z-0 pointer-events-none drop-shadow-[0_0_8px_rgba(249,115,22,0.9)]"
          >
            <defs>
              <linearGradient id="phxR" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#b91c1c" />
              </linearGradient>
            </defs>
            <path d="M4 44 C22 38, 46 20, 56 6 C42 16, 34 22, 26 25 C38 25, 50 26, 58 22 C44 32, 34 36, 24 38 C38 42, 48 46, 54 54 C38 50, 26 48, 16 48 C26 56, 34 64, 38 74 C24 64, 12 56, 4 48 Z" fill="url(#phxR)" />
          </motion.svg>
          {/* Golden Flame Ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-1 rounded-full border-2 border-dashed border-amber-300/90 pointer-events-none z-20"
            style={{ boxShadow: '0 0 12px rgba(249,115,22,0.85), inset 0 0 8px rgba(253,224,71,0.6)' }}
          />
        </>
      )}

      {/* Base Avatar Image */}
      <img
        src={imgSrc}
        alt={alt}
        onError={(e) => {
          e.currentTarget.src = '/assets/skins/standing_default.jpg';
        }}
        className="relative z-10 rounded-full object-cover bg-[#0f172a]"
        style={{
          width: meta ? size * 0.78 : size,
          height: meta ? size * 0.78 : size,
          boxShadow: meta ? `0 0 10px ${meta.glow}` : '0 0 0 2px rgba(251,191,36,0.5)'
        }}
      />

      {/* Sliced Special Frame PNG / Animated GIF Overlay */}
      {meta?.image && (
        meta.fx === 'ink_dragon' ? (
          <img
            src={meta.image}
            alt={frameId}
            className="absolute inset-0 z-20 w-full h-full object-contain pointer-events-none scale-[2.02] -translate-y-[15%] -translate-x-[2%]"
          />
        ) : meta.fx === 'cyber_titan' ? (
          <img
            src={meta.image}
            alt={frameId}
            className="absolute inset-0 z-20 w-full h-full object-contain pointer-events-none scale-[1.82] -translate-y-[4%]"
          />
        ) : meta.fx === 'aqua_dragon' ? (
          <motion.img
            src={meta.image}
            alt={frameId}
            animate={{
              scale: [1.34, 1.39, 1.34],
              filter: [
                'drop-shadow(0 0 6px rgba(20,184,166,0.75))',
                'drop-shadow(0 0 14px rgba(56,189,248,0.95))',
                'drop-shadow(0 0 6px rgba(20,184,166,0.75))'
              ]
            }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 z-20 w-full h-full object-contain pointer-events-none"
          />
        ) : meta.fx === 'phoenix_fire' ? (
          <img
            src={meta.image}
            alt={frameId}
            className="absolute inset-0 z-20 w-full h-full object-contain pointer-events-none scale-[3.05] translate-x-[11%] -translate-y-[9%]"
          />
        ) : (
          <motion.img
            src={meta.image}
            alt={frameId}
            animate={
              meta.fx === 'pulse'
                ? { scale: [1, 1.05, 1], filter: [`drop-shadow(0 0 4px ${meta.glow})`, `drop-shadow(0 0 11px ${meta.glow})`, `drop-shadow(0 0 4px ${meta.glow})`] }
                : meta.fx === 'spin_glow'
                ? { rotate: [0, 6, 0, -6, 0], filter: [`drop-shadow(0 0 6px ${meta.glow})`, `drop-shadow(0 0 13px ${meta.glow})`, `drop-shadow(0 0 6px ${meta.glow})`] }
                : { scale: [1, 1.03, 1], filter: [`drop-shadow(0 0 5px ${meta.glow})`, `drop-shadow(0 0 10px ${meta.glow})`, `drop-shadow(0 0 5px ${meta.glow})`] }
            }
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 z-20 w-full h-full object-contain pointer-events-none scale-[1.24]"
          />
        )
      )}
    </div>
  );
}
