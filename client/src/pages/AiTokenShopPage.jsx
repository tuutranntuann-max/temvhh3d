import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, CalendarClock, Coins, Sparkles, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

export default function AiTokenShopPage() {
  const { user, setUser, setAuthModalOpen, showToast } = useApp();
  const [packages, setPackages] = useState([]);
  const [balance, setBalance] = useState(user?.aiTokenBalance || null);
  const [loading, setLoading] = useState(true);
  const [busyPackage, setBusyPackage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/ai-tokens/packages'),
      user ? apiFetch('/api/ai-tokens/me') : Promise.resolve(null)
    ]).then(([packageResult, balanceResult]) => {
      if (!active) return;
      setPackages(packageResult.packages || []);
      if (balanceResult) setBalance(balanceResult.aiTokenBalance);
    }).catch((error) => {
      if (active) showToast(error.message, 'error');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [showToast, user?.id]);

  const buyPackage = async (item) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setBusyPackage(item.id);
    try {
      const result = await apiFetch('/api/ai-tokens/purchase', {
        method: 'POST',
        body: JSON.stringify({ packageId: item.id })
      });
      setUser(result.user);
      setBalance(result.aiTokenBalance);
      showToast(result.message);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setBusyPackage('');
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <section className="hh-surface rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-400/10 border border-cyan-300/20 text-cyan-200 text-xs font-bold">
            <Bot className="w-4 h-4" /> TOKEN DÀNH CHO AI ĐỒNG SÁNG TÁC
          </span>
          <h1 className="text-2xl font-black text-white">Nạp Token AI</h1>
          <p className="text-sm text-gray-400">
            Mua bằng số dư ví hiện có. Token nạp lẻ không hết hạn; gói tháng cấp token theo ngày, không cộng dồn và không tự gia hạn.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#111216] border border-cyan-400/20 p-4 min-w-32">
            <p className="text-[11px] text-gray-400">Token có thể dùng</p>
            <p className="text-xl font-black text-cyan-200">{balance?.totalAvailable ?? user?.aiTokenBalance?.totalAvailable ?? 0}</p>
          </div>
          <div className="rounded-xl bg-[#111216] border border-amber-400/20 p-4 min-w-32">
            <p className="text-[11px] text-gray-400">Số dư ví</p>
            <p className="text-xl font-black text-amber-300">{(user?.balance || 0).toLocaleString('vi-VN')}đ</p>
          </div>
        </div>
      </section>

      {balance?.monthly && (
        <section className="rounded-2xl border border-cyan-400/25 bg-cyan-500/5 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-extrabold text-white flex items-center gap-2"><CalendarClock className="w-4 h-4 text-cyan-300" /> Gói tháng đang hoạt động</h2>
            <p className="text-xs text-gray-400 mt-1">
              Còn {balance.monthly.remaining.toLocaleString('vi-VN')} / {balance.monthly.total.toLocaleString('vi-VN')} token tháng · Hôm nay còn {balance.monthly.dailyRemaining} token
            </p>
          </div>
          <p className="text-xs text-cyan-200">Hết hạn {new Date(balance.monthly.expiresAt).toLocaleDateString('vi-VN')}</p>
        </section>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Đang tải các gói token...</p>
      ) : packages.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {packages.map((item) => {
            const monthlyAlreadyBought = item.kind === 'monthly' && balance?.monthlyPurchasedThisMonth;
            return (
              <section key={item.id} className="hh-card rounded-2xl p-6 flex flex-col gap-5 border border-white/10">
                <div>
                  <span className={`text-xs font-bold ${item.kind === 'monthly' ? 'text-cyan-200' : 'text-amber-300'}`}>
                    {item.kind === 'monthly' ? 'GÓI THEO THÁNG' : 'TOKEN NẠP LẺ'}
                  </span>
                  <h2 className="text-lg font-black text-white mt-1">{item.name}</h2>
                  <p className="text-3xl font-black text-amber-300 mt-3">{Number(item.price).toLocaleString('vi-VN')}đ</p>
                </div>
                <div className="space-y-2 text-sm text-gray-300">
                  <p className="flex items-center gap-2"><Coins className="w-4 h-4 text-cyan-300" /> {Number(item.tokens).toLocaleString('vi-VN')} token</p>
                  {item.kind === 'monthly' ? (
                    <>
                      <p className="flex items-center gap-2"><CalendarClock className="w-4 h-4 text-cyan-300" /> Tối đa {item.dailyLimit} token mỗi ngày</p>
                      <p className="text-xs text-gray-500">Không cộng dồn token ngày; tổng sử dụng không vượt hạn mức gói. Hết hạn cuối tháng, không tự gia hạn.</p>
                    </>
                  ) : <p className="text-xs text-gray-500">Token được cộng vào số dư và không hết hạn.</p>}
                </div>
                <button
                  disabled={Boolean(busyPackage) || monthlyAlreadyBought}
                  onClick={() => buyPackage(item)}
                  className="mt-auto w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 text-sm font-black disabled:opacity-50"
                >
                  {busyPackage === item.id ? 'Đang xử lý...' : monthlyAlreadyBought ? 'Đã mua gói tháng này' : 'Mua bằng số dư ví'}
                </button>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="hh-surface rounded-2xl p-6 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-amber-300 mx-auto" />
          <h2 className="font-extrabold text-white">Chưa có gói token đang mở bán</h2>
          <p className="text-sm text-gray-400">Quản trị viên cần thiết lập giá và bật gói trong mục Gói & Giá Token AI.</p>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Link to="/vip" className="px-4 py-2.5 rounded-xl bg-amber-400/10 border border-amber-300/20 text-amber-200 text-xs font-bold flex items-center gap-2">
          <Wallet className="w-4 h-4" /> Nạp thêm tiền vào ví
        </Link>
        <Link to="/viet-truyen" className="px-4 py-2.5 rounded-xl bg-cyan-400/10 border border-cyan-300/20 text-cyan-200 text-xs font-bold flex items-center gap-2">
          <Bot className="w-4 h-4" /> Quay lại Studio AI
        </Link>
      </div>
    </div>
  );
}
