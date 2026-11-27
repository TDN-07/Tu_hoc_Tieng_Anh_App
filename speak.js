/* Luyện nói: nghe mẫu, nói vào micro, chấm độ giống. Cần Chrome, Edge hoặc Safari. */
(() => {
const V = window.EXTRA_VIEWS, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const norm = t => String(t).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const score = (a, b) => { a = norm(a); b = norm(b); const m = Math.max(a.length, b.length); return m ? Math.round((1 - lev(a, b) / m) * 100) : 0; };

V.speak = m => {
  if (S.sp && S.sp.i >= S.sp.list.length) {
    m.innerHTML = '<div class="card" style="text-align:center"><h2 class="serif">Xong lượt luyện nói</h2><button class="btn" id="again">Luyện lượt mới</button></div>';
    $('#again').onclick = () => { S.sp = null; render(); }; return;
  }
  if (!S.sp) {
    const l = shuffle(S.words.filter(w => w.st !== 'mastered')), list = (l.length ? l : shuffle(S.words)).slice(0, 15);
    if (!list.length) { m.innerHTML = '<div class="card">Hãy thêm từ vào tài khoản trước (tab Thư viện), rồi quay lại luyện nói.</div>'; return; }
    S.sp = { list, i: 0, sent: false, done: false };
  }
  const s = S.sp, w = s.list[s.i], t = s.sent && w.ex ? w.ex : w.en;
  m.innerHTML = `<div class="prog"><i style="width:${s.i / s.list.length * 100}%"></i></div><p class="muted">${s.i + 1} / ${s.list.length}</p>
    <div class="card" style="text-align:center"><div class="big serif">${esc(t)}</div><p class="muted">${esc(w.vi)}</p>
    <div class="row" style="justify-content:center"><button class="btn ghost" data-act="say" data-w="${esc(t)}">🔊 Nghe mẫu</button><button class="btn" id="mic">🎤 Bấm và nói</button></div>
    <div id="sres" style="margin-top:1rem" aria-live="polite"></div></div>
    <div class="row" style="justify-content:space-between"><label class="muted"><input type="checkbox" id="sent" ${s.sent ? 'checked' : ''}> Nói câu ví dụ (nếu từ có câu)</label><button class="btn ghost" id="nx">Từ tiếp theo</button></div>
    <p class="muted">Nói đạt từ 80% trở lên sẽ tính là một lần trả lời đúng cho từ đó.</p>`;
  $('#sent').onchange = e => { s.sent = e.target.checked; render(); };
  $('#nx').onclick = () => { s.i++; s.done = false; render(); };
  $('#mic').onclick = () => {
    const out = $('#sres');
    if (!SR) { out.textContent = 'Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Hãy dùng Chrome, Edge hoặc Safari.'; return; }
    const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3;
    out.textContent = 'Đang nghe…';
    r.onresult = e => {
      const alts = [...e.results[0]].map(a => a.transcript), best = Math.max(...alts.map(a => score(a, t))), ok = best >= 80;
      out.innerHTML = `<p>Bạn nói: <b>${esc(alts[0])}</b></p><p style="font-size:1.3rem;color:var(--${ok ? 'ok' : 'bad'})">${best}% ${ok ? 'Chuẩn rồi!' : 'Chưa chuẩn, thử lại nhé'}</p>`;
      if (ok && !s.done) { s.done = true; answer(w, true); }
    };
    r.onerror = e => { out.textContent = e.error === 'not-allowed' ? 'Bạn cần cho phép trình duyệt dùng micro.' : 'Không nghe rõ, hãy thử lại.'; };
    r.start();
  };
};
})();
