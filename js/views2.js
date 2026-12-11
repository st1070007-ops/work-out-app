/* 頁面（二）：訓練歷史、進步分析、設定 */
(function () {
  const WT = window.WT;
  const esc = WT.esc, ic = WT.ic, S = WT.S, A = WT.actions;
  WT.ui.hist = WT.ui.hist || { mode: 'cal', month: null, sel: null, q: '' };
  WT.ui.prog = WT.ui.prog || { tab: 'overview', exId: null, range: 12 };

  /* ================= 訓練歷史 ================= */
  function workoutCard(w) {
    const st = WT.wStats(w);
    return '<a class="row-item" href="#/history/' + esc(w.id) + '"><div class="ri-date"><b>' + WT.fmtSlash(w.date) + '</b><small>週' + WT.WD[WT.parseYmd(w.date).getDay()] + '</small></div>' +
      '<div class="ri-main"><div>' + esc(WT.wTitle(w)) + (w.demo ? ' <span class="badge">示範</span>' : '') + '</div><small>' + esc(WT.partsLabel(w, 3)) + '・' + st.exCount + ' 個動作・' + WT.num(st.volume) + ' kg</small></div>' + ic('right', 18) + '</a>';
  }

  function calendarHtml() {
    const hs = WT.ui.hist;
    if (!hs.month) { const n = new Date(); hs.month = n.getFullYear() + '-' + WT.pad(n.getMonth() + 1); }
    const [y, m] = hs.month.split('-').map(Number);
    const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // 週一起
    const byDate = {};
    S.workouts.forEach((w) => { (byDate[w.date] = byDate[w.date] || []).push(w); });
    const today = WT.today();
    let h = '<div class="card cal"><div class="cal-head"><button class="icon-btn" data-act="cal-prev" aria-label="上個月">' + ic('left') + '</button><b>' + y + ' 年 ' + m + ' 月</b><button class="icon-btn" data-act="cal-next" aria-label="下個月">' + ic('right') + '</button></div>';
    h += '<div class="cal-grid">' + ['一', '二', '三', '四', '五', '六', '日'].map((d) => '<div class="cal-wd">' + d + '</div>').join('');
    for (let i = 0; i < lead; i++) h += '<div></div>';
    let monthCount = 0;
    for (let d = 1; d <= days; d++) {
      const key = y + '-' + WT.pad(m) + '-' + WT.pad(d), has = byDate[key];
      if (has) monthCount++;
      h += '<button class="cal-day' + (has ? ' has' : '') + (key === today ? ' today' : '') + (hs.sel === key ? ' sel' : '') + '" data-act="cal-pick" data-d="' + key + '"><span>' + d + '</span>' + (has ? '<i></i>' : '') + '</button>';
    }
    h += '</div><div class="cal-foot muted">本月訓練 ' + monthCount + ' 天</div></div>';
    if (hs.sel) {
      const list = byDate[hs.sel] || [];
      h += '<div class="sec-head"><h2>' + WT.fmtMDW(hs.sel) + '</h2></div>';
      h += list.length ? '<div class="list">' + list.map(workoutCard).join('') + '</div>' : '<div class="card muted center">這天沒有訓練紀錄 <button class="btn sm ghost" data-act="hist-add" data-d="' + hs.sel + '">補登一筆</button></div>';
    } else h += '<p class="muted center">點選有標記的日期查看當天訓練</p>';
    return h;
  }

  function listHtml() {
    const hs = WT.ui.hist, kw = hs.q.trim().toLowerCase();
    let arr = S.workouts;
    let h = '<div class="searchbox">' + ic('search', 18) + '<input class="input" type="search" data-hq placeholder="搜尋動作的歷史紀錄（例如：臥推）" value="' + esc(hs.q) + '" autocomplete="off"></div>';
    if (kw) {
      const hits = [];
      S.workouts.forEach((w) => w.entries.forEach((e) => {
        const ex = WT.getEx(e.exId);
        if ((WT.exName(e.exId, e) + ' ' + (ex.en || '')).toLowerCase().includes(kw)) hits.push({ w, e });
      }));
      h += '<div class="lib-count">找到 ' + hits.length + ' 筆紀錄</div><div class="list">' + hits.map((x) =>
        '<a class="card hit" href="#/history/' + esc(x.w.id) + '"><div class="hit-top"><b>' + esc(WT.exName(x.e.exId, x.e)) + '</b><small>' + WT.fmtMDW(x.w.date) + '</small></div><div class="sets-inline">' + x.e.sets.map((s) => '<span>' + WT.num(s.w) + ' × ' + WT.num(s.r) + '</span>').join('') + '</div></a>').join('') + '</div>';
      return h;
    }
    if (!arr.length) return h + '<div class="empty card"><p>還沒有訓練紀錄</p></div>';
    let cur = '';
    h += '<div class="list">';
    arr.forEach((w) => {
      const mk = w.date.slice(0, 7);
      if (mk !== cur) { cur = mk; h += '</div><div class="month-label">' + cur.replace('-', ' 年 ') + ' 月</div><div class="list">'; }
      h += workoutCard(w);
    });
    return h + '</div>';
  }

  WT.views.history = {
    title: '歷史',
    render() {
      const hs = WT.ui.hist;
      return '<div class="page-pad"><div class="hello row-between"><h1>訓練歷史</h1><button class="btn ghost sm" data-act="hist-add" data-d="' + (hs.sel || WT.today()) + '">' + ic('plus', 16) + ' 補登</button></div>' +
        '<div class="seg"><button class="' + (hs.mode === 'cal' ? 'on' : '') + '" data-act="hist-mode" data-m="cal">' + ic('calendar', 16) + ' 日曆</button><button class="' + (hs.mode === 'list' ? 'on' : '') + '" data-act="hist-mode" data-m="list">' + ic('list', 16) + ' 列表</button></div>' +
        (hs.mode === 'cal' ? calendarHtml() : listHtml()) + '</div>';
    },
  };
  A['hist-mode'] = (el) => { WT.ui.hist.mode = el.dataset.m; WT.refresh(); };
  A['cal-pick'] = (el) => { WT.ui.hist.sel = el.dataset.d; WT.refresh(); };
  const shiftMonth = (d) => {
    const hs = WT.ui.hist, [y, m] = hs.month.split('-').map(Number), n = new Date(y, m - 1 + d, 1);
    hs.month = n.getFullYear() + '-' + WT.pad(n.getMonth() + 1); hs.sel = null; WT.refresh();
  };
  A['cal-prev'] = () => shiftMonth(-1);
  A['cal-next'] = () => shiftMonth(1);
  A['hist-add'] = async (el) => {
    const w = { id: WT.uid('w_'), name: '', date: el.dataset.d || WT.today(), startedAt: Date.now(), endedAt: Date.now(), durationSec: 0, routineId: null, entries: [] };
    WT.ui.draft = w; WT.ui.draftNew = true; WT.ui.dirty = false;
    WT.go('#/history/' + w.id + '/edit');
  };
  WT.on('input', '[data-hq]', (el) => {
    WT.ui.hist.q = el.value;
    clearTimeout(WT._hqt);
    WT._hqt = setTimeout(() => { WT.refresh(); const i = WT.$('[data-hq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 200);
  });

  /* ---------- 單次訓練明細 ---------- */
  WT.views.historyDetail = {
    title: '訓練明細', back: '#/history',
    render(params) {
      const w = S.workouts.find((x) => x.id === params.id);
      if (!w) return '<div class="page-pad"><div class="empty card"><p>找不到這筆紀錄</p><a class="btn primary" href="#/history">回歷史</a></div></div>';
      const st = WT.wStats(w);
      const bests = WT.bests();
      let h = '<div class="page-pad"><div class="hello"><div class="date">' + WT.fmtFull(w.date) + (w.startedAt ? '・' + WT.fmtClock(w.startedAt) : '') + '</div><h1>' + esc(WT.wTitle(w)) + '</h1></div>';
      h += '<div class="card stats4"><div><b>' + (w.durationSec ? WT.fmtDurShort(w.durationSec) : '–') + '</b><small>時間</small></div><div><b>' + WT.num(st.volume) + '</b><small>總量 kg</small></div><div><b>' + st.exCount + '</b><small>動作數</small></div><div><b>' + st.sets + '</b><small>組數</small></div></div>';
      h += w.entries.map((e) => {
        const ex = WT.getEx(e.exId), b = bests[e.exId];
        return '<section class="card dentry"><div class="entry-head"><button class="entry-thumb" data-act="show-ex" data-id="' + esc(e.exId) + '">' + WT.imgHtml(ex, 0) + '</button><div class="entry-title" data-act="show-ex" data-id="' + esc(e.exId) + '"><div class="n">' + esc(WT.exName(e.exId, e)) + '</div><div class="s">' + esc(ex.part) + '・' + esc(WT.EQUIP[ex.equip] || '') + '</div></div></div>' +
          '<div class="dsets">' + e.sets.map((s, i) => {
            const pr = b && s.done && +s.w > 0 && +s.w === b.maxW && +s.r === b.maxWReps && w.date === b.maxWDate;
            return '<div class="dset"><span class="no">' + (i + 1) + '</span><span class="v">' + WT.num(s.w) + ' kg × ' + WT.num(s.r) + '</span>' + (pr ? '<span class="pr">PR</span>' : '') + (s.rpe !== '' && s.rpe != null ? '<span class="tag">' + (S.settings.effort === 'rir' ? 'RIR ' : 'RPE ') + s.rpe + '</span>' : '') + (s.note ? '<span class="dnote">' + esc(s.note) + '</span>' : '') + '</div>';
          }).join('') + '</div></section>';
      }).join('');
      if (!w.entries.length) h += '<div class="card muted center">這筆紀錄沒有動作</div>';
      h += '<div class="btn-stack"><a class="btn primary block" href="#/history/' + esc(w.id) + '/edit">' + ic('edit', 18) + ' 修改這筆紀錄</a>' +
        '<button class="btn ghost block" data-act="start-repeat" data-id="' + esc(w.id) + '">' + ic('play', 18) + ' 以此為範本再做一次</button>' +
        '<button class="btn ghost block" data-act="hist-saveroutine" data-id="' + esc(w.id) + '">' + ic('list', 18) + ' 存成課表</button>' +
        '<button class="btn ghost block danger-text" data-act="hist-del" data-id="' + esc(w.id) + '">' + ic('trash', 18) + ' 刪除這筆紀錄</button></div></div>';
      return h;
    },
  };
  A['show-ex'] = (el) => WT.lib.openDetail(el.dataset.id, {});
  A['hist-saveroutine'] = async (el) => {
    const w = S.workouts.find((x) => x.id === el.dataset.id);
    if (!w) return;
    const name = await WT.prompt({ title: '課表名稱', value: w.name || WT.partsLabel(w) || '新課表', ok: '儲存' });
    if (name === null) return;
    await WT.saveRoutine(WT.routineFromWorkout(w, name.trim() || '新課表'));
    WT.toast('已存成課表');
  };
  A['hist-del'] = async (el) => {
    const w = S.workouts.find((x) => x.id === el.dataset.id);
    if (!w) return;
    const ok = await WT.confirm({ title: '刪除這筆訓練紀錄？', msg: WT.fmtMDW(w.date) + '「' + WT.wTitle(w) + '」將永久刪除，無法復原。', ok: '刪除', danger: true });
    if (ok) { await WT.deleteWorkout(w.id); WT.toast('已刪除'); WT.go('#/history'); }
  };

  /* ---------- 編輯過去的訓練 ---------- */
  WT.views.historyEdit = {
    title: '修改紀錄', back: '#/history',
    render(params) {
      if (!WT.ui.draft || WT.ui.draft.id !== params.id) {
        const src = S.workouts.find((x) => x.id === params.id);
        if (!src) return '<div class="page-pad"><div class="empty card"><p>找不到這筆紀錄</p><a class="btn primary" href="#/history">回歷史</a></div></div>';
        WT.ui.draft = WT.clone(src); WT.ui.draftNew = false; WT.ui.dirty = false;
      }
      const d = WT.ui.draft;
      let h = '<div class="page-pad"><div class="form"><label class="field"><span>訓練名稱</span><input class="input" data-f="dname" value="' + esc(d.name) + '" placeholder="訓練名稱"></label>' +
        '<label class="field"><span>日期</span><input class="input" type="date" data-act-change="draft-date" value="' + esc(d.date) + '"></label></div>';
      d.entries.forEach((e) => e.sets.forEach((s) => { if (s.done == null) s.done = true; }));
      h += d.entries.length ? WT.entriesHtml('edit', d) : '<div class="empty card"><p>這筆紀錄還沒有動作</p></div>';
      h += '<div class="add-row" data-ctx="edit"><button class="btn primary block" data-act="ent-add">' + ic('plus', 18) + ' 新增動作</button><button class="btn ghost" data-act="ent-add" data-visual="1" aria-label="看圖片選擇">' + ic('eye', 20) + '</button></div>';
      h += '<div class="sticky-save"><button class="btn ghost" data-act="draft-cancel">取消</button><button class="btn primary" data-act="draft-save">' + ic('save', 18) + ' 儲存修改</button></div></div>';
      return h;
    },
  };
  WT.on('change', '[data-act-change="draft-date"]', (el) => { if (WT.ui.draft && el.value) { WT.ui.draft.date = el.value; WT.ui.dirty = true; } });
  A['draft-save'] = async () => {
    const d = WT.ui.draft;
    const entries = d.entries.map((e) => Object.assign({}, e, { sets: e.sets.filter((s) => s.w !== '' || s.r !== '').map((s) => Object.assign({}, s, { done: true })) })).filter((e) => e.sets.length);
    if (!entries.length) { WT.toast('請至少保留一組有內容的紀錄'); return; }
    const rec = Object.assign({}, d, { entries, name: (d.name || '').trim() || WT.partsLabel({ entries }) || '訓練' });
    if (!rec.startedAt) rec.startedAt = WT.parseYmd(rec.date).getTime() + 18 * 3600000;
    // 日期被修改時，把開始時間也搬到新日期
    if (WT.ymd(rec.startedAt) !== rec.date) { const t = new Date(rec.startedAt), n = WT.parseYmd(rec.date); n.setHours(t.getHours(), t.getMinutes(), 0, 0); rec.startedAt = n.getTime(); }
    await WT.saveWorkout(rec);
    WT.ui.draft = null; WT.ui.dirty = false;
    WT.toast('已儲存');
    WT.go('#/history/' + rec.id);
  };
  A['draft-cancel'] = async () => {
    if (WT.ui.dirty) {
      const ok = await WT.confirm({ title: '放棄尚未儲存的修改？', ok: '放棄修改', cancel: '繼續編輯', danger: true });
      if (!ok) return;
    }
    const isNew = WT.ui.draftNew, id = WT.ui.draft && WT.ui.draft.id;
    WT.ui.draft = null; WT.ui.dirty = false;
    WT.go(isNew ? '#/history' : '#/history/' + id);
  };

  /* ================= 進步分析 ================= */
  const COL = { a: 'var(--accent)', b: 'var(--c2)', c: 'var(--c3)', d: 'var(--c4)' };
  const BODY_FIELDS = [['weight', '體重', 'kg'], ['fat', '體脂率', '%'], ['muscle', '骨骼肌量', 'kg'], ['chest', '胸圍', 'cm'], ['waist', '腰圍', 'cm'], ['hip', '臀圍', 'cm'], ['arm', '手臂圍', 'cm'], ['thigh', '大腿圍', 'cm']];

  WT.views.progress = {
    title: '進步',
    render() {
      const p = WT.ui.prog;
      const tabs = [['overview', '總覽'], ['exercise', '動作'], ['pr', '個人紀錄'], ['body', '身體數據']];
      let h = '<div class="page-pad"><div class="hello"><h1>進步分析</h1></div><div class="seg four">' + tabs.map((t) => '<button class="' + (p.tab === t[0] ? 'on' : '') + '" data-act="prog-tab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      if (!S.workouts.length && p.tab !== 'body') {
        h += '<div class="empty card"><div class="empty-ic">' + ic('chart', 40) + '</div><h3>還沒有資料可以分析</h3><p>完成幾次訓練後，這裡會出現圖表。<br>也可以先載入示範資料看看。</p><button class="btn ghost" data-act="demo-load">載入示範資料</button></div>';
      } else if (p.tab === 'overview') h += overview();
      else if (p.tab === 'exercise') h += exerciseTab();
      else if (p.tab === 'pr') h += prTab();
      else h += bodyTab();
      return h + '</div>';
    },
  };
  A['prog-tab'] = (el) => { WT.ui.prog.tab = el.dataset.t; WT.refresh(); };
  A['prog-range'] = (el) => { WT.ui.prog.range = +el.dataset.r; WT.refresh(); };

  const rangeChips = () => '<div class="chips">' + [[8, '近 8 週'], [12, '近 12 週'], [26, '近半年']].map((r) => '<button class="chip' + (WT.ui.prog.range === r[0] ? ' on' : '') + '" data-act="prog-range" data-r="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>';

  function overview() {
    const n = WT.ui.prog.range, wk = WT.weekly(n), labels = wk.map((w) => WT.fmtSlash(WT.ymd(w.start)));
    const total = S.workouts.length, cur = wk[wk.length - 1], prevWk = wk[wk.length - 2];
    const avg = wk.reduce((a, b) => a + b.count, 0) / n;
    const from = WT.ymd(WT.addDays(new Date(), -n * 7));
    const dist = WT.partDist(from), items = Object.keys(dist).map((k) => ({ label: k, value: dist[k] })).sort((a, b) => b.value - a.value);
    let h = rangeChips();
    h += '<div class="stats3 card"><div><b>' + total + '</b><small>累計訓練</small></div><div><b>' + avg.toFixed(1) + '</b><small>平均每週次數</small></div><div><b>' + WT.num(cur.volume) + '</b><small>本週總量 kg</small></div></div>';
    h += '<div class="card"><h3>每週訓練次數</h3>' + WT.charts.bars({ labels, values: wk.map((w) => w.count), unit: ' 次', empty: '沒有資料' }) + '<div class="muted sm">週的起算日（週一）顯示於下方</div></div>';
    h += '<div class="card"><h3>每週訓練總量（重量 × 次數）</h3>' + WT.charts.bars({ labels, values: wk.map((w) => Math.round(w.volume)), unit: ' kg', color: 'var(--c2)' }) +
      (prevWk && prevWk.volume ? '<div class="muted sm">本週 ' + (cur.volume >= prevWk.volume ? '+' : '') + Math.round(((cur.volume - prevWk.volume) / prevWk.volume) * 100) + '% 對比上週</div>' : '') + '</div>';
    h += '<div class="card"><h3>各訓練部位分布（完成組數）</h3>' + WT.charts.hbars(items, ' 組') + '</div>';
    return h;
  }

  function exerciseTab() {
    const p = WT.ui.prog, bests = WT.bests();
    const trained = Object.keys(bests).sort((a, b) => bests[b].sessions - bests[a].sessions);
    if (!trained.length) return '<div class="empty card"><p>還沒有可分析的動作</p></div>';
    if (!p.exId || !bests[p.exId]) p.exId = trained[0];
    const ex = WT.getEx(p.exId), ss = WT.exSessions(p.exId), b = bests[p.exId];
    const cut = WT.ymd(WT.addDays(new Date(), -p.range * 7));
    const rs = ss.filter((s) => s.date >= cut);
    const labels = rs.map((s) => WT.fmtSlash(s.date));
    let h = '<button class="picker-btn" data-act="prog-pick"><div class="entry-thumb sm">' + WT.imgHtml(ex, 0) + '</div><div><small>選擇動作</small><b>' + esc(ex.zh) + '</b></div>' + ic('down', 18) + '</button>' + rangeChips();
    h += '<div class="stats3 card"><div><b>' + WT.num(b.maxW) + '</b><small>最大重量 kg</small></div><div><b>' + WT.num(b.e1rm) + '</b><small>預估 1RM</small></div><div><b>' + b.sessions + '</b><small>訓練次數</small></div></div>';
    if (rs.length < 1) return h + '<div class="card">' + WT.charts.empty('這段期間沒有紀錄，換個範圍看看') + '</div>';
    h += '<div class="card"><h3>重量變化（每次訓練的最大重量）</h3>' + WT.charts.line({ labels, series: [{ name: '最大重量', values: rs.map((s) => s.maxW), color: COL.a }, { name: '預估 1RM', values: rs.map((s) => Math.round(s.e1rm * 10) / 10), color: COL.b }], unit: ' kg' }) + '</div>';
    h += '<div class="card"><h3>次數變化（最重那組的次數）</h3>' + WT.charts.line({ labels, series: [{ name: '次數', values: rs.map((s) => s.topReps), color: COL.c }], unit: ' 下' }) + '</div>';
    h += '<div class="card"><h3>訓練總量變化</h3>' + WT.charts.bars({ labels, values: rs.map((s) => Math.round(s.volume)), unit: ' kg', color: COL.d }) + '</div>';
    h += '<div class="card"><h3>最近紀錄</h3><div class="list tight">' + ss.slice(-6).reverse().map((s) => '<a class="hit" href="#/history/' + esc(s.id) + '"><div class="hit-top"><b>' + WT.fmtMDW(s.date) + '</b><small>總量 ' + WT.num(s.volume) + ' kg</small></div><div class="sets-inline">' + s.sets.map((x) => '<span>' + WT.num(x.w) + '×' + WT.num(x.r) + '</span>').join('') + '</div></a>').join('') + '</div></div>';
    return h;
  }
  A['prog-pick'] = () => {
    const bests = WT.bests(), ids = Object.keys(bests).sort((a, b) => bests[b].sessions - bests[a].sessions);
    const sh = WT.openSheet({ title: '選擇要分析的動作', cls: 'tall', html: '<div class="list">' + ids.map((id) => {
      const ex = WT.getEx(id);
      return '<button class="row-item" data-id="' + esc(id) + '"><div class="entry-thumb sm">' + WT.imgHtml(ex, 0) + '</div><div class="ri-main"><div>' + esc(ex.zh) + '</div><small>' + esc(ex.part) + '・' + bests[id].sessions + ' 次訓練・最大 ' + WT.num(bests[id].maxW) + ' kg</small></div></button>';
    }).join('') + '</div>' });
    sh.body.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { WT.ui.prog.exId = b.dataset.id; sh.close(); WT.refresh(); } });
  };

  function prTab() {
    const bests = WT.bests(), ids = Object.keys(bests).sort((a, b) => (WT.getEx(a).part).localeCompare(WT.getEx(b).part, 'zh') || bests[b].e1rm - bests[a].e1rm);
    if (!ids.length) return '<div class="empty card"><p>還沒有紀錄</p></div>';
    let h = '<div class="muted sm pad-x">預估 1RM 採 Epley 公式：重量 ×（1 + 次數 ÷ 30）。點選動作可看圖表。</div><div class="list">';
    let part = '';
    ids.forEach((id) => {
      const ex = WT.getEx(id), b = bests[id];
      if (ex.part !== part) { part = ex.part; h += '</div><div class="month-label">' + esc(part) + '</div><div class="list">'; }
      h += '<button class="card pr-card" data-act="pr-open" data-id="' + esc(id) + '"><div class="entry-thumb sm">' + WT.imgHtml(ex, 0) + '</div><div class="pr-main"><b>' + esc(ex.zh) + '</b>' +
        '<div class="pr-grid"><span><em>最大重量</em>' + (b.maxW ? WT.num(b.maxW) + ' kg × ' + b.maxWReps : b.maxReps + ' 下') + '</span>' + (b.e1rm ? '<span><em>預估 1RM</em>' + WT.num(b.e1rm) + ' kg</span>' : '') + (b.maxVol ? '<span><em>單組最大量</em>' + WT.num(b.maxVol) + ' kg</span>' : '') + '<span><em>最多次數</em>' + b.maxReps + ' 下</span></div>' +
        '<small class="muted">' + (b.maxWDate ? WT.fmtSlash(b.maxWDate) + ' 達成' : '') + '</small></div></button>';
    });
    return h + '</div>';
  }
  A['pr-open'] = (el) => { WT.ui.prog.exId = el.dataset.id; WT.ui.prog.tab = 'exercise'; WT.refresh(); };

  function bodyTab() {
    const body = S.body, p = WT.ui.prog;
    if (!p.bodyKey) p.bodyKey = 'weight';
    let h = '<button class="btn primary block" data-act="body-add">' + ic('plus', 18) + ' 記錄身體數據</button>';
    if (!body.length) return h + '<div class="empty card"><div class="empty-ic">' + ic('chart', 40) + '</div><p>記錄體重、體脂率、骨骼肌量與圍度，<br>就能觀察長期變化。</p></div>';
    const f = BODY_FIELDS.find((x) => x[0] === p.bodyKey), pts = body.filter((b) => b[f[0]] !== '' && b[f[0]] != null);
    const latest = pts[pts.length - 1], first = pts[0];
    h += '<div class="chips scroll">' + BODY_FIELDS.map((x) => '<button class="chip' + (p.bodyKey === x[0] ? ' on' : '') + '" data-act="body-key" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (pts.length) {
      const diff = latest[f[0]] - first[f[0]];
      h += '<div class="stats3 card"><div><b>' + WT.num(latest[f[0]]) + '</b><small>最新 ' + f[2] + '</small></div><div><b>' + (diff > 0 ? '+' : '') + WT.num(diff) + '</b><small>相較第一筆</small></div><div><b>' + pts.length + '</b><small>紀錄筆數</small></div></div>';
      h += '<div class="card"><h3>' + f[1] + ' 變化</h3>' + WT.charts.line({ labels: pts.map((b) => WT.fmtSlash(b.date)), series: [{ name: f[1], values: pts.map((b) => +b[f[0]]), color: COL.a }], unit: ' ' + f[2] }) + '</div>';
    } else h += '<div class="card">' + WT.charts.empty('這個項目還沒有數據') + '</div>';
    h += '<div class="card"><h3>紀錄列表</h3><div class="list tight">' + body.slice().reverse().map((b) =>
      '<div class="body-row"><div><b>' + WT.fmtMDW(b.date) + '</b><small>' + BODY_FIELDS.filter((x) => b[x[0]] !== '' && b[x[0]] != null).map((x) => x[1] + ' ' + b[x[0]] + x[2]).join('・') + '</small></div>' +
      '<button class="icon-btn sm" data-act="body-edit" data-id="' + esc(b.id) + '" aria-label="編輯">' + ic('edit', 18) + '</button></div>').join('') + '</div></div>';
    return h;
  }
  A['body-key'] = (el) => { WT.ui.prog.bodyKey = el.dataset.k; WT.refresh(); };
  const bodyForm = (b) => {
    const cur = Object.assign({ id: WT.uid('b_'), date: WT.today() }, b || {});
    const last = S.body[S.body.length - 1] || {};
    const sh = WT.openSheet({
      title: b ? '編輯身體數據' : '記錄身體數據', cls: 'tall', html:
        '<div class="form"><label class="field"><span>日期</span><input class="input" type="date" data-k="date" value="' + esc(cur.date) + '"></label><div class="grid2">' +
        BODY_FIELDS.map((f) => '<label class="field"><span>' + f[1] + '（' + f[2] + '）</span><input class="input" inputmode="decimal" data-k="' + f[0] + '" value="' + esc(cur[f[0]] == null ? '' : cur[f[0]]) + '" placeholder="' + (last[f[0]] != null && last[f[0]] !== '' ? esc(last[f[0]]) : '') + '"></label>').join('') + '</div><p class="muted sm">全部選填，只填今天量到的即可。</p></div>',
      footer: '<button class="btn primary block" data-save>儲存</button>' + (b ? '<button class="btn ghost block danger-text" data-del>刪除這筆</button>' : ''),
    });
    sh.foot.querySelector('[data-save]').addEventListener('click', async () => {
      const rec = { id: cur.id, date: cur.date };
      if (cur.demo) rec.demo = true;
      let any = false;
      sh.body.querySelectorAll('[data-k]').forEach((el) => {
        const k = el.dataset.k;
        if (k === 'date') { rec.date = el.value || WT.today(); return; }
        const v = WT.parseNum(el.value);
        rec[k] = v;
        if (v !== '') any = true;
      });
      if (!any) { WT.toast('請至少填一個數字'); return; }
      await WT.saveBody(rec);
      sh.close(); WT.toast('已儲存'); WT.refresh();
    });
    const del = sh.foot.querySelector('[data-del]');
    if (del) del.addEventListener('click', async () => {
      const ok = await WT.confirm({ title: '刪除這筆身體數據？', ok: '刪除', danger: true });
      if (ok) { await WT.deleteBody(cur.id); sh.close(); WT.refresh(); }
    });
  };
  A['body-add'] = () => bodyForm(null);
  A['body-edit'] = (el) => bodyForm(S.body.find((x) => x.id === el.dataset.id));

  /* ================= 設定 ================= */
  WT.views.settings = {
    title: '設定', back: '#/home',
    render() {
      const s = S.settings, lb = s.lastBackup;
      const supportInfo = WT.db.mode() === 'idb' ? 'IndexedDB' : 'localStorage（備援）';
      let h = '<div class="page-pad"><div class="hello"><h1>設定與資料</h1></div>';
      h += '<div class="card sync-note"><b>' + ic('info', 18) + ' 關於資料儲存</b><p>所有資料只存在「這台裝置的這個瀏覽器」（' + supportInfo + '）。<b>手機和電腦的資料不會自動同步</b>，本站沒有雲端帳號。要換裝置或避免遺失，請定期「匯出備份」，再到另一台裝置「匯入」。清除瀏覽器資料、無痕模式或換瀏覽器都可能讓資料消失。</p></div>';
      h += '<div class="card"><h3>備份與還原</h3><div class="muted sm">上次備份：' + (lb ? new Date(lb).toLocaleString('zh-TW') : '尚未備份') + '</div>' +
        '<div class="btn-stack"><button class="btn primary block" data-act="export-json">' + ic('download', 18) + ' 匯出完整備份（JSON）</button>' +
        '<div class="row2"><button class="btn ghost" data-act="export-csv">' + ic('download', 16) + ' 訓練紀錄 CSV</button><button class="btn ghost" data-act="export-body-csv">' + ic('download', 16) + ' 身體數據 CSV</button></div>' +
        '<button class="btn ghost block" data-act="import-json">' + ic('upload', 18) + ' 從備份檔匯入</button></div>' +
        '<input type="file" accept=".json,application/json" id="import-file" hidden></div>';
      h += '<div class="card"><h3>訓練偏好</h3>' +
        '<div class="field"><span>預設組間休息</span><div class="chips wrap">' + [30, 60, 90, 120, 180].map((x) => '<button class="chip' + (s.restDefault === x ? ' on' : '') + '" data-act="set-rest" data-s="' + x + '">' + x + ' 秒</button>').join('') + '</div></div>' +
        '<label class="switch"><input type="checkbox" data-pref="autoRest"' + (s.autoRest ? ' checked' : '') + '><span>完成一組後自動開始休息倒數</span></label>' +
        '<label class="switch"><input type="checkbox" data-pref="sound"' + (s.sound ? ' checked' : '') + '><span>倒數結束時發出提示音</span></label>' +
        '<label class="switch"><input type="checkbox" data-pref="vibrate"' + (s.vibrate ? ' checked' : '') + '><span>倒數結束時震動（部分裝置支援）</span></label>' +
        '<div class="field"><span>強度記錄方式</span><div class="chips"><button class="chip' + (s.effort === 'rpe' ? ' on' : '') + '" data-act="set-effort" data-e="rpe">RPE（自覺強度 6–10）</button><button class="chip' + (s.effort === 'rir' ? ' on' : '') + '" data-act="set-effort" data-e="rir">RIR（還能做幾下）</button></div></div></div>';
      h += '<div class="card"><h3>我的自訂動作</h3>' + (S.customEx.length ? '<div class="list tight">' + S.customEx.map((e) => '<button class="row-item" data-act="show-ex" data-id="' + esc(e.id) + '"><div class="entry-thumb sm">' + WT.imgHtml(e, 0) + '</div><div class="ri-main"><div>' + esc(e.zh) + '</div><small>' + esc(e.part) + '・' + esc(WT.EQUIP[e.equip]) + '</small></div></button>').join('') + '</div>' : '<p class="muted sm">還沒有自訂動作。在圖鑑或選擇動作時，找不到器材就可以新增。</p>') +
        '<button class="btn ghost block" data-act="custom-new">' + ic('plus', 18) + ' 新增自訂動作</button></div>';
      h += '<div class="card"><h3>示範資料</h3><p class="muted sm">載入約 10 週的示範訓練、課表與身體數據，方便測試各項功能。示範資料都有標記，可以一鍵清除，不會影響你自己的紀錄。</p>' +
        (WT.demo.has() ? '<button class="btn ghost block danger-text" data-act="demo-clear">清除示範資料</button>' : '<button class="btn ghost block" data-act="demo-load2">載入示範資料</button>') + '</div>';
      h += '<div class="card"><h3>危險區</h3><button class="btn ghost block danger-text" data-act="reset-all">' + ic('trash', 18) + ' 清除全部資料</button></div>';
      h += '<div class="card"><h3>圖片來源</h3><p class="muted sm">內建動作圖片來自公有領域的 <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">free-exercise-db</a>（Unlicense），由 GitHub 載入，需要網路連線；沒網路時會顯示替代圖，其餘功能不受影響。自訂動作的照片存在你的裝置本機。</p></div>';
      return h + '</div>';
    },
  };
  A['custom-new'] = () => WT.lib.openCustomForm(null, () => WT.refresh());
  A['set-rest'] = (el) => { S.settings.restDefault = +el.dataset.s; WT.saveSettings(); WT.refresh(); };
  A['set-effort'] = (el) => { S.settings.effort = el.dataset.e; WT.saveSettings(); WT.refresh(); };
  WT.on('change', '[data-pref]', (el) => { S.settings[el.dataset.pref] = el.checked; WT.saveSettings(); });
  A['demo-load2'] = async () => { const n = await WT.demo.load(); WT.toast('已載入示範資料（' + n + ' 次訓練）'); WT.refresh(); };
  A['demo-clear'] = async () => {
    const ok = await WT.confirm({ title: '清除示範資料？', msg: '只會刪除標記為「示範」的訓練、課表與身體數據，你自己的紀錄不受影響。', ok: '清除示範資料', danger: true });
    if (ok) { const n = await WT.demo.clear(); WT.toast('已清除 ' + n + ' 筆示範訓練'); WT.refresh(); }
  };
  A['export-json'] = () => {
    WT.download('workout-backup-' + WT.today() + '.json', JSON.stringify(WT.exportObj(), null, 1), 'application/json');
    WT.markBackup(); WT.toast('已匯出備份檔'); setTimeout(WT.refresh, 100);
  };
  A['export-csv'] = () => { WT.download('workout-log-' + WT.today() + '.csv', WT.exportCSV(), 'text/csv;charset=utf-8'); WT.toast('已匯出 CSV'); };
  A['export-body-csv'] = () => { WT.download('body-log-' + WT.today() + '.csv', WT.exportBodyCSV(), 'text/csv;charset=utf-8'); WT.toast('已匯出 CSV'); };
  A['import-json'] = () => { const f = WT.$('#import-file'); f.value = ''; f.click(); };
  WT.on('change', '#import-file', async (el) => {
    const file = el.files[0];
    if (!file) return;
    let obj;
    try { obj = JSON.parse(await file.text()); } catch (e) { WT.toast('檔案不是有效的 JSON'); return; }
    if (!obj || obj.app !== 'workout-tracker' || !obj.data) { WT.toast('這不是本網站匯出的備份檔'); return; }
    const d = obj.data, cnt = (x) => (Array.isArray(x) ? x.length : 0);
    const sh = WT.openSheet({
      title: '匯入備份', html: '<div class="form"><p>備份檔內容：<b>' + cnt(d.workouts) + '</b> 次訓練、<b>' + cnt(d.routines) + '</b> 份課表、<b>' + cnt(d.customEx) + '</b> 個自訂動作、<b>' + cnt(d.body) + '</b> 筆身體數據。' + (obj.exportedAt ? '<br><small class="muted">匯出時間：' + new Date(obj.exportedAt).toLocaleString('zh-TW') + '</small>' : '') + '</p>' +
        '<button class="btn primary block" data-m="merge">合併到目前資料（建議）</button><small class="muted">相同編號的紀錄會被備份檔覆蓋，其餘保留。</small>' +
        '<button class="btn ghost block danger-text" data-m="replace">取代：先清空目前資料再還原</button></div>',
    });
    sh.body.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      if (b.dataset.m === 'replace') {
        const ok = await WT.confirm({ title: '確定要取代全部資料？', msg: '目前裝置上的所有紀錄會先被清空，再還原成備份檔內容。', ok: '清空並還原', danger: true });
        if (!ok) return;
      }
      try {
        const r = await WT.importData(obj, b.dataset.m);
        sh.close();
        WT.toast('已匯入 ' + r.workouts + ' 次訓練、' + r.routines + ' 份課表', 3200);
        WT.refresh();
      } catch (err) { WT.toast('匯入失敗：' + err.message); }
    });
  });
  A['reset-all'] = async () => {
    const ok = await WT.confirm({ title: '清除全部資料？', msg: '所有訓練紀錄、課表、自訂動作與身體數據都會永久刪除。建議先匯出備份。', ok: '全部清除', danger: true });
    if (!ok) return;
    const ok2 = await WT.confirm({ title: '再確認一次', msg: '這個動作無法復原，真的要清除全部資料嗎？', ok: '我確定，全部清除', danger: true });
    if (!ok2) return;
    await WT.resetAll();
    WT.toast('已清除全部資料');
    WT.go('#/home');
    WT.refresh();
  };
})();
