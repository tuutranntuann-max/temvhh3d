import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  PenTool,
  Plus,
  BookOpen,
  Image as ImageIcon,
  Sparkles,
  Send,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Minus,
  Undo2,
  Redo2,
  Upload,
  Trash2,
  Eye,
  Crown,
  Bot,
  MessageSquarePlus,
  Wand2,
  Copy,
  Check,
  ArrowUp,
  ArrowDown,
  Save,
  Library,
  Type,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../api';

const SYMBOL_LIBRARY = [
  { label: '— Gạch đầu dòng thoại', insertHtml: '<p>— </p>', desc: 'Thêm dấu gạch thoại ở dòng dưới' },
  { label: '— “Lời thoại kép”', insertHtml: '<p>— “...”</p>', desc: 'Gạch đầu dòng kèm ngoặc kép' },
  { label: '「 Thoại nội tâm 」', insertHtml: '<span>「...」</span>', desc: 'Suy nghĩ / truyền âm' },
  { label: '【 Hệ Thống Thông Báo 】', insertHtml: '<p><b>【 Đinh! Hệ Thống: ... 】</b></p>', desc: 'Khung thông báo hệ thống' },
  { label: '❖ Phân cảnh sao', insertHtml: '<p style="text-align:center;color:#fbbf24;">❖ ────────── ✦ ────────── ❖</p><p><br></p>', desc: 'Ngắt chuyển cảnh đẹp' },
  { label: '═══ Gạch dưới phân đoạn ═══', insertHtml: '<hr style="border:none;border-top:1px dashed #fbbf24;margin:16px 0;" /><p><br></p>', desc: 'Đường gạch ngang dưới đoạn' },
  { label: '• Gạch liệt kê', insertHtml: '<p>• </p>', desc: 'Gạch đầu dòng chấm tròn' },
  { label: '⚡ Cảnh Giới Đột Phá', insertHtml: '<p><b>⚡ 【 CẢNH GIỚI ĐỘT PHÁ: ... 】 ⚡</b></p>', desc: 'Nhấn mạnh thăng cấp' }
];

const PHRASE_TEMPLATES = [
  {
    category: '⚔️ Xuất Chiêu & Chiến Đấu',
    title: 'Kiếm Khí Tung Hoành',
    html: '<p>Trường kiếm trong tay khẽ ngân lên một tiếng trong trẻo như rồng ngâm cửu thiên. Ngay khoảnh khắc mũi kiếm vạch ngang hư không, hàng vạn đạo kiếm quang sắc lạnh như sương tuyết đồng loạt bùng nổ, cuốn theo cuồng phong gào thét ép thẳng về phía đối diện!</p>'
  },
  {
    category: '⚡ Độ Kiếp & Đột Phá',
    title: 'Cửu Trọng Lôi Kiếp Giáng Lâm',
    html: '<p>Bầu trời trong vắt bỗng chốc tối sầm lại, kiếp vân đen kịt cuồn cuộn tụ hội thành một vòng xoáy khổng lồ trên đỉnh núi. Từng luồng tử lôi to như thân rồng uốn lượn giữa tầng mây, phát ra uy áp hủy thiên diệt địa khiến vạn vật xung quanh đều run rẩy phủ phục.</p>'
  },
  {
    category: '👤 Khí Chất Nhân Vật',
    title: 'Cao Nhân Xuất Hiện',
    html: '<p>Giữa làn sương mù mờ ảo, một bóng người vận trường bào chậm rãi bước tới. Mỗi bước chân đặt xuống tưởng chừng nhẹ tênh không vương chút bụi trần, nhưng lại ẩn chứa đạo vận thâm sâu khó lường, đôi mắt bình lặng như mặt hồ cổ giếng vạn năm không gợn sóng.</p>'
  },
  {
    category: '🏯 Bối Cảnh & Không Gian',
    title: 'Đêm Trăng Tiên Sơn',
    html: '<p>Ánh trăng bạc như sương khói trải dài trên những mái ngói lưu ly cổ kính. Gió đêm lướt qua rừng trúc xào xạc, mang theo hương linh thảo thanh khiết hòa lẫn tiếng chuông đồng ngân vang từ ngôi cổ tự nơi sườn núi xa xăm.</p>'
  },
  {
    category: '💬 Mẫu Hội Thoại Đối Đầu',
    title: 'Đối Thoại Căng Thẳng',
    html: '<p>Không khí giữa đại sảnh lập tức đông cứng lại. Hắn khẽ đặt chén trà xuống bàn, ánh mắt sắc lạnh ngước lên:</p><p>— “Lời này của các hạ, e là hơi quá tự tin rồi chăng?”</p><p>Đối phương khẽ cười nhạt, tiến lên một bước không hề nao núng:</p><p>— “Tự tin hay không, thử qua một chiêu liền rõ!”</p>'
  },
  {
    category: '🔮 Giao Diện Hệ Thống',
    title: 'Bảng Thuộc Tính Ký Chủ',
    html: '<p style="color:#38bdf8;"><b>【 Đinh! Chúc mừng Ký Chủ hoàn thành nhiệm vụ ẩn! 】</b></p><p>• Cảnh giới hiện tại: Trúc Cơ Kỳ Đỉnh Phong<br>• Công pháp: Thái Hư Kiếm Điển (Tầng 3)<br>• Phần thưởng: +5.000 Điểm Kinh Nghiệm, 1x Phá Cảnh Đan!</p>'
  }
];

const CHARACTER_TONES = [
  'Trầm ổn',
  'Lạnh lùng',
  'Bá đạo',
  'Dịu dàng',
  'Phẫn nộ',
  'Hài hước'
];

