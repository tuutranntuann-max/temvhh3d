import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Crown, Wallet, Check, QrCode, Copy, CheckCircle2, Clock, Upload, ShieldCheck, RefreshCw, Gift } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

const TOPUP_AMOUNTS = [20000, 50000, 100000, 200000, 500000, 1000000];

export default function VipWalletPage() {
  const { user, setUser, vipPlans, paymentConfig, showToast, setAuthModalOpen, refreshContent } = useApp();
  const [selectedAmount, setSelectedAmount] = useState(100000);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [myOrders, setMyOrders] = useState([]);
  const [bankRef, setBankRef] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [giftCodeInput, setGiftCodeInput] = useState('');
  const [redeemingGift, setRedeemingGift] = useState(false);

  const handleRedeemGiftCode = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!giftCodeInput.trim()) return;
    setRedeemingGift(true);
    try {
      const res = await apiFetch('/api/giftcodes/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: giftCodeInput.trim() })
      });
      if (res.user) setUser(res.user);
      setGiftCodeInput('');
      confetti({ particleCount: 95, spread: 75 });
      showToast(res.message || '🎉 Nhập mã quà tặng thành công!');
      refreshContent();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRedeemingGift(false);
    }
  };

  const bank = paymentOrder?.paymentConfig || paymentConfig || {
    qrImageUrl: '/assets/owner-qr.jpg',
    bankId: '971025',
    bankName: 'VietQR Đa Năng (MoMo / Liên Ngân Hàng 24/7)',
    accountNo: '0335823036',
    accountName: 'TUU TRAN TUAN'
  };

  const transferMemo = paymentOrder?.order?.orderCode || '';
  const orderAmount = paymentOrder?.order?.amount || selectedAmount;
  const qrImageSrc = bank.qrImageUrl || '/assets/owner-qr.jpg';

  const loadMyOrders = async () => {
    if (!user) return;
    try {
      const res = await apiFetch('/api/wallet/orders/my');
      setMyOrders(Array.isArray(res?.orders) ? res.orders : []);
    } catch (_err) {}
  };

  useEffect(() => {
    loadMyOrders();
  }, [user?.id]);

  // Live poll active pending order every 8s to detect when Admin clicks Confirm
  useEffect(() => {
    const orderId = paymentOrder?.order?.id;
    if (!qrModalOpen || !orderId) return undefined;
    const timer = window.setInterval(async () => {
      try {
        const res = await apiFetch(`/api/wallet/orders/${orderId}`);
        setPaymentOrder((current) => ({ ...current, order: res.order }));
        if (res.user) setUser(res.user);
        if (res.order.status === 'completed') {
          setQrModalOpen(false);
          confetti({ particleCount: 90, spread: 70 });
          showToast('🎉 Admin đã xác nhận giao dịch! Số dư / VIP của bạn đã được cập nhật!');
          refreshContent();
          loadMyOrders();
        } else if (res.order.status === 'rejected') {
          setQrModalOpen(false);
          showToast(`Đơn ${res.order.orderCode} đã bị từ chối: ${res.order.rejectReason || 'Chưa nhận được tiền'}`, 'error');
          loadMyOrders();
        }
      } catch (_err) {}
    }, 8000);
    return () => window.clearInterval(timer);
  }, [paymentOrder?.order?.id, qrModalOpen]);

  const createQrOrder = async ({ amount, orderType = 'topup', planId = null }) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setBusy(true);
    setBankRef('');
    setProofUrl('');
    try {
      const res = await apiFetch('/api/wallet/orders', {
        method: 'POST',
        body: JSON.stringify({ amount, orderType, planId, method: 'VietQR Chủ Shop' })
      });
      setPaymentOrder(res);
      setQrModalOpen(true);
      showToast(res.message || 'Đã tạo mã đơn thanh toán! Quét QR và chờ Admin xác nhận.', 'info');
      loadMyOrders();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadProof = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/upload', { method: 'POST', body: fd });
      setProofUrl(res.url);
      showToast('Đã tải ảnh biên lai chuyển khoản lên!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleMarkTransferred = async () => {
    if (!paymentOrder?.order?.id) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/wallet/orders/${paymentOrder.order.id}/mark-transferred`, {
        method: 'POST',
        body: JSON.stringify({ bankReferenceCode: bankRef.trim(), proofImageUrl: proofUrl })
      });
      setPaymentOrder((cur) => ({ ...cur, order: res.order }));
      showToast(res.message || 'Đã gửi báo chuyển khoản! Vui lòng chờ Admin xác nhận giao dịch để hoàn thành đơn.');
      loadMyOrders();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckPayment = async () => {
    if (!paymentOrder?.order?.id) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/wallet/orders/${paymentOrder.order.id}`);
      setPaymentOrder((current) => ({ ...current, order: res.order }));
      if (res.user) setUser(res.user);
      if (res.order.status === 'completed') {
        setQrModalOpen(false);
        confetti({ particleCount: 90, spread: 70 });
        showToast('🎉 Admin đã xác nhận giao dịch! Đơn thanh toán đã hoàn thành!');
        refreshContent();
        loadMyOrders();
      } else {
        showToast('⏳ Đơn đang chờ Admin kiểm tra & xác nhận giao dịch ngân hàng.', 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBuyVipFromWallet = async (planId) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch('/api/vip/buy', {
        method: 'POST',
        body: JSON.stringify({ planId })
      });
      setUser(res.user);
      confetti({ particleCount: 120, spread: 80 });
      showToast(res.message);
      refreshContent();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <section className="hh-surface rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/15 text-amber-400 text-xs font-extrabold">
            <Crown className="w-3.5 h-3.5" /> ĐẶC QUYỀN HỘI VIÊN VIP TEMV
          </span>
          <h1 className="text-2xl font-extrabold text-white">
            Nạp Tiền Qua Mã QR Ngân Hàng & Mở Khóa Đặc Quyền VIP
          </h1>
          <p className="text-sm text-gray-400 max-w-2xl">
            Quét mã QR chuyển khoản chính chủ, hệ thống ghi nhận đơn ngay lập tức và hoàn thành ngay khi Admin xác nhận đã nhận tiền về tài khoản ngân hàng.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#111216] border border-[#292c38] min-w-[230px] text-center">
          <p className="text-xs text-gray-400">Số Dư Ví Hiện Tại</p>
          <p className="text-2xl font-black text-amber-400 mt-1">
            {(user?.balance || 0).toLocaleString('vi-VN')}đ
          </p>
          <p className="text-[11px] text-emerald-400 font-bold mt-1">
            🟢 Số dư dùng mua VIP & vật phẩm
          </p>
        </div>
      </section>

      {/* 🎁 NHẬP MÃ QUÀ TẶNG GIFTCODE (NHẬN TOKEN AI & LINH THẠCH) */}
      <form
        onSubmit={handleRedeemGiftCode}
        className="hh-surface rounded-2xl p-5 sm:p-6 border border-emerald-500/35 bg-gradient-to-r from-[#111c24] via-[#151828] to-[#1d1726] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">🎁 Nhập Mã Quà Tặng (GiftCode)</h2>
            <p className="text-xs text-gray-300">
              Nhập mã quà tặng từ Admin để nhận miễn phí <strong className="text-cyan-300">Token AI</strong> và <strong className="text-amber-300">Linh Thạch</strong> ngay lập tức!
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            value={giftCodeInput}
            onChange={(e) => setGiftCodeInput(e.target.value.toUpperCase())}
            placeholder="Nhập mã quà tặng (VD: TEMV2026)..."
            className="flex-1 md:w-64 px-4 py-2.5 rounded-xl bg-[#0b0e17] border border-emerald-400/40 focus:border-emerald-300 text-sm font-mono font-bold tracking-wider text-white uppercase outline-none"
          />
          <button
            type="submit"
            disabled={redeemingGift || !giftCodeInput.trim()}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs shrink-0 cursor-pointer shadow"
          >
            {redeemingGift ? 'Đang kiểm tra...' : 'Nhận Quà'}
          </button>
        </div>
      </form>

      {/* VIP Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {vipPlans.map((plan, idx) => (
          <div
            key={plan.id}
            className={`hh-card rounded-2xl p-6 flex flex-col justify-between ${
              idx === 1 ? 'border-amber-500/60' : ''
            }`}
          >
            <div>
              <span className="text-xs font-extrabold uppercase" style={{ color: plan.color }}>
                {plan.badge}
              </span>
              <h3 className="text-lg font-extrabold text-white mt-1">{plan.name}</h3>
              <div className="mt-3 pb-4 border-b border-[#262832]">
                <span className="text-2xl font-black text-amber-400">
                  {plan.price.toLocaleString('vi-VN')}đ
                </span>
                <span className="text-xs text-gray-400"> / {plan.days} ngày</span>
              </div>
              <ul className="space-y-2.5 mt-4">
                {plan.perks.map((perk, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-300">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 space-y-2">
              <button
                disabled={busy}
                onClick={() => handleBuyVipFromWallet(plan.id)}
                className="w-full py-2.5 rounded-xl bg-[#d99b1e] hover:bg-[#eab308] text-[#111216] font-extrabold text-xs cursor-pointer"
              >
                Kích Hoạt Bằng Số Dư Ví
              </button>
              <button
                disabled={busy}
                onClick={() => createQrOrder({ amount: plan.price, orderType: 'vip_direct', planId: plan.id })}
                className="w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" /> Quét QR Thanh Toán Gói Này
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Wallet Top-up */}
      <section className="hh-surface rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Wallet className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="text-lg font-extrabold text-white">Nạp Tiền Vào Ví Qua Mã QR Ngân Hàng / MoMo</h2>
            <p className="text-xs text-gray-400">
              Chọn mệnh giá, tạo mã đơn và quét mã QR chính chủ ({bank.accountName}). Đơn chỉ hoàn thành sau khi Admin xác nhận giao dịch!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {TOPUP_AMOUNTS.map((amt) => (
            <button
              key={amt}
              onClick={() => setSelectedAmount(amt)}
              className={`p-4 rounded-xl border text-center cursor-pointer transition ${
                selectedAmount === amt
                  ? 'bg-[#262216] border-amber-400 text-white'
                  : 'bg-[#121318] border-[#262832] text-gray-300 hover:border-gray-500'
              }`}
            >
              <p className="text-sm font-extrabold">{amt.toLocaleString('vi-VN')}đ</p>
              <p className="text-[11px] text-amber-400 font-semibold mt-1">
                +{Math.floor(amt / 1000)} Linh Thạch
              </p>
            </button>
          ))}
        </div>

        <div className="pt-3 border-t border-[#262832] flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-bold text-white">
            Số tiền nạp: <span className="text-amber-400">{selectedAmount.toLocaleString('vi-VN')} VNĐ</span>
          </p>
          <button
            disabled={busy}
            onClick={() => createQrOrder({ amount: selectedAmount, orderType: 'topup' })}
            className="px-7 py-3 rounded-xl bg-[#d99b1e] hover:bg-[#eab308] text-[#111216] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
          >
            <QrCode className="w-4 h-4" /> {busy ? 'Đang tạo đơn...' : 'Tạo Đơn & Hiện Mã QR Thanh Toán'}
          </button>
        </div>
      </section>

      {/* My Recent Orders */}
      {user && myOrders.length > 0 && (
        <section className="hh-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" /> Lịch Sử Đơn Nạp & Thanh Toán Của Bạn
            </h3>
            <button
              type="button"
              onClick={loadMyOrders}
              className="text-xs text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-gray-400 border-b border-white/10">
                <tr>
                  <th className="py-2 pr-3">Mã Đơn</th>
                  <th className="py-2 pr-3">Loại</th>
                  <th className="py-2 pr-3">Số Tiền</th>
                  <th className="py-2 pr-3">Trạng Thái</th>
                  <th className="py-2">Thời Gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {myOrders.slice(0, 10).map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-amber-300">{ord.orderCode || ord.id}</td>
                    <td className="py-2.5 pr-3 text-gray-200">{ord.planName || 'Nạp Ví'}</td>
                    <td className="py-2.5 pr-3 font-bold text-white">{Number(ord.amount || 0).toLocaleString('vi-VN')}đ</td>
                    <td className="py-2.5 pr-3">
                      {ord.status === 'completed' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">✅ Đã hoàn thành</span>
                      ) : ord.status === 'rejected' ? (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">❌ Đã từ chối</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">⏳ Chờ Admin xác nhận</span>
                      )}
                    </td>
                    <td className="py-2.5 text-gray-400">{new Date(ord.createdAt).toLocaleString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* REAL OWNER QR MODAL */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#181a22] border border-amber-500/40 rounded-2xl p-6 space-y-4 text-center max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-extrabold text-white">Quét Mã QR Chuyển Khoản Chính Chủ</h3>
            <p className="text-xs text-gray-400">
              Chuyển đúng số tiền và ghi nội dung <strong className="text-amber-300">{transferMemo}</strong>. Sau khi chuyển xong, bấm xác nhận bên dưới để Admin duyệt hoàn thành đơn!
            </p>

            <div className="bg-white p-3 rounded-2xl w-60 mx-auto shadow-xl">
              <img
                src={qrImageSrc}
                alt="Mã QR Thanh Toán TEMV"
                onError={(e) => { e.currentTarget.src = '/assets/owner-qr.jpg'; }}
                className="w-full h-auto rounded-lg"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#11131a] border border-[#262a38] text-left text-xs space-y-1.5">
              <p className="flex justify-between gap-2">
                <span className="text-gray-400">Ngân hàng / Ví:</span>
                <strong className="text-white text-right">{bank.bankName || 'VietQR 24/7'}</strong>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-400">Số tài khoản / SĐT:</span>
                <strong className="text-amber-300">{bank.accountNo || '0335823036'}</strong>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-400">Chủ tài khoản:</span>
                <strong className="text-white">{bank.accountName || 'TUU TRAN TUAN'}</strong>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-400">Số tiền cần chuyển:</span>
                <strong className="text-amber-300">{orderAmount.toLocaleString('vi-VN')}đ</strong>
              </p>
              <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                <span className="text-gray-400">Nội dung CK bắt buộc:</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(transferMemo);
                    showToast('Đã sao chép mã đơn chuyển khoản!');
                  }}
                  className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  {transferMemo} <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Optional receipt proof & bank ref */}
            <div className="p-3 rounded-xl bg-[#11131a] border border-white/10 text-left space-y-2.5">
              <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Gửi thông tin để Admin xác nhận nhanh hơn:
              </div>
              <input
                type="text"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
                placeholder="Mã giao dịch ngân hàng (tùy chọn)..."
                className="w-full px-3 py-2 rounded-lg bg-[#0b0d13] border border-white/10 text-xs text-white outline-none"
              />
              <label className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-dashed border-white/20 text-xs text-gray-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                {uploadingProof ? 'Đang tải ảnh biên lai...' : proofUrl ? '✅ Đã đính kèm ảnh biên lai' : 'Tải ảnh chụp biên lai CK (tùy chọn)'}
                <input type="file" accept="image/*" onChange={handleUploadProof} className="hidden" />
              </label>
            </div>

            <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 font-semibold">
              {paymentOrder?.order?.status === 'completed'
                ? '✅ Admin đã xác nhận giao dịch — đơn đã hoàn thành!'
                : paymentOrder?.order?.userMarkedTransferred
                  ? '⏳ Đã gửi báo chuyển khoản! Đang chờ Admin xác nhận giao dịch để hoàn thành đơn...'
                  : '⏳ Sau khi quét QR chuyển khoản, hãy bấm "Tôi Đã Chuyển Khoản" để Admin xác nhận.'}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-[#252834] text-xs font-bold text-gray-300 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleMarkTransferred}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111216] text-xs font-extrabold cursor-pointer"
              >
                📩 Tôi Đã Chuyển Khoản
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckPayment}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Kiểm Tra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
