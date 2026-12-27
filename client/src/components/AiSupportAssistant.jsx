import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Sparkles, Send, X, BookOpen, Film, Loader2, HelpCircle, ShoppingBag, Users, Headphones, Clock } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../context/AppContext';

const QUICK_PROMPTS = [
  'Tìm truyện Tôi Thăng Cấp Một Mình',
  'Tìm phim Phàm Nhân Tu Tiên',
  'Hướng dẫn nạp tiền & VIP',
  'Phòng xem phim & đọc truyện chung',
  'Shop & Đặt vé xem phim rạp'
];

export default function AiSupportAssistant({ notify }) {
  const navigate = useNavigate();
  const { user, setAuthModalOpen } = useApp();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [panelMode, setPanelMode] = useState('ai'); // 'ai' | 'admin_support'
  const [supportSession, setSupportSession] = useState(null);
  const [supportInput, setSupportInput] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Chào đạo hữu! Ta là Trợ Lý AI TEMV 🤖✨. Bạn cần tìm truyện tranh, truyện chữ, phim 3D, phòng đọc/xem chung hay hỗ trợ nạp VIP cứ nhắn cho ta nhé!',
      results: []
    }
  ]);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, supportSession?.messages?.length, open, panelMode]);

  // Poll live admin support session while open in admin_support mode
  useEffect(() => {
    if (!open || !user) return;
    let alive = true;
    const pollSupport = () => {
      api('/api/support/my')
        .then((res) => {
          if (alive && res?.session) setSupportSession(res.session);
        })
        .catch(() => {});
    };
    pollSupport();
    const t = setInterval(pollSupport, 2500);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [open, user?.id]);

  const handleRequestAdminSupport = async () => {
    if (!user) {
      setAuthModalOpen(true);
      notify?.('Vui lòng đăng nhập để gửi yêu cầu chat hỗ trợ trực tiếp với Quản Trị Viên!', 'info');
      return;
    }
    setPanelMode('admin_support');
    setSupportBusy(true);
    try {
      const res = await api('/api/support/request', {
        method: 'POST',
        body: JSON.stringify({ topic: 'Yêu cầu chat hỗ trợ trực tiếp với Quản Trị Viên' })
      });
      if (res?.session) setSupportSession(res.session);
      notify?.(res.message || 'Đã gửi yêu cầu kết nối đến Quản Trị Viên!', 'info');
    } catch (err) {
      notify?.(err.message, 'error');
    } finally {
      setSupportBusy(false);
    }
  };

  const handleSendSupportMsg = async (e) => {
    e.preventDefault();
    if (!supportSession?.id || !supportInput.trim()) return;
    const text = supportInput.trim();
    setSupportInput('');
    try {
      const res = await api(`/api/support/${supportSession.id}/message`, {
        method: 'POST',
        body: JSON.stringify({ content: text })
      });
      if (res?.session) setSupportSession(res.session);
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const sendMessage = async (textOverride) => {
    const query = String(textOverride ?? input).trim();
    if (!query || loading) return;
    setInput('');
    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const res = await api('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: query })
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply || 'Ta đã tìm thấy thông tin cho bạn bên dưới!',
          results: Array.isArray(res.results) ? res.results : [],
          quickAction: res.quickAction || null
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: `Xin lỗi đạo hữu, trợ lý tạm bận: ${err.message}`,
          results: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const openResultItem = async (item) => {
    if (!item) return;
    if (item.route) {
      setOpen(false);
      navigate(item.route);
      return;
    }
    setOpeningId(item.id || item.slug || item.title);
    try {
      if (item.kind === 'story' && item.source && item.slug) {
        const res = await api('/api/external/otruyen/open', {
          method: 'POST',
          body: JSON.stringify({ slug: item.slug, source: item.source })
        });
        if (res?.story?.id) {
          setOpen(false);
          navigate(`/stories/${res.story.id}`);
        }
      } else if (item.kind === 'movie' && item.slug) {
        const res = await api('/api/external/movies/open', {
          method: 'POST',
          body: JSON.stringify({ slug: item.slug, source: item.source || 'kkphim' })
        });
        if (res?.movie?.id) {
          setOpen(false);
          navigate(`/movies/${res.movie.id}`);
        }
      }
    } catch (err) {
      notify?.(`Không mở được nhanh: ${err.message}`, 'error');
    } finally {
      setOpeningId('');
    }
  };

  return (
    <div className="fixed bottom-16 left-3 sm:bottom-5 sm:left-5 z-[80] flex flex-col items-start">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.22 }}
            className="mb-3 w-[92vw] sm:w-[390px] h-[540px] max-h-[78vh] rounded-2xl border border-cyan-500/35 bg-[#0b1020]/95 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-cyan-600/30 via-indigo-600/30 to-amber-500/20 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    Trợ Lý AI TEMV
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <div className="text-[11px] text-cyan-200/80">Tìm truyện • Tìm phim 3D • Hỗ trợ 24/7</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick shortcuts + Mode Switch (AI vs Chat Hỗ Trợ Admin Thật) */}
            <div className="px-3 py-2 border-b border-white/5 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setPanelMode('ai')}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  panelMode === 'ai'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Bot className="w-3 h-3" /> Trợ Lý AI
              </button>
              <button
                type="button"
                onClick={handleRequestAdminSupport}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  panelMode === 'admin_support'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                <Headphones className="w-3 h-3" /> Gặp Admin Thật
              </button>
              <button
                type="button"
                onClick={() => { setOpen(false); navigate('/phong-chung'); }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-[11px] text-purple-200 hover:bg-purple-500/30 transition cursor-pointer"
              >
                <Users className="w-3 h-3" /> Phòng Chung
              </button>
              <button
                type="button"
                onClick={() => { setOpen(false); navigate('/shop'); }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-[11px] text-amber-200 hover:bg-amber-500/30 transition cursor-pointer"
              >
                <ShoppingBag className="w-3 h-3" /> Shop & Vé Phim
              </button>
            </div>

            {panelMode === 'admin_support' ? (
              <>
                <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
                  {!supportSession ? (
                    <div className="py-12 text-center space-y-3">
                      <Headphones className="w-10 h-10 text-emerald-400 mx-auto" />
                      <p className="text-xs text-slate-300">
                        Bấm nút bên dưới để Trợ Lý AI gửi yêu cầu kết nối trực tiếp tới Quản Trị Viên!
                      </p>
                      <button
                        type="button"
                        disabled={supportBusy}
                        onClick={handleRequestAdminSupport}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
                      >
                        {supportBusy ? 'Đang gửi yêu cầu...' : '📩 Gửi Yêu Cầu Gặp Admin'}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        className={`p-2.5 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
                          supportSession.status === 'active'
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        {supportSession.status === 'active' ? (
                          <>✅ Đã kết nối trực tiếp với Admin {supportSession.acceptedBy || ''}!</>
                        ) : (
                          <>
                            <Clock className="w-4 h-4 animate-pulse shrink-0" />
                            <span>Đang chờ Quản Trị Viên chấp nhận yêu cầu hỗ trợ để mở khóa khung chat...</span>
                          </>
                        )}
                      </div>

                      {(supportSession.messages || []).map((sm) => (
                        <div
                          key={sm.id}
                          className={`flex flex-col ${sm.senderRole === 'user' ? 'items-end' : 'items-start'}`}
                        >
                          <span className="text-[10px] text-slate-400 px-1 mb-0.5">{sm.senderName}</span>
                          <div
                            className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              sm.senderRole === 'user'
                                ? 'bg-cyan-600 text-white rounded-br-sm'
                                : sm.senderRole === 'admin'
                                  ? 'bg-emerald-600/25 border border-emerald-400/40 text-emerald-100 rounded-bl-sm'
                                  : 'bg-white/[0.06] border border-white/10 text-amber-200'
                            }`}
                          >
                            {sm.content}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <form onSubmit={handleSendSupportMsg} className="p-2.5 border-t border-white/10 bg-black/30 flex items-center gap-2">
                  <input
                    type="text"
                    disabled={!supportSession || supportSession.status !== 'active'}
                    value={supportInput}
                    onChange={(e) => setSupportInput(e.target.value)}
                    placeholder={
                      supportSession?.status === 'active'
                        ? 'Nhắn tin trực tiếp với Admin...'
                        : 'Chờ Admin chấp nhận yêu cầu để nhắn tin...'
                    }
                    className="flex-1 bg-white/5 border border-white/10 focus:border-emerald-400 disabled:opacity-50 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!supportSession || supportSession.status !== 'active' || !supportInput.trim()}
                    className="p-2 rounded-xl bg-emerald-500 text-slate-950 font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
            <>

            {/* Messages */}
            <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {messages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-br-sm'
                        : 'bg-white/[0.07] border border-white/10 text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>

                  {/* Clickable Story / Movie Cards */}
                  {Array.isArray(m.results) && m.results.length > 0 && (
                    <div className="mt-2 w-full space-y-2">
                      {m.results.map((item, idx) => {
                        const key = item.id || item.slug || `${idx}`;
                        const busy = openingId === (item.id || item.slug || item.title);
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={busy}
                            onClick={() => openResultItem(item)}
                            className="w-full text-left flex items-center gap-2.5 p-2 rounded-xl bg-white/[0.05] hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/40 transition group"
                          >
                            <img
                              src={item.cover || '/assets/logo-temv.jpg'}
                              alt={item.title}
                              onError={(e) => { e.currentTarget.src = '/assets/logo-temv.jpg'; }}
                              className="w-11 h-14 rounded-lg object-cover shrink-0 bg-slate-800"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition">
                                {item.title}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {item.subtitle || (item.kind === 'movie' ? 'Phim 3D / Hoạt hình' : 'Truyện tranh / Truyện chữ')}
                              </div>
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-cyan-200">
                                {item.kind === 'movie' ? <Film className="w-3 h-3" /> : <BookOpen className="w-3 h-3" />}
                                {busy ? 'Đang mở...' : item.kind === 'movie' ? 'Xem Phim Ngay' : 'Đọc Truyện Ngay'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-cyan-300 px-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Trợ lý đang tìm trong kho truyện & phim...
                </div>
              )}

              {messages.length <= 2 && !loading && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-[11px] px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-cyan-500/20 border border-white/10 text-slate-300 hover:text-cyan-200 transition"
                    >
                      ✨ {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-2.5 border-t border-white/10 bg-black/30 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập tên truyện, phim hoặc câu hỏi..."
                className="flex-1 bg-white/5 border border-white/10 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 disabled:opacity-50 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button / Collapsible Handle */}
      {collapsed && !open ? (
        <button
          type="button"
          onClick={() => { setCollapsed(false); setOpen(true); }}
          title="Mở Trợ Lý AI"
          className="flex items-center gap-1 pl-2 pr-1.5 py-2 rounded-l-full bg-[#102030]/90 hover:bg-[#173049] text-cyan-200 border border-r-0 border-cyan-400/50 shadow-lg backdrop-blur-sm cursor-pointer transition opacity-80 hover:opacity-100 -mr-4 sm:-mr-5"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span className="text-[10px] font-extrabold">AI</span>
        </button>
      ) : (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setOpen(false); setCollapsed(true); }}
            title="Ẩn nút Trợ Lý AI"
            className="w-7 h-7 rounded-full bg-black/70 hover:bg-black text-cyan-200 border border-cyan-400/40 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setOpen((v) => !v)}
            className="relative flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white font-bold text-xs sm:text-sm shadow-[0_10px_30px_rgba(6,182,212,0.45)] border border-cyan-300/40 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>Trợ Lý AI</span>
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#070b14]" />
          </motion.button>
        </div>
      )}
    </div>
  );
}
