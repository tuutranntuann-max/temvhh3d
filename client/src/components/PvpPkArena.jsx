import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Swords, Users, Loader2, LogOut, Shield, Sparkles } from 'lucide-react';
import { apiFetch } from '../api';
import { getSkinAsset } from './AnimatedSkinAura';
import { getSectSkillSet } from '../data/sectSkills';

export default function PvpPkArena({ user, onRefresh, onToast }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'queued' | 'matched'
  const [queueCount, setQueueCount] = useState(0);
  const [match, setMatch] = useState(null);
  const [busy, setBusy] = useState(false);

  const activeSect = getSectSkillSet(user?.thuyMac?.sectId || 'lac_van_tong');
  const moves = activeSect.moves || [];

  const pollStatus = async () => {
    try {
      const res = await apiFetch('/api/game/pvp/status');
      setStatus(res.state || 'idle');
      setQueueCount(res.queueCount || 0);
      setMatch(res.match || null);
      if (res.match?.winnerId && res.match.winnerId === user?.id) {
        onRefresh?.();
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    pollStatus();
    const timer = setInterval(pollStatus, 800);
    return () => clearInterval(timer);
  }, []);

  const handleJoinQueue = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/game/pvp/queue', { method: 'POST', body: JSON.stringify({}) });
      setStatus(res.state || 'queued');
      setMatch(res.match || null);
      onToast?.(res.message || '⚔️ Đang tìm đối thủ đạo hữu...');
    } catch (err) {
      onToast?.(err.message || 'Không thể vào hàng chờ PK.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    setBusy(true);
    try {
      await apiFetch('/api/game/pvp/leave', { method: 'POST', body: JSON.stringify({}) });
      setStatus('idle');
      setMatch(null);
      onToast?.('Đã rời hàng chờ / kết thúc trận PK.');
    } catch (err) {
      onToast?.(err.message || 'Lỗi rời trận.');
    } finally {
      setBusy(false);
    }
  };

  const handleUseSkill = async (move) => {
    if (busy || !match || match.winnerId || match.turnUserId !== user?.id) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/game/pvp/action', {
        method: 'POST',
        body: JSON.stringify({
          matchId: match.id,
          moveId: move.id,
          moveName: move.name,
          mult: move.mult || 0,
          mpCost: move.mpCost || 0,
          healPct: move.healPct || 0,
          guard: Boolean(move.guard),
          color: move.color
        })
      });
      if (res?.match) {
        setMatch(res.match);
        if (res.match.winnerId === user?.id) {
          confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
          onToast?.('🏆 Toàn thắng Đấu Pháp PK! Nhận +150 Tu Vi & +25 Linh Thạch!');
          onRefresh?.();
        }
      }
    } catch (err) {
      onToast?.(err.message || 'Không thể xuất chiêu.');
    } finally {
      setBusy(false);
    }
  };

  if (status !== 'matched' || !match) {
    return (
      <div className="rounded-2xl bg-[#faf7f0] border-2 border-[#cfc4ab] p-6 text-center space-y-4 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
          <Swords className="w-3.5 h-3.5" /> Đấu Trường PK Online (Người vs Người)
        </div>
        <h3 className="text-3xl font-bold text-[#1f2e3a]" style={{ fontFamily: "'Charm', cursive" }}>
          Luận Kiếm Đài — Ghép Trận Đấu Pháp
        </h3>
        <p className="text-xs text-[#5e7180] max-w-md mx-auto">
          Ghép trận trực tiếp với đạo hữu đang online! Dùng chiêu thức Tông Môn, lực chiến và mô hình nhân vật thật của bạn để phân thắng bại. Thắng nhận <b>+150 Tu Vi</b> & <b>+25 Linh Thạch</b>.
        </p>

        <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#1a4d4c]">
          <Users className="w-4 h-4" /> Đang chờ ghép: {queueCount} đạo hữu
        </div>

        {status === 'queued' ? (
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold">
              <Loader2 className="w-4 h-4 animate-spin" /> Đang ghép ngẫu nhiên với người cùng chờ...
            </div>
            <div>
              <button
                onClick={handleLeave}
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Hủy Tìm Trận
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={handleJoinQueue}
            disabled={busy}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-sm font-extrabold shadow-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Swords className="w-4 h-4" /> Sẵn Sàng Ghép Trận PK
          </button>
        )}
      </div>
    );
  }

  const me = match.players.find((p) => p.userId === user?.id) || match.players[0];
  const opp = match.players.find((p) => p.userId !== user?.id) || match.players[1];
  const isMyTurn = !match.winnerId && match.turnUserId === user?.id;
  const meHpPct = Math.max(0, Math.round((me.hp / Math.max(1, me.maxHp)) * 100));
  const oppHpPct = Math.max(0, Math.round((opp.hp / Math.max(1, opp.maxHp)) * 100));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-[#faf7f0] border border-[#cfc4ab] rounded-2xl px-4 py-2.5">
        <div className="text-xs font-bold text-[#1f2e3a] flex items-center gap-2">
          <Swords className="w-4 h-4 text-rose-600" />
          <span>{me.name} vs {opp.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${isMyTurn ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'}`}>
            {match.winnerId
              ? match.winnerId === user?.id
                ? '🏆 Bạn Thắng!'
                : '💀 Bạn Bại'
              : isMyTurn
              ? '⚔️ Lượt Bạn'
              : `⏳ Lượt ${opp.name}`}
          </span>
          <button
            onClick={handleLeave}
            className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Rời Đài
          </button>
        </div>
      </div>

      {/* Arena Stage */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#3b2e24] min-h-[300px] bg-[#eae6da] p-4 flex flex-col justify-between">
        <img src="/assets/thuymac/boss_arena_bg.jpg" alt="Đấu Đài" className="absolute inset-0 w-full h-full object-cover opacity-85" />

        {/* HP Bars */}
        <div className="relative z-10 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#faf7f0]/95 border border-[#2c3b42] p-2.5">
            <div className="text-xs font-bold text-[#1f2e3a] truncate">{me.name} (Bạn)</div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden mt-1">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${meHpPct}%` }} />
            </div>
            <div className="text-[10px] font-bold text-slate-600 mt-0.5">
              HP {me.hp}/{me.maxHp} • MP {me.mp}/100
            </div>
          </div>
          <div className="rounded-xl bg-[#faf7f0]/95 border border-[#2c3b42] p-2.5">
            <div className="text-xs font-bold text-rose-700 truncate">{opp.name}</div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden mt-1">
              <div className="h-full bg-rose-500 transition-all" style={{ width: `${oppHpPct}%` }} />
            </div>
            <div className="text-[10px] font-bold text-slate-600 mt-0.5">
              HP {opp.hp}/{opp.maxHp} • LC {opp.combatPower.toLocaleString('vi-VN')}
            </div>
          </div>
        </div>

        {/* Fighters */}
        <div className="relative z-10 flex items-end justify-around my-4">
          <motion.img
            src={getSkinAsset(me.equippedSkin || 'skin_default', 'stand')}
            alt={me.name}
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="h-40 sm:h-48 w-auto object-contain drop-shadow-xl"
          />
          <motion.img
            src={getSkinAsset(opp.equippedSkin || 'skin_default', 'stand')}
            alt={opp.name}
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.7, repeat: Infinity }}
            className="h-40 sm:h-48 w-auto object-contain -scale-x-100 drop-shadow-xl"
          />
        </div>

        {/* Log */}
        <div className="relative z-10 rounded-xl bg-black/70 text-amber-100 text-xs px-3 py-2 font-medium">
          {match.lastLog || 'Trận Đấu Pháp PK đã khai màn!'}
        </div>
      </div>

      {/* Skills */}
      {!match.winnerId ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {moves.slice(0, 4).map((m) => (
            <button
              key={m.id}
              onClick={() => handleUseSkill(m)}
              disabled={!isMyTurn || busy || me.mp < (m.mpCost || 0)}
              className="p-2.5 rounded-xl bg-[#faf7f0] hover:bg-[#efe9da] disabled:opacity-45 border border-[#cfc4ab] text-left cursor-pointer"
            >
              <div className="font-bold text-xs text-[#1f2e3a] flex items-center gap-1">
                {m.guard ? <Shield className="w-3.5 h-3.5 text-amber-600" /> : <Sparkles className="w-3.5 h-3.5 text-teal-600" />}
                <span className="truncate">{m.name}</span>
              </div>
              <div className="text-[10px] text-[#5e7180] mt-0.5">
                {m.mpCost ? `Tốn ${m.mpCost} MP` : 'Hồi MP'} • {m.mult ? `x${m.mult} ST` : 'Hỗ Trợ'}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="text-center">
          <button
            onClick={handleLeave}
            className="px-5 py-2.5 rounded-xl bg-[#1a4d4c] text-white text-xs font-bold cursor-pointer"
          >
            Quay Lại Sảnh PK
          </button>
        </div>
      )}
    </div>
  );
}
