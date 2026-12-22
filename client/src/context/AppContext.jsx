import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';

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
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileSimulator, setMobileSimulator] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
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

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('tg_token');
    if (!token) {
      setLoadingAuth(false);
      return;
    }
    try {
      const res = await apiFetch('/api/auth/me');
      setUser(res.user);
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
        setUser,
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
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
