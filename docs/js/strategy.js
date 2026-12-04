/* ==========================================================================
   strategy.js — behaviour for the prototypes added to support Frontier's
   digital strategy: Ask Frontier (6), Know what's working (7), the people
   directory project, QW19 and QW20. Loaded after data.js and wireframe.js.
   ========================================================================== */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function monthYear(s) { var p = String(s).split('-'); return p.length > 1 ? MONTHS[+p[1] - 1] + ' ' + p[0] : s; }
  function root() { return (document.body.getAttribute('data-root') || guessRoot()); }
  function guessRoot() {
    var path = location.pathname;
    return /\/(pages|qw|modules)\/[^/]*$/.test(path) ? '../' : './';
  }
  function insight(id) { return (window.FE.INSIGHTS || []).filter(function (i) { return i.id === id; })[0]; }
  function person(id) { return window.FE.PEOPLE[id]; }
  function insightUrl(item) {
    if (!item) return '#';
    if (item.url) return root() + 'pages/' + item.url;
    if (item.type === 'Article' || item.type === 'News') return root() + 'pages/article.html?id=' + item.id;
    if (item.type === 'Case study') return root() + 'pages/case-study.html';
    return root() + 'pages/insights.html';
  }
  function query(name) { var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; }

  /* --- Ask Frontier answers ------------------------------------------------
     Only the North Sea answer is written out in full, from the key findings of
     the live article. The others show the structure, with real sources and
     people and the answer text left as a placeholder. */
  var ANSWERS = [
    { area: 'Energy', id: 'north-sea', test: /north sea|drill|oil|gas (price|production)|energy (price|security)|lng/i,
      title: 'Would more North Sea production lower UK energy prices?',
      paras: [
        'Not materially, on Frontier’s analysis. Oil and gas prices are set in international markets, so extra UK production would make little difference to what households and businesses pay [1][2].',
        'UK offshore production peaked at around 4.5 million barrels of oil equivalent a day in 1999 and was about 1.09 million in 2024, still enough to meet almost half of UK oil and gas needs [1]. More production would improve resilience somewhat for gas, but too slowly to shield the UK from near-term shocks [2].',
        'The effect on emissions depends on what UK gas replaces: imported LNG is around three times as emissions-intensive, while pipeline gas from Norway is much less so [1][3]. Frontier’s view is that the serious questions are about growth, jobs, tax revenues, emissions and the pace of the transition [3].'
      ],
      sources: ['north-sea-article', 'north-sea-part-one', 'north-sea-part-two', 'north-sea-news'],
      people: ['dan-roberts', 'claire-thornhill', 'sharon-white'], hub: { label: 'North Sea oil and gas hub', url: 'pages/topic.html?id=north-sea' },
      follow: ['What would more production mean for jobs and tax?', 'How does UK gas compare with imported LNG on emissions?'] },
    { area: 'Competition', id: 'merger', test: /merger|efficienc|benefit|cma|commission|consolidation/i,
      title: 'How are merger benefits assessed in Europe?',
      paras: [
        '[Two or three sentences drawn from the pieces below on how the European Commission proposes to weigh benefits in merger control [1].]',
        '[A sentence on green efficiencies and what they mean for consumers [2], and on how the Vodafone and Three UK merger was cleared on efficiency arguments [3].]'
      ],
      sources: ['merger-benefits-ec', 'green-efficiencies', 'vodafone-three'],
      people: ['goran-serdarevic', 'jon-adlard'], hub: { label: 'Competition', url: 'pages/expertise.html?id=competition' },
      follow: ['What did Frontier do on Vodafone and Three?', 'Who are Frontier’s testifying experts in competition?'] },
    { area: 'Water', id: 'water', test: /water|cunliffe|ofwat|price review/i,
      title: 'What could a supervisory approach to water regulation look like?',
      paras: [
        '[Two or three sentences drawn from Frontier’s Cunliffe review papers on how a supervisory approach could work in practice [1].]',
        '[A sentence on the questions Frontier poses for the industry, with a pointer to the rest of the series.]'
      ],
      sources: ['cunliffe-supervisory'],
      people: ['annabelle-ong', 'ecem-can'], hub: { label: 'Cunliffe review hub', url: 'pages/topic.html?id=cunliffe' },
      follow: ['What did the Cunliffe review recommend?'] },
    { area: 'Economics of AI', id: 'ai', test: /\bai\b|artificial intelligence|algorithm/i,
      title: 'How should the UK regulate AI?',
      paras: [
        'Frontier has argued that the UK can set a “third way” on AI regulation that helps unlock innovation [1]. [A sentence on assurance in energy [2] and one on the disputes Frontier expects as AI is litigated [3].]'
      ],
      sources: ['ai-regulation-uk', 'ai-energy-assurance', 'ai-courts'],
      people: ['sharon-white'], hub: { label: 'Economics of AI', url: 'pages/insights.html?sector=Economics%20of%20AI' },
      follow: ['What disputes is AI likely to create?'] }
  ];
  var ADVICE = /should i (buy|sell|invest)|invest in|legal advice|tax advice|my (company|case|claim)/i;
  var STOP = ['the', 'a', 'an', 'of', 'and', 'or', 'in', 'on', 'to', 'for', 'is', 'are', 'what', 'how', 'why', 'does', 'do', 'will', 'would', 'could', 'can', 'uk', 'frontier', 'about', 'with', 'be'];

  function closest(q) {
    var words = q.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && STOP.indexOf(w) === -1; });
    if (!words.length) return [];
    return (window.FE.INSIGHTS || []).map(function (i) {
      var t = (i.title + ' ' + (i.sectors || []).join(' ') + ' ' + (i.expertise || []).join(' ')).toLowerCase();
      var score = words.filter(function (w) { return t.indexOf(w) !== -1; }).length;
      return { item: i, score: score };
    }).filter(function (r) { return r.score > 0; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 4).map(function (r) { return r.item; });
  }

  function sourcesHtml(ids) {
    return '<ol class="ask-sources">' + ids.map(function (id) {
      var i = insight(id); if (!i) return '';
      return '<li><a href="' + esc(insightUrl(i)) + '">' + esc(i.title) + '</a><span class="muted small">' + esc(i.type) + ' · ' + esc(monthYear(i.date)) + '</span></li>';
    }).join('') + '</ol>';
  }
  function peopleHtml(ids) {
    return '<ul class="ask-people">' + ids.map(function (id) {
      var p = person(id); if (!p) return '';
      return '<li class="person-card"><span class="wf-placeholder avatar">Photo</span><div><h4><a href="#" data-profile>' + esc(p.name) + '</a></h4><p class="muted small">' + esc(p.role) + ' · ' + esc((p.areas || []).slice(0, 2).join(', ')) + '</p></div></li>';
    }).join('') + '</ul>';
  }
  function cite(text) { return esc(text).replace(/\[(\d)\]/g, '<sup class="cite">[$1]</sup>'); }

  function renderAnswer(q, out) {
    var html;
    if (ADVICE.test(q)) {
      html = '<div class="ask-answer is-refusal"><p class="ask-label">Ask Frontier</p><h2>We can’t advise on individual decisions</h2>' +
        '<p>Ask Frontier summarises what Frontier has published. It doesn’t give investment, legal or tax advice, or advice on a particular case.</p>' +
        '<p><a class="btn" href="' + root() + 'pages/contact.html?route=new">Talk to the team about your situation</a></p></div>';
    } else {
      var a = ANSWERS.filter(function (x) { return x.test.test(q); })[0];
      if (a) {
        html = '<div class="ask-answer"><p class="ask-label">AI summary of Frontier’s published work</p><h2>' + esc(q) + '</h2>' +
          a.paras.map(function (p) { return '<p>' + cite(p) + '</p>'; }).join('') +
          '<p class="ask-check small muted">Written by AI from the pieces listed below and nothing else. Check the sources before relying on it.</p>' +
          '<div class="ask-cols"><section><h3>Sources</h3>' + sourcesHtml(a.sources) + '</section>' +
          '<section><h3>People to talk to</h3>' + peopleHtml(a.people) +
          '<p><a href="' + root() + 'pages/contact.html?route=new&amp;area=' + encodeURIComponent(a.area) + '">Ask one of them a question</a></p></section></div>' +
          '<p class="ask-more">More in <a href="' + root() + a.hub.url + '">' + esc(a.hub.label) + '</a></p>' +
          '<div class="ask-follow"><p class="h-small">Follow-up questions</p><div class="chip-row">' +
          a.follow.map(function (f) { return '<button type="button" class="chip" data-ask-q="' + esc(f) + '">' + esc(f) + '</button>'; }).join('') + '</div></div>' +
          feedbackHtml() + '</div>';
      } else {
        var near = closest(q);
        html = '<div class="ask-answer is-nomatch"><p class="ask-label">Ask Frontier</p><h2>We haven’t found a confident answer</h2>' +
          '<p>Ask Frontier only answers from what Frontier has published, and nothing we’ve published answers this directly. Rather than guess, here ' + (near.length ? 'are the closest pieces:' : 'is who to ask:') + '</p>' +
          (near.length ? sourcesHtml(near.map(function (i) { return i.id; })) : '') +
          '<p><a class="btn" href="' + root() + 'pages/contact.html?route=new">Ask our team instead</a></p>' + feedbackHtml() + '</div>';
      }
    }
    out.innerHTML = html;
    out.hidden = false;
    var h = $('h2', out); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
  }
  function feedbackHtml() {
    return '<div class="ask-feedback" data-ask-feedback><span>Was this useful?</span> <button type="button" class="btn btn-secondary btn-sm" data-ask-rate="yes">Yes</button> <button type="button" class="btn btn-secondary btn-sm" data-ask-rate="no">No</button><span class="small muted" data-ask-thanks hidden>Thanks. Answers marked unhelpful are reviewed by the team.</span></div>';
  }

  function initAsk() {
    var form = $('#ask-form');
    if (!form) return;
    var input = $('#ask-q'), out = $('#ask-out'), status = $('#ask-status');
    function run(q) {
      q = (q || '').trim();
      if (!q) { $('.field-error', form).hidden = false; input.focus(); return; }
      $('.field-error', form).hidden = true;
      input.value = q;
      try { history.replaceState(null, '', location.pathname + '?q=' + encodeURIComponent(q)); } catch (e) {}
      status.hidden = false; status.textContent = 'Searching Frontier’s published work…';
      out.hidden = true;
      setTimeout(function () { status.hidden = true; status.textContent = ''; renderAnswer(q, out); }, 650);
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ask-q]');
      if (b) { e.preventDefault(); run(b.getAttribute('data-ask-q')); window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' }); return; }
      var r = e.target.closest('[data-ask-rate]');
      if (r) { var w = r.closest('[data-ask-feedback]'); $all('button', w).forEach(function (x) { x.disabled = true; }); $('[data-ask-thanks]', w).hidden = false; }
    });
    var q = query('q'); if (q) run(q);
  }

  /* --- Ask about this article (article page) ---------------------------- */
  var ARTICLE_QA = [
    { test: /price|bill|cheap|cost/i, a: 'More production would not materially cut prices, which are set in international markets.' },
    { test: /emission|lng|carbon|climate|norway/i, a: 'Whether emissions fall depends on what UK gas replaces: imported LNG is around three times as emissions-intensive, pipeline gas from Norway much less so.' },
    { test: /resilien|security|shock|supply/i, a: 'Resilience would improve somewhat for gas, but too slowly to shield the UK from near-term shocks.' },
    { test: /left|how much|production|peak|barrel/i, a: 'UK offshore production peaked at around 4.5m barrels of oil equivalent a day in 1999 and was about 1.09m in 2024, still enough to meet almost half of UK oil and gas needs.' },
    { test: /job|tax|growth|transition/i, a: 'The article says the serious questions are about growth, jobs, tax revenues, emissions and the pace of the transition. Part two of the report looks at them in detail.' }
  ];
  function initArticleAsk() {
    var box = $('#art-ask');
    if (!box) return;
    var form = $('form', box), input = $('#art-ask-q'), out = $('#art-ask-out');
    function run(q) {
      q = (q || '').trim(); if (!q) { input.focus(); return; }
      input.value = q;
      var hit = ARTICLE_QA.filter(function (x) { return x.test.test(q); })[0];
      out.innerHTML = hit
        ? '<p class="ask-label">From this article</p><p>' + esc(hit.a) + '</p><p class="small muted">AI summary of this article only. <a href="#ar-title">Read the full piece</a> for the reasoning.</p>'
        : '<p class="ask-label">Not covered here</p><p>This article doesn’t answer that. <a href="' + root() + 'pages/ask.html?q=' + encodeURIComponent(q) + '">Ask across everything Frontier has published</a>.</p>';
      out.hidden = false;
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); });
    $all('[data-art-q]', box).forEach(function (b) { b.addEventListener('click', function () { run(b.getAttribute('data-art-q')); }); });
  }

  /* --- Know what's working dashboard ------------------------------------ */
  var PERIOD = { '30d': 1, 'qtr': 2.9, 'ytd': 10.6 };
  var PRACTICE = { all: 1, energy: 0.34, competition: 0.22, policy: 0.18, water: 0.08 };
  var TOPICS = [
    { name: 'North Sea oil and gas', base: 1840, practice: 'energy' },
    { name: 'Merger control and benefits', base: 1310, practice: 'competition' },
    { name: 'Economics of AI', base: 1120, practice: 'policy' },
    { name: 'Cunliffe review and water', base: 760, practice: 'water' },
    { name: 'Hydrogen and low-carbon gases', base: 690, practice: 'energy' }
  ];
  var ENQUIRIES = [
    { d: '2 Dec', area: 'Competition', practice: 'competition', from: 'Law firm', page: 'Competition page', to: 'Jon Adlard', hrs: 3, status: 'replied' },
    { d: '1 Dec', area: 'Energy', practice: 'energy', from: 'Energy company', page: 'North Sea hub', to: 'Dan Roberts', hrs: 5, status: 'opportunity' },
    { d: '1 Dec', area: 'Water', practice: 'water', from: 'Water company', page: 'Cunliffe review hub', to: 'Annabelle Ong', hrs: 26, status: 'replied' },
    { d: '28 Nov', area: 'Public Policy', practice: 'policy', from: 'Government department', page: 'Ask Frontier', to: 'Sharon White', hrs: 0, status: 'waiting' },
    { d: '27 Nov', area: 'Energy', practice: 'energy', from: 'Investor', page: 'COMET model page', to: 'Stefan Lorenczik', hrs: 4, status: 'replied' },
    { d: '26 Nov', area: 'Competition', practice: 'competition', from: 'In-house legal team', page: 'Credentials library', to: 'Goran Serdarevic', hrs: 2, status: 'opportunity' },
    { d: '25 Nov', area: 'Energy', practice: 'energy', from: 'Regulator', page: 'Hydrogen article', to: 'Catherine Galano', hrs: 30, status: 'replied' }
  ];
  var TERMS = [
    { t: 'hydrogen', n: 412, r: 147 }, { t: 'north sea', n: 388, r: 23 }, { t: 'expert witness', n: 166, r: 0 },
    { t: 'merger benefits', n: 151, r: 18 }, { t: 'comet', n: 133, r: 9 }, { t: 'ai regulation', n: 120, r: 31 },
    { t: 'price control', n: 97, r: 0 }, { t: 'transfer pricing', n: 74, r: 44 }
  ];
  var STATUS = { waiting: 'Awaiting reply', replied: 'Replied', opportunity: 'Became an opportunity' };

  function initDash() {
    var dash = $('#dash');
    if (!dash) return;
    var periodSel = $('#dash-period'), practiceSel = $('#dash-practice');
    var statusFilter = 'all';
    function fmt(n) { return Math.round(n).toLocaleString('en-GB'); }
    function render() {
      var p = PERIOD[periodSel.value] || 1, pr = practiceSel.value, f = PRACTICE[pr] || 1;
      var topics = TOPICS.filter(function (t) { return pr === 'all' || t.practice === pr; });
      var engaged = topics.reduce(function (s, t) { return s + t.base; }, 0) * p;
      var enq = ENQUIRIES.filter(function (e) { return pr === 'all' || e.practice === pr; });
      var qualified = Math.max(1, Math.round(38 * p * f));
      var routed = enq.filter(function (e) { return e.hrs <= 24; }).length / Math.max(1, enq.length) * 100;
      var hrs = enq.map(function (e) { return e.hrs; }).sort(function (a, b) { return a - b; });
      var median = hrs.length ? hrs[Math.floor(hrs.length / 2)] : 0;
      $('#k-engaged').textContent = fmt(engaged);
      $('#k-enquiries').textContent = fmt(qualified);
      $('#k-routed').textContent = Math.round(routed) + '%';
      $('#k-median').textContent = median + ' hrs';
      $('#k-subs').textContent = fmt(64 * p * f);
      $('#k-events').textContent = Math.round(Math.min(100, 72 + 6 * f)) + '%';
      var max = Math.max.apply(null, topics.map(function (t) { return t.base; }).concat([1]));
      $('#dash-topics').innerHTML = topics.map(function (t) {
        return '<li><span class="bar-label">' + esc(t.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round(t.base / max * 100) + '%"></span></span><span class="bar-value">' + fmt(t.base * p) + '</span></li>';
      }).join('') || '<li class="muted">No priority topics for this practice yet.</li>';
      var rows = enq.filter(function (e) { return statusFilter === 'all' || e.status === statusFilter; });
      $('#dash-enquiries').innerHTML = rows.map(function (e) {
        return '<tr><td>' + esc(e.d) + '</td><td>' + esc(e.area) + '</td><td>' + esc(e.from) + '</td><td>' + esc(e.page) + '</td><td>' + esc(e.to) + '</td><td>' + (e.status === 'waiting' ? '<span class="tag is-alert">' : '<span class="tag">') + esc(STATUS[e.status]) + '</span></td></tr>';
      }).join('') || '<tr><td colspan="6" class="muted">No enquiries with this status.</td></tr>';
      $('#dash-count').textContent = rows.length + (rows.length === 1 ? ' enquiry' : ' enquiries');
    }
    [periodSel, practiceSel].forEach(function (s) { s.addEventListener('change', render); });
    $all('[data-status]', dash).forEach(function (b) {
      b.addEventListener('click', function () {
        statusFilter = b.getAttribute('data-status');
        $all('[data-status]', dash).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        render();
      });
    });
    render();
  }

  /* Search terms list, used by the dashboard and QW20 */
  function initTerms() {
    $all('[data-terms]').forEach(function (box) {
      var list = $('[data-terms-list]', box), toggle = $('[data-terms-zero]', box);
      function render() {
        var only = toggle && toggle.checked;
        list.innerHTML = TERMS.filter(function (t) { return !only || t.r === 0; }).map(function (t) {
          return '<tr><td>' + esc(t.t) + '</td><td class="num">' + t.n + '</td><td class="num">' + (t.r === 0 ? '<span class="tag is-alert">No results</span>' : t.r) + '</td></tr>';
        }).join('');
      }
      if (toggle) toggle.addEventListener('change', render);
      render();
    });
  }

  /* --- People directory project: who can help with… --------------------- */
  var NEEDS = [
    { id: 'north-sea', label: 'North Sea oil and gas', match: function (p, id) { return authored(id, 'north-sea'); } },
    { id: 'mergers', label: 'Merger control', match: function (p) { return has(p, 'Merger Benefits Unit') || has(p, 'Competition'); } },
    { id: 'witness', label: 'An expert witness', match: function (p) { return !!p.testifying; } },
    { id: 'water', label: 'Water regulation', match: function (p) { return has(p, 'Water'); } },
    { id: 'ai', label: 'Economics of AI', match: function (p) { return has(p, 'Economics of AI'); } }
  ];
  function has(p, area) { return (p.areas || []).indexOf(area) !== -1; }
  function authored(id, topic) { return (window.FE.INSIGHTS || []).some(function (i) { return i.topic === topic && (i.authors || []).indexOf(id) !== -1; }); }
  function pieces(id) { return (window.FE.INSIGHTS || []).filter(function (i) { return (i.authors || []).indexOf(id) !== -1; }); }
  function initExperts() {
    var box = $('#ex-finder');
    if (!box) return;
    var out = $('#ex-results'), rec = $('#ex-record');
    function show(needId) {
      var need = NEEDS.filter(function (n) { return n.id === needId; })[0];
      $all('[data-need]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-need') === needId ? 'true' : 'false'); });
      var ids = Object.keys(window.FE.PEOPLE).filter(function (id) { return need.match(window.FE.PEOPLE[id], id); }).slice(0, 4);
      out.innerHTML = '<p class="result-count"><b>' + ids.length + '</b> people for ' + esc(need.label.toLowerCase()) + '</p>' + ids.map(function (id) {
        var p = person(id), w = pieces(id);
        var why = [p.role.indexOf('[') === -1 ? p.role : '', (p.areas || []).join(', ')];
        if (p.testifying) why.push('Testifying expert' + (p.forums ? ': ' + p.forums.join(', ') : ''));
        if (w.length) why.push(w.length + (w.length === 1 ? ' published piece' : ' published pieces'));
        return '<article class="person-card ex-card"><span class="wf-placeholder avatar">Photo</span><div><h3><button type="button" class="link-btn" data-person="' + esc(id) + '">' + esc(p.name) + '</button></h3><p class="muted small">' + esc(why.filter(Boolean).join(' · ')) + '</p></div></article>';
      }).join('');
      var first = ids[0]; if (first) record(first);
    }
    function record(id) {
      var p = person(id), w = pieces(id);
      rec.innerHTML = '<h3>' + esc(p.name) + '</h3><dl class="kv">' +
        '<dt>Role</dt><dd>' + esc(p.role) + '</dd>' +
        '<dt>Sectors and expertise</dt><dd>' + esc((p.areas || []).join(', ')) + '</dd>' +
        '<dt>One-line summary</dt><dd>[In their own words, as on the Facelift profile]</dd>' +
        '<dt>Topics</dt><dd>' + esc(w.map(function (i) { var t = (window.FE.TOPICS || []).filter(function (x) { return x.id === i.topic; })[0]; return t ? t.title : ''; }).filter(Boolean).filter(function (t, i, a) { return a.indexOf(t) === i; }).join(', ') || '[Topics]') + '</dd>' +
        '<dt>Testifying</dt><dd>' + (p.testifying ? esc((p.forums || []).join(', ')) : 'No') + '</dd>' +
        '<dt>Languages and office</dt><dd>[Languages] · [Office]</dd>' +
        '<dt>Recent work</dt><dd>' + (w.length ? w.slice(0, 3).map(function (i) { return '<a href="' + esc(insightUrl(i)) + '">' + esc(i.title) + '</a>'; }).join('<br>') : '[Linked credentials and insights]') + '</dd></dl>';
    }
    box.addEventListener('click', function (e) {
      var n = e.target.closest('[data-need]'); if (n) { show(n.getAttribute('data-need')); return; }
      var pb = e.target.closest('[data-person]'); if (pb) record(pb.getAttribute('data-person'));
    });
    show('north-sea');
  }

  /* --- QW19: track every enquiry ---------------------------------------- */
  var ROUTES = { competition: ['Competition page', 'Jon Adlard'], energy: ['North Sea hub', 'Dan Roberts'], water: ['Cunliffe review hub', 'Annabelle Ong'], policy: ['Ask Frontier', 'Sharon White'] };
  function initQwTrack() {
    var btn = $('#qw19-send');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var area = $('#qw19-area').value, r = ROUTES[area];
      var now = new Date();
      var t = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
      $('#qw19-from').textContent = r[0] + ' → Contact us';
      $('#qw19-areaout').textContent = $('#qw19-area').selectedOptions[0].textContent;
      $('#qw19-to').textContent = r[1];
      $('#qw19-time').textContent = 'Today ' + t + ' · reply due by ' + t + ' next working day';
      $('#qw19-record').hidden = false;
      $('#qw19-record').focus();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initAsk();
    initArticleAsk();
    initDash();
    initTerms();
    initExperts();
    initQwTrack();
  });
})();
