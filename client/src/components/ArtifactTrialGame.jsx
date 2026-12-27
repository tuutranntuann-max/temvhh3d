import React, { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft } from 'lucide-react';

const STEPS = [
  '1. Nguyên Liệu',
  '2. Tăng Hỏa',
  '3. Rèn Tạo Hình',
  '4. Khắc Khí Văn',
  '5. Thành Khí'
];

const ORES = [
  { id: 'ore_iron', name: 'Tinh Thiết Bách Luyện', tier: 'Phàm Giai Thượng', score: 15, color: '#94a3b8' },
  { id: 'ore_metal', name: 'Thái Bạch Tinh Kim', tier: 'Linh Giai', score: 25, color: '#e2e8f0' },
  { id: 'ore_copper', name: 'Xích Viêm Đồng Mẫu', tier: 'Huyền Giai', score: 32, color: '#fb923c' },
  { id: 'ore_star', name: 'Thiên Ngoại Vẫn Thiết', tier: 'Địa Giai', score: 42, color: '#facc15' }
];

const ADDITIVES = [
  { id: 'add_water', name: 'Thanh Thủy Ngọc Sa', bonus: 'Ổn định hỏa hầu', score: 12, color: '#38bdf8' },
  { id: 'add_dragon', name: 'Long Huyết Linh Thạch', bonus: '+14% Điểm', score: 22, color: '#ef4444' },
  { id: 'add_purple', name: 'Tử Tinh Dẫn Hồn', bonus: '+8% Điểm', score: 16, color: '#a855f7' },
  { id: 'add_lotus', name: 'Thanh Liên Hỏa Tinh', bonus: '+20% Điểm', score: 30, color: '#f472b6' }
];

const WEAPONS = [
  { id: 'kiem', name: 'Kiếm', desc: 'Sắc bén vô song' },
  { id: 'thuong', name: 'Thương', desc: 'Xung phong hãm trận' },
  { id: 'cung', name: 'Cung', desc: 'Xuyên vân phá nguyệt' }
];

