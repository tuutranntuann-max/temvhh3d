import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Custom-Illustrated Original RPG Skill Medallion Icons (NO stock Lucide icons or bulky text!)
 * 1. slash: Vung Kiếm / Phá Không Trảm (Crescent Immortal Blade Emblem)
 * 2. palm: Tung Chưởng / Thiên Thủ Đại Ấn (Glowing Sacred Palm Seal Emblem)
 * 3. shield: Hộ Thể Chân Khí (Octagonal Bagua Barrier Lotus Emblem)
 * 4. ultimate: Tuyệt Kỹ Huyết Mạch Tộc Hệ (Heaven-Shattering Cosmic Starburst Emblem)
 */
export default function CustomSkillBar({ onCastSkill, mana = 50, faction = 'sword' }) {
  const [hoveredId, setHoveredId] = useState(null);

  const primaryColor =
    faction === 'demon'
      ? '#ef4444'
      : faction === 'thunder_dao'
      ? '#c084fc'
      : faction === 'dragon'
      ? '#f59e0b'
      : faction === 'cosmos'
      ? '#e879f9'
      : '#22d3ee';

  const skills = [
    {
      id: 'slash',
      name: faction === 'demon' ? 'Hắc Ma Liệt Trảo' : 'Phá Không Kiếm Trảm',
      desc: 'Vung vũ khí chém trực diện • Hồi +25 Linh Lực',
      mpCost: 0,
      ringColor: primaryColor
    },
    {
      id: 'palm',
      name:
        faction === 'demon'
          ? 'Cửu U Ma Chưởng'
          : faction === 'dragon'
          ? 'Chân Long Phá Thiên Chưởng'
          : 'Thiên Thủ Đại Pháp Ấn',
      desc: 'Tụ khí hai tay đẩy Đại Thủ Ấn • 260% Sát thương (40 MP)',
      mpCost: 40,
      ringColor: '#f97316'
    },
    {
      id: 'shield',
      name: 'Hộ Thể Kim Quang Trận',
      desc: 'Kết ấn dựng khiên hồi 30% Sinh Lực & giảm 65% ST (30 MP)',
      mpCost: 30,
      ringColor: '#10b981'
    },
    {
      id: 'ultimate',
      name:
        faction === 'demon'
          ? 'Huyết Hải Thôn Thiên'
          : faction === 'cosmos'
          ? 'Đạp Thiên Tinh Hà Diệt'
          : 'Vạn Đạo Tuyệt Sát Quyết',
      desc: 'Tuyệt kỹ tối thượng Tộc Hệ • 450% Sát thương hủy diệt (80 MP)',
      mpCost: 80,
      ringColor: '#facc15'
    }
  ];

  return (
    <div className="flex items-center justify-center gap-5 sm:gap-7 py-2">
      {skills.map((sk, idx) => {
        const canAfford = mana >= sk.mpCost;
        return (
          <div
            key={sk.id}
            onMouseEnter={() => setHoveredId(sk.id)}
            onMouseLeave={() => setHoveredId(null)}
            className="relative flex flex-col items-center"
          >
            {/* Hover Floating Tooltip (Keeps buttons pure visual RPG icons!) */}
            <AnimatePresence>
              {hoveredId === sk.id && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="absolute bottom-[82px] w-52 p-2.5 rounded-xl bg-[#0c0d12] border border-amber-400/50 shadow-2xl text-center pointer-events-none z-50"
                >
                  <p className="text-xs font-extrabold text-amber-300">{sk.name}</p>
                  <p className="text-[10px] text-gray-300 mt-0.5 leading-snug">{sk.desc}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Custom Hand-Crafted RPG Skill Medallion */}
            <motion.button
              type="button"
              whileHover={{ scale: canAfford ? 1.1 : 1 }}
              whileTap={{ scale: canAfford ? 0.92 : 1 }}
              onClick={() => onCastSkill(sk.id)}
              className={`relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center transition cursor-pointer ${
                canAfford ? 'opacity-100' : 'opacity-40 grayscale'
              }`}
              style={{
                background: `radial-gradient(circle at 35% 30%, ${sk.ringColor}44, #0d0f17 75%)`,
                boxShadow: canAfford ? `0 0 22px -3px ${sk.ringColor}88` : 'none',
                border: `2.5px solid ${sk.ringColor}`
              }}
            >
              {/* Keybind Badge (1, 2, 3, 4) */}
              <span className="absolute -top-1.5 -left-1 w-5 h-5 rounded-full bg-[#11131a] border border-white/25 text-[10px] font-black text-amber-300 flex items-center justify-center">
                {idx + 1}
              </span>

              {/* MP Cost Gem Pip */}
              {sk.mpCost > 0 && (
                <span className="absolute -bottom-2 px-2 py-0.2 rounded-full bg-[#0e1320] border border-sky-400/50 text-[9px] font-extrabold text-sky-300">
                  {sk.mpCost}
                </span>
              )}

              {/* CUSTOM SVG SKILL ARTWORK */}
              {sk.id === 'slash' && (
                <svg viewBox="0 0 64 64" className="w-11 h-11">
                  {/* Crescent Sword Wave + Diagonal Immortal Blade */}
                  <path
                    d="M14 48 C10 24, 28 10, 52 14 C34 22, 24 32, 14 48 Z"
                    fill={sk.ringColor}
                    opacity="0.85"
                  />
                  <polygon points="16,48 21,43 52,12 55,9 52,17 21,48" fill="#ffffff" />
                  <path d="M15 41 L25 51" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
                </svg>
              )}

              {sk.id === 'palm' && (
                <svg viewBox="0 0 64 64" className="w-11 h-11">
                  {/* Sacred Runic Aura Ring + Glowing Open Palm Strike Emblem */}
                  <circle cx="32" cy="32" r="24" fill="none" stroke={sk.ringColor} strokeWidth="1.8" strokeDasharray="5 3" />
                  <path
                    d="M24 46 C19 44, 18 35, 22 32 L20 21 C20 18, 24 18, 25 21 L27 29 L29 15 C29 12, 33 12, 33 15 L33 28 L37 14 C38 11, 42 12, 41 16 L39 29 L44 19 C45 16, 49 18, 47 21 L42 33 L48 29 C51 27, 53 31, 50 34 L42 43 C39 48, 30 49, 24 46 Z"
                    fill="#ffffff"
                    stroke={sk.ringColor}
                    strokeWidth="1.5"
                  />
                  <circle cx="33" cy="36" r="4.5" fill={sk.ringColor} />
                </svg>
              )}

              {sk.id === 'shield' && (
                <svg viewBox="0 0 64 64" className="w-11 h-11">
                  {/* Octagonal Jade Dharma Barrier Shield */}
                  <polygon
                    points="32,8 50,16 56,34 46,52 32,58 18,52 8,34 14,16"
                    fill="#10b98133"
                    stroke="#34d399"
                    strokeWidth="2.5"
                  />
                  <circle cx="32" cy="33" r="11" fill="none" stroke="#ffffff" strokeWidth="2" />
                  <path d="M32 22 A5.5 5.5 0 0 1 32 33 A5.5 5.5 0 0 0 32 44" fill="none" stroke="#34d399" strokeWidth="2" />
                </svg>
              )}

              {sk.id === 'ultimate' && (
                <svg viewBox="0 0 64 64" className="w-12 h-12">
                  {/* Heaven-Shattering 8-Pointed Divine Starburst + Dragon/Cosmos Core */}
                  <polygon
                    points="32,4 37,23 56,16 42,31 60,36 41,40 48,58 32,45 16,58 23,40 4,36 22,31 8,16 27,23"
                    fill="#fde047"
                    stroke="#f97316"
                    strokeWidth="1.5"
                  />
                  <circle cx="32" cy="33" r="8" fill="#ffffff" />
                  <circle cx="32" cy="33" r="4" fill="#ef4444" />
                </svg>
              )}
            </motion.button>
          </div>
        );
      })}
    </div>
  );
}
