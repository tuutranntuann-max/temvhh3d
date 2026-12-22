const REALMS = [
  // Bước 1: Nhất Bộ
  { id: 0, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Ngưng Khí Kỳ', power: 100, expRequired: 100, itemsRequired: { linhThach: 0, danDuoc: 1, doKiepPhu: 0 }, color: '#94a3b8' },
  { id: 1, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Trúc Cơ Kỳ', power: 250, expRequired: 250, itemsRequired: { linhThach: 0, danDuoc: 2, doKiepPhu: 0 }, color: '#38bdf8' },
  { id: 2, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Kết Đan Kỳ', power: 600, expRequired: 500, itemsRequired: { linhThach: 0, danDuoc: 5, doKiepPhu: 1 }, color: '#fbbf24' },
  { id: 3, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Nguyên Anh Kỳ', power: 1500, expRequired: 1000, itemsRequired: { linhThach: 0, danDuoc: 10, doKiepPhu: 2 }, color: '#a855f7' },
  { id: 4, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Hóa Thần Kỳ', power: 3500, expRequired: 2000, itemsRequired: { linhThach: 0, danDuoc: 15, doKiepPhu: 3 }, color: '#ec4899' },
  { id: 5, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Anh Biến Kỳ', power: 8000, expRequired: 3500, itemsRequired: { linhThach: 0, danDuoc: 25, doKiepPhu: 5 }, color: '#f43f5e' },
  { id: 6, step: 1, stepName: 'Bước 1: Nhất Bộ', name: 'Vấn Đỉnh Kỳ', power: 18000, expRequired: 6000, itemsRequired: { linhThach: 0, danDuoc: 40, doKiepPhu: 8 }, color: '#ef4444' },
  { id: 7, step: 1, stepName: 'Bước 1: Quá Độ', name: 'Âm Hư', power: 32000, expRequired: 9000, itemsRequired: { linhThach: 0, danDuoc: 60, doKiepPhu: 12 }, color: '#6366f1' },
  { id: 8, step: 1, stepName: 'Bước 1: Quá Độ', name: 'Dương Thực', power: 55000, expRequired: 13000, itemsRequired: { linhThach: 0, danDuoc: 80, doKiepPhu: 15 }, color: '#f97316' },

  // Bước 2: Nhị Bộ Phi Thăng
  { id: 9, step: 2, stepName: 'Bước 2: Nhị Bộ Phi Thăng', name: 'Khuy Niết', power: 90000, expRequired: 18000, itemsRequired: { linhThach: 0, danDuoc: 100, doKiepPhu: 20 }, color: '#14b8a6' },
  { id: 10, step: 2, stepName: 'Bước 2: Nhị Bộ Phi Thăng', name: 'Tịnh Niết', power: 150000, expRequired: 25000, itemsRequired: { linhThach: 0, danDuoc: 140, doKiepPhu: 28 }, color: '#06b6d4' },
  { id: 11, step: 2, stepName: 'Bước 2: Nhị Bộ Phi Thăng', name: 'Toái Niết', power: 250000, expRequired: 35000, itemsRequired: { linhThach: 0, danDuoc: 200, doKiepPhu: 38 }, color: '#0ea5e9' },
  { id: 12, step: 2, stepName: 'Bước 2: Quá Độ', name: 'Thiên Nhân Suy Kiếp', power: 420000, expRequired: 50000, itemsRequired: { linhThach: 0, danDuoc: 280, doKiepPhu: 50 }, color: '#eab308' },

  // Bước 3: Tam Bộ Vô Biên – Đại Năng – Tứ Không Cảnh
  { id: 13, step: 3, stepName: 'Bước 3: Tam Bộ Vô Biên', name: 'Không Niết', power: 700000, expRequired: 70000, itemsRequired: { linhThach: 0, danDuoc: 360, doKiepPhu: 65 }, color: '#8b5cf6' },
  { id: 14, step: 3, stepName: 'Bước 3: Tam Bộ Vô Biên', name: 'Không Linh', power: 1100000, expRequired: 95000, itemsRequired: { linhThach: 0, danDuoc: 450, doKiepPhu: 80 }, color: '#a855f7' },
  { id: 15, step: 3, stepName: 'Bước 3: Tam Bộ Vô Biên', name: 'Không Huyền', power: 1800000, expRequired: 130000, itemsRequired: { linhThach: 0, danDuoc: 600, doKiepPhu: 100 }, color: '#d946ef' },
  { id: 16, step: 3, stepName: 'Bước 3: Tứ Không Cảnh', name: 'Huyền Kiếp', power: 2800000, expRequired: 170000, itemsRequired: { linhThach: 0, danDuoc: 800, doKiepPhu: 130 }, color: '#ec4899' },
  { id: 17, step: 3, stepName: 'Bước 3: Tứ Không Cảnh', name: 'Không Kiếp', power: 4500000, expRequired: 220000, itemsRequired: { linhThach: 0, danDuoc: 1000, doKiepPhu: 160 }, color: '#f43f5e' },
  { id: 18, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Kim Tôn', power: 7000000, expRequired: 300000, itemsRequired: { linhThach: 0, danDuoc: 1300, doKiepPhu: 200 }, color: '#facc15' },
  { id: 19, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Thiên Tôn', power: 11000000, expRequired: 400000, itemsRequired: { linhThach: 0, danDuoc: 1700, doKiepPhu: 250 }, color: '#fb923c' },
  { id: 20, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Dược Thiên Tôn', power: 18000000, expRequired: 550000, itemsRequired: { linhThach: 0, danDuoc: 2200, doKiepPhu: 320 }, color: '#34d399' },
  { id: 21, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Đại Thiên Tôn', power: 30000000, expRequired: 750000, itemsRequired: { linhThach: 0, danDuoc: 3000, doKiepPhu: 400 }, color: '#f59e0b' },
  { id: 22, step: 3, stepName: 'Bước 3: Đại Năng', name: 'Bán Bộ Đạp Thiên', power: 50000000, expRequired: 1000000, itemsRequired: { linhThach: 0, danDuoc: 4000, doKiepPhu: 500 }, color: '#e11d48' },

  // Bước 4: Tứ Bộ Đạp Thiên (siêu thoát)
  { id: 23, step: 4, stepName: 'Bước 4: Tứ Bộ Đạp Thiên (Siêu Thoát)', name: 'Đạp Thiên Cảnh', power: 99999999, expRequired: 0, itemsRequired: { linhThach: 0, danDuoc: 0, doKiepPhu: 0 }, color: '#ffffff' }
];

module.exports = REALMS;
