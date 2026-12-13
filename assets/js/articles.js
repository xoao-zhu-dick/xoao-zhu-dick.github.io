/**
 * 白术麦集团 - 文章自动识别与渲染
 *
 * 机制：
 *  1. 文章以静态文件形式存放在 articles/ 目录下，
 *     每篇文章是一个独立的 .html 文件（可内嵌数据），
 *     或者由 articles/manifest.json 统一描述。
 *  2. 页面加载时 fetch('articles/manifest.json')，
 *     自动按日期倒序渲染文章列表到 .posts 容器。
 *  3. 标签页 fetch 后按 tag 过滤。
 *  4. 新增文章只需在 manifest.json 追加一条记录，
 *     首页 index.html 与标签页 tags/*.html 自动识别，无需改动。
 *
 * manifest.json 结构：
 * {
 *   "site": { "name": "白术麦集团", "url": "./" },
 *   "articles": [
 *     {
 *       "id": "jsrt-steam-loco",
 *       "title": "JSRT蒸汽机车",
 *       "file": "jsrt-steam-loco.html",
 *       "date": "2024-08-22",
 *       "author": "小猪迪克",
 *       "tags": ["追加包"],
 *       "summary": "介绍 来自白术麦交通游戏公司...",
 *       "image": "media/jsrt-steam-loco.png"
 *     }
 *   ]
 * }
 */

