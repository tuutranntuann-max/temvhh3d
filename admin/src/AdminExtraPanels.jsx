import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  BadgeCheck,
  Megaphone,
  ShoppingBag,
  Plus,
  Trash2,
  RefreshCw,
  ExternalLink,
  Clock,
  CreditCard,
  Headphones,
  Send,
  KeyRound,
  Copy,
  Gift,
  Radio
} from 'lucide-react';
import { adminFetch } from './api';

// ==================== 1. TAB RIÊNG: XÁC NHẬN THANH TOÁN (NẠP VÍ / VIP / VÉ XEM PHIM) ====================
export function PaymentApprovalPanel({ onReloadAll, notify }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'topup' | 'vip_direct' | 'cinema_ticket'

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/payment-settings');
      setSettings(res);
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleApprove = async (tx) => {
    let realCinemaBookingCode = '';
    if (tx.orderType === 'cinema_ticket') {
      const entered = window.prompt(
        'Nhập Mã Đặt Vé Rạp Thật (CGV / Lotte / Beta / Galaxy) để gửi cho khách (để trống nếu muốn hệ thống tự cấp mã VE-xxxxxx):',
        ''
      );
      if (entered === null) return;
      realCinemaBookingCode = entered.trim();
    }
    setBusyId(tx.id);
    try {
      const res = await adminFetch(`/api/admin/transactions/${tx.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({
          note: 'Admin đã kiểm tra tài khoản ngân hàng & xác nhận thanh toán',
          realCinemaBookingCode
        })
      });
      notify?.(res.message || `Đã xác nhận hoàn thành đơn ${tx.orderCode}!`);
      await loadPayments();
      onReloadAll?.();
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (tx) => {
    const reason = window.prompt('Nhập lý do từ chối giao dịch:', 'Chưa thấy tiền vào tài khoản ngân hàng');
    if (reason === null) return;
    setBusyId(tx.id);
    try {
      const res = await adminFetch(`/api/admin/transactions/${tx.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      notify?.(res.message || `Đã từ chối đơn ${tx.orderCode}.`);
      await loadPayments();
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setBusyId('');
    }
  };

  const allPending = settings?.pendingTransactions || [];
  const pending = filterType === 'all'
    ? allPending
    : allPending.filter((t) => (t.orderType || t.type || 'topup') === filterType);
  const recent = settings?.recentTransactions || [];

  return (
    <div className="space-y-6">
      <section className="admin-card rounded-3xl p-6 space-y-5 border border-amber-500/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2">
              <CreditCard className="w-6 h-6" /> Xác Nhận Thanh Toán Chuyển Khoản ({allPending.length} đơn chờ)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Mọi đơn Nạp Ví, Mua VIP QR và Đặt Vé Xem Phim Rạp chỉ hoàn thành sau khi bạn kiểm tra tiền vào tài khoản ngân hàng và bấm &quot;Xác Nhận Thanh Toán&quot;.
            </p>
          </div>
          <button
            type="button"
            onClick={loadPayments}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Làm mới đơn
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `Tất Cả (${allPending.length})` },
            { id: 'topup', label: '💰 Nạp Ví' },
            { id: 'vip_direct', label: '👑 Mua VIP QR' },
            { id: 'cinema_ticket', label: '🎟️ Vé Xem Phim Rạp' }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                filterType === f.id
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-900/70 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">Đang tải danh sách đơn thanh toán...</p>
        ) : pending.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-white/5 text-center text-xs text-slate-400">
            Không có đơn thanh toán nào đang chờ xác nhận trong mục này.
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((tx) => (
              <div
                key={tx.id}
                className="p-4 rounded-2xl bg-slate-900/85 border border-amber-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-black">
                      {tx.orderCode || tx.id}
                    </span>
                    <span className="font-black text-white text-base">
                      {Number(tx.amount || 0).toLocaleString('vi-VN')}đ
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-bold">
                      {tx.planName || (tx.orderType === 'cinema_ticket' ? '🎟️ Vé Xem Phim' : '💰 Nạp Ví')}
                    </span>
                    {(tx.userMarkedTransferred || tx.customerMarkedPaid) && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                        📩 Khách báo đã CK
                      </span>
                    )}
                    {tx.webhookNotified && (
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                        🔔 NH đã báo tiền vào
                      </span>
                    )}
                  </div>
                  <p className="text-slate-300">
                    Tài khoản: <strong className="text-white">{tx.username || tx.userId}</strong>
                    {(tx.bankReferenceCode || tx.bankRefCode) ? ` • Mã GD NH: ${tx.bankReferenceCode || tx.bankRefCode}` : ''}
                    {' • '}{new Date(tx.createdAt).toLocaleString('vi-VN')}
                  </p>
                  {tx.proofImageUrl && (
                    <a
                      href={tx.proofImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-bold"
                    >
                      🖼️ Mở ảnh chụp biên lai chuyển khoản <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === tx.id}
                    onClick={() => handleApprove(tx)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Xác Nhận Thanh Toán
                  </button>
                  <button
                    type="button"
                    disabled={busyId === tx.id}
                    onClick={() => handleReject(tx)}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Từ Chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {recent.length > 0 && (
          <div className="pt-4 border-t border-white/10">
            <h3 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" /> Lịch Sử Xác Nhận Giao Dịch Gần Đây
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-3">Mã Đơn</th>
                    <th className="py-2 pr-3">Tài Khoản</th>
                    <th className="py-2 pr-3">Nội Dung</th>
                    <th className="py-2 pr-3">Số Tiền</th>
                    <th className="py-2 pr-3">Trạng Thái</th>
                    <th className="py-2">Thời Gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {recent.slice(0, 15).map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2 pr-3 font-mono text-amber-300">{tx.orderCode || tx.id}</td>
                      <td className="py-2 pr-3 text-white">{tx.username || tx.userId}</td>
                      <td className="py-2 pr-3 text-slate-300 max-w-[200px] truncate">{tx.planName || 'Nạp Ví'}</td>
                      <td className="py-2 pr-3 font-bold text-emerald-300">{Number(tx.amount || 0).toLocaleString('vi-VN')}đ</td>
                      <td className="py-2 pr-3">
                        {tx.status === 'completed' ? '✅ Đã xác nhận' : tx.status === 'rejected' ? '❌ Từ chối' : '⏳ Chờ duyệt'}
                      </td>
                      <td className="py-2 text-slate-400">{new Date(tx.createdAt).toLocaleString('vi-VN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// ==================== 2A. TAB RIÊNG: CẤU HÌNH OAUTH GOOGLE & FACEBOOK ====================
export function OAuthConfigPanel({ notify }) {
  const [oauth, setOauth] = useState({ googleClientId: '', facebookAppId: '' });
  const [saving, setSaving] = useState(false);
  const [smtp, setSmtp] = useState({ gmailUser: 'tuutranntuann@gmail.com', gmailAppPassword: '', senderName: 'TEMV — Xác Thực Bảo Mật', configured: false });
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpTesting, setSmtpTesting] = useState(false);

  useEffect(() => {
    adminFetch('/api/auth/oauth-config')
      .then((res) => setOauth({
        googleClientId: res?.googleClientId || '',
        facebookAppId: res?.facebookAppId || ''
      }))
      .catch(() => {});
    adminFetch('/api/admin/smtp-config')
      .then((res) => setSmtp((cur) => ({
        ...cur,
        gmailUser: res?.gmailUser || cur.gmailUser,
        senderName: res?.senderName || cur.senderName,
        configured: Boolean(res?.configured)
      })))
      .catch(() => {});
  }, []);

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    setSmtpSaving(true);
    try {
      const res = await adminFetch('/api/admin/smtp-config', {
        method: 'PUT',
        body: JSON.stringify({
          gmailUser: smtp.gmailUser,
          gmailAppPassword: smtp.gmailAppPassword,
          senderName: smtp.senderName
        })
      });
      setSmtp((cur) => ({ ...cur, configured: Boolean(res?.configured), gmailAppPassword: '' }));
      notify?.(res.message || 'Đã lưu cấu hình Gmail SMTP!');
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setSmtpSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setSmtpTesting(true);
    try {
      const res = await adminFetch('/api/admin/smtp-test', {
        method: 'POST',
        body: JSON.stringify({ toEmail: smtp.gmailUser })
      });
      notify?.(res.message || 'Đã gửi email thử nghiệm thành công!');
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setSmtpTesting(false);
    }
  };

  const handleSaveOAuth = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/oauth-config', {
        method: 'PUT',
        body: JSON.stringify(oauth)
      });
      notify?.(res.message || 'Đã lưu cấu hình đăng nhập trực tiếp Google & Facebook!');
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const copyText = (val, label) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    notify?.(`Đã sao chép ${label}: ${val}`);
  };

  const origins = [
    'https://temvtruyenhh3dvn.pages.dev',
    'https://temvtruyenhh3d.pages.dev',
    'http://localhost:5173',
    'http://localhost:4000'
  ];

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveOAuth} className="admin-card rounded-3xl p-6 space-y-5 border border-emerald-500/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-emerald-300 flex items-center gap-2">
              <KeyRound className="w-6 h-6" /> Cấu Hình OAuth 2.0 — Đăng Nhập Trực Tiếp Google & Facebook
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Khi dán Google Client ID hoặc Facebook App ID vào đây, người dùng bấm &quot;Tiếp tục với Google / Facebook&quot; sẽ mở thẳng cửa sổ chọn tài khoản thật (không cần nhập tay Gmail hay OTP).
            </p>
          </div>
          <div className="flex gap-2 text-xs font-bold">
            <span className={`px-3 py-1 rounded-full border ${oauth.googleClientId ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-slate-800 border-white/10 text-slate-400'}`}>
              {oauth.googleClientId ? '🟢 Google: Đã bật' : '⚪ Google: Chưa gắn'}
            </span>
            <span className={`px-3 py-1 rounded-full border ${oauth.facebookAppId ? 'bg-blue-500/20 border-blue-400/40 text-blue-300' : 'bg-slate-800 border-white/10 text-slate-400'}`}>
              {oauth.facebookAppId ? '🟢 Facebook: Đã bật' : '⚪ Facebook: Chưa gắn'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/75 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-white flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-red-500 text-white font-black text-[11px] flex items-center justify-center">G</span>
                Google OAuth Client ID
              </label>
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-cyan-300 hover:underline flex items-center gap-1"
              >
                Lấy mã tại Google Cloud <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="text"
              value={oauth.googleClientId}
              onChange={(e) => setOauth({ ...oauth, googleClientId: e.target.value })}
              placeholder="Ví dụ: 1234567890-abcdefg.apps.googleusercontent.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/15 focus:border-emerald-400 text-xs text-white font-mono outline-none"
            />
            <p className="text-[11px] text-slate-400">
              Vào Google Cloud → Credentials → Create OAuth Client ID → chọn <strong>Web application</strong> → dán các link Origin bên dưới.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/75 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-white flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white font-black text-[11px] flex items-center justify-center">f</span>
                Facebook App ID
              </label>
              <a
                href="https://developers.facebook.com/apps/"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-cyan-300 hover:underline flex items-center gap-1"
              >
                Lấy mã tại Meta Developers <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="text"
              value={oauth.facebookAppId}
              onChange={(e) => setOauth({ ...oauth, facebookAppId: e.target.value })}
              placeholder="Ví dụ: 123456789012345"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/15 focus:border-blue-400 text-xs text-white font-mono outline-none"
            />
            <p className="text-[11px] text-slate-400">
              Vào Meta Developers → Create App → thêm sản phẩm <strong>Facebook Login</strong> → bật Login with JavaScript SDK & dán domain bên dưới.
            </p>
          </div>
        </div>

        {/* Copyable Authorized JavaScript Origins */}
        <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 space-y-2">
          <p className="text-xs font-bold text-cyan-200">
            📋 Danh sách Authorized JavaScript Origins (Bấm để sao chép dán vào Google Cloud & Facebook App):
          </p>
          <div className="flex flex-wrap gap-2">
            {origins.map((org) => (
              <button
                key={org}
                type="button"
                onClick={() => copyText(org, 'Origin')}
                className="px-3 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-cyan-400/30 text-xs font-mono text-cyan-300 flex items-center gap-1.5 cursor-pointer"
              >
                <span>{org}</span>
                <Copy className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer shadow-lg"
        >
          {saving ? 'Đang lưu...' : '💾 Lưu Cấu Hình OAuth Google & Facebook'}
        </button>
      </form>

      {/* Gmail SMTP OTP Real Email Delivery */}
      <form onSubmit={handleSaveSmtp} className="admin-card rounded-3xl p-6 space-y-4 border border-amber-500/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2">
              📧 Gửi Mã OTP Thật Về Hộp Thư Gmail (Gmail SMTP)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Khi bật mục này, mỗi lần người dùng bấm &quot;Gửi Mã Về Máy&quot;, hệ thống sẽ <strong>gửi thư thật chứa mã 6 số trực tiếp về hộp thư Gmail</strong> của họ!
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${smtp.configured ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-slate-800 border-white/10 text-slate-400'}`}>
            {smtp.configured ? '🟢 Đã kết nối Gmail SMTP' : '⚪ Chưa gắn Mật Khẩu Ứng Dụng'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Gmail Gửi Thư Đi</label>
            <input
              type="email"
              required
              value={smtp.gmailUser}
              onChange={(e) => setSmtp({ ...smtp, gmailUser: e.target.value })}
              placeholder="tuutranntuann@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-300">Mật Khẩu Ứng Dụng Google (16 ký tự)</label>
              <a
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-cyan-300 hover:underline flex items-center gap-0.5"
              >
                Lấy mã <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={smtp.gmailAppPassword}
              onChange={(e) => setSmtp({ ...smtp, gmailAppPassword: e.target.value })}
              placeholder={smtp.configured ? 'Đã lưu — để trống nếu không đổi' : 'xxxx xxxx xxxx xxxx'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-amber-400/40 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Tên Người Gửi</label>
            <input
              type="text"
              value={smtp.senderName}
              onChange={(e) => setSmtp({ ...smtp, senderName: e.target.value })}
              placeholder="TEMV — Xác Thực Bảo Mật"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          💡 Hướng dẫn: Mở <strong>myaccount.google.com/apppasswords</strong> (cần bật Xác minh 2 bước của Google) → gõ tên <code>TEMV</code> → bấm <strong>Tạo</strong> → copy dãy 16 chữ cái dán vào ô trên rồi bấm Lưu &amp; Gửi Thử!
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={smtpSaving}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer"
          >
            {smtpSaving ? 'Đang lưu...' : '💾 Lưu Cấu Hình Gmail SMTP'}
          </button>
          <button
            type="button"
            disabled={!smtp.configured || smtpTesting}
            onClick={handleTestSmtp}
            className="px-5 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold text-xs disabled:opacity-40 cursor-pointer"
          >
            {smtpTesting ? 'Đang gửi thử...' : '📨 Gửi Thử Mã OTP Về Gmail Ngay'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ==================== 2B. TAB CẤP TÍCH XANH ====================
export function VerifiedUsersPanel({ users = [], onReloadAll, notify }) {
  const [busyId, setBusyId] = useState('');

  const handleToggleVerified = async (u) => {
    setBusyId(u.id);
    try {
      const next = !u.verified;
      const res = await adminFetch(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ verified: next })
      });
      notify?.(res.message || (next ? `Đã cấp Dấu Tích Xanh cho ${u.displayName}!` : `Đã gỡ Tích Xanh của ${u.displayName}.`));
      onReloadAll?.();
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="admin-card rounded-3xl p-6 space-y-4 border border-sky-500/30">
      <div>
        <h2 className="text-lg font-extrabold text-sky-300 flex items-center gap-2">
          <BadgeCheck className="w-5 h-5" /> Cấp / Gỡ Dấu Tích Xanh Cho Người Dùng
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Người dùng có Dấu Tích Xanh sẽ hiển thị huy hiệu xác minh màu xanh trên Navbar, Hồ sơ cá nhân, Bình luận và Phòng Chung.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {users.map((u) => (
          <div
            key={u.id}
            className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={u.avatar || '/assets/skins/standing_default.jpg'}
                alt={u.displayName}
                onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
                className="w-10 h-10 rounded-full object-cover shrink-0 bg-slate-800"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white flex items-center gap-1 truncate">
                  <span className="truncate">{u.displayName}</span>
                  {(u.verified || u.role === 'admin') && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {u.email || u.username} • {u.role === 'admin' ? 'Admin' : 'Thành viên'}
                </p>
              </div>
            </div>

            {u.role !== 'admin' ? (
              <button
                type="button"
                disabled={busyId === u.id}
                onClick={() => handleToggleVerified(u)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                  u.verified
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40 hover:bg-rose-500/30'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                {u.verified ? 'Gỡ Tích Xanh' : '☑️ Cấp Tích Xanh'}
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[11px] font-bold">
                Mặc định
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ==================== 3. TAB SHOP (HOA HỒNG TIỀN THẬT) & CHỮ CHẠY ====================
export function MarqueeAndToyShopPanel({ notify }) {
  const [marquee, setMarquee] = useState({ enabled: true, text: '', speedSeconds: 26, theme: 'cyan' });
  const [products, setProducts] = useState([]);
  const [shopConfig, setShopConfig] = useState({
    storeName: 'TEMV Shop',
    commissionRate: 12,
    affiliateNetwork: 'accesstrade',
    publisherId: '',
    utmSource: 'temvtruyenhh3dvn'
  });
  const [newProd, setNewProd] = useState({
    name: '',
    price: 250000,
    originalPrice: 350000,
    category: 'figure',
    partner: 'Shopee • AccessTrade',
    image: '',
    affiliateUrl: '',
    description: ''
  });

  const loadAll = async () => {
    try {
      const [mRes, sRes] = await Promise.all([
        adminFetch('/api/marquee'),
        adminFetch('/api/shop/products')
      ]);
      if (mRes?.marquee) setMarquee(mRes.marquee);
      if (sRes?.products) setProducts(sRes.products);
      if (sRes?.config || sRes?.shopConfig) setShopConfig((cur) => ({ ...cur, ...(sRes.config || sRes.shopConfig) }));
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveMarquee = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/marquee', {
        method: 'PUT',
        body: JSON.stringify(marquee)
      });
      notify?.(res.message || 'Đã cập nhật thanh thông báo chữ chạy!');
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  const handleSaveShopConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/shop/config', {
        method: 'PUT',
        body: JSON.stringify(shopConfig)
      });
      notify?.(res.message || 'Đã lưu mã nhận Hoa Hồng Affiliate!');
      loadAll();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/shop/products', {
        method: 'POST',
        body: JSON.stringify(newProd)
      });
      notify?.(res.message || 'Đã thêm sản phẩm vào Shop!');
      setNewProd({ ...newProd, name: '', image: '', affiliateUrl: '', description: '' });
      loadAll();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await adminFetch(`/api/admin/shop/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      notify?.('Đã xóa sản phẩm khỏi Shop!');
      loadAll();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Marquee Banner Settings */}
      <form onSubmit={handleSaveMarquee} className="admin-card rounded-3xl p-6 space-y-4 border border-cyan-500/30">
        <h2 className="text-lg font-extrabold text-cyan-300 flex items-center gap-2">
          <Megaphone className="w-5 h-5" /> Cài Đặt Thanh Thông Báo Chữ Chạy Trên Màn Hình
        </h2>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(marquee.enabled)}
            onChange={(e) => setMarquee({ ...marquee, enabled: e.target.checked })}
            className="accent-cyan-400"
          />
          Bật thanh thông báo chữ chạy ở đầu trang web
        </label>
        <textarea
          rows={2}
          value={marquee.text}
          onChange={(e) => setMarquee({ ...marquee, text: e.target.value })}
          placeholder="Nhập nội dung chữ chạy trên màn hình..."
          className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white outline-none"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Tốc độ chạy (giây / vòng)</label>
            <input
              type="number"
              min={12}
              max={60}
              value={marquee.speedSeconds || 26}
              onChange={(e) => setMarquee({ ...marquee, speedSeconds: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Màu giao diện</label>
            <select
              value={marquee.theme}
              onChange={(e) => setMarquee({ ...marquee, theme: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
            >
              <option value="cyan">Xanh Cyan & Tím</option>
              <option value="gold">Vàng Hoàng Kim</option>
              <option value="emerald">Xanh Ngọc Bích</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs cursor-pointer"
        >
          Lưu Thanh Thông Báo Chữ Chạy
        </button>
      </form>

      {/* Real Cash Affiliate Shop Manager */}
      <section className="admin-card rounded-3xl p-6 space-y-5 border border-amber-500/30">
        <div>
          <h2 className="text-lg font-extrabold text-amber-300 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" /> Quản Lý Shop & Mã Nhận Hoa Hồng Tiền Thật (AccessTrade / Shopee)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Nhập <strong>Publisher ID (AccessTrade VN)</strong> hoặc <strong>Shopee Affiliate ID</strong> của bạn 1 lần duy nhất bên dưới — hệ thống sẽ <strong>tự động gắn link ăn hoa hồng tiền thật</strong> cho TẤT CẢ sản phẩm trong kho hàng Shop (rút tiền trực tiếp về ngân hàng VN)!
          </p>
        </div>

        <form onSubmit={handleSaveShopConfig} className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={shopConfig.storeName || ''}
              onChange={(e) => setShopConfig({ ...shopConfig, storeName: e.target.value })}
              placeholder="Tên Shop"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <select
              value={shopConfig.affiliateNetwork || 'accesstrade'}
              onChange={(e) => setShopConfig({ ...shopConfig, affiliateNetwork: e.target.value })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              <option value="accesstrade">AccessTrade VN (DeepLink Tự Động Mọi Sàn)</option>
              <option value="shopee">Shopee Affiliate (af_siteid)</option>
              <option value="tiktok">TikTok Shop Affiliate</option>
            </select>
            <input
              type="text"
              value={shopConfig.publisherId || ''}
              onChange={(e) => setShopConfig({ ...shopConfig, publisherId: e.target.value })}
              placeholder="Nhập Publisher ID của bạn (VD: 5492819...)"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-400/50 text-xs text-amber-200 font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer"
            >
              💾 Lưu Mã Nhận Hoa Hồng
            </button>
          </div>
          <p className="text-[11px] text-amber-200/90">
            {shopConfig.publisherId
              ? `✅ Đang kích hoạt tự động gắn link hoa hồng thật (${shopConfig.affiliateNetwork.toUpperCase()} • ID: ${shopConfig.publisherId}) cho toàn bộ ${products.length} sản phẩm trong Shop!`
              : '⚠️ Chưa nhập Publisher ID: Đăng ký miễn phí tại pub2.accesstrade.vn hoặc affiliate.shopee.vn rồi dán mã ID vào ô trên để bắt đầu nhận tiền hoa hồng thật vào ngân hàng!'}
          </p>
        </form>

        <form onSubmit={handleAddProduct} className="space-y-3 p-4 rounded-2xl bg-slate-900/70 border border-white/10">
          <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-amber-400" /> Thêm Sản Phẩm Kho Hàng Vào Shop
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Tên sản phẩm..."
              value={newProd.name}
              onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <input
              type="url"
              required
              placeholder="Link sản phẩm gốc (Shopee / Lazada / Tiki / TikTok) — tự bọc link hoa hồng"
              value={newProd.affiliateUrl}
              onChange={(e) => setNewProd({ ...newProd, affiliateUrl: e.target.value })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <input
              type="number"
              required
              placeholder="Giá bán (VNĐ)"
              value={newProd.price}
              onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <input
              type="url"
              placeholder="Link ảnh sản phẩm (https://...)"
              value={newProd.image}
              onChange={(e) => setNewProd({ ...newProd, image: e.target.value })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <select
              value={newProd.category}
              onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              <option value="figure">Mô Hình Anime / Tiên Hiệp</option>
              <option value="toy">Đồ Chơi & Lắp Ráp</option>
              <option value="accessory">Phụ Kiện & Đèn 3D</option>
              <option value="tech">Đồ Công Nghệ & Gaming</option>
            </select>
            <input
              type="text"
              placeholder="Sàn đối tác (Shopee / Lazada / TikTok)"
              value={newProd.partner}
              onChange={(e) => setNewProd({ ...newProd, partner: e.target.value })}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            + Đăng Sản Phẩm Lên Shop
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {products.slice(0, 14).map((p) => (
            <div key={p.id} className="p-3 rounded-2xl bg-slate-900/70 border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={p.image || '/assets/logo-temv.jpg'}
                  alt={p.name}
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-800"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{p.name}</p>
                  <p className="text-[11px] text-amber-300 font-bold">
                    {Number(p.price || 0).toLocaleString('vi-VN')}đ • {p.clicks || 0} lượt click
                  </p>
                </div>
              </div>
              {!String(p.id).startsWith('ext_') && (
                <button
                  type="button"
                  onClick={() => handleDeleteProduct(p.id)}
                  className="p-2 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ==================== 4. TAB HỖ TRỢ TRỰC TIẾP VỚI NGƯỜI DÙNG (CHẤP NHẬN TỪ TRỢ LÝ AI) ====================
export function AdminSupportPanel({ notify }) {
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSessions = async () => {
    try {
      const res = await adminFetch('/api/admin/support/sessions');
      const list = res?.sessions || [];
      setSessions(list);
      if (!activeId && list.length > 0) setActiveId(list[0].id);
    } catch {}
  };

  useEffect(() => {
    loadSessions();
    const t = setInterval(loadSessions, 3000);
    return () => clearInterval(t);
  }, []);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0] || null;

  const handleAccept = async (session) => {
    setBusy(true);
    try {
      const res = await adminFetch(`/api/admin/support/${session.id}/accept`, { method: 'POST' });
      notify?.(res.message || 'Đã chấp nhận kết nối hỗ trợ!');
      setActiveId(session.id);
      loadSessions();
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleClose = async (session) => {
    setBusy(true);
    try {
      const res = await adminFetch(`/api/admin/support/${session.id}/close`, { method: 'POST' });
      notify?.(res.message || 'Đã đóng phiên hỗ trợ.');
      loadSessions();
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeSession || !replyText.trim()) return;
    const text = replyText.trim();
    setReplyText('');
    try {
      await adminFetch(`/api/support/${activeSession.id}/message`, {
        method: 'POST',
        body: JSON.stringify({ content: text })
      });
      loadSessions();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  return (
    <section className="admin-card rounded-3xl p-6 space-y-5 border border-emerald-500/30">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-emerald-300 flex items-center gap-2">
            <Headphones className="w-6 h-6" /> Chat Hỗ Trợ Trực Tiếp Với Người Dùng
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Khi khách bấm &quot;Gặp Admin Thật&quot; ở Trợ Lý AI, yêu cầu sẽ hiện tại đây. Bấm &quot;Chấp Nhận Hỗ Trợ&quot; để mở khóa khung nhắn tin 2 chiều!
          </p>
        </div>
        <button
          type="button"
          onClick={loadSessions}
          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[460px]">
        {/* Left: Request Queue */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {sessions.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-white/5 text-center text-xs text-slate-400">
              Chưa có yêu cầu hỗ trợ trực tiếp nào.
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-2 ${
                  activeSession?.id === s.id
                    ? 'bg-emerald-500/10 border-emerald-400/50'
                    : 'bg-slate-900/70 border-white/10 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={s.avatar || '/assets/skins/standing_default.jpg'} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{s.displayName}</p>
                      <p className="text-[10px] text-slate-400 truncate">{s.topic}</p>
                    </div>
                  </div>
                  {s.status === 'waiting_admin' ? (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-black shrink-0 animate-pulse">
                      ⏳ Chờ duyệt
                    </span>
                  ) : s.status === 'active' ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black shrink-0">
                      🟢 Đang chat
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-slate-700 text-slate-300 text-[10px] font-bold shrink-0">
                      🔒 Đã đóng
                    </span>
                  )}
                </div>

                {s.status === 'waiting_admin' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAccept(s);
                    }}
                    className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    ✅ Chấp Nhận Hỗ Trợ Ngay
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Right: Live 2-Way Chat Window */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-950/80 border border-white/10 flex flex-col overflow-hidden">
          {!activeSession ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              Chọn một yêu cầu hỗ trợ bên trái để xem và trò chuyện.
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-white/[0.02]">
                <div>
                  <p className="text-sm font-black text-white">{activeSession.displayName}</p>
                  <p className="text-[11px] text-slate-400">{activeSession.topic}</p>
                </div>
                <div className="flex items-center gap-2">
                  {activeSession.status === 'waiting_admin' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAccept(activeSession)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      ✅ Chấp Nhận
                    </button>
                  )}
                  {activeSession.status === 'active' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClose(activeSession)}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 font-bold text-xs cursor-pointer"
                    >
                      🔒 Kết Thúc
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[360px]">
                {(activeSession.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.senderRole === 'admin' ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] text-slate-400 px-1 mb-0.5">{m.senderName}</span>
                    <div
                      className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs ${
                        m.senderRole === 'admin'
                          ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-sm'
                          : m.senderRole === 'user'
                            ? 'bg-cyan-500/20 border border-cyan-400/35 text-cyan-100 rounded-bl-sm'
                            : 'bg-white/5 text-amber-200'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="p-3 border-t border-white/10 flex gap-2">
                <input
                  type="text"
                  disabled={activeSession.status !== 'active'}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    activeSession.status === 'active'
                      ? 'Nhập tin nhắn hỗ trợ khách hàng...'
                      : 'Bấm "Chấp Nhận" trước để bắt đầu nhắn tin...'
                  }
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 focus:border-emerald-400 disabled:opacity-50 text-xs text-white outline-none"
                />
                <button
                  type="submit"
                  disabled={activeSession.status !== 'active' || !replyText.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Gửi
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// ==================== 5. TAB RIÊNG: TÀI KHOẢN ĐANG HOẠT ĐỘNG (ONLINE) & GIFTCODE (TOKEN + LINH THẠCH) ====================
export function GiftCodeAndOnlinePanel({ users = [], onReloadAll, notify }) {
  const GC_STORAGE_KEY = 'temv_admin_giftcodes_v1';
  const readCachedGiftCodes = () => {
    try {
      const raw = localStorage.getItem(GC_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const writeCachedGiftCodes = (list) => {
    try {
      localStorage.setItem(GC_STORAGE_KEY, JSON.stringify(Array.isArray(list) ? list : []));
    } catch {}
  };

  const [giftCodes, setGiftCodes] = useState(() => readCachedGiftCodes());
  const [form, setForm] = useState({
    code: '',
    title: '',
    tokens: 100,
    linhThach: 200,
    maxUses: 50,
    expiresAt: ''
  });
  const [editingId, setEditingId] = useState('');
  const [editDraft, setEditDraft] = useState({ tokens: 0, linhThach: 0, maxUses: 50 });
  const [busy, setBusy] = useState(false);

  const loadGiftCodes = async () => {
    try {
      const res = await adminFetch('/api/admin/giftcodes');
      const serverList = Array.isArray(res?.giftCodes) ? res.giftCodes : [];
      const cached = readCachedGiftCodes();
      // Auto-restore missing GiftCodes to server if Render restarted/redeployed!
      const missingOnServer = cached.filter((c) => c?.code && !serverList.some((s) => s.code === c.code));
      if (missingOnServer.length > 0) {
        try {
          const restored = await adminFetch('/api/admin/giftcodes/restore', {
            method: 'POST',
            body: JSON.stringify({ giftCodes: missingOnServer })
          });
          const merged = Array.isArray(restored?.giftCodes) ? restored.giftCodes : [...serverList, ...missingOnServer];
          setGiftCodes(merged);
          writeCachedGiftCodes(merged);
          return;
        } catch {}
      }
      setGiftCodes(serverList);
      writeCachedGiftCodes(serverList);
    } catch {
      const cached = readCachedGiftCodes();
      if (cached.length > 0) setGiftCodes(cached);
    }
  };

  useEffect(() => {
    loadGiftCodes();
    const t = setInterval(() => {
      onReloadAll?.();
    }, 10000);
    return () => clearInterval(t);
  }, []);

  const onlineUsers = users.filter((u) => u.isOnline);

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản "${u.displayName}" (${u.email || u.username}) không?`)) return;
    try {
      const res = await adminFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      notify?.(res.message || 'Đã xóa tài khoản!');
      onReloadAll?.();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  const handleCreateGiftCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/giftcodes', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      notify?.(res.message || 'Đã tạo mã quà tặng!');
      setForm({ code: '', title: '', tokens: 100, linhThach: 200, maxUses: 50, expiresAt: '' });
      if (res?.giftCode) {
        setGiftCodes((prev) => {
          const next = [res.giftCode, ...prev.filter((x) => x.code !== res.giftCode.code)];
          writeCachedGiftCodes(next);
          return next;
        });
      }
      loadGiftCodes();
    } catch (err) {
      notify?.(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (gc) => {
    try {
      const res = await adminFetch(`/api/admin/giftcodes/${gc.id}`, {
        method: 'PUT',
        body: JSON.stringify(editDraft)
      });
      notify?.(res.message || 'Đã cập nhật mã quà tặng!');
      setEditingId('');
      if (res?.giftCode) {
        setGiftCodes((prev) => {
          const next = prev.map((x) => (x.id === gc.id ? res.giftCode : x));
          writeCachedGiftCodes(next);
          return next;
        });
      }
      loadGiftCodes();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  const handleToggleGiftActive = async (gc) => {
    try {
      const res = await adminFetch(`/api/admin/giftcodes/${gc.id}`, {
        method: 'PUT',
        body: JSON.stringify({ active: !gc.active })
      });
      notify?.(gc.active ? `Đã tạm khóa mã ${gc.code}` : `Đã mở lại mã ${gc.code}`);
      if (res?.giftCode) {
        setGiftCodes((prev) => {
          const next = prev.map((x) => (x.id === gc.id ? res.giftCode : x));
          writeCachedGiftCodes(next);
          return next;
        });
      }
      loadGiftCodes();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  const handleDeleteGift = async (gc) => {
    try {
      await adminFetch(`/api/admin/giftcodes/${gc.id}`, { method: 'DELETE' });
      notify?.(`Đã xóa mã ${gc.code}`);
      setGiftCodes((prev) => {
        const next = prev.filter((x) => x.id !== gc.id && x.code !== gc.code);
        writeCachedGiftCodes(next);
        return next;
      });
      loadGiftCodes();
    } catch (err) {
      notify?.(err.message, true);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Tài Khoản Đang Hoạt Động (Online) */}
      <section className="admin-card rounded-3xl p-6 space-y-4 border border-emerald-500/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-emerald-300 flex items-center gap-2">
              <Radio className="w-5 h-5 animate-pulse" /> Tài Khoản Đang Hoạt Động ({onlineUsers.length} Online / {users.length} Tài khoản thật)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Theo dõi trực tiếp các tài khoản đang online trong 5 phút gần nhất (tự động cập nhật mỗi 10 giây).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onReloadAll?.()}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {users.map((u) => (
            <div
              key={u.id}
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                u.isOnline
                  ? 'bg-emerald-500/10 border-emerald-400/40'
                  : 'bg-slate-900/75 border-white/10'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src={u.avatar || '/assets/skins/standing_default.jpg'}
                    alt={u.displayName}
                    className="w-10 h-10 rounded-full object-cover bg-slate-800"
                  />
                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-slate-950 ${
                      u.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white flex items-center gap-1 truncate">
                    <span className="truncate">{u.displayName}</span>
                    {(u.verified || u.role === 'admin') && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${u.isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                      {u.isOnline ? '● Online' : 'Offline'}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{u.email || u.username}</p>
                  <p className="text-[10px] text-amber-300 mt-0.5">
                    💎 {(u.items?.linhThach || 0).toLocaleString('vi-VN')} Linh Thạch • 🤖 {(u.aiTokens || 0).toLocaleString('vi-VN')} Token AI
                  </p>
                </div>
              </div>

              {u.role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => handleDeleteUser(u)}
                  title="Xóa tài khoản này"
                  className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 2. Tạo & Chỉnh Sửa Mã Quà Tặng GiftCode (CHỈ TẶNG TOKEN AI & LINH THẠCH) */}
      <section className="admin-card rounded-3xl p-6 space-y-5 border border-amber-500/35">
        <div>
          <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2">
            <Gift className="w-6 h-6" /> Quản Lý Mã Quà Tặng GiftCode (Chỉ Tặng Token AI &amp; Linh Thạch)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Tạo và chỉnh sửa mã quà tặng cho người dùng nhập ở trang Ví / VIP. Mỗi mã chỉ tặng <strong>Token AI</strong> và <strong>Linh Thạch</strong>.
          </p>
        </div>

        <form onSubmit={handleCreateGiftCode} className="p-4 rounded-2xl bg-slate-900/75 border border-white/10 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Mã GiftCode (để trống = tự tạo ngẫu nhiên)</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="VD: TEMV2026"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-400/40 text-xs font-mono font-bold text-amber-300 uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Tên sự kiện / mô tả quà</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="VD: Quà Tân Thủ / Sự Kiện Cuối Tuần"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-cyan-300 font-bold mb-1">🤖 Số Token AI tặng</label>
              <input
                type="number"
                min={0}
                value={form.tokens}
                onChange={(e) => setForm({ ...form, tokens: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-cyan-400/40 text-xs text-cyan-200 font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] text-amber-300 font-bold mb-1">💎 Số Linh Thạch tặng</label>
              <input
                type="number"
                min={0}
                value={form.linhThach}
                onChange={(e) => setForm({ ...form, linhThach: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-400/40 text-xs text-amber-200 font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Số lượt nhập tối đa</label>
              <input
                type="number"
                min={1}
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Ngày hết hạn (tùy chọn)</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> {busy ? 'Đang tạo...' : 'Tạo Mã Quà Tặng Mới'}
          </button>
        </form>

        {/* List of GiftCodes with Edit / Copy / Toggle / Delete */}
        <div className="space-y-3">
          {giftCodes.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-white/5 text-center text-xs text-slate-400">
              Chưa có mã quà tặng nào. Hãy tạo mã đầu tiên ở khung trên!
            </div>
          ) : (
            giftCodes.map((gc) => {
              const isEditing = editingId === gc.id;
              return (
                <div
                  key={gc.id}
                  className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(gc.code).catch(() => {});
                          notify?.(`Đã copy mã ${gc.code}!`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-black flex items-center gap-1 cursor-pointer"
                      >
                        {gc.code} <Copy className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-white">{gc.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${gc.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                        {gc.active ? 'Đang mở' : 'Đã khóa'}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <label className="text-[11px] text-cyan-300">
                          Token:
                          <input
                            type="number"
                            min={0}
                            value={editDraft.tokens}
                            onChange={(e) => setEditDraft({ ...editDraft, tokens: Number(e.target.value) })}
                            className="ml-1 w-20 px-2 py-1 rounded bg-slate-950 border border-cyan-400/40 text-white"
                          />
                        </label>
                        <label className="text-[11px] text-amber-300">
                          Linh Thạch:
                          <input
                            type="number"
                            min={0}
                            value={editDraft.linhThach}
                            onChange={(e) => setEditDraft({ ...editDraft, linhThach: Number(e.target.value) })}
                            className="ml-1 w-24 px-2 py-1 rounded bg-slate-950 border border-amber-400/40 text-white"
                          />
                        </label>
                        <label className="text-[11px] text-slate-300">
                          Lượt tối đa:
                          <input
                            type="number"
                            min={1}
                            value={editDraft.maxUses}
                            onChange={(e) => setEditDraft({ ...editDraft, maxUses: Number(e.target.value) })}
                            className="ml-1 w-20 px-2 py-1 rounded bg-slate-950 border border-white/20 text-white"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(gc)}
                          className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black cursor-pointer"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId('')}
                          className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-300 cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-300">
                        Quà tặng: <strong className="text-cyan-300">+{gc.tokens} Token AI</strong> •{' '}
                        <strong className="text-amber-300">+{gc.linhThach} Linh Thạch</strong> • Đã dùng:{' '}
                        <strong>{(gc.usedBy || []).length}/{gc.maxUses}</strong>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(gc.id);
                        setEditDraft({ tokens: gc.tokens, linhThach: gc.linhThach, maxUses: gc.maxUses });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-xs font-bold cursor-pointer"
                    >
                      ✏️ Sửa Quà
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleGiftActive(gc)}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      {gc.active ? 'Khóa' : 'Mở'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGift(gc)}
                      className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
