const REALMS = [
  // Bước 1: Nhất Bộ (Đã cân bằng độ khó leo cấp cao hơn để tạo hành trình tu luyện lâu dài)
  { id: 0, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Ngưng Khí Kỳ', power: 100, expRequired: 280, itemsRequired: { linhThach: 0, danDuoc: 2, doKiepPhu: 0 }, color: '#94a3b8' },
  { id: 1, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Trúc Cơ Kỳ', power: 250, expRequired: 750, itemsRequired: { linhThach: 0, danDuoc: 4, doKiepPhu: 1 }, color: '#38bdf8' },
  { id: 2, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Kết Đan Kỳ', power: 600, expRequired: 1600, itemsRequired: { linhThach: 0, danDuoc: 8, doKiepPhu: 2 }, color: '#fbbf24' },
  { id: 3, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Nguyên Anh Kỳ', power: 1500, expRequired: 3400, itemsRequired: { linhThach: 0, danDuoc: 15, doKiepPhu: 4 }, color: '#a855f7' },
  { id: 4, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Hóa Thần Kỳ', power: 3500, expRequired: 6800, itemsRequired: { linhThach: 0, danDuoc: 24, doKiepPhu: 6 }, color: '#ec4899' },
  { id: 5, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Anh Biến Kỳ', power: 8000, expRequired: 12000, itemsRequired: { linhThach: 0, danDuoc: 38, doKiepPhu: 9 }, color: '#f43f5e' },
  { id: 6, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Vấn Đỉnh Kỳ', power: 18000, expRequired: 21000, itemsRequired: { linhThach: 0, danDuoc: 55, doKiepPhu: 13 }, color: '#ef4444' },
  { id: 7, step: 1, stepName: 'Bước 1: Quá Độ', name: 'Âm Hư', power: 32000, expRequired: 32000, itemsRequired: { linhThach: 0, danDuoc: 80, doKiepPhu: 18 }, color: '#6366f1' },
  { id: 8, step: 1, stepName: 'Bước 1: Quá Độ', name: 'Dương Thực', power: 55000, expRequired: 46000, itemsRequired: { linhThach: 0, danDuoc: 110, doKiepPhu: 24 }, color: '#f97316' },

  // Bước 2: Nhị Bộ Phi Thăng
  { id: 9, step: 2, stepName: 'Bước 2: Nhị Bộ Phi Thăng', name: 'Khuy Niết', power: 90000, expRequired: 65000, itemsRequired: { linhThach: 0, danDuoc: 145, doKiepPhu: 32 }, color: '#14b8a6' },
  { id: 10, step: 2, stepName: 'Bước 2: Nhị Bộ Phi Thăng', name: 'Tịnh Niết', power: 150000, expRequired: 92000, itemsRequired: { linhThach: 0, danDuoc: 190, doKiepPhu: 42 }, color: '#06b6d4' },
  { id: 11, step: 2, stepName: 'Bước 2: Nhị Bộ Phi Thăng', name: 'Toái Niết', power: 250000, expRequired: 130000, itemsRequired: { linhThach: 0, danDuoc: 260, doKiepPhu: 55 }, color: '#0ea5e9' },
  { id: 12, step: 2, stepName: 'Bước 2: Quá Độ', name: 'Thiên Nhân Suy Kiếp', power: 420000, expRequired: 185000, itemsRequired: { linhThach: 0, danDuoc: 350, doKiepPhu: 72 }, color: '#eab308' },

  // Bước 3: Tam Bộ Vô Biên – Đại Năng – Tứ Không Cảnh
  { id: 13, step: 3, stepName: 'Bước 3: Tam Bộ Vô Biên', name: 'Không Niết', power: 700000, expRequired: 260000, itemsRequired: { linhThach: 0, danDuoc: 460, doKiepPhu: 90 }, color: '#8b5cf6' },
  { id: 14, step: 3, stepName: 'Bước 3: Tam Bộ Vô Biên', name: 'Không Linh', power: 1100000, expRequired: 360000, itemsRequired: { linhThach: 0, danDuoc: 580, doKiepPhu: 115 }, color: '#a855f7' },
  { id: 15, step: 3, stepName: 'Bước 3: Tam Bộ Vô Biên', name: 'Không Huyền', power: 1800000, expRequired: 490000, itemsRequired: { linhThach: 0, danDuoc: 750, doKiepPhu: 145 }, color: '#d946ef' },
  { id: 16, step: 3, stepName: 'Bước 3: Tứ Không Cảnh', name: 'Huyền Kiếp', power: 2800000, expRequired: 650000, itemsRequired: { linhThach: 0, danDuoc: 980, doKiepPhu: 185 }, color: '#ec4899' },
  { id: 17, step: 3, stepName: 'Bước 3: Tứ Không Cảnh', name: 'Không Kiếp', power: 4500000, expRequired: 850000, itemsRequired: { linhThach: 0, danDuoc: 1250, doKiepPhu: 230 }, color: '#f43f5e' },
  { id: 18, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Kim Tôn', power: 7000000, expRequired: 1150000, itemsRequired: { linhThach: 0, danDuoc: 1600, doKiepPhu: 290 }, color: '#facc15' },
  { id: 19, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Thiên Tôn', power: 11000000, expRequired: 1550000, itemsRequired: { linhThach: 0, danDuoc: 2100, doKiepPhu: 360 }, color: '#fb923c' },
  { id: 20, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Dược Thiên Tôn', power: 18000000, expRequired: 2100000, itemsRequired: { linhThach: 0, danDuoc: 2700, doKiepPhu: 450 }, color: '#34d399' },
  { id: 21, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Đại Thiên Tôn', power: 30000000, expRequired: 2900000, itemsRequired: { linhThach: 0, danDuoc: 3600, doKiepPhu: 580 }, color: '#f59e0b' },
  { id: 22, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Bán Bộ Đạp Thiên', power: 50000000, expRequired: 4000000, itemsRequired: { linhThach: 0, danDuoc: 4800, doKiepPhu: 720 }, color: '#e11d48' },

  // Bước 4: Tứ Bộ Đạp Thiên (siêu thoát)
  { id: 23, step: 4, stepName: 'Bước 4: Tứ Bộ Đạp Thiên', name: 'Đạp Thiên Cảnh', power: 99999999, expRequired: 0, itemsRequired: { linhThach: 0, danDuoc: 0, doKiepPhu: 0 }, color: '#ffffff' },

  // Bước 5: Thân Linh - Thần Linh
  { id: 24, step: 5, stepName: 'Bước 5: Thân Linh - Thần Linh', name: 'Bán Bộ Thân Linh', power: 150000000, expRequired: 1500000, itemsRequired: { linhThach: 0, danDuoc: 5000, doKiepPhu: 800 }, color: '#67e8f9' },
  { id: 25, step: 5, stepName: 'Bước 5: Thân Linh - Thần Linh', name: 'Thần Linh', power: 230000000, expRequired: 2400000, itemsRequired: { linhThach: 0, danDuoc: 6200, doKiepPhu: 950 }, color: '#22d3ee' },

  // Bước 6: Nhân Thân Hư Không
  { id: 26, step: 6, stepName: 'Bước 6: Nhân Thân Hư Không', name: 'Nhân Thân Hư Không', power: 350000000, expRequired: 3800000, itemsRequired: { linhThach: 0, danDuoc: 7800, doKiepPhu: 1200 }, color: '#818cf8' },
  { id: 27, step: 6, stepName: 'Bước 6: Nhân Thân Hư Không', name: 'Bán Bộ Nhân Thân Vô Thực', power: 520000000, expRequired: 6000000, itemsRequired: { linhThach: 0, danDuoc: 9800, doKiepPhu: 1500 }, color: '#a78bfa' },

  // Bước 7: Hóa Thần - Đế Thần Thế Giới
  { id: 28, step: 7, stepName: 'Bước 7: Hóa Thần - Đế Thần Thế Giới', name: 'Hóa Thần', power: 780000000, expRequired: 9500000, itemsRequired: { linhThach: 0, danDuoc: 12500, doKiepPhu: 1900 }, color: '#c084fc' },
  { id: 29, step: 7, stepName: 'Bước 7: Hóa Thần - Đế Thần Thế Giới', name: 'Đế Thần Thế Giới', power: 1150000000, expRequired: 15000000, itemsRequired: { linhThach: 0, danDuoc: 16000, doKiepPhu: 2400 }, color: '#f0abfc' },

  // Bước 8: Hóa Đế - Đế Hư Không
  { id: 30, step: 8, stepName: 'Bước 8: Hóa Đế - Đế Hư Không', name: 'Hóa Đế', power: 1700000000, expRequired: 24000000, itemsRequired: { linhThach: 0, danDuoc: 21000, doKiepPhu: 3200 }, color: '#f9a8d4' },
  { id: 31, step: 8, stepName: 'Bước 8: Hóa Đế - Đế Hư Không', name: 'Đế Hư Không', power: 2500000000, expRequired: 0, itemsRequired: { linhThach: 0, danDuoc: 28000, doKiepPhu: 4200 }, color: '#fef08a' }
];

module.exports = REALMS;
