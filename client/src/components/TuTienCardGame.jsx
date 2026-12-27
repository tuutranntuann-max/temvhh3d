import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Coins, RotateCcw, Globe, Bot, Users, Plus, Zap, Clock, Send } from 'lucide-react';
import { apiFetch } from '../api';
import AvatarWithFrame from './AvatarWithFrame';
import { PrankHitOverlay, PrankPickerBar, RoomMicButton, PRANK_ITEMS } from './PrankThrowEffects';

// ==================== 52-CARD XIANXIA DECK ENGINE ====================
const SUITS = [
  { id: 'spades', symbol: '♠', name: 'Bích', color: '#1e293b', order: 0 },
  { id: 'clubs', symbol: '♣', name: 'Chuồn', color: '#1e293b', order: 1 },
  { id: 'diamonds', symbol: '♦', name: 'Rô', color: '#b91c1c', order: 2 },
  { id: 'hearts', symbol: '♥', name: 'Cơ', color: '#b91c1c', order: 3 }
];

const RANKS = [
  { label: '3', val: 3, bj: 3, baCay: 3, poker: 3 },
  { label: '4', val: 4, bj: 4, baCay: 4, poker: 4 },
  { label: '5', val: 5, bj: 5, baCay: 5, poker: 5 },
  { label: '6', val: 6, bj: 6, baCay: 6, poker: 6 },
  { label: '7', val: 7, bj: 7, baCay: 7, poker: 7 },
  { label: '8', val: 8, bj: 8, baCay: 8, poker: 8 },
  { label: '9', val: 9, bj: 9, baCay: 9, poker: 9 },
  { label: '10', val: 10, bj: 10, baCay: 10, poker: 10 },
  { label: 'J', val: 11, bj: 10, baCay: 10, poker: 11 },
  { label: 'Q', val: 12, bj: 10, baCay: 10, poker: 12 },
  { label: 'K', val: 13, bj: 10, baCay: 10, poker: 13 },
  { label: 'A', val: 14, bj: 11, baCay: 1, poker: 14 },
  { label: '2', val: 15, bj: 2, baCay: 2, poker: 2 }
];

const CARD_MODES = [
  { id: 'tlmn', name: 'Tiến Lên Miền Nam', badge: '13 Lá • Tự Do', desc: 'Đánh hết 13 lá sớm nhất. Không bắt buộc đồng chất, chặt Heo / Tứ Quý / Đôi Thông.' },
  { id: 'tlmb', name: 'Tiến Lên Miền Bắc', badge: '13 Lá • Đồng Chất', desc: 'Luật chặt chẽ hơn: chặn bài bắt buộc đồng màu, đồng chất.' },
  { id: 'phom', name: 'Phỏm (Tá Lả)', badge: '9-10 Lá • Ăn/Bốc', desc: 'Ăn bài đối thủ hoặc bốc nọc tạo Phỏm (Sáp/Sảnh đồng chất) và giảm điểm bài rác.' },
  { id: 'maubinh', name: 'Mậu Binh (Xập Xám)', badge: '13 Lá • 3 Chi', desc: 'Xếp 13 lá thành 3 chi (5 - 5 - 3), chi trước mạnh hơn chi sau để so từng chi.' },
  { id: 'samloc', name: 'Sâm Lốc', badge: '10 Lá • Báo Sâm', desc: '10 lá không phân biệt chất. Có nút Báo Sâm đầu ván thưởng x3 Linh Thạch!' },
  { id: 'lieng', name: 'Liêng / Ba Cây (Cào)', badge: '3 Lá • Tố Cược', desc: 'Tính điểm 3 lá cực nhanh: hỗ trợ Ba Cây tính nút và Liêng (Sáp, Liêng, Ảnh) có Tố.' },
  { id: 'xidach', name: 'Xì Dách (Blackjack)', badge: '21 Điểm • Nhà Cái', desc: 'So điểm trực tiếp với Nhà Cái: Rút / Dằn, Xì Bàng, Xì Dách, Ngũ Linh.' },
  { id: 'xito', name: 'Xì Tố (Poker Việt)', badge: '5 Lá • Vòng Tố', desc: 'Nhiều vòng tố cược (Theo / Tố / Tất Tay), so độ mạnh tay bài 5 lá.' }
];

const TABLE_SKIN_MAP = {
  table_jade: { name: 'Bàn Ngọc Bích Cổ Điển', bg: 'from-[#0f3d3e] via-[#134e4a] to-[#0a292a]', border: '#6d4c2f' },
  table_ink_mountain: { name: 'Bàn Thủy Mặc Sơn Hà', bg: 'from-[#1e293b] via-[#334155] to-[#0f172a]', border: '#94a3b8' },
  table_golden_dragon: { name: 'Bàn Hoàng Kim Long Đế', bg: 'from-[#451a03] via-[#78350f] to-[#270e02]', border: '#f59e0b' },
  table_blood_moon: { name: 'Bàn Ma Vực Huyết Nguyệt', bg: 'from-[#3b0712] via-[#580a1c] to-[#1a0308]', border: '#e11d48' },
  table_mecha: { name: 'Bàn Cơ Giáp Lõi Năng Lượng', image: '/assets/thuymac/tables/table_mecha.jpg', fx: 'mecha_core', bg: 'from-[#0f172a] via-[#1e293b] to-[#020617]', border: '#38bdf8' },
  table_tiger_ink: { name: 'Bàn Họa Khắc Sư Hổ (Mực Bay)', image: '/assets/thuymac/tables/table_tiger_ink.jpg', fx: 'ink_storm', bg: 'from-[#1c1917] via-[#292524] to-[#0c0a09]', border: '#d97706' }
};

const CARD_BACK_MAP = {
  card_seal: { bg: 'from-[#133838] via-[#1a4d4c] to-[#0d2224]', border: '#c4933b', emblem: '仙', glow: 'rgba(196,147,59,0.4)' },
  card_black_dragon: { bg: 'from-[#0f172a] via-[#1e293b] to-[#020617]', border: '#f59e0b', emblem: '龍', glow: 'rgba(245,158,11,0.75)' },
  card_phoenix_flame: { bg: 'from-[#7f1d1d] via-[#b91c1c] to-[#450a0a]', border: '#fde047', emblem: '鳳', glow: 'rgba(239,68,68,0.85)' },
  card_cosmos_star: { bg: 'from-[#1e1b4b] via-[#4c1d95] to-[#0f172a]', border: '#e879f9', emblem: '星', glow: 'rgba(232,121,249,0.85)' },
  card_toxic_lotus: { bg: 'from-[#14532d] via-[#581c87] to-[#052e16]', border: '#4ade80', emblem: '毒', glow: 'rgba(74,222,128,0.8)' },
  card_thunder_emperor: { bg: 'from-[#1e1b4b] via-[#312e81] to-[#020617]', border: '#38bdf8', emblem: '雷', glow: 'rgba(56,189,248,0.9)' },
  card_frost_jade: { bg: 'from-[#0c4a6e] via-[#0891b2] to-[#082f49]', border: '#bae6fd', emblem: '冰', glow: 'rgba(186,230,253,0.85)' },
  card_mecha_cyber: { bg: 'from-[#18181b] via-[#27272a] to-[#09090b]', border: '#06b6d4', emblem: '⚡', glow: 'rgba(6,182,212,0.9)' }
};

