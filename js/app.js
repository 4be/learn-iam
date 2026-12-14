(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- Theme ---------- */
  function applyThemeColor() {
    var bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    var m = $('meta[name="theme-color"]'); if (m && bg) m.setAttribute('content', bg);
  }
  $('#themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', cur);
    localStorage.setItem('iam-theme', cur);
    applyThemeColor();
  });
  applyThemeColor();

  /* ---------- Router ---------- */
  var ROUTES = ['concept', 'architecture', 'core', 'usecases', 'quiz'];
  function route() {
    var r = (location.hash.replace(/^#\/?/, '') || 'concept').split('/')[0];
    if (ROUTES.indexOf(r) < 0) r = 'concept';
    $$('.page').forEach(function (p) { p.classList.toggle('active', p.id === 'page-' + r); });
    $$('[data-route]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-route') === r); });
    var page = $('#page-' + r);
    document.title = page.getAttribute('data-title') + ' · Learn IAM';
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* In-page jump buttons (kept off the hash so routing stays clean) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]');
    if (!b) return;
    var el = document.getElementById(b.getAttribute('data-go'));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Core concepts ---------- */
  function renderCore() {
    $('#coreList').innerHTML = window.CORE.map(function (c, i) {
      return '<details class="acc"><summary><span class="num">' + String(i + 1).padStart(2, '0') + '</span>' + esc(c.t) +
        '<span class="sub">' + esc(c.sub) + '</span></summary><div class="body">' + c.html +
        '<div class="know"><b>You know it when…</b> ' + esc(c.know) + '</div></div></details>';
    }).join('');
  }

  /* ---------- Use cases ---------- */
  var TYPE_LABEL = { collect: 'Collect', decide: 'Decision', action: 'Action', end: 'Success', fail: 'Failure' };

  function journeyHTML(nodes) {
    return '<div class="legend"><span><i style="background:var(--blue)"></i>collect</span><span><i style="background:var(--amber)"></i>decision</span><span><i style="background:var(--violet)"></i>action</span><span><i style="background:var(--ok)"></i>end</span></div>' +
      '<div class="journey">' + nodes.map(function (n) {
        var outs = (n[3] || []).map(function (o) { return '<span class="out ' + o[1] + '">' + esc(o[0]) + '</span>'; }).join('');
        return '<div class="jnode ' + n[0] + '"><div class="jbox"><div class="ty">' + TYPE_LABEL[n[0]] + '</div><div class="nm">' + esc(n[1]) +
          '</div><div class="ds">' + n[2] + '</div>' + (outs ? '<div class="outs">' + outs + '</div>' : '') + '</div></div>';
      }).join('') + '</div>';
  }

  function list(items) { return '<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }

  var TAG_PILL = { Customer: 'teal', Workforce: 'blue', Partner: 'violet' };

  function renderUseCases() {
    var tags = ['All'].concat(window.USECASES.map(function (u) { return u.tag; }).filter(function (t, i, a) { return a.indexOf(t) === i; }));
    $('#ucFilter').innerHTML = tags.map(function (t, i) {
      return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-tag="' + t + '">' + t + '</button>';
    }).join('');

    $('#ucList').innerHTML = window.USECASES.map(function (u, i) {
      return '<article class="card uc" data-tag="' + u.tag + '" id="uc-' + u.id + '">' +
        '<div class="uc-head"><span class="pill ' + TAG_PILL[u.tag] + '">' + u.tag.toUpperCase() + '</span> <span class="muted small">Case ' + (i + 1) + '</span>' +
        '<h3>' + esc(u.title) + '</h3><p class="small muted">' + u.problem + '</p></div>' +
        '<div class="uc-body"><div class="tabs" role="tablist">' +
          '<button class="on" data-pane="j">Journey</button><button data-pane="f">ForgeRock</button><button data-pane="p">Ping</button><button data-pane="x">Pitfalls</button>' +
        '</div>' +
        '<div class="pane on" data-pane="j">' + journeyHTML(u.journey) + '</div>' +
        '<div class="pane" data-pane="f">' + list(u.forgerock) + '</div>' +
        '<div class="pane" data-pane="p">' + list(u.ping) + '<div class="callout" style="margin-top:10px"><p class="small">' + u.okta + '</p></div></div>' +
        '<div class="pane" data-pane="x"><div class="callout warn">' + list(u.pitfalls) + '</div></div>' +
        '</div></article>';
    }).join('');

    $('#ucFilter').addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      $$('#ucFilter .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
      var t = b.getAttribute('data-tag');
      $$('#ucList .uc').forEach(function (a) { a.style.display = (t === 'All' || a.getAttribute('data-tag') === t) ? '' : 'none'; });
    });

    $('#ucList').addEventListener('click', function (e) {
      var b = e.target.closest('.tabs button'); if (!b) return;
      var card = b.closest('.uc'), p = b.getAttribute('data-pane');
      $$('.tabs button', card).forEach(function (x) { x.classList.toggle('on', x === b); });
      $$('.pane', card).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-pane') === p); });
    });
  }

  /* ---------- Quiz ---------- */
  var Q = window.QUIZ;
  var CATS = ['All'].concat(Q.map(function (q) { return q.c; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
  var STORE = 'iam-quiz-v1';
  var state = null;
  var setup = { cat: 'All', count: 10 };

  function loadStats() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function saveStats(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) { /* private mode */ } }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function prepare(q) {
    var idx = shuffle(q.o.map(function (_, i) { return i; }));
    return { c: q.c, q: q.q, e: q.e, o: idx.map(function (i) { return q.o[i]; }), a: idx.indexOf(q.a), src: q };
  }

  function quizSetup() {
    var st = loadStats();
    var root = $('#quizRoot');
    var avail = function (c) { return c === 'All' ? Q.length : Q.filter(function (q) { return q.c === c; }).length; };
    root.innerHTML =
      '<p class="lead">' + Q.length + ' questions on concepts, protocols, architecture, ForgeRock/Ping and banking use cases. Everything runs in your browser, and progress is saved on this device.</p>' +
      '<div class="stats"><div class="stat"><b>' + (st.attempts || 0) + '</b><span>attempts</span></div>' +
      '<div class="stat"><b>' + (st.best != null ? st.best + '%' : '–') + '</b><span>best score</span></div>' +
      '<div class="stat"><b>' + (st.last != null ? st.last + '%' : '–') + '</b><span>last score</span></div></div>' +
      '<div class="card q-setup">' +
        '<div class="row"><b>Topic</b><div class="uc-filter" id="qCats">' + CATS.map(function (c) {
          return '<button class="chip' + (c === setup.cat ? ' on' : '') + '" data-cat="' + c + '">' + c + ' <span class="muted">' + avail(c) + '</span></button>';
        }).join('') + '</div></div>' +
        '<div class="row"><b>Questions</b><div class="uc-filter" id="qCount">' + [5, 10, 20, 0].map(function (n) {
          return '<button class="chip' + (n === setup.count ? ' on' : '') + '" data-n="' + n + '">' + (n || 'All') + '</button>';
        }).join('') + '</div></div>' +
        '<button class="btn block" id="qStart">Start quiz</button>' +
        (st.wrong && st.wrong.length ? '<button class="btn ghost block" id="qWrong" style="margin-top:10px">Practise my ' + st.wrong.length + ' missed question' + (st.wrong.length > 1 ? 's' : '') + '</button>' : '') +
      '</div>';

    $('#qCats').addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      setup.cat = b.getAttribute('data-cat');
      $$('#qCats .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
    });
    $('#qCount').addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      setup.count = +b.getAttribute('data-n');
      $$('#qCount .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
    });
    $('#qStart').addEventListener('click', function () {
      var pool = setup.cat === 'All' ? Q : Q.filter(function (q) { return q.c === setup.cat; });
      pool = shuffle(pool);
      if (setup.count) pool = pool.slice(0, setup.count);
      start(pool);
    });
    var w = $('#qWrong');
    if (w) w.addEventListener('click', function () {
      var pool = Q.filter(function (q) { return st.wrong.indexOf(q.q) >= 0; });
      start(shuffle(pool));
    });
  }

  function start(pool) {
    state = { items: pool.map(prepare), i: 0, score: 0, results: [] };
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function renderQuestion() {
    var it = state.items[state.i], n = state.items.length;
    var keys = 'ABCDEFG';
    $('#quizRoot').innerHTML =
      '<div class="q-meta"><span>Question ' + (state.i + 1) + ' / ' + n + '</span><span>Score ' + state.score + '</span></div>' +
      '<div class="q-progress"><div style="width:' + (state.i / n * 100) + '%"></div></div>' +
      '<span class="pill teal">' + esc(it.c) + '</span>' +
      '<div class="q-text">' + esc(it.q) + '</div>' +
      '<div class="opts">' + it.o.map(function (o, i) {
        return '<button class="opt" data-i="' + i + '"><span class="k">' + keys[i] + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>' +
      '<div id="qFeedback"></div>' +
      '<div class="q-actions"><button class="btn ghost" id="qQuit">Quit</button><button class="btn" id="qNext" style="flex:1" disabled>' + (state.i + 1 === n ? 'See result' : 'Next') + '</button></div>';

    $$('.opt').forEach(function (b) {
      b.addEventListener('click', function () { answer(+b.getAttribute('data-i')); });
    });
    $('#qNext').addEventListener('click', function () {
      state.i++;
      if (state.i >= state.items.length) finish(); else { renderQuestion(); window.scrollTo(0, 0); }
    });
    $('#qQuit').addEventListener('click', quizSetup);
  }

  function answer(i) {
    var it = state.items[state.i];
    var ok = i === it.a;
    if (ok) state.score++;
    state.results.push({ item: it, chosen: i, ok: ok });
    $$('.opt').forEach(function (b, j) {
      b.disabled = true;
      if (j === it.a) b.classList.add('correct');
      else if (j === i) b.classList.add('wrong');
    });
    $('#qFeedback').innerHTML = '<div class="explain"><b class="r ' + (ok ? 'ok">✓ Correct' : 'no">✗ Not quite') + '</b>' + esc(it.e) + '</div>';
    $('.q-meta span:last-child').textContent = 'Score ' + state.score;
    var nx = $('#qNext'); nx.disabled = false;
    $('#qFeedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function finish() {
    var n = state.items.length, pct = Math.round(state.score / n * 100);
    var st = loadStats();
    st.attempts = (st.attempts || 0) + 1;
    st.last = pct;
    st.best = Math.max(st.best || 0, pct);
    var wrong = st.wrong || [];
    state.results.forEach(function (r) {
      var k = r.item.src.q, at = wrong.indexOf(k);
      if (!r.ok && at < 0) wrong.push(k);
      if (r.ok && at >= 0) wrong.splice(at, 1);
    });
    st.wrong = wrong;
    saveStats(st);

    var msg = pct >= 90 ? 'Excellent. You could lead the IAM design review.' :
      pct >= 70 ? 'Solid. Review the missed ones below.' :
      pct >= 50 ? 'Getting there. Revisit Core concepts for the topics you missed.' :
      'Worth another pass through Concept and Core concepts.';
    var C = 2 * Math.PI * 64, off = C * (1 - pct / 100);
    var missed = state.results.filter(function (r) { return !r.ok; });

    $('#quizRoot').innerHTML =
      '<div class="card" style="text-align:center">' +
        '<div class="score-ring"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" fill="none" stroke="var(--line)" stroke-width="12"/>' +
        '<circle cx="75" cy="75" r="64" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + off + '"/></svg>' +
        '<div class="val">' + pct + '%</div></div>' +
        '<p><strong>' + state.score + ' of ' + n + ' correct</strong></p><p class="muted">' + msg + '</p>' +
        '<div class="q-actions"><button class="btn ghost" id="qHome" style="flex:1">New quiz</button>' +
        (missed.length ? '<button class="btn" id="qRetry" style="flex:1">Retry missed (' + missed.length + ')</button>' : '') + '</div>' +
      '</div>' +
      (missed.length ? '<h3>Review</h3><div class="card">' + missed.map(function (r) {
        return '<div class="review-item"><div class="qq">' + esc(r.item.q) + '</div>' +
          '<div class="ans">✓ ' + esc(r.item.o[r.item.a]) + '</div>' +
          '<div class="muted small">' + esc(r.item.e) + '</div></div>';
      }).join('') + '</div>' : '');

    $('#qHome').addEventListener('click', quizSetup);
    var rt = $('#qRetry');
    if (rt) rt.addEventListener('click', function () { start(shuffle(missed.map(function (r) { return r.item.src; }))); });
    window.scrollTo(0, 0);
  }

  /* ---------- Boot ---------- */
  renderCore();
  renderUseCases();
  quizSetup();
  route();
})();
