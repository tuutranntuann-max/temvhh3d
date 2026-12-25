const { hashPassword } = require('../utils/auth');

const futureHours = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();
const pastHours = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const AVATAR_PRESETS = [
  '/assets/skins/standing_white_sword.jpg',
  '/assets/skins/standing_purple_sage.jpg',
  '/assets/skins/standing_golden_emperor.jpg',
  '/assets/skins/standing_cosmos_god.jpg',
  '/assets/skins/standing_blood_demon.jpg',
  '/assets/thuymac/skins/ma_ton_stand.gif',
  '/assets/skins/standing_default.jpg'
];

const VIP_PLANS = [
  {
    id: 'vip_month_1',
    name: 'Thẻ Kim Đan VIP (7 Ngày)',
    tier: 'kim_dan',
    days: 7,
    price: 29000,
    expMultiplier: 1.5,
    badge: 'Kim Đan VIP',
    color: '#38bdf8',
    perks: [
      'Đọc trước toàn bộ chương Truyện Chữ & Truyện Tranh VIP sớm 48h',
      'Xem trước các tập phim phụ lục 4K không quảng cáo',
      'Tăng +50% Tu Vi & Tinh Thạch khi đọc truyện / xem phim',
      'Hiệu ứng Tên Bình Luận Lưu Quang Rực Rỡ'
    ]
  },
  {
    id: 'vip_supreme_30',
    name: 'Thẻ Tiên Tôn VIP (30 Ngày)',
    tier: 'nguyen_anh',
    days: 30,
    price: 99000,
    expMultiplier: 2.0,
    badge: 'Tiên Tôn VIP',
    color: '#f59e0b',
    perks: [
      'Đọc trước không giới hạn mọi chương Truyện Tranh & Truyện Chữ VIP',
      'Xem phim 4K Ultra sớm nhất + Mở khóa Server VIP 1 & VIP 2',
      'Nhân đôi (x2) Tu Vi, Đan Dược & tỉ lệ rơi Độ Kiếp Phù',
      'Tặng ngay 10 Đan Dược',
      'Hiệu ứng Tên Bình Luận Hoàng Kim Rực Lửa'
    ],
    bonusItems: { linhThach: 0, danDuoc: 10, doKiepPhu: 2 }
  },
  {
    id: 'vip_eternal_365',
    name: 'Thẻ Đạp Thiên Chí Tôn (365 Ngày)',
    tier: 'dai_thien_ton',
    days: 365,
    price: 499000,
    expMultiplier: 3.0,
    badge: 'Đạp Thiên Chí Tôn',
    color: '#ec4899',
    perks: [
      'Đặc quyền tối thượng đọc Truyện Chữ, Truyện Tranh & xem Phim sớm nhất',
      'Nhân ba (x3) tốc độ tu luyện & +25% Sát thương khi Đánh Boss',
      'Tặng ngay 80 Đan Dược + 15 Độ Kiếp Phù',
      'Mở khóa miễn phí Mô Hình 2D "Tử Tiêu Đạo Tôn (Lôi Đạo Tộc)"',
      'Hiệu ứng Tên Bình Luận Thất Sắc Cầu Vồng Vũ Trụ'
    ],
    bonusItems: { linhThach: 0, danDuoc: 80, doKiepPhu: 15 },
    freeSkinId: 'skin_purple_sage'
  }
];

