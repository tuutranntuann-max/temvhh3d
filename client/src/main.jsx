import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Universal broken image fallback — prevents any "?" broken image icon across stories, movies & avatars
if (typeof window !== 'undefined') {
  window.addEventListener(
    'error',
    (e) => {
      const target = e.target;
      if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
        target.dataset.fallbackApplied = '1';
        const isAvatar = /avatar/i.test(target.alt || '') || target.classList.contains('rounded-full');
        target.src = isAvatar
          ? '/assets/skins/standing_default.jpg'
          : '/assets/skins/standing_white_sword.jpg';
      }
    },
    true
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
