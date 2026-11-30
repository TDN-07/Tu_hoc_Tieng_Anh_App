/* Học qua video: phụ đề song ngữ, chạm từ để tra và lưu, nhại giọng, chép chính tả, nhập vai hội thoại */
(() => {
const V = window.EXTRA_VIEWS, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const D = (id, title, rows) => ({ id, title, lines: rows.map(r => ({ who: r[0], en: r[1], vi: r[2] })) });
const SAMPLES = [
 D('s1', 'Hội thoại: Gọi cà phê', [['A', 'Good morning! What can I get for you?', 'Chào buổi sáng! Bạn muốn dùng gì?'], ['B', 'Hi, I would like a medium latte, please.', 'Chào bạn, cho tôi một ly latte cỡ vừa.'], ['A', 'Would you like that hot or iced?', 'Bạn muốn nóng hay đá?'], ['B', 'Iced, please. And could I have a blueberry muffin?', 'Đá nhé. Và cho tôi một cái bánh muffin việt quất được không?'], ['A', 'Sure. Is that for here or to go?', 'Được ạ. Bạn dùng tại đây hay mang đi?'], ['B', 'To go, please. How much is it?', 'Mang đi nhé. Hết bao nhiêu vậy?'], ['A', 'That will be eight dollars fifty.', 'Tất cả là tám đô năm mươi.'], ['B', 'Here you are. Thank you!', 'Của bạn đây. Cảm ơn nhé!']]),
 D('s2', 'Hội thoại: Làm thủ tục sân bay', [['A', 'Good afternoon. May I see your passport, please?', 'Chào buổi chiều. Cho tôi xem hộ chiếu của bạn nhé?'], ['B', 'Here you go.', 'Của bạn đây.'], ['A', 'Are you checking any bags today?', 'Hôm nay bạn có ký gửi hành lý không?'], ['B', 'Yes, just one suitcase.', 'Có, chỉ một vali.'], ['A', 'Please place it on the scale. It is twenty kilos.', 'Xin đặt nó lên cân. Nặng hai mươi ký.'], ['B', 'Is that within the limit?', 'Vậy có trong giới hạn không?'], ['A', 'Yes, it is fine. Here is your boarding pass. Gate twelve.', 'Có, ổn ạ. Đây là thẻ lên máy bay của bạn. Cổng số mười hai.'], ['B', 'Thank you. What time does boarding start?', 'Cảm ơn. Mấy giờ bắt đầu lên máy bay?']]),
 D('s3', 'Hội thoại: Hỏi đường', [['B', 'Excuse me, how do I get to the train station?', 'Xin lỗi, đi đến ga tàu như thế nào ạ?'], ['A', 'Go straight for two blocks, then turn left.', 'Đi thẳng hai dãy phố, rồi rẽ trái.'], ['B', 'Is it far from here?', 'Từ đây có xa không?'], ['A', 'No, it is about a ten-minute walk.', 'Không, đi bộ khoảng mười phút.'], ['B', 'Is there a bank on the way?', 'Trên đường có ngân hàng nào không?'], ['A', 'Yes, you will pass one next to the post office.', 'Có, bạn sẽ đi ngang qua một ngân hàng cạnh bưu điện.'], ['B', 'Great, thanks a lot for your help.', 'Tuyệt, cảm ơn bạn rất nhiều.'], ['A', 'You are welcome. Have a nice day!', 'Không có gì. Chúc bạn một ngày tốt lành!']])
];
let Pl = null, ytReady = null, tm = null;
const clean = s => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim();
const norm = t => String(t).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const score = (a, b) => { a = norm(a); b = norm(b); const m = Math.max(a.length, b.length); return m ? Math.round((1 - lev(a, b) / m) * 100) : 0; };
const lessons = () => SAMPLES.concat(S.lessons || []);
const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; };

/* ----- đọc phụ đề ----- */
const tsec = t => { const m = String(t).trim().replace(',', '.').match(/^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/); return m ? (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] : null; };
function parseSubs(txt) {
  txt = String(txt || '').replace(/\r/g, ''); const out = [];
  txt.replace(/^WEBVTT.*\n/, '').split(/\n\s*\n/).forEach(b => {
    const ls = b.split('\n').map(x => x.trim()).filter(Boolean), i = ls.findIndex(l => l.includes('-->')); if (i < 0) return;
    const [a, c] = ls[i].split('-->'), s = tsec(a), e = tsec(c.trim().split(/\s/)[0]), en = clean(ls.slice(i + 1).join(' ').replace(/<[^>]+>/g, ''));
    if (s != null && e != null && en) out.push({ s, e, en });
  });
  if (out.length) return out;
  const rows = txt.split('\n').map(x => x.trim()).filter(Boolean), timed = rows.map(r => r.match(/^(\d+:\d{2}(?::\d{2})?)\s+(.+)$/));
  if (timed.filter(Boolean).length >= 2) {
    const t = timed.filter(Boolean).map(m => ({ s: tsec(m[1]), en: clean(m[2]) }));
    return t.map((x, i) => ({ s: x.s, e: i + 1 < t.length ? t[i + 1].s : x.s + 5, en: x.en }));
  }
  return rows.map(en => ({ en: clean(en) })).filter(x => x.en);
}
function align(en, vi) {
  if (!vi.length) return;
  if (vi.length === en.length) { en.forEach((l, i) => { if (vi[i].en) l.vi = vi[i].en; }); return; }
  if (en[0].s != null && vi[0].s != null) en.forEach(l => { const m = vi.reduce((b, x) => Math.abs(x.s - l.s) < Math.abs(b.s - l.s) ? x : b, vi[0]); if (Math.abs(m.s - l.s) <= 2) l.vi = m.en; });
}

/* ----- giọng nói ----- */
const say = (t, onend) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = (Pl && Pl.rate) || 1; u.onend = u.onerror = () => onend && onend(); speechSynthesis.speak(u); } catch (e) { onend && onend(); } };
const hear = () => new Promise(res => {
  if (!SR) return res(null);
  const r = new SR(); r.lang = 'en-US'; r.maxAlternatives = 3; r.interimResults = false;
  r.onresult = e => res([...e.results[0]].map(a => a.transcript)); r.onerror = () => res(null); r.onend = () => res(null);
  try { r.start(); } catch (e) { res(null); }
});
const getJ = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject());

