/* 主程式：路由、導覽、全域事件、計時器（tick）、PWA */
(function () {
  const WT = window.WT;
  const S = WT.S, A = WT.actions, ic = WT.ic, esc = WT.esc;

  /* ---------- 圖鑑頁 ---------- */
  WT.views.library = {
    title: '動作圖鑑',
    render: () => WT.lib.pageHtml(),
    mount: (el, params) => WT.lib.mountPage(el, params),
  };

  /* ---------- 路由 ---------- */
  const ROUTES = [
    [/^#\/home$/, 'home', 'home'],
    [/^#\/workout$/, 'workout', 'workout'],
    [/^#\/routines$/, 'routines', 'routines'],
    [/^#\/routines\/edit\/([^/]+)$/, 'routineEdit', 'routines', ['id']],
    [/^#\/history$/, 'history', 'history'],
    [/^#\/history\/([^/]+)\/edit$/, 'historyEdit', 'history', ['id']],
    [/^#\/history\/([^/]+)$/, 'historyDetail', 'history', ['id']],
    [/^#\/progress$/, 'progress', 'progress'],
    [/^#\/library$/, 'library', null],
    [/^#\/library\/visual$/, 'library', null, [], { visual: true }],
    [/^#\/settings$/, 'settings', null],
  ];
  const NAV = [
    ['home', '#/home', '首頁', 'home'],
    ['workout', '#/workout', '訓練', 'dumbbell'],
    ['routines', '#/routines', '課表', 'list'],
    ['history', '#/history', '歷史', 'calendar'],
    ['progress', '#/progress', '進步', 'chart'],
  ];
  let cur = { name: 'home', params: {}, hash: '' };

  function parse() {
    const h = decodeURIComponent(location.hash || '#/home');
    for (const r of ROUTES) {
      const m = h.match(r[0]);
      if (!m) continue;
      const params = Object.assign({}, r[4] || {});
      (r[3] || []).forEach((k, i) => { params[k] = m[i + 1]; });
      return { name: r[1], nav: r[2], params, hash: h };
    }
    return { name: 'home', nav: 'home', params: {}, hash: '#/home' };
  }

  WT.go = (hash) => {
    if (location.hash === hash) WT.refresh(); else location.hash = hash;
  };

  function renderNav(active) {
    const a = S.active;
    WT.$('#nav').innerHTML = NAV.map((n) =>
      '<a href="' + n[1] + '" class="' + (n[0] === active ? 'on' : '') + '" aria-label="' + n[2] + '"' + (n[0] === active ? ' aria-current="page"' : '') + '>' +
      '<span class="nav-ic">' + ic(n[3], 24) + (n[0] === 'workout' && a ? '<i class="live-dot"></i>' : '') + '</span><span>' + n[2] + '</span></a>').join('');
  }

  function render(fresh) {
    const r = parse();
    const prevName = cur.name;
    const routeChanged = fresh || r.hash !== cur.hash;
    cur = r;
    if (routeChanged) {
      if (r.name !== 'routineEdit') WT.ui.rdraft = null;
      if (r.name !== 'historyEdit') { WT.ui.draft = null; WT.ui.dirty = false; }
      if (r.name !== 'library') WT.ui.libState = null;
      WT.ui.openSet = null;
    }
    const view = WT.views[r.name] || WT.views.home;
    const el = WT.$('#view');
    const y = routeChanged ? 0 : window.scrollY;
    let html;
    try { html = view.render(r.params); }
    catch (e) { console.error(e); html = '<div class="page-pad"><div class="empty card"><h3>畫面發生錯誤</h3><p class="muted">' + esc(e.message) + '</p><a class="btn primary" href="#/home">回首頁</a></div></div>'; }
    el.innerHTML = html;
    if (view.mount) { try { view.mount(el, r.params); } catch (e) { console.error(e); } }
    window.scrollTo(0, y);
    WT.$('#title').textContent = view.title || '';
    const back = WT.$('#back');
    back.hidden = !view.back;
    if (view.back) back.href = view.back;
    document.body.dataset.route = r.name;
    renderNav(r.nav);
    document.title = (view.title ? view.title + '｜' : '') + '健身紀錄';
    WT.tick(true);
  }
  WT.refresh = () => render(false);
  window.addEventListener('hashchange', () => render(true));

  /* ---------- 全域事件 ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.hasAttribute('data-act-change')) return;
    const fn = A[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    try {
      const r = fn(el, e);
      if (r && r.catch) r.catch((err) => { console.error(err); WT.toast('發生錯誤：' + err.message); });
    } catch (err) { console.error(err); WT.toast('發生錯誤：' + err.message); }
  });
  WT.on('input', '[data-f]', (el) => A.input(el));
  WT.on('change', '[data-f]', (el) => A.input(el));
  document.addEventListener('focusin', (e) => { if (e.target.classList && e.target.classList.contains('in') && e.target.tagName === 'INPUT' && e.target.dataset.f !== 'note' && e.target.dataset.f !== 'rreps') A.selectall(e.target); });
  document.addEventListener('pointerdown', () => WT.unlockAudio(), { passive: true });

  /* ---------- 計時器（每 0.5 秒） ---------- */
  let lastRestKey = '';
  function updateRestBar() {
    const bar = WT.$('#restbar'), a = S.active;
    if (!a || !a.restEnd) { if (!bar.hidden) { bar.hidden = true; bar.innerHTML = ''; } lastRestKey = ''; document.body.classList.remove('has-rest'); return; }
    const left = WT.rest.left();
    if (left <= 0) {
      if (!a.restDone) { a.restDone = true; WT.W.save(); if (Date.now() - a.restEnd < 8000) { WT.beep(); WT.buzz(); } }
      if (Date.now() - a.restEnd > 8000) { WT.rest.stop(); return updateRestBar(); }
    }
    const done = left <= 0;
    const key = done ? 'done' : 'run';
    if (key !== lastRestKey || bar.hidden) {
      lastRestKey = key;
      bar.hidden = false;
      document.body.classList.add('has-rest');
      bar.innerHTML = '<div class="rb-prog"><i></i></div><div class="rb-main"><div class="rb-time" data-rb-time></div><div class="rb-lbl">' + (done ? '休息結束，開始下一組！' : '組間休息') + '</div>' +
        '<div class="rb-btns">' + (done ? '' : '<button data-act="rest-minus" aria-label="減少 15 秒">−15</button><button data-act="rest-plus" aria-label="增加 15 秒">+15</button>') +
        '<button data-act="rest-skip" class="' + (done ? 'ok' : '') + '">' + (done ? '關閉' : '跳過') + '</button></div></div>';
    }
    const t = bar.querySelector('[data-rb-time]'), p = bar.querySelector('.rb-prog i');
    if (t) t.textContent = done ? '00:00' : WT.fmtDur(Math.ceil(left));
    if (p) p.style.width = (done ? 100 : Math.max(0, Math.min(100, (1 - left / (a.restTotal || 1)) * 100))) + '%';
    bar.classList.toggle('done', done);
  }
  WT.tick = (force) => {
    if (S.active) {
      const el = WT.fmtDur(WT.W.elapsed());
      WT.$$('[data-elapsed],[data-home-elapsed]').forEach((n) => { if (n.textContent !== el) n.textContent = el; });
    }
    updateRestBar();
    // 底部導覽的「進行中」圓點
    const dot = WT.$('#nav a[href="#/workout"] .live-dot');
    if (!!dot !== !!S.active && force !== 'nonav') renderNav(cur.nav || parse().nav);
  };
  setInterval(() => WT.tick(), 500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') WT.persistActiveSync(); else WT.tick(true); });
  window.addEventListener('pagehide', () => WT.persistActiveSync());

  /* ---------- 圖示、啟動 ---------- */
  function initChrome() {
    WT.$('#t-lib').innerHTML = ic('book', 22);
    WT.$('#t-set').innerHTML = ic('gear', 22);
    WT.$('#back').innerHTML = ic('left', 22);
    WT.$('#brand .logo').innerHTML = ic('dumbbell', 20);
  }

  function showFatal(e) {
    console.error(e);
    WT.$('#view').innerHTML = '<div class="page-pad"><div class="empty card"><h3>無法啟動</h3><p class="muted">' + esc(e && e.message ? e.message : e) + '</p><p class="muted">請重新整理頁面。若持續發生，可能是瀏覽器封鎖了本機儲存（例如無痕模式）。</p></div></div>';
  }

  (async function boot() {
    initChrome();
    try {
      await WT.load();
    } catch (e) { return showFatal(e); }
    if (!location.hash) location.hash = '#/home';
    render(true);
    // 有進行中的訓練時，回到網站就導向訓練頁（只在剛開啟、停在首頁時）
    if (S.active && (location.hash === '#/home' || location.hash === '')) {
      WT.toast('偵測到未完成的訓練，已為你保留', 2800);
    }
    if (WT.db.mode() === 'ls') WT.toast('此瀏覽器無法使用 IndexedDB，已改用備援儲存', 3500);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  })();
})();
