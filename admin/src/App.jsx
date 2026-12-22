import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  LayoutDashboard,
  BookOpen,
  Film,
  Bell,
  Users,
  Sparkles,
  LogOut,
  Plus,
  Trash2,
  Upload,
  Download,
  Square,
  Crown,
  Send,
  Globe,
  Bot,
  Coins,
  BadgeCheck,
  ShoppingBag,
  CreditCard,
  Headphones,
  KeyRound,
  Gift
} from 'lucide-react';
import { adminFetch } from './api';
import ExternalApiSyncPanel from './ExternalApiSyncPanel';
import AiConnectionPanel from './AiConnectionPanel';
import AiTokenConfigPanel from './AiTokenConfigPanel';
import { PaymentApprovalPanel, OAuthConfigPanel, VerifiedUsersPanel, MarqueeAndToyShopPanel, AdminSupportPanel, GiftCodeAndOnlinePanel } from './AdminExtraPanels';

export default function App() {
  const [adminUser, setAdminUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('dashboard'); // dashboard | api_sync | ai | stories | movies | notifications | users_game
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState(null);
  const [gameMaint, setGameMaint] = useState({
    enabled: false,
    message: 'Server game Tu Luyện đang bảo trì nâng cấp đại cảnh giới, vui lòng quay lại sau!',
    durationMinutes: 30,
    endAt: null
  });
  const [savingMaint, setSavingMaint] = useState(false);
  const [stories, setStories] = useState([]);
  const [movies, setMovies] = useState([]);
  const [users, setUsers] = useState([]);
  const [realms, setRealms] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState(null);
  const [paymentSettingsError, setPaymentSettingsError] = useState('');
  const [sepayForm, setSepayForm] = useState({ merchantId: '', secretKey: '', environment: 'sandbox' });
  const [sepaySecretConfigured, setSepaySecretConfigured] = useState(false);
  const [showSepaySecret, setShowSepaySecret] = useState(false);
  const [testingSepay, setTestingSepay] = useState(false);
  const [uploadingPaymentQr, setUploadingPaymentQr] = useState(false);

  // Story Forms
  const [newStory, setNewStory] = useState({
    type: 'novel',
    title: '',
    author: '',
    cover: '',
    genres: 'Tiên Hiệp, Huyền Huyễn',
    description: '',
    isFeatured: true
  });
  const [selectedStoryId, setSelectedStoryId] = useState('');
  const [newChapter, setNewChapter] = useState({
    number: '',
    title: '',
    content: '',
    comicPagesText: '',
    isVipEarly: true,
    earlyHours: 48
  });
  const [bulkRawText, setBulkRawText] = useState('');
  const [storyImportLink, setStoryImportLink] = useState('');
  const [importTargetMode, setImportTargetMode] = useState('new'); // 'new' | 'existing'
  const [importMaxChapters, setImportMaxChapters] = useState(25);
  const [importLinkBusy, setImportLinkBusy] = useState(false);
  const [importProgress, setImportProgress] = useState(null);
  const [activeImportJobId, setActiveImportJobId] = useState('');
  const [importingStoryFile, setImportingStoryFile] = useState(false);
  const importPollRef = useRef(null);
  const [bankForm, setBankForm] = useState({
    bankId: 'MB',
    bankName: 'MB Bank',
    accountNo: '0999888777',
    accountName: 'TEMV TRUYEN TU TIEN'
  });

  // Movie Forms
  const [newMovie, setNewMovie] = useState({
    title: '',
    director: '',
    poster: '',
    genres: 'Hoạt Hình 3D, Tu Tiên, 4K',
    year: 2026,
    description: '',
    isFeatured: true,
    isVip: false
  });
  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [newEpisode, setNewEpisode] = useState({
    number: '',
    title: '',
    videoUrl: '',
    duration: '25:00',
    isVipEarly: true,
    earlyHours: 48
  });
  const [uploadingFile, setUploadingFile] = useState(false);

  // Notification Form
  const [notifForm, setNotifForm] = useState({
    title: '',
    message: '',
    type: 'info'
  });

  // Game Shop Pricing & Grant Items to Players
  const [gameShopData, setGameShopData] = useState({ skins: [], avatarFrames: [], tableSkins: [], cardSkins: [] });
  const [shopPriceDrafts, setShopPriceDrafts] = useState({});
  const [grantForm, setGrantForm] = useState({
    userId: '',
    linhThach: 1000,
    danDuoc: 0,
    doKiepPhu: 0,
    skinIds: [],
    frameIds: [],
    tableSkinIds: [],
    cardSkinIds: [],
    note: 'Quà thưởng từ Thiên Đạo Admin'
  });

  // Skin & Boss Forms
  const [skinForm, setSkinForm] = useState({
    name: '',
    description: '',
    image: '',
    price: 300,
    currency: 'balance',
    rarity: 'Tiên Phẩm',
    auraColor: '#f59e0b',
    bonusPower: 1200
  });
  const [bossForm, setBossForm] = useState({
    name: '',
    title: 'Thái Cổ Ma Tôn',
    minRealmId: 2,
    maxHp: 25000,
    attack: 500,
    color: '#ef4444',
    avatarEmoji: '👹',
    description: '',
    expReward: 500,
    linhThachReward: 200
  });

  const notify = (msg, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4000);
  };

  const copyPaymentValue = async (label, value) => {
    if (!value || !navigator.clipboard?.writeText) {
      notify('Trình duyệt không hỗ trợ sao chép an toàn.', true);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      notify(`Đã sao chép ${label}.`);
    } catch (err) {
      notify(`Không thể sao chép ${label}: ${err.message}`, true);
    }
  };

  const loadAllAdminData = useCallback(async () => {
    try {
      const [stRes, sRes, mRes, uRes, gRes] = await Promise.all([
        adminFetch('/api/admin/stats'),
        adminFetch('/api/admin/stories'),
        adminFetch('/api/admin/movies'),
        adminFetch('/api/admin/users'),
        adminFetch('/api/game/config')
      ]);
      setStats(stRes);
      setStories(sRes.stories || []);
      setMovies(mRes.movies || []);
      setUsers(uRes.users || []);
      setRealms(gRes.realms || []);
      if (gRes.gameMaintenance) {
        setGameMaint(gRes.gameMaintenance);
      }
      setPaymentSettingsError('');
      try {
        const pRes = await adminFetch('/api/admin/payment-settings');
        setPaymentSettings(pRes);
        if (pRes.paymentConfig) {
          setBankForm((current) => ({ ...current, ...pRes.paymentConfig }));
        }
        if (pRes.sepay) {
          setSepayForm({
            merchantId: pRes.sepay.merchantId || '',
            secretKey: '',
            environment: pRes.sepay.environment || 'sandbox'
          });
          setSepaySecretConfigured(Boolean(pRes.sepay.secretConfigured));
        }
      } catch (err) {
        setPaymentSettings(null);
        setPaymentSettingsError(
          err.status === 404
            ? 'Máy chủ đang chạy chưa có API cấu hình thanh toán mới. Hãy triển khai lại backend để dùng phần cấu hình QR/webhook.'
            : `Không tải được cấu hình thanh toán: ${err.message}`
        );
      }
      if (!selectedStoryId && sRes.stories?.length) setSelectedStoryId(sRes.stories[0].id);
      if (!selectedMovieId && mRes.movies?.length) setSelectedMovieId(mRes.movies[0].id);
      try {
        const gsRes = await adminFetch('/api/admin/game/shop-items');
        setGameShopData({
          skins: gsRes.skins || [],
          avatarFrames: gsRes.avatarFrames || [],
          tableSkins: gsRes.tableSkins || [],
          cardSkins: gsRes.cardSkins || []
        });
        const drafts = {};
        (gsRes.skins || []).forEach((x) => { drafts[`skin:${x.id}`] = Number(x.priceLinhThach ?? x.price ?? 0); });
        (gsRes.avatarFrames || []).forEach((x) => { drafts[`frame:${x.id}`] = Number(x.priceLinhThach ?? 0); });
        (gsRes.tableSkins || []).forEach((x) => { drafts[`table:${x.id}`] = Number(x.priceLinhThach ?? 0); });
        (gsRes.cardSkins || []).forEach((x) => { drafts[`card:${x.id}`] = Number(x.priceLinhThach ?? 0); });
        setShopPriceDrafts(drafts);
      } catch {}
    } catch (err) {
      notify(err.message, true);
    }
  }, [selectedStoryId, selectedMovieId]);

  useEffect(() => {
    const token = localStorage.getItem('tg_admin_token');
    if (!token) {
      setChecking(false);
      return;
    }
    adminFetch('/api/auth/me')
      .then((res) => {
        if (res.user?.role === 'admin') {
          setAdminUser(res.user);
          loadAllAdminData();
        } else {
          localStorage.removeItem('tg_admin_token');
        }
      })
      .catch(() => localStorage.removeItem('tg_admin_token'))
      .finally(() => setChecking(false));
  }, [loadAllAdminData]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      localStorage.setItem('tg_admin_token', res.token);
      setAdminUser(res.user);
      notify('Đăng nhập Thiên Đạo Admin thành công!');
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleUploadMedia = async (file, onUrlReady) => {
    if (!file) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch('/api/upload', {
        method: 'POST',
        body: fd
      });
      onUrlReady(res.url);
      notify('Tải tệp lên máy chủ thành công!');
    } catch (err) {
      notify(err.message, true);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateStory = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/stories', {
        method: 'POST',
        body: JSON.stringify(newStory)
      });
      notify(res.message);
      setNewStory({ type: 'novel', title: '', author: '', cover: '', genres: 'Tiên Hiệp', description: '', isFeatured: true });
      setSelectedStoryId(res.story.id);
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleUploadComicPages = async (files) => {
    if (!files || files.length === 0) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const res = await adminFetch('/api/upload-multiple', {
        method: 'POST',
        body: fd
      });
      const joined = (res.urls || []).join('\n');
      setNewChapter((prev) => ({
        ...prev,
        comicPagesText: prev.comicPagesText ? `${prev.comicPagesText}\n${joined}` : joined
      }));
      notify(`Đã tải lên ${res.urls.length} trang ảnh Truyện Tranh!`);
    } catch (err) {
      notify(err.message, true);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleAddChapter = async (e) => {
    e.preventDefault();
    if (!selectedStoryId) return notify('Hãy chọn bộ truyện cần thêm chương!', true);
    const targetStory = stories.find((s) => s.id === selectedStoryId);
    const isComic = targetStory?.type === 'comic';
    const pages = isComic
      ? (newChapter.comicPagesText || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
      : undefined;

    try {
      const res = await adminFetch(`/api/admin/stories/${selectedStoryId}/chapters`, {
        method: 'POST',
        body: JSON.stringify({ ...newChapter, pages })
      });
      notify(res.message);
      setNewChapter({ number: '', title: '', content: '', comicPagesText: '', isVipEarly: true, earlyHours: 48 });
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleBulkImportChapters = async (e) => {
    e.preventDefault();
    if (!selectedStoryId) return notify('Hãy chọn bộ Truyện Chữ cần nhập hàng loạt!', true);
    try {
      const res = await adminFetch(`/api/admin/stories/${selectedStoryId}/bulk-import`, {
        method: 'POST',
        body: JSON.stringify({ rawText: bulkRawText })
      });
      notify(res.message);
      setBulkRawText('');
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  useEffect(() => {
    return () => {
      if (importPollRef.current) {
        clearInterval(importPollRef.current);
        importPollRef.current = null;
      }
    };
  }, []);

  const stopImportPolling = () => {
    if (importPollRef.current) {
      clearInterval(importPollRef.current);
      importPollRef.current = null;
    }
  };

  const handleCancelImportStoryLink = async () => {
    if (!activeImportJobId) return;
    try {
      const res = await adminFetch(`/api/admin/import-story-link/cancel/${activeImportJobId}`, {
        method: 'POST'
      });
      stopImportPolling();
      setImportLinkBusy(false);
      setActiveImportJobId('');
      if (res.job) setImportProgress(res.job);
      notify('Đã dừng tiến trình tải truyện.', true);
    } catch (err) {
      stopImportPolling();
      setImportLinkBusy(false);
      notify(err.message, true);
    }
  };

  const handleImportStoryFile = async (file) => {
    if (!file) return;
    setImportingStoryFile(true);
    try {
      const rawContent = await file.text();
      const res = await adminFetch('/api/admin/import-story-file', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          rawContent,
          targetStoryId: importTargetMode === 'existing' ? selectedStoryId : ''
        })
      });
      notify(res.message);
      if (res.story?.id) setSelectedStoryId(res.story.id);
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setImportingStoryFile(false);
    }
  };

  const handleImportStoryLink = async (e) => {
    e.preventDefault();
    if (!storyImportLink.trim()) return notify('Dán link truyện công khai cần đọc & tải về!', true);

    stopImportPolling();
    setImportLinkBusy(true);
    setImportProgress({
      status: 'running',
      phase: 'Đang kết nối và phân tích trang truyện...',
      percent: 6,
      downloadedBytes: 0,
      downloadedFiles: 0,
      totalFiles: 0,
      completedChapters: 0,
      totalChapters: 0,
      startedAt: Date.now()
    });

    try {
      const res = await adminFetch('/api/admin/import-story-link', {
        method: 'POST',
        body: JSON.stringify({
          sourceUrl: storyImportLink.trim(),
          targetMode: importTargetMode,
          storyId: importTargetMode === 'existing' ? selectedStoryId || '' : '',
          maxChapters: Number(importMaxChapters) || 0,
          downloadOffline: true
        })
      });

      if (res.jobId) {
        setActiveImportJobId(res.jobId);
        let consecutivePollErrors = 0;
        importPollRef.current = setInterval(async () => {
          try {
            const progressRes = await adminFetch(`/api/admin/import-story-link/progress/${res.jobId}`);
            consecutivePollErrors = 0;
            const job = progressRes.job;
            if (!job) return;
            setImportProgress(job);

            if (job.status === 'success' || job.status === 'error') {
              stopImportPolling();
              setImportLinkBusy(false);
              setActiveImportJobId('');
              if (job.status === 'success') {
                notify(job.phase || 'Tải & nhập truyện lên Web thành công!', false);
                if (job.storyId) setSelectedStoryId(job.storyId);
                loadAllAdminData();
              } else {
                notify(job.error || 'Tải truyện thất bại!', true);
              }
            }
          } catch (_error) {
            consecutivePollErrors += 1;
            if (consecutivePollErrors >= 8) {
              stopImportPolling();
              setImportLinkBusy(false);
              setActiveImportJobId('');
              notify('Mất kết nối khi theo dõi tiến trình tải truyện.', true);
            }
          }
        }, 650);
      } else {
        setImportProgress({
          status: 'success',
          percent: 100,
          phase: res.message || 'Hoàn thành',
          downloadedBytes: 0,
          downloadedFiles: res.importedCount || 0,
          completedChapters: res.importedCount || 0,
          startedAt: Date.now()
        });
        notify(res.message || 'Tải truyện thành công!');
        setStoryImportLink('');
        setImportLinkBusy(false);
        loadAllAdminData();
      }
    } catch (err) {
      stopImportPolling();
      setImportLinkBusy(false);
      setActiveImportJobId('');
      setImportProgress({
        status: 'error',
        percent: 100,
        phase: 'Tải thất bại',
        error: err.message,
        downloadedBytes: 0,
        downloadedFiles: 0,
        startedAt: Date.now()
      });
      notify(err.message, true);
    }
  };

  const handleSaveBankConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/payment-config', {
        method: 'PUT',
        body: JSON.stringify(bankForm)
      });
      setBankForm((current) => ({ ...current, ...res.paymentConfig }));
      setPaymentSettings((current) => current ? { ...current, paymentConfig: res.paymentConfig } : current);
      notify(res.message);
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleUploadPaymentQr = async (file) => {
    if (!file) return;
    setUploadingPaymentQr(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await adminFetch('/api/admin/payment-qr', {
        method: 'POST',
        body: formData
      });
      setBankForm((current) => ({ ...current, ...res.paymentConfig }));
      setPaymentSettings((current) => current ? { ...current, paymentConfig: res.paymentConfig } : current);
      notify(res.message);
    } catch (err) {
      notify(err.message, true);
    } finally {
      setUploadingPaymentQr(false);
    }
  };

  const handleSaveSepayConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/payment-sepay', {
        method: 'PUT',
        body: JSON.stringify(sepayForm)
      });
      setSepayForm((current) => ({ ...current, secretKey: '' }));
      setSepaySecretConfigured(Boolean(res.sepay?.secretConfigured));
      setPaymentSettings((current) => current ? { ...current, sepay: res.sepay } : current);
      notify(res.message);
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleTestSepayConfig = async () => {
    setTestingSepay(true);
    try {
      const res = await adminFetch('/api/admin/payment-sepay/test', { method: 'POST' });
      notify(res.message);
    } catch (err) {
      notify(err.message, true);
    } finally {
      setTestingSepay(false);
    }
  };

  const handleDeleteStory = async (id) => {
    await adminFetch(`/api/admin/stories/${id}`, { method: 'DELETE' });
    notify('Đã xóa bộ truyện.');
    loadAllAdminData();
  };

  const handleStartStoryUpdate = (story) => {
    setSelectedStoryId(story.id);
    setImportTargetMode('existing');
    setStoryImportLink(story.sourceUrl || '');
    document.getElementById('story-link-update')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => document.getElementById('story-import-link')?.focus(), 350);
  };

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/movies', {
        method: 'POST',
        body: JSON.stringify(newMovie)
      });
      notify(res.message);
      setNewMovie({ title: '', director: '', poster: '', genres: 'Hoạt Hình 3D, Tu Tiên', year: 2026, description: '', isFeatured: true, isVip: false });
      setSelectedMovieId(res.movie.id);
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleAddEpisode = async (e) => {
    e.preventDefault();
    if (!selectedMovieId) return notify('Hãy chọn bộ phim cần đăng tập mới!', true);
    try {
      const res = await adminFetch(`/api/admin/movies/${selectedMovieId}/episodes`, {
        method: 'POST',
        body: JSON.stringify(newEpisode)
      });
      notify(res.message);
      setNewEpisode({ number: '', title: '', videoUrl: '', duration: '25:00', isVipEarly: true, earlyHours: 48 });
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDeleteMovie = async (id) => {
    await adminFetch(`/api/admin/movies/${id}`, { method: 'DELETE' });
    notify('Đã xóa bộ phim.');
    loadAllAdminData();
  };

  const handleToggleMovieVip = async (movie) => {
    try {
      const res = await adminFetch(`/api/admin/movies/${movie.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isVip: !movie.isVip })
      });
      notify(res.message);
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify(notifForm)
      });
      notify(res.message);
      setNotifForm({ title: '', message: '', type: 'info' });
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleQuickGrantVip = async (u) => {
    try {
      const res = await adminFetch(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          vipTier: u.isVip ? 'none' : 'dai_thien_ton',
          vipDays: 30,
          balance: u.balance + 100000
        })
      });
      notify(res.message);
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleAddSkin = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/skins', {
        method: 'POST',
        body: JSON.stringify(skinForm)
      });
      notify(res.message);
      setSkinForm({ ...skinForm, name: '', description: '' });
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleAddBoss = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/bosses', {
        method: 'POST',
        body: JSON.stringify(bossForm)
      });
      notify(res.message);
      setBossForm({ ...bossForm, name: '', description: '' });
      loadAllAdminData();
    } catch (err) {
      notify(err.message, true);
    }
  };

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center text-amber-300">Đang xác thực ấn tín Admin...</div>;
  }

  // Standalone Admin Login Screen
  if (!adminUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md admin-card rounded-3xl p-8 border border-amber-500/35 shadow-[0_0_60px_rgba(245,158,11,0.2)]"
        >
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center mx-auto mb-3 text-slate-950 shadow-lg">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">THIÊN ĐẠO ĐÀI — WEB ADMIN</h1>
            <p className="text-xs text-slate-400 mt-1">
              Cổng quản trị độc lập dành riêng cho Quản Trị Viên tối cao
            </p>
          </div>

          {toast && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200 font-semibold">
              {toast.msg}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Gmail hoặc Số điện thoại Admin
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập Gmail hoặc SĐT Admin..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 focus:border-amber-400 outline-none text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Mật khẩu Admin</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 focus:border-amber-400 outline-none text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm shadow-lg hover:opacity-95 transition cursor-pointer"
            >
              Đăng Nhập Vào Web Quản Trị
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 admin-card border-b lg:border-b-0 lg:border-r border-white/10 p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 flex items-center justify-center font-black">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-extrabold text-white text-sm">THIÊN ĐẠO ADMIN</h2>
              <p className="text-[11px] text-amber-300">Web Quản Trị Độc Lập</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: 'dashboard', label: 'Tổng Quan Hệ Thống', icon: LayoutDashboard },
              { id: 'game_maintenance', label: gameMaint.enabled ? '🔧 Bảo Trì Game (ĐANG BẬT)' : '🔧 Bảo Trì Game Tu Luyện', icon: ShieldAlert },
              { id: 'game_shop_grant', label: '🏪 Shop Game & Cấp Vật Phẩm', icon: Sparkles },
              { id: 'api_sync', label: 'Kho API Tự Động (OTruyen/Phim)', icon: Globe },
              { id: 'ai', label: 'Kết Nối API AI', icon: Bot },
              { id: 'ai_tokens', label: 'Gói & Giá Token AI', icon: Coins },
              { id: 'stories', label: 'Đăng Truyện & Chương Mới', icon: BookOpen },
              { id: 'movies', label: 'Đăng Phim & Tải Video Lên', icon: Film },
              { id: 'notifications', label: 'Phát Thông Báo Server', icon: Bell },
              { id: 'payment_approval', label: 'Xác Nhận Thanh Toán', icon: CreditCard },
              { id: 'giftcode_online', label: 'GiftCode & Tài Khoản Online', icon: Gift },
              { id: 'live_support', label: 'Hỗ Trợ Trực Tiếp (AI → Admin)', icon: Headphones },
              { id: 'oauth_config', label: 'Cấu Hình OAuth (GG / FB)', icon: KeyRound },
              { id: 'verified_users', label: 'Cấp Dấu Tích Xanh', icon: BadgeCheck },
              { id: 'marquee_shop', label: 'Shop & Chữ Chạy', icon: ShoppingBag },
              { id: 'users_game', label: 'User, VIP, Skin & Boss', icon: Users }
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-3 transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-white/10 flex items-center justify-between">
          <div className="text-xs">
            <p className="font-bold text-white">{adminUser.displayName}</p>
            <p className="text-[10px] text-emerald-400">● Quyền Tối Thượng</p>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem('tg_admin_token');
              setAdminUser(null);
            }}
            className="p-2 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-6">
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl font-bold text-xs shadow-2xl border ${
                toast.isError
                  ? 'bg-rose-950 border-rose-500 text-rose-200'
                  : 'bg-slate-900 border-amber-400 text-amber-200'
              }`}
            >
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB RIÊNG: CHỈNH GIÁ SHOP GAME & CẤP VẬT PHẨM / LINH THẠCH CHO NGƯỜI CHƠI */}
        {tab === 'game_shop_grant' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-white">🏪 Shop Game &amp; Cấp Vật Phẩm / Linh Thạch</h1>
              <p className="text-xs text-slate-400">
                Chỉnh giá bán bằng Linh Thạch cho tất cả Skin 2D, Khung Avatar, Skin Bàn Bài, Skin Bộ Bài và cấp trực tiếp Linh Thạch hoặc bất kỳ vật phẩm nào cho tài khoản người chơi.
              </p>
            </div>

            {/* 1. CẤP VẬT PHẨM & LINH THẠCH CHO NGƯỜI CHƠI */}
            <div className="rounded-2xl bg-[#111520] border border-amber-500/30 p-5 space-y-4">
              <h2 className="text-lg font-extrabold text-amber-300">🎁 Cấp Linh Thạch &amp; Vật Phẩm Game Cho Tài Khoản</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">Chọn Tài Khoản Nhận</label>
                  <select
                    value={grantForm.userId}
                    onChange={(e) => setGrantForm((p) => ({ ...p, userId: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0a0d14] border border-slate-700 text-sm text-white"
                  >
                    <option value="">-- Chọn đạo hữu trong hệ thống --</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.displayName} ({u.email || u.username}) • Hiện có: {(u.items?.linhThach || 0).toLocaleString('vi-VN')} LT
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-300 mb-1">💎 Cấp Linh Thạch</label>
                  <input
                    type="number"
                    value={grantForm.linhThach}
                    onChange={(e) => setGrantForm((p) => ({ ...p, linhThach: Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0a0d14] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-emerald-300 mb-1">🧪 Cấp Đan Dược</label>
                  <input
                    type="number"
                    value={grantForm.danDuoc}
                    onChange={(e) => setGrantForm((p) => ({ ...p, danDuoc: Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0a0d14] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sky-300 mb-1">📜 Cấp Độ Kiếp Phù</label>
                  <input
                    type="number"
                    value={grantForm.doKiepPhu}
                    onChange={(e) => setGrantForm((p) => ({ ...p, doKiepPhu: Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0a0d14] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-bold text-slate-300 mb-1">Lời Nhắn Kèm Theo</label>
                  <input
                    type="text"
                    value={grantForm.note}
                    onChange={(e) => setGrantForm((p) => ({ ...p, note: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0a0d14] border border-slate-700 text-sm text-white"
                  />
                </div>
              </div>

              {/* Multi-select checkboxes for Skins / Frames / Table Skins / Card Skins */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {[
                  { title: '👘 Tặng Pháp Y (Skin 2D)', key: 'skinIds', list: gameShopData.skins },
                  { title: '🔥 Tặng Khung Avatar Đặc Biệt', key: 'frameIds', list: gameShopData.avatarFrames },
                  { title: '🃏 Tặng Skin Bàn Bài', key: 'tableSkinIds', list: gameShopData.tableSkins },
                  { title: '🎴 Tặng Skin Bộ Bài', key: 'cardSkinIds', list: gameShopData.cardSkins }
                ].map((grp) => (
                  <div key={grp.key} className="p-3 rounded-xl bg-[#0a0d14] border border-slate-800 space-y-2">
                    <div className="text-xs font-bold text-amber-200">{grp.title}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(grp.list || []).map((item) => {
                        const checked = (grantForm[grp.key] || []).includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setGrantForm((prev) => {
                                const arr = prev[grp.key] || [];
                                return {
                                  ...prev,
                                  [grp.key]: checked ? arr.filter((x) => x !== item.id) : [...arr, item.id]
                                };
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                              checked
                                ? 'bg-emerald-600 text-white border-emerald-400'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {checked ? '✓ ' : '+ '}{item.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={async () => {
                  if (!grantForm.userId) return notify('Vui lòng chọn tài khoản người nhận!', true);
                  try {
                    const res = await adminFetch('/api/admin/game/grant', {
                      method: 'POST',
                      body: JSON.stringify(grantForm)
                    });
                    notify(res.message);
                    setGrantForm((p) => ({ ...p, skinIds: [], frameIds: [], tableSkinIds: [], cardSkinIds: [] }));
                    loadAllAdminData();
                  } catch (err) {
                    notify(err.message, true);
                  }
                }}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:opacity-95 text-slate-950 font-extrabold text-sm cursor-pointer shadow-lg"
              >
                🎁 Cấp Phát Ngay Cho Đạo Hữu
              </button>
            </div>

            {/* 2. CHỈNH GIÁ SHOP GAME (LINH THẠCH) */}
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-white">💰 Chỉnh Giá Vật Phẩm Trong Shop Game (Linh Thạch)</h2>
              {[
                { title: '👘 Pháp Y / Skin Nhân Vật 2D', cat: 'skin', list: gameShopData.skins },
                { title: '🔥 Khung Avatar Đặc Biệt (Gồm Cánh Phượng Hoàng)', cat: 'frame', list: gameShopData.avatarFrames },
                { title: '🃏 Skin Bàn Đánh Bài', cat: 'table', list: gameShopData.tableSkins },
                { title: '🎴 Skin Lưng Bộ Bài', cat: 'card', list: gameShopData.cardSkins }
              ].map((sec) => (
                <div key={sec.cat} className="rounded-2xl bg-[#111520] border border-slate-800 p-4 space-y-3">
                  <div className="font-bold text-sm text-amber-300">{sec.title}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(sec.list || []).map((item) => {
                      const dKey = `${sec.cat}:${item.id}`;
                      return (
                        <div key={item.id} className="p-3 rounded-xl bg-[#0a0d14] border border-slate-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{item.name}</div>
                            <div className="text-[10px] text-slate-400">{item.rarity || 'Vật Phẩm'}</div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              type="number"
                              min={0}
                              value={shopPriceDrafts[dKey] ?? Number(item.priceLinhThach ?? item.price ?? 0)}
                              onChange={(e) => setShopPriceDrafts((p) => ({ ...p, [dKey]: Number(e.target.value) }))}
                              className="w-24 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-amber-300 font-bold text-right"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await adminFetch('/api/admin/game/shop-items/price', {
                                    method: 'PUT',
                                    body: JSON.stringify({
                                      category: sec.cat,
                                      itemId: item.id,
                                      priceLinhThach: shopPriceDrafts[dKey] ?? 0
                                    })
                                  });
                                  notify(res.message);
                                  loadAllAdminData();
                                } catch (err) {
                                  notify(err.message, true);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB RIÊNG: BẬT / TẮT BẢO TRÌ GAME TU LUYỆN + BỘ ĐẾM THỜI GIAN */}
        {tab === 'game_maintenance' && (
          <div className="space-y-6 max-w-3xl">
            <div>
              <h1 className="text-2xl font-extrabold text-white">🔧 Bảo Trì Game Tu Luyện</h1>
              <p className="text-xs text-slate-400">
                Bật chế độ bảo trì để khóa cổng Game Tu Luyện đối với khách &amp; hiện đồng hồ đếm ngược thời gian bảo trì (riêng Admin vẫn vào kiểm thử bình thường).
              </p>
            </div>

            <div
              className={`p-6 rounded-2xl border space-y-5 ${
                gameMaint.enabled
                  ? 'bg-rose-950/35 border-rose-500/60'
                  : 'bg-emerald-950/30 border-emerald-500/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase font-bold text-slate-400">Trạng thái hiện tại</div>
                  <div className="text-xl font-black text-white mt-0.5">
                    {gameMaint.enabled ? '🔴 SERVER GAME ĐANG BẢO TRÌ' : '🟢 GAME ĐANG MỞ CHO MỌI NGƯỜI'}
                  </div>
                  {gameMaint.enabled && gameMaint.endAt && (
                    <div className="text-xs text-amber-300 font-bold mt-1">
                      ⏳ Dự kiến mở lại lúc: {new Date(gameMaint.endAt).toLocaleString('vi-VN')}
                    </div>
                  )}
                </div>
                <button
                  disabled={savingMaint}
                  onClick={async () => {
                    setSavingMaint(true);
                    try {
                      const nextEnabled = !gameMaint.enabled;
                      const res = await adminFetch('/api/admin/game/maintenance', {
                        method: 'PUT',
                        body: JSON.stringify({
                          enabled: nextEnabled,
                          message: gameMaint.message,
                          durationMinutes: Number(gameMaint.durationMinutes) || 0
                        })
                      });
                      setGameMaint(res.gameMaintenance);
                      notify(res.message);
                    } catch (err) {
                      notify(err.message, true);
                    } finally {
                      setSavingMaint(false);
                    }
                  }}
                  className={`px-5 py-3 rounded-xl text-sm font-extrabold shadow-lg transition cursor-pointer disabled:opacity-50 ${
                    gameMaint.enabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {gameMaint.enabled ? '🟢 Tắt Bảo Trì & Mở Lại Game' : '🔧 Bật Bảo Trì Game Ngay'}
                </button>
              </div>

              {/* Chọn Thời Gian Đếm Ngược Bảo Trì */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 block">
                  ⏱️ Thời gian đếm ngược bảo trì (phút — đặt 0 nếu không hẹn giờ mở tự động):
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '15 phút', mins: 15 },
                    { label: '30 phút', mins: 30 },
                    { label: '1 giờ', mins: 60 },
                    { label: '2 giờ', mins: 120 },
                    { label: '6 giờ', mins: 360 },
                    { label: 'Không giới hạn', mins: 0 }
                  ].map((opt) => (
                    <button
                      key={opt.mins}
                      type="button"
                      onClick={() => setGameMaint((prev) => ({ ...prev, durationMinutes: opt.mins }))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        Number(gameMaint.durationMinutes) === opt.mins
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:border-amber-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0"
                    max="10080"
                    value={gameMaint.durationMinutes ?? 30}
                    onChange={(e) => setGameMaint((prev) => ({ ...prev, durationMinutes: Math.max(0, Number(e.target.value) || 0) }))}
                    className="w-24 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
                    placeholder="Phút"
                  />
                </div>
              </div>

              {/* Nội dung thông báo */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 block">
                  📢 Nội dung thông báo hiển thị cho khách:
                </label>
                <textarea
                  rows={3}
                  value={gameMaint.message || ''}
                  onChange={(e) => setGameMaint((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder="Server game đang bảo trì nâng cấp, vui lòng quay lại sau!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              {gameMaint.enabled && (
                <button
                  type="button"
                  disabled={savingMaint}
                  onClick={async () => {
                    setSavingMaint(true);
                    try {
                      const res = await adminFetch('/api/admin/game/maintenance', {
                        method: 'PUT',
                        body: JSON.stringify({
                          enabled: true,
                          message: gameMaint.message,
                          durationMinutes: Number(gameMaint.durationMinutes) || 0
                        })
                      });
                      setGameMaint(res.gameMaintenance);
                      notify('Đã cập nhật lại thời gian & thông báo bảo trì!');
                    } catch (err) {
                      notify(err.message, true);
                    } finally {
                      setSavingMaint(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  💾 Cập Nhật Lại Thời Gian &amp; Thông Báo
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB: KHO API TỰ ĐỘNG (OTRUYEN & KKPHIM/OPHIM) */}
        {tab === 'api_sync' && (
          <ExternalApiSyncPanel notify={notify} onReloadAll={loadAllAdminData} />
        )}

        {tab === 'payment_approval' && (
          <PaymentApprovalPanel onReloadAll={loadAllAdminData} notify={notify} />
        )}

        {tab === 'giftcode_online' && (
          <GiftCodeAndOnlinePanel users={users} onReloadAll={loadAllAdminData} notify={notify} />
        )}

        {tab === 'live_support' && (
          <AdminSupportPanel notify={notify} />
        )}

        {tab === 'oauth_config' && (
          <OAuthConfigPanel notify={notify} />
        )}

        {tab === 'verified_users' && (
          <VerifiedUsersPanel users={users} onReloadAll={loadAllAdminData} notify={notify} />
        )}

        {tab === 'marquee_shop' && (
          <MarqueeAndToyShopPanel notify={notify} />
        )}

        {tab === 'ai' && <AiConnectionPanel notify={notify} />}
        {tab === 'ai_tokens' && <AiTokenConfigPanel notify={notify} />}

        {/* TAB 1: DASHBOARD */}
        {tab === 'dashboard' && stats && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-white">Bảng Điều Khiển Thiên Đạo</h1>
              <p className="text-xs text-slate-400">Số liệu thời gian thực đồng bộ trực tiếp với Web & App người dùng</p>
            </div>

            {/* BẬT / TẮT BẢO TRÌ GAME TU LUYỆN */}
            <div
              className={`p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                gameMaint.enabled
                  ? 'bg-rose-950/40 border-rose-500/60'
                  : 'bg-emerald-950/35 border-emerald-500/50'
              }`}
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-extrabold text-white">
                    🎮 Trạng Thái Game Tu Luyện (Thủy Mặc Tiên Đồ)
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      gameMaint.enabled
                        ? 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                        : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                    }`}
                  >
                    {gameMaint.enabled ? '🔴 ĐANG BẢO TRÌ (Chỉ Admin vào được)' : '🟢 ĐANG MỞ CHO MỌI NGƯỜI'}
                  </span>
                </div>
                <input
                  value={gameMaint.message || ''}
                  onChange={(e) => setGameMaint((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder="Nội dung thông báo khi bảo trì game..."
                  className="w-full max-w-2xl px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  disabled={savingMaint}
                  onClick={async () => {
                    setSavingMaint(true);
                    try {
                      const nextEnabled = !gameMaint.enabled;
                      const res = await adminFetch('/api/admin/game/maintenance', {
                        method: 'PUT',
                        body: JSON.stringify({ enabled: nextEnabled, message: gameMaint.message })
                      });
                      setGameMaint(res.gameMaintenance);
                      notify(res.message);
                    } catch (err) {
                      notify(err.message, true);
                    } finally {
                      setSavingMaint(false);
                    }
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold shadow-lg transition cursor-pointer disabled:opacity-50 ${
                    gameMaint.enabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {gameMaint.enabled ? '🟢 Mở Lại Tu Luyện Cho Mọi Người' : '🔧 Bật Bảo Trì Game Tu Luyện'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="admin-card p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Tổng Người Dùng</p>
                <p className="text-2xl font-black text-white mt-1">{stats.totalUsers}</p>
                <p className="text-[11px] text-amber-300 mt-1">👑 {stats.vipUsers} Hội viên VIP</p>
              </div>
              <div className="admin-card p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Kho Truyện Chữ</p>
                <p className="text-2xl font-black text-purple-300 mt-1">{stats.totalStories} Bộ</p>
                <p className="text-[11px] text-slate-400 mt-1">{stats.totalChapters} Chương đã đăng</p>
              </div>
              <div className="admin-card p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Kho Phim & Video</p>
                <p className="text-2xl font-black text-cyan-300 mt-1">{stats.totalMovies} Phim</p>
                <p className="text-[11px] text-slate-400 mt-1">{stats.totalEpisodes} Tập Video</p>
              </div>
              <div className="admin-card p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Doanh Thu Nạp Ví</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">
                  {stats.totalRevenue.toLocaleString('vi-VN')}đ
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {stats.totalSkins} Skin • {stats.totalBosses} Boss
                </p>
              </div>
            </div>

            <div className="admin-card rounded-3xl p-6">
              <h3 className="font-bold text-white mb-3">Giao Dịch Nạp Tiền & Mua VIP Gần Đây</h3>
              {(stats.recentTransactions || []).length === 0 ? (
                <p className="text-xs text-slate-400">Chưa có giao dịch phát sinh mới.</p>
              ) : (
                <div className="space-y-2">
                  {stats.recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 text-xs"
                    >
                      <div>
                        <span className="font-bold text-cyan-300">@{tx.username}</span>{' '}
                        <span className="text-slate-300">
                          {tx.type === 'topup' ? `nạp tiền qua ${tx.method}` : `mua ${tx.planName}`}
                        </span>
                      </div>
                      <span className="font-bold text-amber-300">
                        {tx.amount.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: STORIES & CHAPTERS */}
        {tab === 'stories' && (
          <div className="space-y-8">
            <h1 className="text-2xl font-extrabold text-white">Quản Lý & Cập Nhật Truyện Lên Web/App</h1>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Create New Story (Novel OR Comic!) */}
              <form onSubmit={handleCreateStory} className="admin-card rounded-3xl p-6 space-y-4">
                <h2 className="text-base font-bold text-purple-300 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Tạo Truyện Mới (Truyện Chữ hoặc Truyện Tranh)
                </h2>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setNewStory({ ...newStory, type: 'novel' })}
                    className={`py-2 rounded-lg cursor-pointer ${
                      newStory.type === 'novel' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    📖 Truyện Chữ (Novel)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewStory({ ...newStory, type: 'comic', genres: 'Truyện Tranh, Tiên Hiệp' })}
                    className={`py-2 rounded-lg cursor-pointer ${
                      newStory.type === 'comic' ? 'bg-fuchsia-500 text-white' : 'text-slate-400'
                    }`}
                  >
                    🎨 Truyện Tranh (Manhua)
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Tên bộ truyện..."
                  value={newStory.title}
                  onChange={(e) => setNewStory({ ...newStory, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Tác giả"
                    value={newStory.author}
                    onChange={(e) => setNewStory({ ...newStory, author: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <input
                    type="text"
                    placeholder="Thể loại (phân cách dấu phẩy)"
                    value={newStory.genres}
                    onChange={(e) => setNewStory({ ...newStory, genres: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="URL ảnh bìa hoặc nhấn nút Tải Ảnh Bìa ->"
                    value={newStory.cover}
                    onChange={(e) => setNewStory({ ...newStory, cover: e.target.value })}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" /> Tải Ảnh
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadMedia(e.target.files?.[0], (url) =>
                          setNewStory((prev) => ({ ...prev, cover: url }))
                        )
                      }
                    />
                  </label>
                </div>
                <textarea
                  rows={3}
                  placeholder="Tóm tắt nội dung hấp dẫn của bộ truyện..."
                  value={newStory.description}
                  onChange={(e) => setNewStory({ ...newStory, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold text-sm cursor-pointer"
                >
                  Đăng Bộ Truyện Mới Lên Web
                </button>
              </form>

              {/* Upload Chapter to Existing Story */}
              <form onSubmit={handleAddChapter} className="admin-card rounded-3xl p-6 space-y-4">
                <h2 className="text-base font-bold text-amber-300 flex items-center gap-2">
                  <BookOpen className="w-4 h-4" /> Đăng Chương Truyện Mới (Có Tùy Chọn VIP Đọc Sớm)
                </h2>

                <select
                  value={selectedStoryId}
                  onChange={(e) => setSelectedStoryId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                >
                  {stories.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.type === 'comic' ? 'TRUYỆN TRANH' : 'TRUYỆN CHỮ'}] {s.title} ({s.chapters?.length || 0} chương)
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="number"
                    placeholder="Số chương/chap"
                    value={newChapter.number}
                    onChange={(e) => setNewChapter({ ...newChapter, number: e.target.value })}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Tiêu đề (VD: Chap 3: Đại Chiến...)"
                    value={newChapter.title}
                    onChange={(e) => setNewChapter({ ...newChapter, title: e.target.value })}
                    className="col-span-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                </div>

                {stories.find((s) => s.id === selectedStoryId)?.type === 'comic' ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-fuchsia-300">
                        Danh sách ảnh các trang Truyện Tranh (mỗi dòng 1 URL hoặc tải nhiều ảnh cùng lúc):
                      </span>
                      <label className="px-3 py-1.5 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 text-xs font-bold flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> {uploadingFile ? 'Đang tải...' : 'Chọn Nhiều Ảnh Trang'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handleUploadComicPages(e.target.files)}
                        />
                      </label>
                    </div>
                    <textarea
                      rows={5}
                      required
                      placeholder="Mỗi dòng 1 link ảnh trang truyện tranh..."
                      value={newChapter.comicPagesText}
                      onChange={(e) => setNewChapter({ ...newChapter, comicPagesText: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                    />
                  </div>
                ) : (
                  <textarea
                    rows={5}
                    required
                    placeholder="Nhập hoặc dán toàn bộ nội dung chữ của chương truyện tại đây..."
                    value={newChapter.content}
                    onChange={(e) => setNewChapter({ ...newChapter, content: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-400/30">
                  <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newChapter.isVipEarly}
                      onChange={(e) => setNewChapter({ ...newChapter, isVipEarly: e.target.checked })}
                      className="accent-amber-400 w-4 h-4"
                    />
                    <Crown className="w-4 h-4" /> Bật Chế Độ VIP Đọc Trước Thời Gian
                  </label>

                  {newChapter.isVipEarly && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-300">Mở sớm:</span>
                      <input
                        type="number"
                        value={newChapter.earlyHours}
                        onChange={(e) => setNewChapter({ ...newChapter, earlyHours: e.target.value })}
                        className="w-16 px-2 py-1 rounded bg-slate-900 border border-white/15 text-center text-amber-300 font-bold"
                      />
                      <span className="text-slate-300">giờ</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm cursor-pointer"
                >
                  Xuất Bản Chương Mới & Gửi Thông Báo
                </button>
              </form>
            </div>

            {/* Import Story From Public Link + Re-import Downloaded TXT/JSON */}
            <form id="story-link-update" onSubmit={handleImportStoryLink} className="admin-card rounded-3xl p-6 space-y-4 border border-cyan-500/25">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-cyan-300 text-sm sm:text-base">
                    🤖 AI Đọc Ảnh Truyện Tranh & Truyện Chữ → Tải Ảnh/Chương Về Máy Chủ → Tự Động Nhập Lên Web
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Dán link truyện tranh / truyện chữ từ web khác HOẶC gõ thẳng tên bộ truyện tranh (VD: <strong className="text-amber-300">Tôi Thăng Cấp Một Mình</strong>) — AI sẽ tự đọc từng khung ảnh, tải toàn bộ ảnh về máy chủ và nhập thẳng lên Web!
                  </p>
                </div>

                <label className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 hover:bg-emerald-500/30 text-emerald-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-4 h-4" />
                  {importingStoryFile ? 'Đang nhập tệp...' : '📂 Nhập File Truyện (.TXT / .JSON) Lên Web'}
                  <input
                    type="file"
                    accept=".txt,.json,text/plain,application/json"
                    className="hidden"
                    disabled={importingStoryFile}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImportStoryFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Chế độ nhập về Web</label>
                  <select
                    value={importTargetMode}
                    onChange={(e) => setImportTargetMode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-white"
                  >
                    <option value="new">➕ Tạo Thành Bộ Truyện Mới Trên Web</option>
                    <option value="existing">
                      🔄 Cập Nhật Thêm Chương Vào Truyện Đang Chọn ({stories.find((s) => s.id === selectedStoryId)?.title || 'Chưa chọn'})
                    </option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Số chương tải offline</label>
                  <select
                    value={importMaxChapters}
                    onChange={(e) => setImportMaxChapters(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-amber-300"
                  >
                    <option value={10}>⚡ Nhanh (10 chương đầu)</option>
                    <option value={25}>🚀 Tiêu chuẩn (25 chương)</option>
                    <option value={50}>📦 Nhiều (50 chương)</option>
                    <option value={0}>🌐 Toàn bộ danh sách chương</option>
                  </select>
                </div>

                <div className="md:col-span-4 flex items-end">
                  <div className="text-[11px] text-slate-400 bg-slate-900/70 border border-white/5 rounded-xl px-3 py-2 w-full">
                    Gợi ý link nhanh: <span className="text-cyan-300 font-semibold">metruyenchu.com.vn</span>,{' '}
                    <span className="text-fuchsia-300 font-semibold">mangadex.org</span>,{' '}
                    <span className="text-amber-300 font-semibold">wattpad.com</span>,{' '}
                    <span className="text-emerald-300 font-semibold">truyenqqgo.com</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  id="story-import-link"
                  type="text"
                  value={storyImportLink}
                  onChange={(e) => setStoryImportLink(e.target.value)}
                  placeholder="Dán link truyện tranh / truyện chữ HOẶC nhập tên truyện (VD: Tôi Thăng Cấp Một Mình, https://truyenqqko.com/...)"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={importLinkBusy}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {importLinkBusy ? 'AI Đang Đọc & Tải Ảnh...' : '🤖 AI Đọc & Tải Ảnh Nhập Web'}
                </button>
                {importLinkBusy && (
                  <button
                    type="button"
                    onClick={handleCancelImportStoryLink}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 font-extrabold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" /> Dừng
                  </button>
                )}
              </div>

              {importProgress && (
                <div className="rounded-xl border border-cyan-500/20 bg-slate-950/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex items-start gap-2.5">
                      {importProgress.status === 'running' && (
                        <div
                          className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-cyan-300/30 border-t-cyan-300 animate-spin"
                          aria-label="Đang tải truyện"
                        />
                      )}
                      {importProgress.status === 'success' && (
                        <div className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-emerald-300 bg-emerald-400/20 flex items-center justify-center text-[10px] text-emerald-200">✓</div>
                      )}
                      {importProgress.status === 'error' && (
                        <div className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-rose-300 bg-rose-400/20 flex items-center justify-center text-[10px] text-rose-200">!</div>
                      )}
                      <div className="min-w-0">
                        <div className={`text-xs font-black ${importProgress.status === 'error' ? 'text-rose-300' : importProgress.status === 'success' ? 'text-emerald-300' : 'text-cyan-300'}`}>
                          {importProgress.status === 'running'
                            ? 'Đang tải...'
                            : importProgress.status === 'success'
                            ? 'Tải & Nhập Web Thành Công'
                            : 'Tải thất bại'}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1 break-words">
                          {importProgress.phase || 'Đang chuẩn bị dữ liệu...'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-white">{Math.round(importProgress.percent || 0)}%</div>
                      <div className="text-[10px] text-slate-400">
                        {(() => {
                          const endTs = importProgress.completedAt || Date.now();
                          const elapsed = Math.max(0.1, (endTs - (importProgress.startedAt || Date.now())) / 1000);
                          const mb = (importProgress.downloadedBytes || 0) / 1024 / 1024;
                          const speed = elapsed > 0 ? mb / elapsed : 0;
                          return `${mb.toFixed(2)} MB · ${speed.toFixed(2)} MB/s · ${elapsed.toFixed(1)} giây`;
                        })()}
                      </div>
                    </div>
                  </div>

                  <div className="h-2.5 rounded-full overflow-hidden bg-slate-800 border border-white/5">
                    <div
                      className={`h-full transition-all duration-300 ${importProgress.status === 'error' ? 'bg-rose-500' : importProgress.status === 'success' ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500'}`}
                      style={{ width: `${Math.min(100, Math.max(0, importProgress.percent || 0))}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-400">
                    <span>{importProgress.completedChapters || 0}/{importProgress.totalChapters || 0} chương</span>
                    <span>{importProgress.downloadedFiles || 0} tệp ảnh / chương đã tải về máy chủ</span>
                    {importProgress.error && <span className="text-rose-300">{importProgress.error}</span>}
                  </div>

                  {Array.isArray(importProgress.previewImages) && importProgress.previewImages.length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <span className="text-[10px] font-extrabold text-fuchsia-300">
                        🖼️ Ảnh truyện tranh AI vừa đọc & tải về máy chủ ({importProgress.downloadedFiles || importProgress.previewImages.length} ảnh):
                      </span>
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {importProgress.previewImages.map((imgSrc, idx) => (
                          <img
                            key={idx}
                            src={imgSrc}
                            alt={`Trang tải về ${idx + 1}`}
                            className="w-14 h-20 object-cover rounded-lg border border-fuchsia-400/40 shrink-0"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {importProgress.status === 'success' && importProgress.storyId && (
                    <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/stories/${importProgress.storyId}/download?format=txt&limit=50`}
                        download
                        className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-extrabold flex items-center gap-1 hover:bg-amber-500/30"
                      >
                        <Download className="w-3.5 h-3.5" /> Tải File .TXT Về Máy
                      </a>
                      <a
                        href={`/api/stories/${importProgress.storyId}/download?format=json&limit=100`}
                        download
                        className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-extrabold flex items-center gap-1 hover:bg-cyan-500/30"
                      >
                        <Download className="w-3.5 h-3.5" /> Tải Gói .TEMV.JSON
                      </a>
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Bulk Chapter Import Tool */}
            <form onSubmit={handleBulkImportChapters} className="admin-card rounded-3xl p-6 space-y-3">
              <h3 className="font-bold text-emerald-400 text-sm">
                ⚡ Nhập Hàng Loạt Nhiều Chương Truyện Chữ Tự Động (Dán file .TXT có chữ "Chương 1:...", "Chương 2:...")
              </h3>
              <textarea
                rows={4}
                value={bulkRawText}
                onChange={(e) => setBulkRawText(e.target.value)}
                placeholder={'Chương 1: Khởi đầu\nNội dung chương 1...\n\nChương 2: Kỳ ngộ\nNội dung chương 2...'}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                Tự Động Tách & Đăng Hàng Loạt Chương
              </button>
            </form>

            {/* Existing Stories List */}
            <div className="admin-card rounded-3xl p-6 space-y-3">
              <h3 className="font-bold text-white">Danh Sách Truyện Đang Hiển Thị ({stories.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {stories.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={s.cover} alt={s.title} className="w-12 h-16 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-white truncate">{s.title}</p>
                        <p className="text-xs text-slate-400">
                          {s.author} • {s.chapters?.length || 0} chương
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <button
                            type="button"
                            onClick={() => handleStartStoryUpdate(s)}
                            className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-[10px] font-black cursor-pointer"
                          >
                            Cập Nhật Truyện
                          </button>
                          <a
                            href={`/api/stories/${s.id}/download?format=${s.type === 'comic' ? 'json' : 'txt'}&limit=50`}
                            download
                            className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 text-[10px] font-black flex items-center gap-0.5"
                          >
                            <Download className="w-2.5 h-2.5" /> Tải Xuống
                          </a>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteStory(s.id)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MOVIES & VIDEO EPISODES */}
        {tab === 'movies' && (
          <div className="space-y-8">
            <h1 className="text-2xl font-extrabold text-white">Quản Lý & Đăng Tải Phim / Video Lên Web</h1>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Create New Movie */}
              <form onSubmit={handleCreateMovie} className="admin-card rounded-3xl p-6 space-y-4">
                <h2 className="text-base font-bold text-cyan-300 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Thêm Bộ Phim Mới
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Tên bộ phim (VD: Thế Giới Hoàn Mỹ 3D Movie)"
                  value={newMovie.title}
                  onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Hãng sản xuất / Đạo diễn"
                    value={newMovie.director}
                    onChange={(e) => setNewMovie({ ...newMovie, director: e.target.value })}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <input
                    type="text"
                    placeholder="Thể loại (Hoạt Hình 3D, 4K...)"
                    value={newMovie.genres}
                    onChange={(e) => setNewMovie({ ...newMovie, genres: e.target.value })}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="URL Poster phim hoặc bấm Tải Ảnh ->"
                    value={newMovie.poster}
                    onChange={(e) => setNewMovie({ ...newMovie, poster: e.target.value })}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" /> Tải Poster
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadMedia(e.target.files?.[0], (url) =>
                          setNewMovie((prev) => ({ ...prev, poster: url }))
                        )
                      }
                    />
                  </label>
                </div>
                <textarea
                  rows={3}
                  placeholder="Mô tả nội dung bộ phim..."
                  value={newMovie.description}
                  onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
                <label className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-xs font-bold text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMovie.isVip}
                    onChange={(e) => setNewMovie({ ...newMovie, isVip: e.target.checked })}
                    className="accent-amber-400 w-4 h-4"
                  />
                  <Crown className="w-4 h-4" /> Phim VIP (người xem cần mở khóa bằng 30 Linh Thạch)
                </label>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-bold text-sm cursor-pointer"
                >
                  Tạo Bộ Phim Lên Ảnh Viện
                </button>
              </form>

              {/* Upload Video Episode */}
              <form onSubmit={handleAddEpisode} className="admin-card rounded-3xl p-6 space-y-4">
                <h2 className="text-base font-bold text-amber-300 flex items-center gap-2">
                  <Film className="w-4 h-4" /> Cập Nhật Tập Video Mới (Hỗ Trợ Tải File MP4 & Link)
                </h2>

                <select
                  value={selectedMovieId}
                  onChange={(e) => setSelectedMovieId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                >
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} (Hiện có {m.episodes?.length || 0} tập)
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="number"
                    placeholder="Số tập (VD: 4)"
                    value={newEpisode.number}
                    onChange={(e) => setNewEpisode({ ...newEpisode, number: e.target.value })}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Tên tập (VD: Tập 4: Đại Chiến Đỉnh Phong)"
                    value={newEpisode.title}
                    onChange={(e) => setNewEpisode({ ...newEpisode, title: e.target.value })}
                    className="col-span-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Link Video (.mp4 / YouTube) hoặc tải trực tiếp tệp Video từ máy tính:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="https://...mp4 hoặc link YouTube hoặc bấm Tải Video ->"
                      value={newEpisode.videoUrl}
                      onChange={(e) => setNewEpisode({ ...newEpisode, videoUrl: e.target.value })}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                    />
                    <label className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      {uploadingFile ? 'Đang tải...' : 'Tải File Video'}
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadMedia(e.target.files?.[0], (url) =>
                            setNewEpisode((prev) => ({ ...prev, videoUrl: url }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-400/30">
                  <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newEpisode.isVipEarly}
                      onChange={(e) => setNewEpisode({ ...newEpisode, isVipEarly: e.target.checked })}
                      className="accent-amber-400 w-4 h-4"
                    />
                    <Crown className="w-4 h-4" /> Bật Chế Độ VIP Xem Phim Trước Thời Gian
                  </label>

                  {newEpisode.isVipEarly && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-300">Mở sớm:</span>
                      <input
                        type="number"
                        value={newEpisode.earlyHours}
                        onChange={(e) => setNewEpisode({ ...newEpisode, earlyHours: e.target.value })}
                        className="w-16 px-2 py-1 rounded bg-slate-900 border border-white/15 text-center text-amber-300 font-bold"
                      />
                      <span className="text-slate-300">giờ</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm cursor-pointer"
                >
                  Đăng Tập Video Lên Web & Phát Thông Báo
                </button>
              </form>
            </div>

            {/* Movies List */}
            <div className="admin-card rounded-3xl p-6 space-y-3">
              <h3 className="font-bold text-white">Danh Sách Phim Trên Hệ Thống ({movies.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {movies.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={m.poster} alt={m.title} className="w-16 h-12 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-white truncate">{m.title}</p>
                        <p className="text-xs text-slate-400">
                          {m.director} • {m.episodes?.length || 0} tập
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleToggleMovieVip(m)}
                        className={`px-2.5 py-2 rounded-xl text-[10px] font-extrabold cursor-pointer ${
                          m.isVip
                            ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                            : 'bg-slate-700/60 text-slate-300 hover:bg-slate-600'
                        }`}
                      >
                        {m.isVip ? 'VIP · 30💎' : 'Đặt VIP'}
                      </button>
                      <button
                        onClick={() => handleDeleteMovie(m.id)}
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: BROADCAST NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="max-w-2xl space-y-6">
            <h1 className="text-2xl font-extrabold text-white">Phát Thông Báo Toàn Server</h1>
            <form onSubmit={handleSendNotification} className="admin-card rounded-3xl p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Loại thông báo</label>
                <select
                  value={notifForm.type}
                  onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                >
                  <option value="info">Thông Báo Hệ Thống Chung</option>
                  <option value="vip">Sự Kiện Khuyến Mãi VIP</option>
                  <option value="story">Cập Nhật Truyện Mới</option>
                  <option value="movie">Lịch Chiếu Phim 4K</option>
                  <option value="game">Sự Kiện Boss & Độ Kiếp</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Tiêu đề thông báo</label>
                <input
                  type="text"
                  required
                  placeholder="VD: 🔥 Sự kiện x2 Linh Thạch & Ra mắt Boss Thái Cổ!"
                  value={notifForm.title}
                  onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Nội dung chi tiết</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Nhập nội dung gửi tới toàn bộ người dùng trên Web & App..."
                  value={notifForm.message}
                  onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Phát Thông Báo Ngay
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: USERS, VIP, SKINS & BOSSES */}
        {tab === 'users_game' && (
          <div className="space-y-8">
            <h1 className="text-2xl font-extrabold text-white">Quản Lý Đạo Hữu, Kho Skin & Triệu Hồi Boss</h1>

            {/* Users Table */}
            <div className="admin-card rounded-3xl p-6 space-y-4">
              <h2 className="font-bold text-white">Danh Sách Tài Khoản ({users.length})</h2>
              <div className="space-y-2.5">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img src={u.avatar} alt={u.displayName} className="w-10 h-10 rounded-full" />
                      <div>
                        <p className="text-sm font-bold text-white">
                          {u.displayName} <span className="text-xs text-slate-400">(@{u.username})</span>
                        </p>
                        <p className="text-xs text-cyan-300">
                          {u.realm?.name} • Ví: {u.balance.toLocaleString('vi-VN')}đ • 💎 {u.items?.linhThach}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={u.realmId}
                        onChange={async (e) => {
                          await adminFetch(`/api/admin/users/${u.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ realmId: Number(e.target.value) })
                          });
                          notify(`Đã đổi cảnh giới của ${u.displayName}!`);
                          loadAllAdminData();
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-white/10 text-xs text-white"
                      >
                        {realms.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleQuickGrantVip(u)}
                        className="px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-bold cursor-pointer"
                      >
                        {u.isVip ? 'Tắt VIP (+100k)' : 'Cấp VIP + 100k'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Configure VietQR Bank Account */}
            <form onSubmit={handleSaveBankConfig} className="admin-card rounded-3xl p-6 space-y-3">
              <h2 className="font-bold text-amber-300">🏦 Cấu Hình Tài Khoản Ngân Hàng Nhận Tiền Nạp VietQR</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Mã NH (MB, VCB, TCB, ACB...)"
                  value={bankForm.bankId}
                  onChange={(e) => setBankForm({ ...bankForm, bankId: e.target.value.toUpperCase() })}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Tên hiển thị Ngân hàng"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Số tài khoản nhận tiền"
                  value={bankForm.accountNo}
                  onChange={(e) => setBankForm({ ...bankForm, accountNo: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Tên chủ tài khoản (Không dấu)"
                  value={bankForm.accountName}
                  onChange={(e) => setBankForm({ ...bankForm, accountName: e.target.value.toUpperCase() })}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-slate-900/70 border border-white/10 p-4">
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-white">Ảnh mã QR nhận tiền</h3>
                  <p className="text-xs text-slate-400">
                    Tải QR của tài khoản ngân hàng lên hoặc thay ảnh hiện tại. Hỗ trợ PNG, JPG, WebP tối đa 5 MB.
                  </p>
                  <p className="text-xs text-amber-300">
                    QR ảnh tĩnh có thể không điền sẵn số tiền hoặc mã đơn. Người thanh toán cần tự nhập đúng thông tin đơn hàng.
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-400/15 px-3 py-2 text-xs font-bold text-cyan-200">
                    <Upload className="h-4 w-4" />
                    {uploadingPaymentQr ? 'Đang tải ảnh...' : 'Chọn ảnh QR'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingPaymentQr}
                      onChange={(event) => {
                        handleUploadPaymentQr(event.target.files?.[0]);
                        event.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                {bankForm.qrImageUrl && (
                  <div className="w-36 rounded-xl bg-white p-2">
                    <img
                      src={bankForm.qrImageUrl}
                      alt="Xem trước mã QR thanh toán"
                      className="aspect-square w-full object-contain"
                    />
                  </div>
                )}
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                Lưu Cấu Hình Ngân Hàng VietQR
              </button>
            </form>

            <form onSubmit={handleSaveSepayConfig} className="admin-card rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="font-bold text-cyan-300">💳 Tích Hợp Cổng Thanh Toán SePay</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Nhập Merchant ID và Secret Key lấy từ trang SePay. Khóa được gửi và lưu mã hóa ở máy chủ; không trả về trình duyệt sau khi lưu.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="Merchant ID (SP-TEST-... hoặc SP-LIVE-...)"
                  value={sepayForm.merchantId}
                  onChange={(e) => setSepayForm({ ...sepayForm, merchantId: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
                <div className="flex">
                  <input
                    type={showSepaySecret ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder={sepaySecretConfigured ? 'Đã lưu Secret Key — để trống nếu không đổi' : 'Secret Key (spsk_...)'}
                    value={sepayForm.secretKey}
                    onChange={(e) => setSepayForm({ ...sepayForm, secretKey: e.target.value })}
                    className="min-w-0 flex-1 px-3.5 py-2 rounded-l-xl bg-slate-900 border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSepaySecret((visible) => !visible)}
                    className="px-3 rounded-r-xl bg-slate-800 border border-white/10 text-xs text-slate-300"
                  >
                    {showSepaySecret ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
                <select
                  value={sepayForm.environment}
                  onChange={(e) => setSepayForm({ ...sepayForm, environment: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                >
                  <option value="sandbox">Sandbox — thanh toán thử</option>
                  <option value="production">Production — giao dịch thật</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  Lưu cấu hình SePay
                </button>
                <button
                  type="button"
                  disabled={!sepaySecretConfigured || testingSepay}
                  onClick={handleTestSepayConfig}
                  className="px-5 py-2 rounded-xl bg-slate-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {testingSepay ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
                </button>
                <span className={`text-xs ${sepaySecretConfigured ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {sepaySecretConfigured ? '● Đã lưu Secret Key ở máy chủ' : '● Chưa cấu hình Secret Key'}
                </span>
              </div>
              <p className="text-xs text-amber-300">
                Dùng Sandbox trước. Chỉ chuyển sang Production sau khi SePay cấp Merchant ID/Secret Key chính thức. Kết quả chuyển hướng không tự xác nhận thanh toán; hệ thống chỉ cộng tiền sau khi trạng thái đơn trên SePay là CAPTURED và khớp mã đơn/số tiền.
              </p>
            </form>

            {paymentSettingsError && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 text-xs text-amber-200">
                {paymentSettingsError}
              </div>
            )}

            <section className="admin-card rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="font-bold text-emerald-300">🔔 IPN Cổng Thanh Toán SePay</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Đặt URL này trong mục IPN của cổng thanh toán SePay. Máy chủ sẽ đối chiếu đơn trực tiếp qua API SePay trước khi cộng tiền.
                </p>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400">IPN URL:</span>
                  <code className="break-all text-cyan-300">
                    {paymentSettings
                      ? paymentSettings.sepayIpnUrl || 'Chưa cấu hình TEMV_PUBLIC_DOMAIN'
                      : paymentSettingsError || 'Đang tải...'}
                  </code>
                  <button
                    type="button"
                    disabled={!paymentSettings?.sepayIpnUrl}
                    onClick={() => copyPaymentValue('SePay IPN URL', paymentSettings?.sepayIpnUrl)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-white disabled:opacity-40"
                  >
                    Sao chép URL
                  </button>
                </div>
              </div>
              <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-400">
                <li>Lưu đúng Merchant ID/Secret Key và môi trường ở phần trên, sau đó nhấn “Kiểm tra kết nối”.</li>
                <li>Dán IPN URL này vào cấu hình IPN của cổng thanh toán SePay; không cần gửi Secret Key trong nội dung IPN.</li>
                <li>IPN chỉ kích hoạt bước kiểm tra. Hệ thống chỉ hoàn tất nếu API SePay xác nhận CAPTURED, mã hóa đơn và số tiền đều khớp.</li>
              </ol>
              <p className="text-xs text-amber-300">
                Dùng môi trường Sandbox để thử trước; IPN URL phải truy cập công khai bằng HTTPS. Bản đang chạy cần được triển khai lại để có endpoint này.
              </p>
            </section>

            {/* Add Skin & Add Boss */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <form onSubmit={handleAddSkin} className="admin-card rounded-3xl p-6 space-y-3">
                <h2 className="font-bold text-purple-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Thêm Skin Nhân Vật Ngồi Thiền Mới
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Tên Pháp Y / Skin (VD: Hắc Ám Ma Thần)"
                  value={skinForm.name}
                  onChange={(e) => setSkinForm({ ...skinForm, name: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Giá bán"
                    value={skinForm.price}
                    onChange={(e) => setSkinForm({ ...skinForm, price: e.target.value })}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <select
                    value={skinForm.currency}
                    onChange={(e) => setSkinForm({ ...skinForm, currency: e.target.value })}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  >
                    <option value="balance">Thanh toán bằng số dư ví (VNĐ)</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="URL hình ảnh Mô Hình 2D hoặc bấm Tải Hình ->"
                    value={skinForm.image}
                    onChange={(e) => setSkinForm({ ...skinForm, image: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                  />
                  <label className="px-3 py-2 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" /> Tải 2D
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadMedia(e.target.files?.[0], (url) =>
                          setSkinForm((prev) => ({ ...prev, image: url }))
                        )
                      }
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-purple-600 text-white font-bold text-xs cursor-pointer"
                >
                  Thêm Vào Kho Skin
                </button>
              </form>

              <form onSubmit={handleAddBoss} className="admin-card rounded-3xl p-6 space-y-3">
                <h2 className="font-bold text-rose-400 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Triệu Hồi Boss Bí Cảnh Mới
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Tên Boss"
                    value={bossForm.name}
                    onChange={(e) => setBossForm({ ...bossForm, name: e.target.value })}
                    className="col-span-2 px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <input
                    type="text"
                    placeholder="Biểu tượng (🐲)"
                    value={bossForm.avatarEmoji}
                    onChange={(e) => setBossForm({ ...bossForm, avatarEmoji: e.target.value })}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-center text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Máu Boss (HP)"
                    value={bossForm.maxHp}
                    onChange={(e) => setBossForm({ ...bossForm, maxHp: e.target.value })}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                  <input
                    type="number"
                    placeholder="Sát thương (ATK)"
                    value={bossForm.attack}
                    onChange={(e) => setBossForm({ ...bossForm, attack: e.target.value })}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Mô tả truyền thuyết của Boss..."
                  value={bossForm.description}
                  onChange={(e) => setBossForm({ ...bossForm, description: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs cursor-pointer"
                >
                  Triệu Hồi Vào Chiến Trường 2D
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
