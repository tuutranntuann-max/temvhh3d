import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { InkIcon } from './InkWashTabIcons';

export default function RealmCodexModal({ open, onClose, realms = [], currentRealmId = 0, currentSubrealm = 0 }) {
  const [stepFilter, setStepFilter] = useState('all');

  const steps = useMemo(() => {
    const map = new Map();
    realms.forEach((r) => {
      if (!map.has(r.step)) map.set(r.step, r.stepName);
    });
    return Array.from(map.entries());
  }, [realms]);

  const filtered = useMemo(() => {
    if (stepFilter === 'all') return realms;
    return realms.filter((r) => String(r.step) === String(stepFilter));
  }, [realms, stepFilter]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl overflow-hidden bg-[#f2ece0] border-2 border-[#c89b3c] shadow-2xl text-[#1f2e3a]"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#1c1610] via-[#2a2117] to-[#1c1610] border-b-2 border-[#c89b3c] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#f0e5cf] border border-[#c89b3c] flex items-center justify-center text-[#1f2e3a]">
              <InkIcon name="do_luc" className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#fde68a]" style={{ fontFamily: "'Charm', cursive" }}>
                Đại Đạo Đồ Lục • Cảnh Giới Tu Vi
              </h2>
              <p className="text-[11px] text-[#e7d8b5]">
                Lộ trình {realms.length} đại cảnh giới — mỗi cảnh giới gồm 4 giai đoạn (9 tầng × 4 = 36 tiểu tầng).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#3a2e22] hover:bg-[#8b2615] text-[#fef3c7] flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 bg-[#e9e0ce] border-b border-[#cfc4ab] flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#4a3b2a]">Tiên lộ:</span>
          <select
            value={stepFilter}
            onChange={(e) => setStepFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#1f2937] text-[#fef3c7] text-xs font-bold border border-[#c89b3c] cursor-pointer"
          >
            <option value="all">Tất cả ({realms.length})</option>
            {steps.map(([step, name]) => (
              <option key={step} value={step}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Explanation Box */}
          <div className="rounded-xl bg-[#e6dfd0] border border-[#c4b494] p-4 space-y-1.5 text-xs leading-relaxed">
            <div className="font-extrabold text-[#1f2e3a] text-sm">Giải Thích Cách Tăng Cảnh Giới</div>
            <ul className="list-disc pl-4 space-y-1 text-[#3a352c]">
              <li><strong>Cấu trúc 4 giai đoạn × 9 sao:</strong> Sơ Kỳ → Trung Kỳ → Hậu Kỳ → Đỉnh Phong. Tích lũy Tu Vi từ Thiền Định, Tụ Linh Trận, Luân Hồi, Săn Boss &amp; PK.</li>
              <li><strong>Đột phá tự động một lần:</strong> Khi bấm <strong>Độ Kiếp / Đột Phá</strong>, hệ thống tự động tiêu hao linh lực để lên <strong>thẳng toàn bộ số cấp tương ứng</strong> với lượng Tu Vi đang có!</li>
              <li><strong>Độ Kiếp đại cảnh giới:</strong> Đạt Đỉnh Phong đủ Đan Dược &amp; Độ Kiếp Phù sẽ vượt kiếp thăng bậc đại cảnh giới mới.</li>
            </ul>
          </div>

          {/* Realm Cards */}
          <div className="space-y-3">
            {filtered.map((r) => {
              const isCurrent = r.id === currentRealmId;
              const isPassed = r.id < currentRealmId;
              const req = r.itemsRequired || {};
              return (
                <div
                  key={r.id}
                  className={`rounded-xl border-2 p-4 transition ${
                    isCurrent
                      ? 'bg-[#fff9ea] border-[#c89b3c] shadow-md'
                      : isPassed
                      ? 'bg-[#eaf2ee] border-[#7aa899]'
                      : 'bg-[#f8f4ea] border-[#d6ccb4]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: r.color || '#94a3b8' }}
                      />
                      <div>
                        <span className="font-extrabold text-base text-[#1f2e3a]">{r.name}</span>
                        <span className="ml-2 text-[11px] font-semibold text-[#6b5b45]">({r.stepName})</span>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        isCurrent
                          ? 'bg-[#1e293b] text-[#fde68a]'
                          : isPassed
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#e2d8c3] text-[#5c4f3d]'
                      }`}
                    >
                      {isCurrent
                        ? `ĐANG TU LUYỆN (TẦNG ${currentSubrealm + 1})`
                        : isPassed
                        ? 'ĐÃ VƯỢT QUA'
                        : `CẤP ${r.id + 1}`}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="px-2.5 py-1.5 rounded-lg bg-black/5">
                      <span className="text-[#6b5b45] block">Lực Chiến Gốc</span>
                      <strong className="text-[#1f2e3a]">{(r.power || 0).toLocaleString('vi-VN')}</strong>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-black/5">
                      <span className="text-[#6b5b45] block">Tổng Tu Vi Cần</span>
                      <strong className="text-[#1f2e3a]">{(r.expRequired || 0).toLocaleString('vi-VN')}</strong>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-black/5">
                      <span className="text-[#6b5b45] block">Đan Dược Độ Kiếp</span>
                      <strong className="text-[#2f6f5e]">{req.danDuoc || 0} viên</strong>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-black/5">
                      <span className="text-[#6b5b45] block">Độ Kiếp Phù</span>
                      <strong className="text-[#8b2615]">{req.doKiepPhu || 0} lá</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
