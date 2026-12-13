/*
 * 运行时渲染器：读取 articles/sort.md 与 Markdown 原文，在浏览器里生成页面。
 * 不生成任何 html 副本，改写 md 后在网页刷新即可看到效果。
 */
(function () {
  'use strict';

  var SITE = { title: '白术麦集团', author: '小猪迪克', url: 'https://xoao-zhu-dick.github.io',
    repo: 'xoao-zhu-dick/xoao-zhu-dick.github.io', branch: 'l8n' };
  var ARTICLES = 'articles/';
  var CAT_SLUG = { '追加包': 'addon', '软件': 'guide', '教程及软件': 'guide', '官方发文': 'notice', '发文': 'notice' };
  var BADGE = { important: '重要', recommend: '推荐' };
  var ICON = {
    latest: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    newest: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
    important: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l8.5 15.5h-17z"/><path d="M12 9.5v4M12 16.5h.01"/></svg>',
    recommend: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8l2.6 5.4 5.9.9-4.3 4.1 1 5.9L12 17.3l-5.2 2.8 1-5.9L3.5 10l5.9-.9z"/></svg>',
  };
  var BADGE_ICON = { important: 'important', recommend: 'recommend' };
  var MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  var HERO = '<div class="hero framed"><h1>HI,你来了</h1>' +
    '<p>这家虚拟公司的 <code>官方网站</code> 。这里面有UP提供的资源。</p>' +
    '<p>UP主视频中的软件、追加包...</p></div>';

  var els = { view: document.getElementById('view'), nav: document.getElementById('site-nav') };

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? MONTHS[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] + ' ' : '';
  }
  function dateVal(d) {
    if (!d) return 0;
    var v = Date.parse(String(d).trim().replace(' ', 'T'));
    return isNaN(v) ? 0 : v;
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  // 用 GitHub 上该文件的最后一次提交时间作为“文件信息”，失败则回退到路径日期
  var dateStore = {};
  try { dateStore = JSON.parse(localStorage.getItem('l8n:dates') || '{}'); } catch (e) { dateStore = {}; }
  var ghBlocked = false;
  function saveDateStore() {
    try { localStorage.setItem('l8n:dates', JSON.stringify(dateStore)); } catch (e) {}
  }
  function lastCommit(relPath) {
    var hit = dateStore[relPath], now = Date.now();
    if (hit && now - hit.t < 6 * 3600 * 1000) return Promise.resolve(hit);
    if (ghBlocked) return Promise.resolve(null);
    var url = 'https://api.github.com/repos/' + SITE.repo + '/commits?path=' +
      encodeURIComponent(ARTICLES + relPath) + '&sha=' + SITE.branch + '&per_page=1';
    return fetch(url).then(function (r) {
      if (r.status === 403 || r.status === 429) { ghBlocked = true; return []; }
      return r.ok ? r.json() : [];
    }).then(function (list) {
      var info = list && list[0] && list[0].commit && (list[0].commit.committer || list[0].commit.author);
      var d = info ? new Date(info.date) : null;
      if (!d || isNaN(d)) return null;
      var rec = { date: d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()), stamp: d.getTime(), t: now };
      dateStore[relPath] = rec;
      saveDateStore();
      return rec;
    }).catch(function () { return null; });
  }
  function artTime(a) {
    return (a && (a.stamp || dateVal(a.date))) || 0;
  }
  // 当前页面所在目录，兼容站点部署在子目录（如 /push/l8n/）的情况
  function documentDir() {
    return location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  }
  function fetchText(url) {    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + url);
      return r.text();
    });
  }

  /* ---------- Markdown ---------- */
  var codes;
  function inline(text) {
    codes = [];
    var out = text.replace(/`([^`]+)`/g, function (_, c) {
      codes.push(c);
      return '\u0000' + (codes.length - 1) + '\u0000';
    });
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, function (_, alt, src, title) {
      return '<img loading="lazy" src="' + src + '" alt="' + alt + '"' + (title ? ' title="' + title + '"' : '') + '>';
    });
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, function (_, txt, href, title) {
      return '<a href="' + href + '"' + (title ? ' title="' + title + '"' : '') + '>' + txt + '</a>';
    });
    out = out.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/~~(.+?)~~/g, '<del>$1</del>');
    return out.replace(/\u0000(\d+)\u0000/g, function (_, i) { return '<code>' + codes[+i] + '</code>'; });
  }

  function mdToHtml(md) {
    var lines = md.replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }

      var fence = /^\s*(```|~~~)\s*([\w-]*)\s*$/.exec(line);
      if (fence) {
        var buf = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf(fence[1]) !== 0) buf.push(lines[i++]);
        i++;
        out.push('<pre><code' + (fence[2] ? ' class="language-' + fence[2] + '"' : '') + '>' +
          esc(buf.join('\n')) + '</code></pre>');
        continue;
      }

      var h = /^(#{1,6})\s+(.*)$/.exec(line);
      if (h) {
        out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>');
        i++;
        continue;
      }

      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

      if (/^\s*>/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ''));
        out.push('<blockquote><p>' + inline(q.join('\n')).replace(/\n/g, '<br>') + '</p></blockquote>');
        continue;
      }

      if (/^\s*\|/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || '')) {
        var cells = function (s) {
          return s.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); });
        };
        var head = cells(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push('<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + rows.map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table>');
        continue;
      }

      if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
        var ordered = /^\s*\d+\./.test(line);
        var tag = ordered ? 'ol' : 'ul';
        var items = [];
        var cur = null;
        while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
          var m = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i]);
          var body = inline(m[3]);
          if (m[1].length >= 2 && cur) cur.sub.push(body);
          else { cur = { body: body, sub: [] }; items.push(cur); }
          i++;
        }
        out.push('<' + tag + '>' + items.map(function (it) {
          return '<li>' + it.body + (it.sub.length
            ? '<' + tag + '>' + it.sub.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</' + tag + '>'
            : '') + '</li>';
        }).join('') + '</' + tag + '>');
        continue;
      }

      if (/^\s*<[a-zA-Z/]/.test(line)) {
        var htmlBuf = [];
        while (i < lines.length && !/^\s*$/.test(lines[i])) htmlBuf.push(lines[i++]);
        out.push(htmlBuf.join('\n'));
        continue;
      }

      var p = [];
      while (i < lines.length && !/^\s*$/.test(lines[i])) p.push(lines[i++]);
      var text = p.join('\n');
      var imgRe = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;
      var allImg = p.length > 0 && p.every(function (l) { return imgRe.test(l.trim()); });
      if (allImg) {
        p.forEach(function (l) {
          var m = imgRe.exec(l.trim());
          out.push('<figure class="post__image"><img loading="lazy" src="' + m[2] + '" alt="' + m[1] + '"></figure>');
        });
      } else {
        out.push('<p>' + inline(text).replace(/\n/g, '<br>') + '</p>');
      }
    }
    return out.join('\n');
  }

  /* ---------- sort.md ---------- */
  function parseSpec(text) {
    var clean = text.replace(/<!--[\s\S]*?-->/g, '');
    var sections = [];
    var cur = null;
    clean.split('\n').forEach(function (line) {
      var s = line.trim();
      if (!s) return;
      var h = /^#{1,6}\s+(.+)$/.exec(s);
      if (h) {
        var parts = h[1].split('|').map(function (x) { return x.trim(); });
        cur = {
          label: parts[0],
          slug: parts[1] || CAT_SLUG[parts[0]] || parts[0].toLowerCase().replace(/[^a-z0-9]+/g, '-') ||
            'section-' + (sections.length + 1),
          sortKey: '', sortDir: 'order', entries: []
        };
        sections.push(cur);
        return;
      }
      if (!cur) return;
      var d = /^\[(\w*)\]-(\w+)$/.exec(s);
      if (d) { cur.sortKey = d[1]; cur.sortDir = d[2]; return; }
      var f = /^file:\s*(\S+?)\s*((?:\{\S+?\}\s*)*)$/.exec(s);
      if (f) {
        var badges = (f[2].match(/\{[^}]+\}/g) || []).map(function (b) { return b.slice(1, -1); });
        if (f[1] === '[latest]') cur.entries.push({ marker: 'latest', badges: badges });
        else cur.entries.push({ relPath: f[1].replace(/^\.\//, ''), badges: badges });
      }
    });
    return sections;
  }

  /* ---------- 文章 ---------- */
  // 日期：优先文件名开头的 YYYY-MM-DD，其次路径里的 YYYY-MM
  function dateFromPath(relPath) {
    var file = relPath.split('/').pop();
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(file);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    var d = /(\d{4})-(\d{2})/.exec(relPath);
    return d ? d[1] + '-' + d[2] + '-01' : '';
  }

  // 摘要：直接截取正文第一段，不做额外加工
  function summaryOf(body) {
    var lines = body.split('\n');
    var buf = [];
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i].trim();
      if (!s) { if (buf.length) break; continue; }
      if (/^(#|>|\||-{3,}|```|!\[|<)/.test(s)) { if (buf.length) break; continue; }
      if (/^([-*+]|\d+\.)\s+/.test(s)) { if (buf.length) break; continue; }
      buf.push(s);
    }
    var text = buf.join(' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_`~]/g, '')
      .replace(/\s+/g, ' ').trim();
    return text.length > 120 ? text.slice(0, 120) + '…' : text;
  }

  function loadMd(relPath) {
    return Promise.all([fetchText(ARTICLES + relPath), lastCommit(relPath)]).then(function (res) {
      var raw = res[0], git = res[1];
      // front matter 不再使用，存在时直接剥掉
      var body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
      var h1 = /^#\s+(.+)$/m.exec(body);
      return {
        kind: 'md', relPath: relPath, dir: relPath.replace(/[^/]+$/, ''),
        title: h1 ? h1[1].trim() : relPath.split('/').pop().replace(/\.md$/, ''),
        date: (git && git.date) || dateFromPath(relPath),
        stamp: (git && git.stamp) || dateVal(dateFromPath(relPath)),
        tags: [],
        desc: summaryOf(body.replace(/^#\s+.+\n?/, '')),
        html: mdToHtml(body.replace(/^#\s+.+\n?/, ''))
      };
    });
  }

  function loadHtmlMeta(relPath) {
    return fetchText(ARTICLES + relPath).then(function (text) {
      var doc = new DOMParser().parseFromString(text, 'text/html');
      var pick = function (sel, attr) {
        var el = doc.querySelector(sel);
        return el ? (attr ? el.getAttribute(attr) : el.textContent.trim()) : '';
      };
      var desc = pick('meta[name="description"]', 'content') || '';
      return {
        kind: 'html', relPath: relPath, dir: relPath.replace(/[^/]+$/, ''),
        title: pick('.post__title') || pick('title'),
        date: pick('time[datetime]', 'datetime'),
        tags: [pick('.post__tags a')].filter(Boolean),
        desc: desc.length > 180 ? desc.slice(0, 180) + '…' : desc,
        html: ''
      };
    }).catch(function () {
      return { kind: 'html', relPath: relPath, dir: '', title: relPath, date: '', tags: [], desc: '', html: '' };
    });
  }

  var artCache = {}, artData = {};
  function loadEntry(ent) {
    if (!ent.relPath) return Promise.resolve(null);
    if (!artCache[ent.relPath]) {
      var job = /\.md$/i.test(ent.relPath) ? loadMd(ent.relPath) : /\.html?$/i.test(ent.relPath) ? loadHtmlMeta(ent.relPath) : Promise.resolve(null);
      artCache[ent.relPath] = job.then(function (a) { artData[ent.relPath] = a; return a; });
    }
    return artCache[ent.relPath];
  }

  // 分类以 sort.md 为准：取文章所在的非“主页”区块名
  function tagFor(sections, relPath) {
    var label = '';
    sections.forEach(function (s) {
      if (label || s.label === '主页') return;
      if (s.entries.some(function (e) { return e.relPath === relPath; })) label = s.label;
    });
    return label;
  }

  function articleHref(art) {
    // 归档的 .html 是完整页面，直接跳转；md 走单页路由
    if (art.kind === 'html') return ARTICLES + art.relPath;
    return '#/articles/' + art.relPath;
  }

  /* ---------- 渲染 ---------- */
  function nav(sections, active) {
    if (!els.nav) return;
    var html = '<li' + (active === 'home' ? ' class="active"' : '') +
      '><a href="#/" target="_self">主页</a></li>';
    sections.filter(function (s) { return s.label !== '主页'; }).forEach(function (s) {
      html += '<li' + (active === s.slug ? ' class="active"' : '') +
        '><a href="#/articles/' + s.slug + '/" target="_self">' + esc(s.label) + '</a></li>';
    });
    els.nav.innerHTML = html;
  }

  function card(art, badges, cat) {
    var badgeHtml = (badges || []).map(function (b) {
      var key = BADGE_ICON[b];
      if (!key) return '<span class="invert">' + esc(b) + '</span>';
      return '<span class="badge-icon" title="' + esc(BADGE[b] || b) + '">' + ICON[key] +
        '<span class="sr-only">' + esc(BADGE[b] || b) + '</span></span>';
    }).join('');
    cat = cat || (art.tags && art.tags[0]) || '';
    var catSlug = CAT_SLUG[cat];
    var catHref = catSlug ? '#/articles/' + catSlug + '/' : '#/';
    return '<article class="post"><header>' +
      '<h2 class="h1 post__title"><a href="' + articleHref(art) + '">' + esc(art.title) + '</a></h2>' +
      '<div class="post__meta"><time datetime="' + esc(art.date) + '" class="post__date">' + fmtDate(art.date) + '</time>' +
      '<span class="post__author">' + esc(SITE.author) + '</span></div>' +
      (cat ? '<div class="post__tags"><a href="' + catHref + '" class="invert">' + esc(cat) + '</a>' + badgeHtml + '</div>' : '') +
      '</header><div class="post__content"><p>' + esc(art.desc) + '</p>' +
      '<a href="' + articleHref(art) + '" class="read-more">阅读原文 &#8594;</a></div></article>';
  }

  function renderHome(sections) {
    var home = sections.filter(function (s) { return s.label === '主页'; })[0] || sections[0];
    var groups = [['最近更新', []], ['推荐', []], ['', []]];

    // 全站文章池：用于 [latest] 取“真正最新”的一篇，并复用已加载结果
    var pool = [];
    sections.forEach(function (s) {
      s.entries.forEach(function (e) {
        if (e.relPath && pool.indexOf(e) === -1) pool.push(e);
      });
    });

    var loads = pool.map(loadEntry);
    home.entries.forEach(function (ent) {
      if (!ent.marker) loads.push(loadEntry(ent));
    });

    return Promise.all(loads).then(function () {
      // 解析 [latest]：全站最新
      var allArts = pool.map(function (e) { return artData[e.relPath]; }).filter(Boolean);
      var newest = allArts.sort(function (a, b) { return artTime(b) - artTime(a); })[0];

      var rows = home.entries.map(function (ent) {
        return { ent: ent, art: ent.marker ? newest : artData[ent.relPath] };
      }).filter(function (x) { return x.art; });

      rows.forEach(function (x) {
        var label = x.ent.badges.indexOf('important') > -1 ? '最近更新'
          : x.ent.badges.indexOf('recommend') > -1 ? '推荐' : '';
        var g = groups.filter(function (G) { return G[0] === label; })[0];
        // [latest] 与显式列出的同一篇可能重合，同组内去重
        if (!g[1].some(function (y) { return y.art.relPath === x.art.relPath; })) g[1].push(x);
      });

      var html = HERO;
      groups.forEach(function (G) {
        if (!G[1].length) return;
        if (G[0]) {
          var icon = G[0] === '最近更新' ? ICON.latest : ICON.recommend;
          html += '<div class="page__header"><h2 class="h2 page__title">' + icon + G[0] + '</h2></div>';
        }
        html += '<div class="posts">' + G[1].map(function (x) {
          return card(x.art, x.ent.badges, tagFor(sections, x.art.relPath));
        }).join('') + '</div>';
      });
      els.view.innerHTML = html;
      document.title = SITE.title;
      nav(sections, 'home');
      document.body.className = 'home-template';
    });
  }

  function renderCategory(sections, sec) {
    var loaded = sec.entries.filter(function (e) { return !e.marker; });
    return Promise.all(loaded.map(function (ent) {
      return loadEntry(ent).then(function (art) { return art ? { ent: ent, art: art } : null; });
    })).then(function (items) {
      items = items.filter(Boolean);
      if (sec.sortKey) {
        items.sort(function (a, b) { return artTime(b.art) - artTime(a.art); });
        if (sec.sortDir === 'order') items.reverse();
      } else if (sec.sortDir === 'reverse') {
        items.reverse();
      }
      els.view.innerHTML = '<div class="page"><div class="page__header"><h1 class="h2 page__title">' +
        esc(sec.label) + '</h1></div><div class="posts">' +
        items.map(function (x) { return card(x.art, x.ent.badges, sec.label); }).join('') + '</div></div>';
      document.title = sec.label + ' - ' + SITE.title;
      nav(sections, sec.slug);
      document.body.className = 'page-template';
    });
  }

  function renderArticle(sections, relPath) {
    return loadMd(relPath).then(function (art) {
      var cat = tagFor(sections, relPath) || (art.tags && art.tags[0]) || '';
      var catSlug = CAT_SLUG[cat];
      // 文章内相对图片/链接以“页面目录 + md 所在目录”为基准解析，子目录部署也成立
      var base = documentDir() + ARTICLES + art.dir;
      var norm = function (u) { return u.replace(/\\/g, '/'); };
      var body = art.html
        .replace(/(src)="([^"]+)"/g, function (m, attr, url) {
          if (/^(https?:|data:|\/\/)/.test(url)) return m;
          var raw = norm(url);
          return 'src="' + new URL(raw, base).href + '" data-raw="' + raw + '"';
        })
        .replace(/(href)="([^"]+)"/g, function (m, attr, url) {
          if (/^(https?:|#|\/|mailto:)/.test(url)) return m;
          var p = new URL(norm(url), base).href;
          return 'href="' + (/\.md$/i.test(p) ? '#' + new URL(p).pathname : p) + '"';
        });
      els.view.innerHTML = '<article class="post"><header>' +
        '<h1 class="post__title">' + esc(art.title) + '</h1>' +
        '<div class="post__meta"><time datetime="' + esc(art.date) + '" class="post__date">' + fmtDate(art.date) + '</time>' +
        '<span class="post__author">' + esc(SITE.author) + '</span></div>' +
        (cat ? '<div class="post__tags"><a href="#/articles/' + (catSlug || '') + '/" class="invert">' + esc(cat) + '</a></div>' : '') +
        '</header><div class="post__entry">' + body + '</div></article>';
      attachImageFallback(els.view, base);
      document.title = art.title + ' - ' + SITE.title;
      nav(sections, catSlug || null);
      document.body.className = 'post-template';
    });
  }

  // 图片兜底：按 md 目录解析失败时，再尝试站点根路径或去掉多余 ../、l8n/ 前缀
  function attachImageFallback(container, base) {
    Array.prototype.forEach.call(container.querySelectorAll('img[data-raw]'), function (img) {
      var raw = img.getAttribute('data-raw');
      var docDir = documentDir();
      var fromRoot = raw.replace(/^(\.\.\/)+/, '').replace(/^l8n\//, '');
      var media = /(media\/.+)$/.exec(raw);
      var cands = [
        new URL(raw, base).href,
        new URL(fromRoot, docDir).href,
        media ? new URL(media[1], docDir).href : ''
      ].filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      var idx = 0;
      img.addEventListener('error', function () {
        idx++;
        if (idx < cands.length) img.src = cands[idx];
      });
      if (img.complete && img.naturalWidth === 0) {
        idx++;
        if (idx < cands.length) img.src = cands[idx];
      }
    });
  }

  function render404(sections) {    els.view.innerHTML = '<div class="page page--error"><div class="page__header">' +
      '<h1 class="page__title page--error__title">404</h1><p class="h4">网址有误 或 已删除</p>' +
      '<p>这里没有你想要的东西</p><a href="#/" class="read-more">&#8592; 返回首页</a></div></div>';
    document.title = 'Error 404 - ' + SITE.title;
    nav(sections, null);
  }

  /* ---------- 路由 ---------- */
  function currentPath() {
    var h = location.hash.replace(/^#/, '');
    return h || '/';
  }

  /* ---------- 显示设置 ---------- */
  function initSettings() {
    var root = document.documentElement;
    var mq = window.matchMedia('(max-width: 42.75em)');
    function read(key, fallback) {
      try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
    }
    function applyFont() {
      // 手机端强制默认字体，避免加载大体积自定义字体
      root.setAttribute('data-font', mq.matches ? 'default' : read('l8n:font', 'xoao'));
    }
    root.setAttribute('data-theme', read('l8n:theme', 'dark'));
    applyFont();

    var themeBtn = document.querySelector('.js-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('l8n:theme', next); } catch (e) {}
      });
    }

    var fontBtn = document.querySelector('.js-font');
    if (fontBtn) {
      fontBtn.addEventListener('click', function () {
        var next = root.getAttribute('data-font') === 'xoao' ? 'default' : 'xoao';
        try { localStorage.setItem('l8n:font', next); } catch (e) {}
        applyFont();
      });
    }

    if (mq.addEventListener) mq.addEventListener('change', applyFont);
    else if (mq.addListener) mq.addListener(applyFont);
  }

  function boot() {
    initSettings();
    if (location.protocol === 'file:') {
      els.view.innerHTML = '<div class="page"><p>请通过本地服务器打开本页面，例如在站点目录执行 <code>python -m http.server</code>，' +
        '直接双击 html 文件时浏览器会禁止读取 md 与图片。</p></div>';
      return;
    }
    fetchText(ARTICLES + 'sort.md').then(function (text) {
      var sections = parseSpec(text);

      function route() {
        var p = currentPath();
        window.scrollTo(0, 0);
        var catMatch = /^\/articles\/([^/]+)\/?$/.exec(p);
        var mdMatch = /^\/articles\/(.+\.[mM][dD])$/.exec(p);

        if (p === '/' || p === '') return renderHome(sections);
        if (mdMatch) {
          return renderArticle(sections, mdMatch[1]).catch(function (e) {
            if (/^404/.test(e.message)) return render404(sections);
            throw e;
          });
        }
        if (catMatch) {
          var sec = sections.filter(function (s) { return s.slug === catMatch[1]; })[0];
          if (sec) return renderCategory(sections, sec);
        }
        return render404(sections);
      }

      window.addEventListener('hashchange', function () {
        Promise.resolve(route()).catch(function (e) {
          els.view.innerHTML = '<div class="page"><p>加载失败：' + esc(e.message) + '</p></div>';
        });
      });

      Promise.resolve(route()).catch(function (e) {
        els.view.innerHTML = '<div class="page"><p>加载失败：' + esc(e.message) + '</p></div>';
      });

      // 导航就绪后再加载主题脚本，保证移动端菜单可用
      var s = document.createElement('script');
      s.src = 'assets/js/scripts.min.js';
      s.onload = function () {
        var cfg = document.createElement('script');
        cfg.text = "window.publiiThemeMenuConfig={mobileMenuMode:'sidebar',animationSpeed:300,submenuWidth:'auto',doubleClickTime:500,mobileMenuExpandableSubmenus:true,relatedContainerForOverlayMenuSelector:'.top'};";
        document.body.appendChild(cfg);
      };
      document.body.appendChild(s);
    }).catch(function (e) {
      els.view.innerHTML = '<div class="page"><p>无法读取 articles/sort.md：' + esc(e.message) + '</p></div>';
    });
  }

  boot();
})();