// Mỗi Skin thuộc một Tộc / Hệ riêng biệt với khí lực, vũ khí, phụ kiện cánh/pháp bảo và chiêu thức riêng!
const SKINS = [
  {
    id: 'skin_default',
    name: 'Thanh Vân Kiếm Khách',
    faction: 'sword',
    factionName: 'Kiếm Tộc',
    backAccessory: 'sword_sheath',
    weaponType: 'sword',
    tag: 'Phàm Phẩm',
    description: 'Đệ tử Kiếm Tộc chính tông. Sau lưng đeo Thanh Phong Kiếm Hạp, xung quanh có kiếm khí hộ thể, vung kiếm chém Trảm Phong Kiếm Quyết.',
    image: '/assets/skins/skin_default.jpg',
    standingImage: '/assets/skins/standing_default.jpg',
    robePrimary: '#1e293b',
    robeSecondary: '#334155',
    trimColor: '#38bdf8',
    hairColor: '#0f172a',
    eyeColor: '#38bdf8',
    auraColor: '#38bdf8',
    secondaryColor: '#bae6fd',
    price: 0,
    priceLinhThach: 0,
    currency: 'linhThach',
    rarity: 'Phàm Phẩm',
    bonusPower: 0
  },
  {
    id: 'skin_white_sword',
    name: 'Bạch Y Kiếm Tiên',
    faction: 'sword',
    factionName: 'Kiếm Tộc',
    backAccessory: 'sword_wings',
    weaponType: 'jade_sword',
    tag: 'Linh Phẩm',
    description: 'Kiếm Tiên tuyệt đại của Kiếm Tộc! Sau lưng triển khai Quang Kiếm Dực và phi kiếm lơ lửng, vung kiếm xuất Vạn Kiếm Quy Tông.',
    image: '/assets/skins/skin_white_sword.jpg',
    standingImage: '/assets/skins/standing_white_sword.jpg',
    robePrimary: '#f1f5f9',
    robeSecondary: '#cbd5e1',
    trimColor: '#06b6d4',
    hairColor: '#e2e8f0',
    eyeColor: '#22d3ee',
    auraColor: '#22d3ee',
    secondaryColor: '#e0f2fe',
    price: 150,
    priceLinhThach: 300,
    currency: 'linhThach',
    rarity: 'Linh Phẩm',
    bonusPower: 450
  },
  {
    id: 'skin_blood_demon',
    name: 'Cửu U Huyết Ma Tổ',
    faction: 'demon',
    factionName: 'Ma Tộc',
    backAccessory: 'demon_wings',
    weaponType: 'dark_claw',
    tag: 'Thần Phẩm',
    description: 'Chí tôn Ma Tộc! Đằng sau cuồn cuộn Hắc Ám Ma Khí và Đôi Cánh Ác Ma Huyết Dực vỗ mạnh, hai tay tụ hắc viêm tung Cửu U Ma Chưởng!',
    image: '/assets/skins/skin_blood_demon.jpg',
    standingImage: '/assets/skins/standing_blood_demon.jpg',
    robePrimary: '#1c090d',
    robeSecondary: '#450a0a',
    trimColor: '#ef4444',
    hairColor: '#cbd5e1',
    eyeColor: '#ff1e42',
    auraColor: '#ef4444',
    secondaryColor: '#7f1d1d',
    price: 900,
    priceLinhThach: 1200,
    currency: 'linhThach',
    rarity: 'Thần Phẩm',
    bonusPower: 3200
  },
  {
    id: 'skin_ma_thien_de',
    name: 'Hắc Viêm Ma Tôn',
    faction: 'demon',
    factionName: 'Ma Tộc',
    backAccessory: 'demon_wings',
    weaponType: 'dark_claw',
    tag: 'Ảnh Động GIF',
    description: 'Ma Tôn tọa thiền luyện hóa hắc viêm ma hỏa, khi hiện thân vung trường thương giữa pháp luân ma văn xoay chuyển (Skin Ảnh Động GIF)!',
    image: '/assets/thuymac/skins/ma_ton_sit.gif',
    standingImage: '/assets/thuymac/skins/ma_ton_stand.gif',
    robePrimary: '#1c090d',
    robeSecondary: '#450a0a',
    trimColor: '#b45366',
    hairColor: '#1c1917',
    eyeColor: '#f87171',
    auraColor: '#b91c3b',
    secondaryColor: '#fca5a5',
    price: 1350,
    priceLinhThach: 1800,
    currency: 'linhThach',
    rarity: 'Chí Tôn',
    bonusPower: 5000
  },
  {
    id: 'skin_purple_sage',
    name: 'Tử Tiêu Lôi Đạo Tôn',
    faction: 'thunder_dao',
    factionName: 'Lôi Đạo Tộc',
    backAccessory: 'thunder_drum_halo',
    weaponType: 'talisman_palm',
    tag: 'Tiên Phẩm',
    description: 'Đại năng Lôi Đạo Tộc! Sau lưng xoay chuyển Bát Quái Lôi Cổ & dải lụa tiên thiên, kết ấn đẩy Cửu Thiên Thần Lôi Chưởng!',
    image: '/assets/skins/skin_purple_sage.jpg',
    standingImage: '/assets/skins/standing_purple_sage.jpg',
    robePrimary: '#3b0764',
    robeSecondary: '#581c87',
    trimColor: '#facc15',
    hairColor: '#1e1b4b',
    eyeColor: '#c084fc',
    auraColor: '#a855f7',
    secondaryColor: '#fde047',
    price: 450,
    priceLinhThach: 650,
    currency: 'linhThach',
    rarity: 'Tiên Phẩm',
    bonusPower: 1200
  },
  {
    id: 'skin_golden_emperor',
    name: 'Hoàng Kim Long Đế',
    faction: 'dragon',
    factionName: 'Long Tộc',
    backAccessory: 'dragon_wings',
    weaponType: 'dragon_halberd',
    tag: 'Chí Tôn',
    description: 'Đế Vương Long Tộc! Đôi Cánh Kim Long Vũ sải rộng sau lưng cùng Chân Long Hộ Thể, vung Thần Kích & tung Chân Long Phá Thiên Chưởng!',
    image: '/assets/skins/skin_golden_emperor.jpg',
    standingImage: '/assets/skins/standing_golden_emperor.jpg',
    robePrimary: '#78350f',
    robeSecondary: '#b45309',
    trimColor: '#fde047',
    hairColor: '#1c1917',
    eyeColor: '#facc15',
    auraColor: '#f59e0b',
    secondaryColor: '#fef08a',
    price: 59000,
    priceLinhThach: 2500,
    currency: 'linhThach',
    rarity: 'Chí Tôn',
    bonusPower: 8500
  },
  {
    id: 'skin_cosmos_god',
    name: 'Đạp Thiên Cổ Thần',
    faction: 'cosmos',
    factionName: 'Cổ Thần Tộc',
    backAccessory: 'celestial_six_wings',
    weaponType: 'cosmos_blade',
    tag: 'Siêu Thoát',
    description: 'Chúa tể Cổ Thần Tộc! Sáu Cánh Tinh Hà Vũ Trụ vỗ nhịp sau lưng cùng tinh vân hỗn độn, vừa vung Tinh Không Thần Đao vừa giáng Đạp Thiên Cự Chưởng!',
    image: '/assets/thuymac/skins/cosmos_god_sit.gif',
    standingImage: '/assets/thuymac/skins/cosmos_god_stand.gif',
    robePrimary: '#0f172a',
    robeSecondary: '#311042',
    trimColor: '#e879f9',
    hairColor: '#f8fafc',
    eyeColor: '#f0abfc',
    auraColor: '#e879f9',
    secondaryColor: '#38bdf8',
    price: 129000,
    priceLinhThach: 5000,
    currency: 'linhThach',
    rarity: 'Siêu Thoát',
    bonusPower: 25000
  }
];

