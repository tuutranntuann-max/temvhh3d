import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Bot, CheckCircle2, Clock3, KeyRound, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { adminFetch } from './api';

function formatCheckedAt(value) {
  if (!value) return 'Chưa kiểm tra';
  return new Date(value).toLocaleString('vi-VN');
}

export default function AiConnectionPanel({ notify }) {
  const [status, setStatus] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminFetch('/api/admin/ai/status');
      setStatus(result);
      setModel(result.model || 'gemini-2.5-flash');
    } catch (error) {
      notify(error.message, true);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleConnect = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await adminFetch('/api/admin/ai/config', {
        method: 'PUT',
        body: JSON.stringify({ apiKey: apiKey.trim(), model })
      });
      setApiKey('');

      const result = await adminFetch('/api/admin/ai/test', { method: 'POST' });
      setStatus((current) => ({ ...current, configured: true, model, lastTest: result.lastTest }));
      notify('Kết nối AI thành công.');
    } catch (error) {
      await loadStatus();
      notify(error.message, true);
    } finally {
      setBusy(false);
    }
  };

  const testConfiguredConnection = async () => {
    setBusy(true);
    try {
      const result = await adminFetch('/api/admin/ai/test', { method: 'POST' });
      setStatus((current) => ({ ...current, lastTest: result.lastTest }));
      notify(result.message);
    } catch (error) {
      if (error.data?.lastTest) setStatus((current) => ({ ...current, lastTest: error.data.lastTest }));
      notify(error.message, true);
    } finally {
      setBusy(false);
    }
  };

  const lastTest = status?.lastTest || (status?.success !== undefined ? status : null);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <Bot className="w-6 h-6 text-cyan-300" /> Kết Nối AI Cho Tác Giả
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Cấu hình Gemini API ở máy chủ. API key chỉ quản trị viên thiết lập và không hiển thị ở giao diện người dùng.
        </p>
      </header>

      <section className="admin-card rounded-2xl border border-cyan-400/25 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-white">Trợ lý AI đồng sáng tác truyện</h2>
              <p className="text-xs text-slate-400">Nhà cung cấp: Google Gemini · Model: {status?.model || model}</p>
            </div>
          </div>
          <div className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-2 ${
            lastTest?.success
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
              : status?.configured
                ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                : 'bg-slate-500/10 border-white/10 text-slate-300'
          }`}>
            {lastTest?.success ? <CheckCircle2 className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
            {lastTest?.success ? 'Kết nối thành công' : status?.configured ? 'Đã cấu hình · cần kiểm tra' : 'Chưa kết nối'}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-950/60 border border-white/5 p-4">
            <div className="text-[11px] uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
              <Clock3 className="w-3.5 h-3.5" /> Lần kiểm tra gần nhất
            </div>
            <div className="mt-1 text-sm font-bold text-white">
              {loading ? 'Đang tải...' : formatCheckedAt(lastTest?.checkedAt)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/60 border border-white/5 p-4">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">Thời gian phản hồi</div>
            <div className="mt-1 text-sm font-bold text-white">
              {lastTest?.durationMs != null ? `${(lastTest.durationMs / 1000).toFixed(2)} giây` : 'Chưa có dữ liệu'}
            </div>
          </div>
        </div>

        {lastTest?.message && (
          <div className={`rounded-xl border px-4 py-3 text-xs flex items-start gap-2 ${
            lastTest.success
              ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-200'
              : 'bg-rose-500/10 border-rose-400/25 text-rose-200'
          }`}>
            {lastTest.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
            {lastTest.message}
          </div>
        )}

        <form onSubmit={handleConnect} className="space-y-4 border-t border-white/10 pt-5">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              <KeyRound className="w-3.5 h-3.5 inline mr-1.5" /> Gemini API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={status?.configured ? 'Đã có key trên máy chủ — để trống để giữ nguyên' : 'Dán đầy đủ Gemini API key (AIza... hoặc AQ....)'}
              autoComplete="new-password"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/10 focus:border-cyan-400 outline-none text-sm text-white"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Hỗ trợ key bắt đầu bằng AIza hoặc AQ. Key được lưu phía máy chủ, không trả về trình duyệt.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Gemini Model</label>
            <input
              type="text"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              placeholder="gemini-2.5-flash"
              className="w-full sm:max-w-sm px-4 py-3 rounded-xl bg-slate-950 border border-white/10 focus:border-cyan-400 outline-none text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || (!apiKey.trim() && !status?.configured)}
              className="px-5 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {busy ? 'Đang kết nối...' : apiKey.trim() ? 'Lưu & Kiểm Tra Kết Nối' : 'Kiểm Tra Kết Nối'}
            </button>
            {status?.configured && (
              <button
                type="button"
                onClick={testConfiguredConnection}
                disabled={busy}
                className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} /> Kiểm tra lại
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