const STAKES = [10, 50, 100, 500, 1000];
const TURN_SECONDS = 20;

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const r of RANKS) {
      deck.push({
        id: `${r.label}_${suit.id}`,
        rank: r.label,
        val: r.val,
        pokerVal: r.poker,
        bjVal: r.bj,
        baCayVal: r.baCay,
        suit: suit.id,
        symbol: suit.symbol,
        color: suit.color,
        suitOrder: suit.order,
        img: `/assets/thuymac/cards/${suit.id}_${r.label}.png`
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function sortTL(cards) {
  return [...cards].sort((a, b) => a.val - b.val || a.suitOrder - b.suitOrder);
}
function sortPoker(cards) {
  return [...cards].sort((a, b) => a.pokerVal - b.pokerVal || a.suitOrder - b.suitOrder);
}

function evalPokerHand(cards) {
  const sorted = [...cards].sort((a, b) => b.pokerVal - a.pokerVal);
  const counts = {};
  sorted.forEach((c) => { counts[c.pokerVal] = (counts[c.pokerVal] || 0) + 1; });
  const groups = Object.entries(counts)
    .map(([v, cnt]) => ({ val: Number(v), cnt }))
    .sort((a, b) => b.cnt - a.cnt || b.val - a.val);
  const isFlush = cards.length >= 5 && cards.every((c) => c.suit === cards[0].suit);
  const uniq = [...new Set(sorted.map((c) => c.pokerVal))];
  let isStraight = false;
  let highStraight = uniq[0] || 0;
  if (cards.length >= 5 && uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) isStraight = true;
    else if (uniq.join(',') === '14,5,4,3,2') { isStraight = true; highStraight = 5; }
  }
  let rank = 0; let name = 'Mậu Thầu';
  if (isStraight && isFlush) { rank = 8; name = 'Thùng Phá Sảnh'; }
  else if (groups[0]?.cnt === 4) { rank = 7; name = 'Tứ Quý'; }
  else if (groups[0]?.cnt === 3 && groups[1]?.cnt === 2) { rank = 6; name = 'Cù Lũ'; }
  else if (isFlush) { rank = 5; name = 'Thùng'; }
  else if (isStraight) { rank = 4; name = 'Sảnh'; }
  else if (groups[0]?.cnt === 3) { rank = 3; name = 'Sám Cô'; }
  else if (groups[0]?.cnt === 2 && groups[1]?.cnt === 2) { rank = 2; name = 'Thú (2 Đôi)'; }
  else if (groups[0]?.cnt === 2) { rank = 1; name = 'Đôi'; }
  const tieScore = rank * 1e8 + (isStraight ? highStraight * 1e6 : 0) + groups.reduce((acc, g, idx) => acc + g.val * Math.pow(20, 4 - idx), 0);
  return { rank, name, score: tieScore };
}

function evalThreeCards(cards, subMode) {
  if (subMode === 'bacay') {
    const sum = cards.reduce((s, c) => s + c.baCayVal, 0);
    const pts = sum % 10 === 0 ? 10 : sum % 10;
    return { tier: 1, name: `${pts} Điểm (Ba Cây)`, score: pts * 100 + Math.max(...cards.map((c) => c.pokerVal)) };
  }
  const vals = cards.map((c) => c.pokerVal).sort((a, b) => a - b);
  const allSame = vals[0] === vals[1] && vals[1] === vals[2];
  const isSeq = (vals[1] === vals[0] + 1 && vals[2] === vals[1] + 1) || vals.join(',') === '2,3,14';
  const allFace = cards.every((c) => ['J', 'Q', 'K'].includes(c.rank));
  if (allSame) return { tier: 4, name: `Sáp ${cards[0].rank}`, score: 4000 + vals[2] * 20 };
  if (isSeq) return { tier: 3, name: `Liêng ${cards.map((c) => c.rank).join('-')}`, score: 3000 + vals[2] * 20 };
  if (allFace) return { tier: 2, name: 'Ảnh (3 Tiên)', score: 2000 + vals[2] * 20 };
  const pts = cards.reduce((s, c) => s + (c.pokerVal >= 10 && c.pokerVal <= 13 ? 0 : c.pokerVal === 14 ? 1 : c.pokerVal), 0) % 10;
  return { tier: 1, name: `${pts} Nút`, score: pts * 100 + vals[2] };
}

function evalBlackjack(cards) {
  let total = 0; let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') { aces++; total += 11; } else total += c.bjVal;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  const isXiBang = cards.length === 2 && cards.every((c) => c.rank === 'A');
  const isXiDach = cards.length === 2 && total === 21 && !isXiBang;
  const isNguLinh = cards.length === 5 && total <= 21;
  const label = isXiBang ? 'XÌ BÀNG!' : isXiDach ? 'XÌ DÁCH!' : isNguLinh ? 'NGŨ LINH!' : total > 21 ? `QUẮC (${total})` : `${total} Điểm`;
  const rank = isXiBang ? 100 : isXiDach ? 95 : isNguLinh ? 90 : total > 21 ? -1 : total;
  return { total, rank, label, busted: total > 21 };
}

function analyzeCombo(cards, isSam = false) {
  const s = sortTL(cards);
  const n = s.length;
  if (n === 0) return null;
  const top = s[n - 1];
  if (n === 1) return { type: 'single', len: 1, high: top.val, highSuit: top.suitOrder, cards: s, label: `Lẻ ${top.rank}${top.symbol}` };
  if (n === 2 && s[0].val === s[1].val) return { type: 'pair', len: 2, high: top.val, highSuit: top.suitOrder, cards: s, label: `Đôi ${top.rank}` };
  if (n === 3 && s[0].val === s[2].val) return { type: 'triple', len: 3, high: top.val, highSuit: top.suitOrder, cards: s, label: `Sám ${top.rank}` };
  if (n === 4 && s[0].val === s[3].val) return { type: 'quad', len: 4, high: top.val, highSuit: top.suitOrder, cards: s, label: `Tứ Quý ${top.rank}` };
  if (n >= 3 && s.every((c) => c.val < 15)) {
    let ok = true;
    for (let i = 1; i < n; i++) if (s[i].val !== s[i - 1].val + 1) { ok = false; break; }
    if (ok) return { type: 'straight', len: n, high: top.val, highSuit: top.suitOrder, cards: s, label: `Sảnh ${n} lá` };
  }
  if (!isSam && n >= 6 && n % 2 === 0 && s.every((c) => c.val < 15)) {
    let ok = true;
    for (let i = 0; i < n; i += 2) {
      if (s[i].val !== s[i + 1].val) ok = false;
      if (i > 0 && s[i].val !== s[i - 2].val + 1) ok = false;
    }
    if (ok) return { type: 'consec_pairs', len: n / 2, high: top.val, highSuit: top.suitOrder, cards: s, label: `${n / 2} Đôi Thông` };
  }
  return null;
}

function canBeatCombo(next, prev, mode) {
  if (!next) return false;
  if (!prev) return true;
  const strictNorth = mode === 'tlmb';
  const ignoreSuit = mode === 'samloc';
  if (prev.type === 'single' && prev.high === 15 && (next.type === 'quad' || (next.type === 'consec_pairs' && next.len >= 3))) return true;
  if (prev.type === 'pair' && prev.high === 15 && (next.type === 'quad' || (next.type === 'consec_pairs' && next.len >= 4))) return true;
  if (next.type !== prev.type || next.len !== prev.len) return false;
  if (strictNorth) {
    if (next.type === 'single' && next.cards[0].suit !== prev.cards[0].suit) return false;
    if (next.type === 'pair') {
      const col = (c) => (c.suit === 'hearts' || c.suit === 'diamonds' ? 'red' : 'black');
      if (col(next.cards[0]) !== col(prev.cards[0])) return false;
    }
    if (next.type === 'straight' && !next.cards.every((c) => c.suit === prev.cards[0].suit)) return false;
    return next.high > prev.high;
  }
  if (ignoreSuit) return next.high > prev.high;
  return next.high > prev.high || (next.high === prev.high && next.highSuit > prev.highSuit);
}

function evaluatePhomHand(cards) {
  const byVal = {};
  cards.forEach((c) => { (byVal[c.pokerVal] = byVal[c.pokerVal] || []).push(c); });
  const used = new Set();
  const melds = [];
  Object.values(byVal).forEach((grp) => {
    if (grp.length >= 3) { melds.push({ type: 'Sáp', cards: grp }); grp.forEach((c) => used.add(c.id)); }
  });
  SUITS.forEach((su) => {
    const suited = cards.filter((c) => c.suit === su.id && !used.has(c.id)).sort((a, b) => a.pokerVal - b.pokerVal);
    let run = [];
    for (let i = 0; i < suited.length; i++) {
      if (run.length === 0 || suited[i].pokerVal === run[run.length - 1].pokerVal + 1) run.push(suited[i]);
      else {
        if (run.length >= 3) { melds.push({ type: 'Sảnh', cards: [...run] }); run.forEach((c) => used.add(c.id)); }
        run = [suited[i]];
      }
    }
    if (run.length >= 3) { melds.push({ type: 'Sảnh', cards: [...run] }); run.forEach((c) => used.add(c.id)); }
  });
  const deadwood = cards.filter((c) => !used.has(c.id));
  const deadScore = deadwood.reduce((s, c) => s + (c.rank === 'A' ? 1 : c.rank === 'J' ? 11 : c.rank === 'Q' ? 12 : c.rank === 'K' ? 13 : Number(c.rank)), 0);
  return { melds, deadwood, deadScore };
}

// ==================== 52-CARD SLICED PNG COMPONENT WITH 3D DEAL & SLAM MOTION ====================
function XianxiaCard({ card, selected, hidden, small, onClick, highlight, cardSkinId = 'card_seal', dealIndex = 0, slamFrom = null }) {
  const backSkin = CARD_BACK_MAP[cardSkinId] || CARD_BACK_MAP.card_seal;
  if (hidden) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.7, rotateY: 90 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24, delay: Math.min(0.4, dealIndex * 0.03) }}
        className={`${small ? 'w-10 h-16' : 'w-14 h-22 sm:w-16 sm:h-26'} rounded-xl border-2 bg-gradient-to-br ${backSkin.bg} shadow-md flex items-center justify-center relative overflow-hidden select-none shrink-0`}
        style={{ borderColor: backSkin.border, boxShadow: `0 0 12px ${backSkin.glow || 'rgba(0,0,0,0.4)'}` }}
      >
        <div className="absolute inset-1 rounded-lg border opacity-55 pointer-events-none" style={{ borderColor: backSkin.border }} />
        <motion.div
          animate={{ x: ['-120%', '160%'] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.5 }}
          className="absolute inset-y-0 w-6 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 pointer-events-none"
        />
        <span className="relative z-10 text-[#f4e4bc] text-base sm:text-lg font-bold opacity-95 drop-shadow" style={{ fontFamily: "'Charm', cursive" }}>
          {backSkin.emblem}
        </span>
      </motion.div>
    );
  }
  return (
    <motion.button
      type="button"
      layout
      onClick={onClick}
      initial={
        slamFrom
          ? { opacity: 0, y: slamFrom === 'player' ? 95 : -95, scale: 1.38, rotate: (dealIndex - 1) * 10 }
          : { opacity: 0, y: -70, scale: 0.72, rotate: -10 }
      }
      animate={{
        opacity: 1,
        y: selected ? -16 : 0,
        scale: 1,
        rotate: slamFrom ? (dealIndex - 1) * 3 : 0
      }}
      exit={{ opacity: 0, y: -45, scale: 0.75 }}
      whileHover={{ y: selected ? -20 : -8, scale: 1.05 }}
      whileTap={{ scale: 0.94 }}
      transition={{
        type: 'spring',
        stiffness: slamFrom ? 420 : 320,
        damping: slamFrom ? 22 : 24,
        delay: slamFrom ? dealIndex * 0.04 : Math.min(0.45, dealIndex * 0.025)
      }}
      className={`${small ? 'w-11 h-18' : 'w-14 h-24 sm:w-16 sm:h-28'} rounded-lg overflow-hidden shadow-lg relative select-none cursor-pointer shrink-0 bg-[#f6f1e5] ${
        selected
          ? 'ring-2 ring-amber-400 shadow-[0_12px_26px_rgba(251,191,36,0.55)] z-20'
          : highlight
          ? 'ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.45)]'
          : 'hover:ring-1 hover:ring-amber-300/70'
      }`}
    >
      <img src={card.img} alt={`${card.rank}${card.symbol}`} className="w-full h-full object-cover pointer-events-none" draggable={false} />
    </motion.button>
  );
}

// Hidden card fan shown next to opponent avatars (opponents CANNOT see card faces!)
function HiddenCardFan({ count, cardSkinId }) {
  const shown = Math.min(5, Math.max(0, count));
  return (
    <div className="relative flex items-center ml-2">
      <div className="flex -space-x-7">
        {Array.from({ length: shown }).map((_, i) => (
          <div key={i} style={{ transform: `rotate(${(i - (shown - 1) / 2) * 7}deg)` }}>
            <XianxiaCard hidden small cardSkinId={cardSkinId} />
          </div>
        ))}
      </div>
      <span className="ml-2 px-2 py-0.5 rounded-full bg-black/65 border border-amber-400/60 text-amber-200 text-[10px] font-extrabold">
        {count} lá
      </span>
    </div>
  );
}