const BOSSES = [
  {
    id: 'boss_hac_long',
    group: 'Nghệ Thuật & Văn Nhân',
    modelType: 'ink_dragon',
    name: 'Hắc Long Họa Cổ',
    title: 'Thủy Mặc Cổ Long Vương',
    image: '/assets/thuymac/bosses/boss_hac_long.png',
    minRealmId: 0,
    recommendedPower: 220,
    maxHp: 2800,
    attack: 62,
    color: '#1e293b',
    secondaryColor: '#f59e0b',
    attackName: 'Mặc Long Phệ Thiên',
    skills: ['ink_claw_rend', 'ancient_scroll_roar', 'black_dragon_coil'],
    description: 'Cự long thủy mặc bước ra từ cổ họa nghìn năm, mắt rực kim quang, móng vuốt rỉ mực đen cùng hàng vạn lá bùa cổ bay lượn.',
    rewards: { exp: 260, linhThach: 25, danDuoc: 3, doKiepPhu: 1 }
  },
  {
    id: 'boss_mac_diep',
    group: 'Nghệ Thuật & Văn Nhân',
    modelType: 'ink_butterfly',
    name: 'Mặc Điệp Tiên Tử',
    title: 'Hồ Điệp Mực Tàu',
    image: '/assets/thuymac/bosses/boss_mac_diep.png',
    minRealmId: 0,
    recommendedPower: 180,
    maxHp: 2200,
    attack: 52,
    color: '#dc2626',
    secondaryColor: '#1f2937',
    attackName: 'Chu Sa Mặc Điệp Vũ',
    skills: ['ink_butterfly_fan', 'cinnabar_storm', 'silk_sleeve_slash'],
    description: 'Mỹ nhân cổ trang lơ lửng giữa hư không, đôi cánh khổng lồ kết từ vệt mực loang, giấy tuyên thành rách và đốm chu sa đỏ rực.',
    rewards: { exp: 210, linhThach: 18, danDuoc: 3, doKiepPhu: 1 }
  },
  {
    id: 'boss_cam_ma',
    group: 'Nghệ Thuật & Văn Nhân',
    modelType: 'guqin_demon',
    name: 'Cầm Ma – Vô Huyền Tông Sư',
    title: 'Âm Luật Ma Tôn',
    image: '/assets/thuymac/bosses/boss_cam_ma.png',
    minRealmId: 1,
    recommendedPower: 420,
    maxHp: 4600,
    attack: 95,
    color: '#9333ea',
    secondaryColor: '#1e1b4b',
    attackName: 'Vô Huyền Đoạn Hồn Khúc',
    skills: ['phantom_string_wave', 'ancient_rune_seal', 'soul_shatter_chord'],
    description: 'Ẩn sĩ tóc bạc tọa trên đài đá nứt vỡ, gảy cây cổ cầm không dây làm từ ngọc trắng và gỗ cháy xém, tung sóng âm tím và phù văn cổ tự.',
    rewards: { exp: 420, linhThach: 38, danDuoc: 5, doKiepPhu: 2 }
  },
  {
    id: 'boss_hoa_si',
    group: 'Nghệ Thuật & Văn Nhân',
    modelType: 'soul_painter',
    name: 'Họa Sĩ Dẫn Hồn – Bách Quỷ Quyển',
    title: 'Chủ Nhân Tranh Quỷ',
    image: '/assets/thuymac/bosses/boss_hoa_si.png',
    minRealmId: 2,
    recommendedPower: 680,
    maxHp: 7200,
    attack: 140,
    color: '#334155',
    secondaryColor: '#0f766e',
    attackName: 'Bách Quỷ Xuất Họa',
    skills: ['giant_brush_sweep', 'hundred_ghost_scroll', 'soul_ink_bind'],
    description: 'Yêu ma dáng dấp thư sinh cầm cự bút lông rỉ mực, sau lưng cuộn tranh Bách Quỷ dài vô tận mở ra triệu hồi bóng ma thủy mặc.',
    rewards: { exp: 650, linhThach: 55, danDuoc: 8, doKiepPhu: 2 }
  },
  {
    id: 'boss_bach_hac',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'paper_crane',
    name: 'Bạch Hạc Thiên Sơn',
    title: 'Hạc Giấy Phù Chú',
    image: '/assets/thuymac/bosses/boss_bach_hac.png',
    minRealmId: 2,
    recommendedPower: 950,
    maxHp: 9800,
    attack: 175,
    color: '#06b6d4',
    secondaryColor: '#eab308',
    attackName: 'Vạn Phù Hàn Băng Vũ',
    skills: ['talisman_feather_rain', 'jade_frost_gale', 'celestial_crane_dive'],
    description: 'Tiên hạc khổng lồ kết từ hàng ngàn lá bùa vàng cổ, viền lông cánh rực sáng hàn băng xanh ngọc vừa thanh tao vừa áp bức.',
    rewards: { exp: 880, linhThach: 75, danDuoc: 10, doKiepPhu: 3 }
  },
  {
    id: 'boss_huyen_vu',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'stone_tortoise',
    name: 'Huyền Vũ Cốt Đảo',
    title: 'Rùa Đá Cổ Tự',
    image: '/assets/thuymac/bosses/boss_huyen_vu.png',
    minRealmId: 3,
    recommendedPower: 1800,
    maxHp: 18500,
    attack: 290,
    color: '#10b981',
    secondaryColor: '#64748b',
    attackName: 'Cổ Đảo Trấn Địa',
    skills: ['stone_serpent_fang', 'ancient_temple_quake', 'jade_rune_fortress'],
    description: 'Thần rùa khổng lồ mang cả ngôi cổ tự đổ nát và rễ cổ thụ trên mai, đầu đuôi hóa cự xà đá rêu phong phát sáng cổ tự.',
    rewards: { exp: 1600, linhThach: 120, danDuoc: 16, doKiepPhu: 4 }
  },
  {
    id: 'boss_cuu_vi',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'nine_tail_fox',
    name: 'Cửu Vĩ Tuyết Hồ – Bỉ Ngạn',
    title: 'Yêu Hồ Bỉ Ngạn Hỏa',
    image: '/assets/thuymac/bosses/boss_cuu_vi.png',
    minRealmId: 4,
    recommendedPower: 3400,
    maxHp: 34000,
    attack: 520,
    color: '#e11d48',
    secondaryColor: '#f8fafc',
    attackName: 'Cửu Vĩ Bỉ Ngạn Phần Thiên',
    skills: ['higanbana_tail_whip', 'snow_illusion_veil', 'crimson_lily_inferno'],
    description: 'Hồ ly chín đuôi lông trắng như tuyết, mắt bịt lụa kim tuyến, đầu chín chiếc đuôi rực cháy ngọn lửa hoa bỉ ngạn đỏ thẫm.',
    rewards: { exp: 3200, linhThach: 200, danDuoc: 25, doKiepPhu: 6 }
  },
  {
    id: 'boss_hy_khuc',
    group: 'Tà Dị & Hư Không',
    modelType: 'opera_puppet',
    name: 'Hý Khúc Khôi Lỗi',
    title: 'Rối Kịch Cổ Quỷ Dị',
    image: '/assets/thuymac/bosses/boss_hy_khuc.png',
    minRealmId: 5,
    recommendedPower: 6500,
    maxHp: 68000,
    attack: 920,
    color: '#b91c1c',
    secondaryColor: '#cbd5e1',
    attackName: 'Thiên Ti Đoạn Hồn Kịch',
    skills: ['silver_thread_snare', 'cracked_mask_shriek', 'crimson_opera_dance'],
    description: 'Rối tuồng cổ khổng lồ khoác hý phục đỏ thêu rồng vàng, mặt sứ nứt nẻ vẽ mặt nạ kinh kịch, khớp tay nối trời bằng tơ bạc phát sáng.',
    rewards: { exp: 6500, linhThach: 350, danDuoc: 40, doKiepPhu: 10 }
  },
  {
    id: 'boss_luu_ly',
    group: 'Tà Dị & Hư Không',
    modelType: 'demon_buddha',
    name: 'Lưu Ly Phật – Diện Ma',
    title: 'Thiên Thủ Ma Phật',
    image: '/assets/thuymac/bosses/boss_luu_ly.png',
    minRealmId: 7,
    recommendedPower: 18000,
    maxHp: 185000,
    attack: 2400,
    color: '#7c3aed',
    secondaryColor: '#f59e0b',
    attackName: 'Thiên Thủ Ma Nhãn Diệt Kiếp',
    skills: ['thousand_jade_palms', 'split_face_void_gaze', 'broken_lotus_wrath'],
    description: 'Tượng Phật nghìn tay ngọc lưu ly tọa đài sen vàng vỡ, khuôn mặt nứt làm đôi để lộ hào quang tím đen và con mắt thứ ba ma dị.',
    rewards: { exp: 18000, linhThach: 600, danDuoc: 80, doKiepPhu: 18 }
  },
  {
    id: 'boss_nguyet_lao',
    group: 'Tà Dị & Hư Không',
    modelType: 'dark_matchmaker',
    name: 'Nguyệt Lão Hắc Diện',
    title: 'Người Dệt Tơ Đỏ Huyết Nguyệt',
    image: '/assets/thuymac/bosses/boss_nguyet_lao.png',
    minRealmId: 9,
    recommendedPower: 48000,
    maxHp: 520000,
    attack: 6200,
    color: '#991b1b',
    secondaryColor: '#475569',
    attackName: 'Huyết Nguyệt Vạn Kiếm Tơ Trận',
    skills: ['scarlet_thread_web', 'broken_sword_barrage', 'blood_moon_verdict'],
    description: 'Đứng trên mặt trăng khuyết màu máu, khoác trường bào xám tro, điều khiển hàng vạn sợi tơ đỏ quấn quanh các thanh cổ kiếm gãy.',
    rewards: { exp: 45000, linhThach: 1200, danDuoc: 150, doKiepPhu: 30 }
  },
  {
    id: 'boss_ma_lang',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'hellfire_wolf',
    name: 'Ma Lang Hỏa Thần',
    title: 'U Minh Địa Ngục Yêu Vương',
    image: '/assets/thuymac/boss_ma_lang.png',
    minRealmId: 0,
    recommendedPower: 120,
    maxHp: 1800,
    attack: 48,
    color: '#2dd4bf',
    secondaryColor: '#0f766e',
    attackName: 'Lửa Địa Ngục',
    skills: ['hellfire_claw', 'hellfire_breath', 'lunge_bite'],
    description: 'Thần thú Ma Lang chín đuôi rực cháy Lửa Địa Ngục thanh lam, sở hữu tuyệt kỹ Cào Lửa Địa Ngục, Thổi Lửa Địa Ngục và Lao Tới Cắn Xé.',
    rewards: { exp: 160, linhThach: 15, danDuoc: 2, doKiepPhu: 1 }
  },
  {
    id: 'boss_tinh_ha',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'star_tiger',
    name: 'Tinh Hà Bạch Hổ',
    title: 'Tứ Tượng Tinh Quân',
    image: '/assets/thuymac/bosses/boss_tinh_ha.svg',
    minRealmId: 10,
    recommendedPower: 62000,
    maxHp: 660000,
    attack: 7600,
    color: '#60a5fa',
    secondaryColor: '#e0f2fe',
    avatarEmoji: '🐅',
    attackName: 'Tinh Tú Bạch Hổ Trảo',
    skills: ['starlight_claw', 'astral_roar', 'white_tiger_meteor'],
    description: 'Bạch hổ khổng lồ khoác giáp tinh tú, vằn lưng phát sáng như bản đồ ngân hà và móng vuốt xé rách màn đêm.',
    rewards: { exp: 58000, linhThach: 1500, danDuoc: 170, doKiepPhu: 34 }
  },
  {
    id: 'boss_loi_dinh',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'storm_qilin',
    name: 'Lôi Đình Kỳ Lân',
    title: 'Thiên Lôi Cổ Thú',
    image: '/assets/thuymac/bosses/boss_loi_dinh.svg',
    minRealmId: 12,
    recommendedPower: 80000,
    maxHp: 840000,
    attack: 9600,
    color: '#38bdf8',
    secondaryColor: '#fde047',
    avatarEmoji: '🦄',
    attackName: 'Cửu Tiêu Lôi Giáng',
    skills: ['thunder_horn', 'stormhoof_crush', 'nine_sky_bolt'],
    description: 'Kỳ lân giáp lam có sừng kết từ sét vàng, bốn vó đạp lên mây giông và để lại những vòng lôi quang rực sáng.',
    rewards: { exp: 72000, linhThach: 1800, danDuoc: 190, doKiepPhu: 38 }
  },
  {
    id: 'boss_thanh_loan',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'jade_phoenix',
    name: 'Thanh Loan Niết Bàn',
    title: 'Phượng Hoàng Bích Hỏa',
    image: '/assets/thuymac/bosses/boss_thanh_loan.svg',
    minRealmId: 14,
    recommendedPower: 104000,
    maxHp: 1080000,
    attack: 12400,
    color: '#34d399',
    secondaryColor: '#fb7185',
    avatarEmoji: '🦅',
    attackName: 'Bích Hỏa Niết Bàn',
    skills: ['jade_feather_storm', 'phoenix_flare', 'rebirth_sunfall'],
    description: 'Thần điểu lông ngọc xanh lục điểm lửa hồng, đôi cánh xòe thành quầng mặt trời và đuôi dài rực cháy.',
    rewards: { exp: 94000, linhThach: 2200, danDuoc: 220, doKiepPhu: 42 }
  },
  {
    id: 'boss_bat_tuc',
    group: 'Tà Dị & Hư Không',
    modelType: 'marsh_wraith',
    name: 'Bát Túc U Minh',
    title: 'Quỷ Chủ Đầm Sương',
    image: '/assets/thuymac/bosses/boss_bat_tuc.svg',
    minRealmId: 16,
    recommendedPower: 132000,
    maxHp: 1380000,
    attack: 15800,
    color: '#a78bfa',
    secondaryColor: '#22d3ee',
    avatarEmoji: '🕷️',
    attackName: 'U Minh Bát Túc Phược',
    skills: ['mist_web_bind', 'spectral_fang', 'black_marsh_rise'],
    description: 'Quỷ nhện tám chân lơ lửng trong đầm sương tím, các khớp xương phủ giáp đen và bụng phát sáng như mắt quỷ.',
    rewards: { exp: 120000, linhThach: 2600, danDuoc: 250, doKiepPhu: 48 }
  },
  {
    id: 'boss_moc_than',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'ancient_tree',
    name: 'Mộc Thần Vạn Tuế',
    title: 'Cổ Thụ Trấn Giới',
    image: '/assets/thuymac/bosses/boss_moc_than.svg',
    minRealmId: 18,
    recommendedPower: 168000,
    maxHp: 1760000,
    attack: 19800,
    color: '#4ade80',
    secondaryColor: '#facc15',
    avatarEmoji: '🌳',
    attackName: 'Vạn Mộc Táng Thiên',
    skills: ['root_cage', 'ancient_bark_wall', 'verdant_worldfall'],
    description: 'Cổ thụ hóa thân thành thần tướng rêu phong, sừng cành vươn cao, rễ lớn quấn quanh lõi ngọc vàng.',
    rewards: { exp: 152000, linhThach: 3100, danDuoc: 280, doKiepPhu: 54 }
  },
  {
    id: 'boss_kiem_linh',
    group: 'Nghệ Thuật & Văn Nhân',
    modelType: 'sword_spirit',
    name: 'Vạn Kiếm Linh Hoàng',
    title: 'Kiếm Linh Thượng Cổ',
    image: '/assets/thuymac/bosses/boss_kiem_linh.svg',
    minRealmId: 20,
    recommendedPower: 210000,
    maxHp: 2200000,
    attack: 24800,
    color: '#f8fafc',
    secondaryColor: '#818cf8',
    avatarEmoji: '⚔️',
    attackName: 'Vạn Kiếm Quy Tông',
    skills: ['flying_sword_rain', 'spirit_blade_ring', 'sword_heart_cleave'],
    description: 'Linh thể giáp bạc được tạo từ hàng ngàn lưỡi kiếm, lõi ngực là thanh cổ kiếm lam đang bừng sáng.',
    rewards: { exp: 188000, linhThach: 3700, danDuoc: 320, doKiepPhu: 60 }
  },
  {
    id: 'boss_hac_thuy',
    group: 'Tà Dị & Hư Không',
    modelType: 'void_whale',
    name: 'Hắc Thủy Côn Bằng',
    title: 'Cự Thú Nuốt Tinh Hà',
    image: '/assets/thuymac/bosses/boss_hac_thuy.svg',
    minRealmId: 22,
    recommendedPower: 260000,
    maxHp: 2720000,
    attack: 30800,
    color: '#1e3a8a',
    secondaryColor: '#67e8f9',
    avatarEmoji: '🐋',
    attackName: 'Hắc Hải Thôn Tinh',
    skills: ['void_tide', 'abyssal_tailfall', 'star_swallow'],
    description: 'Côn Bằng khổng lồ mang vân sao xanh trên thân, vây như cánh trời và một xoáy đen mở ra giữa trán.',
    rewards: { exp: 230000, linhThach: 4400, danDuoc: 360, doKiepPhu: 68 }
  },
  {
    id: 'boss_hoang_kim',
    group: 'Thần Thú & Cổ Vật',
    modelType: 'golden_arhat',
    name: 'Hoàng Kim Pháp Tướng',
    title: 'Cổ Phật Trấn Ma',
    image: '/assets/thuymac/bosses/boss_hoang_kim.svg',
    minRealmId: 24,
    recommendedPower: 320000,
    maxHp: 3360000,
    attack: 38000,
    color: '#fbbf24',
    secondaryColor: '#fb923c',
    avatarEmoji: '🛕',
    attackName: 'Kim Cang Phục Ma Ấn',
    skills: ['golden_palm_seal', 'lotus_ring_burst', 'vajra_judgment'],
    description: 'Pháp tướng hộ pháp bằng vàng cổ, sau đầu là vòng sen nhiều cánh và trước ngực khắc phù văn đỏ.',
    rewards: { exp: 280000, linhThach: 5200, danDuoc: 400, doKiepPhu: 76 }
  },
  {
    id: 'boss_thien_de',
    group: 'Tà Dị & Hư Không',
    modelType: 'celestial_emperor',
    name: 'Thiên Đế Vô Diện',
    title: 'Chủ Tể Thiên Môn',
    image: '/assets/thuymac/bosses/boss_thien_de.svg',
    minRealmId: 27,
    recommendedPower: 400000,
    maxHp: 4200000,
    attack: 47000,
    color: '#c084fc',
    secondaryColor: '#f9a8d4',
    avatarEmoji: '👑',
    attackName: 'Thiên Môn Tịch Diệt',
    skills: ['imperial_void_scepter', 'heaven_gate_crush', 'faceless_verdict'],
    description: 'Đế quân khoác trường bào tím hư không, gương mặt là mặt nạ trắng trống rỗng, tay cầm quyền trượng thiên môn.',
    rewards: { exp: 340000, linhThach: 6200, danDuoc: 440, doKiepPhu: 86 }
  },
  {
    id: 'boss_hon_nguyen',
    group: 'Tà Dị & Hư Không',
    modelType: 'primordial_chaos',
    name: 'Hỗn Nguyên Vô Cực',
    title: 'Cổ Thần Khai Thiên',
    image: '/assets/thuymac/bosses/boss_hon_nguyen.svg',
    minRealmId: 30,
    recommendedPower: 500000,
    maxHp: 5400000,
    attack: 60000,
    color: '#e879f9',
    secondaryColor: '#fef08a',
    avatarEmoji: '☯️',
    attackName: 'Vô Cực Khai Thiên',
    skills: ['chaos_orb', 'primordial_cleave', 'world_splitter'],
    description: 'Cổ thần khổng lồ nửa thân chìm trong hỗn mang, hai luồng âm dương xoay quanh khối tinh thể khai thiên.',
    rewards: { exp: 420000, linhThach: 8000, danDuoc: 500, doKiepPhu: 100 }
  },
  {
    id: 'boss_void_thunder_dragon',
    group: 'Tà Dị & Hư Không',
    modelType: 'void_thunder_dragon',
    name: 'Hư Không Lôi Long Đế',
    title: 'Thiên Kiếp Hư Không Long Hoàng',
    image: '/assets/thuymac/bosses/boss_void_thunder_dragon_idle.gif',
    clawImage: '/assets/thuymac/bosses/boss_void_thunder_dragon_claw.gif',
    castImage: '/assets/thuymac/bosses/boss_void_thunder_dragon_cast.gif',
    minRealmId: 2,
    recommendedPower: 1200,
    maxHp: 6800,
    attack: 220,
    color: '#38bdf8',
    secondaryColor: '#a855f7',
    avatarEmoji: '⚡',
    attackName: 'Hư Không Thiên Lôi Diệt Thế',
    skills: ['void_thunder_vortex', 'void_thunder_burst', 'void_thunder_shatter', 'void_thunder_pillar'],
    description: 'Long Đế mang chiến giáp hư không và đôi cánh tinh thể thiên lôi, điều khiển 4 tuyệt kỹ lôi đình tím-lam hủy diệt mọi tu sĩ vượt cấp.',
    rewards: { exp: 650, linhThach: 85, danDuoc: 8, doKiepPhu: 3 }
  }
].sort((first, second) => first.recommendedPower - second.recommendedPower);

