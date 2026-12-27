import React from 'react';

// Custom ink-wash SVG icon library styled directly after Image 1 (clean monochrome ink brush strokes)
export function InkIcon({ name, className = 'w-6 h-6', stroke = 'currentColor' }) {
  switch (name) {
    case 'nhan_vat':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M24 9c-4.5 0-8 3.5-8 8 0 3.2 1.8 6 4.5 7.2L14 39h20l-6.5-14.8C30.2 23 32 20.2 32 17c0-4.5-3.5-8-8-8z" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 14c2-4 5-6 9-6 2 0 4 .5 5.5 1.5C32 10 35 12 36 16c-1-1-3-1.8-4.5-1.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 30c2.5 1.8 5.5 1.8 8 0" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'tong_mon':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M6 19c6-2 12-5 18-9 6 4 12 7 18 9" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 21h28M12 21v15M20 21v15M28 21v15M36 21v15M8 38h32" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M20 29h8" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'son_phong':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M6 36L16 16l7 11 5-9 14 18H6z" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" fill="currentColor" fillOpacity="0.16" />
          <path d="M14 23c2.5 1 4-1 6 0M25 26c3-1 5 1 8 0" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="34" cy="12" r="3" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'tu_luyen':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <circle cx="24" cy="13" r="4" stroke={stroke} strokeWidth="2.3" />
          <path d="M16 26c0-4.5 3.5-8 8-8s8 3.5 8 8" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10 35c4-3 9-4 14-4s10 1 14 4c-3 3-8 4-14 4s-11-1-14-4z" stroke={stroke} strokeWidth="2.3" strokeLinejoin="round" fill="currentColor" fillOpacity="0.14" />
          <path d="M16 32c2.5-1.5 5-2 8-2s5.5.5 8 2" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'dao_chieu':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M11 11c5 0 9 1.5 13 4.5 4-3 8-4.5 13-4.5v25c-5 0-9 1.5-13 4.5-4-3-8-4.5-13-4.5V11z" stroke={stroke} strokeWidth="2.3" strokeLinejoin="round" fill="currentColor" fillOpacity="0.1" />
          <path d="M24 15.5V40.5" stroke={stroke} strokeWidth="2" />
          <path d="M16 20h5M16 25h5M27 20h5M27 25h5" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'dan_duoc':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M14 23c0-3 4.5-5 10-5s10 2 10 5v6c0 5.5-4.5 9-10 9s-10-3.5-10-9v-6z" stroke={stroke} strokeWidth="2.4" fill="currentColor" fillOpacity="0.14" />
          <path d="M11 24l3 2M37 24l-3 2M18 38l-2 4M30 38l2 4M20 14c1-3 3-5 4-6 1 1 3 3 4 6" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'shop':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M8 18l4-8h24l4 8" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 18h28v19H10z" stroke={stroke} strokeWidth="2.3" strokeLinejoin="round" fill="currentColor" fillOpacity="0.12" />
          <path d="M20 37V27h8v10M8 18c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'hanh_trang':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M18 14c1.5-3 3-4.5 6-4.5s4.5 1.5 6 4.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 16h18l-2 4c5.5 3.5 7 9.5 6 15-.8 4-5.5 6-13 6s-12.2-2-13-6c-1-5.5.5-11.5 6-15l-2-4z" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" fill="currentColor" fillOpacity="0.16" />
          <path d="M16 19.5c4 1.5 12 1.5 16 0" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M24 21v7" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'pk_dai':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M11 37L34 14l4-4-4 4-6 1M37 37L14 14l-4-4" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 31l7 7M38 31l-7 7" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'lich_luyen':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M12 36L35 13l4-4-4 1-23 23z" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" fill="currentColor" fillOpacity="0.14" />
          <path d="M11 29l8 8M8 40l4-4" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 11c5 1 8 4 9 9" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeDasharray="3 3" />
        </svg>
      );
    case 'tay_tuy':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <circle cx="24" cy="24" r="14" stroke={stroke} strokeWidth="2.4" fill="currentColor" fillOpacity="0.1" />
          <path d="M24 10c7 3 10 10 4 14s-9 4-4 14" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="17" r="2.2" fill={stroke} />
          <circle cx="24" cy="31" r="2.2" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'do_luc':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className}>
          <path d="M10 12h28v24H10z" stroke={stroke} strokeWidth="2.3" rx="3" fill="currentColor" fillOpacity="0.1" />
          <path d="M16 12v24M22 19h10M22 24h10M22 29h7" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'stat_str':
      return <svg viewBox="0 0 24 24" fill="none" className={className}><path d="M4 20L19 5l1-1-1 1-4 1M5 15l4 4" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case 'stat_def':
      return <svg viewBox="0 0 24 24" fill="none" className={className}><path d="M12 3l8 3.5V12c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6.5L12 3z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" /></svg>;
    case 'stat_hp':
      return <svg viewBox="0 0 24 24" fill="none" className={className}><path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" /></svg>;
    case 'stat_agi':
      return <svg viewBox="0 0 24 24" fill="none" className={className}><path d="M4 12h12a3 3 0 1 0-3-3M4 16h9a2.5 2.5 0 1 1-2.5 2.5M4 8h6" stroke={stroke} strokeWidth="2" strokeLinecap="round" /></svg>;
    case 'stat_spi':
      return <svg viewBox="0 0 24 24" fill="none" className={className}><circle cx="12" cy="12" r="7" stroke={stroke} strokeWidth="2" /><circle cx="12" cy="12" r="2.2" fill={stroke} /></svg>;
    case 'stat_luck':
      return <svg viewBox="0 0 24 24" fill="none" className={className}><path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" /></svg>;
    default:
      return <svg viewBox="0 0 24 24" fill="none" className={className}><circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth="2" /></svg>;
  }
}
