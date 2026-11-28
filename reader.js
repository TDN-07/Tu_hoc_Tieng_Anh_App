/* Đọc hiểu nâng cấp: lọc theo chủ đề và cấp độ, tìm kiếm, nghe đọc, bài điền từ, đánh dấu đã đọc */
(() => {
const V = window.EXTRA_VIEWS, L = window.DATA.ARTICLES;
const topicOf = a => a.topic || 'Thiên nhiên & vũ trụ';
const lvlOf = a => a.level || 'B1';
const stop = () => { try { speechSynthesis.cancel(); } catch (e) {} S.speaking = false; };
const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function drawList() {
  const q = (S.rq || '').toLowerCase(), t = S.rt || 'Tất cả', l = S.rl || 'Mọi cấp';
  const items = L.map((a, i) => [a, i]).filter(([a]) => (t === 'Tất cả' || topicOf(a) === t) && (l === 'Mọi cấp' || lvlOf(a) === l) && (!q || (a.title + ' ' + a.vi).toLowerCase().includes(q)));
  $('#rlist').innerHTML = items.length ? items.map(([a, i]) => `<div class="card pack" data-act="open" data-i="${i}" style="cursor:pointer"><span class="num">${i + 1}</span>
    <div class="pbody"><b>${esc(a.title)}</b><div class="muted">${esc(a.vi)}</div></div>
    <div class="pside"><span class="pill">${esc(topicOf(a))}</span><span class="pill">${lvlOf(a)}</span>${S.read.includes(a.title) ? '<span class="pill" style="color:var(--ok)">✓ Đã đọc</span>' : ''}</div></div>`).join('') : '<div class="card muted">Không có bài nào khớp bộ lọc.</div>';
}

V.read = m => {
  S.read = S.read || [];
  const a = S.art != null && L[S.art];
  if (!a) {
    const topics = ['Tất cả', ...new Set(L.map(topicOf))], lv = ['Mọi cấp', 'A2', 'B1', 'B2'];
    m.innerHTML = `<div class="card"><h2 class="serif" style="margin:0 0 .3rem">Đọc hiểu</h2>
      <p class="muted" style="margin:0 0 .6rem">Đã đọc ${S.read.length} / ${L.length} bài. Chạm vào từ bất kỳ để tra nghĩa, nghe bài đọc và làm bài điền từ.</p>
      <div class="prog"><i style="width:${S.read.length / L.length * 100}%"></i></div></div>
      <input type="search" id="rq" placeholder="Tìm bài đọc…" value="${esc(S.rq || '')}" style="margin-bottom:.8rem">
      <div class="chips">${topics.map(x => `<button class="${x === (S.rt || 'Tất cả') ? 'on' : ''}" data-act="rt" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="chips">${lv.map(x => `<button class="${x === (S.rl || 'Mọi cấp') ? 'on' : ''}" data-act="rl" data-v="${x}">${x}</button>`).join('')}</div>
      <div id="rlist"></div>`;
    $('#rq').oninput = e => { S.rq = e.target.value; drawList(); };
    drawList(); return;
  }
  const done = S.read.includes(a.title);
  m.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:1rem"><button class="btn ghost" data-act="back">← Danh sách</button><button class="btn ghost" data-act="nextart">Bài tiếp theo →</button></div>
    <div class="card"><div class="row" style="margin-bottom:.4rem"><span class="pill">${esc(topicOf(a))}</span><span class="pill">${lvlOf(a)}</span>${done ? '<span class="pill" style="color:var(--ok)">✓ Đã đọc</span>' : ''}</div>
    <h2 class="serif" style="margin:.2rem 0">${esc(a.title)}</h2><p class="muted">${esc(a.vi)}</p>
    <div class="row" style="margin:.6rem 0"><button class="btn ghost" data-act="listen">${S.speaking ? '⏹ Dừng' : '🔊 Nghe cả bài'}</button><label class="muted"><input type="checkbox" id="slow" ${S.slow ? 'checked' : ''}> Đọc chậm</label></div>
    ${a.text.map(p => `<p class="serif read">${p.replace(/[A-Za-z']+/g, w => `<span class="w" data-act="look" data-w="${w}">${w}</span>`)}</p>`).join('')}
    <p class="muted">Chạm vào một từ trong bài để tra nghĩa.</p></div>
    <div class="card"><b>Từ khóa của bài</b><table>${a.kw.map(k => `<tr><td class="serif">${esc(k[0])}</td><td>${esc(k[1])}</td></tr>`).join('')}</table>
    <div class="row" style="margin-top:.8rem"><button class="btn" data-act="readadd">Thêm từ khóa vào học</button><button class="btn ghost" data-act="cloze">Làm bài điền từ</button></div></div>
    <div id="cz"></div>
    <div class="row" style="margin-top:1rem"><button class="btn ${done ? 'ghost' : ''}" data-act="markread">${done ? 'Bỏ đánh dấu đã đọc' : '✓ Đánh dấu đã đọc'}</button></div>`;
  $('#slow').onchange = e => { S.slow = e.target.checked; };
};

function listen() {
  const a = L[S.art]; if (!a) return;
  if (S.speaking) { stop(); return render(); }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(a.text.join(' ')); u.lang = 'en-US'; u.rate = S.slow ? 0.7 : 0.95;
    u.onend = u.onerror = () => { S.speaking = false; if (S.tab === 'read' && S.art != null) render(); };
    S.speaking = true; speechSynthesis.speak(u); render();
  } catch (e) { toast('Trình duyệt chưa hỗ trợ đọc thành tiếng.'); }
}

function buildCloze(a) {
  const sents = a.text.join(' ').split(/(?<=[.!?])\s+/), pool = [...new Set(L.flatMap(x => x.kw.map(k => k[0])))], qs = [];
  a.kw.forEach(k => {
    const re = new RegExp('\\b' + rx(k[0]) + '\\w*', 'i'), s = sents.find(x => re.test(x)); if (!s) return;
    const others = shuffle(a.kw.map(x => x[0]).filter(x => x !== k[0])).slice(0, 3);
    while (others.length < 3) { const p = pool[Math.random() * pool.length | 0]; if (p !== k[0] && !others.includes(p)) others.push(p); }
    qs.push({ q: s.replace(re, '_____'), ans: k[0], hint: k[1], opts: shuffle([k[0], ...others]) });
  });
  return qs;
}
function drawCloze() {
  const c = S.cz, o = $('#cz'); if (!o) return;
  if (c.i >= c.qs.length) { o.innerHTML = `<div class="card" style="text-align:center"><h3 class="serif" style="margin-top:0">Kết quả: ${c.ok} / ${c.qs.length}</h3><button class="btn" data-act="cloze">Làm lại</button></div>`; return; }
  const q = c.qs[c.i];
  o.innerHTML = `<div class="card"><p class="muted">Câu ${c.i + 1} / ${c.qs.length}: chọn từ khóa phù hợp (gợi ý nghĩa: ${esc(q.hint)})</p><p class="serif read">${esc(q.q)}</p>
    ${q.opts.map((x, j) => `<button class="opt${c.ans != null ? (x === q.ans ? ' right' : (c.ans === j ? ' wrong' : '')) : ''}" ${c.ans != null ? 'disabled' : ''} data-act="copt" data-j="${j}">${esc(x)}</button>`).join('')}
    ${c.ans != null ? '<button class="btn" data-act="cnext">Tiếp tục</button>' : ''}</div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const d = b.dataset;
  switch (d.act) {
    case 'rt': S.rt = d.v; render(); break;
    case 'rl': S.rl = d.v; render(); break;
    case 'open': case 'back': stop(); break;
    case 'nextart': stop(); S.art = (S.art + 1) % L.length; render(); break;
    case 'listen': listen(); break;
    case 'markread': {
      const t = L[S.art].title, i = S.read.indexOf(t);
      if (i < 0) { S.read.push(t); toast('Đã đánh dấu bài đã đọc.'); } else S.read.splice(i, 1);
      save(); render(); break;
    }
    case 'cloze': {
      const qs = buildCloze(L[S.art]); if (!qs.length) return toast('Bài này chưa tạo được câu hỏi.');
      S.cz = { qs: shuffle(qs), i: 0, ok: 0, ans: null }; drawCloze(); $('#cz').scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
    }
    case 'copt': { const c = S.cz; if (c.ans != null) return; c.ans = +d.j; if (c.qs[c.i].opts[c.ans] === c.qs[c.i].ans) c.ok++; drawCloze(); break; }
    case 'cnext': S.cz.i++; S.cz.ans = null; drawCloze(); break;
  }
});
})();
