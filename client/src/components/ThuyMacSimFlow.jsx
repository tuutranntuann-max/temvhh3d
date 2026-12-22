import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Dices,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Gem,
  Pill,
  ScrollText,
  Flame,
  Search
} from 'lucide-react';

export default function ThuyMacSimFlow({
  user,
  tm,
  talents = [],
  busy,
  onStartSim,
  onChooseSim,
  onNextSim,
  onFinishSim,
  onClose
}) {
  const [setupStep, setSetupStep] = useState(1); // 1 = Phân Phối Điểm Tiên Thiên, 2 = Chọn Thiên Phú Thể Chất
  const [points, setPoints] = useState({ canCot: 3, ngoTinh: 4, khiVan: 3 });
  const [selectedTalentId, setSelectedTalentId] = useState(
    tm?.activeTalentId || talents[1]?.id || 'kiem_y_so_tam'
  );
  const [chronicleQuery, setChronicleQuery] = useState('');

  const simRun = tm?.simRun || null;
  const totalAllocated = points.canCot + points.ngoTinh + points.khiVan;
  const remaining = Math.max(0, 10 - totalAllocated);
  const unlockedTalents = tm?.unlockedTalents || [];
  const userLinhThach = user?.items?.linhThach || 0;

  const adjustPoint = (key, delta) => {
    setPoints((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 0 || nextVal > 10) return prev;
      const sum = prev.canCot + prev.ngoTinh + prev.khiVan + delta;
      if (sum > 10) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const randomizePoints = () => {
    const a = Math.floor(Math.random() * 6) + 1;
    const b = Math.floor(Math.random() * (10 - a));
    const c = 10 - a - b;
    setPoints({ canCot: a, ngoTinh: b, khiVan: c });
  };

  const selectedTalent = talents.find((t) => t.id === selectedTalentId) || talents[0];

  // ==================== ACTIVE SIMULATION RUN (3-COLUMN TEXT-RPG) ====================
  if (simRun) {
    const chapter = simRun.currentChapter;
    const filteredChronicle = (simRun.chronicle || []).filter(
      (c) =>
        !chronicleQuery.trim() ||
        c.title.toLowerCase().includes(chronicleQuery.toLowerCase()) ||
        c.summary.toLowerCase().includes(chronicleQuery.toLowerCase())
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#faf7f0]/92 backdrop-blur-md border border-[#cfc4ab] rounded-2xl px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-lg bg-[#a63d2d] text-[#faf7f0] text-xs font-bold">
              Mô Phỏng Tu Tiên • Năm thứ {simRun.year}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#1a4d4c]">
              Thể Chất: {simRun.talentName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onFinishSim}
              disabled={busy}
              className="px-3.5 py-1.5 rounded-xl bg-[#1a4d4c] hover:bg-[#133b3a] text-[#faf7f0] text-xs font-bold cursor-pointer transition"
            >
              Kết Toán &amp; Thu Hoạch Kiếp Này
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#24303c] text-xs font-bold cursor-pointer"
            >
              Về Sơn Phong
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT COLUMN: Live Run Stats & Bag */}
          <div className="lg:col-span-3 space-y-4">
            <div className="rounded-2xl bg-[#faf7f0]/95 border border-[#cfc4ab] p-4 shadow-sm">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5a6c75] mb-2.5">
                Hồ Sơ Đạo Lộ
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: 'Huyết Khí', val: simRun.stats?.huyetKhi || 110 },
                  { label: 'Phòng Ngự', val: simRun.stats?.phongNgu || 10 },
                  { label: 'Sức Mạnh', val: simRun.stats?.sucManh || 12 },
                  { label: 'Thần Pháp', val: simRun.stats?.thanPhap || 12 },
                  { label: 'Tinh Thần', val: simRun.stats?.tinhThan || 15 },
                  { label: 'Khí Vận', val: simRun.stats?.khiVan || 4 }
                ].map((s) => (
                  <div
                    key={s.label}
                    className="p-2 rounded-xl bg-[#f1ede2] border border-[#ddd5c2]"
                  >
                    <span className="text-[10px] text-[#5e7180] block">{s.label}</span>
                    <strong className="text-sm text-[#1f2e3a]">{s.val}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#faf7f0]/95 border border-[#cfc4ab] p-4 shadow-sm">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5a6c75] mb-2.5">
                Túi Đạo Trong Lượt
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-[#f1ede2]">
                  <span className="flex items-center gap-1.5 text-[#1a4d4c]">
                    <Flame className="w-3.5 h-3.5" /> Tu Vi tích lũy
                  </span>
                  <strong className="text-[#1a4d4c]">+{(simRun.bag?.exp || 0).toLocaleString('vi-VN')}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-[#f1ede2]">
                  <span className="flex items-center gap-1.5 text-[#b07d1a]">
                    <Gem className="w-3.5 h-3.5" /> Linh Thạch
                  </span>
                  <strong className="text-[#b07d1a]">+{simRun.bag?.linhThach || 0}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-[#f1ede2]">
                  <span className="flex items-center gap-1.5 text-[#2f6f5e]">
                    <Pill className="w-3.5 h-3.5" /> Đan Dược
                  </span>
                  <strong className="text-[#2f6f5e]">+{simRun.bag?.danDuoc || 0}</strong>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-[#f1ede2]">
                  <span className="flex items-center gap-1.5 text-[#a63d2d]">
                    <ScrollText className="w-3.5 h-3.5" /> Độ Kiếp Phù
                  </span>
                  <strong className="text-[#a63d2d]">+{simRun.bag?.doKiepPhu || 0}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* CENTER COLUMN: Story Banner + Branching Choices */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-[#faf7f0]/96 border border-[#cfc4ab] p-5 shadow-md space-y-4">
              {simRun.finished ? (
                <div className="text-center py-6 space-y-4">
                  <h2
                    className="text-3xl font-bold text-[#1a4d4c]"
                    style={{ fontFamily: "'Charm', cursive" }}
                  >
                    Đạo Lộ Viên Mãn — Kết Toán Kiếp Này
                  </h2>
                  <p className="text-sm text-[#4a637d] max-w-md mx-auto">
                    Đạo hữu đã đi qua trọn vẹn các biến cố của kiếp mô phỏng này. Bấm nút bên dưới để hợp nhất toàn bộ Tu Vi, Linh Thạch, Đan Dược và kế thừa +1 Tứ Đại Thuộc Tính vĩnh viễn!
                  </p>
                  <button
                    onClick={onFinishSim}
                    disabled={busy}
                    className="px-6 py-3 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] font-bold text-sm shadow-lg cursor-pointer"
                  >
                    ✨ Hợp Nhất Đạo Quả &amp; Nhận Toàn Bộ Thưởng
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-center">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#a63d2d]">
                      Chương {chapter?.step || 1} / 6 • {chapter?.location}
                    </span>
                    <h2
                      className="text-2xl sm:text-3xl font-bold text-[#1f2e3a] mt-1"
                      style={{ fontFamily: "'Charm', cursive" }}
                    >
                      {chapter?.title}
                    </h2>
                  </div>

                  {/* Upgraded Watercolor Event Banner */}
                  <div className="relative rounded-xl overflow-hidden border border-[#c8bd9f] h-40 sm:h-48 shadow-inner">
                    <img
                      src="/assets/thuymac/event_scroll_banner.jpg"
                      alt={chapter?.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1a262f]/80 via-transparent to-transparent flex items-end p-3">
                      <span className="text-xs text-[#f4f1ea]/95 font-semibold tracking-wide">
                        [ {chapter?.location} ]
                      </span>
                    </div>
                  </div>

                  {/* Drop-cap Narrative Story */}
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#24303c]">
                    <span
                      className="float-left text-4xl font-bold text-[#a63d2d] mr-2 leading-none"
                      style={{ fontFamily: "'Charm', cursive" }}
                    >
                      {chapter?.story?.charAt(0)}
                    </span>
                    {chapter?.story?.slice(1)}
                  </p>

                  {/* Choices OR Result Card */}
                  {!simRun.lastResult ? (
                    <div className="space-y-2.5 pt-2">
                      {(chapter?.choices || []).map((c) => {
                        const lockedByStat =
                          c.reqStat && (simRun.stats?.[c.reqStat] || 0) < (c.reqVal || 0);
                        const lockedByStone =
                          c.costLinhThach && userLinhThach < c.costLinhThach;
                        const disabled = busy || lockedByStat || lockedByStone;
                        return (
                          <button
                            key={c.id}
                            onClick={() => onChooseSim(c.id)}
                            disabled={disabled}
                            className={`w-full p-3.5 rounded-xl border text-left transition cursor-pointer ${
                              c.hidden
                                ? 'bg-gradient-to-r from-[#fdf6e7] to-[#f4ece0] border-[#c4933b] hover:border-[#a63d2d]'
                                : 'bg-[#f4f1ea] hover:bg-[#e8e3d5] border-[#cfc4ab] hover:border-[#1a4d4c]'
                            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-[#1f2e3a] flex items-center gap-1.5">
                                {c.hidden && <Sparkles className="w-4 h-4 text-[#b07d1a] shrink-0" />}
                                {c.label}
                              </span>
                              {(lockedByStat || lockedByStone) && (
                                <span className="text-[10px] font-bold text-[#a63d2d] flex items-center gap-1 shrink-0">
                                  <Lock className="w-3 h-3" /> Chưa đủ điều kiện
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#556873] mt-0.5">{c.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl bg-[#f1f6f3] border border-[#8fb5a2] p-4 space-y-3"
                    >
                      <div className="text-xs font-bold text-[#1a4d4c]">
                        ✨ Kết Quả Biến Cố
                      </div>
                      <p className="text-sm text-[#1f2e3a]">{simRun.lastResult.summary}</p>
                      <div className="flex flex-wrap gap-2">
                        {(simRun.lastResult.statChanges || []).map((st, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-[#d9ece2] text-[#15523b] text-xs font-bold"
                          >
                            {st}
                          </span>
                        ))}
                        {simRun.lastResult.stoneGain > 0 && (
                          <span className="px-2.5 py-1 rounded-lg bg-[#faeed2] text-[#8f6310] text-xs font-bold">
                            +{simRun.lastResult.stoneGain} Linh Thạch
                          </span>
                        )}
                      </div>
                      <button
                        onClick={onNextSim}
                        disabled={busy}
                        className="w-full py-3 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] font-bold text-sm flex items-center justify-center gap-2 transition shadow cursor-pointer"
                      >
                        TIẾP TỤC ĐẠO LỘ <ArrowRight className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Biên Niên Sử Kiếp Này */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl bg-[#faf7f0]/95 border border-[#cfc4ab] p-4 shadow-sm h-full flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#a63d2d]">Biên Niên Sử Kiếp Này</span>
                <span className="text-[11px] text-[#5e7180]">{(simRun.chronicle || []).length} mốc</span>
              </div>
              <div className="relative mb-3">
                <Search className="w-3.5 h-3.5 text-[#7a8b94] absolute left-2.5 top-2.5" />
                <input
                  value={chronicleQuery}
                  onChange={(e) => setChronicleQuery(e.target.value)}
                  placeholder="Tìm kiếm sự kiện..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#f1ede2] border border-[#d8d0be] text-xs text-[#24303c] focus:outline-none focus:border-[#1a4d4c]"
                />
              </div>
              <div className="flex-1 max-h-[420px] overflow-y-auto space-y-2 pr-1">
                {filteredChronicle.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-[#f4f1ea] border border-[#dfd8c7] text-xs"
                  >
                    <div className="font-bold text-[#1a4d4c]">
                      [Năm {item.year}] {item.title}
                    </div>
                    <p className="text-[#526570] mt-1 leading-relaxed">{item.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SETUP WIZARD: STEP 1 & STEP 2 ====================
  return (
    <div className="max-w-4xl mx-auto rounded-3xl bg-[#faf7f0]/95 backdrop-blur-md border border-[#cfc4ab] p-5 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2dac8] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#a63d2d] text-[#faf7f0] flex items-center justify-center font-bold text-xl shadow">
            仙
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#a63d2d]">
              Quyển Thứ Nhất • Định Thân • Chờ Mệnh • Khởi Đạo
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#1f2e3a]"
              style={{ fontFamily: "'Charm', cursive" }}
            >
              Khởi Tạo Chân Thân Luân Hồi
            </h2>
          </div>
        </div>
        <button
          onClick={onClose}
          className="px-3.5 py-1.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#24303c] text-xs font-bold cursor-pointer"
        >
          ← Quay Về Sơn Phong
        </button>
      </div>

      {setupStep === 1 ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-[#1f2e3a]">
                Bước 1: Phân Phối Điểm Tiên Thiên
              </h3>
              <p className="text-xs text-[#556873]">
                Phân bổ 10 điểm thiên tư để định hình căn cốt và khí vận đầu đời.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[#f1ede2] border border-[#d6ccb6] text-xs font-bold text-[#a63d2d]">
              Điểm Còn Lại: {remaining} / 10
            </div>
          </div>

          <div className="space-y-3">
            {[
              {
                key: 'canCot',
                name: 'Căn Cốt',
                desc: 'Ảnh hưởng Khí Huyết, Sức Mạnh và Phòng Ngự khi tranh đấu.',
                color: '#a63d2d'
              },
              {
                key: 'ngoTinh',
                name: 'Ngộ Tính',
                desc: 'Tăng tốc độ lĩnh ngộ Tu Vi, Tinh Thần và mở khóa Lựa Chọn Ẩn.',
                color: '#1a6b54'
              },
              {
                key: 'khiVan',
                name: 'Khí Vận',
                desc: 'Tăng cơ duyên gặp bảo vật, Linh Thạch và Lựa Chọn Ẩn hiếm.',
                color: '#b07d1a'
              }
            ].map((row) => (
              <div
                key={row.key}
                className="p-4 rounded-2xl bg-[#f4f1ea] border border-[#ddd5c2] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex-1">
                  <div className="font-bold text-sm text-[#1f2e3a]">{row.name}</div>
                  <div className="text-xs text-[#5e7180]">{row.desc}</div>
                  <div className="mt-2 h-2 rounded-full bg-[#e2dac8] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${points[row.key] * 10}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => adjustPoint(row.key, -1)}
                    className="w-8 h-8 rounded-lg bg-[#faf7f0] border border-[#cfc4ab] font-bold text-[#1f2e3a] hover:bg-[#e8e3d5] cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold text-base text-[#1f2e3a]">
                    {points[row.key]}
                  </span>
                  <button
                    onClick={() => adjustPoint(row.key, 1)}
                    className="w-8 h-8 rounded-lg bg-[#faf7f0] border border-[#cfc4ab] font-bold text-[#1f2e3a] hover:bg-[#e8e3d5] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              onClick={randomizePoints}
              className="px-4 py-2.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#24303c] text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Dices className="w-4 h-4" /> Thiên Mệnh Tự An (Ngẫu Nhiên)
            </button>
            <button
              onClick={() => setSetupStep(2)}
              className="px-6 py-2.5 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-sm font-bold flex items-center gap-2 shadow cursor-pointer"
            >
              Tiếp Tục <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-[#1f2e3a]">
                Bước 2: Chọn Thiên Phú Thể Chất (Đạo Thể)
              </h3>
              <p className="text-xs text-[#556873]">
                Chọn 1 thể chất đồng hành suốt kiếp mô phỏng (Tiên Thể có thể thức tỉnh vĩnh viễn bằng Linh Thạch).
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#f1ede2] text-xs font-bold text-[#1a4d4c]">
              {talents.length} Thể Chất
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {talents.map((t) => {
              const selected = selectedTalentId === t.id;
              const unlocked = unlockedTalents.includes(t.id) || t.unlockCost === 0;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTalentId(t.id)}
                  className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
                    selected
                      ? t.grade === 'Tiên Thể'
                        ? 'bg-[#fdf6e4] border-[#c4933b] shadow-md'
                        : 'bg-[#edf5f3] border-[#1a4d4c] shadow-md'
                      : 'bg-[#f4f1ea] border-[#ddd5c2] hover:border-[#9aaab0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#1f2e3a]">{t.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.grade === 'Tiên Thể'
                          ? 'bg-[#c4933b] text-[#faf7f0]'
                          : t.grade === 'Linh Thể'
                          ? 'bg-[#1a4d4c] text-[#faf7f0]'
                          : 'bg-[#e5dfd0] text-[#5e7180]'
                      }`}
                    >
                      {t.grade}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5e7180] mt-1">{t.desc}</div>
                  {!unlocked && (
                    <div className="mt-2 text-[11px] font-bold text-[#a63d2d] flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5" /> Thức tỉnh vĩnh viễn: {t.unlockCost} Linh Thạch
                    </div>
                  )}
                  {selected && (
                    <div className="mt-1.5 text-[11px] font-bold text-[#1a4d4c] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đang chọn
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              onClick={() => setSetupStep(1)}
              className="px-4 py-2.5 rounded-xl bg-[#eae5d8] hover:bg-[#ded7c5] text-[#24303c] text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Quay Lại
            </button>
            <button
              onClick={() => onStartSim(points, selectedTalent?.id)}
              disabled={busy}
              className="px-6 py-2.5 rounded-xl bg-[#a63d2d] hover:bg-[#8d3224] text-[#faf7f0] text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer"
            >
              Khai Mở Luân Hồi <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
