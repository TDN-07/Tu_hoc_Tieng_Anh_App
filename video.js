/* Học qua video YouTube: dán link, video hiện ngay, bên dưới là khu luyện nghe chép chính tả từng câu */
(() => {
const V = window.EXTRA_VIEWS, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const D = (id, title, rows) => ({ id, title, lines: rows.map(r => ({ en: r[0], vi: r[1] })) });
const SAMPLES = [
 D('s1', 'Hội thoại: Gọi cà phê', [['Good morning! What can I get for you?', 'Chào buổi sáng! Bạn muốn dùng gì?'], ['Hi, I would like a medium latte, please.', 'Chào bạn, cho tôi một ly latte cỡ vừa.'], ['Would you like that hot or iced?', 'Bạn muốn nóng hay đá?'], ['Iced, please. And could I have a blueberry muffin?', 'Đá nhé. Và cho tôi một cái bánh muffin việt quất được không?'], ['Sure. Is that for here or to go?', 'Được ạ. Bạn dùng tại đây hay mang đi?'], ['To go, please. How much is it?', 'Mang đi nhé. Hết bao nhiêu vậy?'], ['That will be eight dollars fifty.', 'Tất cả là tám đô năm mươi.'], ['Here you are. Thank you!', 'Của bạn đây. Cảm ơn nhé!']]),
 D('s2', 'Hội thoại: Làm thủ tục sân bay', [['Good afternoon. May I see your passport, please?', 'Chào buổi chiều. Cho tôi xem hộ chiếu của bạn nhé?'], ['Here you go.', 'Của bạn đây.'], ['Are you checking any bags today?', 'Hôm nay bạn có ký gửi hành lý không?'], ['Yes, just one suitcase.', 'Có, chỉ một vali.'], ['Please place it on the scale. It is twenty kilos.', 'Xin đặt nó lên cân. Nặng hai mươi ký.'], ['Is that within the limit?', 'Vậy có trong giới hạn không?'], ['Yes, it is fine. Here is your boarding pass. Gate twelve.', 'Có, ổn ạ. Đây là thẻ lên máy bay của bạn. Cổng số mười hai.'], ['Thank you. What time does boarding start?', 'Cảm ơn. Mấy giờ bắt đầu lên máy bay?']]),
 D('s3', 'Hội thoại: Hỏi đường', [['Excuse me, how do I get to the train station?', 'Xin lỗi, đi đến ga tàu như thế nào ạ?'], ['Go straight for two blocks, then turn left.', 'Đi thẳng hai dãy phố, rồi rẽ trái.'], ['Is it far from here?', 'Từ đây có xa không?'], ['No, it is about a ten-minute walk.', 'Không, đi bộ khoảng mười phút.'], ['Is there a bank on the way?', 'Trên đường có ngân hàng nào không?'], ['Yes, you will pass one next to the post office.', 'Có, bạn sẽ đi ngang qua một ngân hàng cạnh bưu điện.'], ['Great, thanks a lot for your help.', 'Tuyệt, cảm ơn bạn rất nhiều.'], ['You are welcome. Have a nice day!', 'Không có gì. Chúc bạn một ngày tốt lành!']])
];
let Pl = null, ytReady = null, tm = null;
const VS = (() => { try { return Object.assign({ flow: false, tl: 'vi' }, JSON.parse(localStorage.getItem('vset') || '{}')); } catch (e) { return { flow: false, tl: 'vi' }; } })();
const saveVS = () => { try { localStorage.setItem('vset', JSON.stringify(VS)); } catch (e) {} };
const clean = s => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim();
const norm = t => String(t).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const score = (a, b) => { a = norm(a); b = norm(b); const m = Math.max(a.length, b.length); return m ? Math.round((1 - lev(a, b) / m) * 100) : 0; };
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : ''; };
const wordsOf = t => String(t).split(' ').filter(Boolean);
const tokOf = w => norm(w).replace(/ /g, '');
const apiUrl = id => { let a = String(window.TRANSCRIPT_API || '').trim(); if (a && !/^https?:\/\//i.test(a)) a = 'https://' + a; return a + (a.includes('?') ? '&' : '?') + 'v=' + id; };
const getJ = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject());
const newPl = lesson => ({ lesson, rate: 1, tab: 'dict', i: 0, checked: false, ok: false, typed: '', res: '', hint: false, scores: [], showSet: false, stopAt: null, ready: false, yt: null, loading: false, err: null });

/* ----- phụ đề ----- */
const tsec = t => { const m = String(t).trim().replace(',', '.').match(/^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/); return m ? (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] : null; };
function parseSubs(txt) {
  txt = String(txt || '').replace(/\r/g, ''); const out = [];
  txt.replace(/^WEBVTT.*\n/, '').split(/\n\s*\n/).forEach(b => {
    const ls = b.split('\n').map(x => x.trim()).filter(Boolean), i = ls.findIndex(l => l.includes('-->')); if (i < 0) return;
    const [a, c] = ls[i].split('-->'), s = tsec(a), e = tsec(c.trim().split(/\s/)[0]), en = clean(ls.slice(i + 1).join(' ').replace(/<[^>]+>/g, ''));
    if (s != null && e != null && en) out.push({ s, e, en });
  });
  if (out.length) return out;
  const rows = txt.split('\n').map(x => x.trim()).filter(Boolean), stamp = /^(?:\d+:)?\d{1,2}:\d{2}$/;
  if (rows.filter(r => stamp.test(r)).length >= 2) {
    const t = []; let cur = null;
    rows.forEach(r => { if (stamp.test(r)) { cur = { s: tsec(r), en: null }; t.push(cur); } else if (cur && cur.en == null) cur.en = clean(r); });
    const c = t.filter(x => x.en); if (c.length >= 2) return c.map((x, i) => ({ s: x.s, e: i + 1 < c.length ? c[i + 1].s : x.s + 5, en: x.en }));
  }
  const timed = rows.map(r => r.match(/^(\d+:\d{2}(?::\d{2})?)\s+(.+)$/));
  if (timed.filter(Boolean).length >= 2) { const t = timed.filter(Boolean).map(m => ({ s: tsec(m[1]), en: clean(m[2]) })); return t.map((x, i) => ({ s: x.s, e: i + 1 < t.length ? t[i + 1].s : x.s + 5, en: x.en })); }
  return rows.map(en => ({ en: clean(en) })).filter(x => x.en);
}
function align(en, vi) {
  if (!vi.length) return;
  if (vi.length === en.length) { en.forEach((l, i) => { if (vi[i].en) l.vi = vi[i].en; }); return; }
  if (en[0].s != null && vi[0].s != null) en.forEach(l => { const m = vi.reduce((b, x) => Math.abs(x.s - l.s) < Math.abs(b.s - l.s) ? x : b, vi[0]); if (Math.abs(m.s - l.s) <= 2) l.vi = m.en; });
}
function buildLines(data) {
  const out = []; let cur = null;
  (data.cues || []).forEach(x => {
    if (!cur) cur = { s: x.s, e: x.e, en: x.t }; else { cur.en += ' ' + x.t; cur.e = Math.max(cur.e, x.e); }
    const w = cur.en.split(' ').length;
    if ((w >= 3 && /[.!?]$/.test(cur.en)) || w >= 10 || cur.e - cur.s >= 7) { out.push(cur); cur = null; }
  });
  if (cur) out.push(cur);
  const lines = out.map(l => ({ s: +l.s.toFixed(2), e: +l.e.toFixed(2), en: clean(l.en.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ')) })).filter(l => l.en.split(' ').length >= 2);
  if (data.vi && data.vi.length) lines.forEach(l => { const t = data.vi.filter(v => v.s >= l.s - 0.2 && v.s < l.e).map(v => v.t).join(' '); if (t) l.vi = clean(t); });
  return lines.slice(0, 300);
}
function lcsMatch(T, U) {
  const n = T.length, m = U.length, d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = T[i] === U[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const ok = Array(n).fill(false); let i = 0, j = 0;
  while (i < n && j < m) { if (T[i] === U[j]) { ok[i] = true; i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  return ok;
}

/* ----- giọng nói ----- */
const say = (t, onend) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = (Pl && Pl.rate) || 1; u.onend = u.onerror = () => onend && onend(); speechSynthesis.speak(u); } catch (e) { onend && onend(); } };
const hear = () => new Promise(res => {
  if (!SR) return res(null);
  const r = new SR(); r.lang = 'en-US'; r.maxAlternatives = 3; r.interimResults = false;
  r.onresult = e => res([...e.results[0]].map(a => a.transcript)); r.onerror = () => res(null); r.onend = () => res(null);
  try { r.start(); } catch (e) { res(null); }
});

/* ----- trình phát YouTube ----- */
const loadYT = () => ytReady || (ytReady = new Promise(res => { if (window.YT && YT.Player) return res(); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; window.onYouTubeIframeAPIReady = res; document.head.append(s); }));
async function mount() {
  if (!Pl) return; Pl.yt = null; Pl.ready = false; if (!Pl.lesson.vid) return;
  await loadYT(); const p = Pl; if (Pl !== p) return;
  p.yt = new YT.Player('vplayer', { width: '100%', height: '100%', videoId: p.lesson.vid, playerVars: { rel: 0, playsinline: 1, cc_load_policy: 0 }, events: { onReady: () => { p.ready = true; clearInterval(tm); tm = setInterval(tick, 200); } } });
}
function tick() {
  if (!Pl || S.tab !== 'video' || !Pl.ready || !Pl.yt.getCurrentTime) return;
  const t = Pl.yt.getCurrentTime(), ls = Pl.lesson.lines;
  if (Pl.stopAt != null && t >= Pl.stopAt) { Pl.yt.pauseVideo(); Pl.stopAt = null; return; }
  if (VS.flow && Pl.stopAt == null && Pl.tab === 'dict' && ls.length) {
    const i = ls.findIndex(l => t >= l.s && t < l.e);
    if (i >= 0 && i !== Pl.i) { Pl.i = i; reset(); drawPrac(); }
  }
}
function playLine(i) {
  const l = Pl.lesson.lines[i]; if (!l) return;
  if (Pl.lesson.vid) {
    if (!Pl.ready || l.s == null) return toast('Video đang tải, hãy thử lại sau giây lát.');
    Pl.stopAt = VS.flow ? null : l.e + 0.25; Pl.yt.seekTo(l.s, true); if (Pl.yt.setPlaybackRate) Pl.yt.setPlaybackRate(Pl.rate); Pl.yt.playVideo();
  } else say(l.en);
}
function leave() { clearInterval(tm); try { speechSynthesis.cancel(); } catch (e) {} Pl = null; }
const reset = () => { Pl.checked = false; Pl.ok = false; Pl.typed = ''; Pl.res = ''; Pl.hint = false; };
function goto(i) { const n = Pl.lesson.lines.length; if (i < 0) return; if (i >= n) { toast('Bạn đã làm hết bài! Xem lại ở tab Toàn bộ phụ đề.'); return; } Pl.i = i; reset(); drawPrac(); playLine(i); }

/* ----- màn hình ----- */
const lessonRow = (x, i, mine) => `<div class="card pack" data-act="vopen" data-id="${esc(x.id)}" style="cursor:pointer"><span class="num">${i + 1}</span><div class="pbody"><b>${esc(x.title)}</b><div class="muted">${x.lines.length} câu · ${x.vid ? 'video YouTube' : 'giọng đọc máy'}</div></div>${mine ? `<button class="btn ghost" data-act="vdel" data-id="${esc(x.id)}" aria-label="Xóa bài">✕</button>` : ''}</div>`;
V.video = m => {
  S.lessons = S.lessons || [];
  if (!Pl) {
    m.innerHTML = `<div class="card"><h2 class="serif" style="margin:0 0 .3rem">Học qua video YouTube</h2>
      <p class="muted" style="margin:0 0 .6rem">Dán link YouTube: video hiện ngay, bên dưới là khu nghe chép chính tả từng câu để vừa xem vừa luyện.</p>
      <div class="row"><input type="text" id="vlink" placeholder="https://www.youtube.com/watch?v=…"><button class="btn" data-act="vlink">Mở video</button></div>
      ${String(window.TRANSCRIPT_API || '').trim() ? '<p style="margin:.6rem 0 0"><button class="btn ghost" data-act="vdiag">🔧 Kiểm tra kết nối Worker</button></p><div id="vdiag" class="muted" style="margin-top:.4rem" aria-live="polite"></div>' : '<p class="muted" style="margin:.6rem 0 0">⚠ Chưa cài máy chủ lấy phụ đề tự động: ô <code>TRANSCRIPT_API</code> trong file config.js đang trống. Khi chưa cài, bạn vẫn xem được video và dán phụ đề thủ công.</p>'}</div>
      ${S.lessons.length ? '<h3 class="serif">Bài của tôi</h3>' + S.lessons.map((x, i) => lessonRow(x, i, 1)).join('') : ''}
      <h3 class="serif">Bài mẫu (giọng đọc máy)</h3>${SAMPLES.map((x, i) => lessonRow(x, i)).join('')}`;
    const inp = document.getElementById('vlink'); if (inp) inp.onkeydown = e => { if (e.key === 'Enter') openFromInput(); };
    return;
  }
  const l = Pl.lesson;
  m.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:.8rem"><button class="btn ghost" data-act="vback">← Danh sách</button><b class="serif" id="vtitle" style="flex:1;text-align:center">${esc(l.title)}</b></div>
    ${l.vid ? '<div class="vwrap"><div id="vplayer"></div></div>' : '<div class="card muted" style="text-align:center">🎧 Bài nghe bằng giọng đọc máy</div>'}
    <div id="vprac" style="margin-top:1rem"></div>`;
  mount(); drawPrac();
};
const openFromInput = () => { const id = ytId(document.getElementById('vlink').value); if (!id) return toast('Link YouTube chưa đúng.'); openVideo(id); };

function manualBox() {
  const msg = { noapi: 'App chưa được nối với Worker nên chưa tự lấy được phụ đề (ô TRANSCRIPT_API trong file config.js đang trống, hoặc file config.js chưa được tải lên GitHub). Khi nối xong, chỉ cần dán link là có ô luyện tập. Trong lúc chờ, bạn làm theo 3 bước bên dưới.', nocap: 'Video này không có phụ đề để tạo bài. Bạn có thể dán phụ đề thủ công.', fail: 'Không lấy được phụ đề tự động (YouTube có thể đang chặn hoặc máy chủ chưa chạy). Hãy dán phụ đề thủ công.' }[Pl.err] || 'Hãy dán phụ đề để tạo bài luyện tập.';
  return `<div class="card"><b>Chưa có phụ đề</b><p class="muted">${msg}</p>${Pl.detail ? `<p class="muted" style="word-break:break-word">Chi tiết kỹ thuật: ${esc(Pl.detail)}</p>` : ''}<ol class="muted" style="margin:.2rem 0 .8rem;padding-left:1.2rem"><li>Trên YouTube, bấm <b>⋯</b> dưới video, chọn <b>"Mở bản chép lời"</b> (Show transcript).</li><li>Bôi đen toàn bộ khung chép lời rồi sao chép (Ctrl+C, hoặc chạm giữ rồi chọn Sao chép trên điện thoại).</li><li>Quay lại đây và <b>dán vào ô bên dưới</b>: bài luyện tập tự hiện ra, không cần bấm thêm gì.</li></ol>
    <textarea id="vpe" rows="7" placeholder="Phụ đề tiếng Anh" style="width:100%;font:inherit;padding:.6rem;border-radius:8px"></textarea>
    <textarea id="vpv" rows="4" placeholder="Phụ đề tiếng Việt (không bắt buộc)" style="width:100%;margin-top:.5rem;font:inherit;padding:.6rem;border-radius:8px"></textarea>
    <button class="btn" style="margin-top:.6rem" data-act="vpsave">Tạo bài luyện tập</button></div>`;
}
function drawPrac() {
  const box = document.getElementById('vprac'); if (!box || !Pl) return;
  if (Pl.loading) { box.innerHTML = '<div class="card">Đang lấy phụ đề của video…</div>'; return; }
  if (!Pl.lesson.lines.length) { box.innerHTML = manualBox(); const pe = document.getElementById('vpe'); if (pe) pe.onpaste = () => setTimeout(() => makeFromPaste(true), 80); return; }
  box.innerHTML = `<div class="vtabs"><button class="${Pl.tab === 'dict' ? 'on' : ''}" data-act="vtab" data-k="dict">Chép chính tả</button><button class="${Pl.tab === 'full' ? 'on' : ''}" data-act="vtab" data-k="full">Toàn bộ phụ đề</button></div>` + (Pl.tab === 'full' ? fullView() : dictView());
  wire();
}
function fullView() {
  return `<div class="card">${Pl.lesson.lines.map((x, i) => `<div class="vl${i === Pl.i ? ' cur' : ''}" data-act="vgo" data-i="${i}" style="cursor:pointer"><span class="muted">${x.s != null ? fmt(x.s) : i + 1}</span> ${Pl.scores[i] != null ? `<span class="pill">${Pl.scores[i]}%</span>` : ''} <span class="serif">${esc(x.en)}</span>${x.vi ? `<div class="muted">${esc(x.vi)}</div>` : ''}</div>`).join('')}</div>`;
}
function dictView() {
  const ls = Pl.lesson.lines, n = ls.length, i = Pl.i, x = ls[i], sc = Pl.scores.filter(v => v != null), avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null;
  const rate = [0.5, 0.75, 1, 1.25].map(r => `<option value="${r}" ${r === Pl.rate ? 'selected' : ''}>${r}x</option>`).join('');
  const hint = Pl.hint && !Pl.checked ? `<p class="muted" style="letter-spacing:.05em;margin:.5rem 0 0">${esc(wordsOf(x.en).map(w => w[0] + '_'.repeat(Math.max(w.length - 1, 0))).join(' '))}</p>` : '';
  const settings = Pl.showSet ? `<div class="card"><b>Cài đặt</b><label style="display:block;margin:.4rem 0"><input type="radio" name="vm" value="pause" ${VS.flow ? '' : 'checked'}> Dừng video sau mỗi câu để gõ</label><label style="display:block"><input type="radio" name="vm" value="flow" ${VS.flow ? 'checked' : ''}> Xem phim liên tục (ô luyện tập tự chuyển theo câu đang nói)</label></div>` : '';
  const tr = VS.tl === 'off' ? '<span class="muted">Đã tắt bản dịch.</span>' : !Pl.checked ? '<span class="muted">Kiểm tra câu để xem bản dịch.</span>' : (x.vi ? esc(x.vi) : '<button class="btn ghost" data-act="vtrans">Dịch câu này</button>');
  const pr = Pl.checked ? wordsOf(x.en).map(w => { const c = w.replace(/[^A-Za-z']/g, ''); return c ? `<span class="w" data-act="vword" data-w="${c}">${esc(w)}</span>` : esc(w); }).join(' ') : '<span class="muted">Kiểm tra câu để xem và nghe từng từ.</span>';
  return `<div class="vgrid"><div>
    <div class="row" style="justify-content:space-between;margin-bottom:.6rem"><div class="row"><button class="btn ghost" data-act="vprev" aria-label="Câu trước">←</button><b>${i + 1} / ${n}</b><button class="btn ghost" data-act="vnext" aria-label="Câu sau">→</button></div><button class="btn ghost" data-act="vset">⚙ Cài đặt</button></div>${settings}
    <div class="row" style="margin-bottom:.6rem"><button class="btn" data-act="vplay">▶ Nghe câu này</button><label class="muted">Tốc độ <select id="vrate">${rate}</select></label>${avg != null ? `<span class="muted">Điểm TB ${avg}%</span>` : ''}</div>
    <div class="vta"><textarea id="vtype" rows="3" placeholder="Nghe rồi gõ lại câu bạn nghe được" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(Pl.typed)}</textarea><div class="vta-b"><button data-act="vplay" aria-label="Nghe lại">↻</button><button data-act="vmic" aria-label="Nói vào micro">🎤</button></div></div>${hint}
    <div id="vfb" aria-live="polite">${Pl.res}</div><div id="vmo" class="muted"></div>
    <div class="row" style="margin-top:.6rem">${Pl.checked && Pl.ok ? '' : '<button class="btn" data-act="vcheck">Kiểm tra</button>'}${Pl.checked ? '' : '<button class="btn ghost" data-act="vhint">💡 Gợi ý</button>'}<button class="btn ${Pl.checked && Pl.ok ? '' : 'ghost'}" data-act="vnext">Tiếp →</button></div></div>
    <div><div class="card"><div class="row" style="justify-content:space-between"><b>Bản dịch</b><select id="vtl"><option value="vi" ${VS.tl === 'vi' ? 'selected' : ''}>Tiếng Việt</option><option value="off" ${VS.tl === 'off' ? 'selected' : ''}>Tắt</option></select></div><div style="margin-top:.4rem">${tr}</div></div>
    <div class="card"><b>Phát âm</b><div class="serif read" style="margin-top:.4rem">${pr}</div></div><div id="vlook" class="card" hidden></div></div></div>`;
}
function wire() {
  const t = document.getElementById('vtype');
  if (t) {
    t.oninput = () => { Pl.typed = t.value; };
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (Pl.checked && Pl.ok) goto(Pl.i + 1); else check(); } };
    if (!document.activeElement || document.activeElement.tagName !== 'INPUT') t.focus && t.focus();
  }
  const r = document.getElementById('vrate'); if (r) r.onchange = () => { Pl.rate = +r.value; if (Pl.ready && Pl.yt.setPlaybackRate) Pl.yt.setPlaybackRate(Pl.rate); };
  const tl = document.getElementById('vtl'); if (tl) tl.onchange = () => { VS.tl = tl.value; saveVS(); drawPrac(); };
  document.querySelectorAll('input[name=vm]').forEach(el => { el.onchange = () => { VS.flow = el.value === 'flow'; saveVS(); }; });
}
function check() {
  const x = Pl.lesson.lines[Pl.i], W = wordsOf(x.en), T = W.map(tokOf), U = wordsOf(Pl.typed).map(tokOf).filter(Boolean);
  const m = lcsMatch(T, U), good = m.filter(Boolean).length, sc = Math.round(good / T.length * 100);
  Pl.checked = true; Pl.ok = good === T.length && U.length === T.length; Pl.scores[Pl.i] = Math.max(Pl.scores[Pl.i] || 0, sc);
  Pl.res = Pl.ok ? '<p class="vok">✔ Chính xác!</p>' : `<p class="serif read" style="margin:.6rem 0 .2rem">${W.map((w, k) => `<span style="color:var(--${m[k] ? 'ok' : 'bad'})">${esc(w)}</span>`).join(' ')}</p><p><b style="color:var(--bad)">${sc}%</b> Chưa chính xác${U.length > good ? ' (có từ thừa)' : ''}. Nghe lại rồi sửa nhé, hoặc bấm Tiếp.</p>`;
  drawPrac();
}

async function openVideo(id) {
  const have = S.lessons.find(x => x.vid === id && x.lines && x.lines.length);
  leave(); if (have) { Pl = newPl(have); return render(); }
  const lesson = { id: 'u' + uid(), title: 'Video YouTube', vid: id, auto: 1, lines: [] }, me = Pl = newPl(lesson), api = String(window.TRANSCRIPT_API || '').trim();
  me.loading = !!api; if (!api) me.err = 'noapi'; render();
  fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id) + '&format=json').then(r => r.json()).then(j => { if (!lesson.lines.length && j.title) { lesson.title = clean(j.title).slice(0, 80); const t = document.getElementById('vtitle'); if (t && Pl === me) t.textContent = lesson.title; } }).catch(() => {});
  if (!api) return;
  try {
    const r = await fetch(apiUrl(id)), data = await r.json().catch(() => null);
    if (!data) { me.detail = 'HTTP ' + r.status + ': địa chỉ này không trả về dữ liệu của Worker (kiểm tra lại TRANSCRIPT_API trong config.js).'; throw 'fail'; }
    if (data.error === 'no_captions') { me.detail = 'YouTube không trả về phụ đề nào cho video này. ' + JSON.stringify(data.attempts || []); throw 'nocap'; }
    if (!r.ok || data.error) { me.detail = 'HTTP ' + r.status + ' · ' + (data.error || '') + ' · ' + JSON.stringify(data.attempts || []); throw 'fail'; }
    const lines = buildLines(data); if (lines.length < 3) { me.detail = 'Chỉ lấy được ' + lines.length + ' câu từ phụ đề.'; throw 'fail'; }
    if (data.title) lesson.title = clean(data.title).slice(0, 80); lesson.lines = lines; S.lessons.push(lesson); save(); me.err = null; me.detail = null;
  } catch (e) {
    me.err = e === 'nocap' ? 'nocap' : 'fail';
    if (typeof e !== 'string') me.detail = 'Không kết nối được tới Worker (' + (e && e.message || e) + '). Thường do địa chỉ sai, thiếu https://, hoặc Worker chưa Deploy.';
  }
  me.loading = false; if (Pl === me) { const t = document.getElementById('vtitle'); if (t) t.textContent = lesson.title; drawPrac(); }
}
async function diag() {
  const out = document.getElementById('vdiag'), id = ytId(document.getElementById('vlink').value);
  if (!id) { out.textContent = 'Hãy dán link MỘT video cụ thể (có phụ đề) vào ô phía trên rồi bấm lại.'; return; }
  const url = apiUrl(id); out.textContent = 'Đang gọi ' + url + ' …';
  try {
    const r = await fetch(url), txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) {}
    if (!j) out.innerHTML = `HTTP ${r.status}: Worker không trả về JSON, có thể địa chỉ sai. Nội dung đầu: ${esc(txt.slice(0, 120))}`;
    else if (j.error) out.innerHTML = `HTTP ${r.status}, lỗi: <b>${esc(j.error)}</b><br>Chi tiết: ${esc(JSON.stringify(j.attempts || []))}`;
    else out.innerHTML = `✔ Worker hoạt động: ${j.cues.length} đoạn phụ đề (${esc(j.lang)}${j.auto ? ', tự động' : ''}), bản dịch tiếng Việt: ${j.vi ? 'có' : 'không có'}, cách lấy: ${esc(j.client || '')}`;
  } catch (e) { out.innerHTML = `Không kết nối được tới Worker (${esc(e.message || e)}). Thường do địa chỉ sai, thiếu https://, hoặc Worker chưa Deploy.`; }
}
function makeFromPaste(auto) {
  if (!Pl) return;
  const g = id => (document.getElementById(id) || {}).value || '';
  let lines = parseSubs(g('vpe'));
  if (!lines.length) { if (!auto) toast('Hãy dán phụ đề tiếng Anh.'); return; }
  if (Pl.lesson.vid && lines[0].s == null) { toast('Để đồng bộ với video, phụ đề cần có mốc thời gian. Hãy dán bản chép lời của YouTube (có số phút:giây) hoặc file .srt/.vtt.'); return; }
  if (lines[0].s != null) { const m = buildLines({ cues: lines.map(x => ({ s: x.s, e: x.e, t: x.en })) }); if (m.length >= 3) lines = m; }
  if (lines.length < 2) { if (!auto) toast('Phụ đề quá ngắn để tạo bài.'); return; }
  align(lines, parseSubs(g('vpv'))); Pl.lesson.lines = lines.slice(0, 400);
  if (!S.lessons.includes(Pl.lesson)) S.lessons.push(Pl.lesson); save(); Pl.err = null; Pl.i = 0; drawPrac(); toast('Đã tạo ' + Pl.lesson.lines.length + ' câu luyện tập.');
}
async function vlook(w) {
  w = clean(w).toLowerCase().replace(/[^a-z' -]/g, ''); if (!w) return;
  const box = document.getElementById('vlook'); if (!box) return; box.hidden = false; box.textContent = 'Đang tra…';
  const [d, t] = await Promise.allSettled([getJ('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w)), getJ('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(w) + '&langpair=en|vi')]);
  const e = d.value && d.value[0], mt = t.value && t.value.responseStatus == 200 ? String(t.value.responseData.translatedText || '') : '', vm = /MYMEMORY/i.test(mt) ? '' : mt.toLowerCase();
  if (!e && !vm) { box.textContent = 'Không tra được từ này.'; return; }
  const df = e && e.meanings[0] ? `<i>${esc(e.meanings[0].partOfSpeech)}</i> ${esc(e.meanings[0].definitions[0].definition)}` : '', ph = e ? (e.phonetic || (e.phonetics.find(p => p.text) || {}).text || '') : '';
  box.innerHTML = `<div class="serif" style="font-size:1.4rem">${esc(w)} <span class="muted" style="font-size:1rem">${esc(ph)}</span></div>
    <div class="row" style="margin:.4rem 0"><input type="text" id="vvi" value="${esc(vm)}" placeholder="Nghĩa tiếng Việt (có thể sửa)"><button class="btn" data-act="vadd" data-en="${esc(w)}">Thêm vào học</button></div><p class="muted" style="margin:0">${df}</p>`;
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || !/^v/.test(b.dataset.act)) return; const d = b.dataset;
  switch (d.act) {
    case 'vlink': openFromInput(); break;
    case 'vdiag': diag(); break;
    case 'vopen': { const l = SAMPLES.concat(S.lessons || []).find(x => x.id === d.id); if (!l) return; leave(); Pl = newPl(l); render(); break; }
    case 'vdel': S.lessons = S.lessons.filter(x => x.id !== d.id); save(); render(); break;
    case 'vback': leave(); render(); break;
    case 'vtab': Pl.tab = d.k; drawPrac(); break;
    case 'vgo': Pl.tab = 'dict'; goto(+d.i); break;
    case 'vprev': goto(Pl.i - 1); break;
    case 'vnext': goto(Pl.i + 1); break;
    case 'vset': Pl.showSet = !Pl.showSet; Pl.typed = (document.getElementById('vtype') || {}).value || Pl.typed; drawPrac(); break;
    case 'vplay': playLine(Pl.i); break;
    case 'vcheck': { const t = document.getElementById('vtype'); if (t) Pl.typed = t.value; if (!Pl.typed.trim()) return toast('Hãy gõ câu bạn nghe được trước.'); check(); break; }
    case 'vhint': Pl.typed = (document.getElementById('vtype') || {}).value || Pl.typed; Pl.hint = !Pl.hint; drawPrac(); break;
    case 'vmic': {
      const x = Pl.lesson.lines[Pl.i], out = document.getElementById('vmo'); if (!SR) { out.textContent = 'Trình duyệt chưa hỗ trợ nhận diện giọng nói (dùng Chrome, Edge hoặc Safari).'; return; }
      out.textContent = 'Đang nghe, hãy đọc câu này…'; const a = await hear(); if (!a) { out.textContent = 'Không nghe rõ, hãy thử lại.'; return; }
      const sc = Math.max(...a.map(v => score(v, x.en))); out.innerHTML = `Bạn nói: <b>${esc(a[0])}</b> · <b style="color:var(--${sc >= 70 ? 'ok' : 'bad'})">${sc}%</b>`; break;
    }
    case 'vtrans': {
      const x = Pl.lesson.lines[Pl.i];
      try { const r = await getJ('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(x.en.slice(0, 400)) + '&langpair=en|vi'), t = String(r.responseData.translatedText || ''); if (r.responseStatus != 200 || /MYMEMORY/i.test(t)) throw 0; x.vi = clean(t); save(); drawPrac(); }
      catch (err) { toast('Chưa dịch được câu này, hãy thử lại sau.'); }
      break;
    }
    case 'vword': { const w = d.w; say(w); vlook(w); Pl.ctx = (Pl.lesson.lines[Pl.i] || {}).en || ''; break; }
    case 'vadd': {
      const vi = clean(document.getElementById('vvi').value); if (!vi) return toast('Hãy nhập nghĩa tiếng Việt.');
      const en = d.en, w = S.words.find(x => x.en.toLowerCase() === en.toLowerCase());
      if (w) toast('Từ này đã có trong danh sách của bạn.'); else { S.words.push({ id: uid(), en, vi, ex: (Pl.ctx || '').slice(0, 200), st: 'new', sk: 0, wr: 0, set: 'Video: ' + Pl.lesson.title.slice(0, 60) }); save(); hdr(); toast('Đã thêm vào học, kèm câu trong bài làm ví dụ.'); }
      break;
    }
    case 'vpsave': makeFromPaste(false); break;
  }
});
const st = document.createElement('style');
st.textContent = '.vwrap{aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}.vgrid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:1rem;align-items:start}@media(max-width:820px){.vgrid{grid-template-columns:1fr}}.vtabs{display:flex;gap:.25rem;border-bottom:1px solid var(--line);margin-bottom:1rem}.vtabs button{background:none;border:0;border-bottom:3px solid transparent;padding:.6rem .9rem;color:var(--mute)}.vtabs button.on{color:var(--ink);border-color:var(--g);font-weight:600}.vta{position:relative}.vta textarea{width:100%;font:inherit;font-size:1.15rem;padding:.8rem 5rem .8rem .8rem;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);resize:vertical}.vta textarea:focus{outline:none;border-color:var(--g)}.vta-b{position:absolute;right:.6rem;bottom:.8rem;display:flex;gap:.4rem}.vta-b button{width:2.2rem;height:2.2rem;border-radius:50%;border:1px solid var(--line);background:var(--card)}.vok{font-size:1.4rem;font-weight:700;color:var(--ok);margin:.6rem 0 0}.vl{border-bottom:1px solid var(--line);padding:.6rem .4rem}.vl.cur{background:color-mix(in srgb,var(--g) 14%,transparent);border-radius:8px}';
document.head.append(st);
})();
