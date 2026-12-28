(function () {
  'use strict';
  var me = document.querySelector('script[src*="/assets/site.js"]');
  var BASE = me ? me.getAttribute('src').split('/assets/site.js')[0] : '';
  var PAGE = document.body.getAttribute('data-page') || '/';
  var KEY = 'jungpain.admin.v1';
  var STATS = 'jungpain.stats.v1';
  var SESSION = 'jungpain.admin.session', ROLE = 'jungpain.admin.role';
  var params = new URLSearchParams(location.search);
  var EDIT = params.get('edit') === '1' || location.hash === '#edit';
  var isAdmin = false;
  try { isAdmin = sessionStorage.getItem(SESSION) === '1' && sessionStorage.getItem(ROLE) !== 'editor'; } catch (e) {}
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function safeHtml(s) {
    var h = esc(s).replace(/&lt;(\/?)(strong|b)&gt;/g, '<$1strong>').replace(/&lt;br( class=&quot;pc&quot;)?\s*\/?&gt;/g, function (m, pc) { return pc ? '<br class="pc">' : '<br>'; });
    var o = (h.match(/&lt;span class=&quot;para&quot;&gt;/g) || []).length, c = (h.match(/&lt;\/span&gt;/g) || []).length;
    return o && o === c ? h.replace(/&lt;span class=&quot;para&quot;&gt;/g, '<span class="para">').replace(/&lt;\/span&gt;/g, '</span>') : h.replace(/&lt;\/?span.*?&gt;/g, '');
  }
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
    return c.innerHTML.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  }
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function kstDay(t) { return new Date((t || Date.now()) + 9 * 3600e3).toISOString().slice(0, 10); }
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
    var h = pop.offsetHeight, below = window.innerHeight - r.bottom - 76;
    var top = (h + 6 > below && r.top > h + 12) ? r.top - h - 6 : r.bottom + 6;
    pop.style.top = top + window.scrollY + 'px';
  }
  if (!EDIT) {
    $$(CHIP).forEach(function (c) {
      if (c.closest('a')) return;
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
  var cur = document.querySelector('.tabs [aria-current="page"]');
  if (cur && cur.parentElement) { var p = cur.parentElement; p.scrollLeft = cur.offsetLeft - (p.clientWidth - cur.offsetWidth) / 2; }
  var hideEls = $$('[data-act-hide]');
  if (hideEls.length && 'IntersectionObserver' in window) {
    var seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); });
      document.body.classList.toggle('act-down', seen.size > 0);
    }, { rootMargin: '0px 0px -30% 0px' });
    hideEls.forEach(function (el) { io.observe(el); });
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var src = b.parentElement.querySelector('[data-copy-src]');
      var t = src ? src.textContent.trim() : '';
      var done = function () { var o = b.textContent; b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = o; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done); else done();
    });
  });
  var d = load();
  var ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function weekGroups(h, names, sep) {
    var N = names || ['월', '화', '수', '목', '금', '토'], g = [];
    ORDER.forEach(function (k, i) {
      if (!h[k]) return;
      var hit = g.filter(function (x) { return x[1] === h[k]; })[0];
      if (hit) hit[0].push(N[i]); else g.push([[N[i]], h[k]]);
    });
    return g.map(function (x) { return [x[0].join(sep || '·'), x[1]]; });
  }
  function shortHours(v) { return v.replace(/^0?(\d{1,2}):00–0?(\d{1,2}):00$/, '$1–$2시'); }
  function sayTime(t) { var p = t.split(':'), h = +p[0], m = +p[1]; return (h < 12 ? '오전 ' : '오후 ') + (h > 12 ? h - 12 : h) + '시' + (m ? ' ' + m + '분' : ''); }
  function patchLd(fn) {
    $$('script[type="application/ld+json"]').forEach(function (s) {
      try { var j = JSON.parse(s.textContent); (j['@graph'] || [j]).forEach(fn); s.textContent = JSON.stringify(j); } catch (e) {}
    });
  }
  var changedHours = d.hours && Object.keys(d.hours).length;
  if (changedHours) {
    var h = d.hours, lang = document.documentElement.lang.slice(0, 2), ko = lang === 'ko';
    var CLOSED = { en: 'Closed', zh: '休诊', ja: '休診' }, LAST = { en: '{n} minutes before closing', zh: '门诊结束前{n}分钟', ja: '診療終了の{n}分前' };
    var say1 = function (v) { var m = /(\d+)분 전/.exec(v); return ko ? v : v === '휴진' ? CLOSED[lang] : m ? LAST[lang].replace('{n}', m[1]) : v; };
    if (!ko) { h = JSON.parse(JSON.stringify(h)); Object.keys(h).forEach(function (k) { h[k] = say1(h[k]); }); }
    var shut = d.hours.off === '휴진' || !d.hours.off;
    $$('[data-bind="hours"] [data-day]').forEach(function (row) {
      var k = row.getAttribute('data-day'), v = h[k];
      if (v == null || d.hours[k] === row.getAttribute('data-v')) return;
      if (!v) { row.hidden = true; return; }
      var dd = row.querySelector('dd'); if (dd) dd.textContent = v;
    });
    var opt = function (el) { var n = el.getAttribute('data-days'); return { names: n ? n.split(',') : null, sep: el.getAttribute('data-sep') }; };
    $$('[data-bind="hours-line"]').forEach(function (el) {
      var o = opt(el);
      el.innerHTML = weekGroups(h, o.names, o.sep).map(function (x) { return '<span class="nw">' + esc(x[0] + ' ' + (o.names ? x[1] : shortHours(x[1]))) + '</span>'; }).join(' · ');
    });
    $$('[data-bind="hours-short"]').forEach(function (el) {
      var o = opt(el);
      el.innerHTML = weekGroups(h, o.names, o.sep).map(function (x) { return esc(x[0]) + ' <span class="nw">' + esc(x[1]) + '</span>'; }).join('<br>');
    });
    $$('[data-bind="hours-groups"]').forEach(function (el) {
      el.innerHTML = weekGroups(h).map(function (x) { return '<span class="hfacts__line"><i>' + esc(x[0]) + '</i> ' + esc(x[1]) + '</span>'; }).join('');
    });
    if (!shut) $$('[data-bind="hours-off"]').forEach(function (el) { el.textContent = el.getAttribute('data-open').replace('{v}', ko && el.classList.contains('topline__off') ? shortHours(h.off) : h.off); });
    $$('[data-bind="hours-lead"]').forEach(function (el) { el.innerHTML = safeHtml(el.getAttribute('data-changed')); });
    if (!(d.texts && d.texts['hours.lead'] != null)) $$('[data-edit="hours.lead"]').forEach(function (el) {
      el.innerHTML = weekGroups(h).map(function (x, i) {
        var m = x[1].match(/^(\d{2}:\d{2})–(\d{2}:\d{2})$/), day = x[0] + '요일';
        var t = m ? day + '은 ' + sayTime(m[1]) + '부터 ' + sayTime(m[2]) + '까지 진료합니다.' : day + '은 ' + x[1] + '입니다.';
        return i ? esc(t) : '<strong>' + esc(t) + '</strong>';
      }).join('<br>') + '<br>' + (shut ? '일요일과 공휴일은 휴진입니다.' : '일요일과 공휴일은 ' + esc(h.off.split('–').map(sayTime).join('부터 ')) + '까지 진료합니다.');
    });
    var LDDAY = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', off: ['Sunday', 'PublicHolidays'] };
    var span = function (v) { return /^(\d{2}:\d{2})–(\d{2}:\d{2})$/.exec(v || ''); };
    patchLd(function (o) {
      if (o['@type'] !== 'MedicalClinic' || !o.openingHoursSpecification) return;
      var lunch = span(d.hours.lunch), m = {}, out = [];
      ORDER.concat('off').forEach(function (k) {
        var s = span(d.hours[k]); if (!s) return;
        var parts = lunch && s[1] < lunch[1] && lunch[2] < s[2] ? [[s[1], lunch[1]], [lunch[2], s[2]]] : [[s[1], s[2]]];
        parts.forEach(function (q) { var id = q.join(); if (!m[id]) { m[id] = { '@type': 'OpeningHoursSpecification', dayOfWeek: [], opens: q[0], closes: q[1] }; out.push(m[id]); } m[id].dayOfWeek = m[id].dayOfWeek.concat(LDDAY[k]); });
      });
      o.openingHoursSpecification = out;
    });
  }
  if ((d.hoursMore && d.hoursMore.length) || d.hoursNote) $$('html[lang="ko"] [data-bind="hours"]').forEach(function (dl) {
    (d.hoursMore || []).forEach(function (r) {
      dl.insertAdjacentHTML('beforeend', '<div class="ex"><dt>' + esc(r.label) + '</dt><dd>' + esc([r.day, r.time].filter(Boolean).join(' ')) + (r.note ? ' <small>' + esc(r.note) + '</small>' : '') + '</dd></div>');
    });
    if (d.hoursNote) dl.insertAdjacentHTML('afterend', '<p class="hours__note">' + esc(d.hoursNote) + '</p>');
  });
  if (d.footer) {
    ['addr', 'owner', 'biz'].forEach(function (k) { if (d.footer[k]) $$('[data-ft="' + k + '"]').forEach(function (el) { el.textContent = d.footer[k]; }); });
    var telA = document.querySelector('a[href^="tel:"]');
    var oldTel = telA && telA.getAttribute('href').slice(4), newTel = (d.footer.tel || '').replace(/\D/g, '');
    if (newTel && oldTel && newTel !== oldTel) {
      var dash = function (t) { return t.replace(/^(02|0\d{2})(\d{3,4})(\d{4})$/, '$1-$2-$3'); };
      var from = [dash(oldTel), '+82-' + dash(oldTel).slice(1)], to = [d.footer.tel, '+82-' + d.footer.tel.slice(1)];
      $$('a[href^="tel:"]').forEach(function (a) { a.setAttribute('href', 'tel:' + newTel); });
      var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
      while ((n = tw.nextNode())) from.forEach(function (f, i) { if (n.nodeValue.indexOf(f) >= 0 && !/SCRIPT|STYLE/.test(n.parentNode.tagName)) n.nodeValue = n.nodeValue.split(f).join(to[i]); });
      patchLd(function (o) { if (o['@type'] === 'MedicalClinic') o.telephone = to[1]; });
    }
  }
  var today = kstDay();
  var live = (d.popups || []).filter(function (p) { return p.on && (!p.from || today >= p.from) && (!p.to || today <= p.to); });
  var strips = live.filter(function (p) { return p.kind === 'strip'; });
  var koPage = document.documentElement.lang === 'ko';
  if (!koPage) strips = strips.filter(function (p) { return p.en; });
  if (strips.length) $$('[data-bind="closure"]').forEach(function (el) {
    el.innerHTML = strips.map(function (p) { return '<div class="wrap">' + (koPage ? '<b>' + esc(p.title) + '</b> ' + esc(p.text) : '<span lang="en">' + esc(p.en) + '</span>') + '</div>'; }).join(''); el.hidden = false;
  });
  function photoOf(id) { return (d.photos || []).filter(function (x) { return x.id === id; })[0]; }
  function siteLink(u) { return /^\/(?!\/)/.test(u || '') ? BASE + u : /^https:\/\//.test(u || '') ? u : ''; }
  var closed = {}; try { closed = JSON.parse(localStorage.getItem('jungpain.pop') || '{}'); } catch (e) {}
  var banners = live.filter(function (p) { return p.kind === 'photo' && photoOf(p.photo) && closed[p.id] !== today; }).slice(0, 3);
  if (PAGE === '/' && !EDIT && banners.length) (function () {
    var box = document.createElement('div'), at = 0;
    box.className = 'popup'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '병원 안내');
    var draw = function () {
      var p = banners[at], url = siteLink(p.link), im = '<img src="' + photoOf(p.photo).data + '" alt="' + esc(p.text || p.title) + '">';
      box.innerHTML = (url ? '<a href="' + esc(url) + '"' + (/^https/.test(url) ? ' target="_blank" rel="noopener"' : '') + '>' + im + '</a>' : im) +
        '<p class="popup__row"><button type="button" data-p="day">하루 동안 보지 않기</button>' + (banners.length > 1 ? '<button type="button" data-p="next">다음 (' + (at + 1) + '/' + banners.length + ')</button>' : '') + '<button type="button" data-p="x">닫기</button></p>';
    };
    draw(); document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-p'); if (!k) return;
      if (k === 'next') { at = (at + 1) % banners.length; draw(); return; }
      if (k === 'day') { banners.forEach(function (p) { closed[p.id] = today; }); try { localStorage.setItem('jungpain.pop', JSON.stringify(closed)); } catch (er) {} }
      box.remove();
    });
  })();
  if (d.hero && d.hero.photo && photoOf(d.hero.photo)) $$('[data-photo="hero"]').forEach(function (fig) {
    var i = fig.querySelector('img'), c = fig.querySelector('figcaption');
    i.src = photoOf(d.hero.photo).data; i.alt = d.hero.alt || ''; i.removeAttribute('width'); i.removeAttribute('height');
    if (c) { c.textContent = d.hero.cap || ''; c.hidden = !d.hero.cap; }
  });
  if (d.hero && d.hero.order) $$('.hero__pick').forEach(function (ul) {
    d.hero.order.forEach(function (n) { var li = ul.querySelector('[data-pick="' + n + '"]'); if (li) ul.appendChild(li); });
  });
  if (d.texts) {
    $$('[data-edit]').forEach(function (el) {
      var k = el.getAttribute('data-edit');
      if (d.texts[k] != null) { el._first = cleanEdit(el); el.innerHTML = safeHtml(d.texts[k]); el.classList.add('is-changed'); }
    });
  }
  if (d.lists) $$('[data-list]').forEach(function (ul) {
    var v = d.lists[ul.getAttribute('data-list')];
    if (!v || !v.length) return;
    var same = function (t) { return t.replace(/<br[^>]*>/g, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ''); };
    var old = $$('li', ul).map(function (li) { var c = li.cloneNode(true); $$('.pending', c).forEach(function (x) { x.remove(); }); return [same(cleanEdit(c)), li]; });
    ul.textContent = '';
    v.forEach(function (x) {
      var hit = old.filter(function (o) { return o[0] === same(x); })[0];
      if (hit) ul.appendChild(hit[1]); else ul.insertAdjacentHTML('beforeend', '<li>' + safeHtml(x) + '</li>');
    });
  });
  if (d.bio) {
    $$('[data-bind^="bio-"]').forEach(function (ul) {
      var g = ul.getAttribute('data-bind').slice(4);
      var items = d.bio.filter(function (b) { return b.g === g; });
      ul.innerHTML = items.map(function (b) { return '<li>' + esc(b.text) + '</li>'; }).join('');
      var box = ul.closest('.bio__group'); if (box) box.hidden = !items.length;
    });
    var many = function (g) { return d.bio.filter(function (b) { return b.g === g; }).length; }, kr = many('kr'), intl = many('intl');
    $$('[data-bind="societies"]').forEach(function (el) { el.hidden = !(kr + intl); el.firstElementChild.textContent = (!intl ? '국내' : !kr ? '국외' : '국내외') + ' 학회 ' + (kr + intl) + '곳'; });
    if (!kr || !intl) $$('[data-bind="doc-lead"]').forEach(function (el) { el.textContent = el.getAttribute('data-changed'); });
    if (!d.bio.length) $$('[data-bind="bios"]').forEach(function (el) { el.hidden = true; });
    $$('[data-bio]').forEach(function (li) {
      var k = li.getAttribute('data-bio'), at = k.indexOf(':'), g = k.slice(0, at), w = k.slice(at + 1);
      li.hidden = !d.bio.some(function (b) { return b.g === g && b.text.indexOf(w) >= 0; });
      var ul = li.parentNode, none = !$$('li', ul).some(function (x) { return !x.hidden; });
      ul.hidden = none; if (ul.previousElementSibling) ul.previousElementSibling.hidden = none;
    });
    patchLd(function (o) {
      if (o['@type'] !== 'Person') return;
      o.memberOf = d.bio.filter(function (b) { return /정회원$/.test(b.text); }).map(function (b) { return { '@type': 'Organization', name: b.text.replace(/\s*정회원$/, '') }; });
      o.hasCredential = (o.hasCredential || []).filter(function (c) { return /전문의$/.test(c.name); }).concat(d.bio.filter(function (b) { return b.g === 'cert'; }).map(function (b) { return { '@type': 'EducationalOccupationalCredential', name: b.text }; }));
    });
  }
  if (d.nonpay) {
    $$('[data-bind="nonpay"] tbody').forEach(function (tb) {
      tb.innerHTML = d.nonpay.filter(function (r) { return r.pub !== false; }).map(function (r) {
        return '<tr><th scope="row">' + esc(r.item) + '</th><td>' + esc(r.unit) + '</td><td class="num">' + (r.price ? esc(r.price) : '<span class="pending">금액 알려 주세요</span>') + '</td><td>' + esc(r.note) + (r.date ? (r.note ? ' · ' : '') + esc(r.date.replace(/-/g, '.')) + ' 기준' : '') + '</td></tr>';
      }).join('') || '<tr><td colspan="4">지금 올린 비급여 항목이 없습니다.</td></tr>';
    });
  }
  var pub = (d.posts || []).filter(function (p) { return p.pub; }).map(function (p) { return p.pub; });
  $$('[data-bind="posts"]').forEach(function (box) {
    if (!pub.length) return;
    var list = box.querySelector('.faq');
    list.innerHTML = pub.map(function (p) {
      return '<div class="faq__item"><h3>' + esc(p.q) + '</h3><p>' + esc(p.a) + '</p><p class="small">원장 승인 ' + esc((p.at || '').slice(0, 10)) + '</p></div>';
    }).join('');
    box.hidden = false;
    patchLd(function (o) {
      if (o['@type'] !== 'FAQPage') return;
      pub.forEach(function (p) { o.mainEntity.push({ '@type': 'Question', name: p.q, acceptedAnswer: { '@type': 'Answer', text: p.a } }); });
    });
  });
  if (d.texts) {
    var ans = {};
    $$('[data-q].is-changed').forEach(function (el) { ans[el.getAttribute('data-q')] = el.innerText.replace(/\s+/g, ' ').trim(); });
    if (Object.keys(ans).length) patchLd(function (o) {
      if (o['@type'] === 'FAQPage') o.mainEntity.forEach(function (q) { if (ans[q.name]) q.acceptedAnswer.text = ans[q.name]; });
    });
  }
  if (EDIT) {
    if (!isAdmin) {
      var note = document.createElement('div');
      note.className = 'pv'; note.innerHTML = '<div class="wrap">문구 수정은 관리자에 들어간 뒤에 열립니다. <a href="' + BASE + '/admin/">관리자</a></div>';
      document.body.insertBefore(note, document.body.firstChild);
    } else {
      var rs = document.createElement('script'); rs.src = BASE + '/assets/rules.js'; rs.onload = startEdit; document.head.appendChild(rs);
    }
  }
  function startEdit() {
    document.body.classList.add('is-edit');
    var warn = function (t) { try { parent.postMessage({ type: 'jungpain-block', text: t }, location.origin); } catch (e) {} };
    $$('[data-edit]').forEach(function (el) {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'false');
      var before = cleanEdit(el), raw = el.innerHTML;
      el.addEventListener('focus', function () { before = cleanEdit(el); raw = el.innerHTML; });
      el.addEventListener('blur', function () {
        var html = cleanEdit(el);
        if (html === before) return;
        var back = function (t) { el.innerHTML = raw; warn(t); };
        if (!el.textContent.trim()) { back('빈칸으로 둘 수 없어 고치기 전 글로 돌려놓았습니다.'); return; }
        var bad = window.JP_RULES(el.textContent);
        if (bad.length) { back('저장하지 않았습니다. 의료광고에 쓸 수 없는 말: ‘' + bad[0].word + '’'); return; }
        var dd = load(); dd.texts = dd.texts || {}; dd.log = dd.log || [];
        var k = el.getAttribute('data-edit');
        var prev = dd.texts[k] != null ? dd.texts[k] : null, first = el._first != null ? el._first : before;
        el._first = first;
        if (html === first) { delete dd.texts[k]; html = null; } else dd.texts[k] = html;
        dd.log.unshift({ t: new Date().toISOString(), what: '문구 수정 · ' + k, page: location.pathname, before: prev, after: html, field: 'texts', key: k, by: '관리자' });
        if (!save(dd)) { back('저장하지 못했습니다. 저장할 자리가 모자랍니다.'); return; }
        el.classList.toggle('is-changed', html != null);
        try { parent.postMessage({ type: 'jungpain-edit', key: k }, location.origin); } catch (e) {}
      });
    });
    $$('a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (a.closest('[data-edit]') || (e.target.closest && e.target.closest('[data-edit]'))) { e.preventDefault(); return; }
        var h = a.getAttribute('href') || '';
        if (h.charAt(0) === '/' && h.indexOf(BASE + '/admin') !== 0) { e.preventDefault(); location.href = h.split('#')[0] + '?edit=1'; }
      });
    });
  }
  $$('form[data-ask]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.ask__msg');
      var say = function (t) { msg.textContent = t; if (msg.scrollIntoView) msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
      var name = f.name.value.trim(), phone = f.phone.value.trim(), text = f.msg.value.trim();
      if (!name || !phone || !text) { say('이름, 연락처, 문의 내용을 모두 적어 주세요.'); return; }
      if (!/^[0-9\-\s+]{8,20}$/.test(phone)) { say('연락처는 숫자와 - 만 적어 주세요.'); return; }
      if (!f.agree.checked) { say('[필수] 개인정보 수집·이용에 동의해 주세요. 동의하지 않으시면 전화로 물어봐 주세요.'); return; }
      var dd = load(); dd.inquiries = dd.inquiries || [];
      dd.inquiries.unshift({ id: 'q' + Date.now(), t: new Date().toISOString(), name: name.slice(0, 20), phone: phone.slice(0, 20), msg: text.slice(0, 500), health: !!(f.agreeHealth && f.agreeHealth.checked), page: PAGE, src: visitSrc(), link: refLink(), status: '신규', memos: [] });
      if (!save(dd)) { var ta = document.querySelector('a[href^="tel:"]'); say('문의를 남기지 못했습니다. ' + (ta ? ta.getAttribute('href').slice(4).replace(/^(02|0\d{2})(\d{3,4})(\d{4})$/, '$1-$2-$3') + '로 ' : '') + '전화해 주세요.'); return; }
      f.reset(); say('문의를 받았습니다. 진료시간에 전화드립니다.');
    });
  });
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function findSrc() {
    var u = (params.get('utm_source') || '').toLowerCase();
    var h = ''; try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (h === location.hostname) h = '';
    if (!u && !h) return 'direct';
    var t = u || h;
    if (/chatgpt|openai|perplexity|gemini|claude\.ai|copilot/.test(t)) return 'ai';
    if (/naver/.test(t)) return 'naver';
    if (/google/.test(t)) return 'google';
    return 'other';
  }
  function visitSrc() { var v = sget('jungpain.src'); if (!v) { v = findSrc(); sset('jungpain.src', v); } return v; }
  var code = (params.get('l') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 24);
  function refLink() {
    try { var r = JSON.parse(localStorage.getItem('jungpain.ref') || 'null'); return r && Date.now() - r.t < 30 * 864e5 ? r.l : ''; } catch (e) { return ''; }
  }
  var staff = false; try { staff = localStorage.getItem('jungpain.staff') === '1'; } catch (e) {}
  if (code) { try { localStorage.setItem('jungpain.ref', JSON.stringify({ l: code, t: Date.now() })); } catch (e) {} }
  if (!staff && !EDIT && window.top === window.self) {
    var s; try { s = JSON.parse(localStorage.getItem(STATS) || '{}'); } catch (e) { s = {}; }
    var day = kstDay(), t = s[day] = s[day] || {};
    var add = function (o, k, m) { if (m) { o[k] = o[k] || {}; o[k][m] = (o[k][m] || 0) + 1; } else o[k] = (o[k] || 0) + 1; };
    add(t, 'view'); add(t, 'page', PAGE);
    if (!sget('jungpain.visit')) {
      sset('jungpain.visit', '1'); add(t, 'visit'); add(t, 'src', visitSrc());
      if (code) add(t, 'link', code);
    }
    var put = function () { try { localStorage.setItem(STATS, JSON.stringify(s)); } catch (e) {} };
    put();
    var WHERE = [['.topline', '맨 위 줄'], ['.hd', '머리글'], ['.hero', '첫 화면'], ['.hfacts', '진료시간·전화 띠'], ['.act', '휴대폰 아래 줄'], ['.ft', '바닥글']];
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-track]');
      if (!a) return;
      var k = a.getAttribute('data-track'); if (k !== 'tel' && k !== 'map') return;
      add(t, k);
      if (k === 'tel') add(t, 'pos', (WHERE.filter(function (w) { return a.closest(w[0]); })[0] || ['', '본문'])[1]);
      put();
    });
  }
  if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.hfaq details'), function (d, i) { if (i > 0) d.open = false; });
  }
})();
