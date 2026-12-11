/* PYRAMID APP — عرض التطبيقات من apps.json */
(function () {
  'use strict';

  var DATA_URL = 'apps.json';
  var state = { q: '', cat: 'all' };
  var DATA = null;

  var ICONS = {
    android: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6.2 10h11.6v6.6a2 2 0 0 1-2 2H8.2a2 2 0 0 1-2-2V10Z"/><circle cx="9.3" cy="7.4" r="1"/><circle cx="14.7" cy="7.4" r="1"/><path d="M7.6 6.6 6.4 4.7M16.4 6.6l1.2-1.9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M4.4 11.4v4.4M19.6 11.4v4.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 19h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>'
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
    if (url) return el('img', { class: cls, src: url, alt: '', loading: 'lazy' });
    var letter = (app.name || '?').trim().charAt(0).toUpperCase();
    return el('div', { class: cls + ' app-icon--letter', 'aria-hidden': 'true', text: letter });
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

  function sortedSources(app) {
    return (app.sources || [])
      .filter(function (s) { return s && s.name && safeUrl(s.url); })
      .map(function (s, i) {
        return { name: s.name, url: safeUrl(s.url), primary: s.primary === true, order: typeof s.order === 'number' ? s.order : i };
      })
      .sort(function (a, b) { return a.order - b.order; });
  }

  function primarySource(app) {
    var list = sortedSources(app);
    if (!list.length) return null;
    return list.filter(function (s) { return s.primary; })[0] || list[0];
  }

  function matches(app) {
    if (state.cat !== 'all' && app.category !== state.cat) return false;
    if (!state.q) return true;
    var hay = [app.name, app.developer, app.description, categoryName(app.category)]
      .filter(Boolean).join(' ').toLowerCase();
    return hay.indexOf(state.q.toLowerCase()) !== -1;
  }

  function detailHref(app) {
    return 'app.html?id=' + encodeURIComponent(app.id);
  }

  function card(app) {
    var btn = el('a', { class: 'btn-dl', href: detailHref(app) }, [
      el('span', { text: 'المزيد' }), svgIcon('arrow')
    ]);

    return el('article', { class: 'app-card' }, [
      el('a', { class: 'app-link', href: detailHref(app) }, [
        iconNode(app, 'app-icon'),
        el('h3', { class: 'app-name', text: app.name })
      ]),
      el('p', { class: 'app-desc', text: app.description || 'لا يوجد وصف بعد.' }),
      app.version
        ? el('span', { class: 'ver-chip' }, [svgIcon('android'), el('span', { text: 'v' + app.version })])
        : null,
      btn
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
    var a = document.getElementById('stat-apps');
    var c = document.getElementById('stat-cats');
    if (a) a.textContent = publishedApps().length;
    if (c) {
      c.textContent = (DATA.categories || []).filter(function (cat) {
        return publishedApps().some(function (x) { return x.category === cat.id; });
      }).length;
    }
    var t = document.getElementById('site-tagline');
    if (t && DATA.site && DATA.site.description) t.textContent = DATA.site.description;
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

    var hero = el('div', { class: 'detail-hero' }, [
      iconNode(app, 'detail-icon'),
      el('div', { style: 'min-width:0' }, [
        el('h1', { class: 'detail-name', text: app.name }),
        el('div', { class: 'detail-dev', text: app.developer || 'PYRAMID APP' }),
        el('div', { class: 'pills' }, [
          app.category ? el('span', { class: 'pill brand', text: categoryName(app.category) }) : null,
          app.version ? el('span', { class: 'pill', text: 'الإصدار ' + app.version }) : null,
          app.size ? el('span', { class: 'pill', text: app.size }) : null,
          app.updated ? el('span', { class: 'pill', text: 'آخر تحديث ' + app.updated }) : null
        ])
      ])
    ]);

    var list = sortedSources(app);
    var hasPrimary = list.some(function (s) { return s.primary; });
    var box = el('div', { class: 'sources' });
    if (list.length) {
      list.forEach(function (s, i) {
        var isPrimary = s.primary || (!hasPrimary && i === 0);
        box.appendChild(el('a', {
          class: 'src-btn' + (isPrimary ? ' is-primary' : ''),
          href: s.url, target: '_blank', rel: 'noopener noreferrer'
        }, [
          el('span', {}, [
            el('span', { text: 'تحميل' }),
            el('span', { class: 'src-name', text: ' — ' + s.name })
          ]),
          svgIcon('download')
        ]));
      });
    } else {
      box.appendChild(el('div', { class: 'state' }, [
        el('b', { text: 'لا توجد روابط تحميل بعد' }),
        el('span', { text: 'روابط التحميل هتظهر هنا أول ما المالك يضيفها.' })
      ]));
    }

    var panels = [el('div', { class: 'panel' }, [el('h2', { text: 'روابط التحميل' }), box])];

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

    panels.push(el('div', { class: 'panel' }, [
      el('h2', { text: 'معلومات' }),
      el('div', { class: 'kv' }, [
        el('div', {}, [el('span', { text: 'الإصدار' }), el('b', { text: app.version || '—' })]),
        el('div', {}, [el('span', { text: 'الحجم' }), el('b', { text: app.size || '—' })]),
        el('div', {}, [el('span', { text: 'آخر تحديث' }), el('b', { text: app.updated || '—' })]),
        el('div', {}, [el('span', { text: 'المطور' }), el('b', { text: app.developer || 'PYRAMID APP' })]),
        el('div', {}, [el('span', { text: 'التصنيف' }), el('b', { text: categoryName(app.category) || '—' })])
      ])
    ]));

    var src = safeUrl(app.source_url);
    if (src) {
      panels.push(el('div', { class: 'panel' }, [
        el('h2', { text: 'المصدر الأصلي' }),
        el('p', {}, [el('a', { href: src, target: '_blank', rel: 'noopener noreferrer', text: src })])
      ]));
    }

    host.innerHTML = '';
    host.appendChild(el('a', { class: 'back', href: 'index.html' }, [svgIcon('arrow'), el('span', { text: 'رجوع لكل التطبيقات' })]));
    host.appendChild(hero);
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
        var form = document.querySelector('.searchbar');
        if (form) {
          form.addEventListener('submit', function (e) {
            if (!document.getElementById('apps')) return;
            e.preventDefault();
            state.q = (input && input.value.trim()) || '';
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