/* ----- video YouTube ----- */
const loadYT = () => ytReady || (ytReady = new Promise(res => { if (window.YT && YT.Player) return res(); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; window.onYouTubeIframeAPIReady = res; document.head.append(s); }));
async function mount() {
  Pl.yt = null; if (!Pl.lesson.vid) return;
  await loadYT(); const p = Pl;
  p.yt = new YT.Player('vplayer', { width: '100%', height: '100%', videoId: p.lesson.vid, playerVars: { rel: 0, playsinline: 1 }, events: { onReady: () => { clearInterval(tm); tm = setInterval(tick, 200); } } });
}
function mark(i, scroll) {
  const box = document.getElementById('vbox'); if (!box || !Pl) return;
  const old = box.querySelector('.cur'); if (old) old.classList.remove('cur');
  const el = document.getElementById('vl' + i); if (el) { el.classList.add('cur'); if (scroll) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } Pl.i = i;
}
function tick() {
  if (!Pl || S.tab !== 'video' || !Pl.yt || !Pl.yt.getCurrentTime) return;
  const t = Pl.yt.getCurrentTime(), ls = Pl.lesson.lines;
  if (Pl.stopAt != null && t >= Pl.stopAt) { if (Pl.loop) Pl.yt.seekTo(ls[Pl.i].s, true); else { Pl.yt.pauseVideo(); Pl.stopAt = null; } return; }
  if (Pl.stopAt == null) { const i = ls.findIndex(l => t >= l.s && t < l.e); if (i >= 0 && i !== Pl.i) mark(i, true); }
}
function playLine(i) {
  const l = Pl.lesson.lines[i]; mark(i, true);
  if (Pl.yt && l.s != null) { Pl.stopAt = l.e; Pl.yt.seekTo(l.s, true); Pl.yt.playVideo(); } else say(l.en);
}
function leave() { clearInterval(tm); if (Pl) Pl.roleRun = (Pl.roleRun || 0) + 1; try { speechSynthesis.cancel(); } catch (e) {} Pl = null; }