const STORIES = [
  // ==================== TRUYỆN CHỮ (NOVELS) ====================
  {
    id: 'story_tien_nghich',
    type: 'novel',
    title: 'Tiên Nghịch: Nhất Niệm Đạp Thiên',
    subtitle: 'Truyện Chữ Kinh Điển',
    author: 'Nhĩ Căn',
    cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    banner: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1400&q=80',
    genres: ['Tiên Hiệp', 'Huyền Huyễn', 'Độ Kiếp'],
    status: 'Đang ra',
    wordCount: '6.5M chữ',
    rating: 4.9,
    views: 358450,
    isFeatured: true,
    description: 'Thuận là phàm, nghịch mới là tiên! Thiếu niên Vương Lâm tư chất bình thường nhưng mang trong mình ý chí bất khuất, từng bước từ Ngưng Khí Kỳ vượt Thiên Nhân Suy Kiếp tiến thẳng tới Đạp Thiên Cảnh!',
    chapters: [
      {
        id: 'chap_tn_1',
        number: 1,
        title: 'Chương 1: Ly biệt cố hương, bước vào Hằng Nhạc Phái',
        isVipEarly: false,
        releaseAt: pastHours(120),
        createdAt: pastHours(120),
        content: `Màn sương sớm phủ mờ dãy núi Hằng Nhạc hùng vĩ. Vương Lâm đứng trước cổng sơn môn cao vút chạm tới tầng mây, trong lòng trào dâng nỗi niềm khó tả.\n\nTừ một thiếu niên nơi thôn trang nghèo khó, nhờ tấm lệnh bài gia tộc mà hắn có cơ hội tham gia khảo hạch nhập môn. Trên bầu trời, từng đạo cầu vồng kiếm quang xé gió lao đi, đó chính là những tu sĩ Ngưng Khí Kỳ và Trúc Cơ Kỳ trong truyền thuyết!\n\n"Cha, mẹ... Thiết Trụ nhất định sẽ trở thành tiên nhân, làm rạng danh gia tộc!"\n\nHắn nắm chặt viên hạt châu thần bí Thiên Nghịch Châu giấu trước ngực. Không một ai biết rằng, viên đá tưởng chừng vô dụng ấy lại ẩn chứa bí mật kinh thiên động địa có thể nghịch chuyển càn khôn, mở ra con đường bước lên Tứ Bộ Đạp Thiên...`
      },
      {
        id: 'chap_tn_2',
        number: 2,
        title: 'Chương 2: Thiên Nghịch Châu thức tỉnh, Ngưng Khí tầng một!',
        isVipEarly: false,
        releaseAt: pastHours(72),
        createdAt: pastHours(72),
        content: `Đêm khuya tĩnh mịch nơi hậu sơn, ánh trăng bạc chiếu xuống dòng suối lạnh buốt. Vương Lâm khoanh chân ngồi thiền trên tảng đá xanh, hai mắt nhắm nghiền.\n\nBỗng nhiên, Thiên Nghịch Châu trước ngực tỏa ra luồng hào quang trắng ngà dịu nhẹ. Một không gian mộng ảo vô biên mở ra trong tâm thức hắn! Thời gian bên trong dường như trôi nhanh gấp mười lần thế giới bên ngoài!\n\nLinh khí thiên địa từ bốn phương tám hướng hóa thành dòng xoáy cuồn cuộn tiến vào đan điền. "Ngưng Khí tầng thứ nhất... thành rồi!"`
      },
      {
        id: 'chap_tn_3',
        number: 3,
        title: 'Chương 3 [VIP ĐỌC SỚM]: Cổ Thần Chi Địa – Bí ẩn Lôi Kiếp!',
        isVipEarly: true,
        releaseAt: futureHours(48),
        createdAt: pastHours(2),
        content: `[CHƯƠNG ĐẶC QUYỀN VIP ĐỌC TRƯỚC THỜI GIAN]\n\nBầu trời Tu Ma Hải đột ngột tối sầm, vạn dặm mây đen cuồn cuộn tạo thành con mắt khổng lồ nhìn chằm chằm xuống mặt đất!\n\n"Đó là... Tử Tiêu Thần Lôi trong truyền thuyết sao?!" Các tu sĩ Kết Đan Kỳ xung quanh đều tái mặt lùi lại hàng chục dặm.\n\nGiữa trung tâm cơn lốc linh khí, bóng dáng Vương Lâm mặc hắc bào tóc trắng bay phần phật, khoanh chân lơ lửng giữa hư không. Cực Cảnh Thần Thức của hắn bùng nổ, hóa thành thanh kiếm vô hình chém thẳng lên tầng mây thứ chín!`
      }
    ]
  },
  {
    id: 'story_pham_nhan',
    type: 'novel',
    title: 'Phàm Nhân Tu Tiên: Tiên Giới Thiên',
    subtitle: 'Truyện Chữ Tu Tiên',
    author: 'Vong Ngữ',
    cover: 'https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=600&q=80',
    banner: 'https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=1400&q=80',
    genres: ['Tiên Hiệp', 'Luyện Đan', 'Kiếm Đạo'],
    status: 'Đang ra',
    wordCount: '7.4M chữ',
    rating: 4.9,
    views: 296400,
    isFeatured: true,
    description: 'Tiểu tử sơn thôn Hàn Lập tình cờ nhặt được Chưởng Thiên Bình bí ẩn, dựa vào sự cẩn trọng tuyệt đối để luyện đan, bố trận, phi thăng Tiên Giới.',
    chapters: [
      {
        id: 'chap_pn_1',
        number: 1,
        title: 'Chương 1: Chiếc bình nhỏ màu xanh bí ẩn',
        isVipEarly: false,
        releaseAt: pastHours(96),
        createdAt: pastHours(96),
        content: `Dưới ánh trăng non, Hàn Lập cẩn thận khép chặt cửa phòng luyện công, lấy từ trong túi áo ra một chiếc bình nhỏ màu xanh lục bám đầy hoa văn cổ xưa.\n\nKhi một giọt lục dịch rơi xuống gốc Hoàng Tinh Thảo mới một năm tuổi, nhành cây vươn dài với tốc độ mắt thường nhìn thấy được!`
      },
      {
        id: 'chap_pn_2',
        number: 2,
        title: 'Chương 2 [VIP ĐỌC SỚM]: Thanh Trúc Phong Vân Kiếm đại thành!',
        isVipEarly: true,
        releaseAt: futureHours(36),
        createdAt: pastHours(1),
        content: `[CHƯƠNG ĐẶC QUYỀN VIP ĐỌC TRƯỚC THỜI GIAN]\n\nBảy mươi hai thanh Thanh Trúc Phong Vân Kiếm đồng loạt ngâm vang! Từng sợi Hồ Lôi Kim Điện đan xen tạo thành Đại Canh Kiếm Trận bao phủ cả một vùng sơn cốc.`
      }
    ]
  },
  {
    id: 'story_quang_am',
    type: 'novel',
    title: 'Quang Âm Chi Ngoại',
    subtitle: 'Huyền Huyễn Dị Giới',
    author: 'Nhĩ Căn',
    cover: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=600&q=80',
    banner: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80',
    genres: ['Tiên Hiệp', 'Sinh Tồn', 'Huyền Huyễn'],
    status: 'Đang ra',
    wordCount: '4.2M chữ',
    rating: 4.9,
    views: 245200,
    isFeatured: false,
    description: 'Thiên địa là vạn vật lữ quán, quang âm là bách đại quá khách. Hứa Thanh bước đi giữa thế giới tàn khốc đầy dị chất thần linh.',
    chapters: [
      {
        id: 'chap_qa_1',
        number: 1,
        title: 'Chương 1: Phế tích dưới ánh mắt Thần Linh',
        isVipEarly: false,
        releaseAt: pastHours(110),
        createdAt: pastHours(110),
        content: `Mưa máu rơi tầm tã xuống khu phế tích lạnh lẽo. Thiếu niên Hứa Thanh lặng lẽ nắm chặt con dao găm bằng xương đen...`
      }
    ]
  },

  // ==================== TRUYỆN TRANH (MANHUA / COMICS) ====================
  {
    id: 'comic_kiem_tien_quy_lai',
    type: 'comic',
    title: 'Bạch Y Kiếm Tiên Quy Lai (Truyện Tranh Màu)',
    subtitle: 'Manhua Tu Tiên Full Màu',
    author: 'Thiên Đạo Họa Các',
    cover: '/assets/skins/standing_white_sword.jpg',
    banner: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1400&q=80',
    genres: ['Truyện Tranh', 'Kiếm Đạo', 'Tiên Hiệp'],
    status: 'Đang ra',
    wordCount: 'Manhua 4K',
    rating: 5.0,
    views: 412800,
    isFeatured: true,
    description: '[TRUYỆN TRANH MÀU] Kiếm Tiên đệ nhất thiên hạ trọng sinh trở lại thời niên thiếu! Từng khung tranh kiếm khí mãn nhãn từ lúc nhập định đài sen đến đại chiến Ma Tổ!',
    chapters: [
      {
        id: 'chap_cm1_1',
        number: 1,
        title: 'Chap 1: Bát Kiếm Tề Phi — Kiếm Tiên Xuất Quan!',
        isVipEarly: false,
        releaseAt: pastHours(48),
        createdAt: pastHours(48),
        content: 'Truyện tranh chương 1',
        pages: [
          {
            imageUrl: '/assets/skins/skin_white_sword.jpg',
            caption: 'Trên đỉnh Ngọc Liên Phong vạn trượng, Bạch Y Kiếm Tiên tĩnh tọa suốt ba trăm năm, tám thanh tiên kiếm hộ đạo ngân vang...'
          },
          {
            imageUrl: '/assets/skins/standing_white_sword.jpg',
            caption: '"Kẻ nào dám phạm sơn môn Thanh Vân?!" — Một kiếm rút ra, hàn quang chiếu rọi mười chín châu!'
          },
          {
            imageUrl: '/assets/skins/boss_dragon.jpg',
            caption: 'Trên bầu trời hắc ám, Thiên Kiếp Lôi Viêm Long gầm vang xé toạc tầng mây lao xuống!'
          }
        ]
      },
      {
        id: 'chap_cm1_2',
        number: 2,
        title: 'Chap 2 [VIP SỚM]: Đại Chiến Huyết Ma Cổ Tổ!',
        isVipEarly: true,
        releaseAt: futureHours(48),
        createdAt: pastHours(2),
        content: 'Truyện tranh VIP chương 2',
        pages: [
          {
            imageUrl: '/assets/skins/standing_blood_demon.jpg',
            caption: '[CHAP VIP ĐỌC SỚM] Huyết Ma Cổ Tổ từ Tu Ma Hải bước ra, hắc khí ngập trời chấn động thiên địa!'
          },
          {
            imageUrl: '/assets/skins/standing_cosmos_god.jpg',
            caption: 'Giữa thời khắc sinh tử, Cổ Thần Đạp Thiên hàng lâm, một kiếm chém đứt tinh hà!'
          }
        ]
      }
    ]
  },
  {
    id: 'comic_dai_de_dap_thien',
    type: 'comic',
    title: 'Đạp Thiên Cổ Thần Ký (Manhua)',
    subtitle: 'Manhua Huyền Huyễn',
    author: 'Tinh Hà Studio',
    cover: '/assets/skins/standing_cosmos_god.jpg',
    banner: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1400&q=80',
    genres: ['Truyện Tranh', 'Huyền Huyễn', 'Độ Kiếp'],
    status: 'Đang ra',
    wordCount: 'Manhua 4K',
    rating: 4.9,
    views: 329000,
    isFeatured: true,
    description: '[TRUYỆN TRANH MÀU] Cuộc chiến giữa các chủng tộc thượng cổ: Long Tộc Kim Đế, Tử Tiêu Đạo Tôn và Đạp Thiên Cổ Thần tranh đoạt Thiên Mệnh!',
    chapters: [
      {
        id: 'chap_cm2_1',
        number: 1,
        title: 'Chap 1: Long Đế Giáng Lâm Hoàng Kim Điện',
        isVipEarly: false,
        releaseAt: pastHours(72),
        createdAt: pastHours(72),
        content: 'Truyện tranh Đạp Thiên chap 1',
        pages: [
          {
            imageUrl: '/assets/skins/skin_golden_emperor.jpg',
            caption: 'Chân Long vờn quanh cửu thiên, Hoàng Kim Long Đế thức tỉnh từ giấc ngủ vạn cổ!'
          },
          {
            imageUrl: '/assets/skins/standing_golden_emperor.jpg',
            caption: 'Hoàng Kim Thần Kiếm chỉ thẳng thương khung: "Trẫm ở nơi nào, nơi đó là Thiên Đình!"'
          },
          {
            imageUrl: '/assets/skins/standing_purple_sage.jpg',
            caption: 'Tử Tiêu Lôi Đạo Tôn từ phương đông lướt tới, tử lôi quanh thân nổ vang đáp lễ!'
          }
        ]
      }
    ]
  },
  {
    id: 'comic_huyet_ma_nghich_thien',
    type: 'comic',
    title: 'Ta Là Đại Ma Đầu Thượng Cổ (Manhua)',
    subtitle: 'Manhua Ma Đạo Bá Đạo',
    author: 'Hắc Ám Đường',
    cover: '/assets/skins/standing_blood_demon.jpg',
    banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1400&q=80',
    genres: ['Truyện Tranh', 'Ma Đạo', 'Trọng Sinh'],
    status: 'Đang ra',
    wordCount: 'Manhua 4K',
    rating: 4.9,
    views: 287500,
    isFeatured: false,
    description: '[TRUYỆN TRANH MÀU] Tu luyện Cửu U Ma Công, hắc khí hóa ma dực, một chưởng nghiền nát mọi đạo mạo giả nhân giả nghĩa!',
    chapters: [
      {
        id: 'chap_cm3_1',
        number: 1,
        title: 'Chap 1: Huyết Liên Khai Nở — Ma Tổ Thức Tỉnh',
        isVipEarly: false,
        releaseAt: pastHours(36),
        createdAt: pastHours(36),
        content: 'Truyện tranh Ma Đạo chap 1',
        pages: [
          {
            imageUrl: '/assets/skins/skin_blood_demon.jpg',
            caption: 'Dưới đáy Cửu U Huyết Hải, đóa Huyết Liên mười hai cánh bừng sáng...'
          },
          {
            imageUrl: '/assets/skins/standing_blood_demon.jpg',
            caption: 'Hắc khí cuồn cuộn sau lưng kết thành đôi cánh ma thần che khuất bầu trời!'
          }
        ]
      }
    ]
  }
];

