/* Xử lý từ sai: tự sửa nghĩa trong tài khoản, báo lỗi cho chủ ứng dụng, chủ ứng dụng sửa hoặc xóa từ trong bộ cộng đồng. */
(() => {
const V = window.EXTRA_VIEWS;
let RP = [];
const fb = () => typeof FB !== 'undefined' && FB;
const owner = () => window.isOwner && window.isOwner();
const key = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const enc = ws => ws.map(w => ({ e: w[0], v: w[1], x: w[2] || '' }));
const errMsg = e => e.code === 'permission-denied' ? 'chưa có quyền, hãy cập nhật luật Firestore (mục reports và community).' : (e.message || e.code || 'lỗi không rõ');

async function loadRP() {
  if (!fb() || !owner()) return;
  try {
    const q = await db.collection('reports').orderBy('created', 'desc').limit(100).get();
    RP = q.docs.map(d => ({ id: d.id, ...d.data() })); if (S.tab === 'contribute') render();
  } catch (e) { console.warn('Không tải được báo lỗi', e); }
}
const prev = window.afterLogin;
window.afterLogin = async () => { if (prev) await prev(); loadRP(); };

const base = V.contribute;
V.contribute = m => {
  base(m); if (!owner()) return;
  m.insertAdjacentHTML('beforeend', `<div class="card"><b>Báo lỗi từ vựng (${RP.length})</b>
    <p class="muted">Sửa hoặc xóa từ trong bộ cộng đồng sẽ có hiệu lực với người thêm bộ về sau. Người đã thêm trước đó vẫn giữ bản của họ và có thể tự sửa.</p>
    <table>${RP.map(r => `<tr><td class="serif">${esc(r.en)}<div class="muted">${esc(r.vi)}</div></td><td class="muted">${esc(r.note || '')}<br>${esc(r.set || '')}</td>
    <td><button class="btn ghost" data-act="rfix" data-id="${esc(r.id)}">Sửa</button> <button class="btn ghost" data-act="rrm" data-id="${esc(r.id)}">Xóa từ</button> <button class="btn ghost" data-act="rok" data-id="${esc(r.id)}">Bỏ qua</button></td></tr>`).join('') || '<tr><td class="muted">Chưa có báo lỗi nào.</td></tr>'}</table></div>`);
};

const findDoc = r => { const docs = window.CMDOCS ? window.CMDOCS() : []; const has = c => c.words.some(w => key(w[0]) === key(r.en)); return docs.find(c => c.title === r.set && has(c)) || docs.find(has); };
const dropReport = async id => { await db.collection('reports').doc(id).delete(); RP = RP.filter(x => x.id !== id); };

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const d = b.dataset;
  if (d.act === 'wedit') {
    const w = S.words.find(x => x.id === d.id); if (!w) return;
    const v = prompt('Sửa nghĩa tiếng Việt cho "' + w.en + '":', w.vi); if (v == null || !v.trim()) return;
    w.vi = v.trim().slice(0, 200); save(); render(); toast('Đã sửa nghĩa trong tài khoản của bạn.'); return;
  }
  if (d.act === 'wreport') {
    const w = S.words.find(x => x.id === d.id); if (!w) return;
    if (!fb()) return toast('Báo lỗi cần kết nối Firebase.');
    const note = prompt('Từ "' + w.en + '" sai ở đâu? (ví dụ: nghĩa sai, sai chính tả)'); if (note == null) return;
    try { await db.collection('reports').add({ uid: S.user.uid, en: String(w.en).slice(0, 100), vi: String(w.vi).slice(0, 200), set: String(w.set || '').slice(0, 100), note: note.trim().slice(0, 200), created: Date.now() }); toast('Đã gửi báo lỗi cho chủ ứng dụng. Cảm ơn bạn!'); }
    catch (x) { console.error(x); toast('Không gửi được báo lỗi: ' + errMsg(x)); }
    return;
  }
  if (!['rfix', 'rrm', 'rok'].includes(d.act) || !owner()) return;
  const r = RP.find(x => x.id === d.id); if (!r) return;
  try {
    if (d.act === 'rok') { await dropReport(r.id); toast('Đã bỏ qua báo lỗi.'); return render(); }
    const doc = findDoc(r);
    if (!doc) return toast('Từ này không nằm trong bộ cộng đồng (có thể thuộc bộ có sẵn hoặc bộ chia sẻ). Hãy sửa ở tab Chia sẻ hoặc nhờ Claude sửa file dữ liệu, rồi bấm Bỏ qua.');
    let words;
    if (d.act === 'rfix') {
      const nv = prompt('Nghĩa đúng cho "' + r.en + '":', r.vi); if (nv == null || !nv.trim()) return;
      words = doc.words.map(w => key(w[0]) === key(r.en) ? [w[0], nv.trim().slice(0, 200), w[2] || ''] : w);
    } else words = doc.words.filter(w => key(w[0]) !== key(r.en));
    if (words.length) await db.collection('community').doc(doc.id).update({ words: enc(words) });
    else await db.collection('community').doc(doc.id).delete();
    await dropReport(r.id); if (window.cmReload) await window.cmReload();
    toast(d.act === 'rfix' ? 'Đã sửa nghĩa trong bộ cộng đồng.' : 'Đã xóa từ khỏi bộ cộng đồng.'); render();
  } catch (x) { console.error(x); toast('Không thực hiện được: ' + errMsg(x)); }
});
})();
