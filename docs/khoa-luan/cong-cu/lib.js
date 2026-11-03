// Bộ vẽ sơ đồ chạy trong trình duyệt (Chrome không giao diện): nhận "spec" JSON, trả về chuỗi SVG.
// Các loại sơ đồ: activity (swimlane), sequence, class, erd, usecase. Xem README.md để biết định dạng spec.
(function () {
  const FONT = 'Arial, "Segoe UI", sans-serif';
  const C = {
    fill: '#8ED2F5', stroke: '#3E7FA6', line: '#222', lane: '#8a8f98', head: '#E8EEF3',
    frame: '#555', act: '#BFE6F9', note: '#FFF8C6', ret: '#FFFFFF',
  };
  const cv = document.createElement('canvas').getContext('2d');
  function tw(t, size, bold) { cv.font = (bold ? 'bold ' : '') + size + 'px ' + FONT; return cv.measureText(t).width; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function wrap(text, maxW, size, bold) {
    const out = [];
    String(text).split('\n').forEach((para) => {
      const words = para.split(/\s+/).filter(Boolean);
      let cur = '';
      words.forEach((w) => {
        const t = cur ? cur + ' ' + w : w;
        if (tw(t, size, bold) <= maxW || !cur) cur = t; else { out.push(cur); cur = w; }
      });
      out.push(cur);
    });
    return out;
  }
  function textBlock(lines, cx, cy, size, opt) {
    opt = opt || {};
    const lh = size + 3, h = lines.length * lh;
    let y = cy - h / 2 + lh / 2 + size * 0.34;
    const anchor = opt.anchor || 'middle';
    let s = '';
    lines.forEach((l) => {
      s += `<text x="${cx}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" font-family='${FONT}'${opt.bold ? ' font-weight="bold"' : ''}${opt.italic ? ' font-style="italic"' : ''} fill="${opt.fill || '#000'}">${esc(l)}</text>`;
      y += lh;
    });
    return s;
  }
  const defs = `<defs>
    <marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#222"/></marker>
    <marker id="ao" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="#222" stroke-width="1.4"/></marker>
    <marker id="tri" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto"><path d="M1 1 L11 6 L1 11 Z" fill="#fff" stroke="#222" stroke-width="1.2"/></marker>
  </defs>`;
  function wrapSvg(w, h, body, title) {
    const t = title ? `<text x="${w / 2}" y="22" text-anchor="middle" font-size="15" font-weight="bold" font-family='${FONT}'>${esc(title)}</text>` : '';
    return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#fff"/>${defs}${t}${body}</svg>` };
  }

  // ---------------------------------------------------------------- ACTIVITY
  function activity(spec) {
    const lanes = spec.lanes, n = lanes.length;
    const laneW = spec.laneWidth || (n <= 2 ? 480 : n === 3 ? 410 : 340);
    const top = spec.title ? 34 : 8, headH = 34, FS = 12;
    const mainFrac = 0.27, brFrac = 0.8;
    const mainW = laneW * 0.44, brW = laneW * 0.36;
    const mx = (l) => l * laneW + laneW * mainFrac + 10;
    const bx = (l) => l * laneW + laneW * brFrac + 10;
    const x0 = 10;
    let body = '', y = top + headH + 26;
    const edges = [];
    const placed = {};
    const nodes = spec.nodes;
    function boxH(lines) { return Math.max(40, lines.length * (FS + 3) + 18); }
    function drawAction(cx, cy, w, text, kind) {
      const lines = wrap(text, w - 16, FS), h = boxH(lines);
      return { cx, cy, w, h, lines, kind: kind || 'action' };
    }
    function paint(b) {
      let s = '';
      if (b.kind === 'return') {
        s += `<rect x="${b.cx - b.w / 2}" y="${b.cy - b.h / 2}" width="${b.w}" height="${b.h}" rx="${b.h / 2}" fill="#fff" stroke="${C.stroke}" stroke-width="1.2" stroke-dasharray="5 3"/>`;
        s += textBlock(b.lines, b.cx, b.cy, FS - 1, { italic: true });
      } else {
        s += `<rect x="${b.cx - b.w / 2}" y="${b.cy - b.h / 2}" width="${b.w}" height="${b.h}" rx="9" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.2"/>`;
        s += textBlock(b.lines, b.cx, b.cy, FS);
      }
      return s;
    }
    function arrow(pts, label, lblAt) {
      let d = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
      let s = `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="1.1" marker-end="url(#ah)"/>`;
      if (label) {
        const a = lblAt || [pts[0][0] + 4, (pts[0][1] + pts[1][1]) / 2];
        s += `<text x="${a[0]}" y="${a[1]}" font-size="10" font-family='${FONT}' fill="#222">[${esc(label)}]</text>`;
      }
      return s;
    }
    // đặt từng nút theo thứ tự
    let prev = null;
    nodes.forEach((nd, i) => {
      const lane = nd.lane || 0, cx = mx(lane);
      let b;
      if (nd.kind === 'start') b = { cx, cy: y + 9, w: 18, h: 18, kind: 'start' };
      else if (nd.kind === 'end') b = { cx, cy: y + 12, w: 24, h: 24, kind: 'end' };
      else if (nd.kind === 'decision') {
        const w = mainW + 24, lines = wrap(nd.text, w * 0.58, FS), h = Math.max(58, lines.length * (FS + 3) + 34);
        b = { cx, cy: y + h / 2, w, h, lines, kind: 'decision' };
      } else { b = drawAction(cx, 0, mainW, nd.text); b.cy = y + b.h / 2; }
      b.lane = lane; b.node = nd;
      placed[nd.id || i] = b;
      if (prev) {
        const gap = nd.gap || 0;
        edges.push({ from: prev, to: b, label: prev.node.kind === 'decision' ? (prev.node.yes || '') : '' });
      }
      body += paint2(b);
      let bottom = b.cy + b.h / 2;
      // nhánh phụ của nút quyết định
      if (nd.kind === 'decision' && nd.branch) {
        const br = nd.branch, chain = [];
        const texts = br.texts || (br.text ? [br.text] : []);
        let by = null, cyb = b.cy;
        let first = true, bbottom = 0, last = null;
        texts.forEach((t) => {
          const nb = drawAction(bx(lane), 0, brW, t);
          nb.cy = (first ? b.cy : last.cy + last.h / 2 + 22 + nb.h / 2);
          if (first) { nb.cy = Math.max(nb.cy, y + nb.h / 2); }
          chain.push(nb); last = nb; first = false;
        });
        // nút kết thúc nhánh
        const tail = br.then || 'end';
        let tb;
        if (typeof tail === 'string' && tail.startsWith('return')) {
          tb = drawAction(bx(lane), 0, brW * 0.8, br.returnText || (tail.indexOf(':') > 0 ? 'Quay lại bước ' + tail.split(':')[1] : 'Quay lại'), 'return');
        } else if (typeof tail === 'object' && tail.return) {
          tb = drawAction(bx(lane), 0, brW * 0.8, tail.return, 'return');
        } else tb = { cx: bx(lane), w: 24, h: 24, kind: 'end', cy: 0 };
        tb.cy = (chain.length ? last.cy + last.h / 2 : b.cy - 12) + 22 + tb.h / 2;
        if (!chain.length) tb.cy = b.cy;
        // vẽ nhánh
        chain.forEach((c) => { body += paint2(c); });
        body += paint2(tb);
        // cạnh quyết định -> nhánh
        const target = chain[0] || tb;
        const sx = b.cx + b.w / 2, tx = target.cx - target.w / 2;
        let lbl = br.label ? `<text x="${target.cx - target.w / 2}" y="${target.cy - target.h / 2 - 5}" font-size="10" font-family='${FONT}'>[${esc(br.label)}]</text>` : '';
        body += `<path d="M${sx} ${b.cy} L${tx} ${target.cy}" fill="none" stroke="${C.line}" stroke-width="1.1" marker-end="url(#ah)"/>` + lbl;
        for (let k = 0; k < chain.length; k++) {
          const a = chain[k], nx = chain[k + 1] || tb;
          body += `<path d="M${a.cx} ${a.cy + a.h / 2} L${nx.cx} ${nx.cy - nx.h / 2}" fill="none" stroke="${C.line}" stroke-width="1.1" marker-end="url(#ah)"/>`;
        }
        bottom = Math.max(bottom, tb.cy + tb.h / 2);
      }
      prev = b;
      const next = nodes[i + 1];
      const gap = next && next.lane !== nd.lane ? 40 : 30;
      y = bottom + gap;
    });
    function paint2(b) {
      if (b.kind === 'start') return `<circle cx="${b.cx}" cy="${b.cy}" r="9" fill="#111"/>`;
      if (b.kind === 'end') return `<circle cx="${b.cx}" cy="${b.cy}" r="11" fill="#fff" stroke="#111" stroke-width="1.6"/><circle cx="${b.cx}" cy="${b.cy}" r="6.5" fill="#111"/>`;
      if (b.kind === 'decision') {
        const hw = b.w / 2, hh = b.h / 2;
        return `<polygon points="${b.cx},${b.cy - hh} ${b.cx + hw},${b.cy} ${b.cx},${b.cy + hh} ${b.cx - hw},${b.cy}" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.2"/>` + textBlock(b.lines, b.cx, b.cy, FS);
      }
      return paint(b);
    }
    // cạnh chính
    edges.forEach((e) => {
      const a = e.from, b = e.to;
      const ay = a.cy + a.h / 2, by = b.cy - b.h / 2;
      let pts;
      if (Math.abs(a.cx - b.cx) < 1) pts = [[a.cx, ay], [b.cx, by]];
      else { const my = (ay + by) / 2; pts = [[a.cx, ay], [a.cx, my], [b.cx, my], [b.cx, by]]; }
      let lbl = '';
      if (e.label) lbl = `<text x="${a.cx + 5}" y="${ay + 12}" font-size="10" font-family='${FONT}'>[${esc(e.label)}]</text>`;
      body += `<path d="M${pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')}" fill="none" stroke="${C.line}" stroke-width="1.1" marker-end="url(#ah)"/>` + lbl;
    });
    const H = y + 6, W = n * laneW + 20;
    // làn bơi
    let lanesSvg = '';
    for (let i = 0; i < n; i++) {
      lanesSvg += `<rect x="${x0 + i * laneW}" y="${top}" width="${laneW}" height="${H - top - 4}" fill="none" stroke="${C.lane}" stroke-width="1.2"/>`;
      lanesSvg += `<rect x="${x0 + i * laneW}" y="${top}" width="${laneW}" height="${headH}" fill="${C.head}" stroke="${C.lane}" stroke-width="1.2"/>`;
      lanesSvg += textBlock([lanes[i]], x0 + i * laneW + laneW / 2, top + headH / 2, 13, { bold: true });
    }
    // dịch nút chính theo x0: mx đã cộng 10
    return wrapSvg(W, H, lanesSvg + body, spec.title);
  }

  // ---------------------------------------------------------------- SEQUENCE
  function sequence(spec) {
    const L = spec.lifelines, FS = 11;
    const info = {};
    const hw = L.map((l) => Math.max(96, Math.min(150, tw(l.label, 12, true) + 26)));
    let xs = [], cx = 30 + hw[0] / 2;
    L.forEach((l, i) => {
      if (i > 0) cx += Math.max(spec.gap || 170, (hw[i] + hw[i - 1]) / 2 + 60);
      xs.push(cx); info[l.id] = { i, x: cx, w: hw[i], l };
    });
    const W = xs[xs.length - 1] + hw[hw.length - 1] / 2 + 60;
    const headTop = spec.title ? 34 : 10, headH = 64;
    let y = headTop + headH + 30, body = '', frames = '', acts = '', lifelines = '';
    const stack = [];
    let FID = 0;
    const actBars = [];
    function span(ids) { const xsv = ids.map((i) => info[i].x); return [Math.min(...xsv), Math.max(...xsv)]; }
    function collect(items, set) {
      items.forEach((it) => {
        if (it.msg) { set.add(it.msg.from); set.add(it.msg.to); } else if (it.frame) it.frame.sections.forEach((s) => collect(s.items, set));
      });
    }
    function run(items, depth) {
      let minX = Infinity, maxX = -Infinity;
      items.forEach((it) => {
        if (it.msg) {
          const m = it.msg, a = info[m.from], b = info[m.to];
          if (!a || !b) throw new Error('lifeline không có: ' + m.from + ' / ' + m.to);
          const kind = m.kind || 'call';
          if (m.from === m.to) {
            const lines = wrap(m.text, 170, FS), h = Math.max(30, lines.length * (FS + 3) + 16);
            const x1 = a.x + 5 + (stack.filter((s) => s.id === m.from).length) * 4;
            body += `<path d="M${x1} ${y} L${x1 + 36} ${y} L${x1 + 36} ${y + h - 10} L${x1} ${y + h - 10}" fill="none" stroke="#222" stroke-width="1.1" marker-end="url(#ah)"/>`;
            body += textBlock(lines, x1 + 42, y + (h - 10) / 2, FS, { anchor: 'start' });
            minX = Math.min(minX, a.x); maxX = Math.max(maxX, x1 + 42 + 170);
            y += h + 6;
          } else {
            const dist = Math.abs(b.x - a.x), lines = wrap(m.text, Math.max(110, dist - 22), FS);
            const th = lines.length * (FS + 3), dir = b.x > a.x ? 1 : -1;
            const ya = y + th + 4;
            // người gọi lấy lại quyền điều khiển: đóng các thanh kích hoạt do nó gọi mà chưa trả về
            for (let k = stack.length - 1; k >= 0; k--) if (stack[k].caller === m.from) { actBars.push({ id: stack[k].id, y1: stack[k].y, y2: ya - 6, d: k }); stack.splice(k, 1); }
            const sa = a.x + dir * (4 + stack.filter((s) => s.id === m.from).length * 4);
            const sb = b.x - dir * (kind === 'call' || kind === 'async' ? 5 : 5);
            if (kind === 'call' || kind === 'async') stack.push({ id: m.to, y: ya, caller: m.from });
            if (kind === 'return') {
              for (let k = stack.length - 1; k >= 0; k--) if (stack[k].id === m.from) { actBars.push({ id: m.from, y1: stack[k].y, y2: ya, d: k }); stack.splice(k, 1); break; }
            }
            body += `<path d="M${sa} ${ya}  L${sb} ${ya}" fill="none" stroke="#222" stroke-width="1.1"${kind === 'return' ? ' stroke-dasharray="5 3"' : ''} marker-end="url(#${kind === 'call' ? 'ah' : kind === 'async' ? 'ao' : 'ao'})"/>`;
            body += textBlock(lines, (a.x + b.x) / 2, y + th / 2 - 1, FS);
            minX = Math.min(minX, a.x, b.x); maxX = Math.max(maxX, a.x, b.x);
            y += th + 20;
            if (kind === 'async') { const s0 = stack.pop(); actBars.push({ id: m.to, y1: s0.y, y2: ya + 14, d: 0 }); }
          }
        } else if (it.frame) {
          const f = it.frame, y0 = y, fid = ++FID;
          y += 22;
          let fmin = Infinity, fmax = -Infinity;
          const secLines = [];
          f.sections.forEach((s, si) => {
            if (si > 0) { secLines.push(y - 8); }
            if (s.guard) { body += `<text x="@@${fid}_${si}@@" y="${y + 8}" font-size="11" font-family='${FONT}'>[${esc(s.guard)}]</text>`; }
            y += s.guard ? 24 : 6;
            const r = run(s.items, depth + 1);
            fmin = Math.min(fmin, r[0]); fmax = Math.max(fmax, r[1]);
          });
          y += 10;
          if (!isFinite(fmin)) { fmin = xs[0]; fmax = xs[xs.length - 1]; }
          const L0 = fmin - 24 - depth * 0, R0 = fmax + 30;
          const fl = L0, fr = R0;
          let fs = `<rect x="${fl}" y="${y0}" width="${fr - fl}" height="${y - y0}" fill="none" stroke="${C.frame}" stroke-width="1.2"/>`;
          fs += `<path d="M${fl} ${y0} H${fl + 44} V${y0 + 12} L${fl + 38} ${y0 + 18} H${fl} Z" fill="#E8EEF3" stroke="${C.frame}" stroke-width="1.2"/>`;
          fs += `<text x="${fl + 6}" y="${y0 + 13}" font-size="11" font-weight="bold" font-family='${FONT}'>${esc(f.type || 'alt')}</text>`;
          secLines.forEach((sy) => { fs += `<line x1="${fl}" y1="${sy}" x2="${fr}" y2="${sy}" stroke="${C.frame}" stroke-width="1" stroke-dasharray="6 4"/>`; });
          frames += fs;
          // sửa vị trí chữ guard
          f.sections.forEach((s, si) => { body = body.replace('@@' + fid + '_' + si + '@@', fl + 50); });
          minX = Math.min(minX, fl); maxX = Math.max(maxX, fr);
          y += 6;
        }
      });
      return [minX, maxX];
    }
    run(spec.items, 0);
    const endY = y + 10;
    stack.forEach((s) => actBars.push({ id: s.id, y1: s.y, y2: endY - 10, d: 0 }));
    // đường đời + thanh kích hoạt
    L.forEach((l) => {
      const o = info[l.id];
      lifelines += `<line x1="${o.x}" y1="${headTop + headH}" x2="${o.x}" y2="${endY}" stroke="#666" stroke-width="1" stroke-dasharray="6 4"/>`;
    });
    actBars.forEach((a) => { const o = info[a.id]; acts += `<rect x="${o.x - 5 + a.d * 4}" y="${a.y1 - 4}" width="10" height="${Math.max(10, a.y2 - a.y1 + 8)}" fill="${C.act}" stroke="${C.stroke}" stroke-width="1"/>`; });
    // đầu cột
    let heads = '';
    L.forEach((l) => {
      const o = info[l.id], k = l.kind || 'control';
      const cy = headTop + 24;
      if (k === 'actor') {
        heads += `<g stroke="#222" stroke-width="1.4" fill="${C.fill}"><circle cx="${o.x}" cy="${cy - 10}" r="7"/><path d="M${o.x} ${cy - 3} V${cy + 12} M${o.x - 11} ${cy + 3} H${o.x + 11} M${o.x} ${cy + 12} L${o.x - 9} ${cy + 24} M${o.x} ${cy + 12} L${o.x + 9} ${cy + 24}" fill="none"/></g>`;
      } else if (k === 'boundary') {
        heads += `<g stroke="${C.stroke}" stroke-width="1.5" fill="${C.fill}"><circle cx="${o.x + 4}" cy="${cy + 4}" r="12"/><path d="M${o.x - 14} ${cy - 8} V${cy + 16} M${o.x - 14} ${cy + 4} H${o.x - 8}" fill="none"/></g>`;
      } else if (k === 'entity') {
        heads += `<g stroke="${C.stroke}" stroke-width="1.5" fill="${C.fill}"><circle cx="${o.x}" cy="${cy + 2}" r="12"/><path d="M${o.x - 12} ${cy + 17} H${o.x + 12}" fill="none"/></g>`;
      } else if (k === 'database') {
        heads += `<g stroke="${C.stroke}" stroke-width="1.5" fill="${C.fill}"><ellipse cx="${o.x}" cy="${cy - 6}" rx="12" ry="5"/><path d="M${o.x - 12} ${cy - 6} V${cy + 10} A12 5 0 0 0 ${o.x + 12} ${cy + 10} V${cy - 6}"/></g>`;
      } else if (k === 'external') {
        heads += `<g stroke="${C.stroke}" stroke-width="1.5" fill="#fff"><rect x="${o.x - 14}" y="${cy - 10}" width="28" height="24" rx="3"/></g>`;
      } else { // control
        heads += `<g stroke="${C.stroke}" stroke-width="1.5" fill="${C.fill}"><circle cx="${o.x}" cy="${cy + 2}" r="12"/><path d="M${o.x - 3} ${cy - 11} L${o.x + 4} ${cy - 15} M${o.x - 3} ${cy - 11} L${o.x + 3} ${cy - 5}" fill="none"/></g>`;
      }
      const lines = wrap(l.label, o.w, 11, false);
      heads += textBlock(lines, o.x, headTop + 52, 11);
    });
    return wrapSvg(W, endY + 16, lifelines + frames + acts + body + heads, spec.title);
  }

  // ---------------------------------------------------------------- CLASS / ERD (hộp + quan hệ)
  function boxes(spec, erd) {
    const FS = 11.5;
    const keyW = (rows) => Math.max(20, Math.max(...rows.map((r) => tw(r.key || '', 9.5, true))) + 8);
    const items = (erd ? spec.tables : spec.classes).map((c) => {
      const name = c.name;
      let rows;
      if (erd) rows = (c.cols || []).map((k) => ({ key: k.k || '', n: k.n, t: k.t || '' }));
      else rows = null;
      let wmax = tw((c.stereotype ? '«' + c.stereotype + '» ' : '') + name, 12.5, true) + 24, h;
      let attrs = [], methods = [];
      if (erd) {
        rows.forEach((r) => { wmax = Math.max(wmax, 14 + keyW(rows) + tw(r.n, FS) + 14 + tw(r.t, FS, false) + 16); });
        h = 30 + rows.length * 17 + 8;
      } else {
        attrs = c.attrs || []; methods = c.methods || [];
        [...attrs, ...methods].forEach((a) => { wmax = Math.max(wmax, tw(a, FS) + 20); });
        h = (c.stereotype ? 40 : 30) + Math.max(1, attrs.length) * 16 + 10 + (methods.length ? methods.length * 16 + 8 : 0);
      }
      return { c, id: c.id || c.name, w: Math.ceil(wmax), h, rows, attrs, methods, col: c.col || 0, row: c.row || 0 };
    });
    const cols = Math.max(...items.map((i) => i.col)) + 1, rowsN = Math.max(...items.map((i) => i.row)) + 1;
    const cw = Array(cols).fill(0), rh = Array(rowsN).fill(0);
    items.forEach((i) => { cw[i.col] = Math.max(cw[i.col], i.w); rh[i.row] = Math.max(rh[i.row], i.h); });
    const gx = spec.gapX || 90, gy = spec.gapY || 70, left = 24, top = (spec.title ? 40 : 18) + 4;
    const cx0 = [], ry0 = [];
    let acc = left; cw.forEach((w, i) => { cx0[i] = acc; acc += w + gx; });
    const W = acc - gx + left; acc = top; rh.forEach((h, i) => { ry0[i] = acc; acc += h + gy; });
    const H = acc - gy + 20;
    const byId = {};
    items.forEach((i) => { i.x = cx0[i.col] + (cw[i.col] - i.w) / 2; i.y = ry0[i.row]; byId[i.id] = i; });
    let svg = '';
    // quan hệ (vẽ trước)
    function edgePt(a, b) {
      const acx = a.x + a.w / 2, acy = a.y + a.h / 2, bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
      const dx = bcx - acx, dy = bcy - acy;
      const sx = dx === 0 ? Infinity : (a.w / 2) / Math.abs(dx), sy = dy === 0 ? Infinity : (a.h / 2) / Math.abs(dy);
      const s = Math.min(sx, sy);
      return [acx + dx * s, acy + dy * s];
    }
    (spec.relations || []).forEach((r) => {
      const a = byId[r.from], b = byId[r.to];
      if (!a || !b) throw new Error('lớp/bảng không có: ' + r.from + ' / ' + r.to);
      const p = edgePt(a, b), q = edgePt(b, a);
      const kind = r.kind || 'assoc';
      let mk = '', ms = '', dash = '';
      if (kind === 'inherit') mk = ' marker-end="url(#tri)"';
      else if (kind === 'dep') { dash = ' stroke-dasharray="5 3"'; mk = ' marker-end="url(#ao)"'; }
      else if (kind === 'assoc-dir') mk = ' marker-end="url(#ao)"';
      svg += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#222" stroke-width="1.1"${dash}${mk}/>`;
      const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (kind === 'comp' || kind === 'agg') {
        const d = 9, ux = Math.cos(ang), uy = Math.sin(ang);
        const pts = [[p[0], p[1]], [p[0] + ux * d + -uy * 5, p[1] + uy * d + ux * 5], [p[0] + ux * d * 2, p[1] + uy * d * 2], [p[0] + ux * d + uy * 5, p[1] + uy * d - ux * 5]];
        svg += `<polygon points="${pts.map((t) => t.join(',')).join(' ')}" fill="${kind === 'comp' ? '#222' : '#fff'}" stroke="#222" stroke-width="1"/>`;
      }
      const lab = (t, at, off) => `<text x="${at[0] + off[0]}" y="${at[1] + off[1]}" font-size="10.5" font-family='${FONT}' text-anchor="middle">${esc(t)}</text>`;
      if (r.mFrom) svg += lab(r.mFrom, [p[0] + Math.cos(ang) * 14, p[1] + Math.sin(ang) * 14], [Math.sin(ang) * -8 - 4, Math.cos(ang) * 8 - 2]);
      if (r.mTo) svg += lab(r.mTo, [q[0] - Math.cos(ang) * 14, q[1] - Math.sin(ang) * 14], [Math.sin(ang) * -8 - 4, Math.cos(ang) * 8 - 2]);
      if (r.label) {
        const mxp = (p[0] + q[0]) / 2, myp = (p[1] + q[1]) / 2, w = tw(r.label, 10.5) + 6;
        svg += `<rect x="${mxp - w / 2}" y="${myp - 8}" width="${w}" height="14" fill="#fff"/>` + lab(r.label, [mxp, myp], [0, 3]);
      }
    });
    // hộp
    items.forEach((i) => {
      const c = i.c;
      svg += `<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" fill="#F4FAFE" stroke="${C.stroke}" stroke-width="1.3"/>`;
      const headH = (!erd && c.stereotype) ? 40 : 30;
      svg += `<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${headH}" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.3"/>`;
      if (!erd && c.stereotype) {
        svg += textBlock(['«' + c.stereotype + '»'], i.x + i.w / 2, i.y + 11, 10.5, { italic: true });
        svg += textBlock([c.name], i.x + i.w / 2, i.y + 27, 12.5, { bold: true });
      } else svg += textBlock([(erd && c.schema ? c.schema + '.' : '') + c.name], i.x + i.w / 2, i.y + 15, 12.5, { bold: true });
      if (erd) {
        i.rows.forEach((r, k) => {
          const yy = i.y + 30 + 4 + k * 17 + 11;
          if (r.key) svg += `<text x="${i.x + 6}" y="${yy}" font-size="9.5" font-weight="bold" font-family='${FONT}' fill="${r.key.indexOf('PK') >= 0 ? '#B03A00' : '#1B5E20'}">${esc(r.key)}</text>`;
          svg += `<text x="${i.x + 10 + keyW(i.rows)}" y="${yy}" font-size="${FS}" font-family='${FONT}'${r.key.indexOf('PK') >= 0 ? ' font-weight="bold"' : ''}>${esc(r.n)}</text>`;
          svg += `<text x="${i.x + i.w - 8}" y="${yy}" font-size="${FS}" font-family='${FONT}' text-anchor="end" fill="#444">${esc(r.t)}</text>`;
        });
      } else {
        const yA = i.y + headH + 4;
        (i.attrs.length ? i.attrs : ['']).forEach((a, k) => { svg += `<text x="${i.x + 8}" y="${yA + k * 16 + 12}" font-size="${FS}" font-family='${FONT}'>${esc(a)}</text>`; });
        if (i.methods.length) {
          const ySep = yA + Math.max(1, i.attrs.length) * 16 + 4;
          svg += `<line x1="${i.x}" y1="${ySep}" x2="${i.x + i.w}" y2="${ySep}" stroke="${C.stroke}" stroke-width="1.2"/>`;
          i.methods.forEach((a, k) => { svg += `<text x="${i.x + 8}" y="${ySep + 4 + k * 16 + 12}" font-size="${FS}" font-family='${FONT}'>${esc(a)}</text>`; });
        }
      }
    });
    return wrapSvg(W, H, svg, spec.title);
  }

  // ---------------------------------------------------------------- USE CASE
  function usecase(spec) {
    const FS = 12;
    const ucs = spec.usecases;
    const colN = Math.max(...ucs.map((u) => u.col || 0)) + 1;
    const ucInfo = {};
    ucs.forEach((u) => {
      const lines = wrap(u.label + (u.note ? '\n' + u.note : ''), 150, FS);
      const w = Math.min(230, Math.max(...lines.map((l) => tw(l, FS))) + 46), h = Math.max(44, lines.length * 15 + 22);
      ucInfo[u.id] = { u, lines, w, h, col: u.col || 0 };
    });
    const colW = []; for (let c = 0; c < colN; c++) colW[c] = Math.max(...ucs.filter((u) => (u.col || 0) === c).map((u) => ucInfo[u.id].w), 120);
    const rowGap = 26;
    // vị trí hàng: nếu có u.row thì dùng, ngược lại tự tăng dần trong cột
    const colY = Array(colN).fill(0);
    const colGap = spec.colGap || 90;
    ucs.forEach((u) => { const o = ucInfo[u.id]; if (u.row === undefined) { o.rowY = colY[o.col]; colY[o.col] += o.h + rowGap; } });
    ucs.forEach((u) => { const o = ucInfo[u.id]; if (u.row !== undefined) { o.rowY = u.row * 70; } });
    const sysTop = 44, pad = 26;
    const inner = Math.max(...ucs.map((u) => ucInfo[u.id].rowY + ucInfo[u.id].h));
    const sysH = inner + pad * 2 + 18;
    const sysW = colW.reduce((a, b) => a + b, 0) + colGap * (colN - 1) + pad * 2;
    const actors = spec.actors;
    const leftN = actors.filter((a) => a.side !== 'right').length, rightN = actors.filter((a) => a.side === 'right').length;
    const marginL = leftN ? 120 : 20, marginR = rightN ? 120 : 20;
    const sysX = marginL, W = marginL + sysW + marginR, H = sysTop + sysH + 20;
    const colX = []; let ax = sysX + pad; colW.forEach((w, i) => { colX[i] = ax; ax += w + colGap; });
    ucs.forEach((u) => { const o = ucInfo[u.id]; o.cx = colX[o.col] + colW[o.col] / 2; o.cy = sysTop + pad + 18 + o.rowY + o.h / 2; });
    // diễn viên
    const aInfo = {};
    ['left', 'right'].forEach((side) => {
      const list = actors.filter((a) => (a.side || 'left') === side);
      list.forEach((a, k) => {
        const links = (spec.links || []).filter((l) => l.actor === a.id).map((l) => ucInfo[l.uc]).filter(Boolean);
        let cy = a.y !== undefined ? a.y : (links.length ? links.reduce((s, o) => s + o.cy, 0) / links.length : sysTop + sysH / 2);
        aInfo[a.id] = { a, x: side === 'left' ? sysX / 2 : sysX + sysW + marginR / 2, y: cy, side };
      });
      // tránh chồng
      list.map((a) => aInfo[a.id]).sort((p, q) => p.y - q.y).forEach((o, k, arr) => { if (k > 0 && o.y - arr[k - 1].y < 90) o.y = arr[k - 1].y + 90; });
    });
    let svg = `<rect x="${sysX}" y="${sysTop}" width="${sysW}" height="${sysH}" fill="#E4F4FD" stroke="${C.stroke}" stroke-width="1.4"/>`;
    svg += textBlock([spec.systemName || 'Hệ thống'], sysX + sysW / 2, sysTop + 16, 13, { bold: true });
    // đường liên kết
    (spec.links || []).forEach((l) => {
      const A = aInfo[l.actor], U = ucInfo[l.uc];
      if (!A || !U) throw new Error('link sai: ' + l.actor + ' ' + l.uc);
      const sx = A.x + (A.side === 'left' ? 12 : -12);
      // điểm chạm trên elip
      const dx = sx - U.cx, dy = A.y - U.cy, rx = U.w / 2, ry = U.h / 2;
      const t = 1 / Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2);
      svg += `<line x1="${sx}" y1="${A.y}" x2="${U.cx + dx * t}" y2="${U.cy + dy * t}" stroke="#222" stroke-width="1"/>`;
    });
    // include / extend
    (spec.rel || []).forEach((r) => {
      const a = ucInfo[r.from], b = ucInfo[r.to];
      if (!a || !b) throw new Error('rel sai: ' + r.from + ' ' + r.to);
      const dx = b.cx - a.cx, dy = b.cy - a.cy;
      const ea = (o, sgn) => { const t = 1 / Math.sqrt(((dx * sgn) / (o.w / 2)) ** 2 + ((dy * sgn) / (o.h / 2)) ** 2); return [o.cx + dx * sgn * t, o.cy + dy * sgn * t]; };
      const p = ea(a, 1), q = ea(b, -1);
      svg += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#222" stroke-width="1" stroke-dasharray="6 3" marker-end="url(#ao)"/>`;
      const mxp = (p[0] + q[0]) / 2, myp = (p[1] + q[1]) / 2;
      svg += `<text x="${mxp}" y="${myp - 4}" font-size="10.5" font-style="italic" font-family='${FONT}' text-anchor="middle">«${esc(r.kind || 'include')}»</text>`;
    });
    ucs.forEach((u) => {
      const o = ucInfo[u.id];
      svg += `<ellipse cx="${o.cx}" cy="${o.cy}" rx="${o.w / 2}" ry="${o.h / 2}" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.2"/>`;
      svg += textBlock(o.lines, o.cx, o.cy, FS);
    });
    actors.forEach((a) => {
      const A = aInfo[a.id], x = A.x, y = A.y;
      svg += `<g stroke="#222" stroke-width="1.4" fill="${C.fill}"><circle cx="${x}" cy="${y - 28}" r="8"/><path d="M${x} ${y - 20} V${y + 2} M${x - 13} ${y - 12} H${x + 13} M${x} ${y + 2} L${x - 11} ${y + 18} M${x} ${y + 2} L${x + 11} ${y + 18}" fill="none"/></g>`;
      svg += textBlock(wrap(a.label, 110, 11.5), x, y + 36, 11.5, { bold: true });
    });
    return wrapSvg(W, H + 20, svg, spec.title);
  }


  // ---------------------------------------------------------------- TREE (sơ đồ phân cấp chức năng)
  function tree(spec) {
    const FS = 11.5, groups = spec.groups;
    const gw = groups.map((g) => {
      const lines = wrap(g.name, 150, 12.5, true);
      const iw = Math.max(150, ...g.items.map((t) => Math.min(190, tw(t, FS) + 22)));
      return { g, lines, w: Math.max(iw + 26, Math.min(200, Math.max(...lines.map((l) => tw(l, 12.5, true))) + 24)), iw };
    });
    const gap = 26, top = spec.title ? 40 : 14;
    let x = 20; const rootH = 44, rootY = top;
    const gy = rootY + rootH + 44;
    let maxBottom = 0, body = '';
    const centers = [];
    gw.forEach((o) => {
      o.x = x; o.cx = x + o.w / 2; centers.push(o.cx);
      const hg = Math.max(36, o.lines.length * 15 + 14);
      body += `<rect x="${o.cx - Math.min(o.w, 200) / 2}" y="${gy}" width="${Math.min(o.w, 200)}" height="${hg}" rx="6" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.3"/>`;
      body += textBlock(o.lines, o.cx, gy + hg / 2, 12.5, { bold: true });
      let yy = gy + hg + 14;
      const lineX = o.x + 8;
      const startY = gy + hg;
      let lastMid = startY;
      o.g.items.forEach((t) => {
        const lines = wrap(t, o.iw - 16, FS), h = Math.max(30, lines.length * 14 + 12);
        body += `<line x1="${lineX}" y1="${yy + h / 2}" x2="${lineX + 12}" y2="${yy + h / 2}" stroke="#555" stroke-width="1"/>`;
        body += `<rect x="${lineX + 12}" y="${yy}" width="${o.iw}" height="${h}" rx="5" fill="#F4FAFE" stroke="${C.stroke}" stroke-width="1"/>`;
        body += textBlock(lines, lineX + 12 + o.iw / 2, yy + h / 2, FS);
        lastMid = yy + h / 2; yy += h + 9;
      });
      body += `<line x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${lastMid}" stroke="#555" stroke-width="1"/>`;
      maxBottom = Math.max(maxBottom, yy);
      x += o.w + gap;
    });
    const W = x - gap + 20;
    const rootW = Math.min(W - 40, Math.max(260, tw(spec.root, 14, true) + 40));
    const rcx = W / 2;
    let head = `<rect x="${rcx - rootW / 2}" y="${rootY}" width="${rootW}" height="${rootH}" rx="7" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.5"/>` + textBlock([spec.root], rcx, rootY + rootH / 2, 14, { bold: true });
    const busY = rootY + rootH + 22;
    head += `<line x1="${rcx}" y1="${rootY + rootH}" x2="${rcx}" y2="${busY}" stroke="#555" stroke-width="1.2"/>`;
    head += `<line x1="${Math.min(...centers)}" y1="${busY}" x2="${Math.max(...centers)}" y2="${busY}" stroke="#555" stroke-width="1.2"/>`;
    centers.forEach((c) => { head += `<line x1="${c}" y1="${busY}" x2="${c}" y2="${gy}" stroke="#555" stroke-width="1.2"/>`; });
    return wrapSvg(W, maxBottom + 12, head + body, spec.title);
  }

  window.renderSpec = function (spec) {
    if (spec.type === 'tree') return tree(spec);
    if (spec.type === 'activity') return activity(spec);
    if (spec.type === 'sequence') return sequence(spec);
    if (spec.type === 'class') return boxes(spec, false);
    if (spec.type === 'erd') return boxes(spec, true);
    if (spec.type === 'usecase') return usecase(spec);
    throw new Error('Loại sơ đồ không hỗ trợ: ' + spec.type);
  };
})();
