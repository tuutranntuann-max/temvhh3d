import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare, MessagesSquare, Users, X, Send, UserPlus, Check,
  BadgeCheck, ArrowLeft, Globe, Search, Gem
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../api';

export default function SocialChatDock() {
  const { user, setUser, setAuthModalOpen, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('world'); // 'world' | 'friends' | 'dm'

  // World Chat
  const [worldMsgs, setWorldMsgs] = useState([]);
  const [worldTypers, setWorldTypers] = useState([]);
  const [worldInput, setWorldInput] = useState('');

  // Friends & Search
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [foundUsers, setFoundUsers] = useState([]);

  // Direct Messages + Transfer Linh Thạch in Chat
  const [activePeer, setActivePeer] = useState(null);
  const [dmMsgs, setDmMsgs] = useState([]);
  const [peerTyping, setPeerTyping] = useState(null);
  const [dmInput, setDmInput] = useState('');
  const [showGiftBar, setShowGiftBar] = useState(false);
  const [giftAmount, setGiftAmount] = useState(50);
  const [giftNote, setGiftNote] = useState('');
  const [giftBusy, setGiftBusy] = useState(false);

  // Allow PublicProfilePage to open 1-1 DM directly
  useEffect(() => {
    const onOpenDm = (e) => {
      const peer = e?.detail;
      if (!peer?.id) return;
      setActivePeer(peer);
      setTab('dm');
      setOpen(true);
      loadDm(peer.id);
    };
    window.addEventListener('temv:open-dm', onOpenDm);
    return () => window.removeEventListener('temv:open-dm', onOpenDm);
  }, [user?.id]);

  const handleSendLinhThachInChat = async (e) => {
    e.preventDefault();
    if (!user || !activePeer?.id) return;
    setGiftBusy(true);
    try {
      const res = await api('/api/social/transfer-linhthach', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: activePeer.id,
          amount: Number(giftAmount),
          note: giftNote.trim()
        })
      });
      if (res.user) setUser(res.user);
      showToast(res.message);
      setShowGiftBar(false);
      setGiftNote('');
      loadDm(activePeer.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setGiftBusy(false);
    }
  };

  const lastWorldTypingRef = useRef(0);
  const lastDmTypingRef = useRef(0);
  const scrollRef = useRef(null);

  const loadWorld = () => {
    api('/api/chat/world')
      .then((res) => {
        setWorldMsgs(res?.messages || []);
        setWorldTypers(res?.typingUsers || []);
      })
      .catch(() => {});
  };

  const loadFriends = () => {
    if (!user) return;
    api('/api/social/friends')
      .then((res) => {
        setFriends(res?.friends || []);
        setIncoming(res?.incomingRequests || []);
        setOutgoing(res?.outgoingRequests || []);
      })
      .catch(() => {});
  };

  const loadDm = (peerId) => {
    if (!user || !peerId) return;
    api(`/api/social/dm/${encodeURIComponent(peerId)}`)
      .then((res) => {
        setDmMsgs(res?.messages || []);
        setPeerTyping(res?.peerTyping || null);
      })
      .catch(() => {});
  };

  const handleWorldInputChange = (val) => {
    setWorldInput(val);
    if (!user) return;
    const now = Date.now();
    if (!val.trim()) {
      api('/api/chat/world/typing', { method: 'POST', body: JSON.stringify({ typing: false }) }).catch(() => {});
      return;
    }
    if (now - lastWorldTypingRef.current > 1800) {
      lastWorldTypingRef.current = now;
      api('/api/chat/world/typing', { method: 'POST', body: JSON.stringify({ typing: true }) }).catch(() => {});
    }
  };

  const handleDmInputChange = (val) => {
    setDmInput(val);
    if (!user || !activePeer?.id) return;
    const now = Date.now();
    if (!val.trim()) {
      api(`/api/social/dm/${encodeURIComponent(activePeer.id)}/typing`, { method: 'POST', body: JSON.stringify({ typing: false }) }).catch(() => {});
      return;
    }
    if (now - lastDmTypingRef.current > 1800) {
      lastDmTypingRef.current = now;
      api(`/api/social/dm/${encodeURIComponent(activePeer.id)}/typing`, { method: 'POST', body: JSON.stringify({ typing: true }) }).catch(() => {});
    }
  };

  // Poll live updates when dock is open
  useEffect(() => {
    if (!open) return;
    loadWorld();
    if (user) loadFriends();
    if (user && activePeer?.id) loadDm(activePeer.id);
    const t = setInterval(() => {
      if (tab === 'world') loadWorld();
      if (user && tab === 'friends') loadFriends();
      if (user && tab === 'dm' && activePeer?.id) loadDm(activePeer.id);
    }, 2500);
    return () => clearInterval(t);
  }, [open, tab, user?.id, activePeer?.id]);

  // Background check incoming friend requests badge
  useEffect(() => {
    if (!user) return;
    loadFriends();
  }, [user?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [worldMsgs.length, dmMsgs.length, tab, open]);

  const handleSendWorld = async (e) => {
    e.preventDefault();
    if (!user) return setAuthModalOpen(true);
    if (!worldInput.trim()) return;
    const text = worldInput.trim();
    setWorldInput('');
    try {
      const res = await api('/api/chat/world', {
        method: 'POST',
        body: JSON.stringify({ content: text })
      });
      if (res?.messages) setWorldMsgs(res.messages);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSearchUsers = async (q) => {
    setUserSearch(q);
    if (!user) return;
    try {
      const res = await api(`/api/social/users?q=${encodeURIComponent(q)}`);
      setFoundUsers(res?.users || []);
    } catch {}
  };

  const handleAddFriend = async (targetUserId) => {
    if (!user) return setAuthModalOpen(true);
    try {
      const res = await api('/api/social/friends/request', {
        method: 'POST',
        body: JSON.stringify({ targetUserId })
      });
      showToast(res.message);
      loadFriends();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRespondFriend = async (requestId, action) => {
    try {
      const res = await api('/api/social/friends/respond', {
        method: 'POST',
        body: JSON.stringify({ requestId, action })
      });
      showToast(res.message);
      loadFriends();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openDmWith = (peer) => {
    if (!user) return setAuthModalOpen(true);
    setActivePeer(peer);
    setTab('dm');
    loadDm(peer.id);
  };

  const handleSendDm = async (e) => {
    e.preventDefault();
    if (!user || !activePeer?.id || !dmInput.trim()) return;
    const text = dmInput.trim();
    setDmInput('');
    try {
      await api(`/api/social/dm/${encodeURIComponent(activePeer.id)}`, {
        method: 'POST',
        body: JSON.stringify({ content: text })
      });
      loadDm(activePeer.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="fixed bottom-0 right-4 z-40">
      {open && (
        <div className="mb-2 w-[92vw] sm:w-[370px] h-[470px] max-h-[76vh] bg-[#141724] border border-[#2d3247] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header Tabs */}
          <div className="px-3 py-2 bg-[#1b1f31] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTab('world')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  tab === 'world' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Thế Giới
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) return setAuthModalOpen(true);
                  setTab('friends');
                  handleSearchUsers(userSearch);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer relative ${
                  tab === 'friends' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Bạn Bè
                {incoming.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black">
                    {incoming.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) return setAuthModalOpen(true);
                  setTab('dm');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  tab === 'dm' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Nhắn Riêng
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* TAB 1: CHAT THẾ GIỚI */}
          {tab === 'world' && (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
                {worldMsgs.map((m) => (
                  <div key={m.id} className="flex items-start gap-2">
                    <img
                      src={m.avatar || '/assets/skins/standing_default.jpg'}
                      alt={m.displayName}
                      onError={(e) => { e.currentTarget.src = '/assets/skins/standing_default.jpg'; }}
                      className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 bg-slate-800"
                    />
                    <div className="min-w-0 flex-1 bg-white/[0.04] rounded-xl px-3 py-2 border border-white/5">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          {m.userId && m.userId !== 'system' ? (
                            <Link
                              to={`/profile/${m.userId}`}
                              onClick={() => setOpen(false)}
                              className="font-bold text-amber-300 hover:underline truncate"
                              title="Xem trang cá nhân đạo hữu"
                            >
                              {m.displayName}
                            </Link>
                          ) : (
                            <span className="font-bold text-amber-300 truncate">{m.displayName}</span>
                          )}
                          {m.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                          <span className="text-[10px] text-slate-400 truncate">[{m.realmName}]</span>
                        </div>
                        {user && m.userId !== 'system' && m.userId !== user.id && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleAddFriend(m.userId)}
                              title="Kết bạn"
                              className="p-1 rounded bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300 cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDmWith({ id: m.userId, displayName: m.displayName, avatar: m.avatar, verified: m.verified })}
                              title="Nhắn tin riêng"
                              className="p-1 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-slate-200 mt-0.5 break-words">{m.content}</p>
                    </div>
                  </div>
                ))}

                {/* Bong bóng đang soạn tin kèm tên người nhập trên Chat Thế Giới */}
                {worldTypers.filter((t) => !user || t.userId !== user.id).length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {worldTypers
                      .filter((t) => !user || t.userId !== user.id)
                      .map((t) => (
                        <div key={t.userId} className="flex items-end gap-2">
                          <img src={t.avatar} alt="" className="w-6 h-6 rounded-full object-cover shrink-0" />
                          <div className="flex flex-col items-start">
                            <span className="text-[10px] font-bold text-amber-300 px-1 mb-0.5">
                              {t.displayName} đang soạn tin...
                            </span>
                            <div className="px-3 py-1.5 rounded-2xl rounded-bl-sm bg-amber-500/15 border border-amber-400/35 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-bounce [animation-delay:0ms]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-bounce [animation-delay:150ms]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-bounce [animation-delay:300ms]" />
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
              <form onSubmit={handleSendWorld} className="p-2.5 border-t border-white/10 flex gap-1.5 bg-black/25">
                <input
                  type="text"
                  value={worldInput}
                  onChange={(e) => handleWorldInputChange(e.target.value)}
                  placeholder={user ? 'Nhắn lên Kênh Chat Thế Giới...' : 'Đăng nhập để chat thế giới...'}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#0e1019] border border-white/10 focus:border-amber-400 text-xs text-white outline-none"
                />
                <button type="submit" className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}

          {/* TAB 2: KẾT BẠN & DANH SÁCH BẠN BÈ */}
          {tab === 'friends' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
              {/* Search Users */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => handleSearchUsers(e.target.value)}
                  placeholder="Tìm tên đạo hữu để kết bạn..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#0e1019] border border-white/10 focus:border-cyan-400 text-xs text-white outline-none"
                />
              </div>

              {/* Incoming Friend Requests */}
              {incoming.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-amber-300">🔔 Lời mời kết bạn ({incoming.length})</p>
                  {incoming.map((req) => (
                    <div key={req.id} className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={req.fromUser.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{req.fromUser.displayName}</p>
                          <p className="text-[10px] text-slate-400">{req.fromUser.realmName}</p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleRespondFriend(req.id, 'accept')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondFriend(req.id, 'reject')}
                          className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* My Friends */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-emerald-300">👥 Bạn bè của bạn ({friends.length})</p>
                {friends.length === 0 ? (
                  <p className="text-slate-400 text-[11px]">Chưa có bạn bè nào. Hãy tìm và gửi lời mời kết bạn bên dưới!</p>
                ) : (
                  friends.map((f) => (
                    <div key={f.id} className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={f.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                        <div className="min-w-0">
                          <Link
                            to={`/profile/${f.id}`}
                            onClick={() => setOpen(false)}
                            className="font-bold text-white hover:text-amber-300 flex items-center gap-1 truncate"
                          >
                            <span className="truncate">{f.displayName}</span>
                            {f.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                          </Link>
                          <p className="text-[10px] text-slate-400">{f.realmName}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openDmWith(f)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] cursor-pointer"
                      >
                        Nhắn Tin
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Discover Users */}
              {foundUsers.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <p className="text-[11px] font-bold text-cyan-300">✨ Đạo hữu trên TEMV</p>
                  {foundUsers.map((u) => {
                    const isFriend = friends.some((f) => f.id === u.id);
                    const isPending = outgoing.includes(u.id);
                    return (
                      <div key={u.id} className="p-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img src={u.avatar} alt="" className="w-7 h-7 rounded-full object-cover" />
                          <span className="font-bold text-white truncate">{u.displayName}</span>
                        </div>
                        {isFriend ? (
                          <button
                            type="button"
                            onClick={() => openDmWith(u)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold cursor-pointer"
                          >
                            Nhắn Tin
                          </button>
                        ) : isPending ? (
                          <span className="text-[10px] text-amber-300 font-bold">Đã gửi lời mời</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddFriend(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-black flex items-center gap-1 cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" /> Kết Bạn
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: NHẮN TIN RIÊNG 1-1 */}
          {tab === 'dm' && (
            activePeer ? (
              <>
                <div className="px-3 py-2 border-b border-white/10 bg-white/[0.02] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePeer(null)}
                    className="p-1 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <img src={activePeer.avatar} alt="" className="w-7 h-7 rounded-full object-cover" />
                  <Link
                    to={`/profile/${activePeer.id}`}
                    onClick={() => setOpen(false)}
                    className="text-xs font-bold text-white hover:text-amber-300 truncate"
                  >
                    {activePeer.displayName}
                  </Link>
                  {activePeer.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400" />}
                </div>
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                  {dmMsgs.length === 0 ? (
                    <p className="text-center text-slate-400 py-14">Hãy gửi lời chào đầu tiên tới {activePeer.displayName}!</p>
                  ) : (
                    dmMsgs.map((m) => {
                      const mine = m.fromUserId === user?.id;
                      const isTransfer = m.kind === 'linhthach_transfer';
                      return (
                        <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[82%] px-3 py-2 rounded-2xl ${
                              isTransfer
                                ? 'bg-gradient-to-r from-amber-500/25 to-orange-500/25 border border-amber-400/50 text-amber-200 font-bold'
                                : mine
                                  ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-sm'
                                  : 'bg-white/10 text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            {m.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                  {peerTyping && (
                    <div className="flex flex-col items-start pt-1">
                      <span className="text-[10px] font-bold text-emerald-300 px-1 mb-0.5">
                        {peerTyping.displayName} đang soạn tin...
                      </span>
                      <div className="px-3 py-1.5 rounded-2xl rounded-bl-sm bg-emerald-500/15 border border-emerald-400/35 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Khung chuyển Linh Thạch nhanh ngay trong Chat 1-1 */}
                {showGiftBar && (
                  <form onSubmit={handleSendLinhThachInChat} className="p-2.5 border-t border-amber-400/30 bg-amber-500/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                      <span>💎 Chuyển Linh Thạch (Còn: {(user?.items?.linhThach || 0).toLocaleString('vi-VN')})</span>
                      <button type="button" onClick={() => setShowGiftBar(false)} className="text-slate-400 hover:text-white cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={1}
                        required
                        value={giftAmount}
                        onChange={(e) => setGiftAmount(e.target.value)}
                        placeholder="Số 💎"
                        className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-400/40 text-amber-300 font-bold outline-none"
                      />
                      <input
                        type="text"
                        value={giftNote}
                        onChange={(e) => setGiftNote(e.target.value)}
                        placeholder="Lời nhắn..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-white outline-none"
                      />
                      <button
                        type="submit"
                        disabled={giftBusy}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer shrink-0"
                      >
                        Chuyển
                      </button>
                    </div>
                  </form>
                )}

                <form onSubmit={handleSendDm} className="p-2.5 border-t border-white/10 flex gap-1.5 bg-black/25">
                  <button
                    type="button"
                    onClick={() => setShowGiftBar((v) => !v)}
                    title="Chuyển Linh Thạch cho bạn bè"
                    className="px-2.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 cursor-pointer"
                  >
                    <Gem className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={dmInput}
                    onChange={(e) => handleDmInputChange(e.target.value)}
                    placeholder={`Nhắn cho ${activePeer.displayName}...`}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#0e1019] border border-white/10 focus:border-emerald-400 text-xs text-white outline-none"
                  />
                  <button type="submit" className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold cursor-pointer">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                <p className="text-[11px] text-slate-400">Chọn một người bạn để nhắn tin riêng:</p>
                {friends.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <p className="text-slate-400">Bạn chưa kết bạn với ai.</p>
                    <button
                      type="button"
                      onClick={() => { setTab('friends'); handleSearchUsers(''); }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-black cursor-pointer"
                    >
                      Tìm & Kết Bạn Ngay
                    </button>
                  </div>
                ) : (
                  friends.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => openDmWith(f)}
                      className="w-full p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <img src={f.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{f.displayName}</p>
                        <p className="text-[10px] text-emerald-300">Nhấn để mở khung chat riêng →</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Dock Trigger Bar */}
      <div className="bg-[#181920] border border-b-0 border-[#2b2e3b] rounded-t-xl grid grid-cols-3 divide-x divide-[#2b2e3b] shadow-xl">
        <button
          type="button"
          onClick={() => { setTab('world'); setOpen(true); }}
          className="px-3.5 py-2 text-[11px] font-semibold text-gray-300 hover:text-amber-400 flex flex-col items-center gap-0.5 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-amber-400" />
          <span>Chat Thế Giới</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (!user) return setAuthModalOpen(true);
            setTab('friends');
            setOpen(true);
            handleSearchUsers('');
          }}
          className="relative px-3.5 py-2 text-[11px] font-semibold text-gray-300 hover:text-cyan-400 flex flex-col items-center gap-0.5 cursor-pointer"
        >
          <Users className="w-3.5 h-3.5 text-cyan-400" />
          <span>Kết Bạn</span>
          {incoming.length > 0 && (
            <span className="absolute top-1 right-2 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
              {incoming.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!user) return setAuthModalOpen(true);
            setTab('dm');
            setOpen(true);
          }}
          className="px-3.5 py-2 text-[11px] font-semibold text-gray-300 hover:text-emerald-400 flex flex-col items-center gap-0.5 cursor-pointer"
        >
          <MessagesSquare className="w-3.5 h-3.5 text-emerald-400" />
          <span>Tin Nhắn</span>
        </button>
      </div>
    </div>
  );
}