/* ----- màn hình ----- */
V.video = m => {
  S.lessons = S.lessons || [];
  if (S.vform) {
    m.innerHTML = `<div class="card"><h2 class="serif" style="margin-top:0">Thêm bài từ video</h2>
      <p class="muted">App không tự lấy được phụ đề YouTube. Hãy dán phụ đề có mốc thời gian (file .srt hoặc .vtt, hoặc mỗi dòng dạng <code>0:05 nội dung</code>). Trên YouTube: bấm ⋯ dưới video, chọn "Mở bản chép lời", rồi sao chép.</p>
      <input type="text" id="vt" placeholder="Tên bài học"><input type="text" id="vu" placeholder="Link YouTube (không bắt buộc nếu chỉ học theo văn bản)" style="margin-top:.5rem">
      <textarea id="ve" rows="8" placeholder="Phụ đề tiếng Anh" style="width:100%;margin-top:.5rem;font:inherit;padding:.6rem;border-radius:8px"></textarea>
      <textarea id="vv" rows="6" placeholder="Phụ đề tiếng Việt (không bắt buộc, cùng số dòng hoặc cùng mốc thời gian)" style="width:100%;margin-top:.5rem;font:inherit;padding:.6rem;border-radius:8px"></textarea>
      <div class="row" style="margin-top:.6rem"><button class="btn" data-act="vsave">Lưu bài học</button><button class="btn ghost" data-act="vcancel">Hủy</button></div></div>`;
    return;
  }
  if (!Pl) {
    const row = (x, i, mine) => `<div class="card pack" data-act="vopen" data-id="${esc(x.id)}" style="cursor:pointer"><span class="num">${i + 1}</span><div class="pbody"><b>${esc(x.title)}</b><div class="muted">${x.lines.length} câu · ${x.vid ? 'video YouTube' : 'nghe, nhại giọng và nhập vai'}</div></div>${mine ? `<button class="btn ghost" data-act="vdel" data-id="${esc(x.id)}" aria-label="Xóa bài">✕</button>` : ''}</div>`;
    m.innerHTML = `<div class="card"><h2 class="serif" style="margin:0 0 .3rem">Học qua video và hội thoại</h2><p class="muted" style="margin:0 0 .6rem">Xem phụ đề song ngữ, chạm vào từ để tra và lưu, nhại giọng từng câu, chép chính tả, hoặc nhập vai hội thoại.</p><button class="btn" data-act="vnew">+ Thêm bài từ video</button></div>
      ${SAMPLES.map((x, i) => row(x, i)).join('')}${S.lessons.length ? '<h3 class="serif">Bài của tôi</h3>' : ''}${S.lessons.map((x, i) => row(x, i, 1)).join('')}`;
    return;
  }
  const l = Pl.lesson, hasWho = l.lines.some(x => x.who);
  m.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:.8rem"><button class="btn ghost" data-act="vback">← Danh sách</button><b class="serif">${esc(l.title)}</b></div>
    ${l.vid ? '<div style="aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden"><div id="vplayer"></div></div>' : ''}
    <div class="row" style="margin:.8rem 0"><button class="btn ghost" data-act="vtoggle" data-k="hide-vi">Ẩn/hiện nghĩa</button><button class="btn ghost" data-act="vtoggle" data-k="hide-en">Ẩn/hiện chữ Anh</button><button class="btn ghost" data-act="vrate">Tốc độ: <span id="vrt">${Pl.rate}x</span></button>${l.vid ? '<button class="btn ghost" data-act="vloop">Lặp câu: <span id="vlp">tắt</span></button>' : ''}</div>
    ${hasWho ? `<div class="card"><b>🎭 Nhập vai hội thoại</b><p class="muted" style="margin:.3rem 0">App đọc lời của người kia, bạn nói lời của vai mình bằng micro.</p><div class="row"><button class="btn" data-act="vrole" data-me="A">Tôi là A</button><button class="btn" data-act="vrole" data-me="B">Tôi là B</button><button class="btn ghost" data-act="vskip">Bỏ qua câu</button><button class="btn ghost" data-act="vstop">Dừng</button></div><p id="vrole" class="muted" style="margin:.5rem 0 0" aria-live="polite"></p></div>` : ''}
    <div id="vlook" class="card" hidden></div>
    <div id="vbox">${l.lines.map((x, i) => `<div class="vl" id="vl${i}"><div class="row"><button class="btn ghost" data-act="vplay" data-i="${i}" aria-label="Phát câu">▶</button><button class="btn ghost" data-act="vshadow" data-i="${i}" aria-label="Nhại giọng">🎤</button><button class="btn ghost" data-act="vdict" data-i="${i}" aria-label="Chép chính tả">✍</button>${x.who ? `<span class="pill">${x.who}</span>` : ''}</div>
      <div class="vt serif read">${x.en.replace(/[A-Za-z']+/g, w => `<span class="w" data-act="vword" data-w="${w}">${w}</span>`)}</div><div class="vv muted">${esc(x.vi || '')}</div><div id="vr${i}" class="muted"></div><div id="vd${i}"></div></div>`).join('')}</div>`;
  mount();
};

async function vlook(w) {
  w = clean(w).toLowerCase().replace(/[^a-z' -]/g, ''); if (!w) return;
  const box = $('#vlook'); box.hidden = false; box.textContent = 'Đang tra…';
  const [d, t] = await Promise.allSettled([getJ('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w)), getJ('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(w) + '&langpair=en|vi')]);
  const e = d.value && d.value[0], mt = t.value && t.value.responseStatus == 200 ? String(t.value.responseData.translatedText || '') : '', vm = /MYMEMORY/i.test(mt) ? '' : mt.toLowerCase();
  if (!e && !vm) { box.textContent = 'Không tra được từ này.'; return; }
  const df = e && e.meanings[0] ? `<i>${esc(e.meanings[0].partOfSpeech)}</i> ${esc(e.meanings[0].definitions[0].definition)}` : '', ph = e ? (e.phonetic || (e.phonetics.find(p => p.text) || {}).text || '') : '';
  box.innerHTML = `<div class="serif" style="font-size:1.4rem">${esc(w)} <span class="muted" style="font-size:1rem">${esc(ph)}</span> <button class="say" style="position:static" data-act="say" data-w="${esc(w)}" aria-label="Phát âm">🔊</button></div>
    <div class="row" style="margin:.4rem 0"><input type="text" id="vvi" value="${esc(vm)}" placeholder="Nghĩa tiếng Việt (có thể sửa)"><button class="btn" data-act="vadd" data-en="${esc(w)}">Thêm vào học</button></div><p class="muted" style="margin:0">${df}</p>`;
}
function checkDict(i) {
  const l = Pl.lesson.lines[i], T = norm(l.en).split(' '), U = new Set(norm($('#vdi' + i).value).split(' ')), hit = T.filter(x => U.has(x)).length, sc = Math.round(hit / T.length * 100);
  $('#vdo' + i).innerHTML = `<p>${T.map(x => `<span style="color:var(--${U.has(x) ? 'ok' : 'bad'})">${x}</span>`).join(' ')} · <b>${sc}%</b></p>`;
}
async function role(me) {
  if (!SR) return toast('Cần Chrome, Edge hoặc Safari để nhập vai bằng giọng nói.');
  const ls = Pl.lesson.lines, run = Pl.roleRun = (Pl.roleRun || 0) + 1, st = $('#vrole');
  for (let i = 0; i < ls.length && Pl && Pl.roleRun === run; i++) {
    const l = ls[i]; mark(i, true);
    if (l.who !== me) { st.textContent = 'Đối phương đang nói…'; await new Promise(r => say(l.en, r)); continue; }
    for (;;) {
      st.innerHTML = `Đến lượt bạn, hãy nói: <b>${esc(l.en)}</b> (đang nghe…)`;
      const a = await hear(); if (!Pl || Pl.roleRun !== run) return;
      const sc = a ? Math.max(...a.map(x => score(x, l.en))) : 0;
      if (sc >= 60) { st.textContent = `Tốt! ${sc}%`; break; }
      if (Pl.skip) { Pl.skip = false; break; }
      st.textContent = `Chưa đúng (${sc}%), thử lại nhé…`; await new Promise(r => setTimeout(r, 900));
    }
  }
  if (Pl && Pl.roleRun === run) st.textContent = 'Hoàn thành hội thoại! 🎉';
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || !/^v/.test(b.dataset.act)) return; const d = b.dataset, i = +d.i;
  switch (d.act) {
    case 'vnew': S.vform = true; render(); break;
    case 'vcancel': S.vform = false; render(); break;
    case 'vsave': {
      const g = id => document.getElementById(id).value, en = parseSubs(g('ve')), url = g('vu').trim(), vid = ytId(url);
      if (!en.length) return toast('Hãy dán phụ đề tiếng Anh.');
      if (url && !vid) return toast('Link YouTube chưa đúng.');
      if (vid && en[0].s == null) return toast('Để đồng bộ với video, phụ đề cần có mốc thời gian (.srt, .vtt hoặc dạng 0:05 nội dung).');
      const vi = parseSubs(g('vv')); align(en, vi);
      S.lessons.push({ id: 'u' + uid(), title: clean(g('vt')) || 'Bài của tôi', vid, lines: en.slice(0, 400) }); save(); S.vform = false; render(); toast('Đã lưu bài học.'); break;
    }
    case 'vdel': S.lessons = S.lessons.filter(x => x.id !== d.id); save(); render(); break;
    case 'vopen': { const l = lessons().find(x => x.id === d.id); if (!l) return; leave(); Pl = { lesson: l, rate: 1, loop: false, i: -1, stopAt: null }; render(); break; }
    case 'vback': leave(); render(); break;
    case 'vtoggle': document.getElementById('vbox').classList.toggle(d.k); break;
    case 'vrate': Pl.rate = Pl.rate === 1 ? 0.75 : 1; $('#vrt').textContent = Pl.rate + 'x'; if (Pl.yt && Pl.yt.setPlaybackRate) Pl.yt.setPlaybackRate(Pl.rate); break;
    case 'vloop': Pl.loop = !Pl.loop; $('#vlp').textContent = Pl.loop ? 'bật' : 'tắt'; break;
    case 'vplay': playLine(i); break;
    case 'vshadow': {
      const l = Pl.lesson.lines[i], out = $('#vr' + i); out.textContent = SR ? 'Đang nghe…' : 'Trình duyệt chưa hỗ trợ nhận diện giọng nói (dùng Chrome, Edge hoặc Safari).'; if (!SR) return;
      const a = await hear(); if (!a) { out.textContent = 'Không nghe rõ, hãy thử lại.'; return; }
      const sc = Math.max(...a.map(x => score(x, l.en))); out.innerHTML = `Bạn nói: <b>${esc(a[0])}</b> · <b style="color:var(--${sc >= 70 ? 'ok' : 'bad'})">${sc}%</b>`; break;
    }
    case 'vdict': {
      const box = $('#vd' + i); if (box.innerHTML) { box.innerHTML = ''; return; }
      box.innerHTML = `<div class="row"><input type="text" id="vdi${i}" placeholder="Nghe rồi gõ lại câu này" autocomplete="off" spellcheck="false"><button class="btn" data-act="vcheck" data-i="${i}">Kiểm tra</button></div><div id="vdo${i}"></div>`;
      playLine(i); $('#vdi' + i).onkeydown = ev => { if (ev.key === 'Enter') checkDict(i); }; $('#vdi' + i).focus(); break;
    }
    case 'vcheck': checkDict(i); break;
    case 'vword': { const row = b.closest('.vl'); Pl.ctx = row ? Pl.lesson.lines[+row.id.slice(2)].en : ''; vlook(d.w); break; }
    case 'vadd': {
      const vi = clean($('#vvi').value); if (!vi) return toast('Hãy nhập nghĩa tiếng Việt.');
      const en = d.en, w = S.words.find(x => x.en.toLowerCase() === en.toLowerCase());
      if (w) toast('Từ này đã có trong danh sách của bạn.'); else { S.words.push({ id: uid(), en, vi, ex: (Pl.ctx || '').slice(0, 200), st: 'new', sk: 0, wr: 0, set: 'Video: ' + Pl.lesson.title.slice(0, 60) }); save(); hdr(); toast('Đã thêm vào học, kèm câu trong bài làm ví dụ.'); }
      break;
    }
    case 'vrole': role(d.me); break;
    case 'vskip': if (Pl) Pl.skip = true; break;
    case 'vstop': if (Pl) { Pl.roleRun++; try { speechSynthesis.cancel(); } catch (x) {} $('#vrole').textContent = 'Đã dừng.'; } break;
  }
});
const st = document.createElement('style');
st.textContent = '.vl{border-bottom:1px solid var(--line);padding:.7rem .4rem}.vl.cur{background:color-mix(in srgb,var(--g) 14%,transparent);border-radius:8px}#vbox.hide-vi .vv{display:none}#vbox.hide-en .vt{filter:blur(7px)}.vl .row{margin-bottom:.3rem}';
document.head.append(st);
})();