const FONT_FAMILIES = [
  { label: 'Chữ Sách', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Hiện Đại', value: 'Inter, system-ui, sans-serif' },
  { label: 'Cổ Phong', value: '"Palatino Linotype", "Book Antiqua", Palatino, serif' }
];

const TEXT_COLORS = [
  { label: 'Mặc định', color: '#e5e7eb' },
  { label: 'Vàng Kim', color: '#fbbf24' },
  { label: 'Xanh Ngọc', color: '#34d399' },
  { label: 'Lam Linh', color: '#38bdf8' },
  { label: 'Đỏ Huyết', color: '#fb7185' },
  { label: 'Tím Huyền', color: '#c084fc' }
];

export default function AuthorStudioPage() {
  const { user, setUser, refreshContent, showToast, setAuthModalOpen } = useApp();
  const [searchParams] = useSearchParams();
  const initialStoryParam = searchParams.get('storyId') || '';

  const [myStories, setMyStories] = useState([]);
  const [selectedStory, setSelectedStory] = useState(null);
  const [loadingStories, setLoadingStories] = useState(false);

  // Create new story modal/panel
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newStoryForm, setNewStoryForm] = useState({
    type: 'novel',
    title: '',
    penName: '',
    cover: '',
    genres: 'Tiên Hiệp, Huyền Huyễn',
    description: ''
  });
  const [creatingStory, setCreatingStory] = useState(false);

  // Chapter Editor State
  const [editingChapterId, setEditingChapterId] = useState('');
  const [chapterNumber, setChapterNumber] = useState(1);
  const [chapterTitle, setChapterTitle] = useState('');
  const [isVipEarly, setIsVipEarly] = useState(false);
  const [earlyHours, setEarlyHours] = useState(48);
  const [publishing, setPublishing] = useState(false);

  // Rich Word Editor Controls
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);
  const [editorFontSize, setEditorFontSize] = useState(18);
  const [editorFontFamily, setEditorFontFamily] = useState(FONT_FAMILIES[0].value);
  const [paperTheme, setPaperTheme] = useState('dark'); // 'dark' | 'word_light' | 'parchment'
  const [autoDialogueDash, setAutoDialogueDash] = useState(true);
  const [wordStats, setWordStats] = useState({ words: 0, chars: 0 });
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [libraryTab, setLibraryTab] = useState('symbols'); // 'symbols' | 'dialogue_ai' | 'templates'

  // Comic Pages State (for Truyện Tranh authors)
  const [comicPages, setComicPages] = useState([]);
  const [newPageUrlInput, setNewPageUrlInput] = useState('');
  const [comicImportUrl, setComicImportUrl] = useState('');
  const [comicImporting, setComicImporting] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Character Dialogue Auto-Writer & AI Co-Writer Chat
  const [charName, setCharName] = useState('');
  const [charTone, setCharTone] = useState('Trầm ổn');
  const [dialogueHint, setDialogueHint] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [creatingFromChat, setCreatingFromChat] = useState(false);
  const [pendingAiInsert, setPendingAiInsert] = useState('');
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [aiCosts, setAiCosts] = useState({});
  const [aiMessages, setAiMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      reply:
        'Chào bạn! Mình là người đồng sáng tác AI của TEMV. Không cần điền form hay chọn mẫu có sẵn — cứ kể ý tưởng, nhân vật hoặc điều bạn đang phân vân. Mình sẽ cùng bạn trò chuyện, hỏi thêm khi cần và chỉ viết thành truyện khi bạn muốn. Bạn là người quyết định hướng đi của tác phẩm.',
      insertableText: ''
    }
  ]);

  useEffect(() => {
    apiFetch('/api/ai-tokens/packages')
      .then((result) => setAiCosts(result.costs || {}))
      .catch((error) => showToast(error.message, 'error'));
  }, [showToast]);

  const loadMyStories = async (preferredId = '') => {
    if (!user) return;
    setLoadingStories(true);
    try {
      const res = await apiFetch('/api/author/my-stories');
      const list = res.stories || [];
      setMyStories(list);

      const target =
        list.find((s) => s.id === (preferredId || initialStoryParam || selectedStory?.id)) ||
        list[0] ||
        null;
      setSelectedStory(target);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingStories(false);
    }
  };

  useEffect(() => {
    if (user) {
      setNewStoryForm((prev) => ({
        ...prev,
        penName: prev.penName || user.displayName || user.username
      }));
      loadMyStories(initialStoryParam);
    }
  }, [user?.id]);

  // Initialize chapter editor when switching stories
  useEffect(() => {
    if (!selectedStory) return;
    const chaps = selectedStory.chapters || [];
    const nextNum = chaps.reduce((m, c) => Math.max(m, c.number || 0), 0) + 1;
    startNewChapterDraft(selectedStory, nextNum);
  }, [selectedStory?.id]);

  useEffect(() => {
    if (!selectedStory || !pendingAiInsert || !editorRef.current) return undefined;
    const timer = setTimeout(() => {
      insertPlainTextAsParagraphs(pendingAiInsert);
      setPendingAiInsert('');
    }, 40);
    return () => clearTimeout(timer);
  }, [selectedStory?.id, pendingAiInsert]);

  const updateWordCountFromEditor = () => {
    if (!editorRef.current) return;
    const text = (editorRef.current.innerText || '').trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    setWordStats({ words, chars: text.length });
    if (selectedStory && !editingChapterId) {
      localStorage.setItem(`temv_draft_${selectedStory.id}`, editorRef.current.innerHTML);
    }
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const getSelectedText = () => {
    const sel = window.getSelection();
    if (sel && editorRef.current?.contains(sel.anchorNode)) {
      return sel.toString().trim();
    }
    return '';
  };

  const startNewChapterDraft = (storyObj = selectedStory, nextNum = 1) => {
    setEditingChapterId('');
    setChapterNumber(nextNum);
    setChapterTitle(`${storyObj?.type === 'comic' ? 'Chap' : 'Chương'} ${nextNum}: `);
    setIsVipEarly(false);
    setComicPages([]);
    const savedDraft = storyObj ? localStorage.getItem(`temv_draft_${storyObj.id}`) : '';
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = savedDraft || '<p>— </p>';
        updateWordCountFromEditor();
      }
    }, 30);
  };

  const loadChapterForEdit = (chap) => {
    setEditingChapterId(chap.id);
    setChapterNumber(chap.number || 1);
    setChapterTitle(chap.title || '');
    setIsVipEarly(Boolean(chap.isVipEarly));
    setComicPages(
      (chap.pages || []).map((p) =>
        typeof p === 'string' ? { imageUrl: p, caption: '' } : { imageUrl: p.imageUrl, caption: p.caption || '' }
      )
    );
    setTimeout(() => {
      if (editorRef.current) {
        if (chap.contentHtml) {
          editorRef.current.innerHTML = chap.contentHtml;
        } else {
          const escaped = String(chap.content || '')
            .split(/\n+/)
            .filter(Boolean)
            .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
            .join('');
          editorRef.current.innerHTML = escaped || '<p><br></p>';
        }
        updateWordCountFromEditor();
      }
    }, 30);
  };

  // Word-style rich formatting command
  const execWordCmd = (cmd, value = null) => {
    restoreSelection();
    document.execCommand(cmd, false, value);
    saveSelection();
    updateWordCountFromEditor();
  };

  const insertHtmlAtCursor = (htmlSnippet) => {
    if (!editorRef.current) return;
    restoreSelection();
    const inserted = document.execCommand('insertHTML', false, htmlSnippet);
    if (!inserted) {
      editorRef.current.innerHTML += htmlSnippet;
    }
    saveSelection();
    updateWordCountFromEditor();
  };

  const insertPlainTextAsParagraphs = (text) => {
    if (!text) return;
    if (selectedStory?.type === 'comic') {
      // If comic mode, copy into clipboard & notify or add caption to last page
      navigator.clipboard?.writeText(text).catch(() => {});
      showToast('Đã sao chép kịch bản khung tranh vào bộ nhớ tạm!');
      return;
    }
    const html = String(text)
      .split(/\n{2,}|\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
      .join('');
    insertHtmlAtCursor(html + '<p><br></p>');
    showToast('Đã chèn đoạn văn vào trang viết!');
  };

  // Change font size on selection (or base editor size if nothing highlighted)
  const adjustFontSize = (delta) => {
    const nextSize = Math.min(32, Math.max(14, editorFontSize + delta));
    setEditorFontSize(nextSize);
    const selected = getSelectedText();
    if (selected) {
      restoreSelection();
      document.execCommand(
        'insertHTML',
        false,
        `<span style="font-size:${nextSize}px;">${selected.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`
      );
      saveSelection();
      updateWordCountFromEditor();
    }
  };

  // Auto-insert dialogue dash "— " on Enter when enabled & current line starts with "—"
  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertHtmlAtCursor('&emsp;&emsp;');
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && autoDialogueDash) {
      const sel = window.getSelection();
      const lineText = sel?.anchorNode?.textContent || '';
      if (/^\s*—\s*\S+/.test(lineText)) {
        e.preventDefault();
        insertHtmlAtCursor('<p>— </p>');
      }
    }
  };

  const handleUploadSingleCover = async (file) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/upload', { method: 'POST', body: fd });
      setNewStoryForm((prev) => ({ ...prev, cover: res.url }));
      showToast('Đã tải ảnh bìa lên!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAiImportComicChapterUrl = async () => {
    if (!comicImportUrl.trim()) return showToast('Hãy dán link chap truyện tranh cần AI đọc & tải ảnh!', 'error');
    setComicImporting(true);
    try {
      const res = await apiFetch('/api/author/import-comic-chapter', {
        method: 'POST',
        body: JSON.stringify({ sourceUrl: comicImportUrl.trim() })
      });
      setComicPages((prev) => [...prev, ...(res.pages || [])]);
      setComicImportUrl('');
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setComicImporting(false);
    }
  };

  const handleUploadComicFiles = async (files) => {
    if (!files || !files.length) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const res = await apiFetch('/api/upload-multiple', { method: 'POST', body: fd });
      const added = (res.urls || []).map((u) => ({ imageUrl: u, caption: '' }));
      setComicPages((prev) => [...prev, ...added]);
      showToast(`Đã thêm ${added.length} trang tranh!`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreateAuthorStory = async (e) => {
    e.preventDefault();
    if (!newStoryForm.title.trim()) return showToast('Vui lòng nhập tên bộ truyện!', 'error');
    setCreatingStory(true);
    try {
      const res = await apiFetch('/api/author/stories', {
        method: 'POST',
        body: JSON.stringify(newStoryForm)
      });
      if (res.user) setUser(res.user);
      showToast(res.message);
      setShowCreateForm(false);
      setNewStoryForm({
        type: 'novel',
        title: '',
        penName: user?.displayName || '',
        cover: '',
        genres: 'Tiên Hiệp, Huyền Huyễn',
        description: ''
      });
      await refreshContent();
      await loadMyStories(res.story.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreatingStory(false);
    }
  };

  const handleCreateStoryFromChat = async (insertText = '') => {
    if (!aiMessages.some((message) => message.role === 'user')) {
      return showToast('Hãy trò chuyện với AI và chia sẻ ý tưởng trước khi tạo tác phẩm.', 'error');
    }

    setCreatingFromChat(true);
    try {
      const setup = await apiFetch('/api/author/ai-assist', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'story_setup',
          chatHistory: aiMessages.slice(-20).map((message) => ({
            role: message.role,
            text: (message.insertableText
              ? `${message.reply}\n${message.insertableText}`
              : message.reply).slice(-1800)
          }))
        })
      });
      if (setup.user) setUser(setup.user);

      const storyInfo = setup.story;
      if (!storyInfo?.title || !storyInfo?.description) {
        throw new Error('AI chưa thể tổng hợp ý tưởng thành thông tin tác phẩm. Hãy trò chuyện thêm rồi thử lại.');
      }

      const created = await apiFetch('/api/author/stories', {
        method: 'POST',
        body: JSON.stringify({
          type: storyInfo.type === 'comic' ? 'comic' : 'novel',
          title: storyInfo.title,
          penName: user?.displayName || user?.username || '',
          genres: Array.isArray(storyInfo.genres) ? storyInfo.genres : [],
          description: storyInfo.description
        })
      });

      if (created.user) setUser(created.user);
      if (insertText) setPendingAiInsert(insertText);
      setShowCreateForm(false);
      showToast(`Đã tạo tác phẩm "${created.story.title}" từ cuộc trò chuyện với AI.`);
      await refreshContent();
      await loadMyStories(created.story.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreatingFromChat(false);
    }
  };

  const handleDeleteStory = async (storyId) => {
    if (!window.confirm('Bạn có chắc muốn xóa tác phẩm này khỏi hệ thống?')) return;
    try {
      await apiFetch(`/api/author/stories/${storyId}`, { method: 'DELETE' });
      showToast('Đã xóa tác phẩm.');
      await refreshContent();
      await loadMyStories();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePublishChapter = async (e) => {
    e.preventDefault();
    if (!selectedStory) return showToast('Hãy tạo hoặc chọn 1 bộ truyện trước!', 'error');

    const isComic = selectedStory.type === 'comic';
    const contentHtml = isComic ? '' : editorRef.current?.innerHTML || '';
    const plainContent = isComic ? '' : editorRef.current?.innerText || '';

    setPublishing(true);
    try {
      const res = await apiFetch(`/api/author/stories/${selectedStory.id}/chapters`, {
        method: 'POST',
        body: JSON.stringify({
          chapterId: editingChapterId,
          number: Number(chapterNumber) || 1,
          title: chapterTitle,
          contentHtml,
          content: plainContent,
          pages: comicPages,
          isVipEarly,
          earlyHours: Number(earlyHours) || 48
        })
      });
      if (res.user) setUser(res.user);
      if (!editingChapterId) {
        localStorage.removeItem(`temv_draft_${selectedStory.id}`);
      }
      showToast(res.message);
      await refreshContent();

      // Reload author stories and advance to next chapter
      const updatedStory = res.story;
      setMyStories((prev) => prev.map((s) => (s.id === updatedStory.id ? updatedStory : s)));
      setSelectedStory(updatedStory);
      if (!editingChapterId) {
        const nextNum = (updatedStory.chapters || []).reduce((m, c) => Math.max(m, c.number || 0), 0) + 1;
        startNewChapterDraft(updatedStory, nextNum);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const callAiAssistant = async ({ mode = 'chat', promptText = '', autoInsert = false }) => {
    setAiBusy(true);
    const currentHtml = editorRef.current?.innerHTML || '';
    const selectedText = getSelectedText();
    const requestMode = selectedStory ? mode : 'story_chat';

    if (promptText) {
      setAiMessages((prev) => [
        ...prev,
        { id: `u_${Date.now()}`, role: 'user', reply: promptText, insertableText: '' }
      ]);
    }

    try {
      const res = await apiFetch('/api/author/ai-assist', {
        method: 'POST',
        body: JSON.stringify({
          mode: requestMode,
          storyTitle: selectedStory?.title || newStoryForm.title || 'Truyện Sáng Tác',
          storyType: selectedStory?.type || 'novel',
          genres: selectedStory?.genres || ['Tiên Hiệp'],
          characterName: charName,
          characterTone: charTone,
          currentContent: currentHtml,
          selectedText,
          userPrompt: promptText,
          chatHistory: aiMessages.slice(-12).map((m) => ({
            role: m.role,
            text: (m.insertableText ? `${m.reply}\n${m.insertableText}` : m.reply).slice(-1800)
          }))
        })
      });
      if (res.user) setUser(res.user);

      const aiMsg = {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        reply: res.reply || 'Mình đã viết xong đoạn gợi ý cho bạn:',
        insertableText: res.insertableText || ''
      };
      setAiMessages((prev) => [...prev, aiMsg]);

      if (autoInsert && res.insertableText) {
        insertPlainTextAsParagraphs(res.insertableText);
      }
    } catch (err) {
      if (err.data?.aiTokenBalance) {
        setUser((current) => current ? { ...current, aiTokenBalance: err.data.aiTokenBalance } : current);
      }
      showToast(err.message, 'error');
    } finally {
      setAiBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="hh-surface rounded-3xl p-10 text-center max-w-xl mx-auto my-12 space-y-4 border border-amber-500/30">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mx-auto">
          <PenTool className="w-8 h-8 text-amber-400" />
        </div>
        <h1 className="text-2xl font-black text-white">Studio Viết Truyện & Đồng Sáng Tác AI</h1>
        <p className="text-sm text-gray-400 leading-relaxed">
          Đăng nhập hoặc tạo tài khoản miễn phí để tự sáng tác <strong className="text-amber-300">Truyện Chữ</strong> và{' '}
          <strong className="text-fuchsia-300">Truyện Tranh</strong>, sử dụng trình soạn thảo như Word kèm Trợ Lý AI viết tiếp lời thoại nhân vật & xuất bản ngay lên giao diện Truyện!
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#111216] font-black text-sm cursor-pointer shadow-lg"
        >
          Đăng Nhập / Tạo Tài Khoản Tác Giả Ngay
        </button>
      </div>
    );
  }

  const isComicStory = selectedStory?.type === 'comic';
  const paperClasses =
    paperTheme === 'word_light'
      ? 'bg-white text-slate-900 border-slate-300'
      : paperTheme === 'parchment'
      ? 'bg-[#f5ecd8] text-[#2a2118] border-[#d8c7a3]'
      : 'bg-[#12141c] text-gray-100 border-[#282d3e]';

  return (
    <div className="space-y-6 pb-24">
      {/* ==================== TOP AUTHOR HEADER ==================== */}
      <div className="hh-surface rounded-2xl p-5 border border-amber-500/25 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400/25 to-fuchsia-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
            <PenTool className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-white">
                ✍️ Viết Truyện & AI Đồng Sáng Tác
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-extrabold">
                Tác giả: {user.displayName}
              </span>
              <Link to="/ai-tokens" className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-200 text-[11px] font-extrabold">
                Token dùng được: {user.aiTokenBalance?.totalAvailable ?? 0}
              </Link>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Bắt đầu bằng trò chuyện trực tiếp với AI • Phát triển ý tưởng tự do • Tự chọn nội dung, nhân vật và hướng đi câu chuyện
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#111216] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            {selectedStory ? 'Tạo Bộ Truyện Mới' : 'Tạo Truyện Bằng Form'}
          </button>
          {selectedStory && (
            <Link
              to={`/stories/${selectedStory.id}`}
              className="px-4 py-2.5 rounded-xl bg-[#1d2130] hover:bg-[#262b3d] border border-white/10 text-xs font-extrabold text-cyan-300 flex items-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              Xem Trên Giao Diện Truyện
            </Link>
          )}
        </div>
      </div>

      {/* ==================== CREATE NEW STORY PANEL ==================== */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateAuthorStory}
          className="hh-surface rounded-2xl p-6 border border-emerald-400/30 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-emerald-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Tạo tác phẩm thủ công (tùy chọn)
            </h2>
            {myStories.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="text-xs font-bold text-gray-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-md">
            <button
              type="button"
              onClick={() => setNewStoryForm((p) => ({ ...p, type: 'novel' }))}
              className={`py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border cursor-pointer ${
                newStoryForm.type === 'novel'
                  ? 'bg-amber-500 text-[#111216] border-amber-300'
                  : 'bg-[#151822] text-gray-300 border-white/10'
              }`}
            >
              <BookOpen className="w-4 h-4" /> 📖 Viết Truyện Chữ
            </button>
            <button
              type="button"
              onClick={() => setNewStoryForm((p) => ({ ...p, type: 'comic' }))}
              className={`py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border cursor-pointer ${
                newStoryForm.type === 'comic'
                  ? 'bg-fuchsia-500 text-white border-fuchsia-300'
                  : 'bg-[#151822] text-gray-300 border-white/10'
              }`}
            >
              <ImageIcon className="w-4 h-4" /> 🎨 Đăng Truyện Tranh
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newStoryForm.title}
              onChange={(e) => setNewStoryForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Tên tác phẩm (VD: Vạn Cổ Kiếm Tôn...)"
              className="px-4 py-2.5 rounded-xl bg-[#13151e] border border-white/10 text-xs sm:text-sm text-white outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={newStoryForm.penName}
              onChange={(e) => setNewStoryForm((p) => ({ ...p, penName: e.target.value }))}
              placeholder="Bút danh tác giả"
              className="px-4 py-2.5 rounded-xl bg-[#13151e] border border-white/10 text-xs sm:text-sm text-white outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={newStoryForm.genres}
              onChange={(e) => setNewStoryForm((p) => ({ ...p, genres: e.target.value }))}
              placeholder="Thể loại (phân cách dấu phẩy)"
              className="px-4 py-2.5 rounded-xl bg-[#13151e] border border-white/10 text-xs sm:text-sm text-white outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input
              type="text"
              value={newStoryForm.cover}
              onChange={(e) => setNewStoryForm((p) => ({ ...p, cover: e.target.value }))}
              placeholder="Link ảnh bìa (hoặc bấm Tải Ảnh Bìa bên phải, để trống sẽ dùng bìa mặc định)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#13151e] border border-white/10 text-xs text-white outline-none"
            />
            <label className="px-4 py-2.5 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              {uploadingMedia ? 'Đang tải...' : 'Tải Ảnh Bìa'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadSingleCover(e.target.files?.[0])}
              />
            </label>
          </div>

          <textarea
            rows={3}
            value={newStoryForm.description}
            onChange={(e) => setNewStoryForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Giới thiệu / Văn án tóm tắt cốt truyện hấp dẫn..."
            className="w-full px-4 py-2.5 rounded-xl bg-[#13151e] border border-white/10 text-xs sm:text-sm text-white outline-none"
          />

          <button
            type="submit"
            disabled={creatingStory}
            className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer disabled:opacity-50"
          >
            {creatingStory ? 'Đang khởi tạo...' : '🚀 Tạo Tác Phẩm & Đưa Lên Giao Diện Truyện (+100 Tu Vi)'}
          </button>
        </form>
      )}

      {/* ==================== MAIN 12-COLUMN STUDIO WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR (3 COLS): MY STORIES & CHAPTER LIST */}
        <aside className={`${selectedStory ? 'lg:col-span-3' : 'hidden'} space-y-4`}>
          <div className="hh-surface rounded-2xl p-4 border border-white/10 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center justify-between">
              <span>📚 Tác Phẩm Của Tôi ({myStories.length})</span>
              {loadingStories && <span className="text-[10px] text-gray-400">Đang tải...</span>}
            </h3>

            {myStories.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">
                Bạn chưa có bộ truyện nào. Hãy tạo tác phẩm đầu tiên ở khung phía trên!
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {myStories.map((st) => {
                  const active = selectedStory?.id === st.id;
                  return (
                    <div
                      key={st.id}
                      onClick={() => setSelectedStory(st)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${
                        active
                          ? 'bg-amber-500/15 border-amber-400/50'
                          : 'bg-[#141722] border-white/5 hover:bg-[#1c2030]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={st.cover}
                          alt={st.title}
                          className="w-10 h-14 rounded-lg object-cover shrink-0 border border-white/10"
                        />
                        <div className="min-w-0">
                          <span
                            className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-black ${
                              st.type === 'comic'
                                ? 'bg-fuchsia-500/20 text-fuchsia-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {st.type === 'comic' ? '🎨 Tranh' : '📖 Chữ'}
                          </span>
                          <p className="text-xs font-extrabold text-white truncate mt-0.5">{st.title}</p>
                          <p className="text-[10px] text-gray-400">{st.chapters?.length || 0} chương</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteStory(st.id);
                        }}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        title="Xóa tác phẩm"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {selectedStory && (
            <div className="hh-surface rounded-2xl p-4 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-200">
                  📑 Mục Lục Chương ({selectedStory.chapters?.length || 0})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const nextNum =
                      (selectedStory.chapters || []).reduce((m, c) => Math.max(m, c.number || 0), 0) + 1;
                    startNewChapterDraft(selectedStory, nextNum);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-[#111216] text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Chương Mới
                </button>
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {(selectedStory.chapters || []).length === 0 ? (
                  <p className="text-[11px] text-gray-500 py-3 text-center">
                    Chưa có chương nào đã đăng. Hãy viết và bấm Xuất Bản!
                  </p>
                ) : (
                  (selectedStory.chapters || []).map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => loadChapterForEdit(ch)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                        editingChapterId === ch.id
                          ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                          : 'bg-[#141722] text-gray-300 hover:bg-[#1c2030]'
                      }`}
                    >
                      <span className="truncate">{ch.title}</span>
                      <span className="text-[10px] text-gray-500 shrink-0">Sửa</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </aside>

        {/* CENTER WORKSPACE (5 COLS): WORD-STYLE DOCUMENT EDITOR + THƯ VIỆN CHỮ + STICKY BOTTOM TAB */}
        <section className={`${selectedStory ? 'lg:col-span-5' : 'hidden'} space-y-4`}>
          {!selectedStory ? (
            <div className="hh-surface rounded-2xl p-10 text-center text-sm text-gray-400 border border-white/10">
              Hãy tạo một bộ truyện mới ở bên trên để mở bàn viết Word & AI!
            </div>
          ) : (
            <form onSubmit={handlePublishChapter} className="space-y-4">
              {/* Chapter Metadata Bar */}
              <div className="hh-surface rounded-2xl p-4 border border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-300">
                    {editingChapterId ? '✏️ Đang Chỉnh Sửa Chương Đã Đăng' : '✨ Soạn Chương Mới'} — {selectedStory.title}
                  </span>
                  {!isComicStory && (
                    <span className="text-[11px] font-bold text-gray-400">
                      {wordStats.words.toLocaleString('vi-VN')} chữ • {wordStats.chars.toLocaleString('vi-VN')} ký tự
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  <input
                    type="number"
                    min="1"
                    value={chapterNumber}
                    onChange={(e) => setChapterNumber(e.target.value)}
                    placeholder="Số chương"
                    className="px-3 py-2 rounded-xl bg-[#13151e] border border-white/10 text-xs font-bold text-amber-300 outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={chapterTitle}
                    onChange={(e) => setChapterTitle(e.target.value)}
                    placeholder="Tiêu đề chương (VD: Chương 1: Nhất Kiếm Trảm Thiên)"
                    className="col-span-3 px-3.5 py-2 rounded-xl bg-[#13151e] border border-white/10 text-xs sm:text-sm font-bold text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isVipEarly}
                      onChange={(e) => setIsVipEarly(e.target.checked)}
                      className="accent-amber-400 w-4 h-4"
                    />
                    <Crown className="w-3.5 h-3.5" /> Mở Đọc Trước VIP ({earlyHours}h)
                  </label>

                  {!isComicStory && (
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoDialogueDash}
                          onChange={(e) => setAutoDialogueDash(e.target.checked)}
                          className="accent-emerald-400 w-3.5 h-3.5"
                        />
                        Tự thêm gạch “—” khi xuống dòng thoại
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* ==================== THƯ VIỆN CHỮ & TỰ VIẾT TIẾP LỜI THOẠI ==================== */}
              {!isComicStory && (
                <div className="hh-surface rounded-2xl p-4 border border-purple-400/25 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setLibraryOpen((v) => !v)}
                      className="text-xs font-black text-purple-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Library className="w-4 h-4" />
                      Thư Viện Chữ, Gạch Đầu Dòng & Tự Viết Lời Thoại Nhân Vật
                    </button>

                    <div className="flex items-center gap-1">
                      {[
                        { id: 'symbols', label: '— Ký Tự & Gạch Dòng' },
                        { id: 'dialogue_ai', label: '💬 Tự Viết Thoại NV' },
                        { id: 'templates', label: '📜 Mẫu Văn Phong' }
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setLibraryOpen(true);
                            setLibraryTab(t.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                            libraryOpen && libraryTab === t.id
                              ? 'bg-purple-500 text-white'
                              : 'bg-[#171a26] text-gray-300 hover:bg-[#222638]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {libraryOpen && libraryTab === 'symbols' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {SYMBOL_LIBRARY.map((sym) => (
                        <button
                          key={sym.label}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertHtmlAtCursor(sym.insertHtml)}
                          className="p-2 rounded-xl bg-[#151824] hover:bg-[#202538] border border-white/10 text-left transition cursor-pointer"
                        >
                          <div className="text-[11px] font-extrabold text-amber-300 truncate">{sym.label}</div>
                          <div className="text-[10px] text-gray-400 truncate mt-0.5">{sym.desc}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {libraryOpen && libraryTab === 'dialogue_ai' && (
                    <div className="p-3 rounded-xl bg-[#141724] border border-purple-400/20 space-y-2.5">
                      <p className="text-[11px] text-gray-300">
                        Nhập tên nhân vật & thần thái — AI sẽ <strong className="text-amber-300">tự động thêm gạch đầu dòng “—” và viết tiếp lời thoại nhân vật</strong> khớp với đoạn truyện bạn đang viết:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={charName}
                          onChange={(e) => setCharName(e.target.value)}
                          placeholder="Tên nhân vật (VD: Hàn Lập, Vân Vận...)"
                          className="px-3 py-2 rounded-lg bg-[#0f1119] border border-white/10 text-xs text-white outline-none"
                        />
                        <select
                          value={charTone}
                          onChange={(e) => setCharTone(e.target.value)}
                          className="px-3 py-2 rounded-lg bg-[#0f1119] border border-white/10 text-xs font-bold text-amber-300 outline-none"
                        >
                          {CHARACTER_TONES.map((tone) => (
                            <option key={tone} value={tone}>
                              Khí chất: {tone}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 space-y-2">
                    <p className="text-xs font-extrabold text-cyan-300">
                      🤖 AI Đọc Trang Truyện Tranh Từ Web Khác → Tải Toàn Bộ Ảnh Vào Chap:
                    </p>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <input
                        type="url"
                        value={comicImportUrl}
                        onChange={(e) => setComicImportUrl(e.target.value)}
                        placeholder="Dán link chap truyện tranh (VD: https://truyenqqko.com/truyen-tranh/toi-thang-cap-mot-minh-5898-chap-1)..."
                        className="flex-1 px-3.5 py-2 rounded-xl bg-[#0f1119] border border-white/10 text-xs text-white outline-none"
                      />
                      <button
                        type="button"
                        disabled={comicImporting}
                        onClick={handleAiImportComicChapterUrl}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {comicImporting ? 'AI đang đọc & tải ảnh...' : '🤖 AI Đọc & Tải Ảnh'}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                        <input
                          type="text"
                          value={dialogueHint}
                          onChange={(e) => setDialogueHint(e.target.value)}
                          placeholder="Tình huống lời thoại (tùy chọn, VD: chất vấn kẻ địch giữa đại điện...)"
                          className="flex-1 px-3 py-2 rounded-lg bg-[#0f1119] border border-white/10 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          disabled={aiBusy}
                          onClick={() =>
                            callAiAssistant({
                              mode: 'continue_dialogue',
                              promptText: dialogueHint,
                              autoInsert: true
                            })
                          }
                          className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                          {aiBusy ? 'Đang viết...' : 'Tự Viết & Chèn Thoại'}
                        </button>
                      </div>
                    </div>
                  )}

                  {libraryOpen && libraryTab === 'templates' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {PHRASE_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.title}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertHtmlAtCursor(tpl.html + '<p><br></p>')}
                          className="p-2.5 rounded-xl bg-[#151824] hover:bg-[#1f2437] border border-white/10 text-left cursor-pointer"
                        >
                          <span className="text-[10px] font-bold text-purple-300">{tpl.category}</span>
                          <p className="text-xs font-extrabold text-white mt-0.5">{tpl.title}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ==================== DOCUMENT EDITOR BODY (NOVEL WORD PAPER OR COMIC STUDIO) ==================== */}
              {!isComicStory ? (
                <div className="space-y-2">
                  {/* Top Paper Theme & Font Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-1.5">
                      {FONT_FAMILIES.map((f) => (
                        <button
                          key={f.label}
                          type="button"
                          onClick={() => setEditorFontFamily(f.value)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            editorFontFamily === f.value
                              ? 'bg-amber-500 text-[#111216]'
                              : 'bg-[#181b26] text-gray-300 border border-white/10'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400">
                      <span>Màu trang giấy:</span>
                      <button
                        type="button"
                        onClick={() => setPaperTheme('dark')}
                        className="w-5 h-5 rounded-full bg-[#12141c] border border-gray-400 cursor-pointer"
                        title="Nền tối Huyền Mặc"
                      />
                      <button
                        type="button"
                        onClick={() => setPaperTheme('word_light')}
                        className="w-5 h-5 rounded-full bg-white border border-slate-400 cursor-pointer"
                        title="Trang giấy trắng chuẩn Word"
                      />
                      <button
                        type="button"
                        onClick={() => setPaperTheme('parchment')}
                        className="w-5 h-5 rounded-full bg-[#f5ecd8] border border-amber-700 cursor-pointer"
                        title="Giấy cổ Tiên Hiệp"
                      />
                    </div>
                  </div>

                  {/* WYSIWYG Word Paper Canvas */}
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={updateWordCountFromEditor}
                    onKeyUp={saveSelection}
                    onMouseUp={saveSelection}
                    onKeyDown={handleEditorKeyDown}
                    style={{
                      fontSize: `${editorFontSize}px`,
                      fontFamily: editorFontFamily,
                      lineHeight: 1.9,
                      minHeight: '440px'
                    }}
                    className={`w-full rounded-2xl p-6 sm:p-8 border shadow-inner outline-none focus:ring-2 focus:ring-amber-400/50 prose-p:my-2 ${paperClasses}`}
                  />

                  {/* ==================== STICKY BOTTOM WORD FORMATTING DOCK (THANH TAB Ở DƯỚI NHƯ WORD) ==================== */}
                  <div className="sticky bottom-3 z-30 rounded-2xl bg-[#171a26]/95 backdrop-blur-md border border-amber-400/35 shadow-[0_12px_40px_rgba(0,0,0,0.85)] p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Bold / Italic / Underline / Strike */}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('bold')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-amber-500 hover:text-[#111216] text-white transition cursor-pointer"
                        title="In đậm (Ctrl+B)"
                      >
                        <Bold className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('italic')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-amber-500 hover:text-[#111216] text-white transition cursor-pointer"
                        title="Chữ nghiêng (Ctrl+I)"
                      >
                        <Italic className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('underline')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-amber-500 hover:text-[#111216] text-white transition cursor-pointer"
                        title="Gạch chân chữ (Ctrl+U)"
                      >
                        <Underline className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('strikeThrough')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-amber-500 hover:text-[#111216] text-white transition cursor-pointer"
                        title="Gạch ngang chữ"
                      >
                        <Strikethrough className="w-4 h-4" />
                      </button>

                      <span className="h-5 w-px bg-white/10 mx-0.5" />

                      {/* Font Size Zoom In / Out like Word */}
                      <div className="flex items-center bg-[#222638] rounded-lg px-1.5 py-1 gap-1">
                        <Type className="w-3.5 h-3.5 text-amber-300" />
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => adjustFontSize(-2)}
                          className="px-1.5 py-0.5 rounded hover:bg-white/10 text-xs font-black text-white cursor-pointer"
                          title="Thu nhỏ chữ"
                        >
                          A-
                        </button>
                        <span className="text-[11px] font-extrabold text-amber-300 min-w-[32px] text-center">
                          {editorFontSize}
                        </span>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => adjustFontSize(2)}
                          className="px-1.5 py-0.5 rounded hover:bg-white/10 text-xs font-black text-white cursor-pointer"
                          title="Phóng to chữ"
                        >
                          A+
                        </button>
                      </div>

                      <span className="h-5 w-px bg-white/10 mx-0.5" />

                      {/* Word Alignments */}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('justifyLeft')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Căn trái"
                      >
                        <AlignLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('justifyCenter')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Căn giữa"
                      >
                        <AlignCenter className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('justifyRight')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Căn phải"
                      >
                        <AlignRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('justifyFull')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Căn đều 2 bên như sách in"
                      >
                        <AlignJustify className="w-4 h-4" />
                      </button>

                      <span className="h-5 w-px bg-white/10 mx-0.5" />

                      {/* Bullets, Dialogue Dash Below, Divider, Undo/Redo */}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => insertHtmlAtCursor('<p>— </p>')}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 hover:bg-amber-500 hover:text-[#111216] text-amber-300 text-xs font-black cursor-pointer"
                        title="Thêm dấu gạch đầu dòng ở dòng dưới"
                      >
                        — Gạch dòng
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('insertUnorderedList')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Danh sách dấu chấm"
                      >
                        <List className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('insertOrderedList')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Danh sách đánh số"
                      >
                        <ListOrdered className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          insertHtmlAtCursor(
                            '<hr style="border:none;border-top:1px solid rgba(251,191,36,0.45);margin:14px 0;" /><p><br></p>'
                          )
                        }
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Chèn đường kẻ gạch dưới phân đoạn"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('undo')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Hoàn tác"
                      >
                        <Undo2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execWordCmd('redo')}
                        className="p-2 rounded-lg bg-[#222638] hover:bg-white/15 text-gray-200 cursor-pointer"
                        title="Làm lại"
                      >
                        <Redo2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Row 2 on Bottom Dock: Text Colors + Quick AI Expand + Publish Button */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-gray-400">Màu chữ:</span>
                        {TEXT_COLORS.map((c) => (
                          <button
                            key={c.color}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => execWordCmd('foreColor', c.color)}
                            style={{ backgroundColor: c.color }}
                            className="w-4 h-4 rounded-full border border-white/30 cursor-pointer hover:scale-110 transition"
                            title={c.label}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={aiBusy}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() =>
                            callAiAssistant({ mode: 'expand_detail', autoInsert: true })
                          }
                          className="px-3 py-1.5 rounded-xl bg-purple-500/25 border border-purple-400/40 text-purple-200 hover:bg-purple-500/35 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          AI Viết Chi Tiết Hơn
                        </button>

                        <button
                          type="submit"
                          disabled={publishing}
                          className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#111216] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {publishing
                            ? 'Đang đăng...'
                            : editingChapterId
                            ? 'Lưu Cập Nhật'
                            : 'Đăng Chương Lên Web'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* ==================== COMIC CHAPTER CREATOR (TRUYỆN TRANH) ==================== */
                <div className="hh-surface rounded-2xl p-5 border border-fuchsia-500/30 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black text-fuchsia-300">
                        🎨 Bàn Dựng Trang Truyện Tranh ({comicPages.length} trang)
                      </h3>
                      <p className="text-xs text-gray-400">
                        Tải nhiều ảnh trang tranh từ máy hoặc dán link ảnh, kèm lời thoại / phụ đề dưới mỗi khung tranh.
                      </p>
                    </div>
                    <label className="px-4 py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      {uploadingMedia ? 'Đang tải tranh...' : 'Tải Nhiều Ảnh Trang Tranh'}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleUploadComicFiles(e.target.files)}
                      />
                    </label>
                  </div>

                  <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 space-y-2">
                    <p className="text-xs font-extrabold text-cyan-300">
                      🤖 AI Đọc Trang Truyện Tranh Từ Web Khác → Tải Toàn Bộ Ảnh Vào Chap:
                    </p>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <input
                        type="url"
                        value={comicImportUrl}
                        onChange={(e) => setComicImportUrl(e.target.value)}
                        placeholder="Dán link chap truyện tranh (VD: https://truyenqqko.com/truyen-tranh/toi-thang-cap-mot-minh-5898-chap-1)..."
                        className="flex-1 px-3.5 py-2 rounded-xl bg-[#0f1119] border border-white/10 text-xs text-white outline-none"
                      />
                      <button
                        type="button"
                        disabled={comicImporting}
                        onClick={handleAiImportComicChapterUrl}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {comicImporting ? 'AI đang đọc & tải ảnh...' : '🤖 AI Đọc & Tải Ảnh'}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={newPageUrlInput}
                      onChange={(e) => setNewPageUrlInput(e.target.value)}
                      placeholder="Hoặc dán URL ảnh trang truyện tranh..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-[#13151e] border border-white/10 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newPageUrlInput.trim()) return;
                        setComicPages((p) => [...p, { imageUrl: newPageUrlInput.trim(), caption: '' }]);
                        setNewPageUrlInput('');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#232738] text-xs font-extrabold text-fuchsia-300 border border-fuchsia-400/30 cursor-pointer"
                    >
                      + Thêm Trang
                    </button>
                  </div>

                  {comicPages.length === 0 ? (
                    <div className="py-12 text-center text-xs text-gray-500 border border-dashed border-white/10 rounded-xl">
                      Chưa có trang tranh nào. Hãy bấm “Tải Nhiều Ảnh Trang Tranh” hoặc nhờ AI bên phải gợi ý kịch bản khung tranh!
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                      {comicPages.map((pg, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#131620] border border-white/10 flex flex-col sm:flex-row gap-3 items-start"
                        >
                          <img
                            src={pg.imageUrl}
                            alt={`Trang ${idx + 1}`}
                            className="w-24 h-32 object-cover rounded-lg border border-white/10 shrink-0"
                          />
                          <div className="flex-1 w-full space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-fuchsia-300">Trang {idx + 1}</span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    setComicPages((prev) => {
                                      const arr = [...prev];
                                      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                      return arr;
                                    })
                                  }
                                  className="p-1 rounded bg-white/5 text-gray-300 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === comicPages.length - 1}
                                  onClick={() =>
                                    setComicPages((prev) => {
                                      const arr = [...prev];
                                      [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                                      return arr;
                                    })
                                  }
                                  className="p-1 rounded bg-white/5 text-gray-300 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setComicPages((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="p-1 rounded bg-rose-500/15 text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <textarea
                              rows={2}
                              value={pg.caption}
                              onChange={(e) => {
                                const val = e.target.value;
                                setComicPages((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, caption: val } : item))
                                );
                              }}
                              placeholder="Lời thoại / thuyết minh dưới khung tranh (tùy chọn)..."
                              className="w-full px-3 py-2 rounded-lg bg-[#0d0f16] border border-white/10 text-xs text-white outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={publishing}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-500 text-white font-black text-sm cursor-pointer shadow-lg disabled:opacity-50"
                  >
                    {publishing
                      ? 'Đang xuất bản...'
                      : editingChapterId
                      ? 'Lưu Cập Nhật Chap Truyện Tranh'
                      : '🚀 Đăng Chap Truyện Tranh Lên Giao Diện Truyện'}
                  </button>
                </div>
              )}
            </form>
          )}
        </section>

        {/* ==================== RIGHT SIDEBAR (4 COLS): AI CO-WRITER CHAT (CHAT & VIẾT CÙNG AI) ==================== */}
        <aside className={`${selectedStory ? 'lg:col-span-4 h-[700px]' : 'lg:col-span-12 min-h-[680px] h-[calc(100vh-220px)]'} hh-surface rounded-2xl border border-cyan-400/30 overflow-hidden flex flex-col`}>
          <div className="p-4 bg-gradient-to-r from-[#161c2c] to-[#1c162b] border-b border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-cyan-300" />
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-white">
                    {selectedStory ? '🤖 Chat & Viết Cùng Trợ Lý AI' : '🤖 Trò Chuyện Trực Tiếp Với AI Đồng Sáng Tác'}
                  </h3>
                  <p className="text-[10px] text-cyan-300">
                    {selectedStory
                      ? 'Viết rõ hơn • Chi tiết hơn • Tự viết lời thoại & cốt truyện'
                      : 'Kể ý tưởng bằng lời của bạn • Cùng AI phát triển cốt truyện • Không cần điền form trước'}
                  </p>
                  {user.aiTokenBalance?.monthly && (
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      Hạn mức hôm nay còn {user.aiTokenBalance.monthly.dailyRemaining}/{user.aiTokenBalance.monthly.dailyLimit} token
                    </p>
                  )}
                </div>
              </div>

            </div>

            {!selectedStory && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-cyan-500/10 border border-cyan-400/20 rounded-lg px-3 py-2">
                <p className="text-[11px] leading-relaxed text-gray-300">
                  Hãy kể ý tưởng, hỏi ý kiến, đổi hướng hoặc yêu cầu AI viết thử. Không cần điền form trước.
                </p>
                {aiMessages.some((message) => message.role === 'user') && (
                  <button
                    type="button"
                    onClick={() => handleCreateStoryFromChat()}
                    disabled={creatingFromChat || aiBusy}
                    className="px-3 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-black cursor-pointer disabled:opacity-50"
                  >
                    {creatingFromChat ? 'AI đang chuẩn bị tác phẩm...' : `Tạo tác phẩm từ cuộc trò chuyện · ${aiCosts.story_setup ?? 5} token`}
                  </button>
                )}
              </div>
            )}

            {/* Quick AI Co-Writing Chips */}
            {selectedStory && <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => callAiAssistant({ mode: 'continue_dialogue' })}
                className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-400/35 text-purple-200 text-[10px] font-extrabold hover:bg-purple-500/30 cursor-pointer"
              >
                💬 Tự viết tiếp thoại · {aiCosts.continue_dialogue ?? 3}
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => callAiAssistant({ mode: 'expand_detail' })}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/35 text-cyan-200 text-[10px] font-extrabold hover:bg-cyan-500/30 cursor-pointer"
              >
                🔍 Viết rõ & chi tiết hơn · {aiCosts.expand_detail ?? 5}
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => callAiAssistant({ mode: 'continue_plot' })}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/35 text-amber-200 text-[10px] font-extrabold hover:bg-amber-500/30 cursor-pointer"
              >
                🔥 Viết tiếp cốt truyện · {aiCosts.continue_plot ?? 3}
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => callAiAssistant({ mode: 'polish_style' })}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[10px] font-extrabold hover:bg-emerald-500/30 cursor-pointer"
              >
                ✨ Chau chuốt câu chữ · {aiCosts.polish_style ?? 2}
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => callAiAssistant({ mode: 'comic_script' })}
                className="px-2.5 py-1 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/35 text-fuchsia-200 text-[10px] font-extrabold hover:bg-fuchsia-500/30 cursor-pointer"
              >
                🎨 Kịch bản tranh · {aiCosts.comic_script ?? 5}
              </button>
            </div>}
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {aiMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-3 text-xs space-y-2 ${
                  msg.role === 'user'
                    ? 'bg-amber-500/15 border border-amber-400/30 ml-6 text-amber-100'
                    : 'bg-[#141724] border border-white/10 mr-2 text-gray-200'
                }`}
              >
                <p className="leading-relaxed whitespace-pre-line">{msg.reply}</p>

                {msg.insertableText && (
                  <div className="rounded-xl bg-[#0d1018] border border-cyan-500/25 p-3 space-y-2.5">
                    <p className="text-xs text-gray-100 whitespace-pre-line leading-relaxed">
                      {msg.insertableText}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() =>
                          selectedStory
                            ? insertPlainTextAsParagraphs(msg.insertableText)
                            : handleCreateStoryFromChat(msg.insertableText)
                        }
                        disabled={creatingFromChat}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {selectedStory ? 'Chèn Vào Trang Viết' : 'Tạo tác phẩm & chèn bản nháp'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.insertableText);
                          setCopiedMsgId(msg.id);
                          setTimeout(() => setCopiedMsgId(null), 1500);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedMsgId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Sao chép
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {aiBusy && (
              <div className="rounded-2xl p-3 bg-[#141724] border border-cyan-400/25 text-xs text-cyan-300 animate-pulse">
                ✍️ AI đang suy nghĩ và chấp bút viết cùng bạn...
              </div>
            )}
          </div>

          {/* Chat Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim() || aiBusy) return;
              const text = chatInput.trim();
              setChatInput('');
              callAiAssistant({ mode: 'chat', promptText: text });
            }}
            className="p-3 bg-[#131622] border-t border-white/10 flex gap-2"
          >
            <textarea
              rows={2}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !aiBusy) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={selectedStory
                ? `Nhắn AI viết rõ hơn, chi tiết hơn hoặc gợi ý thoại... (${aiCosts.chat ?? 1} token/lần)`
                : `Kể ý tưởng truyện của bạn hoặc bắt đầu bằng một câu hỏi... (${aiCosts.story_chat ?? 1} token/lần)`}
              className="flex-1 resize-none px-3.5 py-2.5 rounded-xl bg-[#0d0f17] border border-white/10 focus:border-cyan-400 text-xs text-white outline-none"
            />
            <button
              type="submit"
              disabled={aiBusy || !chatInput.trim()}
              className="px-3.5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer disabled:opacity-40 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
