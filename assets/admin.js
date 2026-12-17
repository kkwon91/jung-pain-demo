// 정마취통증의학과의원 — 원장 혼자 쓰는 관리자(데모). 같은 브라우저 localStorage 로 사이트와 이어짐.
// 운영판에서는 서버 로그인·저장으로 바꾼다(공개 코드에 비밀번호를 두지 않음).
(function () {
  'use strict';
  var KEY = 'jungpain.admin.v1', STATS = 'jungpain.stats.v1', SESSION = 'jungpain.admin.session';
  var SEED = JSON.parse(document.getElementById('seed').textContent);
  var app = document.getElementById('app');

  // ── 의료광고 금칙(관리자 점검용 — 사이트 빌드 점검과 같은 기준)
  var BANNED = [
    ['완치', '좋아질 수 있습니다'], ['무통', '통증을 줄이는 방법을 씁니다'], ['통증 없', '통증을 줄이는 방법을 씁니다'],
    ['부작용 없', '드물게 부작용이 있을 수 있습니다'], ['부작용이 없', '드물게 부작용이 있을 수 있습니다'],
    ['한 번에', '횟수는 진찰 후 상태에 따라 정합니다'], ['재발 없', '다시 아플 수 있어 관리가 필요합니다'],
    ['최고', ''], ['유일', ''], ['최첨단', ''], ['대학병원급', ''], ['명의', ''], ['특효', ''],
    ['반드시 낫', '사람마다 다를 수 있습니다'], ['확실히 낫', '사람마다 다를 수 있습니다'], ['100%', ''],
    ['후기', ''], ['할인', ''], ['이벤트', ''], ['실비 전액', '실손보험 환급은 가입한 약관에 따라 다릅니다'], ['전문 병원', ''], ['통증 전문', '']
  ];
  function check(text) {
    var hits = BANNED.filter(function (b) { return text.indexOf(b[0]) >= 0; });
    var pii = /01[016789][-\s]?\d{3,4}[-\s]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
    return { hits: hits, pii: pii, ok: !hits.length && !pii };
  }

  // 미리 만든 예시 초안(데모는 AI 를 부르지 않음 — 운영판은 구독 도구로 만들고 원장이 승인)
  var DRAFTS = [
    { id: 'd1', q: '대상포진이 나은 뒤에도 신경통이 남으면 진료하나요?', a: '대상포진이 나은 뒤 남은 신경통도 진찰합니다. 아픈 자리와 기간을 진찰한 뒤 상태에 따라 신경차단술 같은 치료를 정합니다. 나아지는 정도는 사람마다 다를 수 있습니다.', basis: '병원 벽 안내판 · 진료 여부 원장님 확인 전', unconfirmed: '대상포진 후 신경통' },
    { id: 'd2', q: '오십견 주사는 몇 번 맞나요?', a: '오십견은 초음파로 어깨를 보고 주사합니다. 대부분 한 번에 좋아지고 부작용 없는 주사입니다.', basis: '어깨 통증 쪽 · 금칙어 예시', fix: '오십견은 초음파로 어깨를 보고 주사합니다. 횟수는 진찰 후 상태에 따라 정하며, 드물게 부작용이 있을 수 있습니다.' },
    { id: 'd3', q: '삼차신경통은 어떤 치료를 하나요?', a: '얼굴 한쪽이 찌르듯 아픈 삼차신경통도 진찰합니다. 진찰 뒤 약물과 신경차단술 가운데 치료를 정하고, 치료 방법과 비용은 진찰 후 먼저 설명합니다.', basis: '병원 벽 안내판 · 진료 여부 원장님 확인 전', unconfirmed: '삼차신경통' }
  ];

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clean(s, max) { return String(s || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max || 300); }
  function now() { return new Date().toISOString(); }
  function kstDay(t) { return new Date((t || Date.now()) + 9 * 3600e3).toISOString().slice(0, 10); }
  function fmt(t) { var d = new Date(t); return d.toLocaleDateString('ko-KR') + ' ' + d.toTimeString().slice(0, 5); }
  function log(d, what, kind, before, after) { d.log = d.log || []; d.log.unshift({ t: now(), what: what, kind: kind, before: before, after: after }); }
  function toast(msg) { var el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 2200); }
  function confirmBox(msg, yes) {
    var box = document.getElementById('confirm');
    box.querySelector('p').textContent = msg; box.hidden = false;
    box.querySelector('[data-yes]').onclick = function () { box.hidden = true; yes(); };
    box.querySelector('[data-no]').onclick = function () { box.hidden = true; };
  }
  function sha256(s) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }

  // ── 로그인
  function loginView() {
    app.innerHTML = '<div class="login"><h1>정마취통증의학과의원<small>관리자</small></h1>' +
      '<form id="lf"><label>아이디<input name="id" autocomplete="username" required></label>' +
      '<label>비밀번호<input name="pw" type="password" autocomplete="current-password" required></label>' +
      '<button class="a-btn" type="submit">들어가기</button><p class="a-err" role="alert"></p></form>' +
      '<p class="a-note">바꾼 내용은 이 브라우저에만 저장되고, 같은 브라우저로 연 홈페이지에 바로 보입니다(시안용 저장 방식).</p></div>';
    document.getElementById('lf').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      sha256(f.id.value.trim() + ':' + f.pw.value).then(function (h) {
        if (h === SEED.auth) { sessionStorage.setItem(SESSION, '1'); render('inbox'); }
        else f.querySelector('.a-err').textContent = '아이디 또는 비밀번호가 맞지 않습니다.';
      });
    });
  }

  var MENU = [
    ['inbox', '문의 접수함'], ['hours', '진료시간'], ['closure', '임시 휴진 공지'], ['edit', '문구 수정'],
    ['bio', '원장 약력'], ['drafts', '진료 글 초안 승인'], ['nonpay', '비급여 표'], ['stats', '방문·전화 누름'], ['log', '변경 기록']
  ];
  function todo(d) {
    var keys = SEED.hourRows.map(function (r) { return r.key; });
    var empty = keys.filter(function (k) { return !(d.hours && d.hours[k]); }).length;
    var newQ = (d.inquiries || []).filter(function (q) { return q.status === '새 문의'; }).length;
    var drafts = DRAFTS.filter(function (x) { return !((d.posts || []).some(function (p) { return p.id === x.id; })); }).length;
    var out = [];
    if (newQ) out.push('새 문의 ' + newQ + '건에 전화하기');
    if (empty) out.push('진료시간 칸 ' + empty + '개 채우기');
    if (drafts) out.push('진료 글 초안 ' + drafts + '개 보기');
    return out.length ? out.join(' · ') : '할 일 없음';
  }

  function shell(view, inner) {
    var d = load();
    app.innerHTML = '<div class="a-wrap"><aside class="a-side"><p class="a-brand">정마취통증의학과의원<small>관리자</small></p><nav>' +
      MENU.map(function (m) { return '<a href="#' + m[0] + '"' + (m[0] === view ? ' aria-current="page"' : '') + '>' + m[1] + '</a>'; }).join('') +
      '</nav><p class="a-side__foot"><a href="/jung-pain-demo/" target="_blank" rel="noopener">홈페이지 열기</a><button type="button" id="logout">나가기</button></p></aside>' +
      '<main class="a-main"><p class="a-todo"><b>지금 하실 일</b> ' + esc(todo(d)) + '</p>' + inner + '</main></div>';
    document.getElementById('logout').onclick = function () { sessionStorage.removeItem(SESSION); location.hash = ''; loginView(); };
  }

  // ── 문의 접수함
  var EXAMPLE_Q = [
    { id: 'ex1', t: '2026-12-14T10:12:00', name: '김○○ (예시)', phone: '010-****-1234', msg: '허리가 아파서 주사 치료 받고 싶은데 예약해야 하나요?', status: '연락함', memo: '12/14 통화, 다음 날 오전 방문', example: true },
    { id: 'ex2', t: '2026-12-13T16:40:00', name: '이○○ (예시)', phone: '010-****-5678', msg: '어깨 체외충격파 비용이 궁금합니다.', status: '완료', memo: '', example: true }
  ];
  var STATUSES = ['새 문의', '연락함', '완료', '취소'];
  function inboxView() {
    var d = load(); var list = (d.inquiries || []).concat(EXAMPLE_Q);
    var rows = list.map(function (q) {
      return '<tr data-id="' + esc(q.id) + '"><td>' + esc(fmt(q.t)) + '</td><td>' + esc(q.name) + (q.example ? ' <span class="ex">예시</span>' : '') + '<br><span class="mute">' + esc(q.phone) + '</span></td><td class="msg">' + esc(q.msg) + (q.health ? '<br><span class="mute">건강 정보 동의함</span>' : '') + '</td>' +
        '<td><select data-st' + (q.example ? ' disabled' : '') + '>' + STATUSES.map(function (s) { return '<option' + (s === q.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td>' +
        '<td><input data-memo value="' + esc(q.memo) + '" maxlength="200"' + (q.example ? ' disabled' : '') + '></td></tr>';
    }).join('');
    shell('inbox', '<h1>문의 접수함</h1><p class="a-lead">홈페이지 ‘문의 남기기’로 들어온 문의입니다. 전화한 뒤 상태를 바꾸고 메모를 남깁니다.</p>' +
      '<div class="a-tablewrap"><table class="a-table"><thead><tr><th>받은 때</th><th>이름·연락처</th><th>내용</th><th>상태</th><th>메모</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="a-row"><button class="a-btn a-btn--line" id="csv">CSV 내려받기</button> <a href="/jung-pain-demo/hours/#ask" target="_blank" rel="noopener">홈페이지 문의 남기기 열기</a></p>');
    app.querySelectorAll('tr[data-id]').forEach(function (tr) {
      var id = tr.getAttribute('data-id');
      var upd = function (field, val) {
        var dd = load(); var q = (dd.inquiries || []).find(function (x) { return x.id === id; }); if (!q) return;
        var before = q[field]; q[field] = val; log(dd, '문의 ' + (field === 'status' ? '상태 ' : '메모 ') + '· ' + q.name, 'inquiry', before, val); save(dd); toast('저장했습니다');
      };
      var st = tr.querySelector('[data-st]'); st && st.addEventListener('change', function () { upd('status', st.value); });
      var memo = tr.querySelector('[data-memo]'); memo && memo.addEventListener('change', function () { upd('memo', clean(memo.value, 200)); });
    });
    document.getElementById('csv').onclick = function () {
      var lines = [['받은 때', '이름', '연락처', '내용', '상태', '메모']].concat(list.map(function (q) { return [fmt(q.t), q.name, q.phone, q.msg, q.status, q.memo]; }));
      var csv = '﻿' + lines.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '문의접수함.csv'; a.click();
    };
  }

  // ── 진료시간
  function hoursView() {
    var d = load(); var h = d.hours || {};
    var rows = SEED.hourRows.map(function (r) {
      return '<label class="a-hrow"><span>' + esc(r.day) + '</span><input name="' + r.key + '" value="' + esc(h[r.key] || '') + '" placeholder="' + esc(r.ph) + '" maxlength="40"></label>';
    }).join('');
    shell('hours', '<h1>진료시간</h1><p class="a-lead">공공 정보와 병원 안 진료시간 판이 서로 달라 홈페이지 진료시간 칸을 비워 두었습니다. 맞는 시간을 넣고 저장하면 진료시간표와 맨 위 한 줄에 바로 보입니다.</p>' +
      '<form id="hf" class="a-form">' + rows + '<p class="a-row"><button class="a-btn" type="submit">저장</button> <button class="a-btn a-btn--line" type="button" id="hreset">모두 비우기</button></p></form>' +
      '<p class="a-note">적는 꼴: 00:00–00:00 · 휴진. 네이버 플레이스·카카오맵에도 같은 글자로 넣어야 AI 답이 한 가지로 나옵니다.</p>');
    document.getElementById('hf').addEventListener('submit', function (e) {
      e.preventDefault(); var dd = load(); var before = dd.hours || {}; var after = {};
      SEED.hourRows.forEach(function (r) { var v = clean(e.target[r.key].value, 40); if (v) after[r.key] = v; });
      dd.hours = after; log(dd, '진료시간 저장', 'hours', before, after); save(dd); toast('저장했습니다'); hoursView();
    });
    document.getElementById('hreset').onclick = function () {
      confirmBox('진료시간 칸을 모두 비울까요?', function () { var dd = load(); log(dd, '진료시간 비움', 'hours', dd.hours || {}, {}); dd.hours = {}; save(dd); hoursView(); });
    };
  }

  // ── 임시 휴진 공지(글자 공지 — 첫 화면을 덮는 그림 팝업은 쓰지 않음)
  function closureView() {
    var d = load(); var c = d.closure || {};
    shell('closure', '<h1>임시 휴진 공지</h1><p class="a-lead">모든 쪽 맨 위에 글자 한 줄로 보입니다. 기간이 지나면 저절로 내려갑니다.</p>' +
      '<form id="cf" class="a-form"><label>공지 글<input name="text" value="' + esc(c.text || '') + '" maxlength="120" placeholder="예: 12월 24일(목) 오후는 학회 참석으로 휴진합니다."></label>' +
      '<div class="a-2"><label>시작일<input type="date" name="from" value="' + esc(c.from || '') + '"></label><label>끝나는 날<input type="date" name="to" value="' + esc(c.to || '') + '"></label></div>' +
      '<label class="a-check"><input type="checkbox" name="on"' + (c.on ? ' checked' : '') + '> 홈페이지에 보이기</label>' +
      '<p class="a-row"><button class="a-btn" type="submit">저장</button></p></form>' +
      '<div class="a-preview"><p class="mute">미리 보기</p><div class="a-closure">' + (c.text ? '<b>휴진 안내</b> ' + esc(c.text) : '공지 글을 넣으면 이렇게 보입니다.') + '</div></div>');
    document.getElementById('cf').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; var dd = load(); var before = dd.closure || {};
      var after = { text: clean(f.text.value, 120), from: f.from.value, to: f.to.value, on: f.on.checked };
      dd.closure = after; log(dd, '임시 휴진 공지 ' + (after.on ? '켬' : '끔'), 'closure', before, after); save(dd); toast('저장했습니다'); closureView();
    });
  }

  // ── 문구 수정(홈페이지를 그대로 띄워 점선 칸을 눌러 고침)
  function editView() {
    var d = load(); var url = editView.url || '/jung-pain-demo/';
    var changed = Object.keys(d.texts || {});
    shell('edit', '<h1>문구 수정</h1><p class="a-lead">점선으로 둘린 글을 눌러 바로 고칩니다. 칸 밖을 누르면 저장됩니다. 굵게는 <b>Ctrl+B</b>.</p>' +
      '<p class="a-row"><label>쪽 <select id="pg">' + SEED.pages.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === url ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select></label>' +
      ' <button class="a-btn a-btn--line" id="big">새 창에서 크게</button> <button class="a-btn a-btn--line" id="resetT">모두 처음 문구로</button></p>' +
      '<iframe class="a-frame" id="fr" src="' + url + '?edit=1" title="문구 수정 화면"></iframe>' +
      '<h2>바뀐 곳 ' + changed.length + '</h2><ul class="a-list">' + (changed.length ? changed.map(function (k) { return '<li><b>' + esc(SEED.editLabels[k] || k) + '</b> ' + esc(String(d.texts[k]).replace(/<[^>]+>/g, '').slice(0, 80)) + '</li>'; }).join('') : '<li class="mute">아직 없음</li>') + '</ul>');
    document.getElementById('pg').onchange = function (e) { editView.url = e.target.value; editView(); };
    document.getElementById('big').onclick = function () { window.open(url + '?edit=1', '_blank'); };
    document.getElementById('resetT').onclick = function () {
      confirmBox('고친 문구를 모두 처음 문구로 되돌릴까요?', function () { var dd = load(); log(dd, '문구 모두 처음으로', 'texts', dd.texts || {}, {}); dd.texts = {}; save(dd); editView(); });
    };
  }
  window.addEventListener('message', function (e) {
    if (e.origin === location.origin && e.data && e.data.type === 'jungpain-edit') toast('저장했습니다');
  });

  // ── 원장 약력
  function bioView() {
    var d = load(); var list = d.bio || SEED.bio.map(function (b) { return { g: b.g, text: b.text }; });
    var groups = SEED.bioGroups;
    var body = Object.keys(groups).map(function (g) {
      return '<fieldset class="a-bio" data-g="' + g + '"><legend>' + esc(groups[g]) + '</legend>' +
        list.filter(function (b) { return b.g === g; }).map(function (b) { return '<div class="a-bio__row"><input value="' + esc(b.text) + '" maxlength="120"><button type="button" class="a-x" title="빼기">빼기</button></div>'; }).join('') +
        '<button type="button" class="a-btn a-btn--line a-add">줄 더하기</button></fieldset>';
    }).join('');
    shell('bio', '<h1>원장 약력</h1><p class="a-lead">원장님이 보내 주신 13줄을 네 묶음으로 나눠 실었습니다. 그 가운데 자격 3줄(FIPP·CIPS·RMSK)은 ‘전문의’를 복지부 전문과목에만 쓸 수 있어 이름을 바꿔 실었습니다. 학력은 싣지 않습니다. 학회 정식 이름이 다르면 여기서 고칩니다.</p><form id="bf" class="a-form">' + body +
      '<p class="a-row"><button class="a-btn" type="submit">저장</button> <button class="a-btn a-btn--line" type="button" id="breset">처음 넣은 판으로</button></p></form>' +
      '<h2>받은 원문 13줄(고칠 수 없음 · 받은 순서 그대로)</h2><ol class="a-raw">' + SEED.bioRaw.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>');
    app.querySelectorAll('.a-add').forEach(function (b) { b.onclick = function () { var row = document.createElement('div'); row.className = 'a-bio__row'; row.innerHTML = '<input maxlength="120"><button type="button" class="a-x">빼기</button>'; b.before(row); }; });
    app.addEventListener('click', function (e) { if (e.target.classList && e.target.classList.contains('a-x')) e.target.parentElement.remove(); });
    document.getElementById('bf').addEventListener('submit', function (e) {
      e.preventDefault(); var dd = load(); var before = dd.bio || null; var after = [];
      app.querySelectorAll('.a-bio').forEach(function (fs) { var g = fs.getAttribute('data-g'); fs.querySelectorAll('input').forEach(function (i) { var v = clean(i.value, 120); if (v) after.push({ g: g, text: v }); }); });
      // 허용 문구('마취통증의학과 전문의')를 지운 나머지 글에 '전문의'가 남으면 막는다(C-45)
      var bad = after.filter(function (b) { var t = b.text.replace(/마취통증의학과\s*전문의/g, ''); return /전문\s*의(사)?|專門/.test(t); });
      if (bad.length) { toast('자격 이름에 ‘전문의·전문 의사’를 붙이지 않습니다: ' + bad[0].text); return; }
      // 약력도 진료 글과 같은 금칙 목록을 댄다('통증 전문' 같은 말 — C-45 보강, 검수 2차)
      var ban = after.map(function (b) { return [b, check(b.text)]; }).filter(function (x) { return x[1].hits.length; });
      if (ban.length) { toast('약력에 쓸 수 없는 말이 있습니다 — ‘' + ban[0][1].hits[0][0] + '’: ' + ban[0][0].text); return; }
      dd.bio = after; log(dd, '원장 약력 저장(' + after.length + '줄)', 'bio', before, after); save(dd); toast('저장했습니다');
    });
    document.getElementById('breset').onclick = function () { confirmBox('처음 넣은 판으로 되돌릴까요?', function () { var dd = load(); log(dd, '원장 약력 처음 넣은 판으로', 'bio', dd.bio || null, null); delete dd.bio; save(dd); bioView(); }); };
  }

  // ── 진료 글 초안 → 원장 승인
  function chkHtml(c, x, conf) {
    if (c.ok && !conf) return '<p class="bad">아직 게시할 수 없습니다 — ' + esc(x.unconfirmed) + '을(를) 지금 진료하는지 원장님 확인이 먼저입니다. 아래 칸에 표시해 주세요.</p>';
    return c.ok ? '<p class="ok">점검 통과 — 금칙어 없음, 개인정보 없음' + (x && x.unconfirmed ? ', 진료 여부 원장님 확인함' : '') + '</p>' :
      '<p class="bad">게시할 수 없습니다 — ' + c.hits.map(function (h) { return '‘' + esc(h[0]) + '’'; }).join(', ') + (c.pii ? (c.hits.length ? ' · ' : '') + '전화번호·이메일로 보이는 글자' : '') + '</p>';
  }
  function draftsView() {
    var d = load(); var posts = d.posts || [];
    var cards = DRAFTS.map(function (x) {
      var p = posts.find(function (pp) { return pp.id === x.id; }) || {};
      var text = p.a || x.a; var c = check(x.q + ' ' + text); var conf = !x.unconfirmed || p.confirmed;
      var st = p.status === 'published' ? '<span class="ok">게시함 ' + esc((p.approvedAt || '').slice(0, 10)) + '</span>' : p.status === 'rejected' ? '<span class="mute">보류</span>' : '';
      return '<article class="a-draft" data-id="' + x.id + '"><p class="mute">미리 만든 예시 초안 · 근거: ' + esc(x.basis) + '</p>' +
        '<h3>' + esc(x.q) + '</h3><textarea rows="4" maxlength="600">' + esc(text) + '</textarea>' +
        '<div data-chk>' + chkHtml(c, x, conf) + '</div>' + (x.fix ? '<button type="button" class="a-btn a-btn--line" data-fix' + (c.ok ? ' hidden' : '') + '>추천 문장으로 바꾸기</button>' : '') +
        (x.unconfirmed ? '<label class="a-check"><input type="checkbox" data-conf' + (p.confirmed ? ' checked' : '') + '> ' + esc(x.unconfirmed) + '을(를) 지금 진료하고 있습니다(원장님 확인)</label>' : '') +
        '<p class="a-row"><button type="button" class="a-btn" data-ok' + (c.ok && conf && p.status !== 'published' ? '' : ' disabled') + '>승인하고 게시</button> <button type="button" class="a-btn a-btn--line" data-no>보류</button> ' + st + '</p></article>';
    }).join('');
    shell('drafts', '<h1>진료 글 초안 승인</h1><p class="a-lead">환자들이 묻는 질문으로 진료 글 초안을 만들어 두면, 원장님이 읽고 고친 뒤 승인한 것만 ‘자주 묻는 질문’에 올라갑니다. 진료비·부작용·원장 소견은 초안을 만들지 않고 원장님이 직접 씁니다.</p>' + cards +
      '<p class="a-note">데모에서는 미리 만든 초안을 보여 줍니다. 운영판에서는 병원 계정의 구독 도구로 초안을 만들고, 회사 비용이 드는 AI 호출은 쓰지 않습니다.</p>');
    app.querySelectorAll('.a-draft').forEach(function (card) {
      var id = card.getAttribute('data-id'); var x = DRAFTS.find(function (z) { return z.id === id; });
      var ta = card.querySelector('textarea');
      var cf = card.querySelector('[data-conf]');
      var isConf = function () { return !x.unconfirmed || (cf && cf.checked); };
      var recheck = function () {
        var c = check(x.q + ' ' + ta.value); var okBtn = card.querySelector('[data-ok]'); okBtn.disabled = !(c.ok && isConf());
        card.querySelector('[data-chk]').innerHTML = chkHtml(c, x, isConf());
        var fb = card.querySelector('[data-fix]'); if (fb) fb.hidden = c.ok;
      };
      ta.addEventListener('input', recheck);
      if (cf) cf.addEventListener('change', function () {
        var dd = load(); dd.posts = dd.posts || []; var p = dd.posts.find(function (pp) { return pp.id === id; });
        if (!p) { p = { id: id, q: x.q }; dd.posts.push(p); }
        p.confirmed = cf.checked; log(dd, '진료 여부 원장님 확인 ' + (cf.checked ? '표시' : '지움') + ' · ' + x.unconfirmed, 'post', null, cf.checked); save(dd); recheck();
      });
      var fx = card.querySelector('[data-fix]'); if (fx) fx.onclick = function () { ta.value = x.fix; ta.dispatchEvent(new Event('input')); var dd = load(); dd.posts = dd.posts || []; var p = dd.posts.find(function (pp) { return pp.id === id; }); if (!p) { p = { id: id, q: x.q }; dd.posts.push(p); } p.a = x.fix; save(dd); draftsView(); };
      card.querySelector('[data-ok]').onclick = function () {
        var text = clean(ta.value, 600); if (!check(x.q + ' ' + text).ok || !isConf()) return;
        var dd = load(); dd.posts = dd.posts || []; var p = dd.posts.find(function (pp) { return pp.id === id; });
        if (!p) { p = { id: id, q: x.q }; dd.posts.push(p); }
        var before = p.status || '초안'; p.a = text; p.status = 'published'; p.approvedAt = now();
        log(dd, '진료 글 게시 · ' + x.q, 'post', before, 'published'); save(dd); toast('자주 묻는 질문에 올렸습니다'); draftsView();
      };
      card.querySelector('[data-no]').onclick = function () {
        var dd = load(); dd.posts = dd.posts || []; var p = dd.posts.find(function (pp) { return pp.id === id; });
        if (!p) { p = { id: id, q: x.q }; dd.posts.push(p); } var before = p.status || '초안'; p.status = 'rejected';
        log(dd, '진료 글 보류 · ' + x.q, 'post', before, 'rejected'); save(dd); draftsView();
      };
    });
  }

  // ── 비급여 표
  function nonpayView() {
    var d = load(); var rows = d.nonpay || SEED.nonpay;
    var tr = function (r) { return '<tr><td><input data-k="item" value="' + esc(r.item) + '" maxlength="60"></td><td><input data-k="unit" value="' + esc(r.unit) + '" maxlength="10"></td><td><input data-k="price" value="' + esc(r.price || '') + '" maxlength="20" placeholder="예: 50,000원" inputmode="numeric"></td><td><input data-k="note" value="' + esc(r.note) + '" maxlength="60"></td><td><button type="button" class="a-x">빼기</button></td></tr>'; };
    shell('nonpay', '<h1>비급여 표</h1><p class="a-lead">홈페이지 ‘비용 안내’ 표에 글자로 보입니다. 금액을 비워 두면 ‘금액 알려 주세요’ 칸으로 나옵니다. 실손보험으로 얼마를 돌려받는다는 문구는 넣지 않습니다.</p>' +
      '<div class="a-tablewrap"><table class="a-table a-np"><thead><tr><th>항목</th><th>단위</th><th>금액</th><th>비고</th><th></th></tr></thead><tbody>' + rows.map(tr).join('') + '</tbody></table></div>' +
      '<p class="a-row"><button class="a-btn a-btn--line" id="nadd">줄 더하기</button> <button class="a-btn" id="nsave">저장</button></p>');
    var tb = app.querySelector('.a-np tbody');
    tb.addEventListener('click', function (e) { if (e.target.classList.contains('a-x')) e.target.closest('tr').remove(); });
    document.getElementById('nadd').onclick = function () { tb.insertAdjacentHTML('beforeend', tr({ item: '', unit: '1회', price: '', note: '' })); };
    document.getElementById('nsave').onclick = function () {
      var after = Array.prototype.map.call(tb.querySelectorAll('tr'), function (r) { var o = {}; r.querySelectorAll('input').forEach(function (i) { o[i.getAttribute('data-k')] = clean(i.value, 60); }); return o; }).filter(function (o) { return o.item; });
      var bad = after.filter(function (o) { return !check(o.item + ' ' + o.note).ok; });
      if (bad.length) { toast('쓸 수 없는 말이 있습니다: ' + bad[0].item); return; }
      var dd = load(); log(dd, '비급여 표 저장(' + after.length + '줄)', 'nonpay', dd.nonpay || null, after); dd.nonpay = after; save(dd); toast('저장했습니다');
    };
  }

  // ── 방문·전화 누름(예시 ↔ 실제 기록)
  function rng(seed) { return function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }
  function statsView() {
    var real = statsView.real;
    var days = [], r = rng(1215);
    for (var i = 27; i >= 0; i--) {
      var dt = new Date(Date.now() - i * 864e5); var wd = dt.getDay();
      var base = wd === 0 ? 12 : wd === 6 ? 26 : 38;
      var v = Math.round(base + r() * 18); var tel = Math.round(v * (0.08 + r() * 0.05)); var map = Math.round(v * (0.05 + r() * 0.04));
      days.push({ d: kstDay(dt.getTime()), view: v, tel: tel, map: map });
    }
    if (real) {
      var s; try { s = JSON.parse(localStorage.getItem(STATS) || '{}'); } catch (e) { s = {}; }
      days = days.map(function (x) { var y = s[x.d] || { view: 0, tel: 0, map: 0 }; return { d: x.d, view: y.view, tel: y.tel, map: y.map }; });
    }
    var EX = real ? '' : ' <span class="ex">예시</span>';
    var sum = function (k) { return days.reduce(function (a, b) { return a + b[k]; }, 0); };
    var V = sum('view'), T = sum('tel'), M = sum('map');
    var max = Math.max.apply(null, days.map(function (x) { return x.view; }).concat([1]));
    var W = 720, H = 180, step = W / (days.length - 1);
    var pts = function (k) { return days.map(function (x, i) { return (i * step).toFixed(1) + ',' + (H - (x[k] / max) * (H - 10)).toFixed(1); }).join(' '); };
    var svg = '<svg class="a-chart" viewBox="0 0 ' + W + ' ' + (H + 22) + '" role="img" aria-label="최근 28일 방문과 전화 누름">' +
      '<line x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '" stroke="#CDD2D8"/>' +
      '<polyline fill="none" stroke="#405050" stroke-width="2" points="' + pts('view') + '"/>' +
      '<polyline fill="none" stroke="#111418" stroke-width="1.5" stroke-dasharray="4 3" points="' + pts('tel') + '"/>' +
      '<text x="0" y="' + (H + 18) + '" font-size="12" fill="#545D68">' + days[0].d.slice(5) + '</text><text x="' + W + '" y="' + (H + 18) + '" font-size="12" fill="#545D68" text-anchor="end">' + days[days.length - 1].d.slice(5) + '</text></svg>';
    var src = real ? [] : [['네이버 검색', 0.41], ['지도 앱(네이버·카카오)', 0.22], ['구글 검색', 0.14], ['AI 답변(ChatGPT 등)', 0.06], ['직접 들어옴', 0.17]];
    var funnel = real ? null : [['홈페이지 방문', V], ['진료 쪽 보기', Math.round(V * 0.46)], ['진료시간·오시는 길 보기', Math.round(V * 0.31)], ['전화·길찾기 누름', T + M]];
    shell('stats', '<h1>방문·전화 누름</h1>' +
      '<p class="a-row"><label class="a-check"><input type="checkbox" id="real"' + (real ? ' checked' : '') + '> 이 브라우저에서 센 실제 기록만 보기</label>' + (real ? '' : ' <span class="ex">예시 데이터</span>') + '</p>' +
      '<div class="a-kpi"><div><span>방문' + EX + '</span><b>' + V.toLocaleString() + '</b></div><div><span>전화 누름' + EX + '</span><b>' + T + '</b></div><div><span>길찾기 누름' + EX + '</span><b>' + M + '</b></div><div><span>방문 100명당 전화' + EX + '</span><b>' + (V ? (T / V * 100).toFixed(1) : '0') + '</b></div></div>' +
      '<h2>최근 28일' + EX + '</h2>' + svg + '<p class="a-legend"><i class="l1"></i>방문 <i class="l2"></i>전화 누름</p>' +
      (funnel ? '<h2>어디까지 보고 나가나' + EX + '</h2><div class="a-funnel">' + funnel.map(function (f) { return '<div><span>' + f[0] + '</span><i style="width:' + Math.max(4, f[1] / V * 100).toFixed(0) + '%"></i><b>' + f[1].toLocaleString() + '</b></div>'; }).join('') + '</div>' +
        '<p class="a-so"><b>그래서 할 일</b> 진료시간·오시는 길까지 본 사람의 절반 가까이가 전화를 누릅니다(예시). 진료시간 칸이 비어 있으면 이 단계에서 많이 빠지니, 진료시간부터 채워 주세요.</p>' +
        '<h2>들어온 곳' + EX + '</h2><table class="a-table"><thead><tr><th>들어온 곳</th><th>방문</th><th>비율</th></tr></thead><tbody>' + src.map(function (s2) { return '<tr><td>' + s2[0] + '</td><td>' + Math.round(V * s2[1]).toLocaleString() + '</td><td>' + Math.round(s2[1] * 100) + '%</td></tr>'; }).join('') + '</tbody></table>' : '<p class="a-note">실제 기록은 이 브라우저에서 홈페이지를 연 횟수와 전화·길찾기를 누른 횟수만 셉니다. 운영판은 서버에서 모든 방문을 셉니다(개인정보 없이).</p>'));
    document.getElementById('real').onchange = function (e) { statsView.real = e.target.checked; statsView(); };
  }

  // ── 변경 기록(되돌리기)
  function logView() {
    var d = load(); var L = d.log || [];
    shell('log', '<h1>변경 기록</h1><p class="a-lead">관리자에서 바꾼 것을 시간 순서로 남깁니다. 잘못 바꿨으면 ‘되돌리기’를 누릅니다.</p>' +
      (L.length ? '<div class="a-tablewrap"><table class="a-table"><thead><tr><th>때</th><th>바꾼 것</th><th></th></tr></thead><tbody>' + L.map(function (x, i) {
        return '<tr><td>' + esc(fmt(x.t)) + '</td><td>' + esc(x.what) + '</td><td>' + (['hours', 'closure', 'bio', 'nonpay', 'texts', 'text'].indexOf(x.kind) >= 0 ? '<button class="a-btn a-btn--line" data-undo="' + i + '">되돌리기</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="mute">아직 바꾼 것이 없습니다.</p>'));
    app.querySelectorAll('[data-undo]').forEach(function (b) {
      b.onclick = function () {
        var dd = load(); var x = dd.log[+b.getAttribute('data-undo')];
        confirmBox('‘' + x.what + '’ 이전으로 되돌릴까요?', function () {
          var field = { hours: 'hours', closure: 'closure', bio: 'bio', nonpay: 'nonpay', texts: 'texts' }[x.kind];
          if (x.kind === 'text') { dd.texts = dd.texts || {}; if (x.before == null) delete dd.texts[x.key]; else dd.texts[x.key] = x.before; }
          else if (field) { if (x.before == null) delete dd[field]; else dd[field] = x.before; }
          log(dd, '되돌림 · ' + x.what, 'undo', null, null); save(dd); toast('되돌렸습니다'); logView();
        });
      };
    });
  }

  var VIEWS = { inbox: inboxView, hours: hoursView, closure: closureView, edit: editView, bio: bioView, drafts: draftsView, nonpay: nonpayView, stats: statsView, log: logView };
  function render(v) { (VIEWS[v] || inboxView)(); window.scrollTo(0, 0); }
  window.addEventListener('hashchange', function () { if (sessionStorage.getItem(SESSION) === '1') render(location.hash.slice(1)); });
  if (sessionStorage.getItem(SESSION) === '1') render(location.hash.slice(1) || 'inbox'); else loginView();
})();
