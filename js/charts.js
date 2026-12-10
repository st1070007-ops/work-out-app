/* 輕量 SVG 圖表：折線圖、長條圖、橫條分布（不依賴任何外部套件） */
(function () {
  const WT = window.WT;
  const esc = WT.esc;
  let gid = 0;

  function niceTicks(min, max, n) {
    n = n || 4;
    if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
    if (min === max) { max = min + (min === 0 ? 1 : Math.abs(min) * 0.1); }
    const raw = (max - min) / n;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    const lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
    const t = [];
    for (let v = lo; v <= hi + step / 2; v += step) t.push(+v.toFixed(6));
    return t;
  }
  function xLabelIdx(n, maxLabels) {
    if (n <= maxLabels) return Array.from({ length: n }, (_, i) => i);
    const out = [];
    for (let i = 0; i < maxLabels; i++) out.push(Math.round((i * (n - 1)) / (maxLabels - 1)));
    return Array.from(new Set(out));
  }
  const W = 340;

  function frame(h, ticks, yOf, padL, padR) {
    let s = '';
    ticks.forEach((t) => {
      const y = yOf(t);
      s += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y + '" y2="' + y + '" class="ch-grid"/>';
      s += '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="ch-ytxt">' + WT.short(t) + '</text>';
    });
    return s;
  }

  WT.charts = {
    empty(msg) { return '<div class="chart-empty">' + esc(msg || '還沒有足夠的資料') + '</div>'; },

    /* series: [{name, values:[number|null], color}] */
    line(o) {
      const labels = o.labels, series = o.series, h = o.h || 190, unit = o.unit || '';
      const n = labels.length;
      const all = [];
      series.forEach((s) => s.values.forEach((v) => { if (v != null && !isNaN(v)) all.push(v); }));
      if (!n || !all.length) return WT.charts.empty(o.empty);
      let mn = Math.min.apply(null, all), mx = Math.max.apply(null, all);
      if (o.yMin != null) mn = Math.min(mn, o.yMin);
      const pad = (mx - mn) * 0.12 || Math.abs(mx) * 0.05 || 1;
      const ticks = niceTicks(mn - pad, mx + pad, 4);
      const lo = ticks[0], hi = ticks[ticks.length - 1];
      const padL = 38, padR = 12, padT = 12, padB = 26;
      const xOf = (i) => (n === 1 ? (padL + W - padR) / 2 : padL + (i * (W - padL - padR)) / (n - 1));
      const yOf = (v) => padT + (1 - (v - lo) / (hi - lo)) * (h - padT - padB);
      const id = 'g' + ++gid;
      let s = '<svg viewBox="0 0 ' + W + ' ' + h + '" class="chart-svg" role="img">';
      s += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (series[0].color || 'var(--accent)') + '" stop-opacity=".28"/><stop offset="1" stop-color="' + (series[0].color || 'var(--accent)') + '" stop-opacity="0"/></linearGradient></defs>';
      s += frame(h, ticks, yOf, padL, padR);
      xLabelIdx(n, 5).forEach((i) => {
        s += '<text x="' + xOf(i) + '" y="' + (h - 8) + '" text-anchor="' + (i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle') + '" class="ch-xtxt">' + esc(labels[i]) + '</text>';
      });
      series.forEach((sr, si) => {
        const col = sr.color || 'var(--accent)';
        let d = '', started = false, first = null, last = null;
        sr.values.forEach((v, i) => {
          if (v == null || isNaN(v)) { started = false; return; }
          d += (started ? 'L' : 'M') + xOf(i).toFixed(1) + ' ' + yOf(v).toFixed(1) + ' ';
          started = true;
          if (first == null) first = i;
          last = i;
        });
        if (si === 0 && series.length === 1 && first != null && last != null && last > first) {
          s += '<path d="' + d + 'L' + xOf(last).toFixed(1) + ' ' + (h - padB) + ' L' + xOf(first).toFixed(1) + ' ' + (h - padB) + ' Z" fill="url(#' + id + ')"/>';
        }
        s += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
        sr.values.forEach((v, i) => {
          if (v == null || isNaN(v)) return;
          const tip = labels[i] + '｜' + sr.name + '：' + WT.num(v) + unit;
          s += '<circle cx="' + xOf(i).toFixed(1) + '" cy="' + yOf(v).toFixed(1) + '" r="' + (i === last ? 4.5 : 3) + '" fill="' + (i === last ? col : 'var(--card)') + '" stroke="' + col + '" stroke-width="2"/>';
          s += '<circle cx="' + xOf(i).toFixed(1) + '" cy="' + yOf(v).toFixed(1) + '" r="14" fill="transparent" data-tip="' + esc(tip) + '"/>';
        });
      });
      s += '</svg>';
      let legend = '';
      if (series.length > 1) legend = '<div class="legend">' + series.map((sr) => '<span><i style="background:' + (sr.color || 'var(--accent)') + '"></i>' + esc(sr.name) + '</span>').join('') + '</div>';
      return '<div class="chart">' + legend + s + '<div class="chart-tip">點一下圖上的點，查看數值</div></div>';
    },

    bars(o) {
      const labels = o.labels, values = o.values, h = o.h || 170, unit = o.unit || '', color = o.color || 'var(--accent)';
      const n = labels.length;
      if (!n) return WT.charts.empty(o.empty);
      const mx = Math.max.apply(null, values.concat([1]));
      const ticks = niceTicks(0, mx, 4);
      const hi = ticks[ticks.length - 1];
      const padL = 38, padR = 8, padT = 12, padB = 26;
      const slot = (W - padL - padR) / n, bw = Math.min(26, slot * 0.64);
      const yOf = (v) => padT + (1 - v / hi) * (h - padT - padB);
      let s = '<svg viewBox="0 0 ' + W + ' ' + h + '" class="chart-svg" role="img">';
      s += frame(h, ticks, yOf, padL, padR);
      values.forEach((v, i) => {
        const x = padL + slot * i + (slot - bw) / 2, y = yOf(v), bh = Math.max(v > 0 ? 2 : 0, h - padB - y);
        const isLast = i === n - 1;
        const tip = labels[i] + '｜' + WT.num(v) + unit;
        s += '<rect x="' + x.toFixed(1) + '" y="' + (h - padB - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="4" fill="' + color + '" opacity="' + (isLast ? 1 : 0.55) + '"/>';
        s += '<rect x="' + (padL + slot * i).toFixed(1) + '" y="' + padT + '" width="' + slot.toFixed(1) + '" height="' + (h - padT - padB) + '" fill="transparent" data-tip="' + esc(tip) + '"/>';
      });
      xLabelIdx(n, 6).forEach((i) => {
        s += '<text x="' + (padL + slot * i + slot / 2).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" class="ch-xtxt">' + esc(labels[i]) + '</text>';
      });
      s += '</svg>';
      return '<div class="chart">' + s + '<div class="chart-tip">點一下長條，查看數值</div></div>';
    },

    /* 橫條分布：items:[{label, value}] */
    hbars(items, unit) {
      const tot = items.reduce((a, b) => a + b.value, 0);
      if (!tot) return WT.charts.empty();
      const mx = Math.max.apply(null, items.map((i) => i.value));
      return '<div class="hbars">' + items.map((it) =>
        '<div class="hb"><div class="hb-l">' + esc(it.label) + '</div><div class="hb-bar"><i style="width:' + ((it.value / mx) * 100).toFixed(1) + '%"></i></div>' +
        '<div class="hb-v">' + Math.round((it.value / tot) * 100) + '%<small>' + WT.num(it.value) + (unit || '') + '</small></div></div>').join('') + '</div>';
    },
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tip]');
    if (!t) return;
    const c = t.closest('.chart');
    if (c) { const tip = c.querySelector('.chart-tip'); if (tip) { tip.textContent = t.getAttribute('data-tip'); tip.classList.add('on'); } }
  });
})();
