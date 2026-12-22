import React, { useId } from 'react';
import {
  BookMarked,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  Crown,
  Film,
  Flower2,
  Gift,
  Home,
  LayoutGrid,
  Library,
  List,
  MessageCircle,
  MessagesSquare,
  PenTool,
  Play,
  Search,
  Sparkles,
  Trophy,
  Wallet,
  Bell
} from 'lucide-react';

const ICONS = {
  author: { Icon: PenTool, colors: ['#ffda80', '#ff8b4e', '#e45472'] },
  novel: { Icon: BookOpen, colors: ['#ffd786', '#ec9b4d', '#a94b4a'] },
  bookshelf: { Icon: Library, colors: ['#ffe2a0', '#e7a14e', '#a66048'] },
  home: { Icon: Home, colors: ['#ffe7a7', '#efa653', '#db7655'] },
  catalog: { Icon: BookMarked, colors: ['#f8d78e', '#bd7957', '#76519b'] },
  comic: { Icon: BookOpen, colors: ['#f5c2ff', '#a879df', '#598bdd'] },
  genres: { Icon: LayoutGrid, colors: ['#c5f6e5', '#55c5b0', '#6e83d5'] },
  ranking: { Icon: Trophy, colors: ['#fff0a5', '#ffb52e', '#ed7e56'] },
  vip: { Icon: Crown, colors: ['#fff1a8', '#f4b52f', '#e87558'] },
  movies: { Icon: Film, colors: ['#d7eaff', '#839fc7', '#536985'] },
  cultivation: { Icon: Flower2, colors: ['#d9b8ff', '#a66de0', '#45c8bd'] },
  watch: { Icon: Play, colors: ['#b8eaff', '#ff9c66', '#e5639b'] },
  ai: { Icon: Bot, colors: ['#b8ffff', '#5bcce1', '#6a81e8'] },
  create: { Icon: PenTool, colors: ['#fff0ad', '#f2b947', '#bb7bd2'] },
  chapters: { Icon: List, colors: ['#ffe1b3', '#d2a16d', '#a97852'] },
  search: { Icon: Search, colors: ['#dff6ff', '#91bfd7', '#6384a3'] },
  notifications: { Icon: Bell, colors: ['#fff0a0', '#f6bc45', '#ef735f'] },
  rewards: { Icon: Gift, colors: ['#fff0a0', '#e7a82f', '#d2774f'] },
  messages: { Icon: MessageCircle, colors: ['#c1fff0', '#61c9cb', '#f2a764'] },
  chat: { Icon: MessagesSquare, colors: ['#c8edff', '#7da8e4', '#b47de3'] },
  wallet: { Icon: Wallet, colors: ['#fff1ad', '#f4ba3e', '#d88747'] },
  schedule: { Icon: Calendar, colors: ['#e1f3ff', '#82bee2', '#8179d8'] },
  completed: { Icon: CheckCircle2, colors: ['#c9ffe3', '#62ce9b', '#39978d'] },
  featured: { Icon: Sparkles, colors: ['#fff1ad', '#f3bd45', '#c57ada'] }
};

function Sparkle({ x, y, size, color }) {
  return (
    <path
      d={`M ${x} ${y - size} Q ${x + size * 0.13} ${y - size * 0.13} ${x + size} ${y} Q ${x + size * 0.13} ${y + size * 0.13} ${x} ${y + size} Q ${x - size * 0.13} ${y + size * 0.13} ${x - size} ${y} Q ${x - size * 0.13} ${y - size * 0.13} ${x} ${y - size}`}
      fill={color}
    />
  );
}

export default function IllustratedIcon({ name = 'featured', size = 56, className = '' }) {
  const reactId = useId().replace(/:/g, '');
  const entry = ICONS[name] || ICONS.featured;
  const [light, mid, deep] = entry.colors;
  const Icon = entry.Icon;
  const svgId = `sticker-${name}-${size}-${reactId}`;

  return (
    <span
      className={`illustrated-icon ${className}`}
      aria-hidden="true"
      style={{ width: size, height: size, '--sticker-light': light, '--sticker-mid': mid, '--sticker-deep': deep }}
    >
      <svg className="illustrated-icon__backdrop" viewBox="0 0 80 80" aria-hidden="true">
        <defs>
          <linearGradient id={`${svgId}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset=".52" stopColor={mid} />
            <stop offset="1" stopColor={deep} />
          </linearGradient>
          <radialGradient id={`${svgId}-glass`} cx=".3" cy=".2" r=".9">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
            <stop offset=".28" stopColor={light} stopOpacity=".92" />
            <stop offset="1" stopColor={deep} stopOpacity=".96" />
          </radialGradient>
          <filter id={`${svgId}-shadow`} x="-40%" y="-30%" width="180%" height="190%">
            <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor={deep} floodOpacity=".42" />
          </filter>
        </defs>
        <ellipse cx="40" cy="68" rx="23" ry="5" fill={deep} opacity=".18" />
        <path d="M17 53 Q40 64 63 53 L59 64 Q40 73 21 64Z" fill={`url(#${svgId}-rim)`} opacity=".9" />
        <path d="M23 56 Q40 63 57 56" fill="none" stroke="#fff7df" strokeOpacity=".8" strokeWidth="1.5" />
        <path
          d="M40 8 C56 8 68 20 68 36 C68 52 56 63 40 63 C24 63 12 52 12 36 C12 20 24 8 40 8Z"
          fill={`url(#${svgId}-glass)`}
          stroke={`url(#${svgId}-rim)`}
          strokeWidth="3"
          filter={`url(#${svgId}-shadow)`}
        />
        <path d="M22 30 C24 18 35 13 45 14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
        <path d="M20 39 C20 51 29 58 39 59" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
        <Sparkle x={64} y={17} size={4.5} color={light} />
        <Sparkle x={15} y={25} size={3} color="#fff4c8" />
        <circle cx="63" cy="47" r="2" fill="#fff" opacity=".9" />
        <circle cx="18" cy="48" r="1.5" fill={light} />
      </svg>
      <span className="illustrated-icon__art" aria-hidden="true">
        <Icon size={size * 0.47} strokeWidth={1.9} />
      </span>
      <span className="illustrated-icon__glint" aria-hidden="true" />
    </span>
  );
}
