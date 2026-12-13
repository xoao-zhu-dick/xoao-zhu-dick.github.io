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
      loadManifest().then(function (m) {
        var posts = document.querySelector('.posts');
        /* menu.md：主页只显示非旧版文章（legacy:true 不进主页），按日期倒序 */
        var homeArticles = (m.articles || []).filter(function (a) { return !a.legacy; });
        if (posts && homeArticles.length) renderPostsList(posts, homeArticles);
        bindImgFade(posts); /* 动态渲染的卡片图重新绑定淡入 */
        fetchSummaries(posts); /* 像搜索结果一样：抓文章页 meta description 做摘要 */
        /* 更新 logo 文字（保留 img 子元素，不整段覆盖） */
        if (m.site && m.site.name) {
          var logoLink = document.querySelector('.logo');
          if (logoLink) {
            var textNode = logoLink.childNodes[logoLink.childNodes.length - 1];
            if (textNode && textNode.nodeType === 3) textNode.textContent = m.site.name;
          }
        }
        /* logo 图片：manifest.site.logo 指定文件名（n4n 用 l8n-logo.jpg，i18n 用 i18n-logo.png） */
        if (m.site && m.site.logo) {
          var logoImg = document.querySelector('.logo-img');
          if (logoImg) logoImg.src = '/assets/logo/' + escapeHtml(m.site.logo);
        }
      }).catch(function (e) {
        console.error('manifest load failed:', e);
        var posts = document.querySelector('.posts');
        if (posts) posts.innerHTML = '<p style="color:hsla(var(--color),.5)">文章列表加载失败，请检查 articles/manifest.json</p>';
      });
    }

    if (page === 'tag') {
      var tag = body.getAttribute('data-tag');
      loadManifest().then(function (m) {
        var filtered = (m.articles || []).filter(function (a) {
          return (a.tags || []).indexOf(tag) !== -1;
        });
        var posts = document.querySelector('.posts');
        if (posts) renderPostsList(posts, filtered);
        bindImgFade(posts);
        fetchSummaries(posts); /* 标签页同样抓文章页 meta description */
        var h1 = document.querySelector('.tag-page-header h1');
        if (h1) h1.textContent = tag + ' 标签';
      }).catch(function (e) {
        console.error('manifest load failed:', e);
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