const MOVIES = [
  {
    id: 'movie_tien_nghich_3d',
    title: 'Tiên Nghịch 3D',
    subtitle: 'Xian Ni • 4K Việt Sub',
    director: 'Tencent Video',
    poster: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80',
    backdrop: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1400&q=80',
    genres: ['Hoạt Hình 3D', 'Tu Tiên', 'Hành Động', 'Đang Chiếu'],
    status: 'Đang Chiếu',
    isSingleMovie: false,
    scheduleDay: 'Thứ Hai',
    year: 2026,
    rating: 4.8,
    views: 315000,
    isFeatured: true,
    description: 'Bản chuyển thể hoạt hình 3D của kiệt tác truyện Tiên Nghịch. Vương Lâm quyết chiến Tu Ma Hải!',
    episodes: [
      {
        id: 'ep_tn_1',
        number: 76,
        title: 'Tập 76: Quyết Chiến Tu Ma Hải [Việt Sub]',
        duration: '24:15',
        isVipEarly: false,
        releaseAt: pastHours(100),
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
      },
      {
        id: 'ep_tn_3',
        number: 78,
        title: 'Tập 78 [4K VIP SỚM]: Hóa Thần Chi Chiến - Uy Chấn Tinh Không',
        duration: '28:40',
        isVipEarly: true,
        releaseAt: futureHours(48),
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'
      }
    ]
  },
  {
    id: 'movie_pham_nhan_3d',
    title: 'Phàm Nhân Tu Tiên Phần 3',
    subtitle: 'Fanren Xiu Xian Chuan SS3',
    director: 'Wonder Cat Animation',
    poster: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80',
    backdrop: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80',
    genres: ['Hoạt Hình 3D', 'Kiếm Hiệp', 'Phim Lẻ'],
    status: 'Đang Chiếu',
    isSingleMovie: true,
    scheduleDay: 'Thứ Bảy',
    year: 2026,
    rating: 4.9,
    views: 420400,
    isFeatured: true,
    description: 'Hàn Lập kết anh thành công tại Loạn Tinh Hải, đại triển Thanh Trúc Phong Vân Kiếm Trận!',
    episodes: [
      {
        id: 'ep_pn_185',
        number: 185,
        title: 'Tập 185: Nguyên Anh Sơ Thành [Việt Sub]',
        duration: '23:45',
        isVipEarly: false,
        releaseAt: pastHours(60),
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
      },
      {
        id: 'ep_pn_186',
        number: 186,
        title: 'Tập 186 [4K VIP SỚM]: Đại Chiến Thiên Lan Thánh Thú!',
        duration: '27:10',
        isVipEarly: true,
        releaseAt: futureHours(48),
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'
      }
    ]
  }
];

