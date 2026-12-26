import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';
import RewardScrollModal, { isRewardMessage } from '../components/RewardScrollModal';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [stories, setStories] = useState([]);
  const [movies, setMovies] = useState([]);
  const [gameConfig, setGameConfig] = useState({
    realms: [],
    skins: [],
    bosses: [],
    quests: [],
    avatarPresets: [],
    leaderboard: []
  });
  const [vipPlans, setVipPlans] = useState([]);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [rewardScroll, setRewardScroll] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileSimulator, setMobileSimulator] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    if (isRewardMessage(message, type)) {
      setRewardScroll({ id, message });
    }
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const refreshContent = useCallback(async () => {
    try {
      const [sRes, mRes, gRes, vRes, nRes] = await Promise.all([
        apiFetch('/api/stories'),
        apiFetch('/api/movies'),
        apiFetch('/api/game/config'),
        apiFetch('/api/vip/plans'),
        apiFetch('/api/notifications')
      ]);
      setStories(sRes.stories || []);
      setMovies(mRes.movies || []);
      setGameConfig(gRes);
      setVipPlans(vRes.plans || []);
      setPaymentConfig(vRes.paymentConfig || null);
      setNotifications(nRes.notifications || []);
      setUnreadCount(nRes.unreadCount || 0);
    } catch (err) {
      console.error('Refresh content error:', err);
    }
  }, []);

  const backupProfileLocally = useCallback((u) => {
    if (!u?.id) return;
    try {
      const payload = {
        displayName: u.displayName,
        avatar: u.avatar,
        coverImage: u.coverImage || '',
        bgmName: u.bgmName || '',
        bgmUrl: u.bgmUrl || '',
        bgmArtist: u.bgmArtist || '',
        bgmCover: u.bgmCover || '',
        bio: u.bio || '',
        sectName: u.sectName || '',
        titleBanner: u.titleBanner || ''
      };
      localStorage.setItem(`temv_profile_v1_${u.id}`, JSON.stringify(payload));
    } catch (err) {
      console.warn('Could not save the local profile backup:', err);
    }
  }, []);

  const setUserWithBackup = useCallback((next) => setUser(next), []);

  useEffect(() => {
    if (user?.id) backupProfileLocally(user);
  }, [user, backupProfileLocally]);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('tg_token');
    if (!token) {
      setLoadingAuth(false);
      return;
    }
    try {
      const res = await apiFetch('/api/auth/me');
      let loadedUser = res.user;
      // Auto-restore saved Avatar / Cover / Music if Render restarted & reset database.json!
      if (loadedUser?.id) {
        try {
          const raw = localStorage.getItem(`temv_profile_v1_${loadedUser.id}`);
          if (raw) {
            const saved = JSON.parse(raw);
            const profileFields = [
              'displayName',
              'avatar',
              'coverImage',
              'bgmName',
              'bgmUrl',
              'bgmArtist',
              'bgmCover',
              'bio',
              'sectName',
              'titleBanner'
            ];
            const savedFields = Object.fromEntries(
              profileFields
                .filter((field) => Object.prototype.hasOwnProperty.call(saved, field))
                .map((field) => [field, saved[field]])
            );
            const needRestore = Object.entries(savedFields).some(([field, value]) => value !== loadedUser[field]);
            if (needRestore) {
              try {
                const syncRes = await apiFetch('/api/auth/profile', {
                  method: 'PUT',
                  body: JSON.stringify(savedFields)
                });
                if (syncRes?.user) loadedUser = syncRes.user;
              } catch (err) {
                console.warn('Could not sync the local profile backup to the server:', err);
                loadedUser = { ...loadedUser, ...savedFields };
              }
            }
          }
        } catch (err) {
          console.warn('Could not read the local profile backup:', err);
        }
      }
      setUser(loadedUser);
    } catch {
      localStorage.removeItem('tg_token');
      setUser(null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    refreshContent();
  }, [fetchMe, refreshContent]);

  useEffect(() => {
    const sessionId = user?.meditationSession?.id;
    if (!user?.id || !sessionId) return undefined;

    let active = true;
    let reportedFailure = false;
    let requestInFlight = false;
    const heartbeat = async () => {
      if (requestInFlight || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
      requestInFlight = true;
      try {
        const progress = await apiFetch('/api/game/meditate', {
          method: 'POST',
          body: JSON.stringify({ action: 'heartbeat', sessionId })
        });
        if (!active) return;
        if (progress.user) setUser(progress.user);
        if (progress.completed) {
          const result = await apiFetch('/api/game/meditate', {
            method: 'POST',
            body: JSON.stringify({ action: 'claim', sessionId })
          });
          if (!active) return;
          if (result.user) setUser(result.user);
          if (result.message) showToast(result.message);
        }
      } catch (error) {
        if (!reportedFailure) {
          reportedFailure = true;
          console.error('Meditation heartbeat failed:', error);
          showToast('Không thể cập nhật thời gian bế quan. Hãy kiểm tra kết nối mạng.', 'error');
        }
      } finally {
        requestInFlight = false;
      }
    };

    heartbeat();
    const interval = setInterval(heartbeat, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [user?.id, user?.meditationSession?.id, setUser, showToast]);

  const login = async (username, password, otpCode) => {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, otpCode })
    });
    localStorage.setItem('tg_token', res.token);
    setUser(res.user);
    await refreshContent();
    showToast(`Chào mừng đạo hữu ${res.user.displayName} trở lại Tiên Giới!`);
    setAuthModalOpen(false);
  };

  const socialLogin = async (payload) => {
    const res = await apiFetch('/api/auth/social', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    localStorage.setItem('tg_token', res.token);
    setUser(res.user);
    await refreshContent();
    showToast(res.message || `Chào mừng ${res.user.displayName}!`);
    if (!res.isNewUser) {
      setAuthModalOpen(false);
    }
    return res;
  };

  const register = async (payload) => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    localStorage.setItem('tg_token', res.token);
    setUser(res.user);
    await refreshContent();
    showToast('Đăng ký tài khoản thành công! Chào mừng bạn đến với TEMV!');
    setAuthModalOpen(false);
  };

  const logout = () => {
    localStorage.removeItem('tg_token');
    setUser(null);
    showToast('Đã xuất quan đăng xuất khỏi tài khoản.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser: setUserWithBackup,
        loadingAuth,
        stories,
        movies,
        gameConfig,
        vipPlans,
        paymentConfig,
        notifications,
        unreadCount,
        refreshContent,
        login,
        socialLogin,
        register,
        logout,
        toasts,
        showToast,
        notify: showToast,
        authModalOpen,
        setAuthModalOpen,
        mobileSimulator,
        setMobileSimulator
      }}
    >
      {children}
      <RewardScrollModal reward={rewardScroll} onClose={() => setRewardScroll(null)} />
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
