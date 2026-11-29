/* Đóng góp cộng đồng: ai cũng có thể gửi bộ từ vào Thư viện. Từ trùng bị loại và được thông báo. */
(() => {
const V = window.EXTRA_VIEWS, D = window.DATA, MAXW = 200;
let CM = [];
const fb = () => typeof FB !== 'undefined' && FB;
const key = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const isOwner = () => window.isOwner && window.isOwner();

function merge() {
  for (let i = D.PACKS.length - 1; i >= 0; i--) if (D.PACKS[i]._cm) D.PACKS.splice(i, 1);
  CM.forEach(c => D.PACKS.push({ id: 'cm-' + c.id, src: 'Cộng đồng', title: c.title, desc: 'Đóng góp bởi ' + (c.name || 'Ẩn danh'), words: c.words, _cm: 1 }));
}
async function loadCM() {
  if (!fb()) return;
  try {
    const q = await db.collection('community').orderBy('created', 'desc').limit(100).get();
    CM = q.docs.map(d => { const o = d.data(); return { id: d.id, ...o, words: (o.words || []).map(w => Array.isArray(w) ? w : [w.e, w.v, w.x || '']) }; }); merge();
    if (S.tab === 'library' || S.tab === 'contribute') render();
  } catch (e) { console.warn('Không tải được đóng góp', e); }
}
window.CMDOCS = () => CM; window.cmReload = loadCM;
const prev = window.afterLogin;
window.afterLogin = async () => { if (prev) await prev(); loadCM(); };


/* ----- Bộ lọc tự động khi đóng góp ----- */
const BAD = new Set(['fuck', 'shit', 'bitch', 'asshole', 'cunt', 'dick', 'pussy', 'địt', 'đụ', 'lồn', 'cặc', 'đéo', 'đĩ']);
const toks = s => String(s).toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9]+/).filter(x => x.length > 1 && !['su', 'viec', 'cua', 'la', 'mot', 'cac', 'nhung', 'co', 'khong', 'duoc', 'de', 'va', 'trong', 'cho', 'den', 'tu'].includes(x));
function hardCheck(w) {
  const en = String(w.en).trim(), vi = String(w.vi).trim();
  if (en.length < 2 || en.length > 60 || !/^[A-Za-z][A-Za-z0-9 '’.,?!-]*$/.test(en)) return 'từ tiếng Anh không hợp lệ';
  if (vi.length < 2 || vi.length > 120 || !/\p{L}/u.test(vi)) return 'nghĩa tiếng Việt không hợp lệ';
  if (/[<>]|https?:|www\.|\.com/i.test(en + ' ' + vi)) return 'chứa liên kết hoặc ký tự lạ';
  if (/(.)\1{4,}/.test(en + vi)) return 'có vẻ là ký tự rác';
  if (toks(en).concat(toks(vi)).some(t => BAD.has(t))) return 'chứa từ ngữ không phù hợp';
  return null;
}
async function getJSON(url) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000);
  try { const r = await fetch(url, { signal: ac.signal }); if (r.status === 404) return 404; return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(tm); }
}
async function softCheck(words, b) {
  const flags = []; let i = 0, done = 0;
  const one = async (w, idx) => {
    const en = w[0], vi = w[1]; let why = null;
    if (/^[A-Za-z]+$/.test(en) && await getJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(en)) === 404) why = 'không thấy trong từ điển, có thể sai chính tả';
    if (!why && idx < 40 && en.split(' ').length <= 3) {
      const r = await getJSON('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(en) + '&langpair=en|vi');
      const mt = r && r !== 404 && r.responseStatus == 200 && r.responseData ? String(r.responseData.translatedText || '') : '';
      const a = fold(mt), v = fold(vi);
      if (mt && !/MYMEMORY/i.test(mt) && a.length && v.length && fold(en).join(' ') !== a.join(' ') && !a.some(t => v.includes(t))) why = 'nghĩa khác bản dịch tự động ("' + mt.toLowerCase().slice(0, 40) + '")';
    }
    if (why) flags.push([en, vi, why]);
    b.textContent = 'Đang kiểm tra ' + (++done) + '/' + words.length + '…';
  };
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < words.length) { const j = i++; await one(words[j], j); } }));
  return flags;
}

