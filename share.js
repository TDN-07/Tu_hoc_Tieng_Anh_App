/* Chia sẻ tài nguyên: chủ ứng dụng xuất bản bộ từ và bài đọc, mọi người dùng đều thấy trong Thư viện và Đọc hiểu. */
/* BƯỚC BẮT BUỘC: điền email Google của bạn (chữ thường hay hoa đều được), giống email trong luật Firestore. */
window.OWNER_EMAILS = window.OWNER_EMAILS || ['dien-email-google-cua-ban@gmail.com'];

(() => {
const V = window.EXTRA_VIEWS, D = window.DATA;
let SH = { packs: [], articles: [] };
const owner = () => typeof FB !== 'undefined' && FB && S.user && S.user.email && window.OWNER_EMAILS.some(e => e.toLowerCase() === S.user.email.toLowerCase());
window.isOwner = owner;
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 + c.codePointAt(0)) >>> 0; return h.toString(36); };
const clean = s => String(s || '').replace(/[<>]/g, '').trim();

function merge() {
  [D.PACKS, D.ARTICLES].forEach(arr => { for (let i = arr.length - 1; i >= 0; i--) if (arr[i]._sh) arr.splice(i, 1); });
  SH.packs.forEach(p => D.PACKS.push({ id: p.id, src: 'Chia sẻ', title: p.title, desc: 'Do chủ ứng dụng chia sẻ', words: p.words, _sh: 1 }));
  SH.articles.forEach(a => D.ARTICLES.push({ ...a, _sh: 1 }));
}
window.afterLogin = async () => {
  if (typeof FB === 'undefined' || !FB) return;
  try {
    const d = await db.doc('shared/library').get();
    SH = d.exists ? { packs: (d.data().packs || []).map(p => ({ ...p, words: (p.words || []).map(w => Array.isArray(w) ? w : [w.e, w.v, w.x || '']) })), articles: (d.data().articles || []).map(a => ({ ...a, kw: (a.kw || []).map(k => Array.isArray(k) ? k : [k.w, k.m]) })) } : { packs: [], articles: [] };
  } catch (e) { console.warn('Không tải được nội dung chia sẻ', e); }
  merge();
  const old = document.querySelector('nav [data-t=share]'); if (old) old.remove();
  if (owner()) {
    const b = document.createElement('button'); b.dataset.t = 'share'; b.textContent = 'Chia sẻ';
    b.onclick = () => { S.tab = 'share'; S.sess = null; render(); }; document.querySelector('nav').append(b);
  }
};
async function publish(msg) {
  const body = { packs: SH.packs.map(p => ({ ...p, words: p.words.map(w => ({ e: w[0], v: w[1], x: w[2] || '' })) })), articles: SH.articles.map(a => ({ ...a, kw: a.kw.map(k => ({ w: k[0], m: k[1] })) })), updated: Date.now() };
  if (new Blob([JSON.stringify(body)]).size > 950000) return toast('Nội dung chia sẻ đã quá lớn (giới hạn khoảng 1 MB). Hãy gỡ bớt.');
  try { await db.doc('shared/library').set(body); merge(); toast(msg); render(); }
  catch (e) { console.error(e); toast('Không xuất bản được: ' + (e.code === 'permission-denied' ? 'chưa có quyền ghi, hãy kiểm tra luật Firestore và email chủ ứng dụng.' : (e.message || e.code || 'lỗi không rõ'))); }
}

