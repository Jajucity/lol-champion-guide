/* 롤 챔피언 연습 가이드 — 화면을 그리는 코드
   - 챔피언 목록: 챔피언/목록.js
   - 챔피언 자료: 챔피언/<이름>.js (GUIDE.addChampion({...}) 한 번 호출)
   - 인터넷 없이 파일을 두 번 눌러 열어도 동작하도록 외부 파일을 쓰지 않음 */
(function () {
  'use strict';

  var G = window.GUIDE = {};
  G.roster = [];
  G.data = {};

  G.setRoster = function (list) { G.roster = Array.isArray(list) ? list : []; };
  G.addChampion = function (d) { if (d && d.id) G.data[d.id] = d; };

  /* ───────── 작은 도구 ───────── */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }

  function keyClass(k) {
    var m = /([QWER])$/.exec(String(k).trim());
    if (m) return 'k-' + m[1].toLowerCase();
    if (/패시브/.test(k)) return 'k-p';
    return '';
  }
  function keyHtml(k) { return '<span class="key ' + keyClass(k) + '">' + esc(k) + '</span>'; }

  /* 자료 글 안의 간단한 표시: **굵게**, [[Q]] 키, '확인 필요' 표시 */
  function fmt(s) {
    var t = esc(s);
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/\[\[(.+?)\]\]/g, function (m, k) { return '<span class="key ' + keyClass(k) + '">' + k + '</span>'; });
    t = t.replace(/확인 필요/g, '<span class="badge-check">확인 필요</span>');
    return t;
  }
  function list(items, cls) {
    if (!items || !items.length) return '';
    return '<ul' + (cls ? ' class="' + cls + '"' : '') + '>' + items.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>';
  }
  function hue(str) {
    var h = 0; str = String(str);
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }
  function rosterByName(name) {
    for (var i = 0; i < G.roster.length; i++) if (G.roster[i].name === name) return G.roster[i];
    return null;
  }
  function rosterById(id) {
    for (var i = 0; i < G.roster.length; i++) if (G.roster[i].id === id) return G.roster[i];
    return null;
  }
  /* 직접 그린 아이콘이 있으면 그것을, 없으면 이름 첫 글자 동그라미 */
  function avatar(name, data, extra) {
    if (data && data.icon) return '<span class="avatar icon ' + (extra || '') + '" aria-hidden="true">' + data.icon + '</span>';
    var first = String(name || '?').charAt(0);
    return '<span class="avatar ' + (extra || '') + '" style="--h:' + hue(name) + '" aria-hidden="true">' + esc(first) + '</span>';
  }

  /* 브라우저 저장 — 개인 창 등에서 막혀도 화면은 그대로 동작 */
  var store = {
    get: function (key, def) {
      try { var v = localStorage.getItem(key); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set: function (key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
    }
  };

  /* 한글 초성 찾기: 'ㄹㄱ' → 렝가 */
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function chosung(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i) - 0xAC00;
      out += (c >= 0 && c <= 11171) ? CHO[Math.floor(c / 588)] : str.charAt(i);
    }
    return out;
  }
  function matches(entry, q) {
    if (!q) return true;
    var name = entry.name.replace(/\s/g, ''), qq = q.replace(/\s/g, '');
    if (name.indexOf(qq) >= 0) return true;
    if (/^[ㄱ-ㅎ]+$/.test(qq) && chosung(name).indexOf(qq) >= 0) return true;
    if (entry.title && entry.title.replace(/\s/g, '').indexOf(qq) >= 0) return true;
    return false;
  }

  /* ───────── 화면 밝기 ───────── */
  var THEMES = ['auto', 'light', 'dark'];
  var THEME_LABEL = { auto: '자동', light: '밝게', dark: '어둡게' };
  function applyTheme(t) {
    var root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
    var b = document.getElementById('themeBtn');
    if (b) { b.textContent = THEME_LABEL[t] || '자동'; b.setAttribute('aria-label', '화면 밝기: ' + (THEME_LABEL[t] || '자동') + ' (눌러서 바꾸기)'); }
  }
  function initTheme() {
    var t = store.get('lolguide:theme-mode', 'auto');
    applyTheme(t);
    var b = document.getElementById('themeBtn');
    if (!b) return;
    b.addEventListener('click', function () {
      var cur = store.get('lolguide:theme-mode', 'auto');
      var next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
      store.set('lolguide:theme-mode', next);
      try { localStorage.setItem('lolguide:theme', next); } catch (e) {}
      applyTheme(next);
    });
  }

  /* ───────── 길 찾기 (#/챔피언/탭/세부) ───────── */
  var main;
  var current = { id: null };

  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    return { id: parts[0] || '', tab: parts[1] || '', sub: parts[2] || '' };
  }

  function route() {
    var r = parseHash();
    if (!r.id) { current.id = null; renderHome(); return; }
    var entry = rosterById(r.id);
    if (!entry) { renderMissing('그런 챔피언을 찾지 못했습니다.'); return; }
    if (!entry.file) { renderSoon(entry); return; }
    loadChampion(entry, function (d) {
      if (!d) { renderMissing(entry.name + ' 자료 파일(챔피언/' + entry.file + ')을 열지 못했습니다.'); return; }
      renderChampion(d, entry, r.tab, r.sub);
    });
  }

  var loading = {};
  function loadChampion(entry, cb) {
    if (G.data[entry.id]) { cb(G.data[entry.id]); return; }
    if (loading[entry.id]) { loading[entry.id].push(cb); return; }
    loading[entry.id] = [cb];
    var s = document.createElement('script');
    s.src = '챔피언/' + entry.file;
    function done() {
      var cbs = loading[entry.id] || []; delete loading[entry.id];
      cbs.forEach(function (f) { f(G.data[entry.id] || null); });
    }
    s.onload = done;
    s.onerror = done;
    document.body.appendChild(s);
  }

  /* ───────── 첫 화면 ───────── */
  var CLASSES = ['전체', '가이드 있음', '암살자', '전사', '마법사', '원거리 딜러', '서포터', '탱커'];
  var GLOSSARY = [
    ['평타', '기본 공격. 마우스 오른쪽 클릭으로 치는 공격입니다.'],
    ['정글·정글링', '라인 대신 정글 몬스터를 잡으며 크는 역할, 또는 그 사냥.'],
    ['갱킹', '정글러가 라인에 몰래 가서 아군과 함께 적을 잡는 것.'],
    ['풀캠', '우리 정글 캠프를 한 바퀴 모두 잡는 것.'],
    ['카정', '상대 정글에 들어가 몬스터를 빼앗는 것.'],
    ['군중 제어', '기절·속박·둔화·공중에 띄우기처럼 상대 움직임을 막는 효과. 흔히 CC라고 부릅니다.'],
    ['쿨타임', '스킬을 다시 쓰기까지 기다리는 시간. 게임 안에서는 재사용 대기시간이라고 씁니다.'],
    ['평타 초기화', '평타 직후 다음 평타를 바로 칠 수 있게 해 주는 효과.'],
    ['원콤', '한 번의 연속 공격으로 적을 쓰러뜨리는 것.'],
    ['시야·와드', '맵에서 보이는 범위와, 그 범위를 밝히는 설치물. 제어 와드는 숨은 적과 와드를 드러냅니다.'],
    ['오브젝트', '드래곤·내셔 남작·협곡의 전령·공허 유충 같은 큰 몬스터와 포탑.'],
    ['연습 모드', '혼자 들어가 레벨·골드·쿨타임을 마음대로 바꾸며 연습하는 게임 모드.']
  ];

  function renderHome() {
    document.title = '롤 챔피언 연습 가이드';
    var ready = G.roster.filter(function (r) { return r.file; });
    var h = '';
    h += '<section class="hero"><h1>챔피언 하나씩, 제대로 연습하기</h1>';
    h += '<p>장점과 단점, 스킬 사용법, 콤보, 숨은 디테일까지 한곳에 모았습니다. 초보부터 프로 수준까지 단계별 연습 과제를 따라가며 한 챔피언을 깊게 익혀 보세요.</p>';
    h += '<div class="steps-mini"><div><b>1. 초보</b><span>손에 익히기</span></div><div><b>2. 중수</b><span>상황 판단</span></div><div><b>3. 고수</b><span>상대 읽기</span></div><div><b>4. 프로</b><span>판 전체 설계</span></div></div></section>';
    h += '<div class="section-title"><h2>가이드가 있는 챔피언</h2><p class="tiny">' + ready.length + '명 · 계속 늘려 갑니다</p></div>';
    h += '<div class="ready-list" id="readyList">' + ready.map(readyCard).join('') + '</div>';
    h += '<div class="section-title"><h2>모든 챔피언</h2><p class="tiny">총 ' + G.roster.length + '명 · 흐린 칸은 준비 중</p></div>';
    h += '<div class="toolbar"><div class="search"><input type="search" id="q" placeholder="이름으로 찾기 (예: 렝가, ㄹㄱ)" aria-label="챔피언 이름으로 찾기" autocomplete="off"></div>';
    h += '<div class="chips" id="classChips" role="group" aria-label="공식 분류로 고르기">' + CLASSES.map(function (c, i) {
      return '<button type="button" class="chip-btn" data-c="' + esc(c) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + esc(c) + '</button>';
    }).join('') + '</div></div>';
    h += '<div class="roster" id="roster"></div>';
    h += '<div class="more-row" id="moreRow"><button type="button" class="more-btn" id="moreBtn"></button></div>';
    h += '<div class="section-title"><h2>자주 나오는 말</h2><p class="tiny">가이드에서 쓰는 말을 쉽게 풀었습니다</p></div>';
    h += '<div class="glossary">' + GLOSSARY.map(function (g) { return '<div><b>' + esc(g[0]) + '</b><span>' + esc(g[1]) + '</span></div>'; }).join('') + '</div>';
    main.innerHTML = h;

    var state = { q: '', c: '전체', all: false };
    var SHORT = 24;   /* 찾기·고르기를 하지 않을 때 처음에 보여 줄 칸 수 */
    var input = document.getElementById('q');
    var chips = document.getElementById('classChips');
    var moreRow = document.getElementById('moreRow');
    var moreBtn = document.getElementById('moreBtn');
    function draw() {
      var box = document.getElementById('roster');
      if (!box) return;
      var rows = G.roster.filter(function (r) {
        if (!matches(r, state.q.trim())) return false;
        if (state.c === '가이드 있음') return !!r.file;
        if (state.c !== '전체') return (r.tags || []).indexOf(state.c) >= 0;
        return true;
      });
      /* 가이드가 있는 챔피언을 앞으로, 나머지는 원래(가나다) 순서 그대로 */
      rows = rows.filter(function (r) { return r.file; }).concat(rows.filter(function (r) { return !r.file; }));
      var browsing = !state.q.trim() && state.c === '전체';
      var shown = browsing && !state.all ? rows.slice(0, SHORT) : rows;
      if (!rows.length) box.innerHTML = '<p class="empty">찾는 챔피언이 없습니다.</p>';
      else box.innerHTML = shown.map(miniCard).join('');
      moreRow.hidden = !browsing || rows.length <= SHORT;
      moreBtn.textContent = state.all ? '접기' : '모든 챔피언 보기 (' + rows.length + '명)';
      moreBtn.setAttribute('aria-expanded', state.all ? 'true' : 'false');
    }
    moreBtn.addEventListener('click', function () { state.all = !state.all; draw(); });
    input.addEventListener('input', function () { state.q = input.value; draw(); });
    chips.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-c]'); if (!b) return;
      state.c = b.getAttribute('data-c');
      Array.prototype.forEach.call(chips.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      draw();
    });
    draw();

    /* 가이드가 있는 챔피언은 자료를 불러와 한 줄 소개와 패치를 보여 줌 */
    ready.forEach(function (entry) {
      loadChampion(entry, function (d) {
        var el = document.querySelector('[data-ready="' + entry.id + '"]');
        if (!el || !d) return;
        el.outerHTML = readyCard(entry);
        draw();   /* 목록 칸에도 직접 그린 아이콘이 보이게 다시 그림 */
      });
    });
  }

  function readyCard(entry) {
    var d = G.data[entry.id];
    var line = d ? d.cardLine || '' : (entry.title || '');
    var patch = d ? '패치 ' + esc(d.patch) + ' 기준' : '';
    var style = d ? champStyle(d) : '';
    return '<a class="ready-card champ" style="' + style + '" data-ready="' + esc(entry.id) + '" href="#/' + encodeURIComponent(entry.id) + '">' +
      avatar(entry.name, d) +
      '<div><h3>' + esc(entry.name) + '</h3><p>' + esc(line) + '</p><p class="tiny">' + esc((entry.tags || []).join(' · ')) + (patch ? ' · ' + patch : '') + '</p></div>' +
      '<span class="go">가이드 보기 →</span></a>';
  }
  function miniCard(entry) {
    var inner = avatar(entry.name, G.data[entry.id]) + '<div><b>' + esc(entry.name) + '</b><span>' + (entry.file ? '가이드 있음' : '준비 중') + '</span></div>';
    if (entry.file) return '<a class="mini is-ready champ" style="' + (G.data[entry.id] ? champStyle(G.data[entry.id]) : '') + '" href="#/' + encodeURIComponent(entry.id) + '">' + inner + '</a>';
    return '<div class="mini soon" title="' + esc(entry.name) + ' 가이드는 준비 중입니다">' + inner + '</div>';
  }
  function champStyle(d) {
    var c = d.colors || {};
    return ['--champ-a:' + (c.light || '#9a5a1c'), '--champ-soft:' + (c.lightSoft || '#f6e8d8'), '--champ-a-d:' + (c.dark || '#e8a35f'), '--champ-soft-d:' + (c.darkSoft || '#3a2a19')].join(';');
  }

  function renderSoon(entry) {
    current.id = null;
    document.title = entry.name + ' · 준비 중';
    main.innerHTML = '<a class="back" href="#/">← 챔피언 목록</a><div class="champ-head">' + avatar(entry.name) +
      '<div><h1>' + esc(entry.name) + '</h1><p class="title">' + esc(entry.title || '') + '</p></div></div>' +
      '<div class="card"><p><strong>' + esc(entry.name) + ' 가이드는 아직 준비 중입니다.</strong></p><p class="muted">지금은 가이드가 있는 챔피언부터 연습해 보세요.</p><a href="#/">목록으로 돌아가기</a></div>';
    window.scrollTo(0, 0);
  }
  function renderMissing(msg) {
    current.id = null;
    main.innerHTML = '<a class="back" href="#/">← 챔피언 목록</a><div class="card"><p><strong>' + esc(msg) + '</strong></p><a href="#/">목록으로 돌아가기</a></div>';
  }

  /* ───────── 챔피언 페이지 ───────── */
  var TABS = [
    ['overview', '개요'], ['skills', '스킬'], ['combos', '콤보'], ['details', '디테일'],
    ['play', null], ['matchups', '상대'], ['build', '룬·아이템'], ['stages', '성장 단계'], ['sources', '출처']
  ];
  function tabsFor(d) {
    return TABS.filter(function (t) {
      if (t[0] === 'overview' || t[0] === 'sources') return true;
      return !!d[t[0]];
    }).map(function (t) { return [t[0], t[1] || (d.play && d.play.tabName) || '운영']; });
  }

  function renderChampion(d, entry, tab, sub) {
    var tabs = tabsFor(d);
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'overview';
    var samePage = current.id === d.id && document.getElementById('panel');
    current.id = d.id;
    document.title = d.name + ' 가이드 · 롤 챔피언 연습 가이드';

    if (!samePage) {
      var h = '<div class="champ" style="' + champStyle(d) + '">';
      h += '<a class="back" href="#/">← 챔피언 목록</a>';
      h += '<div class="champ-head">' + avatar(d.name, d) + '<div><h1>' + esc(d.name) + '</h1><p class="title">' + esc(d.title) + '</p>';
      h += '<div class="pills">' + (d.pills || []).map(function (p, i) { return '<span class="pill' + (i === 0 ? ' acc' : '') + '">' + esc(p) + '</span>'; }).join('') + '</div></div></div>';
      h += '<p class="patch-line">기준 <b>패치 ' + esc(d.patch) + '</b> · 게임 자료 ' + esc(d.gameData) + ' · 확인한 날짜 <b>' + esc(d.checked) + '</b></p>';
      h += '<nav class="tabs" aria-label="' + esc(d.name) + ' 가이드 목차"><div class="tabs-inner" role="tablist">';
      h += tabs.map(function (t) {
        return '<a class="tab" role="tab" id="tab-' + t[0] + '" data-tab="' + t[0] + '" href="#/' + encodeURIComponent(d.id) + '/' + t[0] + '" aria-controls="panel">' + esc(t[1]) + '</a>';
      }).join('');
      h += '</div></nav><section id="panel" class="panel" role="tabpanel"></section></div>';
      main.innerHTML = h;
      window.scrollTo(0, 0);
    } else {
      /* 같은 챔피언 안에서 탭만 바꿀 때: 목차가 화면 위로 지나가 있으면 목차 바로 아래부터 보이게 */
      var nav = document.querySelector('.tabs');
      var top = nav ? nav.getBoundingClientRect().top : 0;
      if (nav && top < 0) window.scrollTo(0, window.scrollY + top);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (a) {
      var on = a.getAttribute('data-tab') === tab;
      a.setAttribute('aria-selected', on ? 'true' : 'false');
      a.setAttribute('tabindex', on ? '0' : '-1');
      if (on && a.scrollIntoView) {
        var box = a.parentNode;
        var left = a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2;
        box.scrollLeft = Math.max(0, left);
      }
    });
    /* 내용 칸을 새로 만들어 바꿔 끼움 — 이전 탭에서 붙인 동작이 쌓이지 않게 */
    var old = document.getElementById('panel');
    var panel = old.cloneNode(false);
    old.parentNode.replaceChild(panel, old);
    panel.setAttribute('aria-labelledby', 'tab-' + tab);
    var fn = PANELS[tab] || PANELS.overview;
    panel.innerHTML = fn(d, sub);
    var after = AFTER[tab];
    if (after) after(d, panel, sub);
  }

  function sectionTitle(t, note) {
    return '<div class="section-title"><h2>' + esc(t) + '</h2>' + (note ? '<p class="tiny">' + fmt(note) + '</p>' : '') + '</div>';
  }
  function link(d, tab, sub, text) {
    return '<a href="#/' + encodeURIComponent(d.id) + '/' + tab + (sub ? '/' + sub : '') + '">' + esc(text) + '</a>';
  }

  var PANELS = {};
  var AFTER = {};

  /* 개요 */
  PANELS.overview = function (d) {
    var h = '<div class="callout"><p class="lead">' + fmt(d.oneLine) + '</p></div>';
    h += '<div class="facts">' + (d.facts || []).map(function (f) { return '<div class="fact"><span>' + esc(f[0]) + '</span><b>' + fmt(f[1]) + '</b></div>'; }).join('') + '</div>';
    if (d.meta) {
      h += sectionTitle('지금 위치', d.meta.source);
      h += '<div class="stat-strip">' + d.meta.items.map(function (s) { return '<div class="stat"><b>' + esc(s[1]) + '</b><span>' + esc(s[0]) + '</span></div>'; }).join('') + '</div>';
      if (d.meta.note) h += '<p class="small muted" style="margin-top:8px">' + fmt(d.meta.note) + '</p>';
    }
    h += sectionTitle('장점과 단점');
    h += '<div class="grid2"><div class="card pros"><h3>장점</h3><ul class="pc-list">' + (d.pros || []).map(function (p) {
      return '<li><span class="mark" aria-hidden="true">+</span><div><b>' + fmt(p[0]) + '</b><p>' + fmt(p[1]) + '</p></div></li>';
    }).join('') + '</ul></div><div class="card cons"><h3>단점</h3><ul class="pc-list">' + (d.cons || []).map(function (p) {
      return '<li><span class="mark" aria-hidden="true">−</span><div><b>' + fmt(p[0]) + '</b><p>' + fmt(p[1]) + '</p></div></li>';
    }).join('') + '</ul></div></div>';
    if (d.core) {
      h += sectionTitle('먼저 알아 둘 세 가지');
      h += '<div class="core-list">' + d.core.map(function (c) { return '<div class="card"><h3>' + fmt(c[0]) + '</h3><p>' + fmt(c[1]) + '</p></div>'; }).join('') + '</div>';
    }
    h += '<div class="callout" style="margin-top:22px"><p><strong>처음이라면</strong> → ' + link(d, 'stages', d.stages && d.stages[0] ? d.stages[0].id : '', '성장 단계의 첫 단계') + '부터 시작하세요. 각 단계마다 연습 모드에서 할 과제가 있고, 해낸 과제는 체크해 두면 이 컴퓨터에 기억됩니다.</p></div>';
    if (d.baseStats) {
      h += sectionTitle('기본 능력치', d.baseStatsNote || '');
      h += '<div class="card"><table class="kv"><tbody>' + d.baseStats.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + fmt(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    return h;
  };

  /* 스킬 */
  PANELS.skills = function (d) {
    var h = '';
    if (d.skillsIntro) h += '<div class="callout"><p>' + fmt(d.skillsIntro) + '</p></div>';
    h += '<div class="stack">';
    (d.skills || []).forEach(function (s) {
      var big = s.key === '패시브' ? '<div class="big-key k-p" style="font-size:.78rem">패시브</div>' : '<div class="big-key ' + keyClass(s.key) + '">' + esc(s.key) + '</div>';
      h += '<article class="card skill">' + big + '<div>';
      h += '<h3>' + esc(s.name) + '</h3>';
      h += '<p class="sub">' + fmt(s.summary || '') + (s.cd ? ' <span class="cd">· 쿨타임 ' + esc(s.cd) + '</span>' : '') + '</p>';
      if (s.ferocity) h += '<div class="ferocity" aria-label="야성 4칸 그림"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><em>4칸이 차면 다음 스킬 강화</em></div>';
      h += list(s.points);
      if (s.empowered) h += '<div class="emp"><b>야성 4칸 강화:</b> ' + fmt(s.empowered) + '</div>';
      if (s.howto && s.howto.length) h += '<div class="howto"><h4>이렇게 쓰세요</h4>' + list(s.howto) + '</div>';
      if (s.caution) h += '<p class="caution">' + fmt(s.caution) + '</p>';
      h += '</div></article>';
    });
    h += '</div>';
    if (d.choice) {
      h += sectionTitle(d.choice.title || '어떤 스킬을 강화할까?', d.choice.note || '');
      h += '<div class="card"><table class="choice"><thead><tr><th>상황</th><th>강화할 스킬</th><th>이유</th></tr></thead><tbody>' + d.choice.rows.map(function (r) {
        return '<tr><td>' + fmt(r[0]) + '</td><td>' + fmt(r[1]) + '</td><td class="muted">' + fmt(r[2]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    if (d.calc) {
      h += sectionTitle(d.calc.title || '레벨별 수치 계산', d.calc.note || '');
      h += '<div class="card calc" id="calc"><div class="controls">' + d.calc.inputs.map(function (inp) {
        if (inp.type === 'range') return '<div><label for="c-' + inp.id + '">' + esc(inp.label) + ': <span class="lv-out" id="o-' + inp.id + '">' + inp.value + '</span></label><input type="range" id="c-' + inp.id + '" min="' + inp.min + '" max="' + inp.max + '" value="' + inp.value + '"></div>';
        return '<div><label for="c-' + inp.id + '">' + esc(inp.label) + '</label><input type="number" inputmode="numeric" id="c-' + inp.id + '" min="0" max="2000" step="1" value="' + inp.value + '"></div>';
      }).join('') + '</div><div class="calc-rows" id="calcRows"></div></div>';
    }
    return h;
  };
  AFTER.skills = function (d) {
    if (!d.calc) return;
    var box = document.getElementById('calc');
    if (!box) return;
    function read() {
      var v = {};
      d.calc.inputs.forEach(function (inp) {
        var el = document.getElementById('c-' + inp.id);
        var n = parseFloat(el.value);
        if (!isFinite(n)) n = 0;
        if (inp.type === 'range') { n = Math.min(inp.max, Math.max(inp.min, Math.round(n))); var o = document.getElementById('o-' + inp.id); if (o) o.textContent = n; }
        else n = Math.max(0, Math.min(2000, n));
        v[inp.id] = n;
      });
      return v;
    }
    function draw() {
      var rows = [];
      try { rows = d.calc.rows(read()) || []; } catch (e) { rows = [{ label: '계산 오류', value: '-', note: String(e && e.message) }]; }
      document.getElementById('calcRows').innerHTML = rows.map(function (r) {
        return '<div class="calc-row"><span>' + esc(r.label) + '</span><b>' + esc(r.value) + '</b>' + (r.note ? '<em>' + esc(r.note) + '</em>' : '') + '</div>';
      }).join('');
    }
    box.addEventListener('input', draw);
    draw();
  };

  /* 콤보 */
  function stepHtml(s) {
    var m = /^(강화\s*)?([QWER])$/.exec(String(s).trim());
    if (m) return '<span class="step"><span class="chip' + (m[1] ? ' is-emp' : '') + '">' + keyHtml(m[2]) + '</span></span>';
    return '<span class="step"><span class="chip">' + fmt(s) + '</span></span>';
  }
  PANELS.combos = function (d) {
    var h = '';
    if (d.combosIntro) h += '<div class="callout"><p>' + fmt(d.combosIntro) + '</p></div>';
    h += '<div class="combo-grid">';
    d.combos.forEach(function (c, i) {
      h += '<article class="card combo"><h3>' + esc(c.name) + '</h3><div class="meta">' + (c.tags || []).map(function (t, j) { return '<span class="pill' + (j === 0 ? ' acc' : '') + '">' + esc(t) + '</span>'; }).join('') + '</div>';
      h += '<div class="keys" id="keys-' + i + '" aria-label="입력 순서">' + c.keys.map(stepHtml).join('') + '</div>';
      h += '<p><button type="button" class="play-btn" data-play="' + i + '">▶ 순서 따라 보기</button></p>';
      if (c.when) h += '<p><strong>언제:</strong> ' + fmt(c.when) + '</p>';
      if (c.how) h += '<ol>' + c.how.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ol>';
      if (c.why) h += '<p class="why"><b>왜 되나:</b> ' + fmt(c.why) + '</p>';
      h += '</article>';
    });
    h += '</div>';
    if (d.combosNote) h += '<p class="small muted" style="margin-top:14px">' + fmt(d.combosNote) + '</p>';
    return h;
  };
  AFTER.combos = function (d, panel) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-play]'); if (!b) return;
      var box = document.getElementById('keys-' + b.getAttribute('data-play'));
      if (!box || box.classList.contains('playing')) return;
      var chips = box.querySelectorAll('.chip');
      box.classList.add('playing');
      b.disabled = true;
      var i = 0;
      var stepMs = reduce ? 0 : 700;
      function next() {
        if (i > 0) { chips[i - 1].classList.remove('on'); chips[i - 1].classList.add('done'); }
        if (i >= chips.length) {
          setTimeout(function () {
            box.classList.remove('playing');
            Array.prototype.forEach.call(chips, function (c) { c.classList.remove('on', 'done'); });
            b.disabled = false;
          }, reduce ? 0 : 900);
          return;
        }
        chips[i].classList.add('on');
        i++;
        setTimeout(next, stepMs);
      }
      next();
    });
  };

  /* 디테일 */
  PANELS.details = function (d) {
    var h = '';
    if (d.detailsIntro) h += '<div class="callout"><p>' + fmt(d.detailsIntro) + '</p></div>';
    h += '<div class="grid2">' + d.details.map(function (g) {
      return '<div class="card detail-group"><h3>' + fmt(g.title) + '</h3>' + list(g.items) + '</div>';
    }).join('') + '</div>';
    return h;
  };

  /* 운영(정글 등) */
  PANELS.play = function (d) {
    var p = d.play, h = '';
    if (p.intro) h += '<div class="callout"><p>' + fmt(p.intro) + '</p></div>';
    if (p.cards) h += '<div class="grid2">' + p.cards.map(function (c) { return '<div class="card"><h3>' + fmt(c.title) + '</h3>' + (c.text ? '<p>' + fmt(c.text) + '</p>' : '') + list(c.items) + '</div>'; }).join('') + '</div>';
    if (p.routes && p.routes.length) {
      h += sectionTitle(p.routesTitle || '동선 예시', p.routesNote || '');
      h += '<div class="stack">' + p.routes.map(function (r) {
        var steps = r.steps.map(function (s, i) { return (i ? '<span class="arrow" aria-hidden="true">→</span>' : '') + '<span class="camp"><i>' + (i + 1) + '</i>' + esc(s) + '</span>'; }).join('');
        return '<div class="card route"><h3>' + esc(r.name) + (r.tag ? ' <span class="pill acc">' + esc(r.tag) + '</span>' : '') + '</h3><div class="route-steps">' + steps + '</div>' + (r.note ? '<p class="muted small">' + fmt(r.note) + '</p>' : '') + '</div>';
      }).join('') + '</div>';
    }
    (p.blocks || []).forEach(function (b) {
      h += sectionTitle(b.title, b.note || '');
      if (b.type === 'steps') h += '<div class="card"><ol class="steps-num">' + b.items.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ol></div>';
      else h += '<div class="card detail-group">' + list(b.items) + '</div>';
    });
    return h;
  };

  /* 상대 */
  function muRow(m) {
    var r = rosterByName(m.name);
    var small = m.games != null && m.games < 500 ? '<span class="small-sample">표본 적음</span>' : '';
    return '<li class="mu">' + avatar(m.name, r ? G.data[r.id] : null) + '<div><b>' + esc(m.name) + small + '</b>' + (m.tip ? '<p>' + fmt(m.tip) + '</p>' : '') + '</div>' +
      '<div class="wr">' + esc(m.wr) + (m.games != null ? '<span>' + Number(m.games).toLocaleString('ko-KR') + '판</span>' : '') + '</div></li>';
  }
  PANELS.matchups = function (d) {
    var m = d.matchups, h = '';
    if (m.intro) h += '<div class="callout"><p>' + fmt(m.intro) + '</p></div>';
    h += '<p class="src">' + fmt(m.source) + '</p>';
    h += '<div class="grid2"><div class="card hard"><h3>어려운 상대 <span class="tiny">(' + esc(d.name) + ' 승률이 낮은 순)</span></h3><ul class="mu-list">' + m.hard.map(muRow).join('') + '</ul></div>';
    h += '<div class="card easy"><h3>편한 상대 <span class="tiny">(' + esc(d.name) + ' 승률이 높은 순)</span></h3><ul class="mu-list">' + m.easy.map(muRow).join('') + '</ul></div></div>';
    if (m.types) {
      h += sectionTitle('유형으로 보는 상성');
      h += '<div class="grid2"><div class="card cons"><h3>힘든 유형</h3>' + list(m.types.hard) + '</div><div class="card pros"><h3>좋아하는 유형</h3>' + list(m.types.easy) + '</div></div>';
    }
    if (m.note) h += '<p class="small muted" style="margin-top:12px">' + fmt(m.note) + '</p>';
    return h;
  };

  /* 룬·아이템 */
  PANELS.build = function (d) {
    var b = d.build, h = '';
    if (b.intro) h += '<div class="callout"><p>' + fmt(b.intro) + '</p></div>';
    h += '<p class="src">' + fmt(b.source) + '</p>';
    if (b.spells) h += sectionTitle('소환사 주문') + '<div class="card"><p style="margin:0"><strong>' + esc(b.spells.names) + '</strong> <span class="rate">' + esc(b.spells.rate || '') + '</span></p>' + (b.spells.note ? '<p class="muted small" style="margin:6px 0 0">' + fmt(b.spells.note) + '</p>' : '') + '</div>';
    if (b.runes) {
      h += sectionTitle('룬', b.runesNote || '');
      h += '<div class="rune-pages">' + b.runes.map(function (pg) {
        var tree = function (t) {
          return '<div class="rune-tree"><h4>' + esc(t.tree) + '</h4>' + t.runes.map(function (r) { return '<div class="rune' + (r.key ? ' key-rune' : '') + '"><div><b>' + esc(r.name) + '</b><span>' + fmt(r.desc) + '</span></div></div>'; }).join('') + '</div>';
        };
        return '<div class="card rune-page"><h3>' + esc(pg.title) + '</h3><p class="rate">' + esc(pg.rate || '') + '</p>' +
          (pg.primary ? tree(pg.primary) : '') + (pg.secondary ? tree(pg.secondary) : '') +
          (pg.same ? '<p class="muted small" style="margin:10px 0 0">' + fmt(pg.same) + '</p>' : '') +
          (pg.pick ? '<div class="callout" style="margin-bottom:0"><p>' + fmt(pg.pick) + '</p></div>' : '') + '</div>';
      }).join('') + '</div>';
      if (b.shards) h += '<div class="card" style="margin-top:14px"><h3>능력치 조각</h3><div class="shards">' + b.shards.items.map(function (s) { return '<span class="pill acc">' + esc(s) + '</span>'; }).join('') + '</div>' + (b.shards.note ? '<p class="muted small" style="margin:8px 0 0">' + fmt(b.shards.note) + '</p>' : '') + '</div>';
    }
    if (b.order) {
      h += sectionTitle('스킬 올리는 순서', b.order.note || '');
      var seq = b.order.seq.split('');
      var g = '<div class="order-grid" role="table" aria-label="레벨별 스킬 순서"><div class="h"></div>';
      for (var i = 1; i <= 18; i++) g += '<div class="h">' + i + '</div>';
      ['Q', 'W', 'E', 'R'].forEach(function (k) {
        g += '<div class="lab">' + keyHtml(k) + '</div>';
        for (var j = 0; j < 18; j++) g += '<div class="c' + (seq[j] === k ? ' k-' + k.toLowerCase() : '') + '">' + (seq[j] === k ? (j + 1) : '') + '</div>';
      });
      g += '</div>';
      h += '<div class="card"><div class="order">' + g + '</div>' + (b.order.rate ? '<p class="rate" style="margin:8px 0 0">' + esc(b.order.rate) + '</p>' : '') + '</div>';
    }
    if (b.paths) {
      h += sectionTitle('아이템 순서', b.pathsNote || '');
      h += '<div class="stack">' + b.paths.map(function (p) {
        return '<div class="card"><h3>' + esc(p.title) + '</h3>' + (p.text ? '<p class="muted small">' + fmt(p.text) + '</p>' : '') + (p.rows || []).map(function (row) {
          return '<div class="build-path">' + row.items.map(function (it, i) { return (i ? '<span class="arrow" aria-hidden="true">→</span>' : '') + '<span class="it">' + esc(it) + '</span>'; }).join('') + (row.rate ? ' <span class="rate">' + esc(row.rate) + '</span>' : '') + '</div>';
        }).join('') + '</div>';
      }).join('') + '</div>';
    }
    if (b.items) {
      h += sectionTitle('아이템 설명', b.itemsNote || '');
      h += '<div class="items">' + b.items.map(function (it) {
        return '<div class="item"><b>' + esc(it.name) + '</b><span class="gold">' + esc(it.gold || '') + '</span><p>' + fmt(it.stats || '') + '</p>' + (it.when ? '<p><strong>언제:</strong> ' + fmt(it.when) + '</p>' : '') + '</div>';
      }).join('') + '</div>';
    }
    return h;
  };

  /* 성장 단계 */
  function drillKey(d) { return 'lolguide:' + d.id + ':drills'; }
  function notesKey(d) { return 'lolguide:' + d.id + ':notes'; }
  function stageProgress(d, st, saved) {
    var n = st.drills.length, done = 0;
    st.drills.forEach(function (x) { if (saved[x.id]) done++; });
    return { n: n, done: done, pct: n ? Math.round(done * 100 / n) : 0 };
  }
  PANELS.stages = function (d, sub) {
    var saved = store.get(drillKey(d), {}) || {};
    var st = d.stages.filter(function (s) { return s.id === sub; })[0] || d.stages[0];
    var h = '';
    if (d.stagesIntro) h += '<div class="callout"><p>' + fmt(d.stagesIntro) + '</p></div>';
    h += '<div class="stage-tabs" role="tablist" aria-label="성장 단계">' + d.stages.map(function (s) {
      var p = stageProgress(d, s, saved);
      return '<a class="stage-tab" role="tab" href="#/' + encodeURIComponent(d.id) + '/stages/' + s.id + '" aria-selected="' + (s === st ? 'true' : 'false') + '" style="text-decoration:none;color:inherit"><b>' + esc(s.name) + '</b><span>' + esc(s.who) + '</span><span class="bar" aria-hidden="true"><i data-bar="' + s.id + '" style="width:' + p.pct + '%"></i></span></a>';
    }).join('') + '</div>';
    var p = stageProgress(d, st, saved);
    h += '<div class="grid2">';
    h += '<div class="card"><h3>이 단계의 목표</h3><p>' + fmt(st.goal) + '</p><h3 style="margin-top:14px">배울 것</h3>' + list(st.learn) + '</div>';
    h += '<div class="card"><h3>연습 과제</h3><div class="progress"><span id="pText">' + p.done + ' / ' + p.n + ' 완료</span><span class="bar"><i id="pBar" style="width:' + p.pct + '%"></i></span></div><ul class="drills">' + st.drills.map(function (x) {
      return '<li class="drill"><label><input type="checkbox" data-drill="' + esc(x.id) + '"' + (saved[x.id] ? ' checked' : '') + '><div><b>' + fmt(x.text) + '</b>' + (x.how ? '<span>' + fmt(x.how) + '</span>' : '') + '</div></label></li>';
    }).join('') + '</ul><p class="tiny" style="margin:8px 0 0">체크한 과제는 이 컴퓨터의 브라우저에만 기억됩니다. <button type="button" class="reset-btn" id="resetStage">이 단계 체크 지우기</button></p></div>';
    h += '<div class="card cons"><h3>자주 하는 실수</h3>' + list(st.mistakes) + '</div>';
    h += '<div class="card pros"><h3>다음 단계로 가는 기준</h3><p>' + fmt(st.next) + '</p></div>';
    h += '</div>';
    h += '<div class="card notes" style="margin-top:14px"><h3>내 연습 메모</h3><p class="tiny" style="margin-top:-4px">정글 한 바퀴 시간, 자주 죽는 장면 같은 것을 적어 두세요. 이 컴퓨터에 자동으로 저장됩니다.</p><textarea id="notes" aria-label="내 연습 메모">' + esc(store.get(notesKey(d), '')) + '</textarea><div class="saved" id="savedMsg"></div></div>';
    return h;
  };
  AFTER.stages = function (d, panel, sub) {
    var st = d.stages.filter(function (s) { return s.id === sub; })[0] || d.stages[0];
    function refresh() {
      var saved = store.get(drillKey(d), {}) || {};
      var p = stageProgress(d, st, saved);
      var t = document.getElementById('pText'); if (t) t.textContent = p.done + ' / ' + p.n + ' 완료';
      var b = document.getElementById('pBar'); if (b) b.style.width = p.pct + '%';
      d.stages.forEach(function (s) {
        var el = panel.querySelector('[data-bar="' + s.id + '"]');
        if (el) el.style.width = stageProgress(d, s, saved).pct + '%';
      });
    }
    panel.addEventListener('change', function (ev) {
      var cb = ev.target.closest('input[data-drill]'); if (!cb) return;
      var saved = store.get(drillKey(d), {}) || {};
      if (cb.checked) saved[cb.getAttribute('data-drill')] = true; else delete saved[cb.getAttribute('data-drill')];
      store.set(drillKey(d), saved);
      refresh();
    });
    var reset = document.getElementById('resetStage');
    if (reset) reset.addEventListener('click', function () {
      var saved = store.get(drillKey(d), {}) || {};
      st.drills.forEach(function (x) { delete saved[x.id]; });
      store.set(drillKey(d), saved);
      Array.prototype.forEach.call(panel.querySelectorAll('input[data-drill]'), function (c) { c.checked = false; });
      refresh();
    });
    var ta = document.getElementById('notes'), msg = document.getElementById('savedMsg'), timer;
    if (ta) ta.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var ok = store.set(notesKey(d), ta.value);
        msg.textContent = ok ? '저장했습니다.' : '이 브라우저에서는 저장할 수 없습니다(개인 창 등).';
      }, 400);
    });
  };

  /* 출처 */
  PANELS.sources = function (d) {
    var h = '';
    h += '<div class="callout"><p>이 페이지는 <strong>패치 ' + esc(d.patch) + '</strong> 기준이며, <strong>' + esc(d.checked) + '</strong>에 아래 자료로 확인했습니다. 글은 자료를 바탕으로 직접 정리해 썼습니다. 패치가 바뀌면 수치가 달라질 수 있습니다.</p></div>';
    h += sectionTitle('확인한 자료');
    h += '<div class="card"><ol class="sources">' + (d.sources || []).map(function (s) {
      return '<li><strong>' + esc(s.name) + '</strong>' + (s.url ? ' — <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.url) + '</a>' : '') + '<br><span class="small muted">' + fmt(s.what) + '</span></li>';
    }).join('') + '</ol></div>';
    if (d.unsure && d.unsure.length) {
      h += sectionTitle('확인이 더 필요한 것', '확실하지 않은 수치는 넣지 않았거나 표시해 두었습니다');
      h += '<div class="card detail-group">' + list(d.unsure) + '</div>';
    }
    if (d.changelog && d.changelog.length) {
      h += sectionTitle('최근 바뀐 점');
      h += '<div class="card detail-group">' + list(d.changelog) + '</div>';
    }
    return h;
  };

  /* ───────── 시작 ───────── */
  function start() {
    main = document.getElementById('main');
    initTheme();
    window.addEventListener('hashchange', route);
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
