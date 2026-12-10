/* 本機儲存層：優先 IndexedDB，無法使用時退回 localStorage */
(function () {
  const WT = window.WT;
  const DB_NAME = 'workout-tracker';
  const DB_VER = 1;
  const STORES = ['workouts', 'routines', 'customEx', 'body', 'meta'];
  const keyOf = (s) => (s === 'meta' ? 'k' : 'id');
  let idb = null;
  let mode = 'idb';

  function open() {
    return new Promise((res) => {
      if (!window.indexedDB) { mode = 'ls'; return res(); }
      let req;
      try { req = indexedDB.open(DB_NAME, DB_VER); } catch (e) { mode = 'ls'; return res(); }
      req.onupgradeneeded = () => {
        const db = req.result;
        STORES.forEach((s) => { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: keyOf(s) }); });
      };
      req.onsuccess = () => { idb = req.result; idb.onversionchange = () => idb.close(); res(); };
      req.onerror = () => { mode = 'ls'; res(); };
      req.onblocked = () => {};
      setTimeout(() => { if (!idb && mode === 'idb') { mode = 'ls'; res(); } }, 4000);
    });
  }
  const p = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const store = (s, m) => idb.transaction(s, m).objectStore(s);
  const lsGet = (s) => { try { return JSON.parse(localStorage.getItem('wt:' + s) || '[]'); } catch (e) { return []; } };
  const lsSet = (s, a) => localStorage.setItem('wt:' + s, JSON.stringify(a));

  function failed(e) {
    console.error(e);
    WT.toast('⚠ 儲存失敗，請先匯出備份（可能是儲存空間不足）', 4000);
  }

  WT.db = {
    mode: () => mode,
    init: open,
    async all(s) {
      if (mode === 'ls') return lsGet(s);
      return p(store(s, 'readonly').getAll());
    },
    async put(s, o) {
      try {
        if (mode === 'ls') {
          const a = lsGet(s), k = keyOf(s), i = a.findIndex((x) => x[k] === o[k]);
          if (i >= 0) a[i] = o; else a.push(o);
          lsSet(s, a);
          return;
        }
        await p(store(s, 'readwrite').put(o));
      } catch (e) { failed(e); }
    },
    async putMany(s, arr) {
      try {
        if (mode === 'ls') {
          const a = lsGet(s), k = keyOf(s);
          arr.forEach((o) => { const i = a.findIndex((x) => x[k] === o[k]); if (i >= 0) a[i] = o; else a.push(o); });
          lsSet(s, a);
          return;
        }
        await new Promise((res, rej) => {
          const t = idb.transaction(s, 'readwrite'), st = t.objectStore(s);
          arr.forEach((o) => st.put(o));
          t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
        });
      } catch (e) { failed(e); }
    },
    async del(s, id) {
      try {
        if (mode === 'ls') { lsSet(s, lsGet(s).filter((x) => x[keyOf(s)] !== id)); return; }
        await p(store(s, 'readwrite').delete(id));
      } catch (e) { failed(e); }
    },
    async clear(s) {
      try {
        if (mode === 'ls') { lsSet(s, []); return; }
        await p(store(s, 'readwrite').clear());
      } catch (e) { failed(e); }
    },
    async getMeta(k) {
      try {
        if (mode === 'ls') { const r = lsGet('meta').find((x) => x.k === k); return r ? r.v : undefined; }
        const r = await p(store('meta', 'readonly').get(k));
        return r ? r.v : undefined;
      } catch (e) { return undefined; }
    },
    setMeta(k, v) { return this.put('meta', { k, v }); },
    delMeta(k) { return this.del('meta', k); },
  };
})();
