import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Sparkles, Coins, RotateCcw, Trophy, Shield, Flame, Layers } from 'lucide-react';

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

const STAKES = [10, 50, 100, 500, 1000];

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const r of RANKS) {
      deck.push({
        id: `${r.label}_${suit.id}`,
        rank: r.label,
        val: r.val, // Tiến lên / Sâm value (3..A, 2=15)
        pokerVal: r.poker, // 2..14(A)
        bjVal: r.bj,
        baCayVal: r.baCay,
        suit: suit.id,
        symbol: suit.symbol,
        color: suit.color,
        suitOrder: suit.order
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

// Evaluate 5-card or 3-card Poker / Mậu Binh hand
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

  let rank = 0;
  let name = 'Mậu Thầu';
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

// Evaluate 3-card Liêng / Ba Cây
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

// Evaluate Xì Dách (Blackjack)
function evalBlackjack(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') { aces++; total += 11; }
    else total += c.bjVal;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  const isXiBang = cards.length === 2 && cards.every((c) => c.rank === 'A');
  const isXiDach = cards.length === 2 && total === 21 && !isXiBang;
  const isNguLinh = cards.length === 5 && total <= 21;
  const label = isXiBang ? 'XÌ BÀNG!' : isXiDach ? 'XÌ DÁCH!' : isNguLinh ? 'NGŨ LINH!' : total > 21 ? `QUẮC (${total})` : `${total} Điểm`;
  const rank = isXiBang ? 100 : isXiDach ? 95 : isNguLinh ? 90 : total > 21 ? -1 : total;
  return { total, rank, label, busted: total > 21 };
}

// Evaluate Tiến Lên / Sâm Lốc combo
function analyzeCombo(cards, isSam = false) {
  const s = sortTL(cards);
  const n = s.length;
  if (n === 0) return null;
  const top = s[n - 1];
  if (n === 1) return { type: 'single', len: 1, high: top.val, highSuit: top.suitOrder, cards: s, label: `Lẻ ${top.rank}${top.symbol}` };
  if (n === 2 && s[0].val === s[1].val) return { type: 'pair', len: 2, high: top.val, highSuit: top.suitOrder, cards: s, label: `Đôi ${top.rank}` };
  if (n === 3 && s[0].val === s[2].val) return { type: 'triple', len: 3, high: top.val, highSuit: top.suitOrder, cards: s, label: `Sám ${top.rank}` };
  if (n === 4 && s[0].val === s[3].val) return { type: 'quad', len: 4, high: top.val, highSuit: top.suitOrder, cards: s, label: `Tứ Quý ${top.rank}` };
  // Straight (>=3, no 2 unless Sam A-2-3)
  if (n >= 3 && s.every((c) => c.val < 15)) {
    let ok = true;
    for (let i = 1; i < n; i++) {
      if (s[i].val !== s[i - 1].val + 1) { ok = false; break; }
    }
    if (ok) return { type: 'straight', len: n, high: top.val, highSuit: top.suitOrder, cards: s, label: `Sảnh ${n} lá` };
  }
  // 3+ consecutive pairs (Đôi thông)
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

  // Chặt Heo (2)
  if (prev.type === 'single' && prev.high === 15) {
    if (next.type === 'quad' || (next.type === 'consec_pairs' && next.len >= 3)) return true;
  }
  if (prev.type === 'pair' && prev.high === 15) {
    if (next.type === 'quad' || (next.type === 'consec_pairs' && next.len >= 4)) return true;
  }
  if (next.type !== prev.type || next.len !== prev.len) return false;

  if (strictNorth) {
    // Miền Bắc: đồng chất với lá lẻ, đồng màu với đôi, đồng chất toàn bộ với sảnh
    if (next.type === 'single' && next.cards[0].suit !== prev.cards[0].suit) return false;
    if (next.type === 'pair') {
      const sameColor = (c) => (c.suit === 'hearts' || c.suit === 'diamonds' ? 'red' : 'black');
      if (sameColor(next.cards[0]) !== sameColor(prev.cards[0])) return false;
    }
    if (next.type === 'straight') {
      if (!next.cards.every((c) => c.suit === prev.cards[0].suit)) return false;
    }
    return next.high > prev.high;
  }

  if (ignoreSuit) return next.high > prev.high;
  return next.high > prev.high || (next.high === prev.high && next.highSuit > prev.highSuit);
}

// Detect Phỏm melds & deadwood score
function evaluatePhomHand(cards) {
  const byVal = {};
  cards.forEach((c) => { (byVal[c.pokerVal] = byVal[c.pokerVal] || []).push(c); });
  const used = new Set();
  const melds = [];
  // 1. Sáp (3-4 same rank)
  Object.values(byVal).forEach((grp) => {
    if (grp.length >= 3) {
      melds.push({ type: 'Sáp', cards: grp });
      grp.forEach((c) => used.add(c.id));
    }
  });
  // 2. Sảnh đồng chất (>=3)
  SUITS.forEach((su) => {
    const suited = cards.filter((c) => c.suit === su.id && !used.has(c.id)).sort((a, b) => a.pokerVal - b.pokerVal);
    let run = [];
    for (let i = 0; i < suited.length; i++) {
      if (run.length === 0 || suited[i].pokerVal === run[run.length - 1].pokerVal + 1) {
        run.push(suited[i]);
      } else {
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

// ==================== CUSTOM XIANXIA PLAYING CARD COMPONENT ====================
function XianxiaCard({ card, selected, hidden, small, onClick, highlight }) {
  if (hidden) {
    return (
      <div
        className={`${small ? 'w-11 h-16' : 'w-14 h-20 sm:w-16 sm:h-24'} rounded-xl border-2 border-[#c4933b] bg-gradient-to-br from-[#133838] via-[#1a4d4c] to-[#0d2224] shadow-md flex items-center justify-center relative overflow-hidden select-none shrink-0`}
      >
        <div className="absolute inset-1 rounded-lg border border-[#c4933b]/50 pointer-events-none" />
        <span className="text-[#f4e4bc] text-lg font-bold opacity-85" style={{ fontFamily: "'Charm', cursive" }}>仙</span>
      </div>
    );
  }
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -5 }}
      animate={{ y: selected ? -14 : 0 }}
      className={`${small ? 'w-11 h-16 text-xs' : 'w-14 h-20 sm:w-16 sm:h-24 text-sm'} rounded-xl border-2 bg-[#fcfaf4] shadow-md flex flex-col justify-between p-1.5 relative select-none cursor-pointer transition shrink-0 ${
        selected
          ? 'border-[#d97706] ring-2 ring-[#f59e0b]/70 shadow-amber-500/30'
          : highlight
          ? 'border-[#10b981] ring-2 ring-[#10b981]/50'
          : 'border-[#c8bfa8] hover:border-[#1a4d4c]'
      }`}
      style={{ color: isRed ? '#b91c1c' : '#1e293b' }}
    >
      <div className="flex flex-col items-start leading-none font-extrabold">
        <span>{card.rank}</span>
        <span className="text-[11px]">{card.symbol}</span>
      </div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className={`${small ? 'text-xl' : 'text-2xl sm:text-3xl'} opacity-85`}>{card.symbol}</span>
      </div>
      <div className="flex flex-col items-end leading-none font-extrabold rotate-180">
        <span>{card.rank}</span>
        <span className="text-[11px]">{card.symbol}</span>
      </div>
    </motion.button>
  );
}

// ==================== MAIN COMPONENT ====================
export default function TuTienCardGame({ user, onSettle, onExit }) {
  const [mode, setMode] = useState(null); // null = Lobby
  const [stake, setStake] = useState(50);
  const [liengSub, setLiengSub] = useState('lieng'); // 'lieng' | 'bacay'
  const [statusMsg, setStatusMsg] = useState('Chọn thể loại bài Tu Tiên & mức cược Linh Thạch để khai cục!');
  const [phase, setPhase] = useState('idle'); // 'idle' | 'playing' | 'ended'
  const [pot, setPot] = useState(0);
  const [deck, setDeck] = useState([]);
  const [playerHand, setPlayerHand] = useState([]);
  const [botHand, setBotHand] = useState([]);
  const [tableCards, setTableCards] = useState([]);
  const [tableCombo, setTableCombo] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [turn, setTurn] = useState('player');
  const [samDeclared, setSamDeclared] = useState(false);
  const [phomDrawn, setPhomDrawn] = useState(false);
  const [phomDiscard, setPhomDiscard] = useState([]);
  const [phomTurns, setPhomTurns] = useState(0);
  const [pokerRound, setPokerRound] = useState(1); // 1..3
  const [resultBanner, setResultBanner] = useState(null); // { win, delta, text }
  const [settling, setSettling] = useState(false);

  const linhThach = user?.items?.linhThach || 0;

  const settleLinhThach = async (delta, note) => {
    setSettling(true);
    try {
      await onSettle?.({ game: 'card', mode: CARD_MODES.find((m) => m.id === mode)?.name || mode, delta, note });
    } finally {
      setSettling(false);
    }
  };

  const endGame = async (win, delta, text) => {
    setPhase('ended');
    setResultBanner({ win, delta, text });
    setStatusMsg(text);
    if (delta !== 0) await settleLinhThach(delta, text);
  };

  const startMatch = async (selectedMode) => {
    if (linhThach < stake) {
      setStatusMsg(`Không đủ ${stake} Linh Thạch để vào bàn! Hiện có ${linhThach} Linh Thạch.`);
      return;
    }
    const m = selectedMode || mode;
    setMode(m);
    setResultBanner(null);
    setSelectedIds([]);
    setTableCards([]);
    setTableCombo(null);
    setSamDeclared(false);
    setPhomDrawn(false);
    setPhomDiscard([]);
    setPhomTurns(0);
    setPokerRound(1);

    const d = createDeck();
    setPot(stake * 2);

    if (m === 'tlmn' || m === 'tlmb') {
      setPlayerHand(sortTL(d.slice(0, 13)));
      setBotHand(sortTL(d.slice(13, 26)));
      setDeck(d.slice(26));
      setTurn('player');
      setPhase('playing');
      setStatusMsg(m === 'tlmn' ? 'Tiến Lên Miền Nam khai cục! Chọn lá bài và bấm Đánh Bài.' : 'Tiến Lên Miền Bắc khai cục! Lưu ý chặn bài phải đồng màu/đồng chất.');
    } else if (m === 'samloc') {
      setPlayerHand(sortTL(d.slice(0, 10)));
      setBotHand(sortTL(d.slice(10, 20)));
      setDeck(d.slice(20));
      setTurn('player');
      setPhase('playing');
      setStatusMsg('Sâm Lốc 10 lá! Bạn có thể bấm ⚡ Báo Sâm ngay lượt đầu để ăn x3 Linh Thạch!');
    } else if (m === 'phom') {
      setPlayerHand(sortPoker(d.slice(0, 10)));
      setBotHand(sortPoker(d.slice(10, 19)));
      setDeck(d.slice(19));
      setPhomDrawn(true); // 10 lá đầu đánh rác 1 lá trước
      setTurn('player');
      setPhase('playing');
      setStatusMsg('Phỏm (Tá Lả): Bạn cầm 10 lá, hãy chọn 1 lá rác để Đánh Ra!');
    } else if (m === 'maubinh') {
      setPlayerHand(sortPoker(d.slice(0, 13)));
      setBotHand(sortPoker(d.slice(13, 26)));
      setDeck(d.slice(26));
      setPhase('playing');
      setStatusMsg('Mậu Binh: Xếp 13 lá thành 3 chi (Chi Đầu 5 lá • Chi Giữa 5 lá • Chi Cuối 3 lá). Bấm 2 lá để đổi vị trí!');
    } else if (m === 'lieng') {
      setPlayerHand(sortPoker(d.slice(0, 3)));
      setBotHand(sortPoker(d.slice(3, 6)));
      setDeck(d.slice(6));
      setPhase('playing');
      setStatusMsg(liengSub === 'lieng' ? 'Liêng 3 lá: Chọn Theo, Tố Thêm (+Cược) hoặc Úp Bỏ!' : 'Ba Cây (Cào): Xem nút bài và bấm Lật Bài So Điểm!');
    } else if (m === 'xidach') {
      const p = d.slice(0, 2);
      const b = d.slice(2, 4);
      setPlayerHand(p);
      setBotHand(b);
      setDeck(d.slice(4));
      setPhase('playing');
      const pEv = evalBlackjack(p);
      if (pEv.rank >= 95) {
        await endGame(true, Math.round(stake * 1.5), `✨ ${pEv.label} Thắng tuyệt đối Nhà Cái (+${Math.round(stake * 1.5)} Linh Thạch)!`);
      } else {
        setStatusMsg(`Xì Dách: Bạn đang có ${pEv.label}. Chọn Rút Thêm Bài hoặc Dằn Bài để so với Nhà Cái!`);
      }
    } else if (m === 'xito') {
      setPlayerHand(sortPoker(d.slice(0, 5)));
      setBotHand(sortPoker(d.slice(5, 10)));
      setDeck(d.slice(10));
      setPhase('playing');
      setStatusMsg('Xì Tố 5 lá (Vòng 1/3): Đã mở 3 lá đầu, chọn Theo, Tố Thêm hoặc Tất Tay!');
    }
  };

  // ==================== TIẾN LÊN / SÂM LỐC LOGIC ====================
  const toggleSelect = (id) => {
    if (mode === 'maubinh') {
      if (selectedIds.length === 0) {
        setSelectedIds([id]);
      } else if (selectedIds[0] === id) {
        setSelectedIds([]);
      } else {
        // Swap two cards in playerHand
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

  const botPlayTL = (currentBotHand, prevCombo, currentMode, isSamDecl) => {
    // Find lowest valid beating combo from botHand
    const sorted = sortTL(currentBotHand);
    let chosen = null;

    if (!prevCombo) {
      // Lead with smallest single or pair
      if (sorted.length >= 2 && sorted[0].val === sorted[1].val) {
        chosen = analyzeCombo(sorted.slice(0, 2), currentMode === 'samloc');
      } else {
        chosen = analyzeCombo([sorted[0]], currentMode === 'samloc');
      }
    } else if (prevCombo.type === 'single') {
      for (const c of sorted) {
        const cand = analyzeCombo([c], currentMode === 'samloc');
        if (canBeatCombo(cand, prevCombo, currentMode)) { chosen = cand; break; }
      }
    } else if (prevCombo.type === 'pair') {
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i].val === sorted[i + 1].val) {
          const cand = analyzeCombo([sorted[i], sorted[i + 1]], currentMode === 'samloc');
          if (canBeatCombo(cand, prevCombo, currentMode)) { chosen = cand; break; }
        }
      }
    } else if (prevCombo.type === 'triple') {
      for (let i = 0; i < sorted.length - 2; i++) {
        if (sorted[i].val === sorted[i + 2].val) {
          const cand = analyzeCombo(sorted.slice(i, i + 3), currentMode === 'samloc');
          if (canBeatCombo(cand, prevCombo, currentMode)) { chosen = cand; break; }
        }
      }
    }

    if (!chosen) {
      setTableCombo(null);
      setTableCards([]);
      setTurn('player');
      setStatusMsg('🤖 Đạo Hữu AI bỏ lượt! Bạn giành lại vòng đánh tự do.');
      return;
    }

    const usedIds = new Set(chosen.cards.map((c) => c.id));
    const nextBot = sorted.filter((c) => !usedIds.has(c.id));
    setBotHand(nextBot);
    setTableCards(chosen.cards);
    setTableCombo(chosen);

    if (isSamDecl) {
      endGame(false, -stake * 3, `💀 AI chặn được nước Báo Sâm bằng ${chosen.label}! Đền Sâm -${stake * 3} Linh Thạch.`);
      return;
    }

    if (nextBot.length === 0) {
      endGame(false, -stake, `💀 Đạo Hữu AI đã hết bài trước! Bạn thua -${stake} Linh Thạch.`);
      return;
    }
    setTurn('player');
    setStatusMsg(`🤖 Đạo Hữu AI đánh 【${chosen.label}】 (còn ${nextBot.length} lá). Tới lượt bạn!`);
  };

  const handlePlayTL = () => {
    if (turn !== 'player' || phase !== 'playing') return;
    const picked = playerHand.filter((c) => selectedIds.includes(c.id));
    const combo = analyzeCombo(picked, mode === 'samloc');
    if (!combo) {
      setStatusMsg('Bộ bài đã chọn không hợp lệ! (Hãy chọn Lẻ, Đôi, Sám, Sảnh, Tứ Quý hoặc Đôi Thông).');
      return;
    }
    if (!canBeatCombo(combo, tableCombo, mode)) {
      setStatusMsg(mode === 'tlmb' ? 'Chưa chặn được! (Tiến Lên Miền Bắc cần bài lớn hơn và ĐỒNG CHẤT/MÀU).' : 'Bộ bài chọn chưa đủ mạnh để chặn bàn hiện tại!');
      return;
    }
    const nextHand = playerHand.filter((c) => !selectedIds.includes(c.id));
    setPlayerHand(nextHand);
    setSelectedIds([]);
    setTableCards(combo.cards);
    setTableCombo(combo);

    if (nextHand.length === 0) {
      const reward = samDeclared ? stake * 3 : stake;
      endGame(true, reward, samDeclared ? `🏆 BÁO SÂM THÀNH CÔNG! Nhận +${reward} Linh Thạch!` : `🏆 Đạo hữu về nhất! Thắng +${reward} Linh Thạch!`);
      return;
    }

    setTurn('bot');
    setStatusMsg(`✨ Bạn đánh 【${combo.label}】. Đạo Hữu AI đang suy tính...`);
    setTimeout(() => botPlayTL(botHand, combo, mode, samDeclared), 650);
  };

  const handlePassTL = () => {
    if (turn !== 'player' || !tableCombo) return;
    setSelectedIds([]);
    setTableCombo(null);
    setTableCards([]);
    setTurn('bot');
    setStatusMsg('Bạn bỏ lượt. Đạo Hữu AI được đánh vòng mới...');
    setTimeout(() => botPlayTL(botHand, null, mode, false), 650);
  };

  // ==================== PHỎM (TÁ LẢ) LOGIC ====================
  const phomEval = useMemo(() => (mode === 'phom' ? evaluatePhomHand(playerHand) : null), [mode, playerHand]);

  const handlePhomDraw = () => {
    if (phomDrawn || deck.length === 0 || phase !== 'playing') return;
    const [card, ...rest] = deck;
    setPlayerHand((prev) => sortPoker([...prev, card]));
    setDeck(rest);
    setPhomDrawn(true);
    setStatusMsg(`Đã bốc lá ${card.rank}${card.symbol} từ nọc. Chọn 1 lá rác để đánh ra!`);
  };

  const handlePhomEat = () => {
    if (phomDrawn || phomDiscard.length === 0 || phase !== 'playing') return;
    const top = phomDiscard[phomDiscard.length - 1];
    setPhomDiscard((prev) => prev.slice(0, -1));
    setPlayerHand((prev) => sortPoker([...prev, top]));
    setPhomDrawn(true);
    setStatusMsg(`🔥 Đã ĂN lá ${top.rank}${top.symbol} của đối thủ! Chọn 1 lá rác để đánh ra.`);
  };

  const handlePhomDiscard = () => {
    if (!phomDrawn || selectedIds.length !== 1) {
      setStatusMsg('Hãy chọn đúng 1 lá bài rác để đánh ra!');
      return;
    }
    const card = playerHand.find((c) => c.id === selectedIds[0]);
    const nextPlayer = playerHand.filter((c) => c.id !== selectedIds[0]);
    setPlayerHand(nextPlayer);
    setSelectedIds([]);
    setPhomDrawn(false);
    const nextTurns = phomTurns + 1;
    setPhomTurns(nextTurns);

    const pEv = evaluatePhomHand(nextPlayer);
    if (pEv.deadwood.length === 0) {
      endGame(true, stake * 2, `🌟 Ù TRÒN PHỎM! Toàn bộ bài đều thành Phỏm (+${stake * 2} Linh Thạch)!`);
      return;
    }

    // Bot turn: draw & discard highest deadwood
    let nextDeck = [...deck];
    let nextBot = [...botHand];
    if (nextDeck.length > 0) {
      nextBot.push(nextDeck.shift());
    }
    const bEv = evaluatePhomHand(nextBot);
    const dropCard = bEv.deadwood.length > 0 ? bEv.deadwood[bEv.deadwood.length - 1] : nextBot[nextBot.length - 1];
    nextBot = nextBot.filter((c) => c.id !== dropCard.id);
    setBotHand(nextBot);
    setDeck(nextDeck);
    setPhomDiscard((prev) => [...prev, dropCard]);

    if (nextTurns >= 4 || nextDeck.length === 0) {
      const finalP = evaluatePhomHand(nextPlayer);
      const finalB = evaluatePhomHand(nextBot);
      const pMom = finalP.melds.length === 0;
      const bMom = finalB.melds.length === 0;
      const win = (!pMom && bMom) || (pMom === bMom && finalP.deadScore <= finalB.deadScore);
      endGame(
        win,
        win ? stake : -stake,
        win
          ? `🏆 Hạ Phỏm thắng! Bạn: ${finalP.deadScore} điểm (${finalP.melds.length} phỏm) vs AI: ${finalB.deadScore} điểm (+${stake} Linh Thạch)!`
          : `💀 Hạ Phỏm thua! Bạn: ${finalP.deadScore} điểm vs AI: ${finalB.deadScore} điểm (-${stake} Linh Thạch).`
      );
      return;
    }
    setStatusMsg(`Lượt ${nextTurns}/4: AI vừa đánh lá ${dropCard.rank}${dropCard.symbol}. Bạn có thể Ăn bài hoặc Bốc Nọc!`);
  };

  // ==================== MẬU BINH LOGIC ====================
  const autoArrangeMauBinh = () => {
    const sorted = [...playerHand].sort((a, b) => b.pokerVal - a.pokerVal);
    // Group pairs/triples to front
    const counts = {};
    sorted.forEach((c) => { counts[c.pokerVal] = (counts[c.pokerVal] || 0) + 1; });
    const arranged = [...sorted].sort((a, b) => counts[b.pokerVal] - counts[a.pokerVal] || b.pokerVal - a.pokerVal);
    setPlayerHand(arranged);
    setSelectedIds([]);
    setStatusMsg('✨ Đã tự động xếp Mậu Binh tối ưu Chi Đầu → Chi Giữa → Chi Cuối!');
  };

  const compareMauBinh = () => {
    const p1 = evalPokerHand(playerHand.slice(0, 5));
    const p2 = evalPokerHand(playerHand.slice(5, 10));
    const p3 = evalPokerHand(playerHand.slice(10, 13));
    if (p1.score < p2.score || p2.score < p3.score) {
      endGame(false, -stake, `💀 BINH LỦNG! (Chi 1: ${p1.name} • Chi 2: ${p2.name} • Chi 3: ${p3.name}). Thua -${stake} Linh Thạch!`);
      return;
    }
    const botSorted = [...botHand].sort((a, b) => b.pokerVal - a.pokerVal);
    const b1 = evalPokerHand(botSorted.slice(0, 5));
    const b2 = evalPokerHand(botSorted.slice(5, 10));
    const b3 = evalPokerHand(botSorted.slice(10, 13));
    let wins = 0;
    if (p1.score >= b1.score) wins++;
    if (p2.score >= b2.score) wins++;
    if (p3.score >= b3.score) wins++;
    const netWin = wins >= 2;
    const mult = wins === 3 ? 2 : 1;
    const delta = netWin ? stake * mult : -stake;
    endGame(
      netWin,
      delta,
      `${netWin ? '🏆' : '💀'} So 3 Chi: Thắng ${wins}/3 chi! Bạn [${p1.name} / ${p2.name} / ${p3.name}] vs AI [${b1.name} / ${b2.name} / ${b3.name}] (${delta > 0 ? '+' : ''}${delta} Linh Thạch).`
    );
  };

  // ==================== XÌ DÁCH (BLACKJACK) LOGIC ====================
  const handleHitBJ = () => {
    if (phase !== 'playing' || deck.length === 0) return;
    const [card, ...rest] = deck;
    const next = [...playerHand, card];
    setPlayerHand(next);
    setDeck(rest);
    const ev = evalBlackjack(next);
    if (ev.busted) {
      endGame(false, -stake, `💥 QUẮC (${ev.total} điểm)! Bạn thua Nhà Cái -${stake} Linh Thạch.`);
    } else if (next.length === 5) {
      endGame(true, stake * 2, `🌟 NGŨ LINH (${ev.total} điểm)! Thắng đậm +${stake * 2} Linh Thạch!`);
    } else {
      setStatusMsg(`Rút được ${card.rank}${card.symbol} → Hiện có ${ev.label}. Rút tiếp hay Dằn bài?`);
    }
  };

  const handleStandBJ = () => {
    if (phase !== 'playing') return;
    let bHand = [...botHand];
    let rest = [...deck];
    while (evalBlackjack(bHand).total < 17 && bHand.length < 5 && rest.length > 0) {
      bHand.push(rest.shift());
    }
    setBotHand(bHand);
    setDeck(rest);
    const pEv = evalBlackjack(playerHand);
    const bEv = evalBlackjack(bHand);
    if (bEv.busted || pEv.rank > bEv.rank) {
      endGame(true, stake, `🏆 Thắng Nhà Cái! Bạn (${pEv.label}) vs Nhà Cái (${bEv.label}) → +${stake} Linh Thạch!`);
    } else if (pEv.rank === bEv.rank) {
      endGame(true, 0, `🤝 Hòa Nhà Cái (${pEv.label})! Hoàn lại tiền cược.`);
    } else {
      endGame(false, -stake, `💀 Thua Nhà Cái! Bạn (${pEv.label}) vs Nhà Cái (${bEv.label}) → -${stake} Linh Thạch.`);
    }
  };

  // ==================== LIÊNG / BA CÂY & XÌ TỐ LOGIC ====================
  const handleLiengAction = (action) => {
    if (phase !== 'playing') return;
    if (action === 'fold') {
      endGame(false, -Math.round(stake * 0.5), `Bạn Úp Bỏ ván bài (-${Math.round(stake * 0.5)} Linh Thạch).`);
      return;
    }
    const finalStake = action === 'raise' ? Math.min(linhThach, stake * 2) : stake;
    const pEv = evalThreeCards(playerHand, liengSub);
    const bEv = evalThreeCards(botHand, liengSub);
    const win = pEv.score >= bEv.score;
    endGame(
      win,
      win ? finalStake : -finalStake,
      `${win ? '🏆' : '💀'} Lật Bài: Bạn 【${pEv.name}】 vs AI 【${bEv.name}】 → ${win ? `+${finalStake}` : `-${finalStake}`} Linh Thạch!`
    );
  };

  const handleXiToAction = (action) => {
    if (phase !== 'playing') return;
    if (action === 'fold') {
      endGame(false, -Math.round(pot * 0.25), `Bạn Úp Bỏ Xì Tố (-${Math.round(pot * 0.25)} Linh Thạch).`);
      return;
    }
    let nextPot = pot;
    if (action === 'raise') nextPot += stake;
    if (action === 'allin') nextPot = Math.min(linhThach * 2, pot + stake * 3);
    setPot(nextPot);

    if (pokerRound < 3 && action !== 'allin') {
      setPokerRound((r) => r + 1);
      setStatusMsg(`Vòng ${pokerRound + 1}/3: Pot hiện tại ${nextPot} Linh Thạch! Tiếp tục Theo, Tố hoặc Tất Tay!`);
      return;
    }
    const pEv = evalPokerHand(playerHand);
    const bEv = evalPokerHand(botHand);
    const win = pEv.score >= bEv.score;
    const delta = Math.round(nextPot / 2);
    endGame(
      win,
      win ? delta : -delta,
      `${win ? '🏆' : '💀'} Xì Tố Showdown: Bạn 【${pEv.name}】 vs AI 【${bEv.name}】 → ${win ? `+${delta}` : `-${delta}`} Linh Thạch!`
    );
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
                🃏 Đánh Tú — Bài Tu Tiên (52 Lá)
              </h2>
              <p className="text-xs text-[#5e7180]">8 thể loại bài dân gian Việt Nam • Cược trực tiếp bằng Linh Thạch thật</p>
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-300" />
            Ngân Khố: {linhThach.toLocaleString('vi-VN')} Linh Thạch
          </div>
        </div>

        {/* Stake Picker */}
        <div className="bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#1f2e3a] uppercase tracking-wider">Mức Cược Linh Thạch / Ván:</span>
          <div className="flex flex-wrap gap-2">
            {STAKES.map((st) => (
              <button
                key={st}
                onClick={() => setStake(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  stake === st
                    ? 'bg-[#a63d2d] text-[#faf7f0] border-[#a63d2d] shadow'
                    : 'bg-[#f1ede2] text-[#1f2e3a] border-[#cfc4ab] hover:border-[#1a4d4c]'
                }`}
              >
                💎 {st.toLocaleString('vi-VN')} LT
              </button>
            ))}
          </div>
        </div>

        {/* 8 Modes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CARD_MODES.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-[#faf7f0]/95 border-2 border-[#cfc4ab] hover:border-[#1a4d4c] p-4 flex flex-col justify-between shadow-sm transition"
            >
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
                Vào Bàn ({stake} Linh Thạch)
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const currentModeMeta = CARD_MODES.find((m) => m.id === mode);

  // ==================== RENDER ACTIVE TABLE ====================
  return (
    <div className="space-y-3">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#faf7f0]/95 border border-[#cfc4ab] rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => { setMode(null); setPhase('idle'); }}
            className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Chọn Thể Loại
          </button>
          <div>
            <div className="font-bold text-sm text-[#1f2e3a]">{currentModeMeta?.name}</div>
            <div className="text-[11px] text-[#5e7180]">Cược: {stake} Linh Thạch • Pot: {pot} LT</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'lieng' && (
            <div className="flex rounded-xl overflow-hidden border border-[#cfc4ab] text-[11px] font-bold">
              <button onClick={() => setLiengSub('lieng')} className={`px-2.5 py-1 cursor-pointer ${liengSub === 'lieng' ? 'bg-[#1a4d4c] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>Liêng</button>
              <button onClick={() => setLiengSub('bacay')} className={`px-2.5 py-1 cursor-pointer ${liengSub === 'bacay' ? 'bg-[#1a4d4c] text-white' : 'bg-[#f1ede2] text-[#1f2e3a]'}`}>Ba Cây</button>
            </div>
          )}
          <span className="px-3 py-1 rounded-full bg-[#1a4d4c] text-[#f4e4bc] text-xs font-bold">
            💎 {linhThach.toLocaleString('vi-VN')} LT
          </span>
        </div>
      </div>

      {/* Felt Jade Table */}
      <div className="rounded-3xl border-4 border-[#6d4c2f] bg-gradient-to-b from-[#0f3d3e] via-[#134e4a] to-[#0a292a] p-4 sm:p-6 shadow-2xl text-[#faf7f0] space-y-5 relative overflow-hidden">
        {/* Opponent Area */}
        <div className="flex flex-col items-center gap-2">
          <div className="text-xs font-bold text-[#f4e4bc] flex items-center gap-2">
            <span>🤖 Đạo Hữu AI ({botHand.length} lá)</span>
            {mode === 'xidach' && phase === 'ended' && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200">{evalBlackjack(botHand).label}</span>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {botHand.map((c, idx) => {
              const showBot = phase === 'ended' || (mode === 'xito' && idx < pokerRound + 1);
              return <XianxiaCard key={c.id} card={c} hidden={!showBot} small />;
            })}
          </div>
        </div>

        {/* Center Table / Played Cards */}
        <div className="min-h-[120px] rounded-2xl bg-black/25 border border-[#c4933b]/35 p-4 flex flex-col items-center justify-center gap-2">
          <div className="text-xs text-amber-200 font-semibold text-center">{statusMsg}</div>

          {(mode === 'tlmn' || mode === 'tlmb' || mode === 'samloc') && (
            <div className="flex flex-wrap justify-center gap-1.5 mt-1">
              {tableCards.length > 0 ? (
                tableCards.map((c) => <XianxiaCard key={c.id} card={c} small />)
              ) : (
                <span className="text-xs text-white/50 italic">Bàn trống — Bạn được đi bất kỳ bộ bài hợp lệ nào</span>
              )}
            </div>
          )}

          {mode === 'phom' && (
            <div className="flex flex-wrap items-center justify-center gap-4 mt-1">
              <div className="text-center">
                <div className="text-[10px] text-amber-200 mb-1">Nọc ({deck.length} lá)</div>
                <XianxiaCard hidden small />
              </div>
              <div className="text-center">
                <div className="text-[10px] text-amber-200 mb-1">Bài Rác Đối Thủ</div>
                {phomDiscard.length > 0 ? (
                  <XianxiaCard card={phomDiscard[phomDiscard.length - 1]} small />
                ) : (
                  <div className="w-11 h-16 rounded-xl border border-dashed border-white/30 flex items-center justify-center text-[10px] text-white/40">Trống</div>
                )}
              </div>
            </div>
          )}

          {resultBanner && (
            <div className={`mt-2 px-4 py-2 rounded-xl text-xs font-bold border ${resultBanner.win ? 'bg-emerald-600/30 border-emerald-400 text-emerald-100' : 'bg-rose-600/30 border-rose-400 text-rose-100'}`}>
              {resultBanner.text}
            </div>
          )}
        </div>

        {/* Player Hand */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#f4e4bc]">
              🧘 {user?.displayName || 'Đạo Hữu'} ({playerHand.length} lá)
              {mode === 'xidach' && ` • ${evalBlackjack(playerHand).label}`}
              {mode === 'phom' && phomEval && ` • ${phomEval.melds.length} Phỏm • Rác: ${phomEval.deadScore}đ`}
              {mode === 'xito' && ` • ${evalPokerHand(playerHand).name}`}
            </span>
            {mode === 'maubinh' && playerHand.length === 13 && (
              <span className="text-[11px] text-amber-200">
                Chi 1: {evalPokerHand(playerHand.slice(0, 5)).name} • Chi 2: {evalPokerHand(playerHand.slice(5, 10)).name} • Chi 3: {evalPokerHand(playerHand.slice(10, 13)).name}
              </span>
            )}
          </div>

          {mode === 'maubinh' ? (
            <div className="space-y-2">
              {[
                { label: 'Chi Đầu (5 lá - Mạnh nhất)', slice: playerHand.slice(0, 5) },
                { label: 'Chi Giữa (5 lá - Trung bình)', slice: playerHand.slice(5, 10) },
                { label: 'Chi Cuối (3 lá)', slice: playerHand.slice(10, 13) }
              ].map((row) => (
                <div key={row.label} className="flex flex-wrap items-center gap-2 bg-black/20 rounded-xl p-2">
                  <span className="text-[10px] font-bold text-amber-200 w-36 shrink-0">{row.label}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {row.slice.map((c) => (
                      <XianxiaCard key={c.id} card={c} small selected={selectedIds.includes(c.id)} onClick={() => toggleSelect(c.id)} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 pt-3">
              {playerHand.map((c) => {
                const inPhom = mode === 'phom' && phomEval?.melds.some((m) => m.cards.some((mc) => mc.id === c.id));
                return (
                  <XianxiaCard
                    key={c.id}
                    card={c}
                    selected={selectedIds.includes(c.id)}
                    highlight={inPhom}
                    onClick={() => toggleSelect(c.id)}
                  />
                );
              })}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            {phase === 'ended' ? (
              <button
                onClick={() => startMatch(mode)}
                disabled={settling || linhThach < stake}
                className="px-6 py-2.5 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Chia Ván Mới ({stake} LT)
              </button>
            ) : (
              <>
                {(mode === 'tlmn' || mode === 'tlmb' || mode === 'samloc') && (
                  <>
                    <button onClick={handlePlayTL} disabled={turn !== 'player' || selectedIds.length === 0} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">
                      ⚔️ Đánh Bài ({selectedIds.length})
                    </button>
                    <button onClick={handlePassTL} disabled={turn !== 'player' || !tableCombo} className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">
                      Bỏ Lượt
                    </button>
                    {mode === 'samloc' && !samDeclared && playerHand.length === 10 && !tableCombo && (
                      <button
                        onClick={() => { setSamDeclared(true); setStatusMsg('⚡ BẠN ĐÃ BÁO SÂM! Hãy đánh hết bài không để AI chặn để thắng x3 Linh Thạch!'); }}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1f2e3a] text-xs font-extrabold cursor-pointer"
                      >
                        ⚡ Báo Sâm (x3)
                      </button>
                    )}
                  </>
                )}

                {mode === 'phom' && (
                  <>
                    <button onClick={handlePhomDraw} disabled={phomDrawn} className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">
                      📥 Bốc Nọc
                    </button>
                    <button onClick={handlePhomEat} disabled={phomDrawn || phomDiscard.length === 0} className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[#1f2e3a] text-xs font-bold cursor-pointer">
                      🔥 Ăn Bài Đối Thủ
                    </button>
                    <button onClick={handlePhomDiscard} disabled={!phomDrawn || selectedIds.length !== 1} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">
                      📤 Đánh Rác (1 lá)
                    </button>
                  </>
                )}

                {mode === 'maubinh' && (
                  <>
                    <button onClick={autoArrangeMauBinh} className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">
                      ✨ Xếp Nhanh Tự Động
                    </button>
                    <button onClick={compareMauBinh} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                      ⚔️ So Bài 3 Chi
                    </button>
                  </>
                )}

                {mode === 'xidach' && (
                  <>
                    <button onClick={handleHitBJ} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                      🃏 Rút Thêm Bài
                    </button>
                    <button onClick={handleStandBJ} className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1f2e3a] text-xs font-bold cursor-pointer">
                      ✋ Dằn Bài & So Điểm
                    </button>
                  </>
                )}

                {mode === 'lieng' && (
                  <>
                    <button onClick={() => handleLiengAction('call')} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                      ✅ {liengSub === 'lieng' ? 'Theo & Lật Bài' : 'Lật Bài So Nút'}
                    </button>
                    {liengSub === 'lieng' && (
                      <button onClick={() => handleLiengAction('raise')} className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1f2e3a] text-xs font-bold cursor-pointer">
                        🔥 Tố Gấp Đôi ({stake * 2} LT)
                      </button>
                    )}
                    <button onClick={() => handleLiengAction('fold')} className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer">
                      🏳️ Úp Bỏ
                    </button>
                  </>
                )}

                {mode === 'xito' && (
                  <>
                    <button onClick={() => handleXiToAction('call')} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                      ✅ Theo (Vòng {pokerRound}/3)
                    </button>
                    <button onClick={() => handleXiToAction('raise')} className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1f2e3a] text-xs font-bold cursor-pointer">
                      🔥 Tố Thêm (+{stake} LT)
                    </button>
                    <button onClick={() => handleXiToAction('allin')} className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer">
                      ⚡ Tất Tay
                    </button>
                    <button onClick={() => handleXiToAction('fold')} className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer">
                      🏳️ Úp Bỏ
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
