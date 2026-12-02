/* Cây tiến hóa 7 cấp + bài kiểm tra tổng hợp (trắc nghiệm lẫn điền từ) + trừ lá khi quên từ */
(() => {
const V = window.EXTRA_VIEWS;
const BATCH = 20; // số từ "đã học" để mở bài kiểm tra tự động
const SP = [
 { n: 'Mầm cây', cap: 20, depth: 5, trunk: 80, tw: 11, shrink: .74, spread: .35, droop: 0, bark: '#b09074', leaf: 'M0 0C5-7 13-4 16 0C13 4 5 7 0 0Z', hue: [95, 140], sat: 52, lt: [34, 54], sc: [.8, 1.5] },
 { n: 'Liễu rủ', cap: 40, depth: 6, trunk: 70, tw: 10, shrink: .78, spread: .3, droop: .9, bark: '#a38a6d', leaf: 'M0 0C4-3 14-2 24 0C14 2 4 3 0 0Z', hue: [70, 110], sat: 55, lt: [45, 66], sc: [.9, 1.5], rot: 90 },
 { n: 'Thông xanh', cap: 60, pine: 1, bark: '#8a6a4f', leaf: 'M0 0C3-1.5 9-1.5 14 0C9 1.5 3 1.5 0 0Z', hue: [140, 165], sat: 55, lt: [22, 38], sc: [.8, 1.3] },
 { n: 'Anh đào', cap: 80, depth: 6, trunk: 72, tw: 12, shrink: .76, spread: .45, droop: .1, bark: '#7a5a4a', leaf: 'M0 0C3-6 10-6 11 0C10 6 3 6 0 0Z', hue: [330, 352], sat: 75, lt: [72, 88], sc: [.8, 1.5] },
 { n: 'Phong đỏ', cap: 100, depth: 6, trunk: 74, tw: 12, shrink: .75, spread: .4, droop: 0, bark: '#9a7a62', leaf: 'M0-8L2-3L8-4L4 0L8 4L2 3L0 8L-2 3L-8 4L-4 0L-8-4L-2-3Z', hue: [2, 38], sat: 80, lt: [42, 56], sc: [.7, 1.2] },
 { n: 'Bạch quả vàng', cap: 140, depth: 7, trunk: 76, tw: 13, shrink: .75, spread: .38, droop: 0, bark: '#b89a6a', leaf: 'M0 0L-8-10Q0-15 8-10Z', hue: [42, 56], sat: 92, lt: [50, 66], sc: [.7, 1.2], glow: 'drop-shadow(0 0 4px rgba(255,205,70,.8))' },
 { n: 'Cây thế giới', cap: 200, depth: 8, trunk: 78, tw: 14, shrink: .75, spread: .4, droop: 0, bark: '#cdb8ff', leaf: 'M0-7L2-2L7 0L2 2L0 7L-2 2L-7 0L-2-2Z', hue: [170, 300], sat: 90, lt: [62, 78], sc: [.7, 1.3], glow: 'drop-shadow(0 0 5px rgba(150,200,255,.9))', aura: 1 }
];
const CAP = SP.map(s => s.cap), LAST = SP.length - 1;
const learnedList = () => S.words.filter(w => w.st === 'learned');
const masteredList = () => S.words.filter(w => w.st === 'mastered');

function ensure() {
  if (!S.game) { const n = masteredList().length, l = Math.min(CAP[0], n); S.game = { lv: 0, leaves: l, bank: n - l }; }
  return S.game;
}
window.leafLose = () => { const g = ensure(); if (g.bank > 0) g.bank--; else g.leaves = Math.max(0, g.leaves - 1); };
const gain = () => { const g = ensure(); if (g.leaves < CAP[g.lv]) g.leaves++; else g.bank++; S.newLeaf = true; };
window.gameLabel = () => { const g = ensure(); return `🍃 ${g.leaves}/${CAP[g.lv]} · Cấp ${g.lv + 1}`; };
window.testDue = () => learnedList().length >= BATCH;
window.checkLearned = () => { if (learnedList().length >= BATCH) toast('Bạn đã học đủ ' + BATCH + ' từ! Hãy làm bài kiểm tra để lá mọc.'); };

const prevLogin = window.afterLogin;
window.afterLogin = async () => { if (prevLogin) await prevLogin(); ensure(); };

/* ----- Vẽ cây ----- */
const memo = [];
function gen(lv) {
  if (memo[lv]) return memo[lv];
  const c = SP[lv], r = rng(100 + lv * 37), segs = [], anch = [];
  if (c.pine) {
    segs.push([200, 400, 200, 95, 12]); anch.push([200, 95]);
    for (let k = 0; k < 15; k++) {
      const y = 380 - k * 19, len = 95 * (1 - k / 17) + 8;
      [-1, 1].forEach(s => { segs.push([200, y, 200 + s * len, y + len * .3, 3.2]); [.35, .55, .75, 1].forEach(f => anch.push([200 + s * len * f, y + len * .3 * f])); });
    }
  } else {
    (function g(x, y, a, l, w, d) {
      const x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; segs.push([x, y, x2, y2, w]);
      if (d >= 3) anch.push([x2, y2], [(x + x2) / 2, (y + y2) / 2]);
      if (d >= c.depth) return;
      const k = d < 2 ? 2 : (r() < .35 ? 3 : 2);
      for (let i = 0; i < k; i++) {
        const da = k === 2 ? (i ? 1 : -1) * (c.spread + r() * .3) : (i - 1) * (c.spread + .2 + r() * .2);
        let na = a + da; na += (na > 0 ? 1 : -1) * c.droop * d / c.depth;
        g(x2, y2, na, l * (c.shrink + r() * .08), w * .68, d + 1);
      }
    })(200, 400, 0, c.trunk, c.tw, 0);
  }
  return memo[lv] = { segs, anch };
}
function treeSVG(lv, n, newest) {
  const c = SP[lv], { segs, anch } = gen(lv); let lv_ = '';
  for (let i = 0; i < n; i++) {
    const r = rng(i * 97 + 13 + lv * 1000), a = anch[r() * anch.length | 0];
    const x = a[0] + (r() - .5) * 26, y = a[1] + (r() - .5) * 22, rot = c.rot != null ? c.rot + (r() - .5) * 40 : r() * 360 | 0, sc = c.sc[0] + r() * (c.sc[1] - c.sc[0]);
    const h = c.hue[0] + r() * (c.hue[1] - c.hue[0]) | 0, l = c.lt[0] + r() * (c.lt[1] - c.lt[0]) | 0;
    lv_ += `<path class="lf${newest && i === n - 1 ? ' pop' : ''}" d="${c.leaf}" fill="hsl(${h} ${c.sat}% ${l}%)" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(${sc.toFixed(2)})"/>`;
  }
  const br = segs.map(s => `<line x1="${s[0].toFixed(1)}" y1="${s[1].toFixed(1)}" x2="${s[2].toFixed(1)}" y2="${s[3].toFixed(1)}" stroke-width="${s[4].toFixed(1)}"/>`).join('');
  return `<svg id="tree" viewBox="0 20 400 400" role="img" aria-label="${c.n} có ${n} lá">${c.aura ? '<circle cx="200" cy="230" r="170" fill="rgba(140,170,255,.10)"/>' : ''}<ellipse cx="200" cy="404" rx="150" ry="9" fill="var(--line)"/><g stroke="${c.bark}" stroke-linecap="round">${br}</g><g style="filter:${c.glow || 'none'}">${lv_}</g></svg>`;
}

V.tree = m => {
  const g = ensure(), view = S.viewLv != null ? S.viewLv : g.lv, c = SP[view];
  const n = view < g.lv ? CAP[view] : view === g.lv ? g.leaves : 0;
  const full = g.leaves >= CAP[g.lv], svg = treeSVG(view, n, S.newLeaf && view === g.lv);
  S.newLeaf = false;
  m.innerHTML = `<div class="card" style="text-align:center">
    <div class="chips" style="justify-content:center">${SP.map((s, i) => `<button class="${i === view ? 'on' : ''}" data-act="glv" data-i="${i}">${i < g.lv ? '✓ ' : i > g.lv ? '🔒 ' : ''}Cấp ${i + 1}</button>`).join('')}</div>
    <h2 class="serif" style="margin:.2rem 0">${c.n}</h2>
    <p class="muted" style="margin:0 0 .5rem">${view > g.lv ? 'Cần làm đầy lá của cấp trước để mở khóa' : `${n} / ${CAP[view]} lá`}</p>
    <div class="prog"><i style="width:${n / CAP[view] * 100}%"></i></div>
    <div class="${S.evo ? 'evo' : ''}" style="opacity:${view > g.lv ? .35 : 1}">${svg}</div></div>`;
  S.evo = false;
  if (full && view === g.lv) m.insertAdjacentHTML('beforeend', g.lv < LAST
    ? `<div class="card" style="text-align:center"><b>🌟 Cây đã đầy lá!</b><p class="muted">${g.bank ? `Còn ${g.bank} lá chờ sẵn cho cây mới. ` : ''}Tiến hóa để bắt đầu cây cấp ${g.lv + 2}: ${SP[g.lv + 1].n} (${CAP[g.lv + 1]} lá).</p><button class="btn warn" data-act="gevo">Tiến hóa thành ${SP[g.lv + 1].n}</button></div>`
    : '<div class="card" style="text-align:center"><b>🎉 Bạn đã đạt cấp cao nhất!</b><p class="muted">Cây thế giới đã đầy lá.</p></div>');
  const ln = learnedList().length;
  m.insertAdjacentHTML('beforeend', `<div class="card"><div class="stat"><div><b>${masteredList().length}</b><span class="muted">từ đã thuộc</span></div><div><b>${ln}</b><span class="muted">chờ kiểm tra</span></div><div><b>${relearn().length}</b><span class="muted">cần học lại</span></div>${g.bank ? `<div><b>${g.bank}</b><span class="muted">lá chờ</span></div>` : ''}</div>
    ${ln ? `<p style="text-align:center;margin:.8rem 0 0"><button class="btn ${ln >= BATCH ? 'warn' : 'ghost'}" data-act="gtest" data-k="new">Làm bài kiểm tra (${ln} từ)</button></p>` : '<p class="muted" style="text-align:center;margin:.8rem 0 0">Học thuộc từ để mở bài kiểm tra. Qua bài kiểm tra, từ mới được tính là đã thuộc và mọc lá.</p>'}</div>`);
};

/* ----- Màn hình Học & kiểm tra: thêm thẻ kiểm tra ----- */
const baseStudy = vStudy;
V.study = m => {
  baseStudy(m);
  const ln = learnedList().length, ms = masteredList().length;
  m.insertAdjacentHTML('beforeend', `<div class="card"><h2 class="serif" style="margin-top:0">Kiểm tra</h2>
    <p class="muted">Từ trả lời đúng ${MASTER} lần liên tiếp thành "đã học". Đủ ${BATCH} từ đã học sẽ có bài kiểm tra gồm trắc nghiệm và điền từ. Qua bài kiểm tra thì từ mọc một lá. Kiểm tra lại từ đã thuộc mà sai sẽ bị trừ một lá.</p>
    <div class="row"><button class="btn ${ln >= BATCH ? 'warn' : ''}" data-act="gtest" data-k="new" ${ln ? '' : 'disabled'}>Kiểm tra từ đã học (${ln})</button>
    <button class="btn ghost" data-act="gtest" data-k="review" ${ms ? '' : 'disabled'}>Kiểm tra lại từ đã thuộc (${ms})</button></div></div>`);
};

/* ----- Bài kiểm tra ----- */
window.startTest = kind => {
  const pool = (kind === 'new' ? learnedList().sort((a, b) => (a.lt || 0) - (b.lt || 0)) : masteredList().sort((a, b) => (a.tt || 0) - (b.tt || 0))).slice(0, BATCH);
  if (!pool.length) return toast(kind === 'new' ? 'Chưa có từ nào chờ kiểm tra.' : 'Chưa có từ đã thuộc để kiểm tra lại.');
  const canMC = S.words.length >= 4, types = shuffle(pool.map((_, i) => canMC && i % 2 ? 'mc' : 'type'));
  S.ts = { kind, qs: shuffle(pool.map((w, i) => ({ w, type: types[i] }))), i: 0, ok: 0, gain: 0, lost: 0, fail: [] };
  S.tab = 'test'; S.sess = null; render();
};
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();
function judge(ok) {
  const t = S.ts, q = t.qs[t.i], w = q.w; if (q.done) return; q.done = true; q.ok = ok; w.tt = Date.now();
  if (ok) t.ok++;
  if (t.kind === 'new') {
    if (ok) { w.st = 'mastered'; w.sk = Math.max(w.sk || 0, MASTER); gain(); t.gain++; }
    else { w.st = 'relearn'; w.sk = 0; w.wr = (w.wr || 0) + 1; t.fail.push(w); }
  } else if (!ok) { w.st = 'relearn'; w.sk = 0; w.wr = (w.wr || 0) + 1; window.leafLose(); t.lost++; t.fail.push(w); }
  save(); hdr();
}
V.test = m => {
  const t = S.ts; if (!t) { m.innerHTML = '<div class="card">Chưa có bài kiểm tra nào.</div>'; return; }
  if (t.i >= t.qs.length) {
    m.innerHTML = `<div class="card" style="text-align:center"><h2 class="serif">Kết quả: ${t.ok} / ${t.qs.length}</h2>
      <p style="font-size:1.2rem">${t.kind === 'new' ? `🍃 +${t.gain} lá mọc thêm` : `🍂 −${t.lost} lá${t.lost ? '' : ' (bạn không mất lá nào)'}`}</p>
      ${t.fail.length ? `<p class="muted">Từ chưa thuộc, đã chuyển vào danh sách Học lại:</p><p>${t.fail.map(w => `${esc(w.en)} – ${esc(w.vi)}`).join('<br>')}</p>` : '<p class="muted">Bạn trả lời đúng tất cả!</p>'}
      <div class="row" style="justify-content:center"><button class="btn" data-act="gtree">Xem cây của tôi</button>${t.fail.length ? '<button class="btn warn" data-act="grelearn">Học lại các từ sai</button>' : ''}</div></div>`;
    return;
  }
  const q = t.qs[t.i], w = q.w, head = `<div class="prog"><i style="width:${t.i / t.qs.length * 100}%"></i></div><p class="muted">Câu ${t.i + 1} / ${t.qs.length} · ${t.kind === 'new' ? 'Kiểm tra từ đã học' : 'Kiểm tra lại từ đã thuộc'} · ${q.type === 'mc' ? 'Trắc nghiệm' : 'Điền từ'}</p>`;
  if (q.type === 'mc') {
    if (!q.opts) q.opts = shuffle([w, ...shuffle(S.words.filter(x => x.id !== w.id && x.vi !== w.vi)).slice(0, 3)]);
    m.innerHTML = head + `<div class="big serif">${esc(w.en)}</div>` + q.opts.map((o, j) => `<button class="opt${q.done ? (o.id === w.id ? ' right' : (q.pick === j ? ' wrong' : '')) : ''}" ${q.done ? 'disabled' : ''} data-act="gmc" data-j="${j}">${esc(o.vi)}</button>`).join('') + (q.done ? '<button class="btn" data-act="gnext">Tiếp tục</button>' : '');
  } else {
    m.innerHTML = head + `<div class="big serif">${esc(w.vi)}</div><p class="muted" style="text-align:center">Gõ từ tiếng Anh tương ứng</p>
      <div class="row"><input type="text" id="tans" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(q.typed || '')}" ${q.done ? 'disabled' : ''}><button class="btn" id="tgo2">${q.done ? 'Tiếp tục' : 'Kiểm tra'}</button></div>
      ${q.done ? `<p class="big" style="color:var(--${q.ok ? 'ok' : 'bad'})">${q.ok ? 'Chính xác' : 'Đáp án: ' + esc(w.en)}</p>` : ''}`;
    const inp = $('#tans'), go = () => { if (q.done) { t.i++; return render(); } q.typed = inp.value; judge(norm(inp.value) === norm(w.en)); render(); };
    $('#tgo2').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    if (q.done) $('#tgo2').focus(); else inp.focus();
  }
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const d = b.dataset;
  switch (d.act) {
    case 'glv': S.viewLv = +d.i; render(); break;
    case 'gevo': {
      const g = ensure(); if (g.leaves < CAP[g.lv] || g.lv >= LAST) return;
      g.lv++; const take = Math.min(CAP[g.lv], g.bank); g.leaves = take; g.bank -= take; S.viewLv = null; S.evo = true; save();
      toast(`🌟 Cây đã tiến hóa thành ${SP[g.lv].n}!`); render(); break;
    }
    case 'gtest': startTest(d.k); break;
    case 'gmc': { const t = S.ts, q = t.qs[t.i]; if (q.done) return; q.pick = +d.j; judge(q.opts[q.pick].id === q.w.id); render(); break; }
    case 'gnext': S.ts.i++; render(); break;
    case 'gtree': S.ts = null; S.tab = 'tree'; S.viewLv = null; render(); break;
    case 'grelearn': S.ts = null; begin('flash', 'relearn'); break;
  }
});

const st = document.createElement('style');
st.textContent = '.st.learned{color:#6aa5ff;border-color:#6aa5ff}.evo{animation:evo 1.6s ease-out}@keyframes evo{0%{transform:scale(.6);opacity:0;filter:brightness(3)}60%{transform:scale(1.05);opacity:1;filter:brightness(1.6)}100%{transform:scale(1);filter:none}}@media(prefers-reduced-motion:reduce){.evo{animation:none}}';
document.head.append(st);
})();
