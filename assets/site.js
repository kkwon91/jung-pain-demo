// 정마취통증의학과의원 — 사이트 공통 동작(메뉴·막대·주소 복사·문의) + 관리자 데모 값 덮어쓰기(같은 브라우저 localStorage)
(function () {
  'use strict';
  var KEY = 'jungpain.admin.v1';
  var STATS = 'jungpain.stats.v1';
  var SESSION = 'jungpain.admin.session';
  var params = new URLSearchParams(location.search);
  var EDIT = params.get('edit') === '1' || location.hash === '#edit';
  var isAdmin = false;
  try { isAdmin = sessionStorage.getItem(SESSION) === '1'; } catch (e) {}

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // 문구는 굵게·줄바꿈·문단(span.para)만 살린다
  function safeHtml(s) {
    var h = esc(s).replace(/&lt;(\/?)(strong|b)&gt;/g, '<$1strong>').replace(/&lt;br( class=&quot;pc&quot;)?\s*\/?&gt;/g, function (m, pc) { return pc ? '<br class="pc">' : '<br>'; });
    var o = (h.match(/&lt;span class=&quot;para&quot;&gt;/g) || []).length, c = (h.match(/&lt;\/span&gt;/g) || []).length;
    return o && o === c ? h.replace(/&lt;span class=&quot;para&quot;&gt;/g, '<span class="para">').replace(/&lt;\/span&gt;/g, '</span>') : h.replace(/&lt;\/?span.*?&gt;/g, '');
  }
  // 수정 칸의 글에서 위의 것만 남긴다(나머지 태그는 벗기고 글자는 둔다)
  function cleanEdit(el) {
    var c = el.cloneNode(true);
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (x) {
        if (x.nodeType === 3) return;
        if (x.nodeType !== 1) { x.remove(); return; }
        walk(x);
        var t = x.tagName, cls = t === 'BR' && x.className === 'pc' ? 'pc' : t === 'SPAN' && x.classList.contains('para') ? 'para' : '';
        if (t === 'BR' || t === 'STRONG' || t === 'B' || cls) {
          Array.prototype.slice.call(x.attributes).forEach(function (a) { x.removeAttribute(a.name); });
          if (cls) x.className = cls;
          return;
        }
        if ((t === 'DIV' || t === 'P') && x.previousSibling) x.parentNode.insertBefore(document.createElement('br'), x);
        while (x.firstChild) x.parentNode.insertBefore(x.firstChild, x);
        x.remove();
      });
    })(c);
    return c.innerHTML.replace(/&nbsp;/g, ' ').trim();
  }
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  // 한국 시간 날짜(YYYY-MM-DD) — toISOString 은 세계 표준시라 0~9시에 전날이 된다
  function kstDay(t) { return new Date((t || Date.now()) + 9 * 3600e3).toISOString().slice(0, 10); }

  // ── 원장님 확인할 것: 칩을 누르면 할 일 한 문장이 펼쳐진다(휴대폰 포함). 같은 글은 쪽 맨 아래 목록에도 있다
  var CHIP = '.pending[data-ask], .pending-val[data-ask]';
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function openPop(c) {
    var li = document.getElementById('ask-' + c.getAttribute('data-ask'));
    if (!li) return;
    if (pop && pop._for === c) { closePop(); return; }
    closePop();
    pop = document.createElement('div'); pop.className = 'askpop'; pop.setAttribute('role', 'note'); pop._for = c;
    pop.innerHTML = '<b>' + esc(c.getAttribute('data-n') || '') + '</b><span>' + esc(li.textContent) + '</span>';
    document.body.appendChild(pop);
    var r = c.getBoundingClientRect(); var w = Math.min(340, window.innerWidth - 24);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + window.scrollX + 'px';
    // 아래 칸이 모자라면(휴대폰 바닥 단추 줄 포함) 칩 위에 띄운다 — 화면 밖으로 펼쳐지지 않게
    var h = pop.offsetHeight, below = window.innerHeight - r.bottom - 76;
    var top = (h + 6 > below && r.top > h + 12) ? r.top - h - 6 : r.bottom + 6;
    pop.style.top = top + window.scrollY + 'px';
  }
  if (!EDIT) {
    // 칩만 고른다 — 문의 폼도 data-ask 속성을 써서 '[data-ask]' 로 고르면 폼 안의 클릭·Space·Enter 를 모두 가로챈다(검수 2차 높음)
    $$(CHIP).forEach(function (c) {
      if (c.closest('a')) return;                 // 링크 안 칩은 링크가 먼저 — 쪽 맨 아래 목록으로 봄
      c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button');
      c.setAttribute('aria-label', c.textContent + ' — 원장님 확인할 것 ' + (c.getAttribute('data-n') || '') + '번 보기');
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPop(c); } });
    });
    document.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest(CHIP);
      if (c && !c.closest('a')) { e.preventDefault(); openPop(c); return; }
      if (!(e.target.closest && e.target.closest('.askpop'))) closePop();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
    window.addEventListener('resize', closePop);
  }

  // ── 메뉴 서랍
  var drawer = document.getElementById('drawer');
  var menuBtn = document.querySelector('.hd__menu');
  function closeDrawer() { if (!drawer) return; drawer.hidden = true; menuBtn && menuBtn.setAttribute('aria-expanded', 'false'); menuBtn && menuBtn.focus(); }
  if (drawer && menuBtn) {
    menuBtn.addEventListener('click', function () {
      drawer.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
      var f = drawer.querySelector('a, button'); f && f.focus();
    });
    drawer.addEventListener('click', function (e) { if (e.target === drawer || e.target.hasAttribute('data-close')) closeDrawer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });
  }
  // 지금 쪽 탭을 가운데로
  var cur = document.querySelector('.tabs [aria-current="page"]');
  if (cur && cur.parentElement) { var p = cur.parentElement; p.scrollLeft = cur.offsetLeft - (p.clientWidth - cur.offsetWidth) / 2; }

  // ── 아래 막대: 진료시간·오시는 길 구간이 보이면 내림(P13)
  var hideEls = $$('[data-act-hide]');
  if (hideEls.length && 'IntersectionObserver' in window) {
    var seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); });
      document.body.classList.toggle('act-down', seen.size > 0);
    }, { rootMargin: '0px 0px -30% 0px' });
    hideEls.forEach(function (el) { io.observe(el); });
  }

  // ── 주소 복사
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var src = b.parentElement.querySelector('[data-copy-src]');
      var t = src ? src.textContent.trim() : '';
      var done = function () { var o = b.textContent; b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = o; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done); else done();
    });
  });

  // ── 관리자 값 덮어쓰기
  var d = load();
  // 같은 시간인 요일끼리 묶기(lib.mjs weekGroups 와 같은 셈). 공휴일을 모르므로 '오늘 몇 시' 라고 쓰지 않는다
  function weekGroups(h) {
    var N = { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토' }, g = [];
    Object.keys(N).forEach(function (k) {
      if (!h[k]) return;
      var hit = g.filter(function (x) { return x[1] === h[k]; })[0];
      if (hit) hit[0].push(N[k]); else g.push([[N[k]], h[k]]);
    });
    return g.map(function (x) { return [x[0].join('·'), x[1]]; });
  }
  function shortHours(v) { return v.replace(/^0?(\d{1,2}):00–0?(\d{1,2}):00$/, '$1–$2시'); }
  if (d.hours && Object.keys(d.hours).length) {
    $$('[data-bind="hours"] [data-day]').forEach(function (row) {
      var v = d.hours[row.getAttribute('data-day')];
      if (v && v !== row.getAttribute('data-v')) { var dd = row.querySelector('dd'); if (dd) dd.textContent = v; }
    });
    var wg = weekGroups(d.hours);
    if (wg.length) {
      $$('[data-bind="hours-line"]').forEach(function (el) {
        el.innerHTML = wg.map(function (x) { return '<span class="nw">' + esc(x[0] + ' ' + shortHours(x[1])) + '</span>'; }).join(' · ');
      });
      $$('[data-bind="hours-groups"]').forEach(function (el) {
        el.innerHTML = wg.map(function (x) { return '<span class="hfacts__line"><i>' + esc(x[0]) + '</i> ' + esc(x[1]) + '</span>'; }).join('');
      });
    }
  }
  if (d.closure && d.closure.on && d.closure.text) {
    var now = kstDay();
    var inRange = (!d.closure.from || now >= d.closure.from) && (!d.closure.to || now <= d.closure.to);
    if (inRange) $$('[data-bind="closure"]').forEach(function (el) {
      el.innerHTML = '<div class="wrap"><b>휴진 안내</b> ' + esc(d.closure.text) + '</div>'; el.hidden = false;
    });
  }
  if (d.texts) {
    $$('[data-edit]').forEach(function (el) {
      var k = el.getAttribute('data-edit');
      if (d.texts[k] != null) { el.innerHTML = safeHtml(d.texts[k]); el.classList.add('is-changed'); }
    });
  }
  if (d.bio && d.bio.length) {
    $$('[data-bind^="bio-"]').forEach(function (ul) {
      var g = ul.getAttribute('data-bind').slice(4);
      var items = d.bio.filter(function (b) { return b.g === g; });
      if (items.length) ul.innerHTML = items.map(function (b) { return '<li>' + esc(b.text) + '</li>'; }).join('');
    });
  }
  if (d.nonpay && d.nonpay.length) {
    $$('[data-bind="nonpay"] tbody').forEach(function (tb) {
      tb.innerHTML = d.nonpay.map(function (r) {
        return '<tr><th scope="row">' + esc(r.item) + '</th><td>' + esc(r.unit) + '</td><td class="num">' + (r.price ? esc(r.price) : '<span class="pending">금액 알려 주세요</span>') + '</td><td>' + esc(r.note) + '</td></tr>';
      }).join('');
    });
  }
  var pub = (d.posts || []).filter(function (p) { return p.status === 'published'; });
  $$('[data-bind="posts"]').forEach(function (box) {
    if (!pub.length) return;
    var list = box.querySelector('.faq');
    list.innerHTML = pub.map(function (p) {
      return '<div class="faq__item"><h3>' + esc(p.q) + '</h3><p>' + esc(p.a) + '</p><p class="small">원장 승인 ' + esc((p.approvedAt || '').slice(0, 10)) + '</p></div>';
    }).join('');
    box.hidden = false;
  });

  // ── 문구 수정 모드(관리자에서 iframe 으로 엶)
  if (EDIT) {
    if (!isAdmin) {
      var note = document.createElement('div');
      note.className = 'pv'; note.innerHTML = '<div class="wrap">문구 수정은 관리자에 들어간 뒤에 열립니다. <a href="/jung-pain-demo/admin/">관리자</a></div>';
      document.body.insertBefore(note, document.body.firstChild);
    } else {
      document.body.classList.add('is-edit');
      $$('[data-edit]').forEach(function (el) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'false');
        var before = cleanEdit(el);
        el.addEventListener('focus', function () { before = cleanEdit(el); });
        el.addEventListener('blur', function () {
          var html = cleanEdit(el);
          if (html === before) return;
          var dd = load(); dd.texts = dd.texts || {}; dd.log = dd.log || [];
          var k = el.getAttribute('data-edit');
          var prev = dd.texts[k] != null ? dd.texts[k] : before;
          dd.texts[k] = html;
          dd.log.unshift({ t: new Date().toISOString(), what: '문구 수정 · ' + k, page: location.pathname, before: prev, after: html, kind: 'text', key: k });
          save(dd); el.classList.add('is-changed');
          try { parent.postMessage({ type: 'jungpain-edit', key: k }, location.origin); } catch (e) {}
        });
      });
      $$('a').forEach(function (a) {
        a.addEventListener('click', function (e) {
          if (a.closest('[data-edit]')) { e.preventDefault(); return; }
          var h = a.getAttribute('href') || '';
          if (h.charAt(0) === '/' && !/^\/jung-pain-demo\/admin/.test(h)) { e.preventDefault(); location.href = h.split('#')[0] + '?edit=1'; }
        });
      });
    }
  }

  // ── 문의 남기기(데모: 같은 브라우저에 저장 → 관리자 문의 접수함)
  $$('form[data-ask]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.ask__msg');
      // 휴대폰에서는 안내 줄이 바닥 막대 밑에 깔릴 수 있어 화면 가운데로 옮긴다(검수 3차 중간 1)
      var say = function (t) { msg.textContent = t; if (msg.scrollIntoView) msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
      var name = f.name.value.trim(), phone = f.phone.value.trim(), text = f.msg.value.trim();
      if (!name || !phone || !text) { say('이름, 연락처, 문의 내용을 모두 적어 주세요.'); return; }
      if (!/^[0-9\-\s+]{8,20}$/.test(phone)) { say('연락처는 숫자와 - 만 적어 주세요.'); return; }
      if (!f.agree.checked) { say('[필수] 개인정보 수집·이용에 동의해 주세요. 동의하지 않으시면 전화로 물어봐 주세요.'); return; }
      var dd = load(); dd.inquiries = dd.inquiries || [];
      dd.inquiries.unshift({ id: 'q' + Date.now(), t: new Date().toISOString(), name: name.slice(0, 20), phone: phone.slice(0, 20), msg: text.slice(0, 500), health: !!(f.agreeHealth && f.agreeHealth.checked), status: '새 문의', memo: '' });
      save(dd); f.reset();
      say('문의를 받았습니다. 진료시간에 전화드립니다.');
    });
  });

  // ── 누름 세기(이 브라우저 안에서만, 개인정보 없음). 관리자·수정 모드는 세지 않음
  if (!isAdmin && !EDIT) {
    var s; try { s = JSON.parse(localStorage.getItem(STATS) || '{}'); } catch (e) { s = {}; }
    var day = kstDay();
    s[day] = s[day] || { view: 0, tel: 0, map: 0 };
    s[day].view++;  // 쪽 열기(조회수)
    try { if (!sessionStorage.getItem('jungpain.visit')) { s[day].visit = (s[day].visit || 0) + 1; sessionStorage.setItem('jungpain.visit', '1'); } } catch (e) {}  // 방문: 탭 하나에 한 번
    var put = function () { try { localStorage.setItem(STATS, JSON.stringify(s)); } catch (e) {} };
    put();
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-track]');
      if (!a) return;
      var k = a.getAttribute('data-track'); if (k === 'tel' || k === 'map') { s[day][k]++; put(); }
    });
  }

  // 홈 자주 묻는 질문: PC 는 모두 펼침, 휴대폰은 첫 질문만 펼침(문구 기준)
  if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.hfaq details'), function (d, i) { if (i > 0) d.open = false; });
  }
})();
