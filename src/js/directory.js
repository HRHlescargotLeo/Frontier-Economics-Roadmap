/* ==========================================================================
   directory.js — people directory and profile (separate project: Find the
   right expert). Layout follows the Facelift's signed-off directory and
   profile (route A, editorial rule); this adds the expertise record behind
   them. Loaded after data.js, people.js and wireframe.js.
   ========================================================================== */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function root() { return /\/(pages|qw|modules)\/[^/]*$/.test(location.pathname) ? '../' : './'; }
  function params() { return new URLSearchParams(location.search); }
  var DIR = window.FE_DIR || { LIST: [], byId: {}, byName: {} };
  var FE = window.FE;

  var LEVELS = [
    { id: 'leadership', label: 'Chair and Executive Directors', roles: ['Chair', 'Managing Director', 'Executive Director'] },
    { id: 'director', label: 'Directors', roles: ['Director'] },
    { id: 'principal', label: 'Principals', roles: ['Senior Principal', 'Principal'] },
    { id: 'consultant', label: 'Consultants and analysts', roles: ['Senior Consultant', 'Consultant', 'Analyst', 'Associate', 'Senior Associate', 'Senior Data Scientist', 'Junior Data Scientist'] },
    { id: 'advisers', label: 'Advisers', roles: ['Advisory Council member', 'Senior Advisor', 'Ambassador'] }
  ];
  var RANK = {}; LEVELS.forEach(function (l, i) { l.roles.forEach(function (r) { RANK[r] = i; }); });
  var OFFICES = ['Amsterdam', 'Berlin', 'Brussels', 'Cologne', 'Dublin', 'London', 'Madrid', 'Paris', 'Prague'];
  var PHONES = { London: '+44 (0)20 7031 7000', Brussels: '+32 2 588 2580', Cologne: '+49 221 337 130', Paris: '+33 1 83 79 08 30', Dublin: '+353 1 687 4130', Madrid: '+34 91 343 2350' };
  var SYN = [
    [/north sea|oil|gas|energy|hydrogen|power|electric|cfd|grid|network/, ['Energy']],
    [/merger|antitrust|cartel|competition|abuse|dominan/, ['Competition', 'Merger Benefits Unit']],
    [/witness|litigat|dispute|arbitrat|damages|tribunal/, ['Dispute Support']],
    [/water|ofwat|cunliffe|price review/, ['Water']],
    [/\bai\b|artificial|machine learning|data/, ['Economics of AI', 'Data Science & AI']],
    [/telecom|mobile|spectrum|broadband/, ['Communications']],
    [/rail|aviation|airport|transport|shipping/, ['Transport']],
    [/health|nhs|care/, ['Health and Social Care']],
    [/bank|payment|pension|financial|insur/, ['Financial Services']],
    [/transfer pricing|\btax\b/, ['Transfer Pricing']],
    [/climate|net zero|decarbon|carbon/, ['Climate Change']],
    [/regulat|price control/, ['Regulation']],
    [/policy|evaluat|government/, ['Public Policy']],
    [/behaviour|nudge/, ['Behavioural Economics']],
    [/strategy|retail|consumer/, ['Strategy', 'Retail and Consumer']]
  ];
  var POPULAR = ['North Sea oil and gas', 'Merger control', 'Expert witness', 'Water regulation', 'Economics of AI'];

  function surname(n) { var w = n.replace(/\(.*?\)/g, '').trim().split(/\s+/); return (w[w.length - 1] || '').toLowerCase(); }
  function first(n) { return n.replace(/^Dr\s+/, '').split(/\s+/)[0]; }
  function areas(p) { return p.s.concat(p.e); }
  function offices(p) { return p.o.length ? p.o.join(', ') : '[Office]'; }
  function profileUrl(p) { return root() + 'pages/profile.html?id=' + encodeURIComponent(p.id); }
  function wantedAreas(q) {
    var out = []; q = q.toLowerCase();
    SYN.forEach(function (s) { if (s[0].test(q)) s[1].forEach(function (a) { if (out.indexOf(a) === -1) out.push(a); }); });
    (FE.SECTORS.concat(FE.EXPERTISE)).forEach(function (a) { if (q.indexOf(a.toLowerCase()) !== -1 && out.indexOf(a) === -1) out.push(a); });
    return out;
  }
  function authored(p) { return (FE.INSIGHTS || []).filter(function (i) { return (i.authors || []).indexOf(p.id) !== -1; }); }

  /* Score a person against a query, with the reason they appear */
  function match(p, q) {
    if (!q) return { score: 1, why: '' };
    var ql = q.toLowerCase().trim(), score = 0, why = [];
    if (p.n.toLowerCase().indexOf(ql) !== -1) return { score: 1000, why: '' };
    if (p.r.toLowerCase().indexOf(ql) !== -1) { score += 30; }
    var want = wantedAreas(ql), mine = areas(p);
    var hit = want.filter(function (a) { return mine.indexOf(a) !== -1; });
    if (hit.length) { score += 20 * hit.length; why.push('Works on ' + hit.join(', ')); }
    var words = ql.split(/\s+/).filter(function (w) { return w.length > 3; });
    var pieces = (p.arts || []).map(function (a) { return a[1]; }).concat(authored(p).map(function (i) { return i.title; }));
    var STOPW = ['with', 'about', 'what', 'from', 'that', 'this', 'control', 'regulation', 'economics', 'expert', 'advice'];
    var keyw = words.filter(function (w) { return STOPW.indexOf(w) === -1; });
    var wrote = pieces.filter(function (t) { var tl = t.toLowerCase(); return keyw.some(function (w) { return new RegExp('\\b' + w).test(tl); }); });
    if (wrote.length) { score += 15 * wrote.length; why.push('Wrote “' + wrote[0] + '”' + (wrote.length > 1 ? ' and ' + (wrote.length - 1) + ' more' : '')); }
    if (p.bio && words.some(function (w) { return p.bio.toLowerCase().indexOf(w) !== -1; })) score += 10;
    if (score && RANK[p.r] !== undefined) score += (5 - RANK[p.r]);
    return { score: score, why: why.join(' · ') };
  }

  /* ---------------------------------------------------------------------
     Directory
     --------------------------------------------------------------------- */
  function initDirectory() {
    var box = $('#dir');
    if (!box) return;
    var p = params();
    var st = { q: p.get('q') || '', sector: p.getAll('sector'), expertise: p.getAll('expertise'), office: p.getAll('office'), level: p.getAll('level'), sort: p.get('sort') || '', shown: 12 };
    var input = $('#dir-q'), sug = $('#dir-suggest'), list = $('#dir-results');
    input.value = st.q;

    function passes(person, skip) {
      if (skip !== 'sector' && st.sector.length && !st.sector.some(function (s) { return person.s.indexOf(s) !== -1; })) return false;
      if (skip !== 'expertise' && st.expertise.length && !st.expertise.some(function (s) { return person.e.indexOf(s) !== -1; })) return false;
      if (skip !== 'office' && st.office.length && !st.office.some(function (s) { return person.o.indexOf(s) !== -1; })) return false;
      if (skip !== 'level' && st.level.length && !st.level.some(function (l) { var L = LEVELS.filter(function (x) { return x.id === l; })[0]; return L && L.roles.indexOf(person.r) !== -1; })) return false;
      return true;
    }
    function facet(id, key, options, getter) {
      var host = $('#' + id);
      host.innerHTML = options.map(function (o) {
        var val = typeof o === 'string' ? o : o.id, label = typeof o === 'string' ? o : o.label;
        var n = DIR.LIST.filter(function (x) { return passes(x, key) && getter(x, val) && (!st.q || match(x, st.q).score > 0); }).length;
        var on = st[key].indexOf(val) !== -1;
        return '<label class="check' + (n || on ? '' : ' is-empty') + '"><input type="checkbox" data-facet="' + key + '" value="' + esc(val) + '"' + (on ? ' checked' : '') + '> ' + esc(label) + ' <span class="count-n">' + n + '</span></label>';
      }).join('');
    }
    function sync() {
      var u = new URLSearchParams();
      if (st.q) u.set('q', st.q);
      ['sector', 'expertise', 'office', 'level'].forEach(function (k) { st[k].forEach(function (v) { u.append(k, v); }); });
      if (st.sort) u.set('sort', st.sort);
      try { history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u.toString() : '')); } catch (e) {}
      try { sessionStorage.setItem('fe-dir', u.toString()); } catch (e) {}
    }
    function render() {
      facet('dir-f-sector', 'sector', FE.SECTORS, function (x, v) { return x.s.indexOf(v) !== -1; });
      facet('dir-f-expertise', 'expertise', FE.EXPERTISE, function (x, v) { return x.e.indexOf(v) !== -1; });
      facet('dir-f-office', 'office', OFFICES, function (x, v) { return x.o.indexOf(v) !== -1; });
      facet('dir-f-level', 'level', LEVELS, function (x, v) { var L = LEVELS.filter(function (l) { return l.id === v; })[0]; return L.roles.indexOf(x.r) !== -1; });
      var rows = DIR.LIST.filter(function (x) { return passes(x); }).map(function (x) { var m = match(x, st.q); return { p: x, m: m }; }).filter(function (r) { return r.m.score > 0; });
      var sort = st.sort || (st.q ? 'relevance' : 'az');
      rows.sort(function (a, b) {
        if (sort === 'relevance') return b.m.score - a.m.score || surname(a.p.n).localeCompare(surname(b.p.n));
        if (sort === 'seniority') return (RANK[a.p.r] - RANK[b.p.r]) || surname(a.p.n).localeCompare(surname(b.p.n));
        return surname(a.p.n).localeCompare(surname(b.p.n));
      });
      $('#dir-sort').value = sort;
      $('#dir-count').innerHTML = '<b>' + rows.length + '</b> ' + (rows.length === 1 ? 'person' : 'people') + (st.q ? ' for “' + esc(st.q) + '”' : '');
      var chips = [];
      if (st.q) chips.push(['q', st.q, 'Search: ' + st.q]);
      ['sector', 'expertise', 'office', 'level'].forEach(function (k) { st[k].forEach(function (v) { var L = LEVELS.filter(function (l) { return l.id === v; })[0]; chips.push([k, v, L ? L.label : v]); }); });
      $('#dir-chips').innerHTML = chips.length ? chips.map(function (c) { return '<button type="button" class="chip" data-unset="' + c[0] + '" data-val="' + esc(c[1]) + '">' + esc(c[2]) + ' <span aria-hidden="true">×</span><span class="visually-hidden"> remove</span></button>'; }).join('') + '<button type="button" class="btn-link small" data-clear>Clear all</button>' : '<span class="muted small">No filters applied</span>';
      var show = rows.slice(0, st.shown);
      list.innerHTML = show.map(function (r) {
        var x = r.p;
        var line = x.bio ? x.bio : '';
        var tags = areas(x).slice(0, 4).join(' · ');
        return '<li class="dir-card"><a class="dir-photo" href="' + profileUrl(x) + '" tabindex="-1" aria-hidden="true"><span class="wf-placeholder avatar" data-portrait="' + esc(x.img) + '" data-initials-for="' + esc(x.n) + '"></span></a>' +
          '<div><h3><a href="' + profileUrl(x) + '">' + esc(x.n) + '</a></h3><p class="dir-role">' + esc(x.r) + ' · ' + esc(offices(x)) + '</p>' +
          (r.m.why ? '<p class="dir-why">' + esc(r.m.why) + '</p>' : '') +
          (line ? '<p class="dir-line">' + esc(line.length > 150 ? line.slice(0, 147).replace(/\s+\S*$/, '') + '…' : line) + '</p>' : (tags ? '<p class="dir-line muted">' + esc(tags) + '</p>' : '')) + '</div></li>';
      }).join('') || '<li class="empty-state"><p><b>No one matches all of these filters.</b></p><p><button type="button" class="btn btn-secondary btn-sm" data-clear>Clear filters</button> or <a href="' + root() + 'pages/contact.html?route=new">tell us what you need</a> and we’ll find the right person.</p></li>';
      var more = $('#dir-more');
      more.hidden = rows.length <= st.shown;
      more.textContent = 'Show more people (' + (rows.length - Math.min(rows.length, st.shown)) + ')';
      sync();
    }
    /* Typeahead */
    var active = -1, items = [];
    function suggest() {
      var q = input.value.trim().toLowerCase();
      if (q.length < 2) { sug.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
      var people = DIR.LIST.filter(function (x) { return x.n.toLowerCase().indexOf(q) !== -1; }).slice(0, 5).map(function (x) { return { kind: 'person', label: x.n, sub: x.r + ' · ' + offices(x), url: profileUrl(x) }; });
      var topics = FE.SECTORS.concat(FE.EXPERTISE).filter(function (a) { return a.toLowerCase().indexOf(q) !== -1; }).concat(wantedAreas(q)).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 3)
        .map(function (a) { return { kind: 'area', label: 'People working on ' + a, q: a }; });
      items = people.concat(topics);
      if (!items.length) { sug.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
      active = -1;
      sug.innerHTML = items.map(function (it, i) { return '<li role="option" id="dir-opt-' + i + '" data-i="' + i + '"><b>' + esc(it.label) + '</b>' + (it.sub ? '<span>' + esc(it.sub) + '</span>' : '') + '</li>'; }).join('');
      sug.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    function choose(i) {
      var it = items[i]; if (!it) return;
      sug.hidden = true; input.setAttribute('aria-expanded', 'false');
      if (it.kind === 'person') { location.href = it.url; return; }
      st.q = it.q; input.value = it.q; st.shown = 12; render();
    }
    input.addEventListener('input', suggest);
    input.addEventListener('keydown', function (e) {
      if (sug.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        $all('li', sug).forEach(function (li, i) { li.classList.toggle('is-active', i === active); });
        input.setAttribute('aria-activedescendant', 'dir-opt-' + active);
      } else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { sug.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    });
    sug.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (li) { e.preventDefault(); choose(+li.getAttribute('data-i')); } });
    input.addEventListener('blur', function () { setTimeout(function () { sug.hidden = true; input.setAttribute('aria-expanded', 'false'); }, 150); });
    $('#dir-form').addEventListener('submit', function (e) { e.preventDefault(); st.q = input.value.trim(); st.shown = 12; sug.hidden = true; render(); });
    $('#dir-popular').innerHTML = POPULAR.map(function (t) { return '<button type="button" class="chip" data-seed="' + esc(t) + '">' + esc(t) + '</button>'; }).join('');
    box.addEventListener('click', function (e) {
      var s = e.target.closest('[data-seed]'); if (s) { st.q = s.getAttribute('data-seed'); input.value = st.q; st.shown = 12; render(); return; }
      var u = e.target.closest('[data-unset]'); if (u) { var k = u.getAttribute('data-unset'); if (k === 'q') { st.q = ''; input.value = ''; } else st[k] = st[k].filter(function (v) { return v !== u.getAttribute('data-val'); }); render(); return; }
      if (e.target.closest('[data-clear]')) { st.q = ''; input.value = ''; st.sector = []; st.expertise = []; st.office = []; st.level = []; st.sort = ''; render(); return; }
    });
    box.addEventListener('change', function (e) {
      var f = e.target.closest('[data-facet]');
      if (f) { var k = f.getAttribute('data-facet'); st[k] = f.checked ? st[k].concat([f.value]) : st[k].filter(function (v) { return v !== f.value; }); st.shown = 12; render(); }
      if (e.target.id === 'dir-sort') { st.sort = e.target.value; render(); }
    });
    $('#dir-more').addEventListener('click', function () { st.shown += 12; render(); });
    var fd = $('#dir-filters'); if (fd && window.innerWidth > 900) fd.open = true;
    render();
  }

  /* ---------------------------------------------------------------------
     Profile
     --------------------------------------------------------------------- */
  var TYPE = { A: 'Article', N: 'News', C: 'Case study', F: 'Frontier Focus' };
  function initProfile() {
    var box = $('#profile');
    if (!box) return;
    var id = params().get('id');
    if (!id) { try { id = sessionStorage.getItem('fe-profile'); } catch (e) {} }
    var p = DIR.byId[id] || DIR.byId['jon-adlard'];
    try { sessionStorage.setItem('fe-profile', p.id); } catch (e) {}
    var fe = FE.PEOPLE[p.id] || {};
    var fn = first(p.n);
    document.title = p.n + ' — Frontier prototype';
    $('#pf-kicker').textContent = p.r + ' · ' + offices(p);
    $('#pf-name').textContent = p.n;
    $('#pf-crumb').textContent = p.n;
    var portrait = $('#pf-photo'); portrait.setAttribute('data-portrait', p.img); portrait.setAttribute('data-initials-for', p.n);
    $('#pf-email').textContent = 'Email ' + fn;
    $('#pf-email').setAttribute('href', root() + 'pages/contact.html?route=new&expert=' + encodeURIComponent(p.id));
    $('#pf-phone').textContent = PHONES[p.o.indexOf('London') !== -1 ? 'London' : p.o[0]] || '[Office phone]';
    $('#pf-works').innerHTML = areas(p).length ? areas(p).map(function (a) { return '<a class="tag" href="' + root() + 'pages/people.html?' + (FE.SECTORS.indexOf(a) !== -1 ? 'sector' : 'expertise') + '=' + encodeURIComponent(a) + '">' + esc(a) + '</a>'; }).join('') : '<span class="muted small">[Sectors and expertise from the record]</span>';
    $('#pf-office').textContent = offices(p);
    var test = fe.testifying ? (fe.forums || []).join(', ') : '';
    $('#pf-test-row').hidden = !test; $('#pf-test').textContent = test;
    $('#pf-intro').textContent = '[One line in ' + fn + '’s own words about the problems they help with]';
    $('#pf-bio').innerHTML = (p.bio ? '<p>' + esc(p.bio) + '</p>' : (fe.bio ? '<p>' + esc(fe.bio) + '</p>' : '')) + '<p class="muted">[The rest of the biography, as on the live profile.]</p>';
    $('#pf-ins-h').textContent = fn + '’s insights';
    /* Insights: the model's own pieces by this person, then the live profile's related articles */
    var mine = authored(p).map(function (i) { return { type: i.type, title: i.title, date: i.date, url: i.url ? root() + 'pages/' + i.url : root() + 'pages/article.html?id=' + i.id, tags: (i.sectors || []).concat(i.expertise || []).slice(0, 2) }; });
    (p.arts || []).forEach(function (a) { if (!mine.some(function (m) { return m.title === a[1]; })) mine.push({ type: TYPE[a[0]] || 'Article', title: a[1], date: a[2], url: '#', tags: [] }); });
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    function key(d) { if (/^\d{4}-\d{2}/.test(d)) return d; var m = /([A-Za-z]+) (\d{4})/.exec(d); return m ? m[2] + '-' + ('0' + (MON.indexOf(m[1]) + 1)).slice(-2) : '0'; }
    function label(d) { if (/^\d{4}-\d{2}/.test(d)) { var x = d.split('-'); return MON[+x[1] - 1] + ' ' + x[0]; } return d; }
    mine.sort(function (a, b) { return key(b.date).localeCompare(key(a.date)); });
    mine = mine.slice(0, 6);
    var types = ['All'].concat(['Article', 'News', 'Report', 'Case study', 'Frontier Focus'].filter(function (t) { return mine.some(function (m) { return m.type === t; }); }));
    var cur = 'All';
    function renderIns() {
      $('#pf-tabs').innerHTML = mine.length > 1 ? types.map(function (t) { var n = t === 'All' ? mine.length : mine.filter(function (m) { return m.type === t; }).length; return '<button type="button" class="chip" data-type="' + esc(t) + '" aria-pressed="' + (t === cur) + '">' + esc(t === 'All' ? 'All' : t + (t === 'News' || t === 'Frontier Focus' ? '' : 's')) + ' <span class="count-n">' + n + '</span></button>'; }).join('') : '';
      var rows = mine.filter(function (m) { return cur === 'All' || m.type === cur; });
      $('#pf-insights').innerHTML = rows.length ? rows.map(function (m) { return '<article class="result-card"><p class="result-meta"><span class="badge">' + esc(m.type) + '</span> <span>' + esc(label(m.date)) + '</span></p><h3><a href="' + esc(m.url) + '">' + esc(m.title) + '</a></h3></article>'; }).join('')
        : '<div class="empty-state"><p>' + esc(fn) + ' hasn’t published on the site yet. <a href="' + root() + 'pages/people.html?expertise=' + encodeURIComponent(p.e[0] || 'Competition') + '">See colleagues working in the same area</a>.</p></div>';
    }
    $('#pf-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-type]'); if (b) { cur = b.getAttribute('data-type'); renderIns(); } });
    renderIns();
    /* Recent work from the credentials library */
    var creds = (FE.CREDENTIALS || []).filter(function (c) { return (c.team || []).indexOf(p.id) !== -1; });
    $('#pf-work-sec').hidden = !creds.length;
    $('#pf-work').innerHTML = creds.map(function (c) { return '<li><a href="' + root() + 'pages/credentials.html">' + esc(c.title) + '</a><span class="muted small"> · ' + esc(c.client) + ' · ' + esc(c.year) + '</span></li>'; }).join('');
    $('#pf-related').innerHTML = areas(p).map(function (a) { return '<a class="chip" href="' + root() + 'pages/people.html?' + (FE.SECTORS.indexOf(a) !== -1 ? 'sector' : 'expertise') + '=' + encodeURIComponent(a) + '">' + esc(a) + '</a>'; }).join('') || '<span class="muted small">[From the expertise record]</span>';
    $('#pf-talk').textContent = 'Talk to ' + fn;
    $('#pf-talk').setAttribute('href', root() + 'pages/contact.html?route=new&expert=' + encodeURIComponent(p.id));
    /* Colleagues: same main area, most senior first */
    var main = areas(p)[0];
    var coll = DIR.LIST.filter(function (x) { return x.id !== p.id && main && areas(x).indexOf(main) !== -1; }).sort(function (a, b) { return (RANK[a.r] - RANK[b.r]) || surname(a.n).localeCompare(surname(b.n)); }).slice(0, 3);
    $('#pf-coll-sec').hidden = !coll.length;
    $('#pf-coll-h').textContent = main ? 'Also working on ' + main : '';
    $('#pf-coll').innerHTML = coll.map(function (x) { return '<li class="person-card"><span class="wf-placeholder avatar" data-portrait="' + esc(x.img) + '" data-initials-for="' + esc(x.n) + '"></span><div><h3><a href="' + profileUrl(x) + '">' + esc(x.n) + '</a></h3><p class="muted small">' + esc(x.r) + ' · ' + esc(offices(x)) + '</p></div></li>'; }).join('');
    if (main) $('#pf-coll-all').setAttribute('href', root() + 'pages/people.html?' + (FE.SECTORS.indexOf(main) !== -1 ? 'sector' : 'expertise') + '=' + encodeURIComponent(main));
  }

  /* ---------------------------------------------------------------------
     Profile links everywhere: names open the profile, "See everyone" opens
     the directory filtered to the page's area. Runs before wireframe.js's
     fallback toast by stopping the event.
     --------------------------------------------------------------------- */
  function initProfileLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-profile]');
      if (!a) return;
      var t = (a.textContent || '').replace(/\s+/g, ' ').trim();
      var card = a.closest('.person-card, .expert-row, li, article');
      var nameEl = card && card.querySelector('h3, h4');
      var name = (/^(view profile|profile)$/i.test(t) && nameEl ? nameEl.textContent : t).replace(/\s+/g, ' ').trim().toLowerCase();
      var hit = DIR.byName[name] || DIR.LIST.filter(function (x) { return x.n.toLowerCase().replace(/^dr /, '') === name.replace(/^dr /, ''); })[0];
      var url;
      if (hit) url = profileUrl(hit);
      else if (/^see (all|everyone)/i.test(t)) {
        var area = (/working in ([a-z &]+)/i.exec(t) || [])[1] || '';
        var A = FE.SECTORS.concat(FE.EXPERTISE).filter(function (x) { return x.toLowerCase() === area.trim().toLowerCase(); })[0];
        url = root() + 'pages/people.html' + (A ? '?' + (FE.SECTORS.indexOf(A) !== -1 ? 'sector' : 'expertise') + '=' + encodeURIComponent(A) : '');
      }
      if (url) { e.preventDefault(); e.stopImmediatePropagation(); location.href = url; }
    }, true);
  }

  initProfileLinks();
  document.addEventListener('DOMContentLoaded', function () { initDirectory(); initProfile(); });
})();
