/* PYRAMID APP — عرض التطبيقات من apps.json */
(function () {
  'use strict';

  var DATA_URL = 'apps.json';
  var state = { q: '', cat: 'all' };
  var DATA = null;

  function safeUrl(u) {
    if (typeof u !== 'string') return '';
    u = u.trim();
    if (/^https?:\/\//i.test(u)) return u;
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

  function iconNode(app, cls) {
    var url = safeUrl(app.icon);
    if (url) {
      return el('img', { class: cls, src: url, alt: '', loading: 'lazy', width: '54', height: '54' });
    }
    var letter = (app.name || '?').trim().charAt(0).toUpperCase();
    return el('div', { class: cls, 'aria-hidden': 'true', text: letter });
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

  function matches(app) {
    if (state.cat !== 'all' && app.category !== state.cat) return false;
    if (!state.q) return true;
    var hay = [app.name, app.developer, app.description, categoryName(app.category)]
      .filter(Boolean).join(' ').toLowerCase();
    return hay.indexOf(state.q.toLowerCase()) !== -1;
  }

  function card(app) {
    var cat = categoryName(app.category);
    var meta = el('div', { class: 'card-meta' }, [
      cat ? el('span', { class: 'pill', text: cat }) : null,
      app.version ? el('span', { text: 'v' + app.version }) : null,
      app.size ? el('span', { text: app.size }) : null
    ]);
    return el('a', { class: 'card', href: 'app.html?id=' + encodeURIComponent(app.id) }, [
      el('div', { class: 'card-top' }, [
        iconNode(app, 'card-icon'),
        el('div', { style: 'min-width:0' }, [
          el('h3', { class: 'card-name', text: app.name }),
          el('div', { class: 'card-dev', text: app.developer || 'PYRAMID APP' })
        ])
      ]),
      el('p', { class: 'card-desc', text: app.description || 'لا يوجد وصف بعد.' }),
      meta,
      el('div', { class: 'card-cta' }, [el('span', { text: 'عرض التفاصيل' }), el('span', { text: '←' })])
    ]);
  }

  function renderChips() {
    var box = document.getElementById('categories');
    if (!box) return;
    box.innerHTML = '';
    var total = publishedApps().length;
    var items = [{ id: 'all', name: 'الكل', n: total }].concat(
      (DATA.categories || []).map(function (c) {
        return {
          id: c.id, name: c.name,
          n: publishedApps().filter(function (a) { return a.category === c.id; }).length
        };
      }).filter(function (c) { return c.n > 0; })
    );
    items.forEach(function (c) {
      var b = el('button', {
        class: 'chip' + (state.cat === c.id ? ' is-active' : ''),
        type: 'button',
        'aria-pressed': state.cat === c.id ? 'true' : 'false',
        text: c.name + ' (' + c.n + ')'
      });
      b.addEventListener('click', function () {
        state.cat = c.id;
        renderChips();
        renderGrid();
      });
      box.appendChild(b);
    });
  }

  function renderGrid() {
    var grid = document.getElementById('apps');
    var empty = document.getElementById('empty');
    if (!grid) return;
    var list = publishedApps().filter(matches).sort(byDate);
    grid.innerHTML = '';
    list.forEach(function (a) { grid.appendChild(card(a)); });
    if (empty) {
      empty.classList.toggle('hidden', list.length > 0);
      if (!list.length) {
        empty.innerHTML = '';
        empty.appendChild(el('b', { text: publishedApps().length ? 'لا نتائج مطابقة' : 'لا توجد تطبيقات منشورة بعد' }));
        empty.appendChild(el('span', {
          text: publishedApps().length
            ? 'جرّب كلمة بحث أخرى أو اختر تصنيفًا مختلفًا.'
            : 'أول تطبيق هيظهر هنا أول ما يتم نشره.'
        }));
      }
    }
    var count = document.getElementById('apps-count');
    if (count) count.textContent = list.length + ' تطبيق';
  }

  function renderFeatured() {
    var section = document.getElementById('featured-section');
    var grid = document.getElementById('featured');
    if (!section || !grid) return;
    var list = publishedApps().filter(function (a) { return a.featured === true; }).sort(byDate);
    section.classList.toggle('hidden', list.length === 0);
    grid.innerHTML = '';
    list.forEach(function (a) { grid.appendChild(card(a)); });
  }

  function renderStats() {
    var apps = publishedApps().length;
    var cats = (DATA.categories || []).filter(function (c) {
      return publishedApps().some(function (a) { return a.category === c.id; });
    }).length;
    var a = document.getElementById('stat-apps');
    var c = document.getElementById('stat-cats');
    if (a) a.textContent = apps;
    if (c) c.textContent = cats;
    var y = document.getElementById('site-tagline');
    if (y && DATA.site && DATA.site.description) y.textContent = DATA.site.description;
  }

  /* ---------- app detail ---------- */
  function renderDetail() {
    var host = document.getElementById('app-detail');
    if (!host) return;
    var id = new URLSearchParams(location.search).get('id');
    var app = publishedApps().filter(function (a) { return a.id === id; })[0];
    if (!app) {
      host.innerHTML = '';
      host.appendChild(el('div', { class: 'state' }, [
        el('b', { text: 'التطبيق غير موجود' }),
        el('span', { text: 'الرابط غلط أو التطبيق اتشال من المنصة.' }),
        el('p', { style: 'margin-top:14px' }, [el('a', { href: 'index.html', text: 'رجوع لكل التطبيقات' })])
      ]));
      return;
    }
    document.title = app.name + ' — PYRAMID APP';

    var head = el('div', { class: 'app-head' }, [
      iconNode(app, 'app-icon'),
      el('div', { style: 'min-width:0;flex:1' }, [
        el('h1', { class: 'app-title', text: app.name }),
        el('div', { class: 'app-dev', text: app.developer || 'PYRAMID APP' }),
        el('div', { class: 'app-pills' }, [
          app.category ? el('span', { class: 'pill brand', text: categoryName(app.category) }) : null,
          app.version ? el('span', { class: 'pill', text: 'الإصدار ' + app.version }) : null,
          app.size ? el('span', { class: 'pill', text: app.size }) : null,
          app.updated ? el('span', { class: 'pill', text: 'آخر تحديث ' + app.updated }) : null
        ])
      ])
    ]);

    var sources = (app.sources || []).filter(function (s) { return s && safeUrl(s.url) && s.name; })
      .map(function (s, i) { return { name: s.name, url: safeUrl(s.url), primary: s.primary === true, order: typeof s.order === 'number' ? s.order : i }; })
      .sort(function (a, b) { return a.order - b.order; });
    var hasPrimary = sources.some(function (s) { return s.primary; });
    if (!hasPrimary && sources.length) sources[0].primary = true;

    var dlBox = el('div', { class: 'sources' });
    if (sources.length) {
      sources.forEach(function (s) {
        dlBox.appendChild(el('a', {
          class: 'dl' + (s.primary ? ' is-primary' : ''),
          href: s.url, target: '_blank', rel: 'noopener noreferrer'
        }, [
          el('span', {}, [el('span', { text: 'تحميل' }), el('span', { class: 'src', text: ' — ' + s.name })]),
          el('span', { class: 'arrow', text: '↓' })
        ]));
      });
    } else {
      dlBox.appendChild(el('div', { class: 'state' }, [
        el('b', { text: 'لا توجد روابط تحميل بعد' }),
        el('span', { text: 'روابط التحميل هتظهر هنا أول ما المالك يضيفها.' })
      ]));
    }

    var panels = [
      el('div', { class: 'panel' }, [el('h2', { text: 'روابط التحميل' }), dlBox])
    ];

    if (app.description) {
      panels.push(el('div', { class: 'panel' }, [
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
      panels.push(el('div', { class: 'panel' }, [el('h2', { text: 'صور التطبيق' }), sg]));
    }

    var kv = el('div', { class: 'kv' }, [
      el('div', {}, [el('span', { text: 'الإصدار' }), el('b', { text: app.version || '—' })]),
      el('div', {}, [el('span', { text: 'الحجم' }), el('b', { text: app.size || '—' })]),
      el('div', {}, [el('span', { text: 'آخر تحديث' }), el('b', { text: app.updated || '—' })]),
      el('div', {}, [el('span', { text: 'التصنيف' }), el('b', { text: categoryName(app.category) || '—' })])
    ]);
    panels.push(el('div', { class: 'panel' }, [el('h2', { text: 'معلومات' }), kv]));

    var src = safeUrl(app.source_url);
    if (src) {
      panels.push(el('div', { class: 'panel' }, [
        el('h2', { text: 'المصدر الأصلي' }),
        el('p', {}, [el('a', { href: src, target: '_blank', rel: 'noopener noreferrer', text: src })])
      ]));
    }

    host.innerHTML = '';
    host.appendChild(el('a', { class: 'back', href: 'index.html', text: '→ رجوع لكل التطبيقات' }));
    host.appendChild(head);
    panels.forEach(function (p) { host.appendChild(p); });
  }

  function boot() {
    fetch(DATA_URL + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        DATA = data && typeof data === 'object' ? data : {};
        DATA.apps = Array.isArray(DATA.apps) ? DATA.apps : [];
        DATA.categories = Array.isArray(DATA.categories) ? DATA.categories : [];
        if (document.getElementById('app-detail')) { renderDetail(); return; }
        var input = document.getElementById('search');
        if (input) {
          var q0 = new URLSearchParams(location.search).get('q');
          if (q0) { state.q = q0.trim(); input.value = state.q; }
          input.addEventListener('input', function () {
            state.q = input.value.trim();
            renderGrid();
          });
        }
        renderStats();
        renderChips();
        renderFeatured();
        renderGrid();
      })
      .catch(function (err) {
        var empty = document.getElementById('empty');
        if (empty) {
          empty.classList.remove('hidden');
          empty.innerHTML = '';
          empty.appendChild(el('b', { text: 'تعذّر تحميل بيانات التطبيقات' }));
          empty.appendChild(el('span', { text: 'جرّب تحديث الصفحة بعد شوية.' }));
        }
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
