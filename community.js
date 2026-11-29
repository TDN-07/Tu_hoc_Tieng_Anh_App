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
const prev = window.afterLogin;
window.afterLogin = async () => { if (prev) await prev(); loadCM(); };

V.contribute = m => {
  if (!fb()) { m.innerHTML = '<div class="card">Tính năng đóng góp cần kết nối Firebase và đăng nhập Google.</div>'; return; }
  const titles = new Set(D.PACKS.map(p => p.title)), sets = {}, my = CM.filter(c => c.uid === S.user.uid);
  S.words.forEach(w => { const t = w.set || 'Từ của tôi'; if (!titles.has(t)) (sets[t] = sets[t] || []).push(w); });
  const res = (S.cmRes || []).map(r => `<p><b>${esc(r.title)}</b>: đã thêm ${r.added} từ mới vào Thư viện${r.dups.length ? `, loại ${r.dups.length} từ không đăng được.` : '.'}</p>${r.dups.length ? `<p class="muted">${r.dups.slice(0, 30).map(d => esc(d[0]) + ' (' + esc(d[1]) + ')').join('; ')}${r.dups.length > 30 ? ` và ${r.dups.length - 30} từ khác` : ''}</p>` : ''}`).join('');
  m.innerHTML = `<div class="card"><h2 class="serif" style="margin-top:0">Đóng góp bộ từ cho Thư viện</h2>
    <p class="muted">Chọn bộ từ bạn đã tạo (ví dụ nhập từ Excel). Từ nào đã có trong Thư viện sẽ bị loại và được liệt kê bên dưới. Mỗi bộ tối đa ${MAXW} từ. Bộ đóng góp hiện cho mọi người dùng dưới nguồn "Cộng đồng".</p>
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
      const dups = [], seen = new Set(), words = [];
      S.words.filter(w => (w.set || 'Từ của tôi') === t).forEach(w => {
        const k = key(w.en); if (!k || !w.vi) return;
        if (known.has(k)) dups.push([w.en, 'đã có trong "' + known.get(k) + '"']);
        else if (seen.has(k)) dups.push([w.en, 'lặp trong bộ này']);
        else if (words.length >= MAXW) dups.push([w.en, 'vượt giới hạn ' + MAXW + ' từ']);
        else { seen.add(k); words.push([w.en, w.vi, w.ex || '']); }
      });
      let title = t.slice(0, 80);
      if (titles.has(title)) title = (title + ' (' + (anon ? 'Ẩn danh' : (S.user.name || 'bạn')) + ')').slice(0, 80);
      if (words.length) {
        await db.collection('community').add({ uid: S.user.uid, name: anon ? 'Ẩn danh' : String(S.user.name || '').slice(0, 60), title, words: words.map(w => ({ e: w[0], v: w[1], x: w[2] || '' })), created: Date.now() });
        titles.add(title); words.forEach(w => known.set(key(w[0]), title));
      }
      added += words.length; removed += dups.length; S.cmRes.push({ title: t, added: words.length, dups });
    }
    await loadCM();
    toast(`Đã gửi ${added} từ mới, loại ${removed} từ trùng hoặc vượt giới hạn.`);
  } catch (x) { console.error(x); toast('Không gửi được đóng góp: ' + (x.code === 'permission-denied' ? 'chưa có quyền ghi, hãy cập nhật luật Firestore cho mục community.' : (x.message || x.code || 'lỗi không rõ'))); }
  render();
});
})();