// ==================== MAIN COMPONENT ====================
export default function TuTienCardGame({ user, onSettle, onExit, onUserUpdate }) {
  const [playScope, setPlayScope] = useState('ai'); // 'ai' | 'online'
  const [onlineRooms, setOnlineRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomChat, setRoomChat] = useState('');
  const [selectedLobbyMode, setSelectedLobbyMode] = useState('tlmn');

  const [mode, setMode] = useState(null);
  const [stake, setStake] = useState(50);
  const [liengSub, setLiengSub] = useState('lieng');
  const [statusMsg, setStatusMsg] = useState('Chọn thể loại bài Tu Tiên & mức cược Linh Thạch để khai cục!');
  const [phase, setPhase] = useState('idle');
  const [pot, setPot] = useState(0);
  const [deck, setDeck] = useState([]);
  const [playerHand, setPlayerHand] = useState([]);
  const [botHand, setBotHand] = useState([]);
  const [onlineOpponentCardCount, setOnlineOpponentCardCount] = useState(0);
  const [tableCards, setTableCards] = useState([]);
  const [tableCombo, setTableCombo] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [turn, setTurn] = useState('player');
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(TURN_SECONDS);
  const [samDeclared, setSamDeclared] = useState(false);
  const [phomDrawn, setPhomDrawn] = useState(false);
  const [phomDiscard, setPhomDiscard] = useState([]);
  const [phomTurns, setPhomTurns] = useState(0);
  const [pokerRound, setPokerRound] = useState(1);
  const [resultBanner, setResultBanner] = useState(null);
  const [settling, setSettling] = useState(false);
  const [lastPlayFrom, setLastPlayFrom] = useState('player'); // 'player' | 'bot'
  const [playBurstId, setPlayBurstId] = useState(0);
  const [tableShake, setTableShake] = useState(false);
  const [comboSplash, setComboSplash] = useState(null); // { label, color }
  const [shufflingStage, setShufflingStage] = useState(null); // null | 'riffle' | 'dealing'
  const [opponentPrank, setOpponentPrank] = useState(null);
  const [tableMessages, setTableMessages] = useState([
    { id: 'w1', sender: 'Hệ Thống', text: 'Chào mừng vào bàn! Bạn có thể bật Mic, nhắn tin hoặc ném trứng/cà chua trêu đối thủ!' }
  ]);
  const [tableChatInput, setTableChatInput] = useState('');

  const handleThrowCardPrank = (itemId) => {
    const item = PRANK_ITEMS.find((p) => p.id === itemId) || PRANK_ITEMS[0];
    const prank = { id: Date.now() + Math.random(), itemId };
    setOpponentPrank(prank);
    setTableMessages((prev) => [
      ...prev.slice(-30),
      { id: prank.id, sender: user?.displayName || 'Bạn', text: `${item.icon} đã ${item.name} vào mặt ${opponentPlayer.displayName}!` }
    ]);
    setTimeout(() => setOpponentPrank((cur) => (cur?.id === prank.id ? null : cur)), 1600);
    if (activeRoom?.id) {
      apiFetch(`/api/game/rooms/${activeRoom.id}/prank`, {
        method: 'POST',
        body: JSON.stringify({ targetId: opponentPlayer.id || 'opponent', itemId })
      }).catch(() => {});
    }
  };

  const handleSendTableChat = async (e) => {
    e.preventDefault();
    const txt = tableChatInput.trim();
    if (!txt) return;
    setTableChatInput('');
    setTableMessages((prev) => [...prev.slice(-30), { id: Date.now(), sender: user?.displayName || 'Bạn', text: txt }]);
    if (activeRoom?.id) {
      const res = await apiFetch(`/api/game/rooms/${activeRoom.id}/chat`, { method: 'POST', body: JSON.stringify({ text: txt }) }).catch(() => null);
      if (res?.room) setActiveRoom(res.room);
    } else {
      const replies = [
        'Bài đạo hữu đẹp thế, cẩn thận ta chặt Heo đấy!',
        'Haha đánh nhanh đi nào, sắp hết giờ rồi!',
        'Đừng ném cà chua nữa, để ta tập trung xuất chiêu!',
        'Ván này Linh Thạch chắc chắn về tay ta!'
      ];
      setTimeout(() => {
        setTableMessages((prev) => [
          ...prev.slice(-30),
          { id: Date.now() + 1, sender: opponentPlayer.displayName, text: replies[Math.floor(Math.random() * replies.length)] }
        ]);
      }, 900);
    }
  };

  const triggerCardPlayFx = (from, comboLabel = '', heavy = false) => {
    setLastPlayFrom(from);
    setPlayBurstId((n) => n + 1);
    if (heavy) {
      setTableShake(true);
      setTimeout(() => setTableShake(false), 360);
    }
    if (comboLabel) {
      setComboSplash({ label: comboLabel, id: Date.now() });
      setTimeout(() => setComboSplash(null), 1150);
    }
  };

  const linhThach = user?.items?.linhThach || 0;
  // Host's table skin & card back skin!
  const activeTableSkinId = activeRoom?.hostTableSkin || user?.equippedTableSkin || 'table_jade';
  const activeCardSkinId = activeRoom?.hostCardSkin || user?.equippedCardSkin || 'card_seal';
  const tableSkin = TABLE_SKIN_MAP[activeTableSkinId] || TABLE_SKIN_MAP.table_jade;

  // Poll Online Rooms list / active room
  const fetchRooms = async () => {
    try {
      const res = await apiFetch('/api/game/rooms?gameType=card');
      setOnlineRooms(res.rooms || []);
    } catch {}
  };

  const applyOnlineRoom = (room) => {
    setActiveRoom(room);
    if (room?.currentUser && room.currentUser.items?.linhThach !== user?.items?.linhThach) {
      onUserUpdate?.(room.currentUser);
    }
    const game = room?.cardGame;
    if (!game) return;

    setMode(game.mode);
    setStake(game.stake);
    setLiengSub(game.subMode || 'lieng');
    const preserveMauBinhOrder =
      playScope === 'online' &&
      game.mode === 'maubinh' &&
      mode === 'maubinh' &&
      playerHand.length === 13 &&
      !game.hasArranged;
    if (!preserveMauBinhOrder) setPlayerHand(game.ownHand || []);
    setBotHand(game.opponentHand || []);
    setOnlineOpponentCardCount(game.opponentCardCount || 0);
    setDeck(Array.from({ length: game.deckCount || 0 }, () => null));
    setTableCards(game.tableCards || []);
    setTableCombo(game.tableCombo || null);
    setTurn(game.isMyTurn ? 'player' : 'bot');
    setSamDeclared(Boolean(game.samDeclaredBy));
    setPhomDrawn(Boolean(game.drawn));
    setPhomDiscard(game.phomDiscard || []);
    setPhomTurns(game.phomTurns || 0);
    setPokerRound(game.round || 1);
    setPot(game.pot || 0);
    setPhase(game.status === 'ended' ? 'ended' : 'playing');
    setStatusMsg(game.lastLog || 'Ván bài Online đã đồng bộ.');
    if (game.status === 'ended' && game.result) {
      const didWin = game.result.winnerId === user?.id;
      setResultBanner({
        win: Boolean(game.result.draw || didWin),
        delta: 0,
        text: game.result.draw ? `${game.result.text} Cược đã được hoàn lại.` : game.result.text
      });
    } else {
      setResultBanner(null);
    }
  };

  const submitOnlineCardAction = async (action) => {
    if (playScope !== 'online' || !activeRoom?.id) return false;
    try {
      const res = await apiFetch(`/api/game/rooms/${activeRoom.id}/action`, {
        method: 'POST',
        body: JSON.stringify(action)
      });
      if (res.room) {
        setSelectedIds([]);
        applyOnlineRoom(res.room);
      }
    } catch (error) {
      setStatusMsg(error.message || 'Không thể gửi nước đi. Vui lòng thử lại.');
    }
    return true;
  };

  useEffect(() => {
    if (playScope !== 'online') return;
    fetchRooms();
    const t = setInterval(fetchRooms, 3000);
    return () => clearInterval(t);
  }, [playScope]);

  useEffect(() => {
    if (!activeRoom?.id) return;
    const t = setInterval(async () => {
      try {
        const res = await apiFetch(`/api/game/rooms/${activeRoom.id}`);
        if (res.room) {
          applyOnlineRoom(res.room);
        }
      } catch {}
    }, 2500);
    return () => clearInterval(t);
  }, [activeRoom?.id, mode, playScope, user?.id, user?.items?.linhThach]);

  // Turn Hold-Card Countdown Timer (20s)
  useEffect(() => {
    if (phase !== 'playing' || turn !== 'player') return;
    setTurnSecondsLeft(TURN_SECONDS);
    const interval = setInterval(() => {
      setTurnSecondsLeft((prev) => {
        if (prev <= 1) {
          // Auto action when timer expires!
          if ((mode === 'tlmn' || mode === 'tlmb' || mode === 'samloc') && tableCombo) {
            handlePassTL();
          } else if (mode === 'xidach') {
            handleStandBJ();
          }
          return TURN_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, turn, mode, tableCombo]);

  const createOnlineRoom = async () => {
    try {
      const res = await apiFetch('/api/game/rooms/create', {
        method: 'POST',
        body: JSON.stringify({ gameType: 'card', mode: selectedLobbyMode, stake, liengSub, maxPlayers: 2 })
      });
      applyOnlineRoom(res.room);
    } catch (error) { setStatusMsg(error.message || 'Không thể tạo phòng.'); }
  };

  const quickMatchOnline = async () => {
    try {
      const res = await apiFetch('/api/game/rooms/match', {
        method: 'POST',
        body: JSON.stringify({ gameType: 'card', mode: selectedLobbyMode, stake, liengSub, maxPlayers: 2 })
      });
      applyOnlineRoom(res.room);
    } catch (error) { setStatusMsg(error.message || 'Không thể ghép trận.'); }
  };

  const joinOnlineRoom = async (roomId) => {
    try {
      const res = await apiFetch(`/api/game/rooms/${roomId}/join`, { method: 'POST', body: JSON.stringify({}) });
      applyOnlineRoom(res.room);
    } catch (error) { setStatusMsg(error.message || 'Không thể vào phòng.'); }
  };

  const leaveOnlineRoom = async () => {
    if (activeRoom?.id) {
      const res = await apiFetch(`/api/game/rooms/${activeRoom.id}/leave`, { method: 'POST', body: JSON.stringify({}) }).catch(() => null);
      if (res?.user) onUserUpdate?.(res.user);
    }
    setActiveRoom(null);
    setMode(null);
    setPhase('idle');
  };

  const sendRoomChat = async (e) => {
    e.preventDefault();
    if (!roomChat.trim() || !activeRoom?.id) return;
    const text = roomChat.trim();
    setRoomChat('');
    const res = await apiFetch(`/api/game/rooms/${activeRoom.id}/chat`, { method: 'POST', body: JSON.stringify({ text }) }).catch(() => null);
    if (res?.room) setActiveRoom(res.room);
  };

  const startOnlineRoomMatch = async () => {
    if (!activeRoom?.id) return;
    const res = await apiFetch(`/api/game/rooms/${activeRoom.id}/start`, { method: 'POST', body: JSON.stringify({}) }).catch(() => null);
    if (res?.room) applyOnlineRoom(res.room);
    else setStatusMsg('Cần đủ 2 người chơi để bắt đầu ván Online.');
  };

  const settleLinhThach = async (delta, note) => {
    setSettling(true);
    try {
      await onSettle?.({ game: 'card', mode: CARD_MODES.find((m) => m.id === mode)?.name || mode, delta, note });
    } finally {
      setSettling(false);
    }
  };

  const endGame = async (win, delta, text) => {
    const isAiMode = playScope === 'ai';
    const effectiveDelta = isAiMode ? 0 : delta;
    const displayText = isAiMode
      ? `${text} (Chế độ Đấu Máy luyện tập — Không cộng/trừ Linh Thạch)`
      : text;
    setPhase('ended');
    setResultBanner({ win, delta: effectiveDelta, text: displayText });
    setStatusMsg(displayText);
    if (win) {
      confetti({ particleCount: 75, spread: 75, origin: { y: 0.6 } });
      triggerCardPlayFx('player', effectiveDelta > 0 ? `🏆 +${effectiveDelta} LINH THẠCH!` : '🏆 CHIẾN THẮNG!', true);
    }
    if (effectiveDelta !== 0) await settleLinhThach(effectiveDelta, displayText);
  };

  const startMatch = async (selectedMode, customStake) => {
    const isAiMode = playScope === 'ai';
    const rawStake = isAiMode ? 0 : Math.max(1, Math.round(Number(customStake ?? stake) || 10));
    if (!isAiMode && linhThach < rawStake) {
      setStatusMsg(`Không đủ ${rawStake.toLocaleString('vi-VN')} Linh Thạch để cược! Hiện có ${linhThach.toLocaleString('vi-VN')} Linh Thạch.`);
      return;
    }
    const useStake = rawStake;
    const m = selectedMode || mode;
    setMode(m);
    setStake(useStake);
    setResultBanner(null);
    setSelectedIds([]);
    setTableCards([]);
    setTableCombo(null);
    setSamDeclared(false);
    setPhomDrawn(false);
    setPhomDiscard([]);
    setPhomTurns(0);
    setPokerRound(1);
    setTurnSecondsLeft(TURN_SECONDS);

    // Trigger Riffle Shuffle (Xỉa Bài) -> Dealing (Chia Bài) animation sequence!
    setShufflingStage('riffle');
    setStatusMsg('🃏 Đang xỉa bài (Riffle Shuffle) & chia bài...');
    setTimeout(() => setShufflingStage('dealing'), 750);
    setTimeout(() => setShufflingStage(null), 1450);

    const d = createDeck();
    setPot(useStake * 2);

    if (m === 'tlmn' || m === 'tlmb') {
      setPlayerHand(sortTL(d.slice(0, 13)));
      setBotHand(sortTL(d.slice(13, 26)));
      setDeck(d.slice(26));
      setTurn('player');
      setPhase('playing');
      setStatusMsg(m === 'tlmn' ? 'Tiến Lên Miền Nam khai cục! Chọn lá bài và bấm Đánh Bài.' : 'Tiến Lên Miền Bắc: chặn bài phải đồng màu/đồng chất.');
    } else if (m === 'samloc') {
      setPlayerHand(sortTL(d.slice(0, 10)));
      setBotHand(sortTL(d.slice(10, 20)));
      setDeck(d.slice(20));
      setTurn('player');
      setPhase('playing');
      setStatusMsg('Sâm Lốc 10 lá! Có thể bấm ⚡ Báo Sâm ngay lượt đầu để ăn x3 Linh Thạch!');
    } else if (m === 'phom') {
      setPlayerHand(sortPoker(d.slice(0, 10)));
      setBotHand(sortPoker(d.slice(10, 19)));
      setDeck(d.slice(19));
      setPhomDrawn(true);
      setTurn('player');
      setPhase('playing');
      setStatusMsg('Phỏm (Tá Lả): Chọn 1 lá rác để Đánh Ra!');
    } else if (m === 'maubinh') {
      setPlayerHand(sortPoker(d.slice(0, 13)));
      setBotHand(sortPoker(d.slice(13, 26)));
      setDeck(d.slice(26));
      setPhase('playing');
      setStatusMsg('Mậu Binh: Xếp 13 lá thành 3 chi (5-5-3). Bấm 2 lá để đổi vị trí!');
    } else if (m === 'lieng') {
      setPlayerHand(sortPoker(d.slice(0, 3)));
      setBotHand(sortPoker(d.slice(3, 6)));
      setDeck(d.slice(6));
      setPhase('playing');
      setStatusMsg(liengSub === 'lieng' ? 'Liêng 3 lá: Chọn Theo, Tố Thêm hoặc Úp Bỏ!' : 'Ba Cây (Cào): Xem bài và bấm Lật Bài So Điểm!');
    } else if (m === 'xidach') {
      const p = d.slice(0, 2); const b = d.slice(2, 4);
      setPlayerHand(p); setBotHand(b); setDeck(d.slice(4));
      setPhase('playing');
      const pEv = evalBlackjack(p);
      if (pEv.rank >= 95) await endGame(true, Math.round(useStake * 1.5), `✨ ${pEv.label} Thắng tuyệt đối (+${Math.round(useStake * 1.5)} LT)!`);
      else setStatusMsg(`Xì Dách: Bạn đang có ${pEv.label}. Rút thêm hay Dằn bài?`);
    } else if (m === 'xito') {
      setPlayerHand(sortPoker(d.slice(0, 5)));
      setBotHand(sortPoker(d.slice(5, 10)));
      setDeck(d.slice(10));
      setPhase('playing');
      setStatusMsg('Xì Tố 5 lá (Vòng 1/3): Chọn Theo, Tố Thêm hoặc Tất Tay!');
    }
  };

  const toggleSelect = (id) => {
    if (mode === 'maubinh') {
      if (selectedIds.length === 0) setSelectedIds([id]);
      else if (selectedIds[0] === id) setSelectedIds([]);
      else {
        const i1 = playerHand.findIndex((c) => c.id === selectedIds[0]);
        const i2 = playerHand.findIndex((c) => c.id === id);
        if (i1 >= 0 && i2 >= 0) {
          const next = [...playerHand];
          [next[i1], next[i2]] = [next[i2], next[i1]];
          setPlayerHand(next);
        }
        setSelectedIds([]);
      }
      return;
    }
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const botPlayTL = async (currentBotHand, prevCombo, currentMode, isSamDecl) => {
    const sorted = sortTL(currentBotHand);
    let chosen = null;
    let geminiHandledMove = false;
    let geminiFallbackMessage = '';
    try {
      const aiMove = await apiFetch('/api/game/card-bot', {
        method: 'POST',
        body: JSON.stringify({
          mode: currentMode,
          hand: sorted.map(({ id, rank, suit, val }) => ({ id, rank, suit, val })),
          tableCombo: prevCombo
            ? {
                type: prevCombo.type,
                label: prevCombo.label,
                high: prevCombo.high,
                cards: prevCombo.cards.map(({ rank, suit, val }) => ({ rank, suit, val }))
              }
            : null
        })
      });
      if (aiMove.pass) {
        geminiHandledMove = Boolean(prevCombo);
      } else {
        const selected = sorted.filter((card) => aiMove.cardIds.includes(card.id));
        const candidate = analyzeCombo(selected, currentMode === 'samloc');
        if (selected.length === aiMove.cardIds.length && candidate && canBeatCombo(candidate, prevCombo, currentMode)) {
          chosen = candidate;
          geminiHandledMove = true;
        } else {
          geminiFallbackMessage = 'AI chọn nước chưa hợp luật; bot dùng chiến thuật cơ bản. ';
        }
      }
    } catch (error) {
      console.warn('Gemini card move unavailable; using the built-in strategy:', error.message);
      geminiFallbackMessage = 'AI Gemini tạm thời không khả dụng; bot dùng chiến thuật cơ bản. ';
    }

    if (!geminiHandledMove && !prevCombo) {
      chosen = sorted.length >= 2 && sorted[0].val === sorted[1].val
        ? analyzeCombo(sorted.slice(0, 2), currentMode === 'samloc')
        : analyzeCombo([sorted[0]], currentMode === 'samloc');
    } else if (!geminiHandledMove && prevCombo.type === 'single') {
      for (const c of sorted) { const cand = analyzeCombo([c], currentMode === 'samloc'); if (canBeatCombo(cand, prevCombo, currentMode)) { chosen = cand; break; } }
    } else if (!geminiHandledMove && prevCombo.type === 'pair') {
      for (let i = 0; i < sorted.length - 1; i++) if (sorted[i].val === sorted[i + 1].val) { const cand = analyzeCombo([sorted[i], sorted[i + 1]], currentMode === 'samloc'); if (canBeatCombo(cand, prevCombo, currentMode)) { chosen = cand; break; } }
    } else if (!geminiHandledMove && prevCombo.type === 'triple') {
      for (let i = 0; i < sorted.length - 2; i++) if (sorted[i].val === sorted[i + 2].val) { const cand = analyzeCombo(sorted.slice(i, i + 3), currentMode === 'samloc'); if (canBeatCombo(cand, prevCombo, currentMode)) { chosen = cand; break; } }
    }
    if (!chosen) {
      setTableCombo(null); setTableCards([]); setTurn('player');
      setStatusMsg(`${geminiFallbackMessage}Đối thủ bỏ lượt! Bạn giành lại vòng đánh tự do.`);
      return;
    }
    const usedIds = new Set(chosen.cards.map((c) => c.id));
    const nextBot = sorted.filter((c) => !usedIds.has(c.id));
    setBotHand(nextBot); setTableCards(chosen.cards); setTableCombo(chosen);
    triggerCardPlayFx('bot', chosen.type === 'quad' || chosen.type === 'consec_pairs' || chosen.type === 'straight' ? `⚡ ${chosen.label.toUpperCase()}!` : '', chosen.cards.length >= 3);
    if (isSamDecl) { endGame(false, -stake * 3, `💀 Bị chặn Báo Sâm bằng ${chosen.label}! Đền Sâm -${stake * 3} LT.`); return; }
    if (nextBot.length === 0) { endGame(false, -stake, `💀 Đối thủ đã hết bài trước! Bạn thua -${stake} Linh Thạch.`); return; }
    setTurn('player');
    setStatusMsg(`${geminiFallbackMessage}Đối thủ đánh 【${chosen.label}】 (còn ${nextBot.length} lá). Tới lượt bạn!`);
  };

  const handlePlayTL = () => {
    if (turn !== 'player' || phase !== 'playing') return;
    if (playScope === 'online') {
      void submitOnlineCardAction({ type: 'play', cardIds: selectedIds });
      return;
    }
    const picked = playerHand.filter((c) => selectedIds.includes(c.id));
    const combo = analyzeCombo(picked, mode === 'samloc');
    if (!combo) { setStatusMsg('Bộ bài đã chọn không hợp lệ!'); return; }
    if (!canBeatCombo(combo, tableCombo, mode)) {
      setStatusMsg(mode === 'tlmb' ? 'Tiến Lên Miền Bắc cần bài lớn hơn và ĐỒNG CHẤT/MÀU!' : 'Bộ bài chưa đủ mạnh để chặn!');
      return;
    }
    const nextHand = playerHand.filter((c) => !selectedIds.includes(c.id));
    setPlayerHand(nextHand); setSelectedIds([]); setTableCards(combo.cards); setTableCombo(combo);
    const isHeavy = combo.type === 'quad' || combo.type === 'consec_pairs' || combo.type === 'straight' || combo.high === 15;
    triggerCardPlayFx('player', isHeavy ? `🔥 ${combo.label.toUpperCase()}!` : '', isHeavy);
    if (nextHand.length === 0) {
      const reward = samDeclared ? stake * 3 : stake;
      endGame(true, reward, samDeclared ? `🏆 BÁO SÂM THÀNH CÔNG (+${reward} LT)!` : `🏆 Bạn về nhất! Thắng +${reward} Linh Thạch!`);
      return;
    }
    setTurn('bot');
    setStatusMsg(`✨ Bạn đánh 【${combo.label}】. Đang chờ đối thủ...`);
    setTimeout(() => botPlayTL(botHand, combo, mode, samDeclared), 650);
  };

  const handlePassTL = () => {
    if (turn !== 'player' || !tableCombo) return;
    if (playScope === 'online') {
      void submitOnlineCardAction({ type: 'pass' });
      return;
    }
    setSelectedIds([]); setTableCombo(null); setTableCards([]); setTurn('bot');
    setStatusMsg('Bạn bỏ lượt. Đối thủ đi vòng mới...');
    setTimeout(() => botPlayTL(botHand, null, mode, false), 650);
  };

  const phomEval = useMemo(() => (mode === 'phom' ? evaluatePhomHand(playerHand) : null), [mode, playerHand]);
  const handlePhomDraw = () => {
    if (playScope === 'online') { void submitOnlineCardAction({ type: 'draw' }); return; }
    if (phomDrawn || !deck.length || phase !== 'playing') return;
    const [c, ...r] = deck; setPlayerHand((p) => sortPoker([...p, c])); setDeck(r); setPhomDrawn(true); setStatusMsg(`Đã bốc ${c.rank}${c.symbol}. Chọn 1 lá rác đánh ra!`);
  };
  const handlePhomEat = () => {
    if (playScope === 'online') { void submitOnlineCardAction({ type: 'eat' }); return; }
    if (phomDrawn || !phomDiscard.length || phase !== 'playing') return;
    const top = phomDiscard[phomDiscard.length - 1]; setPhomDiscard((p) => p.slice(0, -1)); setPlayerHand((p) => sortPoker([...p, top])); setPhomDrawn(true); setStatusMsg(`🔥 Đã ĂN ${top.rank}${top.symbol}! Chọn 1 lá rác đánh ra.`);
  };
  const handlePhomDiscard = () => {
    if (!phomDrawn || selectedIds.length !== 1) { setStatusMsg('Chọn đúng 1 lá rác để đánh!'); return; }
    if (playScope === 'online') { void submitOnlineCardAction({ type: 'discard', cardId: selectedIds[0] }); return; }
    const nextP = playerHand.filter((c) => c.id !== selectedIds[0]);
    setPlayerHand(nextP); setSelectedIds([]); setPhomDrawn(false);
    const nextT = phomTurns + 1; setPhomTurns(nextT);
    if (evaluatePhomHand(nextP).deadwood.length === 0) { endGame(true, stake * 2, `🌟 Ù TRÒN PHỎM (+${stake * 2} LT)!`); return; }
    let nd = [...deck]; let nb = [...botHand];
    if (nd.length) nb.push(nd.shift());
    const bEv = evaluatePhomHand(nb);
    const drop = bEv.deadwood[bEv.deadwood.length - 1] || nb[nb.length - 1];
    nb = nb.filter((c) => c.id !== drop.id);
    setBotHand(nb); setDeck(nd); setPhomDiscard((p) => [...p, drop]);
    if (nextT >= 4 || !nd.length) {
      const fp = evaluatePhomHand(nextP); const fb = evaluatePhomHand(nb);
      const win = (fp.melds.length > 0 && fb.melds.length === 0) || ((fp.melds.length > 0) === (fb.melds.length > 0) && fp.deadScore <= fb.deadScore);
      endGame(win, win ? stake : -stake, `${win ? '🏆 Thắng' : '💀 Thua'} Hạ Phỏm: Bạn ${fp.deadScore}đ vs Đối thủ ${fb.deadScore}đ (${win ? '+' : '-'}${stake} LT).`);
      return;
    }
    setStatusMsg(`Lượt ${nextT}/4: Đối thủ đánh ${drop.rank}${drop.symbol}. Bốc nọc hoặc Ăn bài!`);
  };

  const autoArrangeMauBinh = () => {
    const s = [...playerHand].sort((a, b) => b.pokerVal - a.pokerVal);
    const cnt = {}; s.forEach((c) => { cnt[c.pokerVal] = (cnt[c.pokerVal] || 0) + 1; });
    setPlayerHand([...s].sort((a, b) => cnt[b.pokerVal] - cnt[a.pokerVal] || b.pokerVal - a.pokerVal));
    setSelectedIds([]);
  };
  const compareMauBinh = () => {
    if (playScope === 'online') {
      void submitOnlineCardAction({ type: 'arrange', cardIds: playerHand.map((card) => card.id) });
      return;
    }
    const p1 = evalPokerHand(playerHand.slice(0, 5)), p2 = evalPokerHand(playerHand.slice(5, 10)), p3 = evalPokerHand(playerHand.slice(10, 13));
    if (p1.score < p2.score || p2.score < p3.score) { endGame(false, -stake, `💀 BINH LỦNG (-${stake} LT)!`); return; }
    const bs = [...botHand].sort((a, b) => b.pokerVal - a.pokerVal);
    const b1 = evalPokerHand(bs.slice(0, 5)), b2 = evalPokerHand(bs.slice(5, 10)), b3 = evalPokerHand(bs.slice(10, 13));
    let w = (p1.score >= b1.score ? 1 : 0) + (p2.score >= b2.score ? 1 : 0) + (p3.score >= b3.score ? 1 : 0);
    const win = w >= 2; const d = win ? stake * (w === 3 ? 2 : 1) : -stake;
    endGame(win, d, `${win ? '🏆' : '💀'} Thắng ${w}/3 chi (${d > 0 ? '+' : ''}${d} LT)!`);
  };
  const handleHitBJ = () => {
    if (playScope === 'online') { void submitOnlineCardAction({ type: 'hit' }); return; }
    if (phase !== 'playing' || !deck.length) return;
    const [c, ...r] = deck; const n = [...playerHand, c]; setPlayerHand(n); setDeck(r);
    const ev = evalBlackjack(n);
    if (ev.busted) endGame(false, -stake, `💥 QUẮC (${ev.total}đ)! Thua -${stake} LT.`);
    else if (n.length === 5) endGame(true, stake * 2, `🌟 NGŨ LINH (+${stake * 2} LT)!`);
    else setStatusMsg(`Rút ${c.rank}${c.symbol} → ${ev.label}. Rút tiếp hay Dằn?`);
  };
  const handleStandBJ = () => {
    if (playScope === 'online') { void submitOnlineCardAction({ type: 'stand' }); return; }
    if (phase !== 'playing') return;
    let bh = [...botHand], r = [...deck];
    while (evalBlackjack(bh).total < 17 && bh.length < 5 && r.length) bh.push(r.shift());
    setBotHand(bh); setDeck(r);
    const pe = evalBlackjack(playerHand), be = evalBlackjack(bh);
    if (be.busted || pe.rank > be.rank) endGame(true, stake, `🏆 Thắng Nhà Cái! Bạn (${pe.label}) vs Cái (${be.label}) +${stake} LT!`);
    else if (pe.rank === be.rank) endGame(true, 0, `🤝 Hòa (${pe.label})! Hoàn cược.`);
    else endGame(false, -stake, `💀 Thua Nhà Cái! Bạn (${pe.label}) vs Cái (${be.label}) -${stake} LT.`);
  };
  const handleLiengAction = (act) => {
    if (playScope === 'online') { void submitOnlineCardAction({ type: act }); return; }
    if (phase !== 'playing') return;
    if (act === 'fold') { endGame(false, -Math.round(stake * 0.5), `Úp Bỏ (-${Math.round(stake * 0.5)} LT).`); return; }
    const fs = act === 'raise' ? Math.min(linhThach, stake * 2) : stake;
    const pe = evalThreeCards(playerHand, liengSub), be = evalThreeCards(botHand, liengSub);
    const win = pe.score >= be.score;
    endGame(win, win ? fs : -fs, `${win ? '🏆' : '💀'} Bạn 【${pe.name}】 vs Đối thủ 【${be.name}】 (${win ? '+' : '-'}${fs} LT)!`);
  };
  const handleXiToAction = (act) => {
    if (playScope === 'online') {
      void submitOnlineCardAction({ type: act });
      return;
    }
    if (phase !== 'playing') return;
    if (act === 'fold') { endGame(false, -Math.round(pot * 0.25), `Úp Bỏ Xì Tố (-${Math.round(pot * 0.25)} LT).`); return; }
    let np = pot + (act === 'raise' ? stake : act === 'allin' ? stake * 3 : 0);
    setPot(np);
    if (pokerRound < 3 && act !== 'allin') { setPokerRound((x) => x + 1); setStatusMsg(`Vòng ${pokerRound + 1}/3 • Pot ${np} LT!`); return; }
    const pe = evalPokerHand(playerHand), be = evalPokerHand(botHand);
    const win = pe.score >= be.score; const d = Math.round(np / 2);
    endGame(win, win ? d : -d, `${win ? '🏆' : '💀'} Showdown: Bạn 【${pe.name}】 vs Đối thủ 【${be.name}】 (${win ? '+' : '-'}${d} LT)!`);
  };

  const handleDeclareSam = () => {
    if (playScope === 'online') {
      void submitOnlineCardAction({ type: 'sam' });
      return;
    }
    setSamDeclared(true);
    setStatusMsg('⚡ ĐÃ BÁO SÂM (x3 LT)!');
  };

  const startOnlineRematch = async () => {
    await leaveOnlineRoom();
    await quickMatchOnline();
  };

  // Opponent info (either real Online player from room or AI)
  const opponentPlayer = activeRoom?.players?.find((p) => p.id !== user?.id) || {
    displayName: 'Hàn Lập (AI)',
    avatar: '/assets/skins/standing_purple_sage.jpg',
    equippedFrame: 'frame_xianxia'
  };

  // ==================== RENDER LOBBY ====================
  if (!mode) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <button onClick={onExit} className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> Quay Lại
            </button>
            <div>
              <h2 className="text-2xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
                🃏 Đánh Tú — Bài Tu Tiên (52 Lá Cổ Họa)
              </h2>
              <p className="text-xs text-[#5e7180]">8 thể loại bài Việt Nam • Chơi Online (Ghép Trận / Tạo Phòng) hoặc Đánh Với Máy</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl overflow-hidden border border-[#cfc4ab] text-xs font-bold">
              <button onClick={() => setPlayScope('ai')} className={`px-3 py-1.5 flex items-center gap-1 cursor-pointer ${playScope === 'ai' ? 'bg-[#1a4d4c] text-[#f4e4bc]' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>
                <Bot className="w-3.5 h-3.5" /> Đánh Với Máy
              </button>
              <button onClick={() => setPlayScope('online')} className={`px-3 py-1.5 flex items-center gap-1 cursor-pointer ${playScope === 'online' ? 'bg-[#a63d2d] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>
                <Globe className="w-3.5 h-3.5" /> Phòng Online
              </button>
            </div>
            <div className="px-3 py-1.5 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              {linhThach.toLocaleString('vi-VN')} LT
            </div>
          </div>
        </div>

        {/* ONLINE ROOM WAITING LOBBY */}
        {playScope === 'online' && activeRoom ? (
          <div className="bg-[#faf7f0]/95 border-2 border-[#c4933b] rounded-2xl p-5 space-y-4 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6ccb4] pb-3">
              <div>
                <div className="text-lg font-bold text-[#1f2e3a]">{activeRoom.title} • Mã Phòng #{activeRoom.code}</div>
                <div className="text-xs text-[#5e7180]">
                  Thể loại: <strong>{CARD_MODES.find((m) => m.id === activeRoom.mode)?.name}</strong> • Cược: <strong>{activeRoom.stake} LT</strong> • Bàn chủ phòng: <strong>{TABLE_SKIN_MAP[activeRoom.hostTableSkin]?.name || 'Ngọc Bích'}</strong>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={leaveOnlineRoom} className="px-3 py-1.5 rounded-xl bg-[#eae5d8] text-[#1f2e3a] text-xs font-bold cursor-pointer">Rời Phòng</button>
                {activeRoom.hostId === user?.id && activeRoom.status === 'waiting' && (
                  <button onClick={startOnlineRoomMatch} disabled={activeRoom.players.length < 2} className="px-4 py-1.5 rounded-xl bg-[#a63d2d] disabled:opacity-40 text-white text-xs font-bold cursor-pointer">
                    ⚔️ Bắt Đầu Ván Bài
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#1f2e3a]">Đạo Hữu Trong Phòng ({activeRoom.players.length}/{activeRoom.maxPlayers})</div>
                <div className="grid grid-cols-2 gap-2">
                  {activeRoom.players.map((p) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-[#f1ede2] border border-[#cfc4ab] flex items-center gap-2.5">
                      <AvatarWithFrame src={p.avatar} alt={p.displayName} frameId={p.equippedFrame} size={42} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f2e3a] truncate">{p.displayName}</div>
                        <div className="text-[10px] text-[#1a4d4c]">{p.id === activeRoom.hostId ? '👑 Chủ Phòng' : '✅ Sẵn Sàng'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col h-48 rounded-xl bg-[#f1ede2] border border-[#cfc4ab] p-2.5">
                <div className="flex-1 overflow-y-auto space-y-1 text-xs">
                  {(activeRoom.messages || []).map((m) => (
                    <div key={m.id}><strong className="text-[#1a4d4c]">{m.sender}:</strong> {m.text}</div>
                  ))}
                </div>
                <form onSubmit={sendRoomChat} className="flex gap-1.5 pt-2">
                  <input value={roomChat} onChange={(e) => setRoomChat(e.target.value)} placeholder="Nhắn trong phòng..." className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#cfc4ab] text-xs outline-none" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#1a4d4c] text-white cursor-pointer"><Send className="w-3.5 h-3.5" /></button>
                </form>
              </div>
            </div>
          </div>
        ) : playScope === 'online' ? (
          <div className="space-y-4">
            <div className="bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select value={selectedLobbyMode} onChange={(e) => setSelectedLobbyMode(e.target.value)} className="px-3 py-2 rounded-xl bg-[#f1ede2] border border-[#cfc4ab] text-xs font-bold text-[#1f2e3a]">
                  {CARD_MODES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                {selectedLobbyMode === 'lieng' && (
                  <div className="flex rounded-xl overflow-hidden border border-[#cfc4ab] text-[11px] font-bold">
                    <button onClick={() => setLiengSub('lieng')} className={`px-2.5 py-2 cursor-pointer ${liengSub === 'lieng' ? 'bg-[#1a4d4c] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>Liêng</button>
                    <button onClick={() => setLiengSub('bacay')} className={`px-2.5 py-2 cursor-pointer ${liengSub === 'bacay' ? 'bg-[#1a4d4c] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>Ba Cây</button>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#1f2e3a]">Cược tùy thích:</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, linhThach)}
                    value={stake}
                    onChange={(e) => setStake(Math.max(1, Number(e.target.value) || 0))}
                    className="w-28 px-3 py-2 rounded-xl bg-[#f1ede2] border border-[#cfc4ab] text-xs font-bold text-[#a63d2d]"
                  />
                  <span className="text-xs font-bold text-[#5e7180]">LT</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={quickMatchOnline} className="px-4 py-2 rounded-xl bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <Zap className="w-3.5 h-3.5" /> Ghép Trận Nhanh
                </button>
                <button onClick={createOnlineRoom} className="px-4 py-2 rounded-xl bg-[#a63d2d] text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Tạo Phòng (Dùng Skin Bàn Của Bạn)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {onlineRooms.length === 0 ? (
                <div className="col-span-full p-8 text-center rounded-2xl bg-[#faf7f0]/90 border border-dashed border-[#cfc4ab] text-xs text-[#5e7180]">
                  Chưa có phòng Online nào đang mở. Bấm <strong>Tạo Phòng</strong> hoặc <strong>Ghép Trận Nhanh</strong> để mở bàn ngay!
                </div>
              ) : (
                onlineRooms.map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl bg-[#faf7f0] border border-[#cfc4ab] flex flex-col justify-between gap-2 shadow-sm">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#1f2e3a]">{r.title}</span>
                        <span className="px-2 py-0.5 rounded bg-[#e6efe9] text-[#1a4d4c] text-[10px] font-bold">{r.players.length}/{r.maxPlayers}</span>
                      </div>
                      <div className="text-xs text-[#5e7180] mt-1">
                        {CARD_MODES.find((m) => m.id === r.mode)?.name} • Cược <strong>{r.stake} LT</strong> • Chủ phòng: {r.hostName}
                      </div>
                    </div>
                    <button onClick={() => joinOnlineRoom(r.id)} className="w-full py-2 rounded-xl bg-[#1a4d4c] text-white text-xs font-bold cursor-pointer">
                      Vào Phòng #{r.code}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Custom Free-Amount Stake Input + Quick Presets */}
            <div className="bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#1f2e3a] uppercase tracking-wider">Cược Linh Thạch Tùy Thích:</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, linhThach)}
                  value={stake}
                  onChange={(e) => setStake(Math.max(1, Number(e.target.value) || 0))}
                  placeholder="Nhập số LT..."
                  className="w-32 px-3 py-1.5 rounded-xl bg-white border-2 border-[#c4933b] text-sm font-extrabold text-[#a63d2d] outline-none"
                />
                <span className="text-xs font-bold text-[#1a4d4c]">Linh Thạch</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STAKES.map((st) => (
                  <button
                    key={st}
                    onClick={() => setStake(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      stake === st ? 'bg-[#a63d2d] text-[#faf7f0] border-[#a63d2d] shadow' : 'bg-[#f1ede2] text-[#1f2e3a] border-[#cfc4ab]'
                    }`}
                  >
                    💎 {st.toLocaleString('vi-VN')}
                  </button>
                ))}
                {linhThach > 0 && (
                  <button
                    onClick={() => setStake(linhThach)}
                    className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-500 text-[#1f2e3a] border border-amber-600 cursor-pointer"
                  >
                    🔥 Tất Tay ({linhThach.toLocaleString('vi-VN')})
                  </button>
                )}
              </div>
            </div>

            {/* 8 Modes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {CARD_MODES.map((m) => (
                <div key={m.id} className="rounded-2xl bg-[#faf7f0]/95 border-2 border-[#cfc4ab] hover:border-[#1a4d4c] p-4 flex flex-col justify-between shadow-sm transition">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#e6efe9] text-[#1a4d4c] text-[10px] font-bold">{m.badge}</span>
                      <span className="text-base">♠♥♦♣</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>{m.name}</h3>
                    <p className="text-xs text-[#5e7180] mt-1 leading-relaxed">{m.desc}</p>
                  </div>
                  <button
                    onClick={() => startMatch(m.id)}
                    disabled={linhThach < stake}
                    className="mt-4 w-full py-2 rounded-xl bg-[#1a4d4c] hover:bg-[#133838] disabled:opacity-40 text-[#faf7f0] text-xs font-bold cursor-pointer transition"
                  >
                    Đánh Với Máy ({stake} LT)
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  const currentModeMeta = CARD_MODES.find((m) => m.id === mode);

  // ==================== RENDER ACTIVE TABLE (HOST SKIN + AVATARS + HIDDEN CARD FANS + TIMER) ====================
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            onClick={leaveOnlineRoom}
            className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Rời Bàn
          </button>
          <div>
            <div className="font-bold text-sm text-[#1f2e3a]">{currentModeMeta?.name} • {tableSkin.name}</div>
            <div className="text-[11px] text-[#5e7180]">Cược: {stake} LT • Pot: {pot} LT</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RoomMicButton label="Mic Bàn Bài" dark={false} />
          {phase === 'playing' && (
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 ${turnSecondsLeft <= 5 ? 'bg-rose-600 text-white animate-pulse' : 'bg-amber-500 text-[#1f2e3a]'}`}>
              <Clock className="w-3.5 h-3.5" /> {turnSecondsLeft}s
            </span>
          )}
          {mode === 'lieng' && (
            playScope === 'online' ? (
              <span className="px-3 py-1 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-[11px] font-bold">
                {liengSub === 'lieng' ? 'Liêng' : 'Ba Cây'}
              </span>
            ) : (
              <div className="flex rounded-xl overflow-hidden border border-[#cfc4ab] text-[11px] font-bold">
                <button onClick={() => setLiengSub('lieng')} className={`px-2.5 py-1 cursor-pointer ${liengSub === 'lieng' ? 'bg-[#1a4d4c] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>Liêng</button>
                <button onClick={() => setLiengSub('bacay')} className={`px-2.5 py-1 cursor-pointer ${liengSub === 'bacay' ? 'bg-[#1a4d4c] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>Ba Cây</button>
              </div>
            )
          )}
          <span className="px-3 py-1 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold">
            💎 {linhThach.toLocaleString('vi-VN')} LT
          </span>
        </div>
      </div>

      {/* Host's Equipped Table Skin with Custom Image + Animated Mecha Core / Flying Ink Splatters */}
      <motion.div
        animate={tableShake ? { x: [0, -8, 8, -5, 5, 0], y: [0, 4, -4, 2, 0] } : { x: 0, y: 0 }}
        transition={{ duration: 0.34 }}
        className={`rounded-3xl border-4 bg-gradient-to-b ${tableSkin.bg} p-4 sm:p-6 shadow-2xl text-[#faf7f0] space-y-5 relative overflow-hidden`}
        style={{ borderColor: tableSkin.border }}
      >
        {tableSkin.image && (
          <img
            src={tableSkin.image}
            alt={tableSkin.name}
            className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
          />
        )}
        {/* Mecha Table Rotating Core Energy VFX */}
        {tableSkin.fx === 'mecha_core' && (
          <motion.div
            animate={{ rotate: 360, scale: [0.92, 1.08, 0.92] }}
            transition={{ rotate: { duration: 16, repeat: Infinity, ease: 'linear' }, scale: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } }}
            className="absolute inset-0 m-auto w-72 h-72 rounded-full border-2 border-dashed border-cyan-400/50 shadow-[0_0_65px_rgba(56,189,248,0.45)] pointer-events-none"
          />
        )}
        {/* Ink Tiger Table Flying Black Ink Strokes VFX */}
        {tableSkin.fx === 'ink_storm' && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                animate={{
                  x: ['-15%', '115%'],
                  y: [20 + i * 55, -20 + i * 48, 30 + i * 52],
                  rotate: [0, 180, 360],
                  opacity: [0, 0.75, 0]
                }}
                transition={{ duration: 5 + i * 0.9, repeat: Infinity, delay: i * 0.7, ease: 'linear' }}
                className="absolute w-14 h-4 rounded-full bg-gradient-to-r from-black via-slate-900 to-amber-500/60 blur-[1px]"
              />
            ))}
          </div>
        )}
        {/* Dramatic Combo Cut-In Banner */}
        <AnimatePresence>
          {comboSplash && (
            <motion.div
              key={comboSplash.id}
              initial={{ opacity: 0, scale: 0.55, y: 20 }}
              animate={{ opacity: 1, scale: 1.08, y: 0 }}
              exit={{ opacity: 0, scale: 1.3, y: -25 }}
              transition={{ duration: 0.32 }}
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-40 flex justify-center pointer-events-none"
            >
              <div className="px-7 py-2.5 rounded-full bg-gradient-to-r from-[#a63d2d] via-[#d97706] to-[#a63d2d] border-2 border-amber-200 shadow-[0_0_35px_rgba(251,191,36,0.9)] text-xl sm:text-2xl font-extrabold text-white tracking-wide" style={{ fontFamily: "'Charm', cursive" }}>
                {comboSplash.label}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Smooth Turn Timer Bar */}
        {phase === 'playing' && (
          <div className="w-full h-1.5 rounded-full bg-black/35 overflow-hidden">
            <motion.div
              animate={{ width: `${(turnSecondsLeft / TURN_SECONDS) * 100}%` }}
              transition={{ duration: 0.85, ease: 'linear' }}
              className={`h-full ${turnSecondsLeft <= 5 ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-300 to-emerald-400'}`}
            />
          </div>
        )}
        {/* Opponent Seat: Avatar + Frame + Hidden Card Fan NEXT to Avatar + Prank Hit Overlay! */}
        <div className="flex flex-wrap items-center justify-center gap-3 bg-black/25 rounded-2xl px-4 py-3 border border-white/10">
          <div className="relative">
            <AvatarWithFrame src={opponentPlayer.avatar} alt={opponentPlayer.displayName} frameId={opponentPlayer.equippedFrame} size={56} />
            <PrankHitOverlay prank={opponentPrank} />
          </div>
          <div>
            <div className="text-xs font-bold text-[#f4e4bc]">{opponentPlayer.displayName}</div>
            <div className="text-[10px] text-white/70">
              {phase === 'ended' && mode === 'xidach' ? evalBlackjack(botHand).label : 'Bài úp kín (không thể xem trộm)'}
            </div>
          </div>
          {phase === 'ended' || mode === 'xito' ? (
            <div className="flex flex-wrap gap-1 ml-2">
              {botHand.map((c, idx) => (
                <XianxiaCard key={c.id} card={c} hidden={!(phase === 'ended' || (mode === 'xito' && idx < pokerRound + 1))} small cardSkinId={activeCardSkinId} />
              ))}
              {playScope === 'online' && phase !== 'ended' && Array.from({ length: Math.max(0, onlineOpponentCardCount - botHand.length) }, (_, index) => (
                <XianxiaCard key={`online-hidden-${index}`} hidden small cardSkinId={activeCardSkinId} />
              ))}
            </div>
          ) : (
            <HiddenCardFan count={playScope === 'online' ? onlineOpponentCardCount : botHand.length} cardSkinId={activeCardSkinId} />
          )}
        </div>

        {/* RIFFLE SHUFFLE (XỈA BÀI) & DEALING (CHIA BÀI) OVERLAY */}
        <AnimatePresence>
          {shufflingStage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4 pointer-events-none"
            >
              {shufflingStage === 'riffle' ? (
                <div className="relative w-44 h-28 flex items-center justify-center">
                  {/* Left Deck Half Riffle */}
                  {[0, 1, 2, 3].map((i) => (
                    <motion.div
                      key={`L${i}`}
                      animate={{
                        x: [-52, -8, -48, 0],
                        y: [0, -10 - i * 3, 0, -i * 1.5],
                        rotate: [-14, -4, -12, 0]
                      }}
                      transition={{ duration: 0.72, delay: i * 0.04, ease: 'easeInOut' }}
                      className="absolute"
                    >
                      <XianxiaCard hidden small cardSkinId={activeCardSkinId} />
                    </motion.div>
                  ))}
                  {/* Right Deck Half Riffle */}
                  {[0, 1, 2, 3].map((i) => (
                    <motion.div
                      key={`R${i}`}
                      animate={{
                        x: [52, 8, 48, 0],
                        y: [0, -10 - i * 3, 0, -i * 1.5],
                        rotate: [14, 4, 12, 0]
                      }}
                      transition={{ duration: 0.72, delay: i * 0.04 + 0.02, ease: 'easeInOut' }}
                      className="absolute"
                    >
                      <XianxiaCard hidden small cardSkinId={activeCardSkinId} />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="relative w-44 h-36 flex items-center justify-center">
                  <XianxiaCard hidden small cardSkinId={activeCardSkinId} />
                  {/* Cards flying rapidly up to Opponent and down to Player! */}
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <motion.div
                      key={`deal_${i}`}
                      initial={{ x: 0, y: 0, scale: 0.9, opacity: 1, rotate: 0 }}
                      animate={{
                        x: (i % 2 === 0 ? -1 : 1) * (24 + i * 10),
                        y: i % 2 === 0 ? 150 : -150,
                        scale: 0.75,
                        opacity: 0,
                        rotate: i % 2 === 0 ? 18 : -18
                      }}
                      transition={{ duration: 0.42, delay: i * 0.07, ease: 'easeOut' }}
                      className="absolute"
                    >
                      <XianxiaCard hidden small cardSkinId={activeCardSkinId} />
                    </motion.div>
                  ))}
                </div>
              )}
              <div className="px-5 py-1.5 rounded-full bg-[#1a4d4c]/95 border border-amber-300 text-amber-200 text-xs font-extrabold tracking-wide shadow-lg">
                {shufflingStage === 'riffle' ? '🃏 Đang Xỉa Bài (Riffle Shuffle)...' : '⚡ Đang Chia Bài Cho Các Đạo Hữu...'}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center Table with Golden Shockwave Ring + Throw Streak on Card Slam */}
        <div className="min-h-[135px] rounded-2xl bg-black/25 border border-[#c4933b]/35 p-4 flex flex-col items-center justify-center gap-2 relative overflow-hidden">
          {playBurstId > 0 && (
            <>
              <motion.div
                key={`ring_${playBurstId}`}
                initial={{ scale: 0.25, opacity: 0.95 }}
                animate={{ scale: 2.5, opacity: 0 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="absolute w-32 h-32 rounded-full border-4 border-amber-300/85 shadow-[0_0_25px_rgba(251,191,36,0.85)] pointer-events-none"
              />
              <motion.div
                key={`streak_${playBurstId}`}
                initial={{ y: lastPlayFrom === 'player' ? 90 : -90, opacity: 0.95, scaleY: 1.5 }}
                animate={{ y: 0, opacity: 0, scaleY: 0.4 }}
                transition={{ duration: 0.36, ease: 'easeOut' }}
                className="absolute w-16 h-24 rounded-full bg-gradient-to-t from-amber-400/75 via-yellow-200/50 to-transparent blur-md pointer-events-none"
              />
            </>
          )}
          <div className="text-xs text-amber-200 font-semibold text-center relative z-10">{statusMsg}</div>
          {(mode === 'tlmn' || mode === 'tlmb' || mode === 'samloc') && (
            <div className="flex flex-wrap justify-center gap-1.5 mt-1 relative z-10">
              <AnimatePresence mode="popLayout">
                {tableCards.length > 0 ? (
                  tableCards.map((c, idx) => <XianxiaCard key={c.id} card={c} small cardSkinId={activeCardSkinId} dealIndex={idx} slamFrom={lastPlayFrom} />)
                ) : (
                  <span className="text-xs text-white/55 italic">Bàn trống — Bạn được đánh bất kỳ bộ bài hợp lệ nào</span>
                )}
              </AnimatePresence>
            </div>
          )}
          {mode === 'phom' && (
            <div className="flex items-center gap-5 mt-1">
              <div className="text-center">
                <div className="text-[10px] text-amber-200 mb-1">Nọc ({deck.length} lá)</div>
                <XianxiaCard hidden small cardSkinId={activeCardSkinId} />
              </div>
              <div className="text-center">
                <div className="text-[10px] text-amber-200 mb-1">Bài Rác Đối Thủ</div>
                {phomDiscard.length > 0 ? <XianxiaCard card={phomDiscard[phomDiscard.length - 1]} small /> : <div className="w-11 h-16 rounded-lg border border-dashed border-white/30 flex items-center justify-center text-[10px]">Trống</div>}
              </div>
            </div>
          )}
          {resultBanner && (
            <div className={`mt-2 px-4 py-2 rounded-xl text-xs font-bold border ${resultBanner.win ? 'bg-emerald-600/35 border-emerald-400 text-emerald-100' : 'bg-rose-600/35 border-rose-400 text-rose-100'}`}>
              {resultBanner.text}
            </div>
          )}
        </div>

        {/* My Seat: Avatar + Frame + My 52-Card Ink-Wash Hand */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AvatarWithFrame src={user?.avatar} alt={user?.displayName} frameId={user?.equippedFrame} size={48} />
              <div>
                <div className="text-xs font-bold text-[#f4e4bc]">
                  {user?.displayName || 'Đạo Hữu'} ({playerHand.length} lá)
                </div>
                <div className="text-[11px] text-amber-200/90">
                  {mode === 'xidach' ? evalBlackjack(playerHand).label : mode === 'phom' && phomEval ? `${phomEval.melds.length} Phỏm • Rác: ${phomEval.deadScore}đ` : mode === 'xito' ? evalPokerHand(playerHand).name : 'Chỉ mình bạn thấy mặt bài'}
                </div>
              </div>
            </div>
            {mode === 'maubinh' && playerHand.length === 13 && (
              <span className="text-[11px] text-amber-200">
                Chi 1: {evalPokerHand(playerHand.slice(0, 5)).name} • Chi 2: {evalPokerHand(playerHand.slice(5, 10)).name} • Chi 3: {evalPokerHand(playerHand.slice(10, 13)).name}
              </span>
            )}
          </div>

          {mode === 'maubinh' ? (
            <div className="space-y-2">
              {[
                { label: 'Chi Đầu (5 lá)', slice: playerHand.slice(0, 5) },
                { label: 'Chi Giữa (5 lá)', slice: playerHand.slice(5, 10) },
                { label: 'Chi Cuối (3 lá)', slice: playerHand.slice(10, 13) }
              ].map((row) => (
                <div key={row.label} className="flex flex-wrap items-center gap-2 bg-black/20 rounded-xl p-2">
                  <span className="text-[10px] font-bold text-amber-200 w-28 shrink-0">{row.label}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {row.slice.map((c) => <XianxiaCard key={c.id} card={c} small selected={selectedIds.includes(c.id)} onClick={() => toggleSelect(c.id)} />)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 pt-3">
              <AnimatePresence mode="popLayout">
                {playerHand.map((c, idx) => {
                  const inPhom = mode === 'phom' && phomEval?.melds.some((m) => m.cards.some((mc) => mc.id === c.id));
                  return <XianxiaCard key={c.id} card={c} dealIndex={idx} selected={selectedIds.includes(c.id)} highlight={inPhom} onClick={() => toggleSelect(c.id)} cardSkinId={activeCardSkinId} />;
                })}
              </AnimatePresence>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            {phase === 'ended' ? (
              <button onClick={playScope === 'online' ? startOnlineRematch : () => startMatch(mode)} disabled={settling || linhThach < stake} className="px-6 py-2.5 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer">
                <RotateCcw className="w-4 h-4" /> Chia Ván Mới ({stake} LT)
              </button>
            ) : (
              <>
                {(mode === 'tlmn' || mode === 'tlmb' || mode === 'samloc') && (
                  <>
                    <button onClick={handlePlayTL} disabled={turn !== 'player' || selectedIds.length === 0} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">⚔️ Đánh Bài ({selectedIds.length})</button>
                    <button onClick={handlePassTL} disabled={turn !== 'player' || !tableCombo} className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">Bỏ Lượt</button>
                    {mode === 'samloc' && !samDeclared && playerHand.length === 10 && !tableCombo && (
                      <button onClick={handleDeclareSam} className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#1f2e3a] text-xs font-extrabold cursor-pointer">⚡ Báo Sâm (x3)</button>
                    )}
                  </>
                )}
                {mode === 'phom' && (
                  <>
                    <button onClick={handlePhomDraw} disabled={phomDrawn} className="px-4 py-2.5 rounded-xl bg-sky-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">📥 Bốc Nọc</button>
                    <button onClick={handlePhomEat} disabled={phomDrawn || !phomDiscard.length} className="px-4 py-2.5 rounded-xl bg-amber-500 disabled:opacity-40 text-[#1f2e3a] text-xs font-bold cursor-pointer">🔥 Ăn Bài</button>
                    <button onClick={handlePhomDiscard} disabled={!phomDrawn || selectedIds.length !== 1} className="px-5 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">📤 Đánh Rác</button>
                  </>
                )}
                {mode === 'maubinh' && (
                  <>
                    <button onClick={autoArrangeMauBinh} className="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer">✨ Xếp Nhanh</button>
                    <button onClick={compareMauBinh} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">⚔️ So Bài 3 Chi</button>
                  </>
                )}
                {mode === 'xidach' && (
                  <>
                    <button onClick={handleHitBJ} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">🃏 Rút Bài</button>
                    <button onClick={handleStandBJ} className="px-5 py-2.5 rounded-xl bg-amber-500 text-[#1f2e3a] text-xs font-bold cursor-pointer">✋ Dằn Bài</button>
                  </>
                )}
                {mode === 'lieng' && (
                  <>
                    <button onClick={() => handleLiengAction('call')} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">✅ {liengSub === 'lieng' ? 'Theo & Lật' : 'So Điểm'}</button>
                    {liengSub === 'lieng' && <button onClick={() => handleLiengAction('raise')} className="px-5 py-2.5 rounded-xl bg-amber-500 text-[#1f2e3a] text-xs font-bold cursor-pointer">🔥 Tố x2 ({stake * 2} LT)</button>}
                    <button onClick={() => handleLiengAction('fold')} className="px-4 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-bold cursor-pointer">🏳️ Úp Bỏ</button>
                  </>
                )}
                {mode === 'xito' && (
                  <>
                    <button onClick={() => handleXiToAction('call')} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">✅ Theo (V{pokerRound}/3)</button>
                    <button onClick={() => handleXiToAction('raise')} className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#1f2e3a] text-xs font-bold cursor-pointer">🔥 Tố (+{stake})</button>
                    <button onClick={() => handleXiToAction('allin')} className="px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer">⚡ Tất Tay</button>
                    <button onClick={() => handleXiToAction('fold')} className="px-4 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-bold cursor-pointer">🏳️ Úp Bỏ</button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Prank Throw Bar + Live Table Chat Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-white/15">
          <div className="lg:col-span-7 flex items-center">
            <PrankPickerBar
              onThrow={handleThrowCardPrank}
              targetLabel={opponentPlayer.displayName}
              dark={true}
            />
          </div>
          <div className="lg:col-span-5 rounded-2xl bg-black/35 border border-white/15 p-2.5 flex flex-col gap-1.5">
            <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] pr-1">
              {(activeRoom?.messages?.length ? activeRoom.messages : tableMessages).slice(-8).map((m) => (
                <div key={m.id} className="leading-snug">
                  <strong className="text-amber-300">{m.sender}:</strong> <span className="text-white/90">{m.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendTableChat} className="flex gap-1.5">
              <input
                value={tableChatInput}
                onChange={(e) => setTableChatInput(e.target.value)}
                placeholder="Chat trêu đối thủ ngay trên bàn..."
                className="flex-1 px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/20 text-xs text-white placeholder-white/50 outline-none"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1f2e3a] font-bold cursor-pointer">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