const QUESTS = [
  {
    id: 'q_read_1',
    title: 'Đạo Tâm Khởi Đầu: Đọc 1 Chương Truyện (Chữ hoặc Tranh)',
    description: 'Đọc bất kỳ chương Truyện Chữ hoặc Truyện Tranh nào trên TEMV.',
    type: 'read',
    target: 1,
    rewards: { exp: 80, linhThach: 0, danDuoc: 1, doKiepPhu: 0 }
  },
  {
    id: 'q_watch_1',
    title: 'Thư Giãn Ngoại Truyện: Xem 1 Tập Phim',
    description: 'Xem 1 tập phim chuyển thể để tăng cường thần thức.',
    type: 'watch',
    target: 1,
    rewards: { exp: 75, linhThach: 0, danDuoc: 1, doKiepPhu: 1 }
  },
  {
    id: 'q_meditate_3',
    title: 'Tụ Khí Nhập Định: Ngồi Thiền 3 Lần',
    description: 'Vận công tụ khí tại Động Phủ Tu Luyện đủ 3 lần.',
    type: 'meditate',
    target: 3,
    rewards: { exp: 110, linhThach: 0, danDuoc: 2, doKiepPhu: 1 }
  },
  {
    id: 'q_boss_1',
    title: 'Trảm Yêu Trừ Ma: Đánh Bại 1 Boss',
    description: 'Đứng vung kiếm hoặc tung chưởng đánh bại Yêu Vương trong Bí Cảnh.',
    type: 'boss',
    target: 1,
    rewards: { exp: 160, linhThach: 0, danDuoc: 3, doKiepPhu: 2 }
  }
];

