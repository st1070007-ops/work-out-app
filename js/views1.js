/* 頁面（一）：首頁、開始訓練、我的課表，以及組數紀錄元件 */
(function () {
  const WT = window.WT;
  const esc = WT.esc, ic = WT.ic, S = WT.S;
  WT.ui = WT.ui || { openSet: null, draft: null, rdraft: null };
  WT.views = WT.views || {};
  WT.actions = WT.actions || {};

  const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

  /* ================= 共用：組數紀錄元件（live＝進行中訓練，edit＝編輯歷史） ================= */
  const fmtSet = (s) => (s.w === '' || s.w == null ? '–' : WT.num(s.w)) + '×' + (s.r === '' || s.r == null ? '–' : WT.num(s.r));

  function effortOptions(v) {
    const rir = S.settings.effort === 'rir';
    const list = rir ? [0, 1, 2, 3, 4, 5] : [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
    return '<option value="">—</option>' + list.map((x) => '<option value="' + x + '"' + (String(v) === String(x) ? ' selected' : '') + '>' + x + '</option>').join('');
  }

  function setRowHtml(ctx, e, ei, s, si, last) {
    const prev = last ? last.sets[si] || null : null;
    const open = WT.ui.openSet === ctx + ':' + ei + '-' + si;
    let h =
      '<div class="set' + (s.done ? ' done' : '') + '" data-si="' + si + '">' +
      '<div class="set-no">' + (si + 1) + '</div>' +
      (prev ? '<button class="set-prev" data-act="set-fillprev" title="帶入上次的重量與次數">' + esc(fmtSet(prev)) + '</button>' : '<div class="set-prev none">—</div>') +
      '<input class="in" inputmode="decimal" data-f="w" value="' + esc(s.w) + '" placeholder="' + (prev && prev.w !== '' ? esc(prev.w) : '0') + '" aria-label="第' + (si + 1) + '組重量(kg)">' +
      '<input class="in" inputmode="numeric" data-f="r" value="' + esc(s.r) + '" placeholder="' + (prev && prev.r !== '' ? esc(prev.r) : '0') + '" aria-label="第' + (si + 1) + '組次數">' +
      '<button class="icon-btn sm' + (open || s.rpe !== '' || s.note ? ' has' : '') + '" data-act="set-more" aria-label="更多">' + ic('more', 18) + '</button>' +
      '<button class="check-btn' + (s.done ? ' on' : '') + '" data-act="set-done" aria-label="完成這組">' + ic('check', 22) + '</button></div>';
    if (open) {
      h += '<div class="set-extra" data-si="' + si + '"><label>' + (S.settings.effort === 'rir' ? 'RIR' : 'RPE') + '<select class="in sm" data-f="rpe">' + effortOptions(s.rpe) + '</select></label>' +
        '<input class="in note" data-f="note" placeholder="這組的備註（選填）" value="' + esc(s.note) + '">' +
        (si > 0 ? '<button class="btn sm ghost" data-act="set-copy">' + ic('copy', 16) + ' 複製上一組</button>' : '') +
        '<button class="btn sm ghost danger-text" data-act="set-del">' + ic('trash', 16) + ' 刪除此組</button></div>';
    }
    return h;
  }

  function entryHtml(ctx, o, e, ei) {
    const ex = WT.getEx(e.exId), name = WT.exName(e.exId, e);
    const last = WT.lastPerf(e.exId, ctx === 'edit' ? o.id : null);
    const note = S.exNotes[e.exId];
    return '<section class="entry" data-ei="' + ei + '">' +
      '<header class="entry-head"><button class="entry-thumb" data-act="ent-info" aria-label="動作詳細">' + WT.imgHtml(ex, 0) + '</button>' +
      '<div class="entry-title" data-act="ent-info"><div class="n">' + esc(name) + '</div><div class="s">' + esc(ex.part) + '・' + esc(WT.EQUIP[ex.equip] || '') + '</div></div>' +
      '<button class="icon-btn" data-act="ent-menu" aria-label="動作選單">' + ic('more') + '</button></header>' +
      (note ? '<button class="exnote" data-act="ent-note">📝 ' + esc(note) + '</button>' : '') +
      '<div class="last-line' + (last ? '' : ' muted') + '">' + (last ? '上次 ' + WT.fmtSlash(last.date) + '：' + esc(last.sets.map(fmtSet).join('、')) : '第一次做這個動作 — 沒有上次紀錄') + '</div>' +
      '<div class="sets-head"><span>組</span><span>上次</span><span>重量 kg</span><span>次數</span><span></span><span>完成</span></div>' +
      e.sets.map((s, si) => setRowHtml(ctx, e, ei, s, si, last)).join('') +
      '<div class="entry-foot"><button class="btn ghost sm block" data-act="set-add">' + ic('plus', 16) + ' 新增一組</button></div></section>';
  }
  WT.entriesHtml = (ctx, o) => '<div class="entries" data-ctx="' + ctx + '">' + o.entries.map((e, ei) => entryHtml(ctx, o, e, ei)).join('') + '</div>';

  /* ---------- 共用動作處理 ---------- */
  function tgt(el) {
    const c = el.closest('[data-ctx]');
    const ctx = c ? c.dataset.ctx : 'live';
    return { ctx, o: ctx === 'live' ? S.active : WT.ui.draft };
  }
  function pos(el) {
    const e = el.closest('[data-ei]'), s = el.closest('[data-si]');
    return { ei: e ? +e.dataset.ei : -1, si: s ? +s.dataset.si : -1 };
  }
  function changed(ctx) { if (ctx === 'live') WT.W.save(); else WT.ui.dirty = true; }
  const A = WT.actions;

  A['set-done'] = (el) => {
    const { ctx, o } = tgt(el), { ei, si } = pos(el);
    if (!o) return;
    const e = o.entries[ei], s = e.sets[si];
    s.done = !s.done;
    if (s.done) {
      const last = WT.lastPerf(e.exId, ctx === 'edit' ? o.id : null), prev = last && last.sets[si];
      if (s.w === '' && prev) s.w = prev.w;
      if (s.r === '' && prev) s.r = prev.r;
      if (ctx === 'live' && S.settings.autoRest) WT.rest.start(e.rest || S.settings.restDefault);
    }
    changed(ctx);
    WT.refresh();
  };
  A['set-add'] = (el) => { const { ctx, o } = tgt(el); WT.ops.addSet(o, pos(el).ei); changed(ctx); WT.refresh(); };
  A['set-del'] = (el) => {
    const { ctx, o } = tgt(el), { ei, si } = pos(el);
    WT.ops.delSet(o, ei, si); WT.ui.openSet = null; changed(ctx); WT.refresh();
  };
  A['set-copy'] = (el) => { const { ctx, o } = tgt(el), { ei, si } = pos(el); WT.ops.copyPrev(o, ei, si); changed(ctx); WT.refresh(); WT.toast('已複製上一組的重量與次數'); };
  A['set-more'] = (el) => {
    const { ctx } = tgt(el), { ei, si } = pos(el), k = ctx + ':' + ei + '-' + si;
    WT.ui.openSet = WT.ui.openSet === k ? null : k;
    WT.refresh();
  };
  A['set-fillprev'] = (el) => {
    const { ctx, o } = tgt(el), { ei, si } = pos(el), e = o.entries[ei];
    const last = WT.lastPerf(e.exId, ctx === 'edit' ? o.id : null), prev = last && last.sets[si];
    if (!prev) return;
    e.sets[si].w = prev.w; e.sets[si].r = prev.r;
    changed(ctx); WT.refresh();
  };
  A['ent-info'] = (el) => { const { o } = tgt(el); WT.lib.openDetail(o.entries[pos(el).ei].exId, {}); };
  A['ent-note'] = (el) => { const { o } = tgt(el); WT.lib.openDetail(o.entries[pos(el).ei].exId, {}); };
  A['ent-add'] = (el) => {
    const { ctx, o } = tgt(el);
    WT.lib.openPicker({ multi: true, title: '新增動作', visual: el.dataset.visual === '1', onDone: (ids) => { WT.ops.addEntries(o, ids); changed(ctx); WT.refresh(); } });
  };
  A['ent-menu'] = (el) => {
    const { ctx, o } = tgt(el), { ei } = pos(el), e = o.entries[ei];
    const items = [
      ['up', '上移', 'up'], ['down', '下移', 'down'],
      ctx === 'live' ? ['rest', '本動作休息時間：' + (e.rest || S.settings.restDefault) + ' 秒', 'timer'] : null,
      ['info', '動作詳細／動作備註', 'info'], ['del', '移除這個動作', 'trash'],
    ].filter(Boolean);
    const sh = WT.openSheet({ title: WT.exName(e.exId, e), html: '<div class="menu">' + items.map((i) => '<button class="menu-item' + (i[0] === 'del' ? ' danger-text' : '') + '" data-m="' + i[0] + '">' + ic(i[2], 20) + '<span>' + esc(i[1]) + '</span></button>').join('') + '</div>' });
    sh.body.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-m]');
      if (!b) return;
      const m = b.dataset.m;
      sh.close();
      if (m === 'up') WT.ops.move(o, ei, -1);
      if (m === 'down') WT.ops.move(o, ei, 1);
      if (m === 'info') { WT.lib.openDetail(e.exId, {}); return; }
      if (m === 'rest') {
        const v = await WT.prompt({ title: '本動作的休息時間（秒）', value: e.rest || S.settings.restDefault, type: 'number', inputmode: 'numeric', ok: '設定' });
        if (v === null) return;
        const n = parseInt(v, 10);
        e.rest = n > 0 ? n : null;
      }
      if (m === 'del') {
        const ok = await WT.confirm({ title: '移除「' + WT.exName(e.exId, e) + '」？', msg: '這個動作已輸入的組數都會一併移除。', ok: '移除', danger: true });
        if (!ok) return;
        WT.ops.delEntry(o, ei);
      }
      changed(ctx);
      WT.refresh();
    });
  };

  // 輸入框（重量/次數/RPE/備註/訓練名稱）：只更新資料，不重繪，避免鍵盤收起
  A.input = (el) => {
    const f = el.dataset.f;
    if (f === 'wname') { if (S.active) { S.active.name = el.value; WT.W.save(); } return; }
    if (f === 'dname') { if (WT.ui.draft) { WT.ui.draft.name = el.value; WT.ui.dirty = true; } return; }
    if (f === 'rname') { if (WT.ui.rdraft) { WT.ui.rdraft.name = el.value; WT.ui.dirty = true; } return; }
    if (f === 'rreps') { const i = +el.closest('[data-ri]').dataset.ri; WT.ui.rdraft.items[i].reps = el.value; WT.ui.dirty = true; return; }
    const { ctx, o } = tgt(el), { ei, si } = pos(el);
    if (!o || ei < 0 || si < 0) return;
    const s = o.entries[ei].sets[si];
    if (f === 'w' || f === 'r') s[f] = WT.parseNum(el.value);
    else if (f === 'rpe') s.rpe = el.value === '' ? '' : +el.value;
    else if (f === 'note') s.note = el.value;
    changed(ctx);
    if (ctx === 'live') WT.updateLive();
  };
  A.selectall = (el) => { try { el.select(); } catch (e) {} };

  /* ================= 開始訓練的共用流程 ================= */
  WT.startFlow = async (opts) => {
    if (S.active) {
      const ok = await WT.confirm({ title: '已有進行中的訓練', msg: '要放棄目前的訓練並開始新的嗎？（目前紀錄將被刪除）', ok: '放棄並開始新的', cancel: '繼續目前訓練', danger: true });
      if (!ok) { WT.go('#/workout'); return; }
      WT.W.discard();
    }
    WT.W.start(opts);
    WT.go('#/workout');
  };
  A['start-free'] = () => WT.startFlow({});
  A['start-routine'] = (el) => WT.startFlow({ routineId: el.dataset.id });
  A['start-repeat'] = (el) => WT.startFlow({ repeatId: el.dataset.id });

  /* ================= 體重快速記錄 ================= */
  WT.weightRowHtml = () => {
    const cur = WT.bodyOn(WT.today()), last = WT.latestField('weight');
    const sub = cur && cur.weight !== '' && cur.weight != null ? '' : last ? '上次 ' + WT.num(last.weight) + ' kg（' + WT.fmtSlash(last.date) + '）' : '';
    const has = cur && cur.weight !== '' && cur.weight != null;
    return '<button class="wt-row' + (has ? ' done' : '') + '" data-act="weight-quick">' + ic('scale', 22) +
      '<span class="wt-main"><b>' + (has ? '今天體重 ' + WT.num(cur.weight) + ' kg' : '記錄今天體重') + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
      '<em>' + (has ? '修改' : '記錄') + '</em></button>';
  };
  A['weight-quick'] = () => {
    const today = WT.today(), cur = WT.bodyOn(today), lw = WT.latestField('weight'), lf = WT.latestField('fat');
    const hasW = cur && cur.weight !== '' && cur.weight != null, hasF = cur && cur.fat !== '' && cur.fat != null;
    const sh = WT.openSheet({
      title: '記錄體重 ' + WT.fmtMD(today), html:
        '<div class="form"><div class="wt-big"><button class="step-lg" data-d="-0.1" aria-label="減 0.1">−</button>' +
        '<div class="wt-input"><input class="input lg" data-w inputmode="decimal" autocomplete="off" value="' + esc(hasW ? cur.weight : '') + '" placeholder="' + esc(lw ? lw.weight : '0.0') + '" aria-label="體重 kg"><span>kg</span></div>' +
        '<button class="step-lg" data-d="0.1" aria-label="加 0.1">＋</button></div>' +
        (lw ? '<div class="muted sm center">上次 ' + WT.num(lw.weight) + ' kg（' + WT.fmtSlash(lw.date) + '）・按 − ＋ 會從上次的數字微調</div>' : '') +
        '<label class="field"><span>體脂率 %（選填）</span><input class="input" data-fat inputmode="decimal" autocomplete="off" value="' + esc(hasF ? cur.fat : '') + '" placeholder="' + esc(lf ? lf.fat : '') + '"></label>' +
        '<p class="muted sm">更多項目（骨骼肌量、圍度）請到「進步 → 身體數據」。同一天再記錄一次會直接更新。</p></div>',
      footer: '<button class="btn primary block" data-save>' + ic('save', 18) + ' 儲存</button>',
    });
    const inp = sh.body.querySelector('[data-w]');
    setTimeout(() => { inp.focus(); inp.select(); }, 260);
    sh.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]');
      if (!b) return;
      const v = parseFloat(String(inp.value).replace(',', '.'));
      const base = isNaN(v) ? (lw ? +lw.weight : 0) : v;
      inp.value = (Math.round((base + parseFloat(b.dataset.d)) * 10) / 10).toFixed(1);
    });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sh.foot.querySelector('[data-save]').click(); });
    sh.foot.querySelector('[data-save]').addEventListener('click', async () => {
      const w = WT.parseNum(inp.value), f = WT.parseNum(sh.body.querySelector('[data-fat]').value);
      if (w === '' || w < 20 || w > 300) { WT.toast('請輸入正確的體重（kg）'); return; }
      const fields = { weight: w };
      if (f !== '') fields.fat = f;
      await WT.logBody(fields, today);
      sh.close();
      WT.toast('已記錄體重 ' + WT.num(w) + ' kg');
      WT.refresh();
    });
  };

  /* ================= 首頁 ================= */
  WT.views.home = {
    title: '首頁',
    render() {
      const today = WT.today(), tw = WT.thisWeek();
      const h = new Date().getHours();
      const greet = h < 5 ? '夜深了' : h < 11 ? '早安' : h < 14 ? '午安' : h < 18 ? '下午好' : '晚安';
      const dayNames = ['一', '二', '三', '四', '五', '六', '日'];
      const todayIdx = (new Date().getDay() + 6) % 7;
      const last = S.workouts[0];
      const a = S.active;
      let out = '<div class="page-pad">';
      out += '<div class="hello"><div class="date">' + WT.fmtFull(today) + '</div><h1>' + greet + '，今天要練什麼？</h1></div>';

      // 備份提醒
      if (S.workouts.length >= 3 && !WT.demo.has()) {
        const lb = S.settings.lastBackup;
        const days = lb ? Math.floor((Date.now() - lb) / 86400000) : null;
        if (days === null || days >= 30) out += '<a class="notice" href="#/settings">' + ic('download', 18) + '<span>' + (days === null ? '還沒有備份過資料' : '已經 ' + days + ' 天沒有備份') + '，資料只存在這個瀏覽器，建議匯出備份 ›</span></a>';
      }

      // 本週總覽
      out += '<div class="card hero"><div class="hero-top"><div><div class="big-num">' + tw.count + '<small> 次訓練</small></div><div class="muted">本週（週一起算）</div></div>' +
        '<div class="hero-right"><div><b>' + WT.num(tw.volume) + '</b><small> kg</small></div><div class="muted">本週總量</div></div></div>' +
        '<div class="week-dots">' + dayNames.map((n, i) => '<div class="wd' + (tw.days[i] ? ' on' : '') + (i === todayIdx ? ' today' : '') + '"><i>' + (tw.days[i] ? ic('check', 14) : '') + '</i><span>' + n + '</span></div>').join('') + '</div></div>';

      // 主要行動
      if (a) {
        out += '<a class="btn primary block xl" href="#/workout">' + ic('play', 22) + ' 繼續訓練 <span class="btn-sub" data-home-elapsed>' + WT.fmtDur(WT.W.elapsed()) + '</span></a>';
      } else {
        out += '<button class="btn primary block xl" data-act="start-free">' + ic('plus', 22) + ' 開始訓練</button>';
      }

      out += WT.weightRowHtml();

      // 快速入口：課表
      out += '<div class="sec-head"><h2>我的課表</h2><a href="#/routines">全部 ›</a></div>';
      if (S.routines.length) {
        out += '<div class="hscroll">' + S.routines.slice(0, 8).map((r) =>
          '<button class="rcard" data-act="start-routine" data-id="' + esc(r.id) + '"><b>' + esc(r.name) + '</b><span>' + r.items.length + ' 個動作</span><em>' + ic('play', 14) + ' 開始</em></button>').join('') + '</div>';
      } else {
        out += '<a class="card link-card" href="#/routines/edit/new">' + ic('plus', 20) + '<span>建立第一份課表（例如：推日、拉日、腿日）</span></a>';
      }

      // 圖鑑入口
      out += '<a class="visual-banner" href="#/library/visual">' + ic('eye', 22) + '<span><b>不知道器材名稱？看圖片選擇</b><small>依外觀與使用姿勢，用圖片找到動作</small></span>' + ic('right', 18) + '</a>';

      if (!last) {
        out += '<div class="empty card"><div class="empty-ic">' + ic('dumbbell', 40) + '</div><h3>歡迎使用</h3><p>還沒有任何訓練紀錄。你可以直接開始第一次訓練，<br>或先載入示範資料體驗各項功能（隨時可清除）。</p>' +
          '<div class="row2"><button class="btn ghost" data-act="demo-load">載入示範資料</button><a class="btn ghost" href="#/library">瀏覽動作圖鑑</a></div></div>';
      } else {
        const st = WT.wStats(last);
        out += '<div class="sec-head"><h2>最近一次訓練</h2><a href="#/history">歷史 ›</a></div>';
        out += '<a class="card last-card" href="#/history/' + esc(last.id) + '"><div class="lc-top"><div><div class="lc-name">' + esc(WT.wTitle(last)) + '</div><div class="muted">' + WT.fmtMDW(last.date) + '・' + (WT.daysBetween(last.date, today) === 0 ? '今天' : WT.daysBetween(last.date, today) + ' 天前') + '</div></div>' + ic('right', 20) + '</div>' +
          '<div class="stats3"><div><b>' + WT.num(st.volume) + '</b><small>總量 kg</small></div><div><b>' + st.exCount + '</b><small>動作</small></div><div><b>' + st.sets + '</b><small>組數</small></div></div>' +
          '<div class="ex-list">' + last.entries.slice(0, 4).map((e) => '<div><span>' + esc(WT.exName(e.exId, e)) + '</span><em>' + e.sets.length + ' 組</em></div>').join('') + (last.entries.length > 4 ? '<div class="muted">… 還有 ' + (last.entries.length - 4) + ' 個動作</div>' : '') + '</div></a>';
        const rest = S.workouts.slice(1, 5);
        if (rest.length) {
          out += '<div class="sec-head"><h2>最近的訓練紀錄</h2></div><div class="list">' + rest.map((w) => {
            const s2 = WT.wStats(w);
            return '<a class="row-item" href="#/history/' + esc(w.id) + '"><div class="ri-date"><b>' + WT.fmtSlash(w.date) + '</b><small>週' + WT.WD[WT.parseYmd(w.date).getDay()] + '</small></div><div class="ri-main"><div>' + esc(WT.wTitle(w)) + '</div><small>' + esc(WT.partsLabel(w, 3)) + '・' + s2.exCount + ' 動作・' + WT.num(s2.volume) + ' kg</small></div>' + ic('right', 18) + '</a>';
          }).join('') + '</div>';
        }
      }
      out += '<p class="foot-note">資料只儲存在這個瀏覽器（本機），不會自動同步到其他裝置。換手機或電腦前，請到「設定」匯出備份。</p></div>';
      return out;
    },
  };
  A['demo-load'] = async () => {
    const n = await WT.demo.load();
    WT.toast('已載入示範資料（' + n + ' 次訓練），可在「設定」清除');
    WT.refresh();
  };

  /* ================= 開始訓練 ================= */
  WT.views.workout = {
    title: '訓練',
    render() {
      const a = S.active;
      if (!a) return startScreen();
      return liveScreen(a);
    },
  };

  function startScreen() {
    let h = '<div class="page-pad"><div class="hello"><h1>開始訓練</h1><div class="muted">選擇課表，或直接自由訓練</div></div>';
    h += '<button class="card big-start" data-act="start-free"><span class="bs-ic">' + ic('plus', 30) + '</span><span><b>自由訓練</b><small>空白開始，隨時搜尋或看圖加入動作</small></span>' + ic('right', 20) + '</button>';
    h += '<div class="sec-head"><h2>使用課表</h2><a href="#/routines">管理 ›</a></div>';
    if (S.routines.length) {
      h += '<div class="list">' + S.routines.map((r) => {
        const names = r.items.slice(0, 3).map((i) => WT.exName(i.exId, i)).join('、');
        return '<div class="card routine-row"><div class="rr-main"><b>' + esc(r.name) + '</b><small>' + r.items.length + ' 個動作・' + r.items.reduce((a, i) => a + (+i.sets || 0), 0) + ' 組</small><small class="clip">' + esc(names) + (r.items.length > 3 ? '…' : '') + '</small></div><button class="btn primary sm" data-act="start-routine" data-id="' + esc(r.id) + '">' + ic('play', 16) + ' 開始</button></div>';
      }).join('') + '</div>';
    } else {
      h += '<a class="card link-card" href="#/routines/edit/new">' + ic('plus', 20) + '<span>還沒有課表，建立一份（推日、拉日、腿日…）</span></a>';
    }
    const recent = S.workouts.slice(0, 3);
    if (recent.length) {
      h += '<div class="sec-head"><h2>再做一次</h2></div><div class="list">' + recent.map((w) => '<div class="card routine-row"><div class="rr-main"><b>' + esc(WT.wTitle(w)) + '</b><small>' + WT.fmtMDW(w.date) + '・' + w.entries.length + ' 個動作</small></div><button class="btn ghost sm" data-act="start-repeat" data-id="' + esc(w.id) + '">重複</button></div>').join('') + '</div>';
    }
    return h + '</div>';
  }

  function liveScreen(a) {
    const paused = WT.W.paused();
    let h = '<div class="page-pad no-top">';
    h += '<div class="wk-head"><input class="wk-name" data-f="wname" placeholder="訓練名稱（選填）" value="' + esc(a.name) + '" aria-label="訓練名稱">' +
      '<div class="wk-bar"><div><small>時間</small><b data-elapsed>' + WT.fmtDur(WT.W.elapsed()) + '</b></div><div><small>總量 kg</small><b data-vol>0</b></div><div><small>已完成組數</small><b data-sets>0</b></div></div>' +
      '<div class="wk-actions"><button class="btn ghost sm" data-act="wk-pause">' + ic(paused ? 'play' : 'pause', 16) + (paused ? ' 繼續' : ' 暫停') + '</button>' +
      '<button class="btn ghost sm" data-act="rest-cfg">' + ic('timer', 16) + ' 休息 ' + S.settings.restDefault + ' 秒</button>' +
      '<button class="btn primary sm" data-act="wk-finish">完成訓練</button></div></div>';
    h += WT.weightRowHtml();
    if (paused) h += '<div class="paused-banner">訓練已暫停，計時停止。<button class="btn sm primary" data-act="wk-pause">繼續</button></div>';
    if (!a.entries.length) {
      h += '<div class="empty card"><div class="empty-ic">' + ic('dumbbell', 40) + '</div><h3>加入今天的第一個動作</h3><p>用名稱搜尋，或直接看圖片挑選器材</p>' +
        '<button class="btn primary block" data-act="ent-add">' + ic('search', 18) + ' 搜尋／選擇動作</button>' +
        '<button class="btn ghost block" data-act="ent-add" data-visual="1">' + ic('eye', 18) + ' 不知道名稱？看圖片選擇</button></div>';
    } else {
      h += WT.entriesHtml('live', a);
      h += '<div class="add-row"><button class="btn primary block" data-act="ent-add">' + ic('plus', 18) + ' 新增動作</button><button class="btn ghost" data-act="ent-add" data-visual="1" aria-label="看圖片選擇">' + ic('eye', 20) + '</button></div>';
    }
    h += '<button class="btn ghost block danger-text" data-act="wk-discard">取消這次訓練</button></div>';
    return h;
  }
  WT.views.workout.mount = () => { WT.updateLive(); };

  WT.updateLive = () => {
    const st = WT.W.liveStats();
    const v = WT.$('[data-vol]'), s = WT.$('[data-sets]');
    if (v) v.textContent = WT.num(st.volume);
    if (s) s.textContent = st.sets;
  };

  A['wk-pause'] = () => { WT.W.togglePause(); WT.refresh(); };
  A['wk-discard'] = async () => {
    const ok = await WT.confirm({ title: '取消這次訓練？', msg: '目前輸入的所有紀錄都會被刪除，無法復原。', ok: '刪除並取消', cancel: '繼續訓練', danger: true });
    if (ok) { WT.W.discard(); WT.go('#/home'); }
  };
  A['rest-cfg'] = () => {
    const opts = [30, 45, 60, 90, 120, 180, 240];
    const sh = WT.openSheet({
      title: '組間休息計時', html:
        '<div class="form"><div class="field"><span>預設休息時間</span><div class="chips wrap" data-presets>' + opts.map((s) => '<button class="chip' + (S.settings.restDefault === s ? ' on' : '') + '" data-s="' + s + '">' + s + ' 秒</button>').join('') + '</div></div>' +
        '<label class="field"><span>自訂秒數</span><input class="input" type="number" inputmode="numeric" data-custom placeholder="例如 75" min="5" max="1800"></label>' +
        '<label class="switch"><input type="checkbox" data-auto' + (S.settings.autoRest ? ' checked' : '') + '><span>完成一組後自動開始休息倒數</span></label></div>',
      footer: '<button class="btn primary block" data-ok>完成</button>',
    });
    sh.body.addEventListener('click', (e) => {
      const c = e.target.closest('[data-s]');
      if (c) { S.settings.restDefault = +c.dataset.s; sh.body.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === c)); }
    });
    sh.foot.querySelector('[data-ok]').addEventListener('click', () => {
      const cv = parseInt(sh.body.querySelector('[data-custom]').value, 10);
      if (cv >= 5) S.settings.restDefault = Math.min(1800, cv);
      S.settings.autoRest = sh.body.querySelector('[data-auto]').checked;
      WT.saveSettings();
      sh.close();
      WT.refresh();
    });
  };
  A['rest-minus'] = () => { WT.rest.adjust(-15); WT.tick && WT.tick(true); };
  A['rest-plus'] = () => { WT.rest.adjust(15); WT.tick && WT.tick(true); };
  A['rest-skip'] = () => { WT.rest.stop(); WT.tick && WT.tick(true); };

  A['wk-finish'] = async () => {
    const a = S.active;
    if (!a) return;
    const done = WT.W.doneCount(), undone = WT.W.unfinished();
    if (!done) {
      const ok = await WT.confirm({ title: '還沒有完成任何一組', msg: '要放棄這次訓練嗎？（也可以回去勾選完成的組數）', ok: '放棄訓練', cancel: '繼續訓練', danger: true });
      if (ok) { WT.W.discard(); WT.go('#/home'); }
      return;
    }
    const st = WT.W.liveStats();
    const sh = WT.openSheet({
      title: '完成訓練', html:
        '<div class="form"><label class="field"><span>訓練名稱</span><input class="input" data-name value="' + esc(a.name || WT.partsLabel({ entries: a.entries.map((e) => ({ exId: e.exId, sets: e.sets })) }) || '自由訓練') + '"></label>' +
        '<div class="stats4"><div><b>' + WT.fmtDurShort(WT.W.elapsed()) + '</b><small>時間</small></div><div><b>' + WT.num(st.volume) + '</b><small>總量 kg</small></div><div><b>' + st.exCount + '</b><small>動作數</small></div><div><b>' + st.sets + '</b><small>完成組數</small></div></div>' +
        (undone ? '<div class="warn-box">還有 ' + undone + ' 組尚未勾選完成，儲存時這些組會被移除。</div>' : '') + '</div>',
      footer: '<button class="btn primary block" data-save>儲存訓練</button><button class="btn ghost block" data-sheet-close>繼續訓練</button>',
    });
    sh.foot.querySelector('[data-save]').addEventListener('click', async (e) => {
      e.target.disabled = true;
      const name = sh.body.querySelector('[data-name]').value;
      const res = await WT.W.finalize(name);
      sh.close();
      WT.go('#/home');
      summarySheet(res);
    });
  };

  function summarySheet(res) {
    const w = res.workout, st = WT.wStats(w);
    const prHtml = res.prs.length
      ? '<div class="pr-box"><h3>' + ic('trophy', 20) + ' 新紀錄！</h3>' + res.prs.map((p) => {
        const nm = esc(WT.exName(p.exId, w.entries.find((e) => e.exId === p.exId)));
        const txt = p.type === 'weight' ? WT.num(p.value) + ' kg × ' + p.reps + '（原 ' + WT.num(p.prev) + ' kg）' : p.type === '1rm' ? '預估 1RM ' + WT.num(p.value) + ' kg（原 ' + WT.num(p.prev) + '）' : p.value + ' 下（原 ' + p.prev + '）';
        return '<div class="pr-row"><b>' + nm + '</b><span>' + txt + '</span></div>';
      }).join('') + '</div>'
      : '';
    const sh = WT.openSheet({
      title: '訓練完成', html:
        '<div class="summary"><div class="done-ic">' + ic('check', 34) + '</div><h2>' + esc(w.name) + '</h2><div class="muted">' + WT.fmtMDW(w.date) + '</div>' +
        '<div class="stats4"><div><b>' + WT.fmtDurShort(w.durationSec) + '</b><small>時間</small></div><div><b>' + WT.num(st.volume) + '</b><small>總量 kg</small></div><div><b>' + st.exCount + '</b><small>動作數</small></div><div><b>' + st.sets + '</b><small>組數</small></div></div>' + prHtml + '</div>',
      footer: (w.routineId ? '' : '<button class="btn ghost block" data-saveroutine>' + ic('list', 18) + ' 把這次訓練存成課表</button>') + '<button class="btn primary block" data-sheet-close>完成</button>',
    });
    const b = sh.foot.querySelector('[data-saveroutine]');
    if (b) b.addEventListener('click', async () => {
      const r = WT.routineFromWorkout(w);
      await WT.saveRoutine(r);
      b.remove();
      WT.toast('已存成課表「' + r.name + '」');
    });
  }

  /* ================= 我的課表 ================= */
  WT.views.routines = {
    title: '我的課表',
    render() {
      let h = '<div class="page-pad"><div class="hello row-between"><div><h1>我的課表</h1><div class="muted">依照訓練日建立，開始訓練時一鍵載入</div></div></div>';
      h += '<a class="btn primary block" href="#/routines/edit/new">' + ic('plus', 18) + ' 新增課表</a>';
      if (!S.routines.length) {
        h += '<div class="empty card"><div class="empty-ic">' + ic('list', 40) + '</div><h3>還沒有課表</h3><p>例如「A 日：胸部、三頭肌」「B 日：背部、二頭肌」<br>也可以完成一次訓練後，把它存成課表。</p></div>';
      } else {
        h += '<div class="list">' + S.routines.map((r) => {
          const parts = Array.from(new Set(r.items.map((i) => WT.getEx(i.exId).part))).slice(0, 4).join('、');
          return '<div class="card routine-card"><div class="rc-top"><div><b>' + esc(r.name) + (r.demo ? ' <span class="badge">示範</span>' : '') + '</b><small>' + r.items.length + ' 個動作・' + r.items.reduce((a, i) => a + (+i.sets || 0), 0) + ' 組' + (parts ? '・' + esc(parts) : '') + '</small></div></div>' +
            '<div class="rc-items">' + r.items.slice(0, 5).map((i) => '<span>' + esc(WT.exName(i.exId, i)) + ' <em>' + i.sets + '×' + esc(i.reps) + '</em></span>').join('') + (r.items.length > 5 ? '<span class="muted">+' + (r.items.length - 5) + '</span>' : '') + '</div>' +
            '<div class="rc-actions"><button class="btn primary sm" data-act="start-routine" data-id="' + esc(r.id) + '">' + ic('play', 16) + ' 開始</button>' +
            '<a class="btn ghost sm" href="#/routines/edit/' + esc(r.id) + '">' + ic('edit', 16) + ' 編輯</a>' +
            '<button class="btn ghost sm" data-act="routine-copy" data-id="' + esc(r.id) + '">' + ic('copy', 16) + ' 複製</button>' +
            '<button class="btn ghost sm danger-text" data-act="routine-del" data-id="' + esc(r.id) + '">' + ic('trash', 16) + '</button></div></div>';
        }).join('') + '</div>';
      }
      return h + '</div>';
    },
  };
  A['routine-copy'] = async (el) => {
    const r = S.routines.find((x) => x.id === el.dataset.id);
    if (!r) return;
    const c = WT.clone(r);
    c.id = WT.uid('r_'); c.name = r.name + '（複製）'; delete c.demo; c.createdAt = Date.now();
    await WT.saveRoutine(c);
    WT.toast('已複製課表');
    WT.refresh();
  };
  A['routine-del'] = async (el) => {
    const r = S.routines.find((x) => x.id === el.dataset.id);
    if (!r) return;
    const ok = await WT.confirm({ title: '刪除課表「' + r.name + '」？', msg: '只會刪除課表本身，已完成的訓練紀錄不受影響。', ok: '刪除', danger: true });
    if (ok) { await WT.deleteRoutine(r.id); WT.toast('已刪除課表'); WT.refresh(); }
  };

  /* ---------- 課表編輯 ---------- */
  WT.views.routineEdit = {
    title: '編輯課表',
    back: '#/routines',
    render(params) {
      const id = params.id;
      if (!WT.ui.rdraft || WT.ui.rdraft.key !== id) {
        const src = id === 'new' ? null : S.routines.find((r) => r.id === id);
        if (id !== 'new' && !src) return '<div class="page-pad"><div class="empty card"><p>找不到這份課表</p><a class="btn primary" href="#/routines">回課表列表</a></div></div>';
        WT.ui.rdraft = src ? Object.assign(WT.clone(src), { key: id }) : { key: 'new', id: WT.uid('r_'), name: '', items: [], createdAt: Date.now() };
        WT.ui.dirty = false;
      }
      const d = WT.ui.rdraft;
      let h = '<div class="page-pad"><label class="field"><span>課表名稱</span><input class="input lg" data-f="rname" placeholder="例如：A 日｜胸部、三頭肌" value="' + esc(d.name) + '"></label>';
      if (!d.items.length) h += '<div class="empty card"><p>還沒有動作，先加入幾個吧</p></div>';
      h += '<div class="list">' + d.items.map((it, i) => {
        const ex = WT.getEx(it.exId);
        return '<div class="card ritem" data-ri="' + i + '"><div class="ri-top"><div class="entry-thumb sm">' + WT.imgHtml(ex, 0) + '</div><div class="entry-title"><div class="n">' + esc(WT.exName(it.exId, it)) + '</div><div class="s">' + esc(ex.part) + '・' + esc(WT.EQUIP[ex.equip] || '') + '</div></div>' +
          '<button class="icon-btn sm" data-act="ri-up" aria-label="上移">' + ic('up', 18) + '</button><button class="icon-btn sm" data-act="ri-down" aria-label="下移">' + ic('down', 18) + '</button><button class="icon-btn sm danger-text" data-act="ri-del" aria-label="移除">' + ic('trash', 18) + '</button></div>' +
          '<div class="ri-fields"><div class="stepper"><span>組數</span><button data-act="ri-sets-" aria-label="減少">−</button><b>' + it.sets + '</b><button data-act="ri-sets+" aria-label="增加">＋</button></div>' +
          '<label class="field inline"><span>目標次數</span><input class="in" data-f="rreps" value="' + esc(it.reps) + '" placeholder="8-12" inputmode="text"></label></div></div>';
      }).join('') + '</div>';
      h += '<div class="add-row"><button class="btn primary block" data-act="ri-add">' + ic('plus', 18) + ' 新增動作</button><button class="btn ghost" data-act="ri-add" data-visual="1" aria-label="看圖片選擇">' + ic('eye', 20) + '</button></div>';
      h += '<div class="sticky-save"><button class="btn ghost" data-act="ri-cancel">取消</button><button class="btn primary" data-act="ri-save">' + ic('save', 18) + ' 儲存課表</button></div></div>';
      return h;
    },
  };
  const riIdx = (el) => +el.closest('[data-ri]').dataset.ri;
  A['ri-up'] = (el) => { const d = WT.ui.rdraft, i = riIdx(el); if (i > 0) { [d.items[i - 1], d.items[i]] = [d.items[i], d.items[i - 1]]; WT.ui.dirty = true; WT.refresh(); } };
  A['ri-down'] = (el) => { const d = WT.ui.rdraft, i = riIdx(el); if (i < d.items.length - 1) { [d.items[i + 1], d.items[i]] = [d.items[i], d.items[i + 1]]; WT.ui.dirty = true; WT.refresh(); } };
  A['ri-del'] = (el) => { WT.ui.rdraft.items.splice(riIdx(el), 1); WT.ui.dirty = true; WT.refresh(); };
  A['ri-sets+'] = (el) => { const it = WT.ui.rdraft.items[riIdx(el)]; it.sets = Math.min(20, it.sets + 1); WT.ui.dirty = true; WT.refresh(); };
  A['ri-sets-'] = (el) => { const it = WT.ui.rdraft.items[riIdx(el)]; it.sets = Math.max(1, it.sets - 1); WT.ui.dirty = true; WT.refresh(); };
  A['ri-add'] = (el) => {
    WT.lib.openPicker({ multi: true, title: '新增動作到課表', visual: el.dataset.visual === '1', onDone: (ids) => {
      ids.forEach((id) => {
        const last = WT.lastPerf(id);
        WT.ui.rdraft.items.push({ exId: id, nm: WT.getEx(id).zh, sets: last ? last.sets.length : 3, reps: last && last.sets[0] && last.sets[0].r !== '' ? String(last.sets[0].r) : '10' });
      });
      WT.ui.dirty = true; WT.refresh();
    } });
  };
  A['ri-save'] = async () => {
    const d = WT.ui.rdraft;
    if (!d.items.length) { WT.toast('請至少加入一個動作'); return; }
    const rec = { id: d.id, name: (d.name || '').trim() || '新課表', items: d.items.map((i) => ({ exId: i.exId, nm: i.nm, sets: i.sets, reps: String(i.reps || '10') })), createdAt: d.createdAt || Date.now() };
    if (d.demo) rec.demo = true;
    await WT.saveRoutine(rec);
    WT.ui.rdraft = null; WT.ui.dirty = false;
    WT.toast('已儲存課表');
    WT.go('#/routines');
  };
  A['ri-cancel'] = async () => {
    if (WT.ui.dirty) {
      const ok = await WT.confirm({ title: '放棄尚未儲存的修改？', ok: '放棄修改', cancel: '繼續編輯', danger: true });
      if (!ok) return;
    }
    WT.ui.rdraft = null; WT.ui.dirty = false;
    WT.go('#/routines');
  };
})();
