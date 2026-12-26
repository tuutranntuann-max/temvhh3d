import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import TopMarqueeBanner from './components/TopMarqueeBanner';
import AiSupportAssistant from './components/AiSupportAssistant';
import FloatingTuLuyenOrb from './components/FloatingTuLuyenOrb';
import SocialChatDock from './components/SocialChatDock';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import StoriesPage from './pages/StoriesPage';
import StoryReaderPage from './pages/StoryReaderPage';
import MoviesPage from './pages/MoviesPage';
import MovieWatchPage from './pages/MovieWatchPage';
import TuLuyenPage from './pages/TuLuyenPage';
import VipWalletPage from './pages/VipWalletPage';
import ProfilePage from './pages/ProfilePage';
import PublicProfilePage from './pages/PublicProfilePage';
import AuthorStudioPage from './pages/AuthorStudioPage';
import AiTokenShopPage from './pages/AiTokenShopPage';
import WatchReadRoomPage from './pages/WatchReadRoomPage';
import ToyShopPage from './pages/ToyShopPage';

function AnimatedRoutes() {
  const location = useLocation();
  const { user, setAuthModalOpen, notify } = useApp();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.992 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/stories" element={<StoriesPage />} />
          <Route path="/stories/:id" element={<StoryReaderPage />} />
          <Route path="/viet-truyen" element={<AuthorStudioPage />} />
          <Route path="/author" element={<Navigate to="/viet-truyen" replace />} />
          <Route path="/movies" element={<MoviesPage />} />
          <Route path="/movies/:id" element={<MovieWatchPage />} />
          <Route path="/phong-chung" element={<WatchReadRoomPage user={user} onOpenAuth={() => setAuthModalOpen(true)} notify={notify} />} />
          <Route path="/shop" element={<ToyShopPage user={user} onOpenAuth={() => setAuthModalOpen(true)} notify={notify} />} />
          <Route path="/tu-luyen" element={<TuLuyenPage />} />
          <Route path="/cultivation" element={<Navigate to="/tu-luyen" replace />} />
          <Route path="/boss" element={<Navigate to="/tu-luyen?tab=boss" replace />} />
          <Route path="/vip" element={<VipWalletPage />} />
          <Route path="/ai-tokens" element={<AiTokenShopPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/:userId" element={<PublicProfilePage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function AppShell() {
  const location = useLocation();
  const { toasts, notify } = useApp();

  const isSharedRoom = location.pathname.startsWith('/phong-chung');
  const isGameFullscreen =
    location.pathname.startsWith('/tu-luyen') ||
    location.pathname.startsWith('/cultivation') ||
    location.pathname.startsWith('/boss');

  return (
    <div className="min-h-screen flex flex-col bg-[#0f1014]">
      {!isGameFullscreen && <TopMarqueeBanner />}
      {!isGameFullscreen && <Navbar />}
      <main
        className={
          isGameFullscreen
            ? 'flex-1 w-full max-w-none p-0 min-h-screen'
            : 'flex-1 w-full max-w-[1340px] mx-auto px-4 pt-6 pb-20'
        }
      >
        <AnimatedRoutes />
      </main>
      <AuthModal />
      {!isGameFullscreen && <FloatingTuLuyenOrb />}
      {!isGameFullscreen && <AiSupportAssistant notify={notify} />}
      {!isSharedRoom && !isGameFullscreen && <SocialChatDock />}

      {/* Toast Notifications */}
      <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className={`px-4 py-3 rounded-xl shadow-2xl border text-xs font-bold ${
                t.type === 'error'
                  ? 'bg-[#291418] border-rose-500/50 text-rose-200'
                  : 'bg-[#191b24] border-amber-500/50 text-amber-200'
              }`}
            >
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}