(function () {
  'use strict';

  var MANIFEST_URL = 'articles/manifest.json';
  var MENU_URL = 'articles/menu.md';

  /* 解析 menu.md：每个 "# 分类" 标题下的 "file：xxx.html" 行 = 该分类的文章列表。
     主页取 # 主页 下的文件（占位行如 [latest id] 自动忽略），标签页取 # 标签名 下的文件。
     新增文章：放进 articles/ 目录，在 menu.md 对应分类下加一行 "file：xxx.html" 即可。 */
  function loadMenu() {
    return fetch(MENU_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('menu http ' + r.status);
        return r.text();
      })
      .then(function (text) {
        var sections = {};
        var current = null;
        text.split(/\r?\n/).forEach(function (line) {
          var h = line.match(/^#\s+(\S[\s\S]*?)\s*$/);
          if (h) {
            current = h[1].trim();
            sections[current] = [];
            return;
          }
          if (current) {
            var f = line.match(/file\s*[:：]\s*(\S+\.html)/i);
            if (f) sections[current].push(f[1]);
          }
        });
        return sections;
      })
      .catch(function (err) {
        console.warn('menu.md load failed, fall back to manifest tags:', err);
        return null;
      });
  }

  /* 读取内联 manifest（用于 file:// 直接打开时无 fetch 的场景）。
     在页面 <head> 里加一段：<script type="application/json" id="manifest">{...}</script>
     JS 会优先尝试 fetch，失败时回退到内联。 */
  function readInlineManifest() {
    var el = document.getElementById('manifest');
    if (el && el.textContent) {
      try { return JSON.parse(el.textContent); } catch (e) { /* fall through */ }
    }
    return null;
  }

  /* ---------- 工具 ---------- */

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    var months = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }

  /* ---------- 渲染文章卡片 ---------- */

  function renderPostCard(article) {
    var el = document.createElement('article');
    el.className = 'post';

    var tagsHtml = (article.tags || []).map(function (t) {
      return '<a href="tags/' + encodeURIComponent(t) + '/" class="invert">' + escapeHtml(t) + '</a>';
    }).join('');

    var imageHtml = article.image
      ? '<img loading="lazy" src="' + escapeHtml(article.image) + '" alt="' + escapeHtml(article.title) + '" class="post__image--full">'
      : '';

    el.innerHTML =
      imageHtml +
      '<header>' +
        '<h2 class="h1 post__title"><a href="articles/' + escapeHtml(article.file) + '">' + escapeHtml(article.title) + '</a></h2>' +
        '<div class="post__meta">' +
          '<time datetime="' + escapeHtml(article.date) + '" class="post__date">' + fmtDate(article.date) + '</time>' +
          '<a href="authors/' + escapeHtml(slug(article.author)) + '/" class="post__author">' + escapeHtml(article.author) + '</a>' +
        '</div>' +
        (tagsHtml ? '<div class="post__tags">' + tagsHtml + '</div>' : '') +
      '</header>' +
      '<div class="post__content"><p class="post__summary">' + escapeHtml(article.summary || '') + '</p>' +
      '<a href="articles/' + escapeHtml(article.file) + '" class="read-more">阅读全文 →</a></div>';

    return el;
  }

  function renderPostsList(container, articles) {
    /* 清空容器内原有占位元素（"加载中…" 等），再按日期倒序渲染 */
    container.innerHTML = '';
    articles.slice().sort(function (a, b) {
      return (b.date || '').localeCompare(a.date || '');
    }).forEach(function (a) {
      container.appendChild(renderPostCard(a));
    });
  }

  /* 像搜索结果一样：抓取每篇文章 HTML 的 <meta name="description"> 作为摘要。
     首页卡片先渲染 manifest 摘要占位，再异步用文章页真实 description 覆盖，
     使"摘要"始终来自文章本身，不靠 manifest 手写。 */
  function fetchSummaries(posts) {
    if (!posts) return;
    var cards = posts.querySelectorAll('article.post');
    Array.prototype.forEach.call(cards, function (card) {
      var summaryEl = card.querySelector('.post__summary');
      var titleEl = card.querySelector('.post__title a');
      if (!summaryEl || !titleEl) return;
      var file = (titleEl.getAttribute('href') || '').replace(/^articles\//, '');
      if (!file || file === '.') return;
      fetch('articles/' + encodeURIComponent(file))
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var meta = doc.querySelector('meta[name="description"]');
          var text = meta ? meta.getAttribute('content') : '';
          /* 回退：取正文第一个非标题段落 */
          if (!text) {
            var entry = doc.querySelector('.post__entry p, main p');
            text = entry ? entry.textContent : '';
          }
          text = (text || '').replace(/\s+/g, ' ').trim();
          /* 截断，像搜索摘要一样 */
          if (text.length > 120) text = text.slice(0, 120).replace(/\s+$/, '') + '…';
          if (text) summaryEl.textContent = text;
        })
        .catch(function () { /* 保留 manifest 摘要或空 */ });
    });
  }

  /* ---------- 页面初始化 ---------- */

  function loadManifest() {
    return fetch(MANIFEST_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('manifest http ' + r.status);
        return r.json();
      })
      .catch(function (err) {
        /* fetch 失败（如 file:// 协议 CORS 限制）→ 回退到内联 manifest */
        var inline = readInlineManifest();
        if (inline) return inline;
        throw err;
      });
  }

  /* 绑定图片淡入：动态插入的卡片/主图需在渲染后重新调用 */
  function bindImgFade(scope) {
    var root = scope || document;
    var imgs = root.querySelectorAll('img[loading]');
    Array.prototype.forEach.call(imgs, function (img) {
      if (img.complete && img.naturalWidth) {
        img.classList.add('is-loaded');
      } else {
        img.addEventListener('load', function () { this.classList.add('is-loaded'); });
        img.addEventListener('error', function () { this.classList.add('is-loaded'); });
      }
    });
  }

  function init() {
    /* 图片加载动画（静态 DOM 部分） */
    bindImgFade(document);

    /* 移动端导航 */
    var toggle = document.querySelector('.navbar__toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var menu = document.querySelector('.navbar__menu');
        if (menu) menu.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(!toggle.getAttribute('aria-expanded') === 'true'));
      });
    }

    /* 根据 data-page 属性渲染 */
    var body = document.body;
    var page = body.getAttribute('data-page');

    if (page === 'home') {
      /* 主页 + logo 都走 manifest；文章列表优先按 menu.md 的 "# 主页" 文件行渲染，
         menu.md 不可用时回退到非 legacy 文章。 */
      Promise.all([loadManifest(), loadMenu()]).then(function (res) {
        var m = res[0], sections = res[1];
        var posts = document.querySelector('.posts');
        var list;
        if (sections && sections['主页'] && sections['主页'].length) {
          var files = sections['主页'];
          list = (m.articles || []).filter(function (a) {
            return files.indexOf(a.file) !== -1;
          });
        } else {
          list = (m.articles || []).filter(function (a) { return !a.legacy; });
        }
        if (posts && list.length) renderPostsList(posts, list);
        else if (posts) posts.innerHTML = '<p style="color:hsla(var(--color),.5)">暂无文章</p>';
        bindImgFade(posts);
        fetchSummaries(posts);
        if (m.site && m.site.name) {
          var logoLink = document.querySelector('.logo');
          if (logoLink) {
            var textNode = logoLink.childNodes[logoLink.childNodes.length - 1];
            if (textNode && textNode.nodeType === 3) textNode.textContent = m.site.name;
          }
        }
        if (m.site && m.site.logo) {
          var logoImg = document.querySelector('.logo-img');
          if (logoImg) logoImg.src = '/assets/logo/' + escapeHtml(m.site.logo);
        }
      }).catch(function (e) {
        console.error('load failed:', e);
        var posts = document.querySelector('.posts');
        if (posts) posts.innerHTML = '<p style="color:hsla(var(--color),.5)">文章列表加载失败</p>';
      });
    }

    if (page === 'tag') {
      var tag = body.getAttribute('data-tag');
      Promise.all([loadManifest(), loadMenu()]).then(function (res) {
        var m = res[0], sections = res[1];
        var filtered;
        if (sections && sections[tag] && sections[tag].length) {
          /* 按 menu.md 该分类下的 file 行取文章，按日期倒序（renderPostsList 内部排序） */
          var files = sections[tag];
          filtered = (m.articles || []).filter(function (a) {
            return files.indexOf(a.file) !== -1;
          });
        } else {
          /* menu.md 缺失/该分类无条目时回退到 manifest tags 过滤 */
          filtered = (m.articles || []).filter(function (a) {
            return (a.tags || []).indexOf(tag) !== -1;
          });
        }
        var posts = document.querySelector('.posts');
        if (posts) {
          if (filtered.length) renderPostsList(posts, filtered);
          else posts.innerHTML = '<p style="color:hsla(var(--color),.5)">该分类暂无文章</p>';
        }
        bindImgFade(posts);
        fetchSummaries(posts);
        var h1 = document.querySelector('.tag-page-header h1');
        if (h1) h1.textContent = tag + ' 标签';
      }).catch(function (e) {
        console.error('load failed:', e);
      });
    }

    if (page === 'article') {
      /* 文章正文页：从 manifest 取标题/日期/主图填充，主图放到标题上方 */
      loadManifest().then(function (m) {
        var file = body.getAttribute('data-article');
        var found = (m.articles || []).find(function (a) { return a.file === file || a.file.indexOf(file) !== -1 || file.indexOf(a.file) !== -1; });
        if (found) {
          var title = document.querySelector('.post__title');
          if (title) title.textContent = found.title;
          var date = document.querySelector('.post__date');
          if (date) date.textContent = fmtDate(found.date);
          var author = document.querySelector('.post__author');
          if (author) author.textContent = found.author || (m.site && m.site.name);
          /* 主图放到标题上方（.post__title 的 header 之前） */
          if (found.image) {
            var art = document.querySelector('article.post');
            if (art) {
              var img = document.createElement('img');
              img.loading = 'lazy';
              img.src = found.image.startsWith('http') ? found.image : '/' + found.image;
              img.className = 'post__image--full';
              img.alt = found.title;
              var header = art.querySelector('header');
              if (header) art.insertBefore(img, header);
              bindImgFade(art); /* 动态主图重新绑定淡入 */
            }
          }
          /* 标签 */
          var tagsEl = document.querySelector('.post__tags');
          if (tagsEl && found.tags) {
            tagsEl.innerHTML = found.tags.map(function (t) {
              return '<a href="tags/' + encodeURIComponent(t) + '/" class="invert">' + escapeHtml(t) + '</a>';
            }).join('');
          }
        }
      }).catch(function () {});
    }
  }

  /* ---------- 辅助 ---------- */

  function escapeHtml(s) {
    if (s == null) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function slug(s) {
    return (s || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