export default function ArtifactTrialGame({ onComplete, onExit }) {
  const [step, setStep] = useState(0);
  const [selectedItems, setSelectedItems] = useState([]);
  const [weapon, setWeapon] = useState('kiem');
  const [heat, setHeat] = useState(65);
  const [engraved, setEngraved] = useState(0);
  const [forging, setForging] = useState(false);

  const toggleItem = (item) => {
    if (selectedItems.some((x) => x.id === item.id)) {
      setSelectedItems((prev) => prev.filter((x) => x.id !== item.id));
    } else if (selectedItems.length < 6) {
      setSelectedItems((prev) => [...prev, item]);
    }
  };

  const totalScore =
    selectedItems.reduce((sum, x) => sum + x.score, 0) +
    (Math.abs(heat - 80) <= 10 ? 25 : 10) +
    engraved * 10;

  const handleFinish = async () => {
    if (forging) return;
    setForging(true);
    confetti({ particleCount: 75, spread: 80, origin: { y: 0.6 }, colors: ['#f59e0b', '#fde68a', '#38bdf8'] });
    try {
      await onComplete?.({ weapon, score: totalScore });
    } finally {
      setTimeout(() => {
        setForging(false);
        setStep(0);
        setSelectedItems([]);
        setEngraved(0);
      }, 600);
    }
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border-2 border-[#c89b3c] shadow-2xl bg-[#101816]">
      <img
        src="/assets/thuymac/alchemy_room_bg.jpg"
        alt="Bạch Ngọc Tiên Lô Đài"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0f1714]/85 via-[#0f1714]/50 to-[#0f1714]/90" />

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#c89b3c]/50 bg-black/45">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="px-3 py-1.5 rounded-full bg-[#e9e0ce] hover:bg-white text-[#1f2e3a] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Rời Đài
          </button>
          <div>
            <div className="font-extrabold text-sm text-[#fde68a]">Cuộc Thi Luyện Khí</div>
            <div className="text-[10px] text-emerald-200 uppercase tracking-widest">Bạch Ngọc Tiên Lô Đài</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              onClick={() => setStep(idx)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                step === idx
                  ? 'bg-[#c89b3c] text-[#1f160c] border-[#fde68a]'
                  : idx < step
                  ? 'bg-emerald-900/70 text-emerald-200 border-emerald-500/50'
                  : 'bg-black/40 text-stone-300 border-white/15'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Forge Layout matching Image 2 */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        {/* Left: Material Warehouse */}
        <div className="lg:col-span-4 rounded-2xl bg-[#f4efe4]/95 text-[#1f2e3a] p-4 space-y-3 border border-[#c89b3c]/70 shadow-lg">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span>KHO NGUYÊN LIỆU</span>
            <span className="text-emerald-700">{selectedItems.length}/6</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5 p-2 rounded-xl bg-[#18221e]">
            {Array.from({ length: 6 }).map((_, i) => {
              const item = selectedItems[i];
              return (
                <div
                  key={i}
                  onClick={() => item && toggleItem(item)}
                  title={item?.name || 'Trống'}
                  className="aspect-square rounded-lg border border-dashed border-amber-300/40 flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: item ? `${item.color}33` : 'transparent' }}
                >
                  {item && <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />}
                </div>
              );
            })}
          </div>

          <div className="text-[11px] font-bold text-[#1a4d4c] uppercase">Linh Khoáng</div>
          <div className="grid grid-cols-2 gap-2">
            {ORES.map((o) => {
              const active = selectedItems.some((x) => x.id === o.id);
              return (
                <button
                  key={o.id}
                  onClick={() => toggleItem(o)}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    active ? 'bg-amber-100 border-amber-600' : 'bg-white border-[#d6ccb4] hover:border-amber-500'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: o.color }} />
                    <span className="text-[11px] font-bold leading-tight">{o.name}</span>
                  </div>
                  <div className="text-[10px] text-[#5e7180] mt-0.5">{o.tier}</div>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] font-bold text-[#1a4d4c] uppercase">Phụ Liệu Trợ Luyện</div>
          <div className="grid grid-cols-2 gap-2">
            {ADDITIVES.map((a) => {
              const active = selectedItems.some((x) => x.id === a.id);
              return (
                <button
                  key={a.id}
                  onClick={() => toggleItem(a)}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    active ? 'bg-emerald-100 border-emerald-600' : 'bg-white border-[#d6ccb4] hover:border-emerald-500'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                    <span className="text-[11px] font-bold leading-tight">{a.name}</span>
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">{a.bonus}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Bạch Ngọc Tiên Lô */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center py-4 text-center">
          <motion.img
            src="/assets/thuymac/alchemy_furnace.gif"
            alt="Bạch Ngọc Tiên Lô"
            animate={{ scale: step === 1 ? [1, 1.07, 1] : [1, 1.02, 1] }}
            transition={{ duration: step === 1 ? 0.8 : 2.6, repeat: Infinity }}
            className="h-56 sm:h-64 w-auto object-contain drop-shadow-[0_14px_30px_rgba(245,158,11,0.75)]"
          />
          <div className="mt-2 px-4 py-1 rounded-full bg-[#faf5e8]/95 border border-[#c89b3c] text-xs font-extrabold text-[#1f2e3a]">
            Bạch Ngọc Tiên Lô • {selectedItems.length} phần nguyên liệu • Điểm: {totalScore}
          </div>

          {step === 1 && (
            <div className="mt-3 w-full max-w-xs bg-black/60 rounded-xl p-3 border border-amber-400/50 text-amber-100 text-xs">
              <div className="font-bold mb-1">Điều chỉnh Hỏa Hầu (Đẹp nhất: 75–85°): {heat}°</div>
              <input type="range" min={30} max={100} value={heat} onChange={(e) => setHeat(Number(e.target.value))} className="w-full" />
            </div>
          )}

          {step === 3 && (
            <button
              onClick={() => setEngraved((n) => Math.min(3, n + 1))}
              className="mt-3 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs cursor-pointer"
            >
              Khắc Khí Văn ({engraved}/3)
            </button>
          )}
        </div>

        {/* Right: Hints, Weapon Picker & Submit */}
        <div className="lg:col-span-4 rounded-2xl bg-[#f4efe4]/95 text-[#1f2e3a] p-4 flex flex-col justify-between space-y-3 border border-[#c89b3c]/70 shadow-lg">
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-[#d6ccb4]">
              <strong>Gợi ý Binh Khí:</strong> Chọn hình dáng vũ khí hợp mệnh để tăng điểm dung luyện.
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-[#d6ccb4]">
              <strong>Chọn Loại Pháp Bảo:</strong>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {WEAPONS.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setWeapon(w.id)}
                    className={`py-2 px-1 rounded-xl border text-center cursor-pointer transition ${
                      weapon === w.id ? 'bg-[#1c2824] text-[#fde68a] border-[#c89b3c]' : 'bg-[#f4efe4] text-[#1f2e3a] border-[#cfc4ab]'
                    }`}
                  >
                    <div className="font-extrabold text-xs">{w.name}</div>
                    <div className="text-[9px] opacity-80">{w.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-[#d6ccb4]">
              <strong>Thể Lệ Đại Hội:</strong> Chọn tối thiểu 1 nguyên liệu, giữ hỏa hầu tốt và khắc đủ 3 khí văn để nhận thưởng Tu Vi, Linh Thạch &amp; chỉ số!
            </div>
          </div>

          {step < 4 ? (
            <button
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              disabled={selectedItems.length === 0 && step === 0}
              className="w-full py-3 rounded-xl bg-[#16272e] hover:bg-[#1e3842] disabled:opacity-45 text-[#fde68a] border border-[#c89b3c] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              {step === 0 ? 'KHAI LÒ DUNG LUYỆN →' : `TIẾP BƯỚC: ${STEPS[step + 1]}`}
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={forging}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b2615] to-[#b45309] hover:from-[#991b1b] hover:to-[#d97706] text-[#fef3c7] border border-[#fde68a] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              {forging ? 'Đang Thành Khí...' : 'THÀNH KHÍ & NHẬN THƯỞNG (5 LT)'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
