/* 器材與動作圖鑑：圖片、瀏覽/篩選、看圖選擇、動作詳細、自訂動作、動作選擇器 */
(function () {
  const WT = window.WT;
  const esc = WT.esc;

  /* ================= 圖片：載入、修正、替代圖 ================= */
  WT.placeholder = (ex) => {
    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#262d37'/><stop offset='1' stop-color='#14181d'/></linearGradient></defs>" +
      "<rect width='400' height='300' fill='url(#g)'/><g stroke='#b8f23a' stroke-width='10' stroke-linecap='round' fill='none' opacity='.9'><path d='M150 95v60M250 95v60M120 110v30M280 110v30M150 125h100'/></g>" +
      "<text x='200' y='205' text-anchor='middle' font-size='24' font-family='sans-serif' fill='#eef1f5'>" + esc(ex.zh) + "</text>" +
      "<text x='200' y='238' text-anchor='middle' font-size='16' font-family='sans-serif' fill='#8e97a6'>" + esc(WT.EQUIP[ex.equip] || '') + '・' + esc(ex.part || '') + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  WT.imgHtml = (ex, frame, cls) => {
    frame = frame || 0;
    cls = cls || '';
    if (ex.photo) return '<img class="' + cls + '" src="' + ex.photo + '" alt="' + esc(ex.zh) + '">';
    if (ex.custom || ex.missing) return '<img class="' + cls + '" src="' + WT.placeholder(ex) + '" alt="">';
    return '<img class="' + cls + '" loading="lazy" decoding="async" src="' + WT.IMG_BASE + WT.dbId(ex.dbn) + '/' + frame + '.jpg" data-exid="' + ex.id + '" data-frame="' + frame + '" alt="' + esc(ex.zh) + '">';
  };

  // 若某張內建圖載入失敗：下載一次圖片資料庫索引（只存名稱與 id，約 50KB），用名稱比對重新找檔名；仍失敗就顯示替代圖
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  let dbIndex = null, indexPromise = null, indexFailedAt = 0;
  function buildIndex(list) {
    const byNorm = new Map(), entries = [];
    list.forEach((p) => {
      byNorm.set(norm(p[1]), p[0]);
      entries.push({ id: p[0], words: new Set(String(p[1]).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)) });
    });
    return { byNorm, entries };
  }
  function loadIndex() {
    if (dbIndex) return Promise.resolve(dbIndex);
    if (indexPromise) return indexPromise;
    if (Date.now() - indexFailedAt < 5 * 60 * 1000) return Promise.resolve(null);
    indexPromise = (async () => {
      try {
        let cached = await WT.db.getMeta('dbIndex');
        if (!cached || Date.now() - cached.t > 30 * 86400000) {
          const r = await fetch('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json');
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const j = await r.json();
          cached = { t: Date.now(), list: j.map((x) => [x.id, x.name]) };
          WT.db.setMeta('dbIndex', cached);
        }
        dbIndex = buildIndex(cached.list);
        return dbIndex;
      } catch (e) {
        indexFailedAt = Date.now();
        return null;
      } finally {
        indexPromise = null;
      }
    })();
    return indexPromise;
  }
  function resolveId(ex, idx) {
    const a = idx.byNorm.get(norm(ex.dbn)) || idx.byNorm.get(norm(ex.en));
    if (a) return a;
    const w = new Set(String(ex.dbn).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
    let best = null, bs = 0;
    idx.entries.forEach((e) => {
      let inter = 0;
      w.forEach((x) => { if (e.words.has(x)) inter++; });
      const sc = inter / (w.size + e.words.size - inter);
      if (sc > bs) { bs = sc; best = e.id; }
    });
    return bs >= 0.6 ? best : null;
  }
  document.addEventListener('error', async (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.exid) return;
    const ex = WT.getEx(img.dataset.exid), frame = img.dataset.frame || '0';
    if (img.dataset.fixed === '1') {
      if (frame === '1') img.classList.add('gone'); else img.src = WT.placeholder(ex);
      return;
    }
    img.dataset.fixed = '1';
    const idx = await loadIndex();
    if (idx) {
      const id = resolveId(ex, idx);
      if (id) {
        const url = WT.IMG_BASE + id + '/' + frame + '.jpg';
        if (!img.src.endsWith(id + '/' + frame + '.jpg')) { img.src = url; return; }
      }
    }
    if (frame === '1') img.classList.add('gone'); else img.src = WT.placeholder(ex);
  }, true);

  /* ================= 瀏覽器元件 ================= */
  function makeBrowser(root, cfg) {
    let st = { q: '', scope: 'all', part: '全部', equip: '全部', posture: '全部', visual: !!cfg.visual, sel: new Set(cfg.selected || []) };
    if (cfg.persist) {
      // 頁面模式：重新整理畫面時保留搜尋與篩選
      if (WT.ui.libState) { st = WT.ui.libState; if (cfg.visual) st.visual = true; }
      else WT.ui.libState = st;
    }
    const chip = (row, val, label, on) => '<button class="chip' + (on ? ' on' : '') + '" data-row="' + row + '" data-val="' + esc(val) + '">' + esc(label) + '</button>';

    root.innerHTML =
      '<div class="lib-head">' +
        '<div class="searchbox">' + WT.ic('search', 18) + '<input class="input" type="search" data-q placeholder="搜尋動作（中文／英文）" autocomplete="off"></div>' +
        '<div data-banner></div>' +
        '<div class="chips" data-chips="posture" hidden></div>' +
        '<div class="chips" data-chips="scope"></div>' +
        '<div class="chips" data-chips="part"></div>' +
        '<div class="chips" data-chips="equip"></div>' +
      '</div><div class="lib-count" data-count></div><div class="lib-grid" data-grid></div>';

    const q = (s) => root.querySelector(s);
    function renderChips() {
      q('[data-chips="scope"]').innerHTML = [['all', '全部'], ['fav', '常用'], ['custom', '我的自訂']].map((x) => chip('scope', x[0], x[1], st.scope === x[0])).join('');
      q('[data-chips="part"]').innerHTML = chip('part', '全部', '全部部位', st.part === '全部') + WT.PARTS.map((p) => chip('part', p, p, st.part === p)).join('');
      q('[data-chips="equip"]').innerHTML = chip('equip', '全部', '全部器材', st.equip === '全部') + Object.keys(WT.EQUIP).map((k) => chip('equip', k, WT.EQUIP[k], st.equip === k)).join('');
      const pr = q('[data-chips="posture"]');
      pr.hidden = !st.visual;
      pr.innerHTML = chip('posture', '全部', '你怎麼用？全部', st.posture === '全部') + Object.keys(WT.POSTURE).map((k) => chip('posture', k, WT.POSTURE[k], st.posture === k)).join('');
      q('[data-banner]').innerHTML = st.visual
        ? '<div class="visual-note"><div><b>看圖選擇模式</b>　照著畫面比對器材的外觀與使用姿勢，找到後點圖片看詳細，再按「選擇」。</div><button class="btn sm ghost" data-a="visual">返回一般列表</button></div>'
        : '<button class="visual-banner" data-a="visual">' + WT.ic('eye', 22) + '<span><b>不知道名稱？看圖片選擇</b><small>依器材外觀與使用姿勢，直接用圖片找</small></span>' + WT.ic('right', 18) + '</button>';
    }
    function filtered() {
      const kw = st.q.trim().toLowerCase();
      const bests = st.scope === 'fav' ? WT.bests() : null;
      let arr = WT.allEx().filter((ex) => {
        if (st.scope === 'custom' && !ex.custom) return false;
        if (st.scope === 'fav' && !bests[ex.id]) return false;
        if (st.part !== '全部' && ex.part !== st.part) return false;
        if (st.equip !== '全部' && ex.equip !== st.equip) return false;
        if (st.visual && st.posture !== '全部' && ex.posture !== st.posture) return false;
        if (kw) {
          const hay = (ex.zh + ' ' + (ex.en || '') + ' ' + ex.part + ' ' + (WT.EQUIP[ex.equip] || '') + ' ' + (ex.look || '') + ' ' + (ex.sec || []).join(' ')).toLowerCase();
          if (!kw.split(/\s+/).every((w) => hay.includes(w))) return false;
        }
        return true;
      });
      if (st.scope === 'fav') arr.sort((a, b) => bests[b.id].sessions - bests[a.id].sessions);
      else arr = arr.filter((e) => e.custom).concat(arr.filter((e) => !e.custom));
      return arr;
    }
    function card(ex) {
      const sel = cfg.multi && st.sel.has(ex.id);
      return '<div class="ex-card' + (st.visual ? ' big' : '') + (sel ? ' sel' : '') + '" data-id="' + esc(ex.id) + '" role="button" tabindex="0">' +
        '<div class="ex-img">' + WT.imgHtml(ex, 0) + (ex.custom ? '<span class="badge-custom">自訂</span>' : '') +
        (sel ? '<span class="check">' + WT.ic('check', 18) + '</span>' : '') +
        '<button class="info-btn" data-info="' + esc(ex.id) + '" aria-label="查看詳細">' + WT.ic('info', 18) + '</button></div>' +
        '<div class="ex-meta"><div class="ex-zh">' + esc(ex.zh) + '</div><div class="ex-en">' + esc(ex.en || '') + '</div>' +
        (st.visual && ex.look ? '<div class="ex-look">' + esc(ex.look) + '</div>' : '') +
        '<div class="tags"><span>' + esc(ex.part) + '</span><span>' + esc(WT.EQUIP[ex.equip] || '') + '</span></div></div></div>';
    }
    function renderGrid() {
      const arr = filtered();
      q('[data-count]').textContent = '共 ' + arr.length + ' 個動作' + (cfg.multi && st.sel.size ? '・已選 ' + st.sel.size : '');
      const g = q('[data-grid]');
      g.className = 'lib-grid' + (st.visual ? ' big' : '');
      g.innerHTML = arr.length
        ? arr.map(card).join('')
        : '<div class="empty"><p>找不到符合的動作</p><button class="btn primary" data-a="custom">' + WT.ic('plus', 18) + ' 新增自訂動作</button></div>';
    }
    function refreshAll() { renderChips(); renderGrid(); }
    refreshAll();

    const inp = q('[data-q]');
    inp.value = st.q;
    let t;
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st.q = inp.value; renderGrid(); }, 120); });

    function openInfo(id) {
      WT.lib.openDetail(id, cfg.mode === 'pick' ? {
        primaryLabel: cfg.multi ? (st.sel.has(id) ? '取消選取' : '選取這個動作') : '選擇這個動作',
        onPrimary: () => {
          if (cfg.multi) { st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); renderGrid(); cfg.onChange && cfg.onChange(st.sel); }
          else cfg.onPick(id);
        },
        closeOnPrimary: true,
      } : cfg.detailOpts && cfg.detailOpts(id));
    }
    root.addEventListener('click', (e) => {
      const chipEl = e.target.closest('.chip[data-row]');
      if (chipEl) { st[chipEl.dataset.row] = chipEl.dataset.val; refreshAll(); return; }
      const a = e.target.closest('[data-a]');
      if (a) {
        if (a.dataset.a === 'visual') { st.visual = !st.visual; if (!st.visual) st.posture = '全部'; refreshAll(); root.scrollIntoView && root.closest('.sheet-body') && (root.closest('.sheet-body').scrollTop = 0); }
        if (a.dataset.a === 'custom') WT.lib.openCustomForm(null, (ex) => { if (cfg.mode === 'pick') { if (cfg.multi) { st.sel.add(ex.id); cfg.onChange && cfg.onChange(st.sel); } else { cfg.onPick(ex.id); return; } } renderGrid(); });
        return;
      }
      const info = e.target.closest('[data-info]');
      if (info) { e.stopPropagation(); openInfo(info.dataset.info); return; }
      const c = e.target.closest('.ex-card');
      if (!c) return;
      const id = c.dataset.id;
      if (cfg.mode === 'pick') {
        if (cfg.multi) { st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); renderGrid(); cfg.onChange && cfg.onChange(st.sel); }
        else cfg.onPick(id);
      } else openInfo(id);
    });
    root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('ex-card')) { e.preventDefault(); e.target.click(); } });

    return { st, refresh: refreshAll, grid: renderGrid };
  }

  /* ================= 對外介面 ================= */
  WT.lib = {
    // 動作選擇器（底部面板）。opts: {multi, title, onDone(ids), onPick(id), visual}
    openPicker(opts) {
      opts = opts || {};
      const multi = opts.multi !== false;
      let sheet, br;
      const footer = multi
        ? '<button class="btn primary block" data-done disabled>請選擇動作</button>'
        : '';
      sheet = WT.openSheet({ title: opts.title || '選擇動作', cls: 'tall', html: '', footer });
      const updateFoot = (set) => {
        const b = sheet.foot && sheet.foot.querySelector('[data-done]');
        if (!b) return;
        b.disabled = !set.size;
        b.textContent = set.size ? '加入 ' + set.size + ' 個動作' : '請選擇動作';
      };
      br = makeBrowser(sheet.body, {
        mode: 'pick', multi, visual: opts.visual,
        onChange: updateFoot,
        onPick: (id) => { sheet.close(); opts.onPick && opts.onPick(id); },
      });
      if (multi && sheet.foot) {
        sheet.foot.querySelector('[data-done]').addEventListener('click', () => {
          const ids = Array.from(br.st.sel);
          sheet.close();
          opts.onDone && opts.onDone(ids);
        });
      }
      return sheet;
    },

    // 圖鑑頁面
    pageHtml() { return '<div class="page-pad"><div id="libroot"></div></div>'; },
    mountPage(el, params) {
      makeBrowser(el.querySelector('#libroot'), {
        mode: 'browse', persist: true, visual: params && params.visual,
        detailOpts: () => {
          const a = WT.W.get();
          return a ? { primaryLabel: '加入目前訓練', onPrimary: (id) => { a.entries.push(WT.newEntry(id)); WT.W.save(); WT.toast('已加入目前的訓練'); }, closeOnPrimary: true } : {};
        },
      });
    },

    // 動作詳細。opts: {primaryLabel, onPrimary(id), closeOnPrimary}
    openDetail(id, opts) {
      opts = opts || {};
      const ex = WT.getEx(id);
      const b = WT.bests()[id];
      const last = WT.lastPerf(id);
      const imgs = ex.photo || ex.custom || ex.missing
        ? WT.imgHtml(ex, 0, 'on')
        : WT.imgHtml(ex, 0, 'on') + WT.imgHtml(ex, 1, '');
      const kv = (k, v) => (v ? '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>' : '');
      const html =
        '<div class="detail-img">' + imgs + '</div>' +
        '<div class="detail-body"><h2>' + esc(ex.zh) + '</h2>' + (ex.en ? '<div class="en">' + esc(ex.en) + '</div>' : '') +
        '<div class="kvs">' +
          kv('主要訓練肌群', esc(ex.part)) +
          kv('次要訓練肌群', (ex.sec || []).length ? esc(ex.sec.join('、')) : '') +
          kv('使用器材', esc(WT.EQUIP_FULL[ex.equip] || '')) +
          kv('使用姿勢', esc(WT.POSTURE[ex.posture] || '')) +
          kv('外觀特徵', esc(ex.look || '')) +
        '</div>' +
        (ex.desc ? '<p class="desc">' + esc(ex.desc) + '</p>' : '') +
        (b ? '<div class="mine"><b>我的紀錄</b>最大重量 ' + WT.num(b.maxW) + ' kg × ' + b.maxWReps + '・預估 1RM ' + WT.num(b.e1rm) + ' kg・共 ' + b.sessions + ' 次訓練</div>' : '') +
        (last ? '<div class="mine"><b>上次 ' + WT.fmtSlash(last.date) + '</b>' + last.sets.map((s) => WT.num(s.w) + '×' + WT.num(s.r)).join('、') + '</div>' : '') +
        '<label class="field"><span>動作備註（握距、座椅高度、器材設定…）</span><textarea class="input" rows="2" data-exnote placeholder="例如：座椅第 4 格、握距比肩寬一拳">' + esc(WT.S.exNotes[id] || '') + '</textarea></label></div>';
      let foot = '';
      if (opts.primaryLabel) foot += '<button class="btn primary block" data-primary>' + esc(opts.primaryLabel) + '</button>';
      if (ex.custom) foot += '<div class="row2"><button class="btn ghost" data-edit>' + WT.ic('edit', 18) + ' 編輯</button><button class="btn ghost danger-text" data-del>' + WT.ic('trash', 18) + ' 刪除</button></div>';
      let timer;
      const sheet = WT.openSheet({ title: '動作詳細', cls: 'tall', html, footer: foot, onClose: () => clearInterval(timer) });
      const imgEls = sheet.body.querySelectorAll('.detail-img img');
      if (imgEls.length === 2) {
        let k = 0;
        timer = setInterval(() => {
          if (imgEls[1].classList.contains('gone')) return;
          k = 1 - k;
          imgEls[0].classList.toggle('on', k === 0);
          imgEls[1].classList.toggle('on', k === 1);
        }, 900);
      }
      const ta = sheet.body.querySelector('[data-exnote]');
      ta.addEventListener('change', () => {
        const v = ta.value.trim();
        if (v) WT.S.exNotes[id] = v; else delete WT.S.exNotes[id];
        WT.saveExNotes();
        WT.toast('已儲存動作備註');
        if (WT.refresh) WT.refresh();
      });
      if (sheet.foot) {
        sheet.foot.addEventListener('click', async (e) => {
          if (e.target.closest('[data-primary]')) {
            ta.dispatchEvent(new Event('change'));
            if (opts.closeOnPrimary !== false) sheet.close();
            opts.onPrimary && opts.onPrimary(id);
          } else if (e.target.closest('[data-edit]')) {
            sheet.close();
            WT.lib.openCustomForm(id, () => WT.refresh && WT.refresh());
          } else if (e.target.closest('[data-del]')) {
            const ok = await WT.confirm({ title: '刪除自訂動作？', msg: '「' + ex.zh + '」將從圖鑑移除。過去的訓練紀錄會保留動作名稱，但課表中的這個動作會顯示為已刪除。', ok: '刪除', danger: true });
            if (ok) { await WT.deleteCustomEx(id); sheet.close(); WT.toast('已刪除'); WT.refresh && WT.refresh(); }
          }
        });
      }
      return sheet;
    },

    // 新增／編輯自訂動作。preset: {photo, zh}
    openCustomForm(id, cb, preset) {
      const ex = id ? WT.S.customEx.find((x) => x.id === id) : null;
      const cur = Object.assign({ zh: '', en: '', part: '胸部', equip: 'machine', sec: [], posture: 'sit', desc: '', photo: '' }, ex || {}, preset || {});
      const opt = (o, v) => Object.keys(o).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(o[k]) + '</option>').join('');
      const html =
        '<div class="form">' +
        '<div class="photo-box" data-photobox></div>' +
        '<div class="row2"><button class="btn ghost" data-shot>' + WT.ic('camera', 18) + ' 拍照／選照片</button><button class="btn ghost" data-nophoto>移除照片</button></div>' +
        '<label class="field"><span>動作名稱 *</span><input class="input" data-f="zh" placeholder="例如：健身房靠窗那台胸推機" value="' + esc(cur.zh) + '"></label>' +
        '<label class="field"><span>英文名稱（選填）</span><input class="input" data-f="en" value="' + esc(cur.en) + '"></label>' +
        '<div class="row2"><label class="field"><span>主要訓練部位</span><select class="input" data-f="part">' + WT.PARTS.map((p) => '<option' + (p === cur.part ? ' selected' : '') + '>' + p + '</option>').join('') + '</select></label>' +
        '<label class="field"><span>器材類型</span><select class="input" data-f="equip">' + opt(WT.EQUIP_FULL, cur.equip) + '</select></label></div>' +
        '<label class="field"><span>使用姿勢（幫助日後看圖找）</span><select class="input" data-f="posture">' + opt(WT.POSTURE, cur.posture) + '</select></label>' +
        '<div class="field"><span>次要部位（選填）</span><div class="chips wrap" data-sec>' + WT.PARTS.map((p) => '<button type="button" class="chip' + (cur.sec.includes(p) ? ' on' : '') + '" data-p="' + p + '">' + p + '</button>').join('') + '</div></div>' +
        '<label class="field"><span>備註</span><textarea class="input" rows="3" data-f="desc" placeholder="器材設定、握法、座椅高度…">' + esc(cur.desc) + '</textarea></label>' +
        '</div>';
      const sheet = WT.openSheet({ title: ex ? '編輯自訂動作' : '新增自訂動作', cls: 'tall', html, footer: '<button class="btn primary block" data-save>' + WT.ic('save', 18) + ' 儲存</button>' });
      const box = sheet.body.querySelector('[data-photobox]');
      const drawPhoto = () => {
        box.innerHTML = cur.photo
          ? '<img src="' + cur.photo + '" alt="">'
          : '<div class="photo-empty">' + WT.ic('camera', 34) + '<span>還沒有照片<br><small>拍下器材全貌，之後就能用圖片認出來</small></span></div>';
      };
      drawPhoto();
      const file = document.createElement('input');
      file.type = 'file'; file.accept = 'image/*';
      file.addEventListener('change', async () => {
        if (!file.files[0]) return;
        try { cur.photo = await WT.resizeImage(file.files[0], 800); drawPhoto(); }
        catch (err) { WT.toast('無法讀取這張圖片'); }
      });
      sheet.body.addEventListener('click', (e) => {
        if (e.target.closest('[data-shot]')) file.click();
        if (e.target.closest('[data-nophoto]')) { cur.photo = ''; drawPhoto(); }
        const p = e.target.closest('[data-p]');
        if (p) {
          const k = p.dataset.p;
          cur.sec = cur.sec.includes(k) ? cur.sec.filter((x) => x !== k) : cur.sec.concat([k]);
          p.classList.toggle('on');
        }
      });
      sheet.foot.querySelector('[data-save]').addEventListener('click', async () => {
        sheet.body.querySelectorAll('[data-f]').forEach((el) => { cur[el.dataset.f] = el.value; });
        cur.zh = cur.zh.trim() || '未命名動作 ' + WT.fmtSlash(WT.today());
        const rec = { id: ex ? ex.id : WT.uid('c_'), custom: true, zh: cur.zh, en: cur.en.trim(), part: cur.part, equip: cur.equip, sec: cur.sec.filter((x) => x !== cur.part), posture: cur.posture, look: '', desc: cur.desc.trim(), photo: cur.photo, createdAt: ex ? ex.createdAt : Date.now() };
        await WT.saveCustomEx(rec);
        sheet.close();
        WT.toast(ex ? '已更新' : '已新增自訂動作');
        cb && cb(rec);
      });
      if (!ex && !preset) setTimeout(() => { const z = sheet.body.querySelector('[data-f="zh"]'); z && z.focus(); }, 250);
      return sheet;
    },

    // 快速拍照存成自訂動作（不知道名稱時）
    quickPhoto(cb) {
      const file = document.createElement('input');
      file.type = 'file'; file.accept = 'image/*';
      file.addEventListener('change', async () => {
        if (!file.files[0]) return;
        try {
          const photo = await WT.resizeImage(file.files[0], 800);
          WT.lib.openCustomForm(null, cb, { photo, zh: '未命名器材 ' + WT.fmtSlash(WT.today()) });
        } catch (e) { WT.toast('無法讀取這張圖片'); }
      });
      file.click();
    },
  };
})();