V.contribute = m => {
  if (!fb()) { m.innerHTML = '<div class="card">Tính năng đóng góp cần kết nối Firebase và đăng nhập Google.</div>'; return; }
  const titles = new Set(D.PACKS.map(p => p.title)), sets = {}, my = CM.filter(c => c.uid === S.user.uid);
  S.words.forEach(w => { const t = w.set || 'Từ của tôi'; if (!titles.has(t)) (sets[t] = sets[t] || []).push(w); });
  const lst = (arr, n) => arr.slice(0, n).map(d => esc(d[0]) + ' (' + esc(d[d.length - 1]) + ')').join('; ') + (arr.length > n ? ` và ${arr.length - n} từ khác` : '');
  const res = (S.cmRes || []).map(r => `<p><b>${esc(r.title)}</b>: đã thêm ${r.added} từ mới vào Thư viện.</p>
    ${r.dups.length ? `<p class="muted">Từ trùng đã loại (${r.dups.length}): ${lst(r.dups, 30)}</p>` : ''}
    ${(r.rej || []).length ? `<p class="muted">Bộ lọc tự động đã loại (${r.rej.length}): ${lst(r.rej, 30)}</p>` : ''}
    ${(r.flags || []).length ? `<p class="muted">Đã đăng nhưng đưa vào hàng chờ kiểm tra của chủ ứng dụng (${r.flags.length}): ${lst(r.flags, 30)}</p>` : ''}`).join('');
  m.innerHTML = `<div class="card"><h2 class="serif" style="margin-top:0">Đóng góp bộ từ cho Thư viện</h2>
    <p class="muted">Chọn bộ từ bạn đã tạo (ví dụ nhập từ Excel). App tự kiểm tra từng từ: từ trùng hoặc không hợp lệ bị loại và được liệt kê bên dưới, từ nghi sai được đăng kèm cờ để chủ ứng dụng xem lại. Mỗi bộ tối đa ${MAXW} từ. Bộ đóng góp hiện cho mọi người dùng dưới nguồn "Cộng đồng".</p>
    ${Object.keys(sets).map(t => `<label style="display:flex;gap:.6rem;align-items:center;padding:.35rem 0"><input type="checkbox" class="cmp" value="${esc(t)}"><span>${esc(t)} <span class="muted">(${sets[t].length} từ)</span></span></label>`).join('') || '<p class="muted">Bạn chưa có bộ từ riêng để đóng góp. Hãy nhập Excel ở tab Từ vựng (cột D là tên bộ).</p>'}
    <label class="muted" style="display:block;margin:.6rem 0"><input type="checkbox" id="cm-anon"> Ẩn tên của tôi (hiển thị "Ẩn danh")</label>
    <button class="btn" data-act="cmsend">Gửi đóng góp</button></div>
    ${res ? `<div class="card"><b>Kết quả lần gửi gần nhất</b>${res}</div>` : ''}
    <div class="card"><b>Đóng góp của tôi (${my.length})</b><table>${my.map(c => `<tr><td>${esc(c.title)}</td><td class="muted">${c.words.length} từ</td><td><button class="btn ghost" data-act="cmdel" data-id="${esc(c.id)}">Rút lại</button></td></tr>`).join('') || '<tr><td class="muted">Chưa có đóng góp nào.</td></tr>'}</table></div>
    ${isOwner() ? `<div class="card"><b>Quản lý đóng góp của cộng đồng (${CM.length})</b><table>${CM.map(c => `<tr><td>${esc(c.title)}</td><td class="muted">${esc(c.name || 'Ẩn danh')} · ${c.words.length} từ</td><td><button class="btn ghost" data-act="cmdel" data-id="${esc(c.id)}">Gỡ</button></td></tr>`).join('') || '<tr><td class="muted">Chưa có.</td></tr>'}</table></div>` : ''}`;
};

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || !String(b.dataset.act).startsWith('cm')) return; const d = b.dataset;
  if (d.act === 'cmdel') {
    try { await db.collection('community').doc(d.id).delete(); CM = CM.filter(c => c.id !== d.id); merge(); toast('Đã gỡ đóng góp.'); render(); }
    catch (x) { toast('Không gỡ được đóng góp này.'); }
    return;
  }
  if (d.act !== 'cmsend') return;
  const ts = [...document.querySelectorAll('.cmp:checked')].map(x => x.value); if (!ts.length) return toast('Hãy chọn ít nhất một bộ.');
  const anon = document.getElementById('cm-anon').checked, titles = new Set(D.PACKS.map(p => p.title)), known = new Map();
  D.PACKS.forEach(p => p.words.forEach(w => { const k = key(w[0]); if (k && !known.has(k)) known.set(k, p.title); }));
  S.cmRes = []; let added = 0, removed = 0;
  b.disabled = true; b.textContent = 'Đang gửi…';
  try {
    for (const t of ts) {
      const dups = [], rej = [], seen = new Set(), words = [];
      S.words.filter(w => (w.set || 'Từ của tôi') === t).forEach(w => {
        const k = key(w.en); if (!k || !w.vi) return;
        const bad = hardCheck(w); if (bad) { rej.push([w.en, bad]); return; }
        if (known.has(k)) dups.push([w.en, 'đã có trong "' + known.get(k) + '"']);
        else if (seen.has(k)) dups.push([w.en, 'lặp trong bộ này']);
        else if (words.length >= MAXW) dups.push([w.en, 'vượt giới hạn ' + MAXW + ' từ']);
        else { seen.add(k); words.push([w.en, w.vi, w.ex || '']); }
      });
      const flags = words.length ? await softCheck(words, b) : [];
      let title = t.slice(0, 80);
      if (titles.has(title)) title = (title + ' (' + (anon ? 'Ẩn danh' : (S.user.name || 'bạn')) + ')').slice(0, 80);
      if (words.length) {
        await db.collection('community').add({ uid: S.user.uid, name: anon ? 'Ẩn danh' : String(S.user.name || '').slice(0, 60), title, words: words.map(w => ({ e: w[0], v: w[1], x: w[2] || '' })), created: Date.now() });
        titles.add(title); words.forEach(w => known.set(key(w[0]), title));
        for (const f of flags) await db.collection('reports').add({ uid: S.user.uid, en: f[0].slice(0, 100), vi: f[1].slice(0, 200), set: title.slice(0, 100), note: ('Tự động: ' + f[2]).slice(0, 200), created: Date.now() }).catch(() => {});
      }
      added += words.length; removed += dups.length + rej.length; S.cmRes.push({ title: t, added: words.length, dups, rej, flags });
    }
    await loadCM();
    toast(`Đã gửi ${added} từ mới, loại ${removed} từ (trùng, không hợp lệ hoặc vượt giới hạn).`);
  } catch (x) { console.error(x); toast('Không gửi được đóng góp: ' + (x.code === 'permission-denied' ? 'chưa có quyền ghi, hãy cập nhật luật Firestore cho mục community.' : (x.message || x.code || 'lỗi không rõ'))); }
  render();
});
})();
