import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UserPlus, LogIn, Mail, Phone, Lock, User, ShieldCheck, Smartphone, Send, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

function loadExternalScript(src, id) {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) return resolve();
    const s = document.createElement('script');
    s.id = id;
    s.src = src;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Không thể tải SDK đăng nhập!'));
    document.head.appendChild(s);
  });
}

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, login, socialLogin, register, setUser, gameConfig, showToast } = useApp();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'rename_after_oauth'
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState('male');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [selectedAvatar, setSelectedAvatar] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Real OAuth 2.0 Config (Google Client ID & Facebook App ID)
  const [oauthConfig, setOauthConfig] = useState({ googleClientId: '', facebookAppId: '' });
  const [oauthBusy, setOauthBusy] = useState('');
  const [oauthUser, setOauthUser] = useState(null);
  const [customName, setCustomName] = useState('');

  useEffect(() => {
    if (!authModalOpen) return;
    apiFetch('/api/auth/oauth-config')
      .then((res) => setOauthConfig({
        googleClientId: res?.googleClientId || '',
        facebookAppId: res?.facebookAppId || ''
      }))
      .catch(() => {});
  }, [authModalOpen]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  if (!authModalOpen) return null;

  const avatars = gameConfig.avatarPresets || [];

  // ==================== ĐĂNG NHẬP TRỰC TIẾP QUA POPUP GOOGLE OAUTH 2.0 ====================
  const handleDirectGoogleOAuth = async () => {
    if (!oauthConfig.googleClientId) {
      showToast('Chưa gắn Google Client ID! Admin hãy vào Web Admin → Cấp Tích Xanh & OAuth GG/FB để dán Google Client ID (miễn phí từ Google Cloud).', 'error');
      return;
    }
    setOauthBusy('google');
    try {
      await loadExternalScript('https://accounts.google.com/gsi/client', 'temv-google-gsi');
      if (!window.google?.accounts?.oauth2) {
        throw new Error('Google OAuth SDK chưa sẵn sàng.');
      }
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: oauthConfig.googleClientId,
        scope: 'openid email profile',
        callback: async (tokenResp) => {
          if (tokenResp?.error || !tokenResp?.access_token) {
            setOauthBusy('');
            showToast('Bạn đã hủy hoặc chưa cấp quyền đăng nhập Google.', 'error');
            return;
          }
          try {
            const res = await socialLogin({
              provider: 'google',
              accessToken: tokenResp.access_token
            });
            if (res?.isNewUser && res?.user) {
              setOauthUser(res.user);
              setCustomName(res.user.displayName || '');
              setMode('rename_after_oauth');
            }
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            setOauthBusy('');
          }
        }
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      setOauthBusy('');
      showToast(err.message, 'error');
    }
  };

  // ==================== ĐĂNG NHẬP TRỰC TIẾP QUA POPUP FACEBOOK LOGIN SDK ====================
  const handleDirectFacebookOAuth = async () => {
    if (!oauthConfig.facebookAppId) {
      showToast('Chưa gắn Facebook App ID! Admin hãy vào Web Admin → Cấp Tích Xanh & OAuth GG/FB để dán Facebook App ID (miễn phí từ Meta Developers).', 'error');
      return;
    }
    setOauthBusy('facebook');
    try {
      await loadExternalScript('https://connect.facebook.net/vi_VN/sdk.js', 'temv-fb-sdk');
      if (!window.FB) throw new Error('Facebook SDK chưa sẵn sàng.');
      window.FB.init({
        appId: oauthConfig.facebookAppId,
        cookie: true,
        xfbml: false,
        version: 'v19.0'
      });
      window.FB.login(
        async (resp) => {
          const accessToken = resp?.authResponse?.accessToken;
          if (!accessToken) {
            setOauthBusy('');
            showToast('Bạn đã hủy đăng nhập Facebook.', 'error');
            return;
          }
          try {
            const res = await socialLogin({
              provider: 'facebook',
              fbAccessToken: accessToken
            });
            if (res?.isNewUser && res?.user) {
              setOauthUser(res.user);
              setCustomName(res.user.displayName || '');
              setMode('rename_after_oauth');
            }
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            setOauthBusy('');
          }
        },
        { scope: 'public_profile,email' }
      );
    } catch (err) {
      setOauthBusy('');
      showToast(err.message, 'error');
    }
  };

  const saveOAuthProfile = async (name) => {
    if (!oauthUser) return;
    const profile = { gender };
    const nextName = String(name || '').trim();
    if (nextName && nextName !== oauthUser.displayName) profile.displayName = nextName;

    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile)
      });
      if (res?.user) setUser(res.user);
      if (profile.displayName) showToast(`Đã đổi tên hiển thị thành "${profile.displayName}"!`);
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }
    setMode('login');
    setOauthUser(null);
    setAuthModalOpen(false);
  };

  const handleSaveCustomNameAfterOAuth = async (e) => {
    e.preventDefault();
    await saveOAuthProfile(customName);
  };

  const getOtpTarget = () => {
    if (mode === 'login') return identifier.trim();
    return email.trim().toLowerCase();
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      showToast('Vui lòng bấm "Gửi Mã Về Máy" và nhập đủ 6 số OTP từ Gmail!', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Mật khẩu mới tối thiểu 6 ký tự!', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), otpCode: otpCode.trim(), newPassword })
      });
      showToast(res.message || 'Đổi mật khẩu thành công!');
      setIdentifier(email.trim().toLowerCase());
      setPassword('');
      setNewPassword('');
      setOtpCode('');
      setOtpHint(null);
      setMode('login');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async () => {
    const target = getOtpTarget();
    if (!target) {
      showToast('Vui lòng nhập Gmail hoặc Số điện thoại trước khi gửi mã OTP!', 'error');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await apiFetch('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier: target, purpose: mode })
      });
      setOtpHint({
        code: res.deviceOtpCode || '',
        sentViaGmail: Boolean(res.sentViaGmail),
        maskedTarget: res.maskedTarget,
        message: res.message
      });
      setCountdown(60);
      showToast(res.message || 'Đã gửi mã xác thực 6 số về máy của bạn!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      showToast('Vui lòng bấm "Gửi Mã Về Máy" và nhập đủ 6 số mã xác thực OTP!', 'error');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(identifier.trim(), password, otpCode.trim());
      } else {
        const cleanEmail = email.trim().toLowerCase();
        const cleanUsername = username.trim() || cleanEmail;
        await register({
          username: cleanUsername,
          email: cleanEmail,
          password,
          otpCode: otpCode.trim(),
          displayName: displayName.trim() || cleanUsername.split('@')[0],
          avatar: selectedAvatar || avatars[0],
          gender
        });
      }
      setOtpCode('');
      setOtpHint(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-md bg-[#181920] rounded-2xl p-6 sm:p-7 border border-[#2c2f3b] shadow-2xl max-h-[92vh] overflow-y-auto"
        >
          <button
            onClick={() => {
              setMode('login');
              setAuthModalOpen(false);
            }}
            className="absolute top-4 right-4 p-2 rounded-lg bg-[#242732] hover:bg-[#2f3342] text-gray-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* QUÊN MẬT KHẨU (ĐẶT LẠI BẰNG MÃ OTP GỬI VỀ GMAIL) */}
          {mode === 'forgot' ? (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div className="text-center mb-2">
                <img src="/assets/logo-temv.jpg" alt="TEMV" className="h-11 mx-auto object-contain mix-blend-lighten mb-2" />
                <h2 className="text-lg font-extrabold text-white">🔑 Quên Mật Khẩu</h2>
                <p className="text-xs text-gray-400 mt-1">
                  Nhập Gmail tài khoản để nhận mã OTP 6 số và đặt lại mật khẩu mới
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-400" /> Địa chỉ Gmail tài khoản *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nhapgmailcuaban@gmail.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#11131a] border border-cyan-500/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" /> Mã OTP gửi về Gmail *
                  </label>
                  <button
                    type="button"
                    disabled={sendingOtp || countdown > 0}
                    onClick={handleSendOtp}
                    className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    {sendingOtp ? 'Đang gửi...' : countdown > 0 ? `Gửi lại (${countdown}s)` : 'Gửi Mã Về Gmail'}
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Nhập mã OTP 6 số từ hộp thư Gmail..."
                  className="w-full px-4 py-2 rounded-xl bg-[#0b0d13] border border-[#2a2d38] focus:border-cyan-400 outline-none text-sm font-mono tracking-[0.35em] text-center text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" /> Mật khẩu mới *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-emerald-400 outline-none text-sm text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer shadow-lg"
              >
                {submitting ? 'Đang cập nhật...' : '✅ Xác Nhận & Đặt Mật Khẩu Mới'}
              </button>

              <button
                type="button"
                onClick={() => { setMode('login'); setOtpCode(''); setOtpHint(null); }}
                className="w-full py-2 text-xs font-bold text-gray-400 hover:text-white cursor-pointer"
              >
                ← Quay lại Đăng Nhập
              </button>
            </form>
          ) : mode === 'rename_after_oauth' && oauthUser ? (
            <form onSubmit={handleSaveCustomNameAfterOAuth} className="space-y-4 text-center">
              <img
                src={oauthUser.avatar || '/assets/skins/standing_default.jpg'}
                alt={oauthUser.displayName}
                className="w-20 h-20 rounded-full object-cover mx-auto ring-4 ring-emerald-400/50"
              />
              <div>
                <h2 className="text-lg font-extrabold text-white flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Liên Kết Thành Công!
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Bạn có thể giữ nguyên tên từ tài khoản Google/Facebook hoặc đặt tên hiển thị riêng trên TEMV:
                </p>
              </div>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Nhập tên hiển thị..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-emerald-400/40 focus:border-emerald-400 outline-none text-sm text-white text-center font-bold"
              />
              <div className="flex gap-2">
                {[
                  { value: 'male', label: 'Nam' },
                  { value: 'female', label: 'Nữ' }
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setGender(option.value)}
                    className={`flex-1 rounded-xl border py-2.5 text-xs font-bold cursor-pointer ${
                      gender === option.value
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-gray-400'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => saveOAuthProfile(oauthUser.displayName)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-gray-200 cursor-pointer"
                >
                  Giữ Tên & Vào Web
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  Lưu Tên & Vào Web
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="text-center mb-4">
                <img
                  src="/assets/logo-temv.jpg"
                  alt="TEMV"
                  className="h-12 mx-auto object-contain mix-blend-lighten mb-2"
                />
                <h2 className="text-lg font-extrabold text-white">
                  {mode === 'login' ? 'Đăng Nhập Tài Khoản TEMV' : 'Đăng Ký Tài Khoản Chính Thức'}
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Liên kết trực tiếp bằng Google / Facebook hoặc đăng nhập bằng tài khoản TEMV
                </p>
              </div>

              {/* Direct Real OAuth Popup Buttons (NO manual email form!) */}
              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <button
                  type="button"
                  disabled={Boolean(oauthBusy)}
                  onClick={handleDirectGoogleOAuth}
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-gray-100 text-slate-900 font-extrabold text-xs flex items-center justify-center gap-2 transition shadow cursor-pointer disabled:opacity-60"
                >
                  <span className="w-5 h-5 rounded-full bg-red-500 text-white font-black text-xs flex items-center justify-center">G</span>
                  {oauthBusy === 'google' ? 'Đang mở Google...' : 'Tiếp tục với Google'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(oauthBusy)}
                  onClick={handleDirectFacebookOAuth}
                  className="py-2.5 px-3 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-extrabold text-xs flex items-center justify-center gap-2 transition shadow cursor-pointer disabled:opacity-60"
                >
                  <span className="w-5 h-5 rounded-full bg-white text-[#1877F2] font-black text-xs flex items-center justify-center">f</span>
                  {oauthBusy === 'facebook' ? 'Đang mở FB...' : 'Tiếp tục với Facebook'}
                </button>
              </div>

              <div className="flex items-center gap-3 my-3">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Hoặc dùng tài khoản TEMV</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              {/* Primary Tabs */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#111216] mb-4 border border-[#262832]">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setOtpCode(''); setOtpHint(null); }}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    mode === 'login' ? 'bg-[#d99b1e] text-[#111216]' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" /> Đăng Nhập
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setOtpCode(''); setOtpHint(null); }}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    mode === 'register' ? 'bg-[#d99b1e] text-[#111216]' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" /> Đăng Ký Mới
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'login' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-amber-400" /> Gmail / Số điện thoại / Tên tài khoản
                      </label>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Nhập Gmail hoặc Số điện thoại..."
                        className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-amber-400" /> Mật khẩu
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setEmail(identifier.includes('@') ? identifier.trim() : '');
                            setOtpCode('');
                            setOtpHint(null);
                            setMode('forgot');
                          }}
                          className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
                        >
                          Quên mật khẩu?
                        </button>
                      </div>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu..."
                        className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-amber-400" /> Địa chỉ Email (Gmail) *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="vidu@gmail.com"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-sky-400" /> Tên hiển thị *
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Tên đạo hữu"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1">Giới tính nhân vật *</label>
                      <select
                        required
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                      >
                        <option value="male">Nam</option>
                        <option value="female">Nữ</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-400" /> Mật khẩu *
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự..."
                        className="w-full px-4 py-2.5 rounded-xl bg-[#111216] border border-[#2a2d38] focus:border-amber-400 outline-none text-sm text-white"
                      />
                    </div>
                  </>
                )}

                {/* Mandatory Device OTP Box for Email/Password Login & Register */}
                <div className="p-3.5 rounded-xl bg-[#11131a] border border-cyan-500/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5" /> Mã xác thực OTP gửi về máy *
                    </label>
                    <button
                      type="button"
                      disabled={sendingOtp || countdown > 0}
                      onClick={handleSendOtp}
                      className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      {sendingOtp ? 'Đang gửi...' : countdown > 0 ? `Gửi lại (${countdown}s)` : 'Gửi Mã Về Máy'}
                    </button>
                  </div>

                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Nhập mã OTP 6 chữ số..."
                    className="w-full px-4 py-2 rounded-xl bg-[#0b0d13] border border-[#2a2d38] focus:border-cyan-400 outline-none text-sm font-mono tracking-[0.35em] text-center text-white"
                  />

                  {otpHint && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-[11px] text-emerald-200 flex items-center justify-between gap-2">
                      {otpHint.sentViaGmail ? (
                        <span className="flex items-center gap-1.5">
                          <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                          📧 Đã gửi mã OTP 6 số thật về hộp thư Gmail ({otpHint.maskedTarget})! Hãy mở Gmail để nhập mã.
                        </span>
                      ) : (
                        <>
                          <span className="flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                            Mã OTP thiết bị ({otpHint.maskedTarget}):
                          </span>
                          <button
                            type="button"
                            onClick={() => setOtpCode(otpHint.code)}
                            className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 font-black tracking-widest cursor-pointer"
                          >
                            {otpHint.code}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#d99b1e] hover:bg-[#eab308] text-[#111216] font-extrabold text-sm cursor-pointer shadow-lg"
                >
                  {submitting
                    ? 'Đang xác thực...'
                    : mode === 'login'
                      ? 'Xác Nhận OTP & Đăng Nhập'
                      : 'Xác Nhận OTP & Tạo Tài Khoản'}
                </button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
