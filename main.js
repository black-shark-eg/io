/* BLACK SHARK — عرض التطبيقات من apps.json */
(function () {
  'use strict';

  var DATA_URLS = [
    'https://black-shark-eg.github.io/Shark-CPanel/apps.json',
    'https://raw.githubusercontent.com/black-shark-eg/Shark-CPanel/main/apps.json',
    'apps.json'
  ];
  var ICON_URLS = DATA_URLS.map(function (u) { return u.replace('apps.json', 'icons.json'); });
  var ICON_MAP = {};
  var ICON_LOADED = false;
  var DATA = null;
  var state = { q: '', cat: 'all', sort: 'new' };
  try { if (localStorage.getItem('bs-sort') === 'old') state.sort = 'old'; } catch (e) {}

  var ICONS = {
    android: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M6.2 10h11.6v6.6a2 2 0 0 1-2 2H8.2a2 2 0 0 1-2-2V10Z"/><circle cx="9.3" cy="7.4" r="1"/><circle cx="14.7" cy="7.4" r="1"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 19h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  };

  function svgIcon(name) {
    var box = document.createElement('span');
    box.setAttribute('aria-hidden', 'true');
    box.style.display = 'inline-flex';
    box.innerHTML = ICONS[name] || '';
    return box.firstChild;
  }

  function safeUrl(u) {
    if (typeof u !== 'string') return '';
    u = u.trim();
    if (/^https?:\/\//i.test(u)) return u;
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(u)) return u;
    if (/^[\w./-]+\.(png|jpe?g|webp|svg|gif)$/i.test(u) && u.indexOf('..') === -1) return u;
    return '';
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else n.setAttribute(k, v);
      });
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function initial(app) {
    return (app.name || '?').trim().charAt(0).toUpperCase();
  }

  function iconSrc(app) {
    return safeUrl(app.icon) || (app && ICON_MAP[app.id]) || '';
  }

  function iconNode(app, cls) {
    var url = iconSrc(app);
    if (url) return el('img', { class: cls, src: url, alt: '', loading: 'lazy' });
    return el('div', { class: cls + ' cover-fallback', 'aria-hidden': 'true', text: initial(app) });
  }

  function coverNode(app) {
    var url = safeUrl(app.cover) || iconSrc(app);
    if (url) return el('img', { src: url, alt: '', loading: 'lazy' });
    return el('div', { class: 'cover-fallback', 'aria-hidden': 'true', text: initial(app) });
  }

  function categoryName(id) {
    var c = (DATA.categories || []).filter(function (x) { return x.id === id; })[0];
    return c ? c.name : '';
  }

  function publishedApps() {
    return (DATA.apps || []).filter(function (a) { return a && a.published !== false && a.id && a.name; });
  }

  function byDate(a, b) {
    return String(b.updated || '').localeCompare(String(a.updated || ''));
  }

  function byAdded(a, b) {
    var x = String(a.addedAt || ''), y = String(b.addedAt || '');
    if (!x && !y) return byDate(a, b);
    return x.localeCompare(y);
  }

  function applySort(list) {
    return list.slice().sort(function (a, b) {
      return state.sort === 'old' ? byAdded(a, b) : byAdded(b, a);
    });
  }

  function sortLabel() {
    return state.sort === 'old' ? 'الأقدم أولاً' : 'الأحدث أولاً';
  }

  function syncSortButton() {
    var b = document.getElementById('sort-toggle');
    if (!b) return;
    var t = b.querySelector('.sort-text');
    if (t) t.textContent = sortLabel();
    b.setAttribute('aria-label', 'الترتيب الحالي: ' + sortLabel() + ' — اضغط للتبديل');
    b.classList.toggle('is-old', state.sort === 'old');
  }

  function toggleSort() {
    state.sort = state.sort === 'old' ? 'new' : 'old';
    try { localStorage.setItem('bs-sort', state.sort); } catch (e) {}
    syncSortButton();
    renderGrid();
    renderHomeGrid();
  }

  function sortedSources(app) {
    return (app.sources || [])
      .filter(function (s) { return s && s.name && safeUrl(s.url); })
      .map(function (s, i) {
        var col = (s.color === 'green' || s.color === 'red') ? s.color : 'blue';
        return { name: s.name, url: safeUrl(s.url), primary: s.primary === true, order: typeof s.order === 'number' ? s.order : i, color: col };
      })
      .sort(function (a, b) { return a.order - b.order; });
  }

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[\s\-_.,\u060C\u061B;:!?()\[\]{}'"\u00AB\u00BB/\\|+*&^%$#@~`=<>\u2013\u2014\u2022]+/g, '');
  }

  function matches(app) {
    if (state.cat !== 'all' && app.category !== state.cat) return false;
    if (!state.q) return true;
    var hay = [app.name, app.developer, app.description, categoryName(app.category)]
      .filter(Boolean).join(' ').toLowerCase();
    var q = state.q.toLowerCase().trim();
    if (!q) return true;
    if (hay.indexOf(q) !== -1) return true;
    var nhay = norm(hay);
    var nq = norm(q);
    if (nq && nhay.indexOf(nq) !== -1) return true;
    var tokens = q.split(/\s+/).filter(Boolean).map(norm).filter(Boolean);
    if (!tokens.length) return false;
    return tokens.every(function (t) { return nhay.indexOf(t) !== -1; });
  }

  function detailHref(app) {
    return 'app.html?id=' + encodeURIComponent(app.id);
  }

  function card(app) {
    var kids = [
      el('a', { class: 'card-link', href: detailHref(app) }, [
        el('div', { class: 'cover' }, [coverNode(app)]),
        el('h3', { class: 'card-title', text: app.name })
      ])
    ];
    if (app.version) {
      kids.push(el('div', { class: 'card-sub' }, [
        el('span', { class: 'ver-chip' }, [svgIcon('android'), el('span', { text: 'v' + app.version })])
      ]));
    }
    return el('article', { class: 'card' }, kids);
  }

  var EMPTY_ICO = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 20 6v6c0 5.2-3.4 8.8-8 10-4.6-1.2-8-4.8-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg>';

  function emptyState(host, title, sub) {
    if (!host) return;
    host.classList.remove('hidden');
    host.innerHTML = '';
    var card = el('div', { class: 'empty-card' });
    var ico = el('span', { class: 'empty-ico', 'aria-hidden': 'true' });
    ico.innerHTML = EMPTY_ICO;
    card.appendChild(ico);
    card.appendChild(el('b', { text: title }));
    card.appendChild(el('span', { text: sub }));
    card.appendChild(el('a', { class: 'btn-ghost', href: 'category.html', text: 'تصفح الأقسام' }));
    host.appendChild(card);
  }

  /* ---------- home ---------- */
  function renderChips() {
    var box = document.getElementById('categories');
    if (!box) return;
    box.innerHTML = '';
    (DATA.categories || []).forEach(function (c) {
      box.appendChild(el('a', { class: 'cat-tile', href: 'category.html?c=' + encodeURIComponent(c.id) }, [
        el('span', { class: 'mark', 'aria-hidden': 'true', text: (c.name || '?').trim().charAt(0) }),
        el('b', { text: c.name })
      ]));
    });
  }

  function renderGrid() {
    var grid = document.getElementById('apps');
    var empty = document.getElementById('empty');
    if (!grid) return;
    var list = applySort(publishedApps().filter(matches));
    grid.innerHTML = '';
    list.forEach(function (a) { grid.appendChild(card(a)); });
    if (empty) {
      if (list.length) {
        empty.classList.add('hidden');
        empty.innerHTML = '';
      } else {
        emptyState(empty,
          publishedApps().length ? 'لا نتائج مطابقة' : 'لسه مفيش تطبيقات منشورة',
          publishedApps().length ? 'جرّب كلمة بحث تانية أو اختار قسم مختلف.' : 'أول ما يتم نشر تطبيق هيظهر هنا مع وصفه وروابط تحميله من كل مصادره.');
      }
    }
  }

  function renderHomeGrid() {
    var grid = document.getElementById('home-grid');
    var wrap = document.getElementById('home-apps');
    if (!grid) return;
    var list = applySort(publishedApps());
    grid.innerHTML = '';
    if (!list.length) { if (wrap) wrap.classList.add('hidden'); return; }
    if (wrap) wrap.classList.remove('hidden');
    list.forEach(function (a) { grid.appendChild(card(a)); });
  }

  function renderStats() {
    var a = document.getElementById('stat-apps');
    var c = document.getElementById('stat-cats');
    if (a) a.textContent = publishedApps().length;
    if (c) {
      c.textContent = (DATA.categories || []).filter(function (cat) {
        return publishedApps().some(function (x) { return x.category === cat.id; });
      }).length;
    }
  }

  function bootHome() {
    var input = document.getElementById('search');
    if (input) {
      var q0 = new URLSearchParams(location.search).get('q');
      if (q0) { state.q = q0.trim(); input.value = state.q; }
      input.addEventListener('input', function () {
        state.q = input.value.trim();
        renderGrid();
      });
    }
    var form = document.querySelector('.searchbar');
    if (form && document.getElementById('apps')) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        state.q = (input && input.value.trim()) || '';
        renderGrid();
      });
    }
    renderChips();
    renderGrid();
    renderHomeGrid();
  }

  /* ---------- category page ---------- */
  function catRow(app, i) {
    var shots = (app.screenshots || []).map(safeUrl).filter(Boolean);
    var icoWrap = el('div', { class: 'row-ico' }, [iconNode(app, 'row-img')]);
    if (shots.length) icoWrap.appendChild(el('span', { class: 'ico-badge', text: shots.length + ' صور' }));

    return el('article', { class: 'cat-row' }, [
      el('div', { class: 'row-top' }, [
        el('span', { class: 'rank', text: '#' + (i < 9 ? '0' : '') + (i + 1) }),
        icoWrap,
        el('div', { class: 'row-info' }, [
          el('h3', { text: app.name }),
          app.developer ? el('span', { class: 'row-dev', text: app.developer }) : null,
          el('p', { class: 'row-desc', text: app.description || '' })
        ])
      ]),
      el('div', { class: 'row-actions' }, [
        el('a', { class: 'btn-red', href: detailHref(app) }, [el('span', { text: 'تفاصيل التطبيق' })]),
        el('a', { class: 'btn-sq', href: detailHref(app), 'aria-label': 'فتح ' + app.name }, [svgIcon('arrow')])
      ])
    ]);
  }

  function bootCategory() {
    var list = document.getElementById('cat-list');
    if (!list) return;
    var params = new URLSearchParams(location.search);
    var c = params.get('c');
    var q = params.get('q');
    if (q) state.q = q.trim();
    state.cat = c || 'all';
    var title = state.cat === 'all' ? 'كل التطبيقات' : (categoryName(state.cat) || 'قسم غير معروف');
    var t = document.getElementById('cat-title');
    if (t) t.textContent = title;
    var crumb = document.getElementById('crumb-name');
    if (crumb) crumb.textContent = title;
    document.title = title + ' — BLACK SHARK';

    var chips = document.getElementById('categories');
    if (chips) {
      chips.innerHTML = '';
      chips.appendChild(el('a', {
        class: 'chip' + (state.cat === 'all' ? ' is-active' : ''), href: 'category.html'
      }, [el('span', { text: 'كل التطبيقات' })]));
      (DATA.categories || []).forEach(function (cat) {
        var n = publishedApps().filter(function (a) { return a.category === cat.id; }).length;
        chips.appendChild(el('a', {
          class: 'chip' + (state.cat === cat.id ? ' is-active' : ''),
          href: 'category.html?c=' + encodeURIComponent(cat.id)
        }, [el('span', { text: cat.name })]));
      });
    }

    var apps = applySort(publishedApps().filter(matches));
    list.innerHTML = '';
    apps.forEach(function (a, i) { list.appendChild(catRow(a, i)); });
    var empty = document.getElementById('empty');
    if (empty) {
      if (apps.length) { empty.classList.add('hidden'); empty.innerHTML = ''; }
      else emptyState(empty, 'مفيش تطبيقات في القسم ده لحد الآن', 'أول ما يتم نشر تطبيق هنا هيظهر في الصفحة دي مع كل تفاصيله.');
    }
    renderStats();
  }

  /* ---------- app detail ---------- */
  function renderDetail() {
    var host = document.getElementById('app-detail');
    if (!host) return;
    var id = new URLSearchParams(location.search).get('id');
    var app = publishedApps().filter(function (a) { return a.id === id; })[0];

    host.innerHTML = '';
    host.appendChild(el('a', { class: 'back', href: 'category.html' }, [svgIcon('back'), el('span', { text: 'كل التطبيقات' })]));

    if (!app) {
      host.appendChild(el('div', { class: 'state' }, [
        el('b', { text: 'التطبيق غير موجود' }),
        el('span', { text: 'الرابط غلط أو التطبيق اتشال من المنصة.' }),
        el('p', { style: 'margin-top:14px' }, [el('a', { href: 'index.html', text: 'رجوع لكل التطبيقات' })])
      ]));
      return;
    }
    document.title = app.name + ' — BLACK SHARK';

    host.appendChild(el('section', { class: 'app-head' }, [
      el('div', { class: 'app-head-ico' }, [iconNode(app, 'app-icon-lg')]),
      el('h1', { class: 'app-h1', text: app.name }),
      el('div', { class: 'app-meta' }, [
        app.category ? el('span', { class: 'pill brand', text: categoryName(app.category) }) : null,
        app.developer ? el('span', { class: 'pill', text: app.developer }) : null
      ])
    ]));

    if (app.description) {
      host.appendChild(el('section', { class: 'panel' }, [
        el('h2', { text: 'الوصف' }),
        el('p', { class: 'desc', text: app.description })
      ]));
    }

    var shots = (app.screenshots || []).map(safeUrl).filter(Boolean);
    if (shots.length) {
      var sg = el('div', { class: 'shots' });
      shots.forEach(function (u) {
        sg.appendChild(el('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, [
          el('img', { src: u, alt: 'لقطة من ' + app.name, loading: 'lazy' })
        ]));
      });
      host.appendChild(el('section', { class: 'panel' }, [
        el('h2', { text: 'صور التطبيق' }),
        sg
      ]));
    }

    var list = sortedSources(app);
    var hasPrimary = list.some(function (s) { return s.primary; });
    var box = el('div', { class: 'sources' });
    if (list.length) {
      list.forEach(function (s, i) {
        var isPrimary = s.primary || (!hasPrimary && i === 0);
        box.appendChild(el('a', {
          class: 'src-btn' + (isPrimary ? ' is-primary' : '') + ' c-' + ((s.color === 'green' || s.color === 'red') ? s.color : 'blue'),
          href: s.url, target: '_blank', rel: 'noopener noreferrer'
        }, [
          el('span', { text: s.name }),
          svgIcon('download')
        ]));
      });
    } else {
      box.appendChild(el('div', { class: 'state' }, [
        el('b', { text: 'لا توجد روابط تحميل بعد' }),
        el('span', { text: 'روابط التحميل هتظهر هنا أول ما المالك يضيفها.' })
      ]));
    }
    host.appendChild(el('section', { class: 'panel' }, [
      el('h2', { text: 'روابط التحميل' }),
      box
    ]));
  }

  function boot() {
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();

    function fetchData(i) {
      if (i >= DATA_URLS.length) return Promise.reject(new Error('no data source'));
      return fetch(DATA_URLS[i] + '?v=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) {
          if (!data || !Array.isArray(data.apps) || !data.apps.length) throw new Error('empty');
          return data;
        })
        .catch(function () { return fetchData(i + 1); });
    }
    function showLoading() {
      var host = document.getElementById('app-detail') || document.getElementById('home-grid');
      if (!host || host.children.length) return;
      host.appendChild(el('div', { class: 'state' }, [
        el('b', { text: 'بيتم تحميل التطبيقات…' }),
        el('span', { text: 'البيانات بتيجي من النت، وممكن تاخد لحظة على اتصال بطيء.' })
      ]));
    }
    function applyData(data) {
        DATA = data && typeof data === 'object' ? data : {};
        DATA.apps = Array.isArray(DATA.apps) ? DATA.apps : [];
        DATA.categories = Array.isArray(DATA.categories) ? DATA.categories : [];
        syncSortButton();
        var sbtn = document.getElementById('sort-toggle');
        if (sbtn && !sbtn.getAttribute('data-bound')) { sbtn.setAttribute('data-bound', '1'); sbtn.addEventListener('click', toggleSort); }
        if (document.getElementById('app-detail')) { renderDetail(); }
        else if (document.getElementById('cat-list')) { bootCategory(); }
        else { bootHome(); }
        loadIcons();
    }
    function repaint() {
        if (document.getElementById('app-detail')) { renderDetail(); return; }
        if (document.getElementById('cat-list')) { renderGrid(); renderHomeGrid(); return; }
        renderGrid(); renderHomeGrid();
    }
    function loadIcons() {
        if (ICON_LOADED) return;
        ICON_LOADED = true;
        try {
            var c = localStorage.getItem('bs-icons-v1');
            if (c) { var m0 = JSON.parse(c); if (m0 && typeof m0 === 'object') { ICON_MAP = m0; repaint(); } }
        } catch (e) {}
        (function tryFetch(i) {
            if (i >= ICON_URLS.length) return;
            fetch(ICON_URLS[i] + '?v=' + Date.now(), { cache: 'no-store' })
                .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
                .then(function (m) {
                    if (!m || typeof m !== 'object') throw new Error('bad');
                    ICON_MAP = m;
                    try { localStorage.setItem('bs-icons-v1', JSON.stringify(m)); } catch (e) {}
                    repaint();
                })
                .catch(function () { tryFetch(i + 1); });
        })(0);
    }
    try {
      var cached = localStorage.getItem('bs-data-v1');
      if (cached) {
        var cd = JSON.parse(cached);
        if (cd && Array.isArray(cd.apps) && cd.apps.length) applyData(cd);
      }
    } catch (e) {}
    showLoading();
    fetchData(0)
      .then(function (data) {
        try { localStorage.setItem('bs-data-v1', JSON.stringify(data)); } catch (e) {}
        applyData(data);
      })
      .catch(function (err) {
        if (DATA && Array.isArray(DATA.apps) && DATA.apps.length) { if (window.console) console.error(err); return; }
        emptyState(document.getElementById('empty'), 'تعذّر تحميل بيانات التطبيقات', 'جرّب تحديث الصفحة بعد شوية.');
        var host = document.getElementById('app-detail');
        if (host) {
          host.innerHTML = '';
          host.appendChild(el('div', { class: 'state' }, [
            el('b', { text: 'تعذّر تحميل بيانات التطبيقات' }),
            el('span', { text: 'جرّب تحديث الصفحة بعد شوية.' })
          ]));
        }
        if (window.console) console.error(err);
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
