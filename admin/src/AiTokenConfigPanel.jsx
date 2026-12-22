import React, { useCallback, useEffect, useState } from 'react';
import { Coins, Plus, Save, Trash2 } from 'lucide-react';
import { adminFetch } from './api';

const ACTION_LABELS = {
  chat: 'Chat khi đã chọn truyện',
  story_chat: 'Chat khởi tạo ý tưởng',
  continue_plot: 'Viết tiếp cốt truyện',
  continue_dialogue: 'Viết tiếp lời thoại',
  expand_detail: 'Mở rộng chi tiết',
  polish_style: 'Chau chuốt văn phong',
  comic_script: 'Kịch bản truyện tranh',
  story_setup: 'Tổng hợp và tạo tác phẩm'
};

const EMPTY_PACKAGE = { id: '', name: '', kind: 'topup', tokens: 100, dailyLimit: 100, price: 0, active: false };

export default function AiTokenConfigPanel({ notify }) {
  const [config, setConfig] = useState({ costs: {}, packages: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminFetch('/api/admin/ai-token-config');
      setConfig({ costs: result.costs || {}, packages: result.packages || [] });
    } catch (error) {
      notify(error.message, true);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const updatePackage = (index, changes) => {
    setConfig((current) => ({
      ...current,
      packages: current.packages.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item)
    }));
  };

  const addPackage = () => {
    const id = `ai_tokens_${Date.now()}`;
    setConfig((current) => ({
      ...current,
      packages: [...current.packages, { ...EMPTY_PACKAGE, id, name: 'Gói Token Mới' }]
    }));
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const result = await adminFetch('/api/admin/ai-token-config', {
        method: 'PUT',
        body: JSON.stringify(config)
      });
      setConfig({ costs: result.costs, packages: result.packages });
      notify('Đã lưu giá token và các gói AI.');
    } catch (error) {
      notify(error.message, true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-slate-400">Đang tải cấu hình Token AI...</p>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Coins className="w-6 h-6 text-amber-300" /> Quản Lý Token AI
          </h1>
          <p className="mt-1 text-sm text-slate-400">Thiết lập chi phí thao tác và giá bán gói. Gói chỉ hiển thị người dùng khi được bật và có giá lớn hơn 0.</p>
        </div>
        <button onClick={saveConfig} disabled={saving} className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-2 disabled:opacity-50">
          <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
        </button>
      </header>

      <section className="admin-card rounded-2xl border border-white/10 p-5 space-y-4">
        <div>
          <h2 className="font-extrabold text-white">Chi phí từng thao tác (1–10 token)</h2>
          <p className="text-xs text-slate-400 mt-1">Máy chủ tự áp dụng mức giá; giá gửi từ trình duyệt không được tin cậy.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(ACTION_LABELS).map(([mode, label]) => (
            <label key={mode} className="rounded-xl bg-slate-950/50 border border-white/10 p-3 space-y-2">
              <span className="block text-xs text-slate-300">{label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={config.costs[mode] ?? 1}
                  onChange={(event) => setConfig((current) => ({
                    ...current,
                    costs: { ...current.costs, [mode]: Number(event.target.value) }
                  }))}
                  className="w-20 rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
                <span className="text-xs text-slate-500">token/lần</span>
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="admin-card rounded-2xl border border-white/10 p-5 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="font-extrabold text-white">Các gói token</h2>
            <p className="text-xs text-slate-400 mt-1">Gói tháng hết hạn cuối tháng, cấp theo ngày và không tự gia hạn.</p>
          </div>
          <button onClick={addPackage} className="px-3 py-2 rounded-lg bg-cyan-500/15 text-cyan-200 text-xs font-bold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Thêm gói
          </button>
        </div>
        <div className="space-y-3">
          {config.packages.map((item, index) => (
            <div key={item.id} className="grid md:grid-cols-12 gap-2 rounded-xl border border-white/10 bg-slate-950/40 p-3 items-end">
              <label className="md:col-span-3 space-y-1">
                <span className="text-[11px] text-slate-400">Tên gói</span>
                <input value={item.name} onChange={(event) => updatePackage(index, { name: event.target.value })} className="w-full rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white" />
              </label>
              <label className="md:col-span-2 space-y-1">
                <span className="text-[11px] text-slate-400">Loại gói</span>
                <select value={item.kind} onChange={(event) => updatePackage(index, { kind: event.target.value, ...(event.target.value === 'monthly' ? { dailyLimit: 100 } : {}) })} className="w-full rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white">
                  <option value="topup">Nạp lẻ</option>
                  <option value="monthly">Theo tháng</option>
                </select>
              </label>
              <label className="md:col-span-2 space-y-1">
                <span className="text-[11px] text-slate-400">Số token</span>
                <input type="number" min="1" value={item.tokens} onChange={(event) => updatePackage(index, { tokens: Number(event.target.value) })} className="w-full rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white" />
              </label>
              {item.kind === 'monthly' && (
                <label className="md:col-span-1 space-y-1">
                  <span className="text-[11px] text-slate-400">/ngày</span>
                  <input type="number" min="1" max={item.tokens} value={item.dailyLimit} onChange={(event) => updatePackage(index, { dailyLimit: Number(event.target.value) })} className="w-full rounded-lg bg-slate-900 border border-white/10 px-2 py-2 text-xs text-white" />
                </label>
              )}
              <label className={`${item.kind === 'monthly' ? 'md:col-span-2' : 'md:col-span-3'} space-y-1`}>
                <span className="text-[11px] text-slate-400">Giá (đ)</span>
                <input type="number" min="0" value={item.price} onChange={(event) => updatePackage(index, { price: Number(event.target.value) })} className="w-full rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white" />
              </label>
              <label className="md:col-span-1 flex items-center gap-2 text-[11px] text-slate-300 pb-2">
                <input type="checkbox" checked={Boolean(item.active)} onChange={(event) => updatePackage(index, { active: event.target.checked })} />
                Bật
              </label>
              <button onClick={() => setConfig((current) => ({ ...current, packages: current.packages.filter((_, itemIndex) => itemIndex !== index) }))} title="Xóa gói" className="md:col-span-1 p-2 rounded-lg text-rose-300 hover:bg-rose-500/10">
                <Trash2 className="w-4 h-4 mx-auto" />
              </button>
              <p className="md:col-span-12 text-[10px] text-slate-500">Mã gói: {item.id}</p>
            </div>
          ))}
          {!config.packages.length && <p className="text-sm text-slate-500">Chưa có gói token nào.</p>}
        </div>
      </section>
    </div>
  );
}