const PAYMENT_CONFIG = {
  qrImageUrl: '/assets/payment-qr.png',
  rawEmvPayload:
    '00020101021138630010A000000727013300069710250119PSP26022176000002760208QRIBFTTA53037045802VN62450515MOMOW2W821287440622DLZED2Dbi2VLd2fpzFQ8SQ630498FA',
  bankId: '971025',
  bankName: 'VietQR Đa Năng (MoMo / Liên Ngân Hàng 24/7)',
  accountNo: '0335823036',
  napasVirtualAccount: 'PSP2602217600000276',
  accountName: 'TUU TRAN TUAN',
  momoPhone: '0335823036',
  webhookProvider: 'SePay / Casso / Auto-Forwarder MoMo & Ngân Hàng'
};

function createInitialDb() {
  return {
    users: [
      {
        id: 'user_admin_real',
        username: 'tuutranntuann@gmail.com',
        displayName: 'Tựu Trần Tuấn (Admin)',
        email: 'tuutranntuann@gmail.com',
        phone: '0335823036',
        passwordHash: hashPassword('tuday2007'),
        role: 'admin',
        avatar: '/assets/skins/standing_cosmos_god.jpg',
        bio: 'Quản trị viên hệ thống TEMV.',
        bgmName: 'Tiên Nghịch Cổ Cầm Khúc',
        sectName: 'Thiên Đạo Các',
        titleBanner: 'Chưởng Quản Vạn Giới',
        followers: 0,
        following: 0,
        balance: 9999999,
        vipTier: 'dai_thien_ton',
        vipExpiresAt: futureHours(87600),
        realmId: 23,
        exp: 999999,
        items: { linhThach: 9999, danDuoc: 999, doKiepPhu: 999 },
        ownedSkins: SKINS.map((s) => s.id),
        equippedSkin: 'skin_cosmos_god',
        equippedAccessory: 'auto',
        questCounts: { read: 0, watch: 0, meditate: 0, boss: 0 },
        claimedQuests: [],
        bookmarks: [],
        posts: [],
        readHistory: [],
        watchHistory: [],
        lastCheckIn: null,
        createdAt: new Date().toISOString()
      }
    ],
    stories: STORIES,
    movies: MOVIES,
    skins: SKINS,
    bosses: BOSSES,
    vipPlans: VIP_PLANS,
    quests: QUESTS,
    avatarPresets: AVATAR_PRESETS,
    paymentConfig: PAYMENT_CONFIG,
    comments: [],
    notifications: [
      {
        id: 'notif_welcome_1',
        userId: null,
        title: '📚 TEMV Đã Mở Cả Truyện Tranh (Manhua) & Truyện Chữ + Tu Luyện Tộc Hệ!',
        message: 'Khám phá ngay kho Truyện Tranh Full Màu, Truyện Chữ Tiên Hiệp và trải nghiệm Mô Hình 2D Cử Động Tung Chiêu & Đánh Boss Mới!',
        type: 'story',
        createdAt: pastHours(1),
        readBy: []
      }
    ],
    transactions: []
  };
}

module.exports = { createInitialDb, SKINS, BOSSES, AVATAR_PRESETS };
