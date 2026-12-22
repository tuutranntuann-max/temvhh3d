import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff } from 'lucide-react';

export const PRANK_ITEMS = [
  { id: 'egg', icon: '🥚', name: 'Ném Trứng', splat: '🍳', color: '#facc15', text: 'BẸP! Trứng ốp la vào mặt!' },
  { id: 'tomato', icon: '🍅', name: 'Ném Cà Chua', splat: '💥', color: '#ef4444', text: 'TÓE! Cà chua đầy mặt!' },
  { id: 'haha', icon: '😂', name: 'Thả Haha', splat: '🤣', color: '#f59e0b', text: 'HAHAHA! Cười muốn xỉu!' },
  { id: 'slipper', icon: '🩴', name: 'Ném Dép', splat: '💫', color: '#38bdf8', text: 'BỐP! Một chiếc dép bay tới!' },
  { id: 'rose', icon: '🌹', name: 'Tặng Hoa', splat: '✨', color: '#ec4899', text: '🌹 Hoa hồng thơm ngát!' },
  { id: 'poop', icon: '💩', name: 'Trêu Bẩn', splat: '💨', color: '#a16207', text: 'Úi giời ơi thúi quá!' },
  { id: 'snowball', icon: '❄️', name: 'Cầu Tuyết', splat: '🧊', color: '#67e8f9', text: 'Lạnh buốt sống lưng!' },
  { id: 'kiss', icon: '💋', name: 'Hôn Gió', splat: '💖', color: '#f43f5e', text: 'Chụt chụt! Đạo hữu ngại kìa!' },
  { id: 'fire', icon: '🔥', name: 'Hỏa Cầu', splat: '💥', color: '#f97316', text: 'Cháy quá cháy quá!' },
  { id: 'bomb', icon: '💣', name: 'Pháo Nổ', splat: '💥', color: '#a855f7', text: 'BÙM! Tóc dựng đứng!' }
];

// Overlay rendered directly ON the target player's avatar / tile when hit by a thrown prank!
export function PrankHitOverlay({ prank }) {
  if (!prank) return null;
  const item = PRANK_ITEMS.find((p) => p.id === prank.itemId) || PRANK_ITEMS[0];
  return (
    <AnimatePresence>
      <motion.div
        key={prank.id}
        initial={{ opacity: 1 }}
        animate={{ opacity: [1, 1, 0] }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.55, times: [0, 0.72, 1] }}
        className="absolute inset-0 z-40 pointer-events-none flex flex-col items-center justify-center overflow-visible"
      >
        {/* Flying projectile arriving from bottom-left */}
        <motion.div
          initial={{ x: -85, y: 80, scale: 0.55, rotate: -180, opacity: 1 }}
          animate={{ x: 0, y: 0, scale: [0.6, 1.45, 1.15], rotate: [0, 360, 380], opacity: [1, 1, 0] }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="absolute text-4xl drop-shadow-lg"
        >
          {item.icon}
        </motion.div>

        {/* Splat impact burst right on target face! */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.55, 1.2], opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.35, delay: 0.28, times: [0, 0.22, 0.75, 1] }}
          className="relative flex flex-col items-center"
        >
          <div
            className="w-16 h-16 rounded-full blur-md opacity-60 absolute"
            style={{ backgroundColor: item.color }}
          />
          <span className="relative text-4xl drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]">
            {item.icon}{item.splat}
          </span>
          <span className="relative mt-0.5 px-2 py-0.5 rounded-full bg-black/80 text-[9px] font-extrabold text-amber-200 whitespace-nowrap shadow">
            {item.text}
          </span>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Compact horizontal bar of 10 throwable prank icons!
export function PrankPickerBar({ onThrow, disabled = false, targetLabel = 'Đối Thủ', dark = true }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl border ${
        dark ? 'bg-black/35 border-white/15 text-white' : 'bg-white/90 border-[#d8ccb2] text-slate-800'
      }`}
    >
      <span className="text-[10px] font-extrabold uppercase tracking-wide opacity-80 mr-1">
        🎯 Ném vào {targetLabel}:
      </span>
      {PRANK_ITEMS.map((item) => (
        <motion.button
          key={item.id}
          type="button"
          disabled={disabled}
          whileHover={{ scale: 1.22, y: -3 }}
          whileTap={{ scale: 0.88 }}
          onClick={() => onThrow?.(item.id)}
          title={item.name}
          className={`w-8 h-8 rounded-xl border flex items-center justify-center text-base cursor-pointer disabled:opacity-35 transition ${
            dark
              ? 'bg-slate-800/85 border-slate-600 hover:border-amber-400 hover:bg-amber-500/20'
              : 'bg-[#f7f3e8] border-[#d8ccb2] hover:border-amber-500 hover:bg-amber-100'
          }`}
        >
          {item.icon}
        </motion.button>
      ))}
    </div>
  );
}

// Live Voice Mic Button using Web Audio API (shows live speaking bars when talking!)
export function RoomMicButton({ disabled = false, label = 'Mic Phòng', dark = true }) {
  const [micOn, setMicOn] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [micErr, setMicErr] = useState('');
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const ctxRef = useRef(null);

  const stopMic = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    setMicOn(false);
    setSpeaking(false);
  };

  useEffect(() => {
    if (disabled && micOn) stopMic();
  }, [disabled, micOn]);

  useEffect(() => () => stopMic(), []);

  const toggleMic = async () => {
    if (disabled) return;
    if (micOn) {
      stopMic();
      return;
    }
    setMicErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicOn(true);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        ctxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const checkVol = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          setSpeaking(avg > 18);
          rafRef.current = requestAnimationFrame(checkVol);
        };
        checkVol();
      }
    } catch {
      setMicErr('Chưa cấp quyền Mic!');
      setTimeout(() => setMicErr(''), 3000);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleMic}
        disabled={disabled}
        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer disabled:opacity-40 transition ${
          micOn
            ? speaking
              ? 'bg-emerald-500 text-white border-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.85)] animate-pulse'
              : 'bg-emerald-600 text-white border-emerald-400'
            : dark
            ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
            : 'bg-white hover:bg-amber-50 text-slate-800 border-[#d8ccb2]'
        }`}
        title={disabled ? 'Mic đang khóa trong pha này' : micOn ? 'Bấm để tắt Mic' : 'Bấm để bật Mic nói chuyện trong phòng'}
      >
        {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-rose-400" />}
        <span>{micOn ? (speaking ? 'Đang Nói...' : 'Mic Đang Bật') : label}</span>
      </button>
      {micErr && <span className="text-[10px] font-bold text-rose-400">{micErr}</span>}
    </div>
  );
}
