import React, { useState } from 'react';
import { Brain, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

export default function WisdomTrialGame() {
  const { user, setUser, showToast, setAuthModalOpen } = useApp();
  const [trial, setTrial] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const completedToday = user?.lastWisdomTrialAt === new Date().toISOString().slice(0, 10);

  const startTrial = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setBusy(true);
    setResult(null);
    try {
      const response = await apiFetch('/api/game/wisdom-trial/start', { method: 'POST' });
      setTrial(response);
      setAnswers(Array(response.questions.length).fill(null));
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const submitTrial = async () => {
    if (!trial || answers.some((answer) => answer === null)) {
      showToast('Hãy chọn đáp án cho tất cả câu hỏi trước khi nộp bài.', 'error');
      return;
    }

    setBusy(true);
    try {
      const response = await apiFetch('/api/game/wisdom-trial/submit', {
        method: 'POST',
        body: JSON.stringify({ trialId: trial.trialId, answers })
      });
      setUser(response.user);
      setResult(response);
      setTrial(null);
      showToast(response.message);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="hh-surface rounded-2xl p-5 sm:p-8 border border-violet-500/25 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <Brain className="w-6 h-6 text-violet-300" />
            Khảo nghiệm Đạo Tâm
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            Trả lời 5 câu hỏi về hành trình tu luyện. Đáp án được xáo trộn mỗi lượt;
            điểm số và Tu Vi nhận được do máy chủ xác minh. Mỗi ngày có một lượt nhận thưởng.
          </p>
        </div>
        {!trial && !result && (
          <button
            type="button"
            onClick={startTrial}
            disabled={busy || completedToday}
            className="px-5 py-3 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 text-sm font-black shrink-0"
          >
            {completedToday ? 'Đã khảo nghiệm hôm nay' : busy ? 'Đang mở bí cảnh...' : 'Bắt đầu khảo nghiệm'}
          </button>
        )}
      </div>

      {trial && (
        <div className="space-y-4">
          {trial.questions.map((item, questionIndex) => (
            <fieldset key={`${trial.trialId}-${questionIndex}`} className="rounded-xl bg-slate-950/60 border border-white/10 p-4">
              <legend className="px-1 text-sm font-bold text-white">
                {questionIndex + 1}. {item.question}
              </legend>
              <div className="grid sm:grid-cols-2 gap-2 mt-2">
                {item.options.map((option, optionIndex) => {
                  const selected = answers[questionIndex] === optionIndex;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setAnswers((previous) => previous.map((answer, idx) => (
                        idx === questionIndex ? optionIndex : answer
                      )))}
                      aria-pressed={selected}
                      className={`text-left px-3 py-2.5 rounded-lg border text-xs transition ${
                        selected
                          ? 'bg-violet-500/20 border-violet-400 text-violet-100'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-violet-400/50'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400">Lượt làm bài có hiệu lực trong 10 phút.</span>
            <button
              type="button"
              onClick={submitTrial}
              disabled={busy}
              className="px-5 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-sm font-black"
            >
              {busy ? 'Đang chấm bài...' : 'Nộp bài khảo nghiệm'}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="rounded-2xl bg-slate-950/70 border border-violet-400/30 p-6 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-300 mx-auto" />
          <p className="text-lg font-black text-white">
            Đúng {result.correctCount}/{result.totalQuestions} câu
          </p>
          <p className="text-sm text-violet-200">
            <Sparkles className="w-4 h-4 inline mr-1" />
            Nhận +{result.rewards.exp.toLocaleString('vi-VN')} Tu Vi
          </p>
          <p className="text-xs text-slate-400">Đạo hữu có thể tiếp tục khảo nghiệm sau khi ngày mới bắt đầu.</p>
        </div>
      )}

      {!trial && !result && completedToday && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/20 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="w-4 h-4 inline mr-2" />
          Bạn đã hoàn thành lượt hôm nay. Tu Vi đã được cộng vào tài khoản.
        </div>
      )}

      {result && (
        <button
          type="button"
          onClick={() => setResult(null)}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1 mx-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Ẩn kết quả
        </button>
      )}
    </section>
  );
}
