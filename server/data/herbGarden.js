const HERB_GROWTH_MS = 3 * 60 * 1000;
const HERB_PLANTING_COST = 10;
const HERBS_PER_HARVEST = 3;
const HERBS_PER_PILL = 3;
const PLOT_NAMES = [
  'Hà Thủ Ô',
  'Kim Ngân Hoa',
  'Hoàng Cúc Thảo',
  'Tử Tô Linh Diệp',
  'Bách Niên Nhân Sâm',
  'Cửu Diệp Linh Chi'
];

function ensureHerbGarden(user) {
  if (!user.herbGarden || typeof user.herbGarden !== 'object') {
    user.herbGarden = {
      herbs: 0,
      plots: PLOT_NAMES.map((name, index) => ({
        id: `plot_${index + 1}`,
        name,
        plantedAt: null,
        readyAt: null
      }))
    };
  }
  user.herbGarden.herbs = Math.max(0, Math.floor(Number(user.herbGarden.herbs) || 0));
  if (!Array.isArray(user.herbGarden.plots) || user.herbGarden.plots.length !== PLOT_NAMES.length) {
    user.herbGarden.plots = PLOT_NAMES.map((name, index) => ({
      id: `plot_${index + 1}`,
      name,
      plantedAt: null,
      readyAt: null
    }));
  } else {
    user.herbGarden.plots = user.herbGarden.plots.map((plot, index) => ({
      id: `plot_${index + 1}`,
      name: PLOT_NAMES[index],
      plantedAt: plot?.plantedAt || null,
      readyAt: plot?.readyAt || null
    }));
  }
  return user.herbGarden;
}

function plantHerb(user, plotId, now = Date.now()) {
  const garden = ensureHerbGarden(user);
  const plot = garden.plots.find((item) => item.id === plotId);
  if (!plot) return { error: 'Không tìm thấy ô đất này.' };
  if (plot.plantedAt) return { error: 'Ô đất đang có Linh Thảo sinh trưởng.' };
  user.items = user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  if ((Number(user.items.linhThach) || 0) < HERB_PLANTING_COST) {
    return { error: `Cần ${HERB_PLANTING_COST} Linh Thạch để gieo hạt.` };
  }

  user.items.linhThach -= HERB_PLANTING_COST;
  plot.plantedAt = now;
  plot.readyAt = now + HERB_GROWTH_MS;
  return { garden, plantingCost: HERB_PLANTING_COST, readyAt: plot.readyAt };
}

function harvestHerb(user, plotId, now = Date.now()) {
  const garden = ensureHerbGarden(user);
  const plot = garden.plots.find((item) => item.id === plotId);
  if (!plot) return { error: 'Không tìm thấy ô đất này.' };
  if (!plot.plantedAt || !plot.readyAt) return { error: 'Ô đất này chưa được gieo hạt.' };
  if (now < Number(plot.readyAt)) return { error: 'Linh Thảo chưa chín, hãy chờ thêm.' };

  garden.herbs += HERBS_PER_HARVEST;
  plot.plantedAt = null;
  plot.readyAt = null;
  return { garden, herbs: HERBS_PER_HARVEST };
}

function brewHerbPill(user) {
  const garden = ensureHerbGarden(user);
  if (garden.herbs < HERBS_PER_PILL) {
    return { error: `Cần ${HERBS_PER_PILL} Linh Thảo để luyện một viên Đan Dược.` };
  }

  garden.herbs -= HERBS_PER_PILL;
  user.items = user.items || { linhThach: 0, danDuoc: 0, doKiepPhu: 0 };
  user.items.danDuoc = (Number(user.items.danDuoc) || 0) + 1;
  return { garden, danDuoc: 1, herbsUsed: HERBS_PER_PILL };
}

module.exports = {
  HERB_GROWTH_MS,
  HERB_PLANTING_COST,
  HERBS_PER_HARVEST,
  HERBS_PER_PILL,
  ensureHerbGarden,
  plantHerb,
  harvestHerb,
  brewHerbPill
};
