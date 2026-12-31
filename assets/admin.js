(function () {
  'use strict';
  const KEY = 'jungpain.admin.v1', STATS = 'jungpain.stats.v1', SESSION = 'jungpain.admin.session', ROLE = 'jungpain.admin.role', REAL = 'jungpain.admin.real', STAFF = 'jungpain.staff';
  const BASE = document.querySelector('script[src*="/assets/admin.js"]').getAttribute('src').split('/assets/admin.js')[0];
  const SITE = location.origin + BASE;
  const SEED = JSON.parse(document.getElementById('seed').textContent), ASK = SEED.askForm;
  const OPS = window.JP || null;
  if (OPS) OPS.state.hours0 = Object.fromEntries(SEED.hourRows.map((r) => [r.key, r.v]));
  const app = document.getElementById('app');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const DRAFTS = [
    { id: 'd1', q: '대상포진이 나은 뒤에도 신경통이 남으면 진료하나요?', a: '대상포진이 나은 뒤 남은 신경통도 진찰합니다. 아픈 자리와 기간을 진찰한 뒤 상태에 따라 신경차단술 같은 치료를 정합니다. 나아지는 정도는 사람마다 다를 수 있습니다.', basis: '진료안내의 진료 질환 목록(원장님 확인 12월 23일)' },
    { id: 'd2', q: '오십견 주사는 몇 번 맞나요?', a: '오십견은 초음파로 어깨를 보고 주사합니다. 대부분 한 번에 좋아지고 부작용 없는 주사입니다.', basis: '어깨 통증 쪽 · 쓸 수 없는 말이 걸리는 예시', fix: '오십견은 초음파로 어깨를 보고 주사합니다. 횟수는 진찰 후 상태에 따라 정하며, 드물게 부작용이 있을 수 있습니다.' },
    { id: 'd3', q: '손목을 삐었는데 깁스도 하나요?', a: '손목이나 발목을 삐면 엑스레이와 초음파로 뼈와 인대를 먼저 확인합니다. 깁스가 필요한지는 진찰 후 알려 드립니다.', basis: '공개 정보 · 진료 여부 원장님 확인 전', unconfirmed: '깁스를', confirm: '깁스 치료를 합니다(원장님 확인)' },
  ];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clean = (s, max) => String(s || '').replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 300);
  const plain = (h) => { const e = document.createElement('div'); e.innerHTML = safeHtml(h || '').replace(/<br[^>]*>/g, ' '); return e.textContent.replace(/\s+/g, ' ').trim(); };
  const kstDay = (t) => new Date((t || Date.now()) + 9 * 3600e3).toISOString().slice(0, 10);
  const fmt = (t) => { const d = new Date(new Date(t).getTime() + 9 * 3600e3).toISOString(); return d.slice(0, 10).replace(/-/g, '.') + ' ' + d.slice(11, 16); };
  const J = JSON.stringify;
  const copy = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  const role = () => (OPS && OPS.role() === 'editor' ? 'editor' : sessionStorage.getItem(ROLE) || 'admin');
  const roleName = () => (role() === 'editor' ? '편집자' : '관리자');
  const isReal = () => !!OPS || sessionStorage.getItem(REAL) === '1';
  const ex = () => (isReal() ? '' : ' <span class="ex">예시</span>');
  const MIS = '<span class="mis">미측정</span>';
  const num = (v) => (v == null ? MIS : Number(v).toLocaleString());
  function load() {
    if (OPS) return OPS.get();
    let d; try { d = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { d = {}; }
    return migrate(d);
  }
  function migrate(d) {
    if (d.v === 2) return d;
    if (d.closure && d.closure.text) d.popups = [{ id: 'p0', kind: 'strip', title: '휴진 안내', text: d.closure.text, from: d.closure.from, to: d.closure.to, on: d.closure.on }].concat(d.popups || []);
    delete d.closure;
    (d.inquiries || []).forEach((q) => {
      q.status = { '새 문의': '신규', '취소': '완료' }[q.status] || q.status;
      if (!q.memos) { q.memos = q.memo ? [{ t: q.t, by: '관리자', text: q.memo }] : []; delete q.memo; }
    });
    (d.posts || []).forEach((p) => { if (p.status === 'published') { p.status = 'pub'; p.pub = p.pub || { q: p.q, a: p.a, at: p.approvedAt }; } else if (p.status === 'rejected') p.status = 'hold'; });
    d.v = 2; return d;
  }
  function save(d) {
    if (OPS) { fresh = true; setTimeout(() => { fresh = false; }); return OPS.save(d); }
    d.v = 2; if (d.log && d.log.length > 300) d.log.length = 300;
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { toast('저장하지 못했습니다. 저장할 자리가 모자라니 첫 화면의 사진 보관함에서 안 쓰는 사진을 지워 주세요.'); return false; }
  }
  function addLog(d, o) { d.log = d.log || []; d.log.unshift(Object.assign({ t: new Date().toISOString(), by: roleName() }, o)); }
  const words = (v) => (v == null ? [] : typeof v === 'string' ? [v] : typeof v === 'object' ? Object.values(v).flatMap(words) : []);
  const shown = (field, v) => (field === 'links' ? [] : words(field === 'posts' ? (v || []).map((p) => p.pub) : v));
  const first = (field, key) => (field === 'texts' ? SEED.texts0[key] : field === 'lists' ? SEED.lists0[key] : undefined);
  function putAll(list, free) {
    if (!free && list.some((x) => blocked(shown(x[1], x[3]).join(' | ')))) return false;
    const d = load(); let n = 0;
    list.forEach(([what, field, key, v]) => {
      if (v != null && J(v) === J(first(field, key))) v = null;
      const box = key == null ? d : (d[field] = d[field] || {}), k = key == null ? field : key, before = copy(box[k]);
      if (J(before) === J(v == null ? null : v)) return;
      if (v == null) delete box[k]; else box[k] = v;
      addLog(d, field === 'notify' ? { what } : { what, field, key, before, after: copy(v) }); n++;
    });
    return n && (save(d) ? n : false);
  }
  const put = (what, field, key, value, free) => putAll([[what, field, key, value]], free);
  function say(r, msg) { if (r === false) return false; dirty = false; toast(r ? msg || '저장했습니다' : '바뀐 곳이 없습니다'); return true; }
  let dirty = false;
  const held = { inquiries: () => !!inquiriesView.draft, guide: () => Object.keys(guideView.edits || {}).length > 0 || !!(guideView.paste && guideView.text), links: () => !!linksView.typed };
  const drop = () => { dirty = false; guideView.edits = {}; guideView.text = ''; inquiriesView.draft = null; linksView.typed = ''; };
  function leave(fn) { if (!dirty) { fn(); return; } confirmBox('저장하지 않은 글이 있습니다.\n이대로 나가면 사라집니다. 나갈까요?', () => { drop(); fn(); }); }
  let fresh = false;
  const WHY = { fail: '아직 저장하지 못했습니다. 인터넷이 이어지면 저절로 다시 보내니 이 창을 닫지 말아 주세요.', login: '로그인이 풀렸습니다. 다시 들어오시면 이어서 저장합니다.', big: '글이 너무 길어 저장하지 못했습니다. 줄여서 다시 저장해 주세요.', role: '이 계정으로는 저장할 수 없습니다.', gone: '다른 곳에서 이미 지운 신청입니다. 목록을 새로 불러왔습니다.' };
  WHY.value = WHY.key = '저장하지 못했습니다. 그로스AX 담당자에게 알려 주세요.';
  WHY.conflict = '다른 창에서 먼저 저장한 내용이 있어, 방금 적으신 것은 저장하지 못했습니다. 지금 화면을 보고 다시 적어 주세요.';
  const SAID = ['conflict', 'big', 'value', 'key', 'role', 'gone'];
  const when = (msg, l) => (!/^(저장했습니다|되돌렸습니다)$/.test(msg) ? msg : l.some(OPS.isBuild) ? msg + '. 담당자가 확인한 뒤 홈페이지에 반영합니다.' : l.some(OPS.isLive) ? msg + '. 홈페이지에 바로 보입니다(늦어도 30초).' : msg);
  function show(t, stay) {
    const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t);
    if (stay) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '닫기'; b.onclick = () => { el.hidden = true; }; el.append(b); } else toast.t = setTimeout(() => { el.hidden = true; }, Math.max(2600, t.length * 95));
  }
  function toast(msg) {
    if (!fresh) { show(msg); return; }
    const l = OPS.last(); fresh = false; show('저장하는 중입니다'); OPS.saved().then((why) => { if (!SAID.includes(why)) show(why ? WHY[why] || WHY.fail : when(msg, l), why === 'login'); });
  }
  function confirmBox(msg, yes) {
    const box = $('#confirm'); $('p', box).textContent = msg; box.hidden = false; $('[data-yes]', box).focus();
    $('[data-yes]', box).onclick = () => { box.hidden = true; yes(); };
    $('[data-no]', box).onclick = () => { box.hidden = true; };
    box.onkeydown = (e) => { if (e.key === 'Escape') box.hidden = true; };
  }
  function check(text) {
    const hits = window.JP_RULES(text), pii = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
    return { hits, pii, ok: !hits.length && !pii };
  }
  function blocked(text) {
    const h = window.JP_RULES(text); if (!h.length) return false;
    toast('저장하지 않았습니다. 의료광고에 쓸 수 없는 말: ' + h.map((x) => '‘' + x.word + '’').join(', ') + (h.length === 1 ? ' — ' + h[0].alt : '')); return true;
  }
  const sha256 = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then((b) => Array.from(new Uint8Array(b), (x) => ('0' + x.toString(16)).slice(-2)).join(''));
  const pageName = (u) => (SEED.pageNames.concat(SEED.intlNames).find((p) => p[0] === u) || [u, '홈페이지'])[1];
  const pageOpts = (cur) => SEED.pageNames.map((p) => '<option value="' + p[0] + '"' + (p[0] === cur ? ' selected' : '') + '>' + esc(p[1]) + '</option>').join('');
  const pv = (u) => (OPS ? u.replace(/(#.*)?$/, '?pv=1$1') : u);
  const known = (u) => SEED.pageNames.concat(SEED.intlNames).some((p) => p[0] === u);
  const siteA = (u, t) => (OPS && !t && !known(u) ? esc(u) : '<a href="' + BASE + pv(u) + '" target="_blank" rel="' + (OPS ? 'opener' : 'noopener') + '">' + (t || esc(pageName(u))) + '</a>');
  function nameCells() { $$('.a-table').filter((t) => !t.closest('.a-mon')).forEach((t) => { const H = $$('thead th', t).map((h) => h.textContent); t.classList.add('a-cards'); $$('tbody tr', t).forEach((r) => { if (!$('[colspan]', r)) Array.from(r.children).forEach((c, i) => { c.dataset.th = H[i] || ''; }); }); }); }
  const table = (heads, rows, cls) => '<div class="a-tablewrap"><table class="a-table' + (cls ? ' ' + cls : '') + '"><thead><tr>' + heads.map((h) => (Array.isArray(h) ? '<th class="' + h[1] + '">' + h[0] + '</th>' : '<th>' + h + '</th>')).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  const empty = (n, t) => '<tr><td colspan="' + n + '" class="a-empty">' + t + '</td></tr>';
  const card = (title, body, cls) => '<section class="a-card' + (cls ? ' ' + cls : '') + '">' + (title ? '<h2>' + title + '</h2>' : '') + body + '</section>';
  const btn = (t, attr, line) => '<button type="button" class="a-btn' + (line ? ' a-btn--line' : '') + '" ' + (attr || '') + '>' + t + '</button>';
  const tabs = (list, cur, name) => '<div class="a-tabs" role="tablist">' + list.map((x) => '<button type="button" role="tab" data-' + name + '="' + x[0] + '" aria-selected="' + (x[0] === cur) + '">' + x[1] + (x[2] != null ? ' <b>' + x[2] + '</b>' : '') + '</button>').join('') + '</div>';
  const pager = { at: {} };
  function paged(key, list) { const max = Math.max(1, Math.ceil(list.length / 20)); const p = Math.min(pager.at[key] || 1, max); pager.at[key] = p; return { rows: list.slice((p - 1) * 20, p * 20), off: (p - 1) * 20, html: max > 1 ? '<p class="a-pager">' + Array.from({ length: max }, (_, i) => '<button type="button" data-page="' + (i + 1) + '"' + (i + 1 === p ? ' aria-current="page"' : '') + '>' + (i + 1) + '</button>').join('') + '</p>' : '' }; }
  function bindPager(key) { $$('[data-page]').forEach((b) => { b.onclick = () => { pager.at[key] = +b.dataset.page; render(); }; }); }
  function safeHtml(s) {
    const h = esc(s).replace(/&lt;(\/?)(strong|b)&gt;/g, '<$1strong>').replace(/&lt;br( class=&quot;pc&quot;)?\s*\/?&gt;/g, (m, pc) => (pc ? '<br class="pc">' : '<br>'));
    const o = (h.match(/&lt;span class=&quot;para&quot;&gt;/g) || []).length, c = (h.match(/&lt;\/span&gt;/g) || []).length;
    return o && o === c ? h.replace(/&lt;span class=&quot;para&quot;&gt;/g, '<span class="para">').replace(/&lt;\/span&gt;/g, '</span>') : h.replace(/&lt;\/?span.*?&gt;/g, '');
  }
  function richVal(el) {
    const c = el.cloneNode(true);
    (function walk(n) {
      Array.from(n.childNodes).forEach((x) => {
        if (x.nodeType === 3) return; if (x.nodeType !== 1) { x.remove(); return; }
        walk(x);
        const t = x.tagName, cls = t === 'BR' && x.className === 'pc' ? 'pc' : t === 'SPAN' && x.classList.contains('para') ? 'para' : '';
        if (t === 'BR' || t === 'STRONG' || t === 'B' || cls) { Array.from(x.attributes).forEach((a) => x.removeAttribute(a.name)); if (cls) x.className = cls; return; }
        if ((t === 'DIV' || t === 'P') && x.previousSibling) x.parentNode.insertBefore(document.createElement('br'), x);
        while (x.firstChild) x.parentNode.insertBefore(x.firstChild, x);
        x.remove();
      });
    })(c);
    return c.innerHTML.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  }
  const rich = (k, html, label) => '<div class="a-field"><span>' + label + '</span><div class="a-rich" contenteditable="true" spellcheck="false" role="textbox" aria-label="' + esc(plain(label)) + '" data-k="' + k + '">' + safeHtml(html) + '</div></div>';
  const textOf = (d, k) => (d.texts && d.texts[k] != null ? d.texts[k] : SEED.texts0[k] || '');
  function richList(root) {
    const ch = $$('.a-rich[data-k]', root).filter((e) => richVal(e) !== e.dataset.was), no = ch.find((e) => !e.textContent.trim());
    if (no) { toast('‘' + no.getAttribute('aria-label') + '’ 칸은 비울 수 없습니다.'); no.focus(); return false; }
    return ch.map((e) => ['문구 수정 · ' + (SEED.editLabels[e.dataset.k] || ''), 'texts', e.dataset.k, richVal(e)]);
  }
  const markRich = () => $$('.a-rich').forEach((e) => { e.dataset.was = richVal(e); });
  function loginView() {
    app.innerHTML = '<div class="login"><p class="login__k">ADMIN</p><h1>정마취통증의학과의원</h1>' +
      (OPS && OPS.state.at ? '<p class="a-why">로그인이 풀려 다시 확인합니다.' + (OPS.busy() ? '<br>저장하지 못한 내용은 들어오시면 이어서 저장합니다.' : '') + '</p>' : '') +
      '<form id="lf"><label>아이디<input name="id" autocomplete="username" required></label>' +
      '<label>비밀번호<input name="pw" type="password" autocomplete="current-password" required></label>' +
      '<button class="a-btn" type="submit">들어가기</button><p class="a-err" role="alert"></p></form>' +
      (OPS ? (OPS.help ? '<p class="a-note">들어가지 못하시면 그로스AX 담당자 <a href="tel:' + esc(OPS.help.replace(/\D/g, '')) + '">' + esc(OPS.help) + '</a></p>' : '') : '<p class="a-note">시안입니다. 바꾼 내용은 이 브라우저에만 저장되고, 같은 브라우저로 연 홈페이지에 바로 보입니다.</p>') + '</div>';
    $('#lf').addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.target;
      if (OPS) { opsLogin(f); return; }
      sha256(f.id.value.trim() + ':' + f.pw.value).then((h) => {
        if (h === SEED.auth) { sessionStorage.setItem(SESSION, '1'); if (localStorage.getItem(STAFF) == null) localStorage.setItem(STAFF, '1'); render(); } else $('.a-err', f).textContent = '아이디 또는 비밀번호가 맞지 않습니다.';
      });
    });
  }
  function opsLogin(f) {
    const err = $('.a-err', f), b = $('button', f), id = f.id.value.trim(), other = OPS.state.at && OPS.state.who !== id;
    err.textContent = ''; b.disabled = true;
    OPS.login(id, f.pw.value).then((r) => {
      b.disabled = false; f.pw.value = '';
      if (!r.ok) { err.textContent = { wrong: '아이디 또는 비밀번호가 맞지 않습니다.', locked: '비밀번호를 여러 번 틀려 15분 동안 막아 두었습니다. 15분 뒤에 다시 들어와 주세요.', closed: '지금은 운영을 멈춘 홈페이지입니다. 그로스AX 담당자에게 알려 주세요.' }[r.err] || '지금 들어갈 수 없습니다. 그로스AX 담당자에게 알려 주세요.'; return; }
      if (localStorage.getItem(STAFF) == null) localStorage.setItem(STAFF, '1');
      sessionStorage.removeItem(ROLE);
      if (OPS.state.at && !other && OPS.busy()) { OPS.again(); render(); return; }
      OPS.reset(); render();
    }, () => { b.disabled = false; err.textContent = '서버에 닿지 않습니다. 인터넷 연결을 확인해 주세요.'; });
  }
  const MENU = [
    ['', [['dash', '대시보드']]],
    ['고객', ASK ? [['inquiries', '상담 신청'], ['notify', '알림 설정']] : []],
    ['콘텐츠', [['guide', '건강가이드'], ['bio', '원장 약력']]],
    ['분석', [['monitor', '검색·유입'], ['links', '홍보 링크']]],
    ['홈페이지 설정', [['care', '진료 페이지'], ['hero', '첫 화면'], ['popup', '팝업'], ['nonpay', '비급여'], ['hours', '진료시간'], ['footer', '푸터'], ['growthax', '외부 연동(그로스AX)'], ['edit', '문구 수정'], ['log', '변경 기록']]],
  ];
  const EDITOR = ['guide'];
  const ALIAS = { inbox: 'inquiries', stats: 'monitor', drafts: 'guide', closure: 'popup' };
  const newCount = (d) => (ASK ? d.inquiries || [] : []).filter((q) => q.status === '신규').length;
  const allPosts = (d) => (OPS ? [] : DRAFTS).map((x) => Object.assign({}, x, (d.posts || []).find((p) => p.id === x.id))).concat((d.posts || []).filter((p) => p.own));
  const waiting = (d) => allPosts(d).filter((p) => p.status !== 'pub' && p.status !== 'hold');
  function shell(view, title, lead, inner) {
    const d = load(), badge = { inquiries: newCount(d), guide: waiting(d).length }, ed = role() === 'editor';
    if (OPS) lead += ['hours', 'popup'].includes(view) ? ' 저장하면 홈페이지에 바로 보입니다(늦어도 30초).' + (view === 'hours' ? ' 검색 결과에 나오는 설명 글은 담당자가 따로 바꿉니다.' : '') : ['hero', 'care', 'bio', 'guide', 'nonpay', 'footer', 'edit'].includes(view) ? ' 저장한 내용은 담당자가 확인한 뒤 홈페이지에 반영합니다.' : '';
    app.innerHTML = '<div class="a-wrap"><aside class="a-side"><div class="a-brand"><small>ADMIN</small><b>정마취통증의학과의원</b><button type="button" id="menu" aria-expanded="false" aria-controls="nav">메뉴</button></div><nav id="nav">' +
      MENU.map((g) => {
        const items = g[1].filter((m) => !ed || EDITOR.includes(m[0]));
        return items.length ? (g[0] ? '<p>' + g[0] + '</p>' : '') + items.map((m) => '<a href="#' + m[0] + '"' + (m[0] === view ? ' aria-current="page"' : '') + '>' + m[1] + (badge[m[0]] ? '<i>' + badge[m[0]] + '</i>' : '') + '</a>').join('') : '';
      }).join('') +
      '<div class="a-who"><span>' + roleName() + ' 계정' + (OPS && OPS.who() ? '<br>' + esc(OPS.who()) : '') + '</span>' + (OPS && OPS.role() === 'editor' ? '' : '<button type="button" id="role">' + (ed ? '관리자 화면으로' : '편집자 화면 보기') + '</button>') + '<button type="button" id="logout">로그아웃</button></div></nav></aside>' +
      '<div class="a-body"><div class="a-top"><span>' + (ASK ? '개인정보 취급 화면' : '병원 관리 화면') + ' — 외부 공유·캡처 주의</span><a href="' + BASE + '/" target="_blank" rel="noopener">사이트 보기 ↗</a></div>' +
      '<main class="a-main"><h1>' + title + '</h1><p class="a-lead">' + lead + '</p>' + (OPS ? '<div id="opsbar"></div>' : '') + inner + (OPS ? '' : '<p class="a-demo">시안 — 바꾼 내용은 이 브라우저에만 저장됩니다.</p>') + '</main></div></div>';
    const bye = () => { if (OPS) OPS.logout(); sessionStorage.removeItem(SESSION); sessionStorage.removeItem(ROLE); location.hash = ''; keysOff(); loginView(); };
    $('#logout').onclick = () => leave(() => { if (OPS && OPS.busy()) confirmBox('아직 서버에 저장하지 못한 내용이 있습니다.\n지금 나가면 사라집니다. 나갈까요?', bye); else bye(); });
    opsBar();
    if ($('#role')) $('#role').onclick = () => leave(() => { sessionStorage.setItem(ROLE, ed ? 'admin' : 'editor'); go(ed ? 'dash' : 'guide'); });
    $('#menu').onclick = (e) => { const on = $('.a-side').classList.toggle('is-open'); e.target.setAttribute('aria-expanded', on); };
    markRich(); nameCells();
    dirty = held[view] ? held[view]() : false;
  }
  function opsBar() {
    const n = $('.a-side a[href="#inquiries"]'); if (n) { const c = newCount(load()), i = $('i', n); if (i) i.remove(); if (c) n.insertAdjacentHTML('beforeend', '<i>' + c + '</i>'); }
    const el = $('#opsbar'); if (!el) return;
    const P = OPS.pending(), q = OPS.state.request, asked = q && P.every((k) => (q.keys || []).includes(k) && q.at >= OPS.state.rev[k]), now = /^#(hours|popup)/.test(location.hash);
    el.innerHTML = OPS.failed() ? '<div class="a-bar a-bar--bad"><p>아직 서버에 저장하지 못한 내용이 있습니다. 이 창을 닫지 말아 주세요.</p>' + btn('다시 보내기', 'data-again', 1) + '</div>'
      : P.length ? '<div class="a-bar"><p>아직 홈페이지에 나가지 않은 변경: <b>' + OPS.names(P) + '</b><br>' + (now ? '진료시간과 팝업은 저장하면 바로 보입니다. 이 줄과 상관없습니다.' : asked ? '반영을 요청했습니다(' + esc(fmt(q.at)) + '). 그로스AX 담당자가 확인한 뒤 반영합니다.' : '그로스AX 담당자가 확인한 뒤 홈페이지에 반영합니다.') + '</p>' + siteA('/', '미리보기') + (asked || role() === 'editor' ? '' : btn('반영 요청 보내기', 'data-askpub')) + '</div>' : '';
    const a = $('[data-again]', el), b = $('[data-askpub]', el);
    if (a) a.onclick = () => { show('다시 보내는 중입니다'); OPS.again(); OPS.saved().then((why) => { if (why && !SAID.includes(why)) show(WHY[why] || WHY.fail, why === 'login'); }); };
    const heard = (OPS.state.info || {}).alert && OPS.state.info.alert.slack;
    if (b) b.onclick = () => { b.disabled = true; OPS.saved().then((why) => (why ? Promise.reject(new Error(why)) : OPS.ask(''))).then(() => { opsBar(); show(heard ? '반영 요청을 보냈습니다' : '반영 요청을 남겼습니다. 급하시면 그로스AX 담당자에게 전화해 주세요.'); }, (e) => { b.disabled = false; show(WHY[e.message] && e.message !== 'fail' ? WHY[e.message] : '요청을 보내지 못했습니다. 잠시 뒤 다시 해 주세요.'); }); };
  }
  app.addEventListener('input', (e) => { if (e.target.closest('[data-dirty]') && e.target.type !== 'file') dirty = true; });
  app.addEventListener('click', (e) => { if (e.target.closest('[data-dirty]') && e.target.closest('[data-rm],[data-add],[data-up],[data-down],[data-ph],#madd')) dirty = true; });
  window.addEventListener('beforeunload', (e) => { if (dirty || (OPS && OPS.busy())) e.preventDefault(); });
  const SRC = [['naver', '네이버', 0.47], ['google', '구글', 0.16], ['ai', 'AI 답변', 0.06], ['other', '기타(다음·SNS·홍보 링크)', 0.09], ['direct', '직접', 0.22]];
  const srcName = (k) => (SRC.find((x) => x[0] === k) || ['', '모름'])[1];
  const TOP = [['/', 0.30], ['/treatment/', 0.14], ['/treat/nerve-block/', 0.11], ['/hours/', 0.10], ['/location/', 0.09], ['/doctor/', 0.07], ['/treat/vein/', 0.06], ['/faq/', 0.05]];
  const POS = [['휴대폰 아래 줄', 0.46], ['첫 화면', 0.22], ['맨 위 줄', 0.14], ['본문', 0.1], ['바닥글', 0.08]];
  function exampleDays() {
    let seed = 1222; const r = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    return Array.from({ length: 180 }, (_, k) => {
      const i = 179 - k, t = Date.now() - i * 864e5, wd = new Date(t + 9 * 3600e3).getUTCDay();
      const v = Math.round(((wd === 0 ? 12 : wd === 6 ? 26 : 38) + r() * 18) * (1 - i * 0.003));
      const o = { d: kstDay(t), visit: v, view: Math.round(v * (1.6 + r() * 0.5)), tel: Math.round(v * (0.08 + r() * 0.05)), map: Math.round(v * (0.05 + r() * 0.04)), lead: i % 3 === 1 ? 1 : 0, src: {}, page: {}, pos: {} };
      let left = v; SRC.forEach((x, j) => { const n = j === SRC.length - 1 ? left : Math.min(left, Math.round(v * x[2] * (0.8 + r() * 0.4))); o.src[x[0]] = n; left -= n; });
      TOP.forEach((x) => { o.page[x[0]] = Math.round(o.view * x[1] * (0.85 + r() * 0.3)); });
      let tl = o.tel; POS.forEach((x, j) => { const n = j === POS.length - 1 ? tl : Math.min(tl, Math.round(o.tel * x[1])); o.pos[x[0]] = n; tl -= n; });
      return o;
    });
  }
  function realDays() {
    if (OPS) return ((OPS.state.stats || {}).days || []).map((x) => (x.off ? { d: x.d, off: true, lead: x.lead } : Object.assign({ tel: x.call }, x)));
    let s; try { s = JSON.parse(localStorage.getItem(STATS) || '{}'); } catch (e) { s = {}; }
    const first = Object.keys(s).sort()[0], inq = load().inquiries || [];
    const N = Math.min(730, Math.max(90, first ? Math.round((Date.parse(kstDay()) - Date.parse(first)) / 864e5) + 1 : 0));
    return Array.from({ length: N }, (_, k) => {
      const d = kstDay(Date.now() - (N - 1 - k) * 864e5), y = s[d] || {};
      if (!first || d < first) return { d, off: true };
      return { d, visit: y.visit || 0, view: y.view || 0, tel: y.tel || 0, map: y.map || 0, lead: inq.filter((q) => kstDay(new Date(q.t).getTime()) === d).length, src: y.src || {}, page: y.page || {}, pos: y.pos || {} };
    });
  }
  const days = () => (isReal() ? realDays() : exampleDays());
  const sum = (arr, k, sub) => { const on = arr.filter((x) => !x.off || (k === 'lead' && x.lead));
    return on.length ? on.reduce((t, x) => t + (sub ? x[k][sub] || 0 : x[k]), 0) : null; };
  function chg(a, b, u) {
    if (a == null || b == null) return MIS;
    const dl = a - b; u = u || '건';
    if (!dl) return '<span class="mute">같음</span>';
    if (b < 10) return dl > 0 ? '<span class="up">' + dl + u + ' 늘어남</span>' : '<span class="down">' + -dl + u + ' 줄어듦</span>';
    const p = Math.round((dl / b) * 100);
    return p > 0 ? '<span class="up">▲ ' + p + '%</span>' : p < 0 ? '<span class="down">▼ ' + -p + '%</span>' : '<span class="mute">같음</span>';
  }
  const cmpRow = (name, a, b, u) => '<tr><td>' + name + '</td><td class="num">' + num(a) + '</td><td class="num">' + num(b) + '</td><td class="num">' + chg(a, b, u) + '</td></tr>';
  const cmpHead = (t) => [t, ['최근 7일', 'num'], ['그 전 7일', 'num'], ['변화', 'num']];
  const realSwitch = () => (OPS ? '<p class="mute">' + (OPS.state.stats && OPS.state.stats.first ? esc(OPS.state.stats.first.replace(/-/g, '.')) + '부터 센 숫자입니다. 그 전과 못 재는 칸은 미측정입니다.' : '아직 센 방문이 없습니다. 홈페이지를 공개하면 채워집니다.') + '</p>' : '<label class="a-check a-real"><input type="checkbox" id="real"' + (isReal() ? ' checked' : '') + '> 실제 기록만 보기 <span class="mute">' + (isReal() ? '이 브라우저에서 센 것만 보입니다. 못 잰 칸은 미측정입니다.' : '공개 전이라 숫자는 예시입니다.') + '</span></label>');
  const bindReal = () => { if ($('#real')) $('#real').onchange = (e) => { sessionStorage.setItem(REAL, e.target.checked ? '1' : ''); render(); }; };
  const top = (arr, k, n) => { const m = {}; arr.forEach((x) => { if (!x.off) Object.keys(x[k]).forEach((p) => { m[p] = (m[p] || 0) + x[k][p]; }); }); return Object.keys(m).map((p) => [p, m[p]]).sort((a, b) => b[1] - a[1]).slice(0, n || 10); };
  const PERIOD = [['1', '오늘'], ['y', '어제'], ['7', '7일'], ['30', '30일'], ['90', '90일'], ['all', '전체']];
  function dashView() {
    const d = load(), per = dashView.per || '7', D = days();
    const pick = per === '1' ? D.slice(-1) : per === 'y' ? D.slice(-2, -1) : per === 'all' ? D : D.slice(-per);
    const todo = (ASK ? [['상담 연락 대기', newCount(d), 'inquiries', '새로 들어와 아직 전화하지 않은 신청']] : []).concat([['글 승인 대기', waiting(d).length, 'guide', '원장님이 읽고 승인하면 실리는 글', waiting(d).length && waiting(d).every((p) => !p.own) ? ' <span class="ex">예시</span>' : ''], ['검수 대기', SEED.asks.length, 'asks', '홈페이지에 빨간 표시가 남은 곳']]);
    const pos = top(D.slice(-7), 'pos', 6), posMax = pos.length ? pos[0][1] : 1;
    shell('dash', '대시보드', '오늘 하실 일과 홈페이지 이용 현황입니다.',
      card('처리할 일', '<div class="a-todo' + (ASK ? '' : ' a-todo--2') + '">' + todo.map((t) => '<div><span>' + t[0] + (t[4] || '') + '</span><b>' + t[1] + '<small>건</small></b><p>' + t[3] + '</p><a href="#' + t[2] + '">전체 보기</a></div>').join('') + '</div>') +
      card('이용 현황' + ex(), realSwitch() + tabs(PERIOD, per, 'per') + '<div class="a-kpi' + (ASK ? ' a-kpi--5' : '') + '">' + [['방문', 'visit'], ['본 쪽 수', 'view'], ['전화 누름', 'tel'], ['길찾기 누름', 'map']].concat(ASK ? [['상담 신청', 'lead']] : []).map((x) => '<div><span>' + x[0] + '</span><b>' + num(sum(pick, x[1])) + '</b></div>').join('') + '</div>') +
      card('전화 단추를 누른 자리 <span class="mute">최근 7일</span>' + ex(), pos.length ? '<div class="a-bars">' + pos.map((x) => '<div><span>' + esc(x[0]) + '</span><i style="width:' + Math.max(2, (x[1] / posMax) * 100).toFixed(0) + '%"></i><b>' + x[1] + '</b></div>').join('') + '</div>' : '<p class="mute">아직 누른 기록이 없습니다.</p>') +
      card('홈페이지 고치기', '<div class="a-quick">' + [['care', '진료 페이지'], ['hero', '첫 화면'], ['popup', '팝업'], ['nonpay', '비급여'], ['hours', '진료시간'], ['footer', '푸터']].map((x) => '<a href="#' + x[0] + '">' + x[1] + '</a>').join('') + '</div>'));
    bindReal(); $$('[data-per]').forEach((b) => { b.onclick = () => { dashView.per = b.dataset.per; dashView(); }; });
  }
  function asksView() {
    shell('dash', '검수 대기', '홈페이지에 빨간색으로 표시해 둔 ' + SEED.asks.length + '가지입니다. 원장님이 알려 주시면 확인한 내용으로 바꾸고 표시를 지웁니다.',
      table(['번호', '알려 주실 것', '있는 쪽'], SEED.asks.map((a, i) => '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(a[0]) + '</td><td class="nowrap">' + (a[1].length ? siteA(a[1][0]) + (a[1].length > 1 ? ' <span class="mute">외 ' + (a[1].length - 1) + '쪽</span>' : '') : '') + '</td></tr>').join('') || empty(3, '남은 것이 없습니다.')) + '<p><a href="#dash">대시보드로</a></p>');
  }
  const ST = ['신규', '연락함', '완료', '스팸'];
  const EXQ = [
    { id: 'ex1', t: '2026-12-14T01:12:00Z', name: '김○○', phone: '010-****-1234', msg: '허리가 아파서 주사 치료 받고 싶은데 예약해야 하나요?', page: '/treat/nerve-block/', src: 'naver', status: '연락함', memos: [{ t: '2026-12-14T02:00:00Z', by: '관리자', text: '통화함, 다음 날 오전 방문' }], example: true },
    { id: 'ex2', t: '2026-12-13T07:40:00Z', name: '이○○', phone: '010-****-5678', msg: '어깨 체외충격파 비용이 궁금합니다.', page: '/treat/shockwave/', src: 'ai', status: '완료', memos: [], example: true },
  ];
  const maskName = (n) => String(n || '').slice(0, 1) + '○○';
  function inquiriesView() {
    const d = load(), real = d.inquiries || [], src = real.length || OPS ? real : EXQ, tab = inquiriesView.tab || '전체';
    const cnt = (s) => real.filter((q) => s === '전체' || q.status === s).length;
    const list = src.filter((q) => tab === '전체' || q.status === tab), pg = paged('inq', list);
    const lk = (c) => ((d.links || []).find((l) => l.code === c) || {}).name;
    const rows = pg.rows.map((q) => {
      const dis = q.example ? ' disabled' : '', open = inquiriesView.open === q.id;
      return '<tr data-id="' + esc(q.id) + '"><td><input type="checkbox" data-pick aria-label="고르기"' + dis + '></td><td class="nowrap">' + esc(fmt(q.t)) + '</td><td>' + esc(q.name) + (q.example ? ' <span class="ex">예시</span>' : q.test ? ' <span class="ex">시험</span>' : '') + '<br><span class="mute nowrap">' + esc(q.phone) + '</span></td><td>' + esc(pageName(q.page || '/hours/')) + '</td><td>' + esc(srcName(q.src)) + (q.link && lk(q.link) ? '<br><span class="mute">' + esc(lk(q.link)) + '</span>' : '') + '</td><td class="msg">' + esc(q.msg) + (q.health ? '<br><span class="mute">건강 정보 동의함</span>' : '') + '<br><button type="button" class="a-link" data-memo>메모 ' + (q.memos || []).length + '건</button></td>' +
        '<td><select data-st aria-label="상태"' + dis + '>' + ST.map((s) => '<option' + (s === q.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></td><td><button type="button" class="a-x" data-del' + dis + '>삭제</button></td></tr>' +
        (open ? '<tr class="a-memo"><td colspan="8">' + (q.memos || []).map((m) => '<p><span class="mute">' + esc(fmt(m.t)) + ' ' + esc(m.by) + '</span> ' + esc(m.text) + '</p>').join('') + (q.example ? '' : '<form data-memof data-dirty><input name="m" maxlength="200" value="' + esc(inquiriesView.draft && inquiriesView.draft.id === q.id ? inquiriesView.draft.text : '') + '" placeholder="예: 통화함, 내일 오전 방문" aria-label="메모"><button class="a-btn" type="submit">메모 남기기</button></form>') + '</td></tr>' : '');
    }).join('');
    shell('inquiries', '상담 신청', '홈페이지 ‘문의 남기기’로 들어온 신청입니다. 전화한 뒤 상태를 바꾸고 메모를 남깁니다.' + (OPS && (OPS.state.info || {}).keep ? ' 답변을 마치면 완료로 바꿔 주세요. 보관 기간 ' + OPS.state.info.keep + '일은 그날부터 셉니다.' : ''),
      tabs(['전체'].concat(ST).map((s) => [s, s, cnt(s)]), tab, 'tab') +
      (real.length || OPS ? '' : '<p class="a-note">아직 들어온 신청이 없어 예시 두 건을 보여 드립니다.</p>') +
      table(['', '접수', '신청자', '진료·신청 위치', '유입', '문의 내용', '상태', '삭제'], rows || empty(8, '해당하는 신청이 없습니다.'), 'a-inq') + pg.html +
      '<p class="a-row">' + btn('고른 것 삭제', 'id="delsel"', 1) + btn('엑셀로 받기', 'id="csv"', 1) + siteA('/hours/#ask', '문의 남기기 열기') + '</p>');
    bindPager('inq');
    $$('[data-tab]').forEach((b) => { b.onclick = () => { inquiriesView.tab = b.dataset.tab; pager.at.inq = 1; inquiriesView(); }; });
    const change = (id, what, fn) => { const dd = load(), q = (dd.inquiries || []).find((x) => x.id === id); if (!q) return; const w = inquiriesView.draft && inquiriesView.draft.id === id ? clean(inquiriesView.draft.text, 200) : '';
      fn(q); if (w) (q.memos = q.memos || []).push({ t: new Date().toISOString(), by: (OPS && OPS.who()) || roleName(), text: w });
      addLog(dd, { what: '상담 신청 ' + (what ? what + (w ? ', 메모' : '') : '메모') + ' · ' + maskName(q.name) });
      if (!save(dd)) return; if (w) inquiriesView.draft = null; toast(what && w ? '상태와 메모를 저장했습니다' : '저장했습니다'); };
    const who = (ids) => (load().inquiries || []).filter((q) => ids.includes(q.id)).map((q) => q.name), names = (l) => l.slice(0, 3).join(', ') + (l.length > 3 ? ' 외 ' + (l.length - 3) + '명' : '');
    const del = (ids) => confirmBox('상담 신청 ' + ids.length + '건을 지울까요?\n' + (who(ids).length ? names(who(ids)) + '\n' : '') + '지우면 되돌릴 수 없습니다.', () => { const dd = load(); dd.inquiries = (dd.inquiries || []).filter((q) => !ids.includes(q.id)); if (inquiriesView.draft && ids.includes(inquiriesView.draft.id)) inquiriesView.draft = null; addLog(dd, { what: '상담 신청 ' + ids.length + '건 삭제' }); save(dd); inquiriesView(); });
    $$('tr[data-id]').forEach((tr) => {
      const id = tr.dataset.id;
      $('[data-st]', tr).onchange = (e) => { change(id, '상태를 ' + e.target.value + '(으)로', (q) => { q.status = e.target.value; }); inquiriesView(); };
      $('[data-memo]', tr).onclick = () => leave(() => { inquiriesView.open = inquiriesView.open === id ? '' : id; inquiriesView(); });
      $('[data-del]', tr).onclick = () => del([id]);
    });
    const mf = $('[data-memof]'); if (mf) {
      mf.m.oninput = () => { inquiriesView.draft = mf.m.value.trim() ? { id: inquiriesView.open, text: mf.m.value } : null; };
      mf.onsubmit = (e) => { e.preventDefault(); if (!inquiriesView.draft) return; change(inquiriesView.open, '', () => {}); inquiriesView(); };
    }
    $('#delsel').onclick = () => { const ids = $$('tr[data-id]').filter((tr) => $('[data-pick]', tr).checked).map((tr) => tr.dataset.id); if (ids.length) del(ids); else toast('지울 신청을 먼저 골라 주세요.'); };
    $('#csv').onclick = () => {
      const lines = [['접수', '이름', '연락처', '신청 위치', '유입', '내용', '상태', '메모']].concat(list.map((q) => [fmt(q.t), q.name, q.phone, pageName(q.page || '/hours/'), srcName(q.src), q.msg, q.status, (q.memos || []).map((m) => m.text).join(' / ')]));
      const csv = '\ufeff' + lines.map((r) => r.map((c) => '"' + String(c).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"').join(',')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '상담신청.csv'; a.click();
    };
  }
  const CH = [['talk', '카카오 알림톡'], ['sms', '문자'], ['mail', '메일']];
  const maskTo = (t) => (t.indexOf('@') > 0 ? t.slice(0, 2) + '***' + t.slice(t.indexOf('@')) : t.replace(/^(\d{3})-?\d{3,4}-?(\d{4})$/, '$1-****-$2'));
  function notifyOps() {
    const a = OPS.state.info || {}, on = a.alert && a.alert.slack;
    shell('notify', '알림 설정', '상담 신청이 들어오면 누구에게 어떻게 알리는지 보여 드립니다.',
      '<div class="a-bar"><p><b>새 신청이 와도 아직 병원에 알림이 가지 않습니다.</b><br>진료 시작 전과 점심 뒤에 <a href="#inquiries">상담 신청</a>을 열어 봐 주세요.</p></div>' +
      card('병원에 알림', table(['방법', '상태', '내용'], ['카카오 알림톡', '문자'].map((x) => '<tr><td>' + x + '</td><td><span class="bad">아직</span></td><td>보내는 곳과 받는 번호를 정한 뒤 붙입니다.</td></tr>').join(''))) +
      card('그로스AX 담당자에게 알림', table(['방법', '상태', '내용'], '<tr><td>사내 메신저</td><td>' + (on ? '<span class="ok">켜짐</span>' : '<span class="bad">아직</span>') + '</td><td>새 신청이 왔다는 것만 보냅니다. 신청하신 분의 이름·연락처·문의 내용은 싣지 않습니다.</td></tr>')) +
      card('신청자 접수 안내', '<p>홈페이지 화면에서 ‘문의를 받았습니다. 진료시간에 전화드립니다.’라고 알립니다. 알림톡이나 문자는 아직 보내지 않습니다.</p>') +
      card('보관 기간', '<p>' + (a.keep ? '상태를 완료나 스팸으로 바꾼 날부터 ' + a.keep + '일이 지나면 저절로 지웁니다.' : '아직 정하지 않아 저절로 지우지 않습니다. 병원에서 정해 주시면 그로스AX 담당자가 넣습니다.') + '</p>'));
  }
  function notifyView() {
    if (OPS) { notifyOps(); return; }
    const d = load(), n = Object.assign({ staff: { on: true, ch: ['talk'], phone: '', mail: '' }, guest: { on: true, ch: ['talk'], text: '정마취통증의학과의원입니다. 문의를 받았습니다. 진료시간에 전화드리겠습니다.' } }, d.notify);
    const chs = (who, list, only) => '<div class="a-chs">' + CH.filter((c) => !only || only.includes(c[0])).map((c) => '<label class="a-check"><input type="checkbox" name="' + who + '_' + c[0] + '"' + (list.includes(c[0]) ? ' checked' : '') + '> ' + c[1] + '</label>').join('') + '</div>';
    const sent = () => { const s = paged('sent', load().sent || []); return table(['때', '종류', '방법', '받는 곳', '결과'], s.rows.map((x) => '<tr><td class="nowrap">' + esc(fmt(x.t)) + '</td><td>' + esc(x.kind) + '</td><td>' + esc(x.ch) + '</td><td>' + esc(x.to) + '</td><td>' + esc(x.res) + '</td></tr>').join('') || empty(5, '아직 기록이 없습니다.')) + s.html; };
    const drawSent = () => { $('#sent').innerHTML = sent(); nameCells(); $$('#sent [data-page]').forEach((b) => { b.onclick = () => { pager.at.sent = +b.dataset.page; drawSent(); }; }); };
    shell('notify', '알림 설정', '상담 신청이 들어오면 담당자에게 알리고, 신청하신 분께 접수 안내를 보냅니다.',
      '<form id="nf" data-dirty>' + card('담당자 알림', '<label class="a-check"><input type="checkbox" name="staff_on"' + (n.staff.on ? ' checked' : '') + '> 신청이 들어오면 알림</label>' + chs('staff', n.staff.ch) + '<div class="a-2"><label class="a-field"><span>휴대폰(알림톡·문자)</span><input name="phone" inputmode="tel" maxlength="13" value="' + esc(n.staff.phone) + '" placeholder="010-0000-0000"></label><label class="a-field"><span>메일</span><input name="mail" type="email" maxlength="60" value="' + esc(n.staff.mail) + '"></label></div><p class="a-row">' + btn('담당자 알림 테스트', 'data-test="staff"', 1) + '</p>') +
      card('신청자 접수 안내', '<label class="a-check"><input type="checkbox" name="guest_on"' + (n.guest.on ? ' checked' : '') + '> 신청하신 분께 안내</label>' + chs('guest', n.guest.ch, ['talk', 'sms']) + '<label class="a-field"><span>안내 글</span><textarea name="text" rows="3" maxlength="200">' + esc(n.guest.text) + '</textarea></label><p class="a-row">' + btn('신청자 안내 테스트', 'data-test="guest"', 1) + '</p>') +
      '<p class="a-row"><button class="a-btn" type="submit">저장</button></p></form>' +
      '<p class="a-note">시안에는 보내는 서버가 없어 실제로 나가지 않습니다. 테스트를 누르면 아래 기록에만 남습니다.</p>' + card('최근 발송 기록', '<div id="sent"></div>'));
    drawSent();
    const f = $('#nf'), read = () => ({ staff: { on: f.staff_on.checked, ch: CH.map((c) => c[0]).filter((c) => f['staff_' + c].checked), phone: clean(f.phone.value, 13), mail: clean(f.mail.value, 60) }, guest: { on: f.guest_on.checked, ch: ['talk', 'sms'].filter((c) => f['guest_' + c].checked), text: clean(f.text.value, 200) } });
    const wrong = (v) => (!v.staff.on ? '' : !v.staff.ch.length ? '담당자 알림 방법을 하나 이상 골라 주세요.' : (v.staff.ch.includes('talk') || v.staff.ch.includes('sms')) && !/^01\d-?\d{3,4}-?\d{4}$/.test(v.staff.phone) ? '알림을 받을 휴대폰 번호를 010-0000-0000 처럼 적어 주세요.' : v.staff.ch.includes('mail') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.staff.mail) ? '알림을 받을 메일 주소를 적어 주세요.' : '');
    f.onsubmit = (e) => { e.preventDefault(); const v = read(), w = wrong(v) || (v.guest.on && (!v.guest.ch.length || !v.guest.text) ? '신청자 안내 방법과 글을 채워 주세요.' : ''); if (w) { toast(w); return; } say(put('알림 설정 저장', 'notify', null, v)); };
    $$('[data-test]').forEach((b) => {
      b.onclick = () => {
        const who = b.dataset.test, all = read(), v = all[who], w = who === 'staff' ? wrong(all) : '';
        if (w) { toast(w); return; }
        if (!v.on || !v.ch.length) { toast('알림을 켜고 방법을 하나 이상 골라 주세요.'); return; }
        const dd = load();
        dd.sent = v.ch.map((c) => ({ t: new Date().toISOString(), kind: (who === 'staff' ? '담당자 알림' : '신청자 안내') + ' 테스트', ch: CH.find((x) => x[0] === c)[1], to: who === 'staff' ? maskTo(c === 'mail' ? v.mail : v.phone) : '신청자 번호', res: '시안이라 보내지 않음' })).concat(dd.sent || []).slice(0, 200);
        if (save(dd)) { drawSent(); toast('기록에 남겼습니다. 시안이라 보내지는 않았습니다.'); }
      };
    });
  }
  const stOf = (p) => ({ pub: '<span class="ok">실림</span>', hold: '<span class="mute">보류</span>', review: '<span class="warn">편집자가 승인 요청</span>' }[p.status] || '<span class="warn">승인 대기</span>');
  function chkHtml(p, conf) {
    const c = check(p.q + ' ' + p.a);
    if (!c.ok) return '<p class="bad">실을 수 없습니다 — ' + c.hits.map((h) => '‘' + esc(h.word) + '’').join(', ') + (c.pii ? (c.hits.length ? ' · ' : '') + '전화번호나 메일로 보이는 글자' : '') + '</p>';
    if (!conf) return '<p class="bad">아직 실을 수 없습니다 — ' + esc(p.unconfirmed) + ' 지금 진료하는지 원장님 확인이 먼저입니다.</p>';
    return '<p class="ok">점검 통과 — 쓸 수 없는 말 없음, 개인정보 없음' + (p.unconfirmed ? ', 진료 여부 원장님 확인함' : '') + '</p>';
  }
  function savePost(p, what) {
    const d = load(), list = copy(d.posts || []) || [], i = list.findIndex((x) => x.id === p.id);
    const o = { id: p.id, q: p.q, a: p.a, status: p.status, confirmed: p.confirmed, pub: p.pub, own: p.own, basis: p.own ? p.basis : undefined };
    if (i < 0) list.push(o); else list[i] = o;
    const r = put(what + ' · ' + p.q, 'posts', null, list); if (r !== false && guideView.edits) delete guideView.edits[p.id];
    return r;
  }
  function guideView(arg) {
    const d = load(), ed = role() === 'editor', posts = allPosts(d), wait = waiting(d);
    if (arg) return faqEdit(arg);
    const edits = guideView.edits = guideView.edits || {};
    posts.concat(wait).forEach((p) => { if (edits[p.id] != null) p.a = edits[p.id]; });
    const out = (p) => !(OPS && OPS.pending().includes('answers') && !(p.pub.t && p.pub.t <= OPS.state.pub.answers));
    const live = SEED.faq.length + posts.filter((p) => p.pub && out(p)).length, soon = posts.filter((p) => p.pub && !out(p)).length;
    const cards = wait.concat(posts.filter((p) => p.status === 'hold')).map((p) => {
      const conf = !p.unconfirmed || p.confirmed, c = check(p.q + ' ' + p.a);
      return '<article class="a-draft" data-dirty data-id="' + esc(p.id) + '"><p class="mute">' + stOf(p) + ' · ' + (p.own ? '글감 붙여넣기' : '미리 만든 예시') + ' · 근거: ' + esc(p.basis || '직접 적음') + '</p><h3>' + esc(p.q) + '</h3><textarea rows="4" maxlength="600" aria-label="답">' + esc(p.a) + '</textarea><div data-chk>' + chkHtml(p, conf) + '</div>' +
        (p.fix && !c.ok ? btn('추천 문장으로 바꾸기', 'data-fix', 1) : '') +
        (p.unconfirmed ? '<label class="a-check"><input type="checkbox" data-conf' + (p.confirmed ? ' checked' : '') + (ed ? ' disabled' : '') + '> ' + esc(p.confirm) + '</label>' : '') +
        '<p class="a-row">' + (ed ? btn('고친 글 저장하고 승인 요청', 'data-ask') : btn('승인하고 싣기', 'data-ok' + (c.ok && conf ? '' : ' disabled')) + btn('고친 글 저장', 'data-keep', 1) + btn(p.status === 'hold' ? '다시 승인 대기로' : '보류', 'data-hold', 1)) + (p.own ? btn('지우기', 'data-rm', 1) : '') + '</p></article>';
    }).join('');
    const rows = SEED.faq.map((f) => '<tr><td>' + esc(f.q) + '</td><td>' + siteA(f.url) + '</td><td>' + (d.texts && d.texts[f.key] != null ? '고침' : '처음 글') + '</td><td>' + (ed ? '' : '<a class="a-x" href="#guide/' + f.key + '">고치기</a>') + '</td></tr>')
      .concat(posts.filter((p) => p.pub).map((p) => '<tr data-id="' + esc(p.id) + '"><td>' + esc(p.pub.q) + '</td><td>' + siteA('/faq/') + '</td><td>승인 ' + esc((p.pub.at || '').slice(0, 10)) + (out(p) ? '' : '<br><span class="warn">홈페이지 반영 전</span>') + '</td><td>' + (ed ? '' : btn('내리기', 'data-down', 1)) + '</td></tr>')).join('');
    shell('guide', '건강가이드', '환자분들이 묻는 질문과 답입니다. 새로 쓴 글은 늘 승인 대기로 들어오고, 원장님이 승인한 글만 홈페이지에 실립니다.',
      '<p class="a-count"><span>실린 글 <b>' + live + '</b></span>' + (soon ? '<span>반영 기다림 <b>' + soon + '</b></span>' : '') + '<span>승인 대기 <b>' + wait.length + '</b></span>' + btn(guideView.paste ? '닫기' : '글감 붙여넣기', 'id="paste"', 1) + '</p>' +
      (guideView.paste ? '<form id="gf" class="a-card" data-dirty><label class="a-field"><span>첫 줄에 질문, 다음 줄부터 답</span><textarea name="t" rows="6" maxlength="800" placeholder="주사 맞은 날 샤워해도 되나요?&#10;주사 당일에는 맞은 부위에 물이 오래 닿지 않게 해 주세요.">' + esc(guideView.text) + '</textarea></label><p class="a-row"><button class="a-btn" type="submit">승인 대기에 넣기</button></p></form>' : '') +
      '<p class="a-note">의료광고에 쓸 수 없는 말을 모두 걸러 내지는 못합니다. 심의가 필요한 글은 따로 확인해 주세요.</p>' +
      card('승인 대기·보류', cards || '<p class="mute">기다리는 글이 없습니다.</p>', 'a-card--flat') +
      card('실린 질문과 답', table(['질문', '있는 쪽', '상태', '관리'], rows)));
    $('#paste').onclick = () => { guideView.paste = !guideView.paste; guideView(); };
    const gf = $('#gf'); if (gf) gf.t.oninput = () => { guideView.text = gf.t.value; };
    if (gf) gf.onsubmit = (e) => {
      e.preventDefault(); const L = gf.t.value.split('\n').map((x) => clean(x, 600)).filter(Boolean);
      if (L.length < 2) { toast('첫 줄에 질문, 다음 줄에 답을 적어 주세요.'); return; }
      if (check(L.join(' ')).pii) { toast('전화번호나 메일 주소를 빼고 적어 주세요.'); return; }
      if (savePost({ id: 'o' + Date.now(), q: L[0].slice(0, 80), a: L.slice(1).join(' ').slice(0, 600), status: ed ? 'review' : 'wait', own: true, basis: roleName() + '가 붙여넣음' }, '글감 붙여넣기') === false) return;
      guideView.paste = false; guideView.text = ''; guideView(); toast('승인 대기에 넣었습니다');
    };
    $$('[data-down]').forEach((b) => { b.onclick = () => { const p = posts.find((x) => x.id === b.closest('tr').dataset.id); confirmBox(OPS ? '이 글을 내릴까요?\n담당자가 확인한 뒤 홈페이지에서 빠집니다. 급하시면 그로스AX 담당자에게 전화해 주세요.' : '이 글을 홈페이지에서 내릴까요?', () => { p.pub = undefined; p.status = 'hold'; savePost(p, '건강가이드 글 내림'); guideView(); }); }; });
    $$('.a-draft').forEach((el) => {
      const p = posts.find((x) => x.id === el.dataset.id), ta = $('textarea', el), cf = $('[data-conf]', el);
      const on = (s, fn) => { const b = $(s, el); if (b) b.onclick = fn; };
      const conf = () => !p.unconfirmed || (cf && cf.checked);
      const re = () => { p.a = clean(ta.value, 600); $('[data-chk]', el).innerHTML = chkHtml(p, conf()); const b = $('[data-ok]', el); if (b) b.disabled = !(check(p.q + ' ' + p.a).ok && conf()); };
      ta.oninput = () => { re(); edits[p.id] = p.a; };
      if (cf) cf.onchange = () => { p.confirmed = cf.checked; re(); savePost(p, '진료 여부 확인 ' + (cf.checked ? '표시' : '지움')); };
      on('[data-fix]', () => { p.a = p.fix; savePost(p, '추천 문장으로 바꿈'); guideView(); });
      on('[data-keep]', () => { re(); if (say(savePost(p, '초안 고침'))) guideView(); });
      on('[data-hold]', () => { re(); p.status = p.status === 'hold' ? 'wait' : 'hold'; savePost(p, p.status === 'hold' ? '초안 보류' : '승인 대기로'); guideView(); });
      on('[data-ask]', () => { re(); p.status = 'review'; if (savePost(p, '승인 요청') !== false) { guideView(); toast('승인을 요청했습니다'); } });
      on('[data-rm]', () => confirmBox('이 글감을 지울까요?', () => { put('글감 지움 · ' + p.q, 'posts', null, (load().posts || []).filter((x) => x.id !== p.id)); guideView(); }));
      on('[data-ok]', () => { re(); if (!check(p.q + ' ' + p.a).ok || !conf()) return; p.status = 'pub'; p.pub = Object.assign({ q: p.q, a: p.a, at: kstDay() }, OPS && { t: new Date().toISOString() }); if (savePost(p, '글 승인하고 실음') !== false) { guideView(); toast(OPS ? '승인했습니다. 담당자가 확인한 뒤 자주 묻는 질문에 싣습니다.' : '자주 묻는 질문에 실었습니다'); } });
    });
  }
  function faqEdit(key) {
    const f = SEED.faq.find((x) => x.key === key), d = load(); if (!f || role() === 'editor') return go('guide');
    shell('guide', esc(f.q), '이 답은 ' + siteA(f.url) + ' 쪽과 자주 묻는 질문에 같은 글로 보입니다. 굵게는 Ctrl+B 입니다.',
      card('', '<div data-dirty>' + rich(key, textOf(d, key), '답') + '</div>' + '<p class="a-row">' + btn('저장', 'id="sv"') + btn('처음 글로', 'id="rs"', 1) + '<a href="#guide">목록으로</a></p>'));
    $('#sv').onclick = () => { const l = richList(app), r = l && putAll(l); if (l && r !== false) { faqEdit(key); say(r); } };
    $('#rs').onclick = () => confirmBox('처음 글로 되돌릴까요?', () => { put('질문 답 처음 글로 · ' + f.q, 'texts', key, null); faqEdit(key); });
  }
  function bioView() {
    const d = load(), list = d.bio || SEED.bio, G = SEED.bioGroups;
    const line = (t) => '<div class="a-line"><input value="' + esc(t) + '" maxlength="120" aria-label="약력 한 줄"><button type="button" class="a-x" data-rm>빼기</button></div>';
    shell('bio', '원장 약력', '원장 소개 쪽에 네 묶음으로 실립니다. ‘전문의’는 마취통증의학과 전문의에만 씁니다. 학력은 싣지 않습니다.',
      '<form id="bf" data-dirty>' + Object.keys(G).map((g) => '<fieldset class="a-card a-bio" data-g="' + g + '"><legend>' + esc(G[g]) + '</legend>' + list.filter((b) => b.g === g).map((b) => line(b.text)).join('') + btn('줄 더하기', 'data-add', 1) + '</fieldset>').join('') +
      '<p class="a-row"><button class="a-btn" type="submit">저장</button>' + btn('처음 약력으로', 'id="breset"', 1) + '</p></form>' +
      '<p class="a-note">자격이나 학회를 빼면 영어·중국어·일본어 쪽에서도 빠집니다. 새로 더한 줄은 한국어 쪽에만 나옵니다.</p>' + card('원장님이 보내 주신 약력', '<ol class="a-raw">' + SEED.bioRaw.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ol>'));
    $('#bf').onclick = (e) => { if (e.target.matches('[data-add]')) { e.target.insertAdjacentHTML('beforebegin', line('')); e.target.previousElementSibling.firstChild.focus(); } if (e.target.matches('[data-rm]')) e.target.parentElement.remove(); };
    const vals = () => $$('.a-bio').flatMap((fs) => $$('input', fs).map((i) => ({ g: fs.dataset.g, text: clean(i.value, 120) })).filter((b) => b.text)), was = J(vals());
    $('#bf').onsubmit = (e) => {
      e.preventDefault(); const after = vals(), out = Object.keys(G).filter((g) => list.some((b) => b.g === g) && !after.some((b) => b.g === g)).map((g) => G[g]);
      const go1 = () => { const r = J(after) === was ? 0 : put('원장 약력 저장', 'bio', null, after); if (r !== false) { bioView(); say(r); } };
      if (out.length) confirmBox('‘' + out.join('’, ‘') + '’에 남은 줄이 없어 홈페이지에서 이 묶음이 사라집니다.\n저장할까요?', go1); else go1();
    };
    $('#breset').onclick = () => confirmBox('처음 약력으로 되돌릴까요?', () => { put('원장 약력 처음으로', 'bio', null, null); bioView(); });
  }
  const AI_EX = [['ChatGPT', 15, 12, [5, 7], [4, 5], [3, 4]], ['Gemini', 15, 10, [3, 4], [1, 2], [1, 1]], ['Claude', 15, 9, [3, 4], [2, 2], [1, 1]]];
  const STEP = ['검색', '채택', '인용', '추천'];
  const AIQ_EX = [['수유역 근처 통증의학과 추천', 3, ''], ['강북구 신경차단술 하는 곳', 2, '링크는 붙었지만 병원 이름을 권하지 않음'], ['체외충격파 비용', 1, '우리 쪽을 읽었지만 금액이 없어 다른 곳을 인용'], ['오십견 주사 몇 번 맞나요', 1, '답이 짧아 다른 곳을 인용'], ['허리디스크 주사 부작용', 0, '우리 쪽이 검색에 안 잡힘']];
  const INSTEAD_EX = [['네이버 지도·플레이스', 9], ['공공 건강 정보', 6], ['병원 찾기 서비스', 5], ['블로그 글', 4]];
  const KW_EX = [['수유역 통증의학과', 46], ['정마취통증의학과', 38], ['강북구 신경차단술', 17], ['강북구 무릎 주사', 9], ['프롤로테라피 비용', 8]];
  const IDX_EX = [['구글', 28, 25], ['네이버', 24, 20], ['빙', 30, 30]];
  const MTAB = [['', '한눈에'], ['visit', '방문'], ['ai', 'AI 답변'], ['post', '글'], ['link', '점검·연동']];
  function monitorView(tab) {
    tab = MTAB.some((t) => t[0] === tab) ? tab : '';
    const D = days(), cur = D.slice(-7), prev = D.slice(-14, -7), real = isReal(), E = ex();
    const body = { '': () => {
      const V = sum(cur, 'visit'), Vp = sum(prev, 'visit'), se = (a) => (sum(a, 'visit') == null ? null : ['naver', 'google'].reduce((t, k) => t + sum(a, 'src', k), 0));
      const line = V == null ? '아직 센 방문이 없습니다.' : '최근 7일 방문은 ' + V.toLocaleString() + '회' + (Vp ? '로 지난주보다 ' + (V === Vp ? '같습니다.' : Math.abs(Math.round(((V - Vp) / Vp) * 100)) + '% ' + (V > Vp ? '늘었습니다.' : '줄었습니다.')) : '입니다. 그 전 주는 재지 않아 견줄 수 없습니다.');
      const G = AI_EX[0], ar = (x) => (real ? MIS : x[0] + ' → <b>' + x[1] + '</b>');
      const d14 = D.slice(-14), max = Math.max(1, ...d14.map((x) => x.visit || 0));
      return '<p class="a-say">' + line + E + '</p>' +
        '<div class="a-kpi">' + [['사이트 방문', num(V), chg(V, Vp, '회')], ['검색으로 온 방문', num(se(cur)), chg(se(cur), se(prev), '회')], ['챗GPT 추천율', real ? MIS : Math.round((G[5][1] / G[1]) * 100) + '%', real ? MIS : chg(G[5][1], G[5][0], '번')], ASK ? ['상담 신청', num(sum(cur, 'lead')), chg(sum(cur, 'lead'), sum(prev, 'lead'))] : ['전화 누름', num(sum(cur, 'tel')), chg(sum(cur, 'tel'), sum(prev, 'tel'), '번')]].map((k) => '<div><span>' + k[0] + E + '</span><b>' + k[1] + '</b><small>지난주 대비 ' + k[2] + '</small></div>').join('') + '</div>' +
        card('AI 답에 나온 정도' + E, table(['AI', ['채택', 'num'], ['인용', 'num'], ['추천', 'num']], AI_EX.map((x) => '<tr><td>' + x[0] + '</td><td class="num">' + ar(x[3]) + '</td><td class="num">' + ar(x[4]) + '</td><td class="num">' + ar(x[5]) + '</td></tr>').join('')) + '<p class="a-note">환자 질문 15개를 물어 지난주 → 이번 주로 셉니다. 채택은 AI가 우리 쪽을 읽은 것, 인용은 답에 우리 링크가 붙은 것, 추천은 병원 이름을 권한 것입니다.</p>') +
        card('지금 볼 것' + E, '<p>' + (real ? '아직 판단할 만큼 기록이 쌓이지 않았습니다.' : '‘체외충격파 비용’ 질문에서 AI가 우리 쪽을 읽고도 다른 곳을 인용합니다. <a href="#nonpay">비급여</a>에 금액을 넣으면 답에 쓸 숫자가 생깁니다.') + '</p>') +
        card('하루 방문 <span class="mute">14일</span>' + E, '<div class="a-days" role="img" aria-label="최근 14일 하루 방문">' + d14.map((x) => '<div title="' + x.d + '"><b>' + (x.off ? '' : x.visit) + '</b><i style="height:' + (x.off ? 0 : Math.max(2, (x.visit / max) * 100)).toFixed(0) + 'px"></i><span>' + +x.d.slice(8) + '</span></div>').join('') + '</div>' +
          '<ul class="a-sums">' + SRC.map((s) => '<li>' + s[1] + ' <b>' + num(sum(d14, 'src', s[0])) + '</b></li>').join('') + '</ul>') +
        card('진행 중인 시험', '<p class="mute">지금 하는 시험이 없습니다.</p>');
    }, visit: () => {
      const d30 = D.slice(-30), on = d30.filter((x) => !x.off), max = Math.max(1, ...on.map((x) => x.visit)), W = 720, H = 160;
      const pts = (k) => d30.map((x, i) => (x.off ? null : ((i * W) / 29).toFixed(1) + ',' + (H - (x[k] / max) * (H - 10)).toFixed(1))).filter(Boolean).join(' ');
      const V = sum(cur, 'visit'), f3 = (sum(cur, 'tel') || 0) + (sum(cur, 'map') || 0);
      return card('들어온 경로' + E, table(cmpHead('경로'), SRC.map((x) => cmpRow(x[1], sum(cur, 'src', x[0]), sum(prev, 'src', x[0]), '회')).join('') + cmpRow('<b>합계</b>', V, sum(prev, 'visit'), '회'))) +
        card('검색어별 유입 <span class="mute">최근 7일</span>' + E, table(['검색어', ['들어온 방문', 'num']], real ? empty(2, MIS + (OPS ? ' — 구글 서치콘솔과 네이버 서치어드바이저를 아직 잇지 않았습니다.' : ' — 구글 서치콘솔과 네이버 서치어드바이저를 이은 뒤 채워집니다.')) : KW_EX.map((k) => '<tr><td>' + k[0] + '</td><td class="num">' + k[1] + '</td></tr>').join(''))) +
        card((ASK ? '전화·길찾기·상담' : '전화·길찾기') + E, table(cmpHead('무엇'), (ASK ? cmpRow('상담 신청', sum(cur, 'lead'), sum(prev, 'lead')) : '') + cmpRow('전화 누름', sum(cur, 'tel'), sum(prev, 'tel'), '번') + cmpRow('길찾기 누름', sum(cur, 'map'), sum(prev, 'map'), '번')) + (V ? '<p class="a-note">방문 ' + V.toLocaleString() + '회 가운데 전화나 길찾기를 누른 것은 ' + f3 + '번입니다.</p>' : '')) +
        card('날짜별 방문 <span class="mute">30일</span>' + E, (!d30.some((x) => x.visit) ? '<p class="mute">아직 센 방문이 없습니다.</p>' : '<svg class="a-chart" viewBox="0 0 ' + W + ' ' + (H + 4) + '" role="img" aria-label="최근 30일 방문과 전화 누름"><line x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '" stroke="#CDD2D8"/><polyline fill="none" stroke="#405050" stroke-width="2" points="' + pts('visit') + '"/><polyline fill="none" stroke="#111418" stroke-width="1.5" stroke-dasharray="4 3" points="' + pts('tel') + '"/></svg><p class="a-legend"><i class="l1"></i>방문 <i class="l2"></i>전화 누름</p>') +
          table(['날짜', ['방문', 'num'], ['본 쪽 수', 'num'], ['전화', 'num'], ['길찾기', 'num']].concat(ASK ? [['상담', 'num']] : []), d30.slice().reverse().map((x) => '<tr><td class="nowrap">' + x.d.replace(/-/g, '.') + '</td>' + ['visit', 'view', 'tel', 'map'].concat(ASK ? ['lead'] : []).map((k) => '<td class="num">' + num(x.off && !(k === 'lead' && x.lead) ? null : x[k]) + '</td>').join('') + '</tr>').join(''), 'a-tight'));
    }, ai: () => {
      const tot = [2, 3, 4, 5].map((k) => AI_EX.reduce((t, x) => t + (k === 2 ? x[2] : x[k][1]), 0)), asked = 45;
      return card('네 단계' + E, '<div class="a-bars">' + STEP.map((s, i) => '<div><span>' + s + '</span><i style="width:' + (real ? 0 : ((tot[i] / asked) * 100).toFixed(0)) + '%"></i><b>' + (real ? MIS : tot[i] + '번') + '</b></div>').join('') + '</div><p class="a-note">' + (OPS ? '재기 시작하면 ' : '') + '세 AI에 환자 질문 15개씩, 모두 45번 묻습니다. 검색은 AI가 답하려고 검색을 돌린 횟수, 그 뒤는 우리 쪽을 읽고, 링크를 붙이고, 병원을 권한 횟수입니다.</p>') +
        card('질문마다 어디서 막히나' + E, table(['질문', '간 곳', '막힌 까닭'], real ? empty(3, MIS + (OPS ? ' — 아직 재지 않습니다.' : ' — 재는 날에 채워집니다.')) : AIQ_EX.map((q) => '<tr><td>' + q[0] + '</td><td class="nowrap">' + STEP[q[1]] + '까지</td><td>' + (q[2] || '<span class="ok">끝까지 감</span>') + '</td></tr>').join(''))) +
        card('우리 대신 출처가 된 곳' + E, table(['어디', ['인용된 횟수', 'num']], real ? empty(2, MIS) : INSTEAD_EX.map((x) => '<tr><td>' + x[0] + '</td><td class="num">' + x[1] + '</td></tr>').join('')));
    }, post: () => {
      const P = allPosts(load()), tp = top(cur, 'page', 10), pm = {}; top(prev, 'page', 99).forEach((x) => { pm[x[0]] = x[1]; });
      return card('조회수 많은 쪽' + E, table(cmpHead('쪽'), tp.map((x) => cmpRow(siteA(x[0]), x[1], sum(prev, 'view') == null ? null : pm[x[0]] || 0, '번')).join('') || empty(4, MIS))) +
        card(OPS ? '붙여넣은 글' : '글 자동 작성 기록', table(['질문', '만든 방법', '상태'], P.map((p) => '<tr><td>' + esc(p.q) + '</td><td>' + (p.own ? '글감 붙여넣기' : '미리 만든 예시') + '</td><td>' + stOf(p) + '</td></tr>').join('')) + '<p class="a-note"><a href="#guide">건강가이드</a>에서 읽고 승인합니다.</p>') +
        card('검색 발견 현황' + E, table(['검색', ['올라간 쪽', 'num'], ['지난주', 'num'], ['변화', 'num']], IDX_EX.map((x) => cmpRow(x[0], real ? null : x[1], real ? null : x[2], '쪽')).join('')) + '<p class="a-note">' + (OPS ? '구글·네이버·빙을 아직 잇지 않았습니다.' : '지금 시안은 검색을 막아 두어 실제로는 0쪽입니다.') + '</p>');
    }, link: () => {
      const R = SEED.ready, row = (n, ok, t) => '<tr><td>' + n + '</td><td>' + (ok ? '<span class="ok">됨</span>' : '<span class="bad">아직</span>') + '</td><td>' + t + '</td></tr>';
      return card('AI·검색이 읽을 준비 <span class="mute">지금 홈페이지에서 잰 값</span>', table(['점검', '상태', '내용'], row('쪽 목록(사이트맵)', R.sitemap === R.pages, R.pages + '쪽 가운데 ' + R.sitemap + '쪽이 들어 있음') + row('AI 안내 파일(llms.txt)', R.llms === R.ko, '한국어 ' + R.ko + '쪽 가운데 ' + R.llms + '쪽의 제목과 설명') + row('검색용 병원 정보', R.ld > 2, '병원·원장·자주 묻는 질문') + row('검색용 질문이 화면에도 있음', R.faq === R.faqAll, '질문을 실은 ' + R.faqAll + '쪽 가운데 ' + R.faq + '쪽') + row('검색 허용', !!R.open, R.open ? '검색 로봇이 읽을 수 있음(관리자 화면은 막음)' : (OPS ? '공개 전이라' : '시안이라') + ' 막아 둠. 공개할 때 엽니다'))) +
        card('방문 세기', '<label class="a-check"><input type="checkbox" id="staff"' + (localStorage.getItem(STAFF) === '1' ? ' checked' : '') + '> 관리자에 들어온 이 브라우저는 방문으로 세지 않음</label>') +
        card('그로스AX가 보낸 고칠 것', table(['받은 때', '고칠 것', '상태'], empty(3, '아직 받은 것이 없습니다.'))) +
        card('그로스AX에서 받는 자료', table(['자료', '쓰는 곳', '받은 때'], [['검색 노출과 클릭', '방문 · 검색어별 유입'], ['AI 답 측정', '한눈에 · AI 답변'], ['검색 발견 현황', '글'], ['글 초안', '건강가이드 승인 대기'], ['고칠 것', '이 화면']].map((x) => '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td class="mute">아직 안 받음</td></tr>').join('')) + '<p class="a-note">' + (OPS ? '아직 받는 기능이 없습니다. 붙이면 그로스AX 담당자가 알려 드립니다.' : '받으려면 <a href="#growthax">외부 연동</a>에서 열쇠를 만들어야 합니다.') + '</p>');
    } }[tab]();
    shell('monitor', '검색·유입', '손님이 어디서 들어왔는지, AI 답과 검색에 병원이 나오는지 봅니다.', realSwitch() + tabs(MTAB, tab, 'mt') + '<div class="a-mon">' + body + '</div>');
    const st = $('#staff'); if (st) st.onchange = () => { localStorage.setItem(STAFF, st.checked ? '1' : '0'); toast(st.checked ? '이 브라우저의 방문을 세지 않습니다' : '이 브라우저의 방문도 셉니다'); };
    bindReal(); $$('[data-mt]').forEach((b) => { b.onclick = () => go('monitor' + (b.dataset.mt ? '/' + b.dataset.mt : '')); });
  }
  const WHERE = [['blog', '블로그'], ['instagram', '인스타그램'], ['sms', '문자'], ['kakao', '카카오톡'], ['print', '인쇄물 QR'], ['etc', '그 밖']];
  const linkUrl = (l) => SITE + l.page + '?utm_source=' + l.ch + '&utm_medium=promo&l=' + l.code;
  function linksView() {
    const d = load(), list = d.links || []; let s; try { s = JSON.parse(localStorage.getItem(STATS) || '{}'); } catch (e) { s = {}; }
    const vis = (c) => (OPS ? ((OPS.state.stats || {}).days || []).reduce((t, x) => t + ((x.link || {})[c] || 0), 0) : Object.keys(s).reduce((t, k) => t + ((s[k].link || {})[c] || 0), 0)), got = (c) => (d.inquiries || []).filter((q) => q.link === c && q.status !== '스팸').length;
    const pg = paged('links', list);
    shell('links', '홍보 링크', '블로그·인스타그램·문자에 걸 링크를 만들면, 그 링크로 온 방문' + (ASK ? '과 상담 신청' : '') + '을 따로 셉니다.',
      '<form id="kf" class="a-card a-inline" data-dirty><label class="a-field"><span>이름</span><input name="name" maxlength="40" required value="' + esc(linksView.typed) + '" placeholder="예: 1월 블로그 허리 글"></label><label class="a-field"><span>걸 곳</span><select name="ch">' + WHERE.map((w) => '<option value="' + w[0] + '">' + w[1] + '</option>').join('') + '</select></label><label class="a-field"><span>들어갈 쪽</span><select name="page">' + pageOpts('/') + '</select></label><button class="a-btn" type="submit">링크 만들기</button></form>' +
      table(['이름', '걸 곳', '들어갈 쪽', '링크', ['방문', 'num']].concat(ASK ? [['접수', 'num']] : [], '관리'), pg.rows.map((l) => '<tr data-c="' + l.code + '"><td>' + esc(l.name) + '</td><td>' + (WHERE.find((w) => w[0] === l.ch) || ['', ''])[1] + '</td><td>' + esc(pageName(l.page)) + '</td><td class="a-url">' + esc(linkUrl(l)) + '</td><td class="num">' + vis(l.code) + '</td>' + (ASK ? '<td class="num">' + got(l.code) + '</td>' : '') + '<td class="nowrap"><button type="button" class="a-x" data-cp>복사</button> <button type="button" class="a-x" data-rm>빼기</button></td></tr>').join('') || empty(ASK ? 7 : 6, '아직 만든 링크가 없습니다.'), 'a-lk') + pg.html +
      '<p class="a-note">' + (ASK ? '접수는 링크로 들어온 뒤 30일 안에 남긴 신청까지 셉니다.' : '') + (OPS ? ' 방문은 최근 180일을 셉니다.' : ' 시안에서는 이 브라우저로 누른 것만 세고, <a href="#monitor/link">검색·유입 › 점검·연동</a>에서 ‘방문으로 세지 않음’을 끄면 시험해 볼 수 있습니다.') + '</p>');
    bindPager('links');
    $('#kf').name.oninput = (e) => { linksView.typed = e.target.value.trim(); };
    $('#kf').onsubmit = (e) => { e.preventDefault(); const f = e.target, name = clean(f.name.value, 40); if (!name) return; const r = put('홍보 링크 만듦 · ' + name, 'links', null, [{ code: 'k' + Date.now().toString(36).slice(-5), name, ch: f.ch.value, page: f.page.value, t: new Date().toISOString() }].concat(list)); if (r === false) return; linksView.typed = ''; linksView(); toast('링크를 만들었습니다'); };
    $$('tr[data-c]').forEach((tr) => {
      const l = list.find((x) => x.code === tr.dataset.c);
      $('[data-cp]', tr).onclick = () => { navigator.clipboard.writeText(linkUrl(l)).then(() => toast('링크를 복사했습니다'), () => toast('복사하지 못했습니다. 글자를 끌어 복사해 주세요.')); };
      $('[data-rm]', tr).onclick = () => confirmBox('‘' + l.name + '’ 링크를 목록에서 뺄까요?\n이미 걸어 둔 링크는 계속 열립니다.', () => { put('홍보 링크 뺌 · ' + l.name, 'links', null, list.filter((x) => x !== l)); linksView(); });
    });
  }
  const careKeys = (c) => [c.key + '.lead', c.key + '.cost'].concat(c.faqs);
  function careView(key) {
    const d = load(), c = SEED.care.find((x) => x.key === key);
    if (!c) {
      const n = (x) => careKeys(x).filter((k) => d.texts && d.texts[k] != null).length + ['cases', 'caution'].filter((k) => d.lists && d.lists[x.key + '.' + k]).length;
      shell('care', '진료 페이지', '쪽마다 첫 문단, 증상 목록, 주의사항, 비용 안내와 질문 답을 고칩니다.' + (OPS ? '' : ' 저장하면 바로 홈페이지에 보입니다.'),
        table(['번호', '쪽', '고친 곳', '관리'], SEED.care.map((x, i) => '<tr><td class="num">' + (i + 1) + '</td><td>' + siteA(x.url, esc(x.name)) + '</td><td>' + (n(x) ? n(x) + '곳' : '<span class="mute">없음</span>') + '</td><td><a class="a-x" href="#care/' + x.key + '">고치기</a></td></tr>').join('')));
      return;
    }
    const li = (t) => '<div class="a-line"><div class="a-rich" contenteditable="true" spellcheck="false" role="textbox" aria-label="목록 한 줄">' + safeHtml(t) + '</div><button type="button" class="a-x" data-rm>빼기</button></div>';
    const listOf = (k) => (d.lists && d.lists[c.key + '.' + k]) || SEED.lists0[c.key + '.' + k] || [];
    const block = (k, t) => card(t, '<div data-l="' + c.key + '.' + k + '" data-name="' + t + '">' + listOf(k).map(li).join('') + btn('줄 더하기', 'data-add', 1) + '</div>');
    shell('care', esc(c.name), '고칠 칸을 눌러 적습니다. 굵게는 Ctrl+B 입니다.',
      '<div data-dirty>' + card('첫 문단', rich(c.key + '.lead', textOf(d, c.key + '.lead'), '쪽 맨 위 글')) + block('cases', '증상 목록') + block('caution', '주의사항') + card('비용 안내', rich(c.key + '.cost', textOf(d, c.key + '.cost'), '비용 글')) +
      (c.faqs.length ? card('이 쪽에 걸린 질문의 답', c.faqs.map((k) => rich(k, textOf(d, k), esc((SEED.faq.find((f) => f.key === k) || {}).q || ''))).join('')) : '') +
      '</div><p class="a-row a-save">' + btn('저장', 'id="sv"') + btn('이 쪽을 처음 글로', 'id="rs"', 1) + siteA(c.url, '홈페이지에서 보기') + '<a href="#care">목록으로</a></p>');
    const vals = (box) => $$('.a-rich', box).map(richVal).filter((x) => plain(x));
    $$('[data-l]').forEach((box) => {
      box.dataset.was = JSON.stringify(vals(box));
      box.onclick = (e) => { if (e.target.matches('[data-add]')) { e.target.insertAdjacentHTML('beforebegin', li('')); $('.a-rich', e.target.previousElementSibling).focus(); } if (e.target.matches('[data-rm]')) e.target.parentElement.remove(); };
    });
    $('#sv').onclick = () => {
      const ch = $$('[data-l]').filter((b) => J(vals(b)) !== b.dataset.was), l = richList(app);
      if (ch.some((b) => !vals(b).length)) { toast('목록에는 한 줄 이상 있어야 합니다.'); return; }
      const r = l && putAll(l.concat(ch.map((b) => ['진료 페이지 · ' + c.name + ' ' + b.dataset.name, 'lists', b.dataset.l, vals(b)])));
      if (l && r !== false) { careView(key); say(r); }
    };
    $('#rs').onclick = () => confirmBox('‘' + c.name + '’ 쪽을 처음 글로 되돌릴까요?', () => {
      const dd = load(); [c.key + '.lead', c.key + '.cost'].forEach((k) => { if (dd.texts && dd.texts[k] != null) put('처음 글로 · ' + SEED.editLabels[k], 'texts', k, null); });
      ['cases', 'caution'].forEach((k) => { if (dd.lists && dd.lists[c.key + '.' + k]) put('처음 글로 · ' + c.name, 'lists', c.key + '.' + k, null); }); careView(key);
    });
  }
  function shrink(file) {
    return new Promise((ok, no) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return no(new Error('사진 파일(JPG·PNG·WEBP)만 올릴 수 있습니다.'));
      const im = new Image(), u = URL.createObjectURL(file);
      im.onload = () => { const k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let q = 0.82, u2 = c.toDataURL('image/jpeg', q); while (u2.length > 270000 && q > 0.4) { q -= 0.08; u2 = c.toDataURL('image/jpeg', q); } ok(u2); };
      im.onerror = () => no(new Error('이 사진을 열 수 없습니다.')); im.src = u;
    });
  }
  function shelf(sel, base) {
    return '<div class="a-shelf" data-sel="' + esc(sel || '') + '">' + (base ? '<button type="button" data-ph="" aria-pressed="' + !sel + '"><img src="' + base + '" alt=""><span>처음 사진</span></button>' : '') +
      (load().photos || []).map((p) => '<span class="a-ph"><button type="button" data-ph="' + p.id + '" aria-pressed="' + (p.id === sel) + '"><img src="' + p.data + '" alt=""><span>' + esc(p.name) + '</span></button><button type="button" class="a-x" data-phrm="' + p.id + '">지우기</button></span>').join('') +
      '<label class="a-up">사진 올리기<input type="file" accept="image/jpeg,image/png,image/webp"></label></div>';
  }
  function bindShelf(base, cb) {
    const s = $('.a-shelf'); if (!s) return;
    const again = (sel) => { s.outerHTML = shelf(sel, base); bindShelf(base, cb); dirty = true; if (cb) cb(sel || ''); };
    $$('[data-ph]', s).forEach((b) => { b.onclick = () => { s.dataset.sel = b.dataset.ph; $$('[data-ph]', s).forEach((x) => x.setAttribute('aria-pressed', x === b)); if (cb) cb(b.dataset.ph); }; });
    $$('[data-phrm]', s).forEach((b) => {
      b.onclick = () => { const id = b.dataset.phrm, d = load(); if ((d.hero && d.hero.photo === id) || (d.popups || []).some((p) => p.photo === id)) { toast('첫 화면이나 팝업에서 쓰는 사진이라 지울 수 없습니다.'); return; } confirmBox('이 사진을 보관함에서 지울까요?', () => { if (OPS) { OPS.delPhoto(id).then(() => again(s.dataset.sel === id ? '' : s.dataset.sel), () => toast('사진을 지우지 못했습니다. 잠시 뒤 다시 해 주세요.')); return; } const dd = load(); dd.photos = dd.photos.filter((p) => p.id !== id); addLog(dd, { what: '사진 지움' }); save(dd); again(s.dataset.sel === id ? '' : s.dataset.sel); }); };
    });
    $('input[type=file]', s).onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (OPS) { shrink(f).then((data) => OPS.addPhoto(clean(f.name.replace(/\.\w+$/, ''), 24) || '사진', data).catch(() => { throw new Error('사진을 올리지 못했습니다. 잠시 뒤 다시 해 주세요.'); })).then((p) => again(p.id), (er) => toast(er.message)); return; }
      shrink(f).then((data) => { const dd = load(), id = 'ph' + Date.now().toString(36); dd.photos = [{ id, name: clean(f.name.replace(/\.\w+$/, ''), 24) || '사진', data }].concat(dd.photos || []); addLog(dd, { what: '사진 올림' }); if (save(dd)) again(id); }, (er) => toast(er.message));
    };
  }
  function heroView() {
    const d = load(), h = d.hero || {}, base = BASE + '/assets/img/doctor-portrait.webp', order = h.order || SEED.picks.map((_, i) => i);
    const pick = (i) => '<div class="a-pick" data-n="' + i + '"><div class="a-ord"><button type="button" class="a-x" data-up aria-label="위로">▲</button><button type="button" class="a-x" data-down aria-label="아래로">▼</button></div><div><label class="a-field"><span>이름</span><input data-t="home.pick' + i + '.name" maxlength="30" value="' + esc(plain(textOf(d, 'home.pick' + i + '.name'))) + '"></label><label class="a-field"><span>설명</span><input data-t="home.pick' + i + '.short" maxlength="90" value="' + esc(plain(textOf(d, 'home.pick' + i + '.short'))) + '"></label></div></div>';
    shell('hero', '첫 화면', '홈 맨 위의 사진과 문구입니다. 사진은 자르지 않고 통째로 보입니다.',
      '<div data-dirty>' + card('사진 보관함', shelf(h.photo, base) + '<div id="phmeta"' + (h.photo ? '' : ' hidden') + '><label class="a-field"><span>사진 설명(검색과 화면 낭독기가 읽습니다)</span><input name="alt" maxlength="80" value="' + esc(h.alt) + '" placeholder="예: 병원이 있는 글로리타워 건물"></label><label class="a-field"><span>사진 밑 글(비우면 안 보임)</span><input name="cap" maxlength="30" value="' + esc(h.cap) + '"></label></div><p class="a-note">원장님 얼굴이나 진료 장면을 올릴 때 환자 이름과 모니터의 환자 정보가 찍히지 않았는지 봐 주세요.</p>') +
      card('문구', rich('home.slogan', textOf(d, 'home.slogan'), '큰 글씨') + rich('home.lead', textOf(d, 'home.lead'), '소개 글')) +
      card('대표 진료 세 가지', '<div id="picks">' + order.map(pick).join('') + '</div>') + '</div>' +
      '<p class="a-row a-save">' + btn('저장', 'id="sv"') + btn('처음 화면으로', 'id="rs"', 1) + siteA('/', '홈페이지에서 보기') + '</p>');
    bindShelf(base, (id) => { $('#phmeta').hidden = !id; }); $$('[data-t]').forEach((i) => { i.dataset.was = i.value; });
    $('#picks').onclick = (e) => { const el = e.target.closest('.a-pick'); if (e.target.matches('[data-up]') && el.previousElementSibling) el.previousElementSibling.before(el); if (e.target.matches('[data-down]') && el.nextElementSibling) el.nextElementSibling.after(el); };
    $('#sv').onclick = () => {
      const ch = $$('[data-t]').filter((i) => i.value !== i.dataset.was);
      if (ch.some((i) => !clean(i.value))) { toast('대표 진료 칸은 비울 수 없습니다.'); return; }
      const l = richList(app); if (!l) return;
      const now = { photo: $('.a-shelf').dataset.sel, order: $$('.a-pick').map((x) => +x.dataset.n) };
      if (now.photo) { now.alt = clean($('[name=alt]').value, 80); now.cap = clean($('[name=cap]').value, 30); if (!now.alt) { toast('사진 설명을 적어 주세요.'); return; } }
      const same = !now.photo && !h.photo && now.order.join() === order.join();
      const r = putAll(l.concat(ch.map((i) => ['문구 수정 · ' + SEED.editLabels[i.dataset.t], 'texts', i.dataset.t, clean(i.value, 90)]), same ? [] : [['첫 화면 사진·순서', 'hero', null, now]]));
      if (r !== false) { heroView(); say(r); }
    };
    $('#rs').onclick = () => confirmBox('첫 화면을 처음 사진과 문구로 되돌릴까요?', () => { const dd = load(); if (dd.hero) put('첫 화면 처음으로', 'hero', null, null); Object.keys(dd.texts || {}).filter((k) => k.startsWith('home.')).forEach((k) => put('처음 글로 · ' + (SEED.editLabels[k] || ''), 'texts', k, null)); heroView(); });
  }
  function popSt(p) { const t = kstDay(); return !p.on ? '<span class="mute">꺼짐</span>' : p.to && t > p.to ? '<span class="mute">기간 지남</span>' : p.from && t < p.from ? '예약' : '<span class="ok">보이는 중</span>'; }
  function popupView(arg) {
    const d = load(), list = d.popups || [], kindName = { strip: '한 줄 띠', photo: '사진 배너' };
    if (!arg) {
      shell('popup', '팝업', '사진 배너는 홈에 최대 3장까지, 한 줄 띠는 모든 쪽 맨 위에 보입니다. 기간이 지나면 저절로 내려갑니다.',
        '<p class="a-row"><a class="a-btn" href="#popup/new-strip">한 줄 띠 만들기</a><a class="a-btn a-btn--line" href="#popup/new-photo">사진 배너 만들기</a></p>' +
        table([['번호', 'num'], '제목', '종류', '기간', '상태', '순서', '관리'], list.map((p, i) => '<tr data-id="' + esc(p.id) + '"><td class="num">' + (i + 1) + '</td><td>' + esc(p.title) + '</td><td>' + kindName[p.kind] + '</td><td class="nowrap">' + esc([p.from, p.to].map((x) => (x || '').slice(5).replace('-', '.')).join(' ~ ')) + '</td><td>' + popSt(p) + '</td><td class="nowrap"><button type="button" class="a-x" data-up aria-label="위로">▲</button> <button type="button" class="a-x" data-down aria-label="아래로">▼</button></td><td class="nowrap"><a class="a-x" href="#popup/' + p.id + '">고치기</a> <button type="button" class="a-x" data-rm>지우기</button></td></tr>').join('') || empty(7, '만든 팝업이 없습니다.')) +
        '<p class="a-note">임시 휴진은 한 줄 띠로 올려 주세요. 사진 배너에는 ‘하루 동안 보지 않기’가 함께 보입니다.</p>');
      $$('tr[data-id]').forEach((tr, i) => {
        const mv = (j) => { if (j < 0 || j >= list.length) return; const a = list.slice(); a.splice(j, 0, a.splice(i, 1)[0]); put('팝업 순서', 'popups', null, a); popupView(); };
        $('[data-up]', tr).onclick = () => mv(i - 1); $('[data-down]', tr).onclick = () => mv(i + 1);
        $('[data-rm]', tr).onclick = () => confirmBox('‘' + list[i].title + '’ 팝업을 지울까요?', () => { put('팝업 지움 · ' + list[i].title, 'popups', null, list.filter((x, j) => j !== i)); popupView(); });
      });
      return;
    }
    const p = list.find((x) => x.id === arg) || { id: '', kind: arg === 'new-photo' ? 'photo' : 'strip', title: arg === 'new-photo' ? '' : '휴진 안내', text: '', from: kstDay(), to: '', on: true }, ph = p.kind === 'photo';
    shell('popup', kindName[p.kind], ph ? '홈에 뜨는 사진입니다. 사진 속 글자는 검색과 AI가 못 읽으므로 설명을 함께 적습니다.' : '모든 쪽 맨 위에 글자 한 줄로 보입니다.',
      '<form id="pf" class="a-card" data-dirty>' + (ph ? '<div class="a-field"><span>사진</span>' + shelf(p.photo) + '<p class="a-note">가로로 긴 사진이 알맞습니다. 세로로 긴 사진은 휴대폰 첫 화면을 많이 가립니다.</p></div>' : '') +
      '<label class="a-field"><span>제목</span><input name="title" maxlength="30" value="' + esc(p.title) + '"></label><label class="a-field"><span>' + (ph ? '사진 설명' : '알릴 글') + '</span><input name="text" maxlength="120" value="' + esc(p.text) + '" placeholder="' + (ph ? '예: 1월 1일 신정 휴진, 1월 2일부터 정상 진료' : '예: 12월 31일(목) 오후는 학회 참석으로 휴진합니다.') + '"></label>' +
      (ph ? '' : '<label class="a-field"><span>외국어 쪽에 보일 영어 글(비우면 외국어 쪽에는 안 보임)</span><input name="en" maxlength="120" value="' + esc(p.en) + '"></label>') +
      '<div class="a-2"><label class="a-field"><span>시작일</span><input type="date" name="from" value="' + esc(p.from) + '"></label><label class="a-field"><span>끝나는 날</span><input type="date" name="to" value="' + esc(p.to) + '"></label></div>' +
      (ph ? '<label class="a-field"><span>누르면 갈 쪽</span><select name="link"><option value="">없음</option>' + pageOpts(p.link) + '</select></label>' : '') +
      '<label class="a-check"><input type="checkbox" name="on"' + (p.on ? ' checked' : '') + '> 홈페이지에 보이기</label><p class="a-row"><button class="a-btn" type="submit">저장</button><a href="#popup">목록으로</a></p></form>');
    bindShelf();
    $('#pf').onsubmit = (e) => {
      e.preventDefault(); const f = e.target, v = { id: p.id || 'p' + Date.now().toString(36), kind: p.kind, title: clean(f.title.value, 30), text: clean(f.text.value, 120), from: f.from.value, to: f.to.value, on: f.on.checked };
      if (!v.title || !v.text) { toast('제목과 글을 적어 주세요.'); return; }
      if (!v.to) { toast('끝나는 날을 골라 주세요. 그날이 지나면 저절로 내려갑니다.'); return; }
      if (!ph) { v.en = clean(f.en.value, 120); if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(v.en)) { toast('외국어 쪽에 보일 글은 한글 없이 영어로 적어 주세요.'); return; } }
      if (v.from && v.to && v.from > v.to) { toast('끝나는 날이 시작일보다 빠릅니다.'); return; }
      if (ph) { v.photo = $('.a-shelf').dataset.sel; v.link = f.link.value; if (!v.photo) { toast('사진을 골라 주세요.'); return; } if (v.on && list.filter((x) => x.kind === 'photo' && x.on && x.id !== v.id && (!x.to || x.to >= kstDay())).length >= 3) { toast('사진 배너는 세 장까지 켤 수 있습니다.'); return; } }
      const r = put('팝업 저장 · ' + v.title + (v.on ? '' : '(꺼짐)'), 'popups', null, p.id ? list.map((x) => (x.id === v.id ? v : x)) : list.concat([v]));
      if (r !== false) { dirty = false; go('popup'); say(r, v.on && v.to < kstDay() ? '저장했습니다. 끝나는 날이 지나 홈페이지에는 안 보입니다.' : OPS && !v.on ? '저장했습니다. 꺼 두셔서 홈페이지에는 안 보입니다.' : OPS && v.from > kstDay() ? '저장했습니다. 시작일부터 홈페이지에 보입니다.' : ''); }
    };
  }
  const CAT = ['행위료', '치료재료대', '약제비', '제증명수수료'];
  function nonpayView() {
    const rows = load().nonpay || SEED.nonpay; let tab = nonpayView.tab || '전체';
    const catOf = (r) => r.cat || (/증명|진단서|소견서|확인서|사본|영상 복사/.test(r.item) ? '제증명수수료' : '행위료');
    const inp = (k, v, ph, w) => '<input data-k="' + k + '" value="' + esc(v || '') + '" maxlength="60" aria-label="' + ph + '" placeholder="' + ph + '"' + (w ? ' style="min-width:' + w + 'px"' : '') + (k === 'date' ? ' type="date"' : '') + '>';
    const tr = (r) => '<tr><td class="num"></td><td>' + inp('item', r.item, '항목', 160) + '</td><td><select data-k="cat" aria-label="분류">' + CAT.map((c) => '<option' + (c === catOf(r) ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></td><td>' + inp('unit', r.unit, '구분', 56) + '</td><td>' + inp('price', r.price, '예: 50,000원', 106) + '</td><td>' + inp('note', r.note, '비고', 130) + '</td><td>' + inp('date', r.date, '기준일', 126) + '</td><td><input type="checkbox" data-k="pub" aria-label="공개"' + (r.pub === false ? '' : ' checked') + '></td><td><button type="button" class="a-x" data-rm>빼기</button></td></tr>';
    shell('nonpay', '비급여', '홈페이지 맨 아래 ‘비급여 비용 안내’ 표에 보입니다. 금액을 고치면 기준일이 오늘로 바뀌고, 가장 늦은 기준일이 표 위에 나옵니다. 금액을 비워 두면 ‘금액 알려 주세요’로 나오고, 공개를 끄면 표에서 빠집니다.',
      '<div id="ntab"></div><div data-dirty>' + table(['번호', '항목', '분류', '구분', '금액', '비고', '기준일', '공개', '관리'], rows.map(tr).join(''), 'a-np') + '</div><p class="a-row a-save">' + btn('저장', 'id="nsave"') + btn('줄 더하기', 'id="nadd"', 1) + siteA('/cost/', '홈페이지에서 보기') + '</p><p class="a-note">실손보험으로 얼마를 돌려받는다는 글은 넣지 않습니다.</p>');
    const tb = $('.a-np tbody'), cat = (r) => $('[data-k=cat]', r).value;
    const show = () => {
      const R = $$('tr', tb); let n = 0;
      R.forEach((r) => { r.hidden = tab !== '전체' && cat(r) !== tab; if (!r.hidden) r.firstChild.textContent = ++n; });
      $('#ntab').innerHTML = tabs(['전체'].concat(CAT).map((c) => [c, c, R.filter((r) => c === '전체' || cat(r) === c).length]), tab, 'cat2'); nameCells();
      $$('[data-cat2]').forEach((b) => { b.onclick = () => { tab = nonpayView.tab = b.dataset.cat2; show(); }; });
    };
    const won = (t) => {
      const P = t.replace(/\s/g, '').split(/[~–-]/).map((x) => /^(\d{1,3}(?:,\d{3})+|\d+)(만)?(원)?$/.exec(x)); if (!t) return ''; if (P.length > 2 || P.some((m) => !m)) return null;
      const man = P[P.length - 1][2], N = P.map((m) => +m[1].replace(/,/g, '') * (m[2] || (man && +m[1].replace(/,/g, '') < 1000) ? 1e4 : 1));
      return N.some((n) => n < 100) || N[1] < N[0] ? null : N.map((n) => n.toLocaleString('ko-KR') + '원').join('~');
    };
    const vals = () => $$('tr', tb).map((r) => { const o = {}; $$('[data-k]', r).forEach((i) => { o[i.dataset.k] = i.type === 'checkbox' ? i.checked : clean(i.value, 60); }); return o; });
    show(); const was = J(vals());
    tb.onclick = (e) => { if (e.target.matches('[data-rm]')) { e.target.closest('tr').remove(); show(); } };
    tb.onchange = (e) => { if (e.target.dataset.k === 'cat') show(); };
    $('#nadd').onclick = () => { tb.insertAdjacentHTML('beforeend', tr({ item: '', unit: '1회', cat: tab === '전체' ? CAT[0] : tab, date: kstDay() })); dirty = true; show(); $('[data-k=item]', tb.lastElementChild).focus(); };
    $('#nsave').onclick = () => {
      const after = vals();
      if (after.some((o) => !o.item)) { toast('항목 이름이 빈 줄이 있습니다. 이름을 적거나 줄을 빼 주세요.'); return; }
      const bad = after.find((o) => won(o.price) == null);
      if (bad) { toast('‘' + bad.item + '’ 금액을 50,000원 또는 50,000원~80,000원 처럼 적어 주세요.'); return; }
      after.forEach((o) => {
        o.price = won(o.price);
        const a = rows.find((q) => q.item === o.item);
        if (a && (a.date || '') === o.date && ['price', 'unit', 'note'].some((k) => (a[k] || '') !== o[k])) o.date = kstDay();
      });
      const go1 = () => { const r = J(after) === was ? 0 : put('비급여 저장', 'nonpay', null, after); if (r !== false) { nonpayView(); say(r); } };
      if (!after.some((o) => o.pub)) confirmBox('홈페이지에 보일 항목이 하나도 없습니다.\n비급여 금액은 환자가 볼 수 있게 알려야 합니다. 그래도 저장할까요?', go1); else go1();
    };
  }
  function hoursView() {
    const d = load(), base = {}; SEED.hourRows.forEach((r) => { base[r.key] = r.v; });
    const h = d.hours && Object.keys(d.hours).length ? d.hours : base;
    const more = (r) => '<div class="a-line a-line--4"><input data-m="label" maxlength="20" placeholder="표시 이름" aria-label="표시 이름" value="' + esc(r.label) + '"><input data-m="day" maxlength="20" placeholder="요일" aria-label="요일" value="' + esc(r.day) + '"><input data-m="time" maxlength="30" placeholder="시간" aria-label="시간" value="' + esc(r.time) + '"><input data-m="note" maxlength="40" placeholder="메모" aria-label="메모" value="' + esc(r.note) + '"><button type="button" class="a-x" data-rm>빼기</button></div>';
    shell('hours', '진료시간', '진료시간표, 맨 위 줄, 첫 화면과 검색용 병원 정보가 같이 바뀝니다.',
      '<form id="hf" data-dirty>' + card('요일별', SEED.hourRows.map((r) => '<label class="a-hrow"><span>' + esc(r.day) + '</span><input name="' + r.key + '" value="' + esc(h[r.key] || '') + '" placeholder="' + esc(r.ph) + '" maxlength="40"></label>').join('')) +
      card('따로 알릴 시간', '<div id="more">' + (d.hoursMore || []).map(more).join('') + '</div>' + btn('줄 더하기', 'id="madd"', 1) + '<p class="a-note">예: 물리치료 접수 · 평일 · 17:00까지</p>') +
      card('휴게·휴진 안내', '<label class="a-field"><span>표 아래 한 줄</span><input name="note" maxlength="100" value="' + esc(d.hoursNote) + '" placeholder="예: 점심시간에도 전화는 받습니다."></label>') +
      '<p class="a-row a-save"><button class="a-btn" type="submit">저장</button>' + btn('처음 시간으로', 'id="hreset"', 1) + siteA('/hours/', '홈페이지에서 보기') + '</p></form><p class="a-note">하루만 쉬실 때는 <a href="#popup">팝업</a>의 한 줄 띠를 쓰세요. 네이버 플레이스·카카오맵의 시간은 따로 고쳐야 합니다.</p>');
    const f = $('#hf'); $('#madd').onclick = () => { $('#more').insertAdjacentHTML('beforeend', more({})); };
    $('#more').onclick = (e) => { if (e.target.matches('[data-rm]')) e.target.parentElement.remove(); };
    f.onsubmit = (e) => {
      e.preventDefault(); const after = {}; let bad = '';
      SEED.hourRows.forEach((r) => {
        let v = clean(f[r.key].value, 40);
        if (r.key === 'lastCall') { const m = /^(?:진료\s*)?종료\s*(\d{1,2})분\s*전$/.exec(v); if (m) v = '진료 종료 ' + m[1] + '분 전'; else if (v && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(v)) bad = bad || '접수 마감은 ‘진료 종료 30분 전’이나 17:30 처럼 적거나 비워 주세요.'; }
        else if (r.key === 'lunch' && /^(없음|)$/.test(v)) v = '';
        else if (v !== '휴진') {
          v = v.replace(/(\d{1,2})시\s*(?:(\d{1,2})분)?/g, (x, a, b) => a + ':' + ('0' + (b || 0)).slice(-2)).replace(/\s*[-~–—]\s*/, '–').replace(/(^|–)(\d):/g, '$10$2:');
          const m = /^([01]\d|2[0-3]):([0-5]\d)–([01]\d|2[0-3]):([0-5]\d)$/.exec(v);
          if (!m || m[1] + m[2] >= m[3] + m[4]) bad = bad || r.day + ' 칸을 09:00–18:00 처럼 적거나 ' + (r.key === 'lunch' ? '비워 주세요.' : '‘휴진’이라고 적어 주세요.');
        }
        after[r.key] = v;
      });
      if (bad) { toast(bad); return; }
      const ml = $$('.a-line', $('#more')).map((l) => { const o = {}; $$('[data-m]', l).forEach((i) => { o[i.dataset.m] = clean(i.value, 40); }); return o; }).filter((o) => o.label && (o.day || o.time)), note = clean(f.note.value, 100);
      const diff = SEED.hourRows.filter((r) => after[r.key] !== (h[r.key] || '')).map((r) => r.day + ' ' + (h[r.key] || '빈칸') + ' → ' + (after[r.key] || '빈칸(안 보임)'));
      const mch = JSON.stringify(ml) !== JSON.stringify(d.hoursMore || []), nch = note !== (d.hoursNote || '');
      if (mch) diff.push('더한 줄 ' + ml.length + '개'); if (nch) diff.push('안내 글: ' + (note || '지움'));
      if (!diff.length) { toast('바뀐 곳이 없습니다'); return; }
      confirmBox('한 번 더 확인해 주세요.\n' + diff.join('\n') + '\n\n이대로 저장할까요?', () => {
        const l = [];
        if (SEED.hourRows.some((r) => after[r.key] !== (h[r.key] || ''))) l.push(['진료시간 저장', 'hours', null, after]);
        if (mch) l.push(['진료시간 더한 줄 저장', 'hoursMore', null, ml.length ? ml : null]); if (nch) l.push(['진료시간 안내 글 저장', 'hoursNote', null, note || null]);
        const r = putAll(l); if (r !== false) { hoursView(); say(r); }
      });
    };
    $('#hreset').onclick = () => confirmBox('처음 시간으로 되돌릴까요?', () => { put('진료시간 처음으로', 'hours', null, null); hoursView(); });
  }
  function footerView() {
    const d = load(), F = Object.assign({}, SEED.footer, d.footer), L = [['addr', '주소'], ['tel', '전화'], ['owner', '대표자'], ['biz', '사업자등록번호']];
    shell('footer', '푸터', '홈페이지 맨 아래 병원 정보입니다. 전화번호를 바꾸면 모든 전화 단추도 같이 바뀝니다.',
      '<form id="ff" class="a-card" data-dirty>' + L.map((x) => '<label class="a-field"><span>' + x[1] + '</span><input name="' + x[0] + '" maxlength="80" value="' + esc(F[x[0]]) + '"></label>').join('') + '<p class="a-row"><button class="a-btn" type="submit">저장</button>' + btn('처음 정보로', 'id="frs"', 1) + '</p></form><p class="a-note">주소를 옮기면 오시는 길의 지도와 길 안내도 함께 고쳐야 합니다. 그때는 제작 담당자에게 알려 주세요.</p>');
    $('#ff').onsubmit = (e) => {
      e.preventDefault(); const f = e.target, v = {}; L.forEach((x) => { v[x[0]] = clean(f[x[0]].value, 80); });
      if (L.some((x) => !v[x[0]])) { toast('빈칸 없이 적어 주세요.'); return; }
      if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(v.tel)) { toast('전화는 02-000-0000 처럼 적어 주세요.'); return; }
      if (!/^\d{3}-\d{2}-\d{5}$/.test(v.biz)) { toast('사업자등록번호는 000-00-00000 처럼 적어 주세요.'); return; }
      const diff = L.filter((x) => v[x[0]] !== F[x[0]]); if (!diff.length) { toast('바뀐 곳이 없습니다'); return; }
      confirmBox('한 번 더 확인해 주세요.\n' + diff.map((x) => x[1] + ': ' + F[x[0]] + ' → ' + v[x[0]]).join('\n') + '\n\n이대로 저장할까요?', () => {
        const r = put('푸터 저장', 'footer', null, J(v) === J(SEED.footer) ? null : v); if (r !== false) { footerView(); say(r); }
      });
    };
    $('#frs').onclick = () => confirmBox('처음 정보로 되돌릴까요?', () => { put('푸터 처음 정보로', 'footer', null, null); footerView(); });
  }
  const keysOff = () => { growthaxOps.raw = ''; growthaxOps.keys = null; growthaxOps.at = 0; };
  function growthaxOps() {
    const L = growthaxOps.keys, st = { on: '<span class="ok">쓰는 중</span>', off: '<span class="mute">끔</span>', expired: '<span class="mute">기한 지남</span>' }, day = (t) => (t ? esc(fmt(t).slice(0, 10)) : '');
    if (!growthaxOps.at || Date.now() - growthaxOps.at > 30000) { growthaxOps.at = Date.now(); OPS.admin('gxKeyList').then((r) => { growthaxOps.keys = r.keys; if (location.hash === '#growthax') growthaxOps(); }, () => { growthaxOps.at = 0; toast('열쇠 목록을 불러오지 못했습니다.'); }); }
    shell('growthax', '외부 연동(그로스AX)', '홈페이지를 관리하는 그로스AX가 방문' + (ASK ? '·접수' : '') + ' 숫자를 읽을 때 쓰는 열쇠입니다. 숫자를 읽기만 하고 홈페이지는 고치지 못합니다.',
      (growthaxOps.raw ? '<section class="a-card"><h2>새 열쇠</h2><p>이 열쇠는 지금만 보입니다. 이 화면을 떠나면 다시 볼 수 없으니 먼저 복사해 주세요.</p><p class="a-key" id="rawkey">' + esc(growthaxOps.raw) + '</p><p>주소 <span class="a-key">' + esc(OPS.url + 's/' + OPS.site) + '</span></p><p class="a-row">' + btn('열쇠 복사', 'id="kcp"') + btn('닫기', 'id="kcl"', 1) + '</p></section>' : '') +
      card('열쇠', table([['번호', 'num'], '이름', '권한', '상태', '마지막 사용', '만든 날', '끝나는 날', '관리'], (L || []).map((k, i) => '<tr data-key="' + k.id + '"><td class="num">' + (i + 1) + '</td><td>' + esc(k.name) + '</td><td>숫자 읽기</td><td>' + st[k.state] + '</td><td class="nowrap">' + (k.used ? esc(fmt(k.used)) : '아직') + '</td><td class="nowrap">' + day(k.at) + '</td><td class="nowrap">' + (day(k.expires) || '없음') + '</td><td>' + (k.state === 'on' ? '<button type="button" class="a-x" data-koff>끄기</button>' : '') + '</td></tr>').join('') || empty(8, L ? '아직 만든 열쇠가 없습니다.' : '불러오는 중')) +
        '<form id="xf" class="a-inline"><label class="a-field"><span>이름</span><input name="name" maxlength="40" required placeholder="예: 그로스AX 방문 통계"></label><label class="a-field"><span>쓰는 기간</span><select name="days"><option value="365">1년</option><option value="0">정하지 않음</option></select></label><button class="a-btn" type="submit">새 열쇠 만들기</button></form>') +
      card('읽어 가는 숫자', table(['숫자', '내용'], '<tr><td>방문</td><td>날짜·쪽·들어온 경로별 방문 수와 본 쪽 수</td></tr>' + (ASK ? '<tr><td>상담 신청</td><td>날짜·상태별 건수. 스팸은 뺍니다</td></tr>' : '') + '<tr><td>전화 누름</td><td>날짜·쪽별 횟수</td></tr>') + (ASK ? '<p class="a-note">신청하신 분의 이름·연락처·문의 내용은 나가지 않습니다.</p>' : '')));
    const ask = (op, x, ok) => OPS.admin(op, x).then((r) => { growthaxOps.at = 0; if (location.hash !== '#growthax') return; ok(r); growthaxOps(); }, (e) => toast(e.message === 'many' ? '쓰는 열쇠는 열 개까지 만들 수 있습니다. 안 쓰는 것을 꺼 주세요.' : '하지 못했습니다. 잠시 뒤 다시 해 주세요.'));
    $('#xf').onsubmit = (e) => { e.preventDefault(); const f = e.target, name = clean(f.name.value, 40); if (name) ask('gxKeyNew', { name, days: +f.days.value }, (r) => { growthaxOps.raw = r.key; }); };
    $$('[data-koff]').forEach((b) => { b.onclick = () => confirmBox('이 열쇠를 끌까요?\n끄면 바로 숫자를 읽지 못하고, 다시 켤 수 없습니다.', () => ask('gxKeyOff', { id: +b.closest('tr').dataset.key }, () => {})); });
    if ($('#kcp')) { $('#kcp').onclick = () => navigator.clipboard.writeText(growthaxOps.raw).then(() => toast('열쇠를 복사했습니다'), () => toast('복사하지 못했습니다. 글자를 끌어 복사해 주세요.')); $('#kcl').onclick = () => { growthaxOps.raw = ''; growthaxOps(); }; }
  }
  function growthaxView() {
    if (OPS) { growthaxOps(); return; }
    shell('growthax', '외부 연동(그로스AX)', '그로스AX가 이 홈페이지의 방문' + (ASK ? '·접수' : '') + ' 숫자를 읽고 글 초안을 보낼 때 쓰는 열쇠를 관리합니다.',
      card('열쇠', table(['번호', '이름', '권한', '상태', '마지막 사용', '만든 날', '관리'], empty(7, '아직 만든 열쇠가 없습니다.')) + '<p class="a-row">' + btn('새 열쇠 만들기', 'disabled') + '<span class="mute">시안에는 서버가 없어 만들 수 없습니다. 운영 주소로 옮긴 뒤 여기서 직접 만듭니다.</span></p>') +
      card('권한', table(['권한', '할 수 있는 일'], '<tr><td>숫자 읽기</td><td>' + (ASK ? '방문, 접수 건수, 검색·AI 답 숫자를 읽음. 신청하신 분의 이름·연락처·문의 내용은 읽을 수 없음' : '방문과 누름, 검색·AI 답 숫자를 읽음') + '</td></tr><tr><td>초안 보내기</td><td>건강가이드에 글 초안을 승인 대기로 넣음. 바로 싣지는 못함</td></tr>')) +
      card('최근 그로스AX 변경 기록', table(['때', '한 일', '열쇠'], empty(3, '아직 기록이 없습니다.'))));
  }
  function editView() {
    const url = editView.url || '/';
    shell('edit', '문구 수정', '점선으로 둘린 글을 눌러 바로 고칩니다. 칸 밖을 누르면 저장됩니다. 굵게는 Ctrl+B 입니다.',
      '<p class="a-row"><label class="a-check">쪽 <select id="pg">' + pageOpts(url) + '</select></label>' + btn('새 창에서 크게', 'id="big"', 1) + btn('모두 처음 문구로', 'id="resetT"', 1) + '</p><iframe class="a-frame" id="fr" src="' + BASE + url + '?edit=1" title="문구 수정 화면"></iframe><section class="a-card" id="chg"></section>');
    drawChanged();
    $('#pg').onchange = (e) => { editView.url = e.target.value; editView(); };
    $('#big').onclick = () => { window.open(BASE + url + '?edit=1', '_blank'); };
    $('#resetT').onclick = () => confirmBox('고친 문구를 모두 처음 문구로 되돌릴까요?\n진료 페이지와 질문 답에서 고친 글도 함께 돌아갑니다.', () => { put('문구 모두 처음으로', 'texts', null, null); editView(); });
  }
  function syncEdit() { drawChanged(); try { const w = $('#fr').contentWindow; if (w.JP_SYNC) w.JP_SYNC(); } catch (e) {} }
  function drawChanged() {
    const box = $('#chg'); if (!box) return;
    const T = load().texts || {}, ch = Object.keys(T);
    box.innerHTML = '<h2>바뀐 곳 ' + ch.length + '</h2>' + table(['어디', '지금 글', '관리'], ch.map((k) => '<tr><td>' + esc(SEED.editLabels[k] || '그 밖의 글') + '</td><td>' + esc(plain(T[k]).slice(0, 80)) + '</td><td><button type="button" class="a-x" data-bk="' + esc(k) + '">처음 글로</button></td></tr>').join('') || empty(3, '아직 없습니다.'));
    nameCells();
    $$('[data-bk]', box).forEach((b) => { b.onclick = () => { put('처음 글로 · ' + (SEED.editLabels[b.dataset.bk] || ''), 'texts', b.dataset.bk, null); editView(); }; });
  }
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data) { if (e.data.type === 'jungpain-edit') { if (OPS && e.source !== ($('#fr') || {}).contentWindow) OPS.load().then(() => { opsBar(); syncEdit(); }, () => {}); toast(OPS ? when('저장했습니다', ['clinics']) : '저장했습니다'); drawChanged(); } if (e.data.type === 'jungpain-block') toast(e.data.text); } });
  const ID = { popups: 'id', posts: 'id', links: 'code' };
  const BASEV = { texts: {}, hours: Object.fromEntries(SEED.hourRows.map((r) => [r.key, r.v])), footer: SEED.footer, hero: { photo: '', order: SEED.picks.map((_, i) => i) } };
  const LABEL = Object.assign({ addr: '주소', tel: '전화', owner: '대표자', biz: '사업자등록번호', photo: '사진', order: '순서', alt: '사진 설명', cap: '사진 밑 글' }, Object.fromEntries(SEED.hourRows.map((r) => [r.key, r.day])));
  const START = { bio: SEED.bio, nonpay: SEED.nonpay };
  const short = (v) => { const t = plain(v); return t.length > 30 ? t.slice(0, 30) + '…' : t || '빈칸'; };
  const itemName = (i) => short(typeof i === 'string' ? i : (i.pub && i.pub.q) || i.title || i.item || i.name || i.label || i.q || i.text);
  function touched(x) {
    if (x.key != null) return [x.key];
    const id = ID[x.field], bv = BASEV[x.field];
    if (id) { const at = (l, v) => (l || []).find((i) => i[id] === v); return [...new Set((x.before || []).concat(x.after || []).map((i) => i[id]))].filter((v) => J(at(x.before, v)) !== J(at(x.after, v))); }
    if (bv) { const b = Object.assign({}, bv, x.before), a = Object.assign({}, bv, x.after); return [...new Set(Object.keys(b).concat(Object.keys(a)))].filter((k) => J(b[k]) !== J(a[k])); }
    return null;
  }
  function diffText(x) {
    if (!x.field) return '';
    const bv = BASEV[x.field];
    if (x.field === 'texts' && x.key) return short(x.before == null ? SEED.texts0[x.key] : x.before) + ' → ' + short(x.after == null ? SEED.texts0[x.key] : x.after);
    if (x.field === 'texts' || x.field === 'hoursNote') return x.field === 'texts' ? '고친 문구 ' + Object.keys(x.before || {}).length + '곳' : short(x.before) + ' → ' + short(x.after);
    if (bv) { const b = Object.assign({}, bv, x.before), a = Object.assign({}, bv, x.after); return touched(x).map((k) => (['photo', 'order'].includes(k) ? LABEL[k] + ' 바꿈' : LABEL[k] + ' ' + short(b[k]) + ' → ' + short(a[k]))).join(', '); }
    const st = START[x.field] || (x.field === 'lists' ? SEED.lists0[x.key] : []), id = ID[x.field], key = (i) => (id ? i[id] : itemName(i)), B = x.before || st || [], A = x.after || st || [];
    const add = A.filter((i) => !B.some((j) => key(j) === key(i))), rm = B.filter((i) => !A.some((j) => key(j) === key(i))), ch = A.filter((i) => { const j = B.find((q) => key(q) === key(i)); return j && J(j) !== J(i) && !(x.field === 'nonpay' && (j.price || '') === (i.price || '') && (j.date || '') === (i.date || '') && (j.note || '') === (i.note || '') && (j.unit || '') === (i.unit || '') && (j.pub !== false) === (i.pub !== false)); });
    const say2 = (t, l) => (l.length ? t + ': ' + l.slice(0, 3).map(itemName).join(', ') + (l.length > 3 ? ' 외 ' + (l.length - 3) : '') : '');
    const priced = ch.filter((i) => x.field === 'nonpay' && B.find((q) => key(q) === key(i)).price !== i.price).map((i) => itemName(i) + ' ' + (B.find((q) => key(q) === key(i)).price || '빈칸') + ' → ' + (i.price || '빈칸'));
    return [say2('넣음', add), say2('뺌', rm), priced.join(', ') || say2('고침', ch)].filter(Boolean).join(' / ') || (J(A.map(key)) !== J(B.map(key)) ? '순서 바꿈' : '');
  }
  function undo(x) {
    const d = load(), cur = copy(x.key == null ? d[x.field] : (d[x.field] || {})[x.key]), id = ID[x.field], bv = x.key == null ? BASEV[x.field] : null, t = touched(x);
    let v = x.before;
    const gone = (p) => p && !(d.photos || []).some((q) => q.id === p);
    if ((x.field === 'hero' && t.includes('photo') && gone((x.before || {}).photo)) || (x.field === 'popups' && (x.before || []).some((p) => t.includes(p.id) && gone(p.photo)))) { toast('그때 쓰던 사진을 보관함에서 지워 되돌릴 수 없습니다.'); return false; }
    if (id) {
      const B = x.before || [], pos = (i) => { const p = B.findIndex((j) => j[id] === i[id]); return p < 0 ? 1e6 : p; };
      v = cur || [];
      if (!t.length) v = v.slice().sort((a, b) => pos(a) - pos(b));
      t.forEach((k) => { const old = B.find((i) => i[id] === k), at = v.findIndex((i) => i[id] === k); if (!old) { if (at >= 0) v.splice(at, 1); } else if (at >= 0) v[at] = old; else v.splice(Math.min(pos(old), v.length), 0, old); });
    } else if (bv) {
      const b = Object.assign({}, bv, x.before); v = Object.assign({}, bv, cur);
      t.forEach((k) => { if (b[k] === undefined) delete v[k]; else v[k] = b[k]; });
      if (J(v) === J(bv)) v = null;
    }
    return put('되돌림 · ' + logName(x).replace(/^되돌림 · /, ''), x.field, x.key, v, true);
  }
  const logName = (x) => (x.key && SEED.editLabels[x.key] ? x.what.replace(x.key, SEED.editLabels[x.key]) : x.what);
  const AUDIT = { inqStatus: (n) => '상담 신청 상태: ' + n.split(' ').slice(1).join(' '), inqNote: () => '상담 신청 메모', inqDelete: () => '상담 신청 삭제', inqPrune: (n) => '보관 기간이 지난 상담 신청 ' + n + ' 삭제', login: () => '로그인', cfgRequest: () => '홈페이지 반영 요청', published: () => '홈페이지에 반영함', mediaAdd: () => '사진 올림', mediaDel: () => '사진 지움', gxKeyNew: (n) => '외부 연동 열쇠 만듦 · ' + n, gxKeyOff: () => '외부 연동 열쇠 끔' };
  const whose = (a) => { const q = /^inq(Status|Note)/.test(a.action) && (load().inquiries || []).find((x) => x.id === a.note.split(' ')[0]); return q ? fmt(q.t) + '에 들어온 신청' : ''; };
  function logView() {
    if (OPS && !(logView.at > Date.now() - 3000)) { logView.at = Date.now(); OPS.loadLog().then(() => { logView.at = Date.now(); if (location.hash === '#log') logView(); }, () => toast('기록을 불러오지 못했습니다.')); }
    const own = load().log || [], day1 = new Set(), once = (a) => { if (a.action !== 'login') return true; const k = a.actor + a.at.slice(0, 10); return !day1.has(k) && !!day1.add(k); };
    const L = OPS ? own.concat((OPS.state.audits || []).filter((a) => AUDIT[a.action] && once(a)).map((a) => ({ t: a.at, by: a.actor === 'build' ? '담당자' : a.actor === 'keep' ? '자동' : a.actor, what: AUDIT[a.action](a.note), of: whose(a) }))).sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0)) : own, pg = paged('log', L);
    shell('log', '변경 기록', '관리자에서 바꾼 것을 시간 순서로 남깁니다. 되돌리기를 누르면 그 한 건만 바꾸기 전으로 돌아갑니다.',
      table(['때', '누가', '한 일', '바뀐 내용', '관리'], pg.rows.map((x, i) => '<tr><td class="nowrap">' + esc(fmt(x.t)) + '</td><td class="nowrap">' + esc(x.by || '관리자') + '</td><td>' + esc(logName(x)) + '</td><td class="mute">' + esc(x.of || diffText(x)) + '</td><td>' + (x.field ? '<button type="button" class="a-x" data-undo="' + (pg.off + i) + '">되돌리기</button>' : '') + '</td></tr>').join('') || empty(5, '아직 바꾼 것이 없습니다.')) + pg.html);
    bindPager('log');
    $$('[data-undo]').forEach((b) => {
      b.onclick = () => {
        const n = +b.dataset.undo, x = L[n], t = touched(x);
        const later = L.slice(0, n).filter((y) => y.field === x.field && (!t || !t.length || (touched(y) || []).some((k) => t.includes(k))));
        confirmBox('‘' + logName(x) + '’ 전으로 되돌릴까요?' + (diffText(x) ? '\n' + diffText(x) : '') + (later.length ? '\n\n같은 곳을 그 뒤에 바꾼 ' + later.length + '건도 함께 사라집니다.\n' + later.slice(0, 5).map((y) => '· ' + fmt(y.t) + ' ' + logName(y)).join('\n') : ''), () => { if (undo(x) !== false) { logView(); toast('되돌렸습니다'); } });
      };
    });
  }
  const VIEWS = { dash: dashView, asks: asksView, inquiries: inquiriesView, notify: notifyView, guide: guideView, bio: bioView, monitor: monitorView, links: linksView, care: careView, hero: heroView, popup: popupView, nonpay: nonpayView, hours: hoursView, footer: footerView, growthax: growthaxView, edit: editView, log: logView };
  function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }
  function render() {
    if (OPS ? !OPS.token() : sessionStorage.getItem(SESSION) !== '1') return loginView();
    if (OPS && !OPS.state.at) {
      app.innerHTML = '<p class="a-load">불러오는 중입니다</p>';
      OPS.load().then(() => { OPS.state.who = OPS.who(); render(); }, (e) => { if (e.message === 'login') { loginView(); return; } app.innerHTML = '<div class="a-load"><p>서버에서 내용을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.</p>' + btn('다시 불러오기', 'id="rl"') + '</div>'; $('#rl').onclick = render; });
      return;
    }
    if (OPS && location.hash !== '#growthax') growthaxOps.raw = '';
    const m = decodeURIComponent(location.hash.slice(1)).split('/'); let v = ALIAS[m[0]] || m[0];
    if (role() === 'editor' && !EDITOR.includes(v)) v = 'guide';
    if (!VIEWS[v] || (!ASK && (v === 'inquiries' || v === 'notify'))) v = 'dash';
    const same = render.last === location.hash; VIEWS[v](m[1]); if (!same) window.scrollTo(0, 0); render.last = location.hash;
  }
  window.addEventListener('hashchange', () => {
    if (!dirty || location.hash === render.last) { render(); return; }
    const to = location.hash; history.replaceState(null, '', location.pathname + (render.last || '#dash')); leave(() => { if (location.hash === to) render(); else location.hash = to; });
  });
  if (OPS) {
    const HOME = { hours: 'hours', popup: 'popup', hero: 'main', care: 'clinics', bio: 'doctors', guide: 'answers', nonpay: 'pricing', footer: 'hospital', links: 'promo', edit: 'clinics' };
    OPS.on.change = opsBar;
    OPS.on.back = () => { show('저장하지 못했던 내용을 저장했습니다'); drawChanged(); };
    OPS.on.gone = () => { show(WHY.gone, true); if (!dirty && /^#inquiries/.test(location.hash)) render(); };
    const inEdit = () => location.hash === '#edit' && !!$('#fr');
    OPS.on.merged = () => { if (inEdit()) syncEdit(); else if (!dirty) render(); };
    OPS.on.conflict = (why, name, mine) => { if (inEdit()) syncEdit(); else if (!dirty || HOME[location.hash.slice(1).split('/')[0]] === name) { drop(); render(); } show((why === 'conflict' ? OPS.names([name]) + ': ' : '') + (WHY[why] || WHY.fail) + (mine && why !== 'role' ? '\n\n방금 적으신 글: ' + mine : ''), true); };
    OPS.on.login = () => { keysOff(); loginView(); };
    setInterval(() => {
      if (document.hidden || !OPS.token() || !OPS.state.at) return;
      OPS.refresh().then((ch) => { if (ch) opsBar(); if (ch && !dirty && $('#confirm').hidden && !document.activeElement.closest('select,input,textarea') && /^#?(dash|inquiries|monitor.*|links)?$/.test(location.hash)) render(); }, (e) => { if (e.message === 'login') loginView(); });
    }, 60000);
  }
  render();
})();
