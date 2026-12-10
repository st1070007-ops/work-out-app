/* 資料層：狀態、儲存、統計、進行中的訓練、匯出入、示範資料 */
(function () {
  const WT = window.WT;
  const S = (WT.S = { workouts: [], routines: [], customEx: [], body: [], active: null, settings: null, exNotes: {} });
  const DEF_SETTINGS = { restDefault: 90, autoRest: true, effort: 'rpe', sound: true, vibrate: true, lastBackup: null };

  function sortW() {
    S.workouts.sort((a, b) => b.date.localeCompare(a.date) || (b.startedAt || 0) - (a.startedAt || 0));
  }
  const upsert = (arr, o) => {
    const i = arr.findIndex((x) => x.id === o.id);
    if (i >= 0) arr[i] = o; else arr.push(o);
  };

  /* ---------- 載入 ---------- */
  WT.load = async () => {
    await WT.db.init();
    const [w, r, c, b] = await Promise.all(['workouts', 'routines', 'customEx', 'body'].map((s) => WT.db.all(s)));
    S.workouts = w || []; S.routines = r || []; S.customEx = c || []; S.body = b || [];
    sortW();
    S.body.sort((a, b2) => a.date.localeCompare(b2.date));
    S.settings = Object.assign({}, DEF_SETTINGS, (await WT.db.getMeta('settings')) || {});
    S.exNotes = (await WT.db.getMeta('exNotes')) || {};
    // 進行中的訓練：IndexedDB 與 localStorage 兩份取較新的
    let a1 = await WT.db.getMeta('active');
    let a2 = null;
    try { a2 = JSON.parse(localStorage.getItem('wt:active') || 'null'); } catch (e) {}
    const act = a1 && a2 ? ((a2.updatedAt || 0) > (a1.updatedAt || 0) ? a2 : a1) : a1 || a2;
    S.active = act && Array.isArray(act.entries) ? act : null;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  };

  /* ---------- 儲存 ---------- */
  WT.saveSettings = () => WT.db.setMeta('settings', S.settings);
  WT.saveExNotes = () => WT.db.setMeta('exNotes', S.exNotes);
  WT.saveWorkout = (w) => { upsert(S.workouts, w); sortW(); return WT.db.put('workouts', w); };
  WT.deleteWorkout = (id) => { S.workouts = S.workouts.filter((x) => x.id !== id); return WT.db.del('workouts', id); };
  WT.saveRoutine = (r) => { upsert(S.routines, r); return WT.db.put('routines', r); };
  WT.deleteRoutine = (id) => { S.routines = S.routines.filter((x) => x.id !== id); return WT.db.del('routines', id); };
  WT.saveCustomEx = (e) => { upsert(S.customEx, e); return WT.db.put('customEx', e); };
  WT.deleteCustomEx = (id) => { S.customEx = S.customEx.filter((x) => x.id !== id); return WT.db.del('customEx', id); };
  WT.saveBody = (b) => { upsert(S.body, b); S.body.sort((x, y) => x.date.localeCompare(y.date)); return WT.db.put('body', b); };
  WT.deleteBody = (id) => { S.body = S.body.filter((x) => x.id !== id); return WT.db.del('body', id); };

  /* ---------- 體重快速記錄 ---------- */
  // 某天自己的身體數據（示範資料不算，避免被「清除示範」一併刪掉）
  WT.bodyOn = (date) => {
    for (let i = S.body.length - 1; i >= 0; i--) if (S.body[i].date === date && !S.body[i].demo) return S.body[i];
    return null;
  };
  WT.latestField = (k) => {
    for (let i = S.body.length - 1; i >= 0; i--) {
      const v = S.body[i][k];
      if (v !== '' && v != null) return S.body[i];
    }
    return null;
  };
  WT.logBody = async (fields, date) => {
    date = date || WT.today();
    const ex = WT.bodyOn(date);
    const rec = ex ? Object.assign({}, ex, fields) : Object.assign({ id: WT.uid('b_'), date }, fields);
    await WT.saveBody(rec);
    return rec;
  };

  function persistActive() {
    const a = S.active;
    if (a) {
      a.updatedAt = Date.now();
      try { localStorage.setItem('wt:active', JSON.stringify(a)); } catch (e) {}
      WT.db.setMeta('active', a);
    } else {
      try { localStorage.removeItem('wt:active'); } catch (e) {}
      WT.db.delMeta('active');
    }
  }
  WT.persistActiveSync = () => {
    if (S.active) { try { localStorage.setItem('wt:active', JSON.stringify(S.active)); } catch (e) {} }
  };

  /* ---------- 動作查詢 ---------- */
  WT.getEx = (id) => {
    if (WT.EX_MAP[id]) return WT.EX_MAP[id];
    const c = S.customEx.find((x) => x.id === id);
    if (c) return c;
    return { id, zh: '（已刪除的動作）', en: '', part: '全身', equip: 'other', sec: [], posture: 'floor', look: '', desc: '', missing: true };
  };
  WT.allEx = () => WT.EX.concat(S.customEx);
  WT.exName = (id, entry) => {
    const ex = WT.getEx(id);
    return ex.missing && entry && entry.nm ? entry.nm : ex.zh;
  };

  /* ---------- 統計 ---------- */
  WT.setVol = (s) => (s.done && +s.w > 0 && +s.r > 0 ? s.w * s.r : 0);
  WT.wStats = (w) => {
    let volume = 0, sets = 0, reps = 0;
    const parts = {}, exs = new Set();
    w.entries.forEach((e) => {
      const ex = WT.getEx(e.exId);
      let n = 0;
      e.sets.forEach((s) => {
        if (!s.done) return;
        n++; sets++; reps += +s.r || 0; volume += WT.setVol(s);
      });
      if (n) { exs.add(e.exId + ':' + e.sets.length); parts[ex.part] = (parts[ex.part] || 0) + n; }
    });
    return { volume, sets, reps, exCount: w.entries.filter((e) => e.sets.some((s) => s.done)).length, parts };
  };
  WT.partsLabel = (w, max) => {
    const p = WT.wStats(w).parts;
    const names = Object.keys(p).sort((a, b) => p[b] - p[a]).slice(0, max || 2);
    return names.join('、');
  };
  WT.wTitle = (w) => w.name || WT.partsLabel(w) || '訓練';
  WT.e1rm = (w, r) => (r <= 1 ? w : w * (1 + r / 30));

  function computeBests(list) {
    const m = {};
    list.slice().reverse().forEach((w) => {
      w.entries.forEach((e) => {
        const b = m[e.exId] || (m[e.exId] = { exId: e.exId, sessions: 0, maxW: 0, maxWReps: 0, maxWDate: '', e1rm: 0, e1rmDate: '', maxVol: 0, maxVolDate: '', maxReps: 0, maxRepsDate: '', lastDate: '' });
        let used = false;
        e.sets.forEach((s) => {
          if (!s.done) return;
          const wt = +s.w || 0, r = +s.r || 0;
          if (!r) return;
          used = true;
          if (r > b.maxReps) { b.maxReps = r; b.maxRepsDate = w.date; }
          if (wt > 0) {
            if (wt > b.maxW || (wt === b.maxW && r > b.maxWReps)) { b.maxW = wt; b.maxWReps = r; b.maxWDate = w.date; }
            const est = WT.e1rm(wt, r);
            if (est > b.e1rm) { b.e1rm = est; b.e1rmDate = w.date; }
            if (wt * r > b.maxVol) { b.maxVol = wt * r; b.maxVolDate = w.date; }
          }
        });
        if (used) { b.sessions++; if (w.date > b.lastDate) b.lastDate = w.date; }
      });
    });
    Object.keys(m).forEach((k) => {
      if (!m[k].sessions) delete m[k];
      else m[k].e1rm = Math.round(m[k].e1rm * 10) / 10;
    });
    return m;
  }
  WT.bests = () => computeBests(S.workouts);

  WT.lastPerf = (exId, excludeId) => {
    for (const w of S.workouts) {
      if (w.id === excludeId) continue;
      const e = w.entries.find((x) => x.exId === exId);
      if (!e) continue;
      const sets = e.sets.filter((s) => s.done && (s.w !== '' || s.r !== ''));
      if (sets.length) return { date: w.date, sets, note: e.note };
    }
    return null;
  };
  WT.exSessions = (exId) => {
    const out = [];
    S.workouts.slice().reverse().forEach((w) => {
      w.entries.forEach((e) => {
        if (e.exId !== exId) return;
        const sets = e.sets.filter((s) => s.done && (+s.r > 0));
        if (!sets.length) return;
        let maxW = 0, e1 = 0, vol = 0, reps = 0, topReps = 0;
        sets.forEach((s) => {
          const wt = +s.w || 0, r = +s.r || 0;
          reps += r; vol += wt * r;
          if (wt > maxW || (wt === maxW && r > topReps)) { maxW = wt; topReps = r; }
          if (wt > 0) e1 = Math.max(e1, WT.e1rm(wt, r));
        });
        out.push({ id: w.id, date: w.date, maxW, topReps, e1rm: e1, volume: vol, reps, sets });
      });
    });
    return out;
  };
  WT.weekly = (n) => {
    const ws0 = WT.weekStart(new Date());
    const arr = [], idx = {};
    for (let i = n - 1; i >= 0; i--) {
      const st = WT.addDays(ws0, -7 * i);
      idx[WT.ymd(st)] = arr.length;
      arr.push({ start: st, key: WT.ymd(st), count: 0, volume: 0, sets: 0 });
    }
    S.workouts.forEach((w) => {
      const k = WT.ymd(WT.weekStart(WT.parseYmd(w.date)));
      if (idx[k] == null) return;
      const b = arr[idx[k]], st = WT.wStats(w);
      b.count++; b.volume += st.volume; b.sets += st.sets;
    });
    return arr;
  };
  WT.thisWeek = () => {
    const ws = WT.weekStart(new Date());
    const key = WT.ymd(ws);
    const days = [0, 0, 0, 0, 0, 0, 0];
    let count = 0, volume = 0, sets = 0;
    S.workouts.forEach((w) => {
      if (WT.ymd(WT.weekStart(WT.parseYmd(w.date))) !== key) return;
      count++;
      const st = WT.wStats(w);
      volume += st.volume; sets += st.sets;
      days[(WT.parseYmd(w.date).getDay() + 6) % 7]++;
    });
    return { count, volume, sets, days, start: ws };
  };
  WT.partDist = (fromYmd) => {
    const d = {};
    S.workouts.forEach((w) => {
      if (fromYmd && w.date < fromYmd) return;
      const p = WT.wStats(w).parts;
      Object.keys(p).forEach((k) => { d[k] = (d[k] || 0) + p[k]; });
    });
    return d;
  };

  /* ---------- 進行中的訓練 ---------- */
  WT.newEntry = (exId, tpl) => {
    const ex = WT.getEx(exId), last = WT.lastPerf(exId);
    const n = (tpl && tpl.sets) || (last ? last.sets.length : 3);
    const sets = [];
    for (let i = 0; i < n; i++) {
      const ref = last ? last.sets[i] || last.sets[last.sets.length - 1] : null;
      sets.push({ w: ref ? ref.w : '', r: ref ? ref.r : tpl && tpl.reps ? WT.firstNum(tpl.reps) : '', done: false, rpe: '', note: '' });
    }
    return { exId, nm: ex.zh, sets, note: '', rest: null };
  };
  WT.ops = {
    addSet(o, ei) {
      const e = o.entries[ei], l = e.sets[e.sets.length - 1];
      e.sets.push({ w: l ? l.w : '', r: l ? l.r : '', done: false, rpe: '', note: '' });
    },
    delSet(o, ei, si) { o.entries[ei].sets.splice(si, 1); },
    copyPrev(o, ei, si) {
      if (si < 1) return;
      const p = o.entries[ei].sets[si - 1], s = o.entries[ei].sets[si];
      s.w = p.w; s.r = p.r;
    },
    move(o, ei, d) {
      const j = ei + d;
      if (j < 0 || j >= o.entries.length) return;
      const t = o.entries[ei]; o.entries[ei] = o.entries[j]; o.entries[j] = t;
    },
    delEntry(o, ei) { o.entries.splice(ei, 1); },
    addEntries(o, ids) { ids.forEach((id) => o.entries.push(WT.newEntry(id))); },
  };

  WT.W = {
    get: () => S.active,
    save: persistActive,
    start(opts) {
      opts = opts || {};
      const now = Date.now();
      const a = { id: WT.uid('w_'), name: '', routineId: opts.routineId || null, startedAt: now, accMs: 0, resumedAt: now, entries: [], restEnd: null, restTotal: 0, restDone: true, updatedAt: now };
      if (opts.routineId) {
        const r = S.routines.find((x) => x.id === opts.routineId);
        if (r) { a.name = r.name; r.items.forEach((it) => a.entries.push(WT.newEntry(it.exId, it))); }
      }
      if (opts.repeatId) {
        const src = S.workouts.find((x) => x.id === opts.repeatId);
        if (src) { a.name = src.name; src.entries.forEach((e) => a.entries.push(WT.newEntry(e.exId, { sets: e.sets.length }))); }
      }
      S.active = a;
      persistActive();
      return a;
    },
    elapsed() {
      const a = S.active;
      if (!a) return 0;
      return (a.accMs + (a.resumedAt ? Date.now() - a.resumedAt : 0)) / 1000;
    },
    paused: () => !!S.active && !S.active.resumedAt,
    togglePause() {
      const a = S.active;
      if (!a) return;
      if (a.resumedAt) { a.accMs += Date.now() - a.resumedAt; a.resumedAt = null; }
      else a.resumedAt = Date.now();
      persistActive();
    },
    discard() { S.active = null; persistActive(); },
    unfinished() {
      const a = S.active;
      let n = 0;
      if (a) a.entries.forEach((e) => e.sets.forEach((s) => { if (!s.done) n++; }));
      return n;
    },
    doneCount() {
      const a = S.active;
      let n = 0;
      if (a) a.entries.forEach((e) => e.sets.forEach((s) => { if (s.done) n++; }));
      return n;
    },
    liveStats() {
      const a = S.active;
      if (!a) return { volume: 0, sets: 0, exCount: 0 };
      return WT.wStats(a);
    },
    async finalize(name) {
      const a = S.active;
      const entries = [];
      a.entries.forEach((e) => {
        const sets = e.sets.filter((s) => s.done).map((s) => ({ w: s.w, r: s.r, done: true, rpe: s.rpe || '', note: s.note || '' }));
        if (sets.length) entries.push({ exId: e.exId, nm: WT.getEx(e.exId).zh, sets, note: e.note || '' });
      });
      const w = { id: a.id, name: '', date: WT.ymd(a.startedAt), startedAt: a.startedAt, endedAt: Date.now(), durationSec: Math.round(WT.W.elapsed()), routineId: a.routineId || null, entries };
      w.name = (name || '').trim() || a.name || WT.partsLabel(w) || '自由訓練';
      // 新紀錄偵測：與完成前的最佳紀錄比較（第一次做的動作不算破紀錄）
      const before = computeBests(S.workouts);
      const after = computeBests([w].concat(S.workouts));
      const prs = [];
      entries.forEach((e) => {
        const b = before[e.exId], f = after[e.exId];
        if (!b || !f) return;
        if (f.maxW > b.maxW) prs.push({ exId: e.exId, type: 'weight', value: f.maxW, reps: f.maxWReps, prev: b.maxW });
        else if (f.e1rm > b.e1rm + 0.01) prs.push({ exId: e.exId, type: '1rm', value: f.e1rm, prev: b.e1rm });
        else if (f.maxW === 0 && f.maxReps > b.maxReps) prs.push({ exId: e.exId, type: 'reps', value: f.maxReps, prev: b.maxReps });
      });
      await WT.saveWorkout(w);
      S.active = null;
      persistActive();
      return { workout: w, prs };
    },
  };

  /* ---------- 休息計時 ---------- */
  let actx = null;
  WT.unlockAudio = () => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch (e) {}
  };
  WT.beep = () => {
    if (!S.settings.sound || !actx) return;
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), now = actx.currentTime + t;
      o.frequency.value = i === 2 ? 1175 : 880;
      o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.35, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      o.start(now); o.stop(now + 0.22);
    });
  };
  WT.buzz = () => { if (S.settings.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200]); };
  WT.rest = {
    start(sec) {
      const a = S.active;
      if (!a) return;
      WT.unlockAudio();
      a.restTotal = sec; a.restEnd = Date.now() + sec * 1000; a.restDone = false;
      persistActive();
    },
    stop() { const a = S.active; if (a) { a.restEnd = null; a.restDone = true; persistActive(); } },
    adjust(d) {
      const a = S.active;
      if (!a || !a.restEnd) return;
      a.restEnd += d * 1000; a.restTotal = Math.max(5, a.restTotal + d); a.restDone = false;
      persistActive();
    },
    left() { const a = S.active; return a && a.restEnd ? Math.max(0, (a.restEnd - Date.now()) / 1000) : 0; },
  };

  /* ---------- 課表 ---------- */
  WT.routineFromWorkout = (w, name) => ({
    id: WT.uid('r_'), name: name || w.name || '新課表', createdAt: Date.now(),
    items: w.entries.map((e) => ({ exId: e.exId, nm: e.nm, sets: e.sets.length, reps: e.sets[0] && e.sets[0].r !== '' ? String(e.sets[0].r) : '10' })),
  });

  /* ---------- 匯出／匯入 ---------- */
  WT.exportObj = () => ({
    app: 'workout-tracker', version: 1, exportedAt: new Date().toISOString(),
    data: { workouts: S.workouts, routines: S.routines, customEx: S.customEx, body: S.body, settings: S.settings, exNotes: S.exNotes },
  });
  WT.exportCSV = () => {
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['日期', '開始時間', '訓練名稱', '動作', '英文名稱', '部位', '器材', '組序', '重量(kg)', '次數', 'RPE/RIR', '備註', '單組容量(kg)'];
    const rows = [head.map(q).join(',')];
    S.workouts.slice().reverse().forEach((w) => {
      w.entries.forEach((e) => {
        const ex = WT.getEx(e.exId);
        e.sets.forEach((s, i) => {
          if (!s.done) return;
          rows.push([w.date, w.startedAt ? WT.fmtClock(w.startedAt) : '', w.name, WT.exName(e.exId, e), ex.en || '', ex.part, WT.EQUIP[ex.equip] || '', i + 1, s.w, s.r, s.rpe, s.note, WT.setVol(s)].map(q).join(','));
        });
      });
    });
    return '﻿' + rows.join('\r\n');
  };
  WT.exportBodyCSV = () => {
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const keys = ['date', 'weight', 'fat', 'muscle', 'chest', 'waist', 'hip', 'arm', 'thigh'];
    const head = ['日期', '體重(kg)', '體脂率(%)', '骨骼肌量(kg)', '胸圍(cm)', '腰圍(cm)', '臀圍(cm)', '手臂圍(cm)', '大腿圍(cm)'];
    const rows = [head.map(q).join(',')];
    S.body.forEach((b) => rows.push(keys.map((k) => q(b[k])).join(',')));
    return '﻿' + rows.join('\r\n');
  };
  WT.markBackup = () => { S.settings.lastBackup = Date.now(); WT.saveSettings(); };

  WT.importData = async (obj, mode) => {
    if (!obj || obj.app !== 'workout-tracker' || !obj.data) throw new Error('這不是本網站匯出的備份檔');
    const d = obj.data;
    const arr = (x) => (Array.isArray(x) ? x : []);
    const wk = arr(d.workouts).filter((w) => w && w.id && w.date && Array.isArray(w.entries));
    const rt = arr(d.routines).filter((r) => r && r.id && Array.isArray(r.items));
    const cx = arr(d.customEx).filter((e) => e && e.id);
    const bd = arr(d.body).filter((b) => b && b.id && b.date);
    if (mode === 'replace') {
      await Promise.all(['workouts', 'routines', 'customEx', 'body'].map((s) => WT.db.clear(s)));
    }
    await WT.db.putMany('workouts', wk);
    await WT.db.putMany('routines', rt);
    await WT.db.putMany('customEx', cx);
    await WT.db.putMany('body', bd);
    if (d.exNotes && typeof d.exNotes === 'object') {
      S.exNotes = mode === 'replace' ? d.exNotes : Object.assign({}, S.exNotes, d.exNotes);
      await WT.saveExNotes();
    }
    if (mode === 'replace' && d.settings) { S.settings = Object.assign({}, DEF_SETTINGS, d.settings); await WT.saveSettings(); }
    const [w, r, c, b] = await Promise.all(['workouts', 'routines', 'customEx', 'body'].map((s) => WT.db.all(s)));
    S.workouts = w; S.routines = r; S.customEx = c; S.body = b;
    sortW();
    S.body.sort((a, b2) => a.date.localeCompare(b2.date));
    return { workouts: wk.length, routines: rt.length, customEx: cx.length, body: bd.length };
  };
  WT.resetAll = async () => {
    await Promise.all(['workouts', 'routines', 'customEx', 'body', 'meta'].map((s) => WT.db.clear(s)));
    try { localStorage.removeItem('wt:active'); } catch (e) {}
    S.workouts = []; S.routines = []; S.customEx = []; S.body = []; S.active = null; S.exNotes = {};
    S.settings = Object.assign({}, DEF_SETTINGS);
  };

  /* ---------- 示範資料（皆標記 demo:true，可一鍵清除） ---------- */
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const DEMO_PLAN = {
    push: { name: '推日 Push', items: [['bench-press', 4, 8, 60, 2.5], ['db-incline', 3, 10, 22, 1], ['db-press', 3, 10, 18, 1], ['lateral-raise', 3, 15, 8, 0.5], ['pushdown', 3, 12, 30, 1.25]] },
    pull: { name: '拉日 Pull', items: [['lat-pulldown', 4, 10, 50, 2.5], ['seated-row', 3, 10, 45, 2.5], ['db-row', 3, 10, 24, 1], ['face-pull', 3, 15, 20, 1.25], ['db-curl', 3, 12, 12, 0.5]] },
    legs: { name: '腿日 Legs', items: [['squat', 4, 8, 70, 2.5], ['leg-press', 3, 12, 120, 5], ['rdl', 3, 10, 60, 2.5], ['seated-curl', 3, 12, 35, 2.5], ['calf-raise', 4, 15, 60, 2.5]] },
  };
  WT.demo = {
    has: () => S.workouts.some((w) => w.demo) || S.routines.some((r) => r.demo) || S.body.some((b) => b.demo),
    async load() {
      const rand = rng(7);
      const routines = Object.keys(DEMO_PLAN).map((k) => ({
        id: 'demo_r_' + k, demo: true, name: DEMO_PLAN[k].name, createdAt: Date.now(),
        items: DEMO_PLAN[k].items.map((it) => ({ exId: it[0], nm: WT.getEx(it[0]).zh, sets: it[1], reps: String(it[2]) })),
      }));
      const workouts = [];
      const ws0 = WT.weekStart(new Date());
      const order = ['push', 'pull', 'legs'];
      const WEEKS = 10;
      for (let wk = WEEKS - 1; wk >= 0; wk--) {
        const monday = WT.addDays(ws0, -7 * wk);
        [0, 2, 4].forEach((dow, idx) => {
          const day = WT.addDays(monday, dow);
          if (day > new Date() || rand() < 0.15) return;
          const plan = DEMO_PLAN[order[idx]];
          const progress = WEEKS - 1 - wk;
          const start = new Date(day); start.setHours(18, 20 + Math.floor(rand() * 25), 0, 0);
          const entries = plan.items.map((it) => {
            const w = Math.round((it[3] + Math.floor(progress / 2) * it[4]) / (it[4] >= 1 ? it[4] : 0.5)) * (it[4] >= 1 ? it[4] : 0.5);
            const sets = [];
            for (let s = 0; s < it[1]; s++) {
              const drop = s === it[1] - 1 && rand() < 0.6 ? 1 : 0;
              sets.push({ w, r: Math.max(5, it[2] - drop - (rand() < 0.2 ? 1 : 0)), done: true, rpe: rand() < 0.3 ? 7 + Math.floor(rand() * 3) : '', note: '' });
            }
            return { exId: it[0], nm: WT.getEx(it[0]).zh, sets, note: '' };
          });
          const dur = Math.round((48 + rand() * 25) * 60);
          workouts.push({ id: 'demo_w_' + WT.ymd(day), demo: true, name: plan.name, date: WT.ymd(day), startedAt: start.getTime(), endedAt: start.getTime() + dur * 1000, durationSec: dur, routineId: 'demo_r_' + order[idx], entries });
        });
      }
      const body = [];
      for (let i = 0; i < WEEKS; i++) {
        const d = WT.addDays(ws0, -7 * (WEEKS - 1 - i) + 5);
        if (d > new Date()) continue;
        body.push({
          id: 'demo_b_' + WT.ymd(d), demo: true, date: WT.ymd(d),
          weight: +(73 - i * 0.25 + (rand() - 0.5) * 0.4).toFixed(1), fat: +(19.6 - i * 0.15 + (rand() - 0.5) * 0.2).toFixed(1),
          muscle: +(31.2 + i * 0.07).toFixed(1), chest: +(98 + i * 0.1).toFixed(1), waist: +(83 - i * 0.18).toFixed(1),
          hip: 96, arm: +(33 + i * 0.06).toFixed(1), thigh: +(56 + i * 0.1).toFixed(1),
        });
      }
      await WT.db.putMany('workouts', workouts);
      await WT.db.putMany('routines', routines);
      await WT.db.putMany('body', body);
      workouts.forEach((w) => upsert(S.workouts, w));
      routines.forEach((r) => upsert(S.routines, r));
      body.forEach((b) => upsert(S.body, b));
      sortW();
      S.body.sort((a, b) => a.date.localeCompare(b.date));
      return workouts.length;
    },
    async clear() {
      const w = S.workouts.filter((x) => x.demo), r = S.routines.filter((x) => x.demo), b = S.body.filter((x) => x.demo);
      for (const x of w) await WT.db.del('workouts', x.id);
      for (const x of r) await WT.db.del('routines', x.id);
      for (const x of b) await WT.db.del('body', x.id);
      S.workouts = S.workouts.filter((x) => !x.demo);
      S.routines = S.routines.filter((x) => !x.demo);
      S.body = S.body.filter((x) => !x.demo);
      return w.length;
    },
  };
})();
