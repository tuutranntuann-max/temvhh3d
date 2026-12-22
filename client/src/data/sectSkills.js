export const SECT_SKILL_SETS = {
  lac_van_tong: {
    sectName: 'Lạc Vân Tông',
    element: 'Kiếm Tu • Phong - Vân',
    mindMethod: 'Vân Tiêu Kiếm Tâm Quyết',
    themeColor: '#0e7490',
    moves: [
      {
        id: 'luu_van_tram',
        name: 'Lưu Vân Trảm',
        mpCost: 0,
        cooldown: 0,
        mult: 1.32,
        vfx: 'cloud_slash',
        color: '#0891b2',
        bg: 'bg-[#155e75] hover:bg-[#0e4a5c] border-[#67e8f9]/60',
        desc: 'Chém ra luồng kiếm khí dải mây, lướt nhanh để lại vệt sương mờ'
      },
      {
        id: 'van_bo_phieu_mieu',
        name: 'Vân Bộ Phiêu Miểu',
        mpCost: 0,
        cooldown: 2,
        mpGain: 32,
        healPct: 0.25,
        guard: true,
        evade: true,
        vfx: 'cloud_step',
        color: '#38bdf8',
        bg: 'bg-[#1e40af] hover:bg-[#1e3a8a] border-[#93c5fd]/60',
        desc: 'Tạo tàn ảnh mây trắng né đòn, hồi +25% HP & +32 MP'
      },
      {
        id: 'lac_vu_kiem_tran',
        name: 'Lạc Vũ Kiếm Trận',
        mpCost: 25,
        cooldown: 3,
        mult: 2.05,
        vfx: 'sword_rain',
        color: '#0284c7',
        bg: 'bg-[#0369a1] hover:bg-[#075985] border-[#bae6fd]/70',
        desc: 'Triệu hồi hàng chục thanh phi kiếm rơi như mưa rào từ tầng mây'
      },
      {
        id: 'van_van_quy_tong',
        name: 'Tuyệt Kỹ: Vạn Vân Quy Tông',
        mpCost: 40,
        cooldown: 4,
        mult: 2.85,
        vfx: 'giant_cloud_sword',
        color: '#0d9488',
        bg: 'bg-gradient-to-r from-[#0f766e] to-[#0369a1] border-[#fde047]/80',
        desc: 'Ngưng tụ mây mù thành thanh Cự Kiếm khổng lồ giáng từ trời cao!'
      }
    ]
  },

  bach_thao_tien_tong: {
    sectName: 'Bách Thảo Tiên Tông',
    element: 'Đan Dược • Mộc - Độc',
    mindMethod: 'Thanh Mộc Trường Sinh Công',
    themeColor: '#15803d',
    moves: [
      {
        id: 'dang_man_trien_than',
        name: 'Đằng Mạn Triền Thân',
        mpCost: 0,
        cooldown: 0,
        mult: 1.22,
        lifestealPct: 0.15,
        vfx: 'vine_bind',
        color: '#16a34a',
        bg: 'bg-[#166534] hover:bg-[#14532d] border-[#86efac]/60',
        desc: 'Dây leo gai nhọn trói chân Boss và hút sinh lực (+hồi máu)'
      },
      {
        id: 'bach_hoa_chua_lanh',
        name: 'Bách Hoa Chữa Lành',
        mpCost: 0,
        cooldown: 2,
        mpGain: 35,
        healPct: 0.4,
        guard: true,
        vfx: 'flower_heal',
        color: '#22c55e',
        bg: 'bg-[#15803d] hover:bg-[#166534] border-[#bbf7d0]/70',
        desc: 'Phấn hoa xanh lục hồi +40% HP, +35 MP & hộ thể'
      },
      {
        id: 'that_thai_doc_vu',
        name: 'Thất Thải Độc Vụ',
        mpCost: 24,
        cooldown: 3,
        mult: 1.9,
        stunChance: 0.45,
        vfx: 'rainbow_poison',
        color: '#a855f7',
        bg: 'bg-[#6b21a8] hover:bg-[#581c87] border-[#d8b4fe]/70',
        desc: 'Sương độc 7 màu từ hồ lô gây tê liệt & suy yếu Boss'
      },
      {
        id: 'cuu_u_man_da_la',
        name: 'Tuyệt Kỹ: Cửu U Mạn Đà La',
        mpCost: 38,
        cooldown: 4,
        mult: 2.65,
        healPct: 0.25,
        vfx: 'mandala_bloom',
        color: '#10b981',
        bg: 'bg-gradient-to-r from-[#047857] to-[#7e22ce] border-[#fde047]/80',
        desc: 'Đóa hoa Mạn Đà La khổng lồ nở rộ hút cạn sinh cơ & hồi +25% HP!'
      }
    ]
  },

  do_the_ma_vuc: {
    sectName: 'Độ Thế Ma Vực',
    element: 'Ma Tu • Huyết - Hắc Hỏa',
    mindMethod: 'Cửu U Huyết Ma Kinh',
    themeColor: '#991b1b',
    moves: [
      {
        id: 'hac_hoa_phan_tam',
        name: 'Hắc Hỏa Phần Tâm',
        mpCost: 0,
        cooldown: 0,
        mult: 1.4,
        vfx: 'black_fire',
        color: '#dc2626',
        bg: 'bg-[#7f1d1d] hover:bg-[#651717] border-[#fca5a5]/60',
        desc: 'Phóng ngọn lửa đen đỏ thiêu đốt thể xác lẫn thần hồn'
      },
      {
        id: 'ma_lien_tran_ap',
        name: 'Ma Liên Trấn Áp',
        mpCost: 0,
        cooldown: 2,
        mpGain: 30,
        healPct: 0.28,
        guard: true,
        mult: 0.8,
        vfx: 'blood_lotus_shield',
        color: '#e11d48',
        bg: 'bg-[#881337] hover:bg-[#6d0f2c] border-[#fda4af]/60',
        desc: 'Cánh sen đỏ xoay quanh vừa hộ thể, hồi +28% HP vừa bắn gai huyết khí'
      },
      {
        id: 'huyet_anh_phan_than',
        name: 'Huyết Ảnh Phân Thân',
        mpCost: 25,
        cooldown: 3,
        mult: 2.2,
        vfx: 'blood_clones',
        color: '#be123c',
        bg: 'bg-[#9f1239] hover:bg-[#881337] border-[#fb7185]/70',
        desc: 'Tạo phân thân ma ảnh lao vào liên kích điên cuồng'
      },
      {
        id: 'hong_lien_nghiep_hoa',
        name: 'Tuyệt Kỹ: Hồng Liên Nghiệp Hỏa',
        mpCost: 40,
        cooldown: 4,
        mult: 3.0,
        vfx: 'hell_lotus_domain',
        color: '#ef4444',
        bg: 'bg-gradient-to-r from-[#450a0a] via-[#991b1b] to-[#dc2626] border-[#fde047]/80',
        desc: 'Mở ma vực rực lửa đỏ đen dưới chân Boss, thiêu rụi mọi phòng ngự!'
      }
    ]
  },

  dieu_am_mon: {
    sectName: 'Diệu Âm Môn',
    element: 'Âm Luật • Tinh Thần - Ảo Ảnh',
    mindMethod: 'Thiên Âm Tịnh Thần Lục',
    themeColor: '#7e22ce',
    moves: [
      {
        id: 'pha_ma_am_ba',
        name: 'Phá Ma Âm Ba',
        mpCost: 0,
        cooldown: 0,
        mult: 1.3,
        vfx: 'sonic_wave',
        color: '#9333ea',
        bg: 'bg-[#6b21a8] hover:bg-[#581c87] border-[#d8b4fe]/60',
        desc: 'Sóng âm hữu hình hình vòng tròn làm Boss choáng váng'
      },
      {
        id: 'thanh_tam_khuc',
        name: 'Thanh Tâm Khúc',
        mpCost: 0,
        cooldown: 2,
        mpGain: 38,
        healPct: 0.34,
        guard: true,
        vfx: 'harp_heal',
        color: '#c084fc',
        bg: 'bg-[#4c1d95] hover:bg-[#3b0764] border-[#e9d5ff]/70',
        desc: 'Tiếng đàn thanh thoát hồi +34% HP, +38 MP & hóa giải sát thương'
      },
      {
        id: 'me_hon_dieu_khuc',
        name: 'Mê Hồn Diệu Khúc',
        mpCost: 26,
        cooldown: 3,
        mult: 1.95,
        stunChance: 0.6,
        vfx: 'illusion_spiral',
        color: '#d946ef',
        bg: 'bg-[#86198f] hover:bg-[#701a75] border-[#f5d0fe]/70',
        desc: 'Ảo giác khiến Boss mất phương hướng (tỷ lệ cao làm Boss mất lượt!)'
      },
      {
        id: 'thap_dien_mai_phuc',
        name: 'Tuyệt Kỹ: Thập Diện Mai Phục',
        mpCost: 38,
        cooldown: 4,
        mult: 2.8,
        vfx: 'ten_notes_slash',
        color: '#a855f7',
        bg: 'bg-gradient-to-r from-[#581c87] to-[#a21caf] border-[#fde047]/80',
        desc: 'Cửu Khúc Đoạn Hồn — Vô số âm phù phát sáng chém thẳng thần hồn!'
      }
    ]
  },

  hoang_phong_coc: {
    sectName: 'Hoàng Phong Cốc',
    element: 'Phong - Thổ • Phòng Ngự & Trận Pháp',
    mindMethod: 'Hoàng Thổ Cuồng Phong Quyết',
    themeColor: '#a16207',
    moves: [
      {
        id: 'sa_bao_quyen_thien',
        name: 'Sa Bạo Quyển Thiên',
        mpCost: 0,
        cooldown: 0,
        mult: 1.3,
        vfx: 'sand_tornado',
        color: '#ca8a04',
        bg: 'bg-[#854d0e] hover:bg-[#713f12] border-[#fde047]/60',
        desc: 'Cuốn lên cơn lốc cát vàng càn quét & che tầm nhìn Boss'
      },
      {
        id: 'hoang_kim_ho_the',
        name: 'Hoàng Kim Hộ Thể',
        mpCost: 0,
        cooldown: 2,
        mpGain: 32,
        healPct: 0.3,
        guard: true,
        reflect: true,
        vfx: 'gold_armor',
        color: '#eab308',
        bg: 'bg-[#a16207] hover:bg-[#854d0e] border-[#fef08a]/80',
        desc: 'Giáp hoàng kim hồi +30% HP, giảm 55% sát thương & phản đòn Boss!'
      },
      {
        id: 'dia_liet_son_bang',
        name: 'Địa Liệt Sơn Băng',
        mpCost: 25,
        cooldown: 3,
        mult: 2.1,
        vfx: 'earth_fissure',
        color: '#b45309',
        bg: 'bg-[#92400e] hover:bg-[#78350f] border-[#fdba74]/70',
        desc: 'Đập mạnh xé nứt mặt đất, hất tung & nghiền nát mục tiêu'
      },
      {
        id: 'hoang_phong_thien_tran',
        name: 'Tuyệt Kỹ: Hoàng Phong Thiên Trận',
        mpCost: 40,
        cooldown: 4,
        mult: 2.85,
        vfx: 'sandstorm_vortex',
        color: '#d97706',
        bg: 'bg-gradient-to-r from-[#78350f] via-[#b45309] to-[#ca8a04] border-[#fef08a]/85',
        desc: 'Bão cát cuộn xoáy khổng lồ áp lực nghìn cân nghiền nát Boss!'
      }
    ]
  },

  han_bang_tong: {
    sectName: 'Hàn Băng Tông',
    element: 'Băng - Thủy • Khống Chế & Bộc Phát',
    mindMethod: 'Huyền Băng Bất Động Tâm',
    themeColor: '#0284c7',
    moves: [
      {
        id: 'han_suong_kiem_vu',
        name: 'Hàn Sương Kiếm Vũ',
        mpCost: 0,
        cooldown: 0,
        mult: 1.32,
        vfx: 'ice_shards',
        color: '#38bdf8',
        bg: 'bg-[#075985] hover:bg-[#0c4a6e] border-[#7dd3fc]/70',
        desc: 'Hàng loạt tinh thể băng sắc nhọn bắn phá & làm chậm Boss'
      },
      {
        id: 'ngoc_bang_lien_hoa',
        name: 'Ngọc Băng Liên Hoa',
        mpCost: 0,
        cooldown: 2,
        mpGain: 34,
        healPct: 0.32,
        guard: true,
        vfx: 'ice_lotus_shield',
        color: '#06b6d4',
        bg: 'bg-[#155e75] hover:bg-[#164e63] border-[#a5f3fc]/80',
        desc: 'Đài sen băng trong suốt phòng ngự tuyệt đối, hồi +32% HP & +34 MP'
      },
      {
        id: 'bang_phong_toa_mach',
        name: 'Băng Phong Tỏa Mạch',
        mpCost: 26,
        cooldown: 3,
        mult: 1.95,
        stunChance: 0.65,
        vfx: 'ice_prison',
        color: '#0ea5e9',
        bg: 'bg-[#0284c7] hover:bg-[#0369a1] border-[#bae6fd]/80',
        desc: 'Đóng băng mặt đất khóa chặt Boss (65% đóng băng mất lượt!)'
      },
      {
        id: 'van_ly_bang_phong',
        name: 'Tuyệt Kỹ: Vạn Lý Băng Phong',
        mpCost: 40,
        cooldown: 4,
        mult: 2.95,
        stunChance: 0.45,
        vfx: 'absolute_zero',
        color: '#22d3ee',
        bg: 'bg-gradient-to-r from-[#0c4a6e] via-[#0284c7] to-[#06b6d4] border-[#e0f2fe]/90',
        desc: 'Tuyệt Đối Linh Độ — Đóng băng cả không gian rồi búng tay làm vỡ vụn!'
      }
    ]
  }
};

export function getSectSkillSet(sectId) {
  return SECT_SKILL_SETS[sectId] || SECT_SKILL_SETS.lac_van_tong;
}
