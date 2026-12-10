/* 工具函式：DOM、日期、格式化、對話框、底部面板、圖示 */
(function () {
  const WT = (window.WT = window.WT || {});

  WT.$ = (s, r = document) => r.querySelector(s);
  WT.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  WT.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  WT.uid = (p) => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  // 事件委派：WT.on('click', '.selector', (el, event) => …)
  WT.on = (type, sel, fn) =>
    document.addEventListener(type, (e) => {
      const el = e.target && e.target.closest ? e.target.closest(sel) : null;
      if (el) fn(el, e);
    });
  WT.clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- 日期 ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  WT.pad = pad;
  WT.WD = ['日', '一', '二', '三', '四', '五', '六'];
  WT.ymd = (d) => {
    d = d instanceof Date ? d : new Date(d);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  WT.parseYmd = (s) => {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  };
  WT.today = () => WT.ymd(new Date());
  WT.fmtMD = (s) => {
    const d = WT.parseYmd(s);
    return d.getMonth() + 1 + '月' + d.getDate() + '日';
  };
  WT.fmtMDW = (s) => {
    const d = WT.parseYmd(s);
    return d.getMonth() + 1 + '月' + d.getDate() + '日 週' + WT.WD[d.getDay()];
  };
  WT.fmtFull = (s) => {
    const d = WT.parseYmd(s);
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日（週' + WT.WD[d.getDay()] + '）';
  };
  WT.fmtSlash = (s) => {
    const d = WT.parseYmd(s);
    return d.getMonth() + 1 + '/' + d.getDate();
  };
  WT.weekStart = (d) => {
    d = new Date(d);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // 週一為一週起點
    return d;
  };
  WT.addDays = (d, n) => {
    d = new Date(d);
    d.setDate(d.getDate() + n);
    return d;
  };
  WT.daysBetween = (a, b) => Math.round((WT.parseYmd(WT.ymd(b)) - WT.parseYmd(WT.ymd(a))) / 86400000);
  WT.fmtClock = (ts) => {
    const d = new Date(ts);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  };

  /* ---------- 數字 ---------- */
  WT.fmtDur = (sec) => {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  };
  WT.fmtDurShort = (sec) => {
    const m = Math.round(sec / 60);
    if (m < 60) return m + ' 分鐘';
    return Math.floor(m / 60) + ' 小時 ' + (m % 60 ? (m % 60) + ' 分' : '');
  };
  WT.num = (n) => {
    if (n == null || n === '' || isNaN(n)) return '-';
    return Number(Math.round(n * 100) / 100).toLocaleString('en-US');
  };
  WT.short = (n) => {
    n = Number(n);
    if (Math.abs(n) >= 10000) return +(n / 1000).toFixed(1) + 'k';
    return String(+n.toFixed(2));
  };
  // 輸入框的值 → 數字或空字串
  WT.parseNum = (v) => {
    const n = parseFloat(String(v).replace(',', '.'));
    return isNaN(n) ? '' : n;
  };
  WT.firstNum = (v) => {
    const m = String(v == null ? '' : v).match(/\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : '';
  };

  /* ---------- 圖示（簡單線條圖示） ---------- */
  const IC = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M20 17v4H6.5A2.5 2.5 0 0 1 4 18.5"/>',
    gear: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8M10 18h4"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
    scale: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 10a4 4 0 0 1 8 0M12 10l2.2-2.4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  };
  WT.ic = (name, size) =>
    '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) +
    '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (IC[name] || '') + '</svg>';

  /* ---------- Toast ---------- */
  let toastTimer;
  WT.toast = (msg, ms) => {
    const t = WT.$('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2200);
  };

  /* ---------- 對話框 ---------- */
  function modal(html, onClick) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    wrap.addEventListener('click', (e) => onClick(e, wrap));
    document.body.appendChild(wrap);
    return wrap;
  }
  WT.confirm = (o) =>
    new Promise((res) => {
      const w = modal(
        '<h3>' + WT.esc(o.title || '請確認') + '</h3>' +
          (o.msg ? '<p>' + WT.esc(o.msg) + '</p>' : '') +
          '<div class="modal-btns"><button class="btn ghost" data-v="0">' + WT.esc(o.cancel || '取消') + '</button>' +
          '<button class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-v="1">' + WT.esc(o.ok || '確定') + '</button></div>',
        (e, wrap) => {
          const b = e.target.closest('[data-v]');
          if (b) { wrap.remove(); res(b.dataset.v === '1'); }
          else if (e.target === wrap) { wrap.remove(); res(false); }
        }
      );
      const ok = w.querySelector('[data-v="1"]');
      if (ok) ok.focus();
    });
  WT.prompt = (o) =>
    new Promise((res) => {
      const w = modal(
        '<h3>' + WT.esc(o.title || '') + '</h3>' +
          (o.msg ? '<p>' + WT.esc(o.msg) + '</p>' : '') +
          '<input class="input" id="prompt-input" type="' + (o.type || 'text') + '" ' + (o.inputmode ? 'inputmode="' + o.inputmode + '" ' : '') +
          'value="' + WT.esc(o.value == null ? '' : o.value) + '" placeholder="' + WT.esc(o.placeholder || '') + '">' +
          '<div class="modal-btns"><button class="btn ghost" data-v="0">取消</button><button class="btn primary" data-v="1">' + WT.esc(o.ok || '確定') + '</button></div>',
        (e, wrap) => {
          const b = e.target.closest('[data-v]');
          if (b) {
            const v = wrap.querySelector('#prompt-input').value;
            wrap.remove();
            res(b.dataset.v === '1' ? v : null);
          } else if (e.target === wrap) { wrap.remove(); res(null); }
        }
      );
      const inp = w.querySelector('#prompt-input');
      inp.focus();
      inp.select();
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') w.querySelector('[data-v="1"]').click(); });
    });

  /* ---------- 底部面板（可疊加） ---------- */
  WT.openSheet = (opts) => {
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML =
      '<div class="sheet-bg"></div><div class="sheet ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' +
      '<div class="sheet-head"><div class="sheet-title">' + WT.esc(opts.title || '') + '</div>' +
      '<button class="icon-btn" data-sheet-close aria-label="關閉">' + WT.ic('x') + '</button></div>' +
      '<div class="sheet-body">' + (opts.html || '') + '</div>' +
      (opts.footer ? '<div class="sheet-foot">' + opts.footer + '</div>' : '') + '</div>';
    const api = {
      el: wrap,
      body: wrap.querySelector('.sheet-body'),
      foot: wrap.querySelector('.sheet-foot'),
      setTitle: (t) => { wrap.querySelector('.sheet-title').textContent = t; },
      close: () => {
        if (!wrap.parentNode) return;
        wrap.remove();
        if (!WT.$('#sheets').children.length) document.body.classList.remove('no-scroll');
        if (opts.onClose) opts.onClose();
      },
    };
    wrap.querySelector('.sheet-bg').addEventListener('click', api.close);
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-sheet-close]')) api.close(); });
    WT.$('#sheets').appendChild(wrap);
    document.body.classList.add('no-scroll');
    return api;
  };
  WT.closeTopSheet = () => {
    const s = WT.$('#sheets');
    const top = s && s.lastElementChild;
    if (top) { const b = top.querySelector('[data-sheet-close]'); if (b) b.click(); return true; }
    return false;
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') WT.closeTopSheet(); });

  /* ---------- 下載檔案 ---------- */
  WT.download = (filename, text, mime) => {
    const blob = new Blob([text], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
  };

  /* ---------- 圖片縮圖（上傳器材照片用） ---------- */
  WT.resizeImage = (file, max) =>
    new Promise((res, rej) => {
      max = max || 800;
      const fr = new FileReader();
      fr.onerror = () => rej(fr.error);
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => rej(new Error('無法讀取圖片'));
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k);
          c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.82));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
})();
