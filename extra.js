/* Tính năng mở rộng: Thư viện bộ từ, Tra từ nhanh, Tìm từ theo chủ đề, Đọc hiểu */
(() => {
const { PACKS, ARTICLES } = window.DATA, V = window.EXTRA_VIEWS = {};
const st = document.createElement('style');
st.textContent = `.card{border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.05)}
.pack{display:flex;align-items:center;gap:1rem}
.num{flex:none;width:40px;height:40px;border-radius:50%;background:var(--line);display:grid;place-items:center;font-weight:700}
.pbody{flex:1;min-width:0}.pbody b{font-size:1.05rem}.pbody .prog{margin-top:.5rem}
.pside{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.pill{display:inline-flex;align-items:center;gap:.3rem;background:var(--bg);border-radius:99px;padding:.2rem .7rem;font-size:.85rem;color:var(--mute);border:0}
.chips{display:flex;gap:.4rem;flex-wrap:wrap;margin:.2rem 0 1rem}
.chips button{background:var(--card);border:1px solid var(--line);border-radius:99px;padding:.3rem .9rem}
.chips button.on{background:var(--g);color:#04140c;border-color:var(--g)}
.w{cursor:pointer;border-radius:3px}.w:hover{background:color-mix(in srgb,var(--g) 25%,transparent)}
.read{font-size:1.15rem;line-height:1.8}`;
document.head.append(st);

const trans = async w => {
  try {
    const r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(w) + '&langpair=en|vi').then(r => r.json());
    const t = (r.responseData || {}).translatedText || '';
    return r.responseStatus == 200 && !/MYMEMORY/i.test(t) ? t.toLowerCase() : '';
  } catch (e) { return ''; }
};
function addWords(list, set) {
  let n = 0;
  list.forEach(([en, vi, ex]) => {
    const w = S.words.find(x => x.en.toLowerCase() === en.toLowerCase());
    if (w) { if (!w.set) w.set = set; }
    else { S.words.push({ id: uid(), en, vi, ex: ex || '', st: 'new', sk: 0, wr: 0, set }); n++; }
  });
  save(); hdr(); return n;
}
const setStat = t => { const l = S.words.filter(w => w.set === t); return { n: l.length, d: l.filter(w => w.st === 'mastered').length }; };

/* ----- Thư viện ----- */
V.library = m => {
  const f = S.libSrc || 'Tất cả', srcs = ['Tất cả', ...new Set(PACKS.map(p => p.src)), 'Của tôi'];
  const row = (i, t, d, tag, tot, done, added, id) => `<div class="card pack"><span class="num">${i}</span>
    <div class="pbody"><b>${esc(t)}</b><div class="muted">${esc(d || '')}</div><div class="prog"><i style="width:${tot ? done / tot * 100 : 0}%"></i></div></div>
    <div class="pside"><span class="pill">${tot} từ</span><span class="pill">${esc(tag)}</span>
    ${added ? `<button class="btn" data-act="study" data-set="${esc(t)}">Học</button>` : `<button class="btn ghost" data-act="add" data-id="${id}">Thêm</button>`}</div></div>`;
  const packs = f === 'Của tôi' ? [] : PACKS.filter(p => f === 'Tất cả' || p.src === f);
  const mine = (f === 'Tất cả' || f === 'Của tôi') ? [...new Set(S.words.filter(w => w.set && !PACKS.some(p => p.title === w.set)).map(w => w.set))] : [];
  let i = 0;
  m.innerHTML = `<div class="card"><h2 class="serif" style="margin:0 0 .3rem">Thư viện từ vựng</h2><p class="muted" style="margin:0">Thêm một bộ vào tài khoản rồi bấm Học. Tiến độ mỗi bộ hiển thị bằng thanh bên dưới.</p></div>
    <div class="card pack"><span class="num">📚</span><div class="pbody"><b>Toàn bộ</b><div class="muted">Học tất cả từ chưa thuộc trong tài khoản</div></div><div class="pside"><span class="pill">Tổng ${S.words.length} từ</span><button class="btn" data-act="all">Học</button></div></div>
    <div class="chips">${srcs.map(s => `<button class="${s === f ? 'on' : ''}" data-act="src" data-src="${s}">${s}</button>`).join('')}</div>` +
    packs.map(p => { const s = setStat(p.title); return row(++i, p.title, p.desc, p.src, p.words.length, s.d, s.n > 0, p.id); }).join('') +
    mine.map(t => { const s = setStat(t); return row(++i, t, '', 'Của tôi', s.n, s.d, true); }).join('') ||
    '<div class="card muted">Chưa có bộ nào.</div>';
};

/* ----- Tra từ + tìm theo chủ đề ----- */
V.lookup = m => {
  m.innerHTML = `<div class="card"><h2 class="serif" style="margin-top:0">Tra từ nhanh</h2>
    <div class="row"><input type="search" id="lq" placeholder="Nhập một từ tiếng Anh…"><button class="btn" id="lgo">Tra</button></div><div id="lres" style="margin-top:.8rem"></div></div>
    <div class="card"><h2 class="serif" style="margin-top:0">Tìm bộ từ theo chủ đề</h2>
    <div class="row"><input type="search" id="tq" placeholder="Chủ đề bằng tiếng Anh: environment, travel, health…"><button class="btn" id="tgo">Tìm</button></div><div id="tres" style="margin-top:.8rem"></div></div>`;
  $('#lgo').onclick = () => lookup($('#lq').value); $('#lq').onkeydown = e => e.key === 'Enter' && lookup(e.target.value);
  $('#tgo').onclick = () => topic($('#tq').value); $('#tq').onkeydown = e => e.key === 'Enter' && topic(e.target.value);
  if (S.pending) { const w = S.pending; S.pending = null; lookup(w); }
};
async function lookup(w) {
  w = String(w || '').trim().toLowerCase().replace(/[^a-z' -]/g, ''); if (!w) return;
  if (S.tab !== 'lookup') { S.tab = 'lookup'; S.sess = null; S.pending = w; return render(); }
  $('#lq').value = w; const out = $('#lres'); out.textContent = 'Đang tra…';
  const [d, t] = await Promise.allSettled([fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w)).then(r => r.ok ? r.json() : Promise.reject()), trans(w)]);
  const e = d.value && d.value[0], vm = t.value || '';
  if (!e && !vm) { out.textContent = 'Không tìm thấy từ này hoặc không có kết nối mạng.'; return; }
  const defs = e ? e.meanings.slice(0, 3).map(x => `<p><i>${esc(x.partOfSpeech)}</i> ${esc(x.definitions[0].definition)}${x.definitions[0].example ? `<br><span class="muted">“${esc(x.definitions[0].example)}”</span>` : ''}</p>`).join('') : '';
  const ex = e && e.meanings.flatMap(x => x.definitions).find(x => x.example);
  const ph = e ? (e.phonetic || (e.phonetics.find(p => p.text) || {}).text || '') : '';
  out.innerHTML = `<div class="serif" style="font-size:1.6rem">${esc(w)} <span class="muted" style="font-size:1rem">${esc(ph)}</span> <button class="say" style="position:static" data-act="say" data-w="${esc(w)}" aria-label="Phát âm">🔊</button></div>
    <div class="row" style="margin:.5rem 0"><input type="text" id="lvi" value="${esc(vm)}" placeholder="Nghĩa tiếng Việt (có thể sửa)"></div>${defs}
    <button class="btn" data-act="addlook" data-en="${esc(w)}" data-ex="${esc(ex ? ex.example : '')}">Thêm vào học</button>
    <p class="muted">Nghĩa tiếng Việt do dịch tự động, hãy kiểm tra trước khi lưu.</p>`;
}
async function topic(q) {
  q = q.trim().toLowerCase(); if (!q) return; const o = $('#tres'); o.textContent = 'Đang tìm…';
  try {
    const r = await fetch('https://api.datamuse.com/words?topics=' + encodeURIComponent(q) + '&max=24').then(r => r.json());
    const ws = r.map(x => x.word).filter(x => /^[a-z]+$/.test(x));
    if (!ws.length) { o.textContent = 'Không tìm thấy từ cho chủ đề này, hãy thử từ khóa khác.'; return; }
    o.innerHTML = `<p>Bỏ chọn những từ bạn không muốn thêm vào bộ “<b>${esc(q)}</b>”:</p><div class="row">${ws.map(w => `<label class="pill"><input type="checkbox" value="${w}" checked> ${w}</label>`).join('')}</div>
      <button class="btn" style="margin-top:.8rem" data-act="topicadd" data-topic="${esc(q)}">Thêm các từ đã chọn</button>`;
  } catch (e) { o.textContent = 'Lỗi mạng, hãy thử lại sau.'; }
}
async function topicAdd(q, b) {
  const ws = [...document.querySelectorAll('#tres input:checked')].map(i => i.value), list = [];
  for (let i = 0; i < ws.length; i++) { b.textContent = `Đang dịch ${i + 1}/${ws.length}…`; const v = await trans(ws[i]); if (v && v !== ws[i]) list.push([ws[i], v]); }
  toast(`Đã thêm ${addWords(list, 'Chủ đề: ' + q)} từ vào bộ “Chủ đề: ${q}”.`); S.tab = 'library'; render();
}

/* ----- Đọc hiểu ----- */
V.read = m => {
  const a = S.art != null && ARTICLES[S.art];
  if (!a) { m.innerHTML = ARTICLES.map((x, i) => `<div class="card pack" data-act="open" data-i="${i}" style="cursor:pointer"><span class="num">${i + 1}</span><div class="pbody"><b>${esc(x.title)}</b><div class="muted">${esc(x.vi)}</div></div><span class="pill">${esc(x.level)}</span></div>`).join(''); return; }
  m.innerHTML = `<button class="btn ghost" data-act="back" style="margin-bottom:1rem">← Quay lại</button>
    <div class="card"><h2 class="serif" style="margin-top:0">${esc(a.title)}</h2><p class="muted">${esc(a.vi)}</p>
    ${a.text.map(p => `<p class="serif read">${p.replace(/[A-Za-z']+/g, w => `<span class="w" data-act="look" data-w="${w}">${w}</span>`)}</p>`).join('')}
    <p class="muted">Chạm vào một từ trong bài để tra nghĩa.</p></div>
    <div class="card"><b>Từ khóa của bài</b><table>${a.kw.map(k => `<tr><td class="serif">${esc(k[0])}</td><td>${esc(k[1])}</td></tr>`).join('')}</table>
    <button class="btn" style="margin-top:.8rem" data-act="readadd">Thêm từ khóa vào học</button></div>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const d = b.dataset;
  switch (d.act) {
    case 'study': S.setFilter = d.set; begin(d.mode || 'flash', 'left'); break;
    case 'all': begin('flash', 'left'); break;
    case 'add': { const p = PACKS.find(x => x.id === d.id); toast(`Đã thêm ${addWords(p.words, p.title)} từ mới.`); render(); break; }
    case 'src': S.libSrc = d.src; render(); break;
    case 'say': speak(d.w); break;
    case 'addlook': { const v = $('#lvi').value.trim(); if (!v) return toast('Hãy nhập nghĩa tiếng Việt.'); addWords([[d.en, v, d.ex]], 'Tra nhanh'); toast('Đã thêm vào bộ “Tra nhanh”.'); break; }
    case 'topicadd': topicAdd(d.topic, b); break;
    case 'open': S.art = +d.i; render(); break;
    case 'back': S.art = null; render(); break;
    case 'look': lookup(d.w); break;
    case 'readadd': { const a = ARTICLES[S.art]; toast(`Đã thêm ${addWords(a.kw, 'Bài đọc: ' + a.title)} từ mới vào bộ “Bài đọc: ${a.title}”.`); break; }
  }
});
})();
