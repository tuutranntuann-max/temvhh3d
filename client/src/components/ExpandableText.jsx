import React, { useState } from 'react';

export default function ExpandableText({ text = '', maxLength = 150, className = '' }) {
  const [expanded, setExpanded] = useState(false);
  const str = String(text || '').trim();
  if (!str) return null;
  const isLong = str.length > maxLength;

  return (
    <div className={className}>
      <p className="whitespace-pre-line leading-relaxed">
        {expanded || !isLong ? str : `${str.slice(0, maxLength)}...`}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer underline underline-offset-2"
        >
          {expanded ? 'Rút gọn ▲' : 'Xem thêm ▼'}
        </button>
      )}
    </div>
  );
}