V.share = m => {
  if (!owner()) { m.innerHTML = '<div class="card">Chỉ chủ ứng dụng mới dùng được mục này.</div>'; return; }
  const builtin = t => D.PACKS.some(p => !p._sh && p.title === t), sets = {};
  S.words.forEach(w => { const t = w.set || 'Từ của tôi'; if (!builtin(t)) (sets[t] = sets[t] || []).push(w); });
  const pub = t => SH.packs.find(p => p.title === t), topics = [...new Set(D.ARTICLES.map(a => a.topic).filter(Boolean))];
  m.innerHTML = `<div class="card"><h2 class="serif" style="margin-top:0">Chia sẻ bộ từ cho mọi người</h2>
    <p class="muted">Bộ bạn chọn sẽ hiện trong Thư viện của tất cả người dùng (nguồn "Chia sẻ"). Xuất bản lại để cập nhật nội dung.</p>
    ${Object.keys(sets).map(t => `<label style="display:flex;gap:.6rem;align-items:center;padding:.35rem 0"><input type="checkbox" class="shp" value="${esc(t)}"><span>${esc(t)} <span class="muted">(${sets[t].length} từ${pub(t) ? ', đã chia sẻ ' + pub(t).words.length : ''})</span></span></label>`).join('') || '<p class="muted">Bạn chưa có bộ từ riêng. Hãy nhập Excel ở tab Từ vựng trước.</p>'}
    <div class="row" style="margin-top:.6rem"><button class="btn ghost" data-act="shall">Chọn tất cả</button><button class="btn" data-act="shpub">Xuất bản các bộ đã chọn</button></div></div>
    <div class="card"><b>Đang chia sẻ (${SH.packs.length} bộ)</b><table>${SH.packs.map(p => `<tr><td>${esc(p.title)}</td><td class="muted">${p.words.length} từ</td><td><button class="btn ghost" data-act="shdel" data-id="${esc(p.id)}">Gỡ</button></td></tr>`).join('') || '<tr><td class="muted">Chưa có bộ nào.</td></tr>'}</table></div>
    <div class="card"><h2 class="serif" style="margin-top:0">Thêm bài đọc để chia sẻ</h2>
    <div class="row"><input type="text" id="sa-t" placeholder="Tiêu đề tiếng Anh"><input type="text" id="sa-v" placeholder="Tiêu đề tiếng Việt"></div>
    <div class="row" style="margin-top:.5rem"><input type="text" id="sa-p" list="sa-tl" placeholder="Chủ đề (ví dụ: Công nghệ)"><datalist id="sa-tl">${topics.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <select id="sa-l" style="font:inherit;padding:.6rem;border-radius:8px"><option>A2</option><option selected>B1</option><option>B2</option></select></div>
    <textarea id="sa-x" rows="7" placeholder="Nội dung bài đọc. Cách một dòng trống giữa các đoạn." style="width:100%;margin-top:.5rem;font:inherit;padding:.6rem;border-radius:8px"></textarea>
    <textarea id="sa-k" rows="5" placeholder="Từ khóa, mỗi dòng một từ: word = nghĩa tiếng Việt" style="width:100%;margin-top:.5rem;font:inherit;padding:.6rem;border-radius:8px"></textarea>
    <button class="btn" style="margin-top:.6rem" data-act="shart">Xuất bản bài đọc</button></div>
    <div class="card"><b>Bài đọc đang chia sẻ (${SH.articles.length})</b><table>${SH.articles.map(a => `<tr><td>${esc(a.title)}</td><td class="muted">${esc(a.topic || '')}</td><td><button class="btn ghost" data-act="shartdel" data-t="${esc(a.title)}">Gỡ</button></td></tr>`).join('') || '<tr><td class="muted">Chưa có bài nào.</td></tr>'}</table></div>`;
};

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || !String(b.dataset.act).startsWith('sh') || !owner()) return; const d = b.dataset;
  if (d.act === 'shall') { document.querySelectorAll('.shp').forEach(x => x.checked = true); return; }
  if (d.act === 'shpub') {
    const ts = [...document.querySelectorAll('.shp:checked')].map(x => x.value); if (!ts.length) return toast('Hãy chọn ít nhất một bộ.');
    ts.forEach(t => {
      const words = S.words.filter(w => (w.set || 'Từ của tôi') === t).map(w => [w.en, w.vi, w.ex || '']), id = 'sh-' + hash(t), i = SH.packs.findIndex(p => p.id === id), p = { id, title: t, words };
      if (i < 0) SH.packs.push(p); else SH.packs[i] = p;
    });
    return publish(`Đã chia sẻ ${ts.length} bộ từ.`);
  }
  if (d.act === 'shdel') { SH.packs = SH.packs.filter(p => p.id !== d.id); return publish('Đã gỡ bộ từ.'); }
  if (d.act === 'shartdel') { SH.articles = SH.articles.filter(a => a.title !== d.t); return publish('Đã gỡ bài đọc.'); }
  if (d.act === 'shart') {
    const g = id => clean(document.getElementById(id).value), title = g('sa-t'), text = document.getElementById('sa-x').value.replace(/[<>]/g, '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
    const kw = document.getElementById('sa-k').value.replace(/[<>]/g, '').split('\n').map(l => { const i = l.indexOf('='); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : null; }).filter(k => k && k[0] && k[1]);
    if (!title || !text.length || !kw.length) return toast('Cần có tiêu đề, nội dung và ít nhất một từ khóa dạng word = nghĩa.');
    const a = { title, vi: g('sa-v'), topic: g('sa-p') || 'Khác', level: g('sa-l'), text, kw }, i = SH.articles.findIndex(x => x.title === title);
    if (i < 0) SH.articles.push(a); else SH.articles[i] = a;
    return publish('Đã xuất bản bài đọc.');
  }
});
})();
