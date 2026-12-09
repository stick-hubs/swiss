/* Swiss: the Stick Hubs search engine (stick-hubs.github.io/swiss/).
   Laid out like Google: All, Images, Videos, More (News, Books, Science, Learning, Health, Stick Hubs, Apps, Maps) and Tools.
   Results come from Swiss's own index (SwissBot only reads safe websites), Stick Hubs itself, Wikipedia, NASA,
   Open Library, OpenStreetMap and YouTube (through the same safe search Stick Hubs TV uses).
   Uses /swiss.js (answers and helpers), /w7icons.js (icons), /yt-search.js (YouTube) and /webstore/data.js (apps and games). */
(function () {
  'use strict';
  var SERVER = 'https://stick-hubs-server.stickmanx2015.workers.dev';
  var S = window.Swiss;
  var $ = function (id) { return document.getElementById(id); };
  var esc = S.esc, strip = S.strip;
  var ico = function (n, s) { return window.W7 ? W7.svg(n, s || 16) : ''; };
  // words Swiss won't search for or show, on top of the lists in swiss.js and yt-search.js
  var BAD = /\b(sex\w*|nude\w*|naked|porn\w*|nsfw|hentai|xxx|onlyfans|gore|fuck\w*|shit\w*|bitch\w*|suicide|kill (your|him|her)self|drugs?|weed|casino|gambl\w*|18\+)\b/i;
  function bad(t) { t = String(t || ''); return BAD.test(t) || (S.bad && S.bad.test(t)) || (window.YTSearch && YTSearch.bad.test(t)); }

  var MAIN = [['all', 'All', 'search'], ['images', 'Images', 'picture'], ['videos', 'Videos', 'film']];
  var MORE = [['news', 'News', 'news'], ['books', 'Books', 'book'], ['science', 'Science', 'flask'], ['learning', 'Learning', 'cap'],
    ['health', 'Health', 'health'], ['stickhubs', 'Stick Hubs', 'stickman'], ['apps', 'Apps', 'bag'], ['maps', 'Maps', 'map']];
  var TOPICS = { news: 1, books: 1, science: 1, learning: 1, health: 1, stickhubs: 1 }; // web results from only those websites
  var TIMES = [['', 'Any time'], ['d', 'Past 24 hours'], ['w', 'Past week'], ['m', 'Past month'], ['y', 'Past year']];
  var VERB = [['', 'All results'], ['1', 'Verbatim']];
  var IMG_SRC = [['', 'All sources'], ['swiss', 'Websites (SwissBot)'], ['wiki', 'Wikipedia'], ['nasa', 'NASA'], ['sh', 'Stick Hubs']];
  var VID_SRC = [['', 'All sources'], ['yt', 'YouTube'], ['swiss', 'Websites (SwissBot)'], ['nasa', 'NASA']];

  // ------------------------------------------------------------ the address holds the search: ?q=&tab=&t=&v=&src=&p=&tl=
  // a fresh sign-in (for Hanover) comes back as #session=... on this page
  var SESSION_KEY = 'stick-hubs-session';
  var got = /[#&]session=([a-z0-9]{20,80})/i.exec(location.hash);
  if (got) { try { localStorage.setItem(SESSION_KEY, got[1]); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); }
  var P = new URLSearchParams(location.search);
  var st = { q: (P.get('q') || '').trim().slice(0, 200), tab: P.get('tab') || 'all', t: P.get('t') || '', v: P.get('v') || '', src: P.get('src') || '', p: Math.max(0, Math.min(9, parseInt(P.get('p') || '0', 10) || 0)), tl: P.get('tl') === '1' };
  if (!MAIN.concat(MORE).some(function (x) { return x[0] === st.tab; })) st.tab = 'all';
  function link(ch) {
    var o = { q: st.q, tab: st.tab, t: st.t, v: st.v, src: st.src, p: 0, tl: st.tl ? '1' : '' };
    for (var k in ch) o[k] = ch[k];
    if (ch.tab && ch.tab !== st.tab) { o.src = ''; o.p = 0; }
    var u = new URLSearchParams();
    ['q', 'tab', 't', 'v', 'src', 'p', 'tl'].forEach(function (k) { if (o[k] && !(k === 'tab' && o[k] === 'all')) u.set(k, o[k]); });
    return './?' + u.toString();
  }
  function getJson(url) { return S.getJson(url); }
  function host(u) { return S.hostOf(u); }
  function fav(u) { return 'https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(host(u)); }
  function shorten(u) { return u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').replace(/\//g, ' › ').slice(0, 90); }

  // ------------------------------------------------------------ start page
  function home() {
    $('home').hidden = false;
    document.title = 'Swiss';
    var f = $('home-form');
    $('home-img').onclick = function () { $('home-tab').value = 'images'; f.requestSubmit ? f.requestSubmit() : f.submit(); };
    $('home-vid').onclick = function () { $('home-tab').value = 'videos'; f.requestSubmit ? f.requestSubmit() : f.submit(); };
    f.addEventListener('submit', function (e) { if (!$('home-q').value.trim()) e.preventDefault(); if (!$('home-tab').value) $('home-tab').disabled = true; });
    $('home-q').focus();
    getJson(SERVER + '/swiss/stats').then(function (s) {
      if (s && s.pages) $('home-stats').textContent = 'SwissBot has read ' + s.pages.toLocaleString() + ' pages from ' + s.sites.toLocaleString() + ' safe websites, and reads more every day.';
    }).catch(function () {});
    $('home-suggest').onclick = function (e) {
      e.preventDefault();
      var box = document.querySelector('.home-mid .sw-suggest');
      if (!box) { $('home-stats').insertAdjacentHTML('afterend', S.suggestForm()); S.wireSuggest(); box = document.querySelector('.home-mid .sw-suggest'); }
      box.open = true;
    };
  }

  // ------------------------------------------------------------ tabs, More and Tools
  var openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  function menu(anchor, items) {
    closeMenu();
    var m = document.createElement('div');
    m.className = 'menu';
    m.innerHTML = items.join('');
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(r.left + scrollX, scrollX + innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = (r.bottom + scrollY + 4) + 'px';
    openMenu = m;
  }
  document.addEventListener('click', function (e) { if (openMenu && !openMenu.contains(e.target) && !e.target.closest('[data-menu]')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); closeViewer(); } });

  function drawTabs() {
    var more = MORE.filter(function (x) { return x[0] === st.tab; })[0];
    var list = MAIN.concat(more ? [more] : []);
    $('tabs').innerHTML = list.map(function (x) {
      return '<a class="tab' + (x[0] === st.tab ? ' on' : '') + '" href="' + link({ tab: x[0] }) + '">' + ico(x[2], 18) + x[1] + '</a>';
    }).join('') +
      '<button class="tab" type="button" data-menu="more" aria-haspopup="true">More <span class="caret">&#9660;</span></button>' +
      '<span class="tab-gap"></span>' +
      '<button class="tab' + (st.tl ? ' on' : '') + '" type="button" data-menu="tools" aria-expanded="' + st.tl + '">' + ico('tools', 18) + 'Tools</button>';
  }
  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-menu]'); if (!b) return;
    if (b.getAttribute('data-menu') === 'more') {
      if (openMenu) { closeMenu(); return; }
      menu(b, MORE.filter(function (x) { return x[0] !== st.tab; }).map(function (x) { return '<a href="' + link({ tab: x[0] }) + '">' + ico(x[2], 20) + x[1] + '</a>'; }));
    } else {
      st.tl = !st.tl;
      history.replaceState(null, '', link({ p: st.p }));
      drawTabs(); drawTools();
    }
  });

  function toolChoices() {
    if (st.tab === 'images') return [['src', IMG_SRC], ['t', TIMES]];
    if (st.tab === 'videos') return [['src', VID_SRC], ['t', TIMES]];
    if (st.tab === 'apps' || st.tab === 'maps') return [];
    return [['t', TIMES], ['v', VERB]];
  }
  function drawTools() {
    var bar = $('toolbar'), sets = toolChoices();
    bar.hidden = !st.tl;
    if (!st.tl) return;
    if (!sets.length) { bar.innerHTML = '<span class="wait">There are no tools for this tab.</span>'; return; }
    var any = false;
    bar.innerHTML = sets.map(function (set) {
      var key = set[0], cur = st[key] || '', label = (set[1].filter(function (o) { return o[0] === cur; })[0] || set[1][0])[1];
      if (cur) any = true;
      return '<button type="button" class="chip' + (cur ? ' on' : '') + '" data-menu="tool" data-key="' + key + '">' + esc(label) + ' <span class="caret">&#9660;</span></button>';
    }).join('') + (any ? '<a class="chip clear" href="' + link({ t: '', v: '', src: '' }) + '">Clear</a>' : '');
  }
  $('toolbar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-key]'); if (!b) return;
    if (openMenu) { closeMenu(); return; }
    var key = b.getAttribute('data-key'), set = toolChoices().filter(function (s) { return s[0] === key; })[0][1];
    menu(b, set.map(function (o) {
      var ch = {}; ch[key] = o[0];
      return '<a href="' + link(ch) + '"><span class="tick">' + ((st[key] || '') === o[0] ? '&#10003;' : '') + '</span>' + esc(o[1]) + '</a>';
    }));
  });

  // ------------------------------------------------------------ Stick Hubs itself: pages, apps and games
  function storeItems() {
    var out = [];
    if (window.STORE) {
      STORE.items.forEach(function (a) {
        out.push({ name: a.name, about: a.tagline || a.desc || '', cat: a.category, url: '/webstore/#/app/' + a.id,
          img: a.icon ? (a.icon.charAt(0) === '/' ? a.icon : '/webstore/' + a.icon) : '', svg: a.iconSvg || '', words: (a.desc || '') + ' ' + (a.features || []).join(' '), kind: 'App' });
      });
      STORE.games.forEach(function (g) {
        out.push({ name: g.name, about: g.desc || '', cat: g.category, url: '/webstore/#/game/' + g.id, img: g.cover, words: g.desc || '', kind: 'Game' });
      });
    }
    return out;
  }
  function matchStore(q, strict) {
    var words = q.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length) return [];
    return storeItems().map(function (x) {
      var name = x.name.toLowerCase(), all = (name + ' ' + x.cat + ' ' + x.about + ' ' + x.words).toLowerCase(), score = 0;
      if (name === q.toLowerCase()) score += 20;
      words.forEach(function (w) { if (name.indexOf(w) >= 0) score += 6; else if (!strict && all.indexOf(w) >= 0) score += 1; });
      return { x: x, score: score };
    }).filter(function (r) { return r.score >= (strict ? 6 : 2); }).sort(function (a, b) { return b.score - a.score; }).map(function (r) { return r.x; });
  }

  // ------------------------------------------------------------ one web result
  function result(r) {
    return '<div class="r"><div class="src"><img src="' + esc(r.icon || fav(r.url)) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' +
      '<span><b>' + esc(r.site || host(r.url)) + (r.tag ? '<span class="tag">' + esc(r.tag) + '</span>' : '') + '</b><small>' + esc(r.crumb || shorten(r.url)) + '</small></span></div>' +
      '<h3><a href="' + esc(r.url) + '"' + (r.same ? '' : ' target="_blank" rel="noopener"') + '>' + esc(r.title) + '</a></h3>' +
      (r.html ? '<p>' + r.html + '</p>' : r.text ? '<p>' + esc(r.text) + '</p>' : '') + '</div>';
  }

  // ------------------------------------------------------------ All, and the topic tabs (News, Science...)
  function webTab() {
    var col = $('col'), first = st.p === 0, all = st.tab === 'all';
    var html = '';
    if (first && all) html += S.sitesHtml(st.q) + '<div id="hanover"></div><div id="answer"></div>';
    if (first && st.tab === 'books') html += '<div id="answer"></div>';
    // Stick Hubs pages, apps and games
    if (first && (all || st.tab === 'stickhubs')) {
      var pages = S.searchSite(st.q).map(function (p) {
        return { url: '/' + p[1], title: p[0] + ' · Stick Hubs', text: p[2], site: 'Stick Hubs', crumb: 'stick-hubs.github.io › ' + p[1], icon: '/favicon.svg', same: true, tag: 'Stick Hubs' };
      });
      var items = matchStore(st.q, all).slice(0, all ? 2 : 8).map(function (x) {
        return { url: x.url, title: x.name + ' · ' + x.kind, text: x.about, site: 'Stick Hubs Web Store', crumb: 'stick-hubs.github.io › webstore', icon: '/webstore/img/store-icon.svg', same: true, tag: 'Free' };
      });
      html += pages.concat(items).map(result).join('');
    }
    html += '<div id="web"><p class="wait">Searching…</p></div>';
    if (first && all) html += '<div id="fandom"></div><div id="wiki"></div>';
    html += '<div id="pager"></div>' + (first ? S.suggestForm() : '');
    col.innerHTML = html;
    if (first) S.wireSuggest();
    if (first && all) {
      var a = S.answer(st.q);
      if (a) a.then(function (h) { if (h) $('answer').innerHTML = h; }).catch(function () {});
      fandom(); wiki(true); hanover();
    }
    if (first && st.tab === 'books') S.booksBox(st.q).then(function (h) { $('answer').innerHTML = h || ''; });
    var url = SERVER + '/swiss/search?q=' + encodeURIComponent(st.q) + '&page=' + st.p +
      (TOPICS[st.tab] ? '&in=' + st.tab : '') + (st.t ? '&t=' + st.t : '') + (st.v ? '&v=1' : '');
    getJson(url).then(function (d) {
      var seenT = {};
      var list = (d.results || []).filter(function (r) {
        var k = (r.title || r.url).toLowerCase(); // the same page at two addresses shows once
        if (seenT[k]) return false;
        seenT[k] = 1;
        return !bad(r.title + ' ' + r.snip);
      }).map(function (r) {
        return { url: r.url, title: r.title || host(r.url), html: r.snip ? S.snippetHtml(r.snip) : esc(r.description || '') };
      });
      $('web').innerHTML = list.length ? list.map(result).join('') : (all ? '' : nothing('Swiss hasn’t read a page about this here yet.'));
      pager(d.more);
      if (!list.length && !all && st.tab !== 'books') $('web').innerHTML = nothing('SwissBot hasn’t read a page about this on ' + labelOf(st.tab) + ' websites yet.');
    }).catch(function () { $('web').innerHTML = all ? '' : nothing('Couldn’t reach SwissBot. Try again in a minute.'); });
    if (first && all) panel();
  }
  // ------------------------------------------------------------ Hanover: the AI answer box
  // Only on Swiss, only for signed-in people, and only when the search is a real question. The Stick Hubs server
  // writes the answer with a free AI model from the best Swiss pages and Wikipedia, and keeps it so it's never made twice.
  var HAN_Q = /(\?\s*$)|^(what|who|whom|whose|why|how|when|where|which|is|are|was|were|can|could|does|do|did|should|will|would|explain|define|tell me|apa|apakah|siapa|kenapa|mengapa|bagaimana|kapan|di ?mana|berapa|jelaskan)\b/i;
  function isQuestion(q) { return (q.match(/[^\s.,!?;:]+/g) || []).length >= 3 && q.length >= 10 && HAN_Q.test(q); }
  function session() { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } }
  function hanCard(inner) {
    return '<div class="han"><div class="han-head"><img src="hanover.png" alt="" width="28" height="28"><b>Hanover</b><span class="han-ai">AI answer</span></div>' + inner + '</div>';
  }
  function hanSignIn(box) {
    box.innerHTML = hanCard('<p class="han-out">Hanover can answer questions like this one. Sign in with your Stick Hubs account to ask Hanover.</p>' +
      '<button type="button" class="han-btn" id="han-in">' + ico('user', 16) + 'Sign in to ask Hanover</button>');
    $('han-in').onclick = function () { location.href = SERVER + '/auth/login?return=' + encodeURIComponent(location.href.split('#')[0]); };
  }
  function hanover() {
    var box = $('hanover');
    if (!box || !isQuestion(st.q)) return;
    if (!session()) { hanSignIn(box); return; }
    box.innerHTML = hanCard('<p class="han-wait"><i></i><i></i><i></i>Hanover is reading the pages…</p>');
    fetch(SERVER + '/hanover/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session() },
      body: JSON.stringify({ q: st.q, lang: S.lang() === 'id' ? 'id' : 'en' })
    }).then(function (r) {
      if (r.status === 401) { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} hanSignIn(box); return null; }
      return r.ok ? r.json() : null;
    }).then(function (d) {
      if (!d) { if (!$('han-in')) box.innerHTML = ''; return; }
      if (!d.answer) {
        box.innerHTML = d.why === 'mine' ? hanCard('<p class="han-out">You’ve asked Hanover a lot of questions today. Come back tomorrow!</p>') : '';
        return;
      }
      var src = {};
      (d.sources || []).forEach(function (s) { src[s.n] = s; });
      var text = esc(d.answer).replace(/\s*\[(\d)\]/g, function (m, n) {
        var s = src[n];
        return s ? '<a class="han-n" href="' + esc(s.url) + '" target="_blank" rel="noopener" title="' + esc(s.title) + '">' + n + '</a>' : '';
      });
      var list = (d.sources || []).filter(function (s) { return d.answer.indexOf('[' + s.n + ']') >= 0; });
      if (!list.length) list = (d.sources || []).slice(0, 3);
      box.innerHTML = hanCard('<p class="han-text">' + text + '</p>' +
        '<div class="han-src">' + list.map(function (s) {
          return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener"><span class="han-n">' + s.n + '</span><img src="' + esc(fav(s.url)) + '" alt="" loading="lazy" onerror="this.remove()">' + esc(s.title) + '</a>';
        }).join('') + '</div>' +
        '<p class="han-note">Hanover can make mistakes. Check the links to be sure.</p>');
    }).catch(function () { box.innerHTML = ''; });
  }
  function labelOf(tab) { return (MAIN.concat(MORE).filter(function (x) { return x[0] === tab; })[0] || ['', ''])[1]; }
  function nothing(t) { return '<div class="nothing"><h3>' + esc(t) + '</h3><p class="wait">Try other words, or check the spelling.</p></div>'; }

  function wiki(list) {
    var l = S.lang(), base = 'https://' + l + '.wikipedia.org';
    return getJson(base + '/w/api.php?action=query&list=search&format=json&origin=*&srlimit=5&srsearch=' + encodeURIComponent(st.q)).then(function (d) {
      var hits = ((d.query && d.query.search) || []).filter(function (h) { return !bad(h.title + ' ' + strip(h.snippet)); });
      if (list && $('wiki')) $('wiki').innerHTML = hits.map(function (h) {
        return result({ url: base + '/wiki/' + encodeURIComponent(h.title.replace(/ /g, '_')), title: h.title + ' - Wikipedia', text: strip(h.snippet) + '…', site: 'Wikipedia', icon: 'https://' + l + '.wikipedia.org/static/favicon/wikipedia.ico' });
      }).join('');
      return hits;
    }).catch(function () { return []; });
  }
  function fandom() {
    var wikis = S.pickWikis(st.q);
    wikis.forEach(function (w) {
      S.fandomApi(w.sub, 'action=query&meta=siteinfo&siprop=general&list=search&srlimit=3&srprop=snippet&srsearch=' + encodeURIComponent(st.q)).then(function (d) {
        var name = w.name || (d.query.general && d.query.general.sitename) || (w.sub + ' wiki');
        var html = ((d.query && d.query.search) || []).filter(function (h) { return !bad(h.title + ' ' + strip(h.snippet || '')); }).map(function (h) {
          return result({ url: 'https://' + w.sub + '.fandom.com/wiki/' + encodeURIComponent(h.title.replace(/ /g, '_')), title: h.title + ' | ' + name, text: strip(h.snippet || '') + '…', site: name, crumb: w.sub + '.fandom.com' });
        }).join('');
        if (html && $('fandom')) $('fandom').insertAdjacentHTML('beforeend', html);
      }).catch(function () {});
    });
  }

  // the box on the right: a Stick Hubs game or app, or what Wikipedia says
  function panel() {
    var box = $('panel'), sh = matchStore(st.q, true)[0];
    if (sh) {
      box.innerHTML = '<div class="kp">' + (sh.img ? '<div class="kp-imgs one"><img src="' + esc(sh.img) + '" alt=""></div>' : '') + '<div class="kp-in"><h2>' + esc(sh.name) + '</h2><p class="kp-sub">' + esc(sh.kind + ' · ' + sh.cat) + ' · Helvetic Software</p>' +
        '<p>' + esc(sh.about) + '</p><div class="kp-row"><b>Price</b><span>Free</span></div><div class="kp-row"><b>From</b><span>Stick Hubs Web Store</span></div>' +
        '<a class="kp-btn" href="' + esc(sh.url) + '">' + ico('bag', 18) + 'Get it in the Web Store</a></div></div>';
      return;
    }
    if (S.calc(st.q) !== null) return;
    var l = S.lang(), base = 'https://' + l + '.wikipedia.org';
    getJson(base + '/w/api.php?action=query&generator=search&gsrlimit=4&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json&origin=*&gsrsearch=' + encodeURIComponent(st.q)).then(function (d) {
      var pages = Object.keys((d.query && d.query.pages) || {}).map(function (k) { return d.query.pages[k]; }).sort(function (a, b) { return a.index - b.index; });
      if (!pages.length || bad(pages[0].title)) return;
      return getJson(base + '/api/rest_v1/page/summary/' + encodeURIComponent(pages[0].title.replace(/ /g, '_'))).then(function (s) {
        if (!s.extract || s.type === 'disambiguation' || bad(s.title + ' ' + s.extract)) return;
        var main = s.title.toLowerCase();
        var imgs = pages.filter(function (p, i) { return p.thumbnail && !bad(p.title) && (i === 0 || p.title.toLowerCase().indexOf(main) >= 0); }).slice(0, 3).map(function (p) { return '<img src="' + esc(p.thumbnail.source) + '" alt="' + esc(p.title) + '" data-full="' + esc(p.thumbnail.source) + '">'; });
        if (s.thumbnail && !imgs.length) imgs = ['<img src="' + esc(s.thumbnail.source) + '" alt="">'];
        box.innerHTML = '<div class="kp">' + (imgs.length ? '<div class="kp-imgs' + (imgs.length < 3 ? ' one' : '') + '">' + (imgs.length < 3 ? imgs[0] : imgs.join('')) + '</div>' : '') +
          '<div class="kp-in"><h2>' + esc(s.title) + '</h2>' + (s.description ? '<p class="kp-sub">' + esc(s.description.charAt(0).toUpperCase() + s.description.slice(1)) + '</p>' : '') +
          '<p>' + esc(s.extract) + '</p><a class="kp-src" href="' + esc(s.content_urls.desktop.page) + '" target="_blank" rel="noopener">Wikipedia</a></div></div>';
      });
    }).catch(function () {});
  }
  $('panel').addEventListener('click', function (e) {
    var img = e.target.closest('.kp-imgs img'); if (!img) return;
    location.href = link({ tab: 'images' });
  });

  // Swisssss: one more s... no, one more i for every page, like Gooooogle
  function pager(more) {
    var el = $('pager'); if (!el) return;
    if (!more && st.p === 0) { el.innerHTML = ''; return; }
    var last = more ? Math.min(9, st.p + 1) : st.p, word = '<span class="l1">S</span><span class="l2">w</span>', nums = '';
    for (var i = 0; i <= last; i++) {
      word += '<span class="l3">i</span>';
      nums += i === st.p ? '<span class="cur">' + (i + 1) + '</span>' : '<a href="' + link({ p: i }) + '">' + (i + 1) + '</a>';
    }
    word += '<span class="l4">s</span><span class="l5">s</span>';
    el.innerHTML = '<div class="pager"><div class="word logo">' + word + '</div><div class="nums">' + (st.p ? '<a class="next" href="' + link({ p: st.p - 1 }) + '">&lsaquo; Previous</a>' : '') + nums +
      (more ? '<a class="next" href="' + link({ p: st.p + 1 }) + '">Next &rsaquo;</a>' : '') + '</div></div>';
  }

  // ------------------------------------------------------------ Images
  var shown = [];
  function imgSources(page) {
    var q = encodeURIComponent(st.q), jobs = [], want = function (s) { return !st.src || st.src === s; };
    if (want('sh') && !page) jobs.push(Promise.resolve(matchStore(st.q, false).concat(st.src === 'sh' ? storeItems() : []).filter(function (x, i, a) { return x.img && a.indexOf(x) === i; }).slice(0, 12).map(function (x) {
      return { thumb: x.img, full: x.img, title: x.name, page: x.url, site: 'Stick Hubs', same: true };
    })));
    if (want('swiss')) jobs.push(getJson(SERVER + '/swiss/media?kind=image&q=' + q + '&page=' + page + (st.t ? '&t=' + st.t : '')).then(function (d) {
      return (d.results || []).map(function (r) { return { thumb: r.thumb || r.src, full: r.src, title: r.title, page: r.page, site: host(r.page) }; });
    }).catch(function () { return []; }));
    if (want('wiki')) jobs.push(getJson('https://' + S.lang() + '.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=20&gsroffset=' + (page * 20) + '&prop=pageimages|info&inprop=url&piprop=thumbnail&pithumbsize=500&format=json&origin=*&gsrsearch=' + q).then(function (d) {
      var pages = Object.keys((d.query && d.query.pages) || {}).map(function (k) { return d.query.pages[k]; }).sort(function (a, b) { return a.index - b.index; });
      return pages.filter(function (p) { return p.thumbnail; }).map(function (p) {
        return { thumb: p.thumbnail.source, full: p.thumbnail.source.replace(/\/(\d+)px-/, '/1000px-'), title: p.title, page: p.fullurl, site: 'Wikipedia' };
      });
    }).catch(function () { return []; }));
    if (want('nasa')) jobs.push(getJson('https://images-api.nasa.gov/search?media_type=image&page_size=20&page=' + (page + 1) + '&q=' + q).then(function (d) {
      return ((d.collection && d.collection.items) || []).filter(function (it) { return it.links && it.links[0]; }).map(function (it) {
        var data = it.data[0] || {}, th = it.links[0].href;
        return { thumb: th, full: th.replace('~thumb', '~medium'), title: data.title || 'NASA', page: 'https://images.nasa.gov/details/' + encodeURIComponent(data.nasa_id), site: 'NASA', about: data.description };
      });
    }).catch(function () { return []; }));
    return Promise.all(jobs).then(mix);
  }
  // take one from each source in turn, so every source shows up near the top
  function mix(lists) {
    var out = [], seen = {}, i = 0, left = true;
    while (left) {
      left = false;
      lists.forEach(function (l) {
        if (i < l.length) {
          left = true;
          var x = l[i];
          if (x && !seen[x.thumb] && !bad(x.title + ' ' + (x.about || ''))) { seen[x.thumb] = 1; out.push(x); }
        }
      });
      i++;
    }
    return out;
  }
  function imagesTab(page) {
    var area = $('res');
    if (!page) { area.className = 'imgs'; area.innerHTML = '<p class="wait">Finding pictures…</p>'; shown = []; }
    imgSources(page).then(function (list) {
      var start = shown.length;
      shown = shown.concat(list);
      var html = list.map(function (x, i) {
        return '<a class="im" href="' + esc(x.page) + '" data-i="' + (start + i) + '"><span class="ph"><img src="' + esc(x.thumb) + '" alt="' + esc(x.title) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest(\'.im\').remove()"></span>' +
          '<span class="cap">' + ico(x.site === 'Stick Hubs' ? 'stickman' : x.site === 'NASA' ? 'flask' : x.site === 'Wikipedia' ? 'book' : 'globe', 14) + '<span>' + esc(x.site) + '</span></span><span class="t">' + esc(x.title) + '</span></a>';
      }).join('');
      var old = $('more-imgs'); if (old) old.remove();
      if (!page) area.innerHTML = html || nothing('No pictures found.');
      else area.insertAdjacentHTML('beforeend', html);
      if (list.length && page < 5) area.insertAdjacentHTML('beforeend', '<div id="more-imgs" style="flex-basis:100%;text-align:center;padding:18px 0"><button class="gbtn" type="button">More results</button></div>');
      var mb = $('more-imgs'); if (mb) mb.firstChild.onclick = function () { mb.firstChild.textContent = 'Loading…'; imagesTab(page + 1); };
    });
  }

  // ------------------------------------------------------------ Videos
  function videosTab() {
    var col = $('col'), want = function (s) { return !st.src || st.src === s; }, q = encodeURIComponent(st.q), jobs = [];
    col.innerHTML = '<p class="wait">Finding videos…</p>';
    if (want('swiss')) jobs.push(getJson(SERVER + '/swiss/media?kind=video&q=' + q + (st.t ? '&t=' + st.t : '')).then(function (d) {
      return (d.results || []).map(function (r) {
        var yt = /[?&]v=([\w-]{11})/.exec(r.src);
        return { yt: yt && yt[1], src: r.src, thumb: r.thumb, title: r.title, site: host(r.page), page: r.page, about: 'Found on ' + host(r.page) };
      });
    }).catch(function () { return []; }));
    if (want('yt') && window.YTSearch) jobs.push(YTSearch.search(st.q, 'videos').then(function (l) {
      return l.slice(0, 20).map(function (v) {
        return { yt: v.id, thumb: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg', title: v.title, site: 'YouTube', about: (v.channel || '') + (v.views > 0 ? ' · ' + Number(v.views).toLocaleString() + ' views' : '') + (v.when ? ' · ' + v.when : ''), dur: v.dur, page: 'https://www.youtube.com/watch?v=' + v.id };
      });
    }).catch(function () { return []; }));
    if (want('nasa')) jobs.push(getJson('https://images-api.nasa.gov/search?media_type=video&page_size=12&q=' + q).then(function (d) {
      return ((d.collection && d.collection.items) || []).filter(function (it) { return it.links && it.links[0]; }).map(function (it) {
        var data = it.data[0] || {};
        return { nasa: data.nasa_id, thumb: it.links[0].href, title: data.title || 'NASA video', site: 'NASA', about: (data.description || '').slice(0, 160), page: 'https://images.nasa.gov/details/' + encodeURIComponent(data.nasa_id) };
      });
    }).catch(function () { return []; }));
    Promise.all(jobs).then(function (lists) {
      shown = mix(lists);
      col.innerHTML = shown.length ? shown.map(function (v, i) {
        var d = v.dur > 0 ? Math.floor(v.dur / 60) + ':' + ('0' + (v.dur % 60)).slice(-2) : '';
        return '<a class="vid" href="' + esc(v.page) + '" data-i="' + i + '"><span class="th">' + (v.thumb ? '<img src="' + esc(v.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') +
          '<span class="pl">' + ico('play', 46) + '</span>' + (d ? '<span class="dur">' + d + '</span>' : '') + '</span>' +
          '<span><h3>' + esc(v.title) + '</h3><p>' + ico(v.site === 'YouTube' ? 'film' : v.site === 'NASA' ? 'flask' : 'globe', 14) + ' ' + esc(v.site) + '</p><p>' + esc(v.about || '') + '</p></span></a>';
      }).join('') : nothing('No videos found.');
    });
  }

  // ------------------------------------------------------------ the big preview (pictures and videos)
  function openViewer(x, isVideo) {
    var media = $('vmedia');
    if (isVideo && x.yt) media.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(x.yt) + '?autoplay=1&rel=0" title="' + esc(x.title) + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>';
    else if (isVideo && x.nasa) {
      media.innerHTML = '<p class="wait" style="color:#fff">Loading…</p>';
      getJson('https://images-api.nasa.gov/asset/' + encodeURIComponent(x.nasa)).then(function (d) {
        var files = ((d.collection && d.collection.items) || []).map(function (i) { return i.href; });
        var mp4 = files.filter(function (h) { return /~mobile\.mp4$/.test(h); })[0] || files.filter(function (h) { return /~(medium|small|orig)\.mp4$/.test(h); })[0] || files.filter(function (h) { return /\.mp4$/.test(h); })[0];
        media.innerHTML = mp4 ? '<video src="' + esc(mp4.replace(/^http:/, 'https:')) + '" controls autoplay playsinline poster="' + esc(x.thumb) + '"></video>' : '<p class="wait" style="color:#fff">This video can only be watched on NASA’s website.</p>';
      }).catch(function () { media.innerHTML = '<p class="wait" style="color:#fff">Couldn’t load the video.</p>'; });
    } else if (isVideo) { window.open(x.page, '_blank', 'noopener'); return; }
    else media.innerHTML = '<img src="' + esc(x.full || x.thumb) + '" alt="' + esc(x.title) + '" referrerpolicy="no-referrer" onerror="this.src=\'' + esc(x.thumb) + '\'">';
    $('vinfo').innerHTML = '<div class="from">' + ico('globe', 16) + esc(x.site) + '</div><h3>' + esc(x.title) + '</h3>' + (x.about ? '<small>' + esc(String(x.about).slice(0, 300)) + '</small>' : '') +
      '<a class="kp-btn" href="' + esc(x.page) + '"' + (x.same ? '' : ' target="_blank" rel="noopener"') + '>Visit ' + ico('globe', 16) + '</a>' +
      (isVideo ? '' : '<small>Pictures may be protected by copyright. Ask before you use them.</small>');
    $('viewer').hidden = false;
  }
  function closeViewer() { if ($('viewer').hidden) return; $('viewer').hidden = true; $('vmedia').innerHTML = ''; }
  $('vclose').onclick = closeViewer;
  $('viewer').addEventListener('click', function (e) { if (e.target === $('viewer')) closeViewer(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.im[data-i], .vid[data-i]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    openViewer(shown[+a.getAttribute('data-i')], a.classList.contains('vid'));
  });

  // ------------------------------------------------------------ Apps and Maps
  function appsTab() {
    var list = matchStore(st.q, false);
    if (!list.length) list = storeItems();
    $('col').innerHTML = (matchStore(st.q, false).length ? '' : '<p class="wait">Nothing in the Web Store matches “' + esc(st.q) + '”. Here is everything:</p>') +
      '<div class="apps">' + list.map(function (x) {
        return '<a class="app" href="' + esc(x.url) + '">' + (x.svg ? '<span class="ic">' + x.svg + '</span>' : '<img src="' + esc(x.img) + '" alt="" loading="lazy">') +
          '<b>' + esc(x.name) + '</b><small>' + esc(x.kind + ' · ' + x.cat) + '</small><small style="color:var(--green)">Free</small></a>';
      }).join('') + '</div>';
  }
  function mapsTab() {
    $('col').innerHTML = '<p class="wait">Finding the place…</p>';
    S.mapBox(st.q).then(function (h) { $('col').innerHTML = h || nothing('Swiss couldn’t find that place on the map.'); });
  }

  // ------------------------------------------------------------ results page
  function serp() {
    $('serp').hidden = false;
    $('top-q').value = st.q;
    $('top-tab').value = st.tab === 'all' ? '' : st.tab;
    $('top-form').addEventListener('submit', function (e) { if (!$('top-q').value.trim()) e.preventDefault(); if (!$('top-tab').value) $('top-tab').disabled = true; });
    $('top-clear').onclick = function () { $('top-q').value = ''; $('top-q').focus(); };
    document.title = st.q + ' - Swiss' + (st.tab !== 'all' ? ' ' + labelOf(st.tab) : '');
    drawTabs(); drawTools();
    if (bad(st.q)) { $('col').innerHTML = nothing('Let’s search for something else.'); return; }
    if (st.tab === 'images') imagesTab(0);
    else if (st.tab === 'videos') videosTab();
    else if (st.tab === 'apps') appsTab();
    else if (st.tab === 'maps') mapsTab();
    else webTab();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.sw-say'); if (b) new Audio(b.getAttribute('data-audio')).play().catch(function () {});
  });

  if (st.q) serp(); else home();
})();
