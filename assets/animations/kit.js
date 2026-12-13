/* ═══════════════════════════════════════════════════════════════════════════
   wi-kit · the design rules of the animation pages, in one place
   /assets/animations/kit.js, with kit.css next to it. Every animation page
   loads both in its <head>, right after the fonts and /css/animations.css:

     <link rel="stylesheet" href="/assets/animations/kit.css">
     <script src="/assets/animations/kit.js"></script>

   A page that needs settings has, anywhere below, a script with
   window.WI_KIT_CONFIG = { ... };   (see _tools/README-animation-kit.md)

   What it does, driven by window.WI_KIT_CONFIG (all parts optional):
     present  "own": the page has its own presentation view (body.present,
              #presBtn, #exitPres); the kit only adds the remote. Found out
              from the page itself if the settings do not say.
              otherwise the kit provides the view: a "Presentation view"
              button next to the title, .hide-p on everything that is not
              needed in class, #present in the address.
     remote   in the presentation view, the old "leave" button becomes a
              small strip that drives the animation with a mouse or a finger:
              first / back / STEP / play, and leave. On the strip, a left
              click steps forward, a right click steps back, the wheel steps
              both ways.
     zoom     pages whose drawing zooms with Ctrl+wheel get a "wheel zooms"
              switch on the remote: the window no longer scrolls, the wheel
              zooms the drawing under the pointer.
     url      pins tabs and inputs in the address (#key=value&…), for pages
              that had no such links.
     bar      the house progress bar for pages whose own bar predates it:
              phase widths ∝ steps but at least 30 px (water filling), the
              slider mapped piecewise-linearly onto exactly these widths.
     split    draggable separators for pages that had none.
     steady   while stepping, the parts of the page keep their place: every block keeps the largest
              height it has had; with steady: {prerun: true} the heights of all steps are measured up
              front. steady: false switches it off.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  /* ── size: the zoom of the browser, for one page ─────────────────────────
     The size control of the layout (A− / A+, and the presentation view that fills the window) zooms the <body>
     by WZ with CSS zoom. Chrome reports what is measured on the screen in screen pixels, while a page writes
     lengths in CSS pixels; so, as with the zoom of the browser, everything measured on the screen is reported
     here in the page's CSS pixels: rectangles, pointer and touch positions, the size of the window, the scroll
     position, getScreenCTM, elementFromPoint, devicePixelRatio (canvases stay sharp). Pages need nothing for
     this. With WZ = 1 (complete pages, and layout pages at 100 %) every value is the browser's own. */
  var WZ = 1;
  window.wiZoom = function () { return 1; };          /* kept for pages written for the first pilot */
  /* The presentation view fills the window. Its size comes from the width of the window in screen pixels, not in
     CSS pixels, so that the zoom of the browser (Ctrl + / Ctrl −) still works on top of it: zooming out shows more,
     and the layout gets the room. DPR0: the pixel ratio at loading; BZ0: the zoom of the browser at loading where
     it can be told (Chrome: outerWidth is in screen pixels), else 1. */
  var DPR0 = window.devicePixelRatio || 1, BZ0 = (function () {
    try {
      var o = window.outerWidth, i = window.innerWidth, L = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
      if (o > 0 && i > 0) for (var k = 0; k < L.length; k++) if (Math.abs(o / i / L[k] - 1) < 0.02) return L[k];
    } catch (e) {}
    return 1;
  })();
  function screenWidth(cssWidth) { var d = (window.devicePixelRatio || 1) / WZ; return cssWidth * BZ0 * d / DPR0; }
  (function () {
    var num = function (v) { return typeof v === 'number' ? v / WZ : v; };
    function getter(o, name, f) {
      var d = o && Object.getOwnPropertyDescriptor(o, name); if (!d || !d.get) return;
      var g = d.get;
      Object.defineProperty(o, name, { configurable: true, enumerable: d.enumerable, set: d.set,
        get: function () { var v = g.call(this); return WZ === 1 ? v : f(v); } });
    }
    try {
      ['clientX', 'clientY', 'pageX', 'pageY', 'x', 'y', 'offsetX', 'offsetY', 'movementX', 'movementY']
        .forEach(function (n) { getter(window.MouseEvent && MouseEvent.prototype, n, num); });
      ['clientX', 'clientY', 'pageX', 'pageY'].forEach(function (n) { getter(window.Touch && Touch.prototype, n, num); });
      var rect = function (r) { return WZ === 1 || !r ? r : new DOMRect(r.x / WZ, r.y / WZ, r.width / WZ, r.height / WZ); };
      [window.Element, window.Range].forEach(function (C) {
        if (!C) return; var P = C.prototype, gb = P.getBoundingClientRect, gc = P.getClientRects;
        if (gb) P.getBoundingClientRect = function () { return rect(gb.call(this)); };
        if (gc) P.getClientRects = function () {
          var l = gc.call(this); if (WZ === 1) return l;
          var out = []; for (var i = 0; i < l.length; i++) out.push(rect(l[i]));
          out.item = function (i) { return out[i] || null; }; return out;
        };
      });
      ['innerWidth', 'innerHeight', 'scrollX', 'scrollY', 'pageXOffset', 'pageYOffset', 'devicePixelRatio'].forEach(function (n) {
        var d = Object.getOwnPropertyDescriptor(window, n) || Object.getOwnPropertyDescriptor(Window.prototype, n);
        if (!d || !d.get) return; var g = d.get, dpr = n === 'devicePixelRatio';
        Object.defineProperty(window, n, { configurable: true, enumerable: true, set: d.set,
          get: function () { var v = g.call(window); return WZ === 1 ? v : dpr ? v * WZ : v / WZ; } });
      });
      ['scrollTo', 'scroll', 'scrollBy'].forEach(function (n) {
        var f = window[n]; if (typeof f !== 'function') return;
        window[n] = function (a, b) {
          if (WZ !== 1) {
            if (a && typeof a === 'object') { a = Object.assign({}, a); if (typeof a.left === 'number') a.left *= WZ; if (typeof a.top === 'number') a.top *= WZ; }
            else { if (typeof a === 'number') a *= WZ; if (typeof b === 'number') b *= WZ; }
          }
          return arguments.length > 1 ? f.call(window, a, b) : f.call(window, a);
        };
      });
      ['elementFromPoint', 'elementsFromPoint', 'caretRangeFromPoint', 'caretPositionFromPoint'].forEach(function (n) {
        var f = Document.prototype[n]; if (typeof f !== 'function') return;
        Document.prototype[n] = function (x, y) { return f.call(this, x * WZ, y * WZ); };
      });
      var G = window.SVGGraphicsElement && SVGGraphicsElement.prototype, ctm = G && G.getScreenCTM;
      if (ctm) G.getScreenCTM = function () {
        var m = ctm.call(this); if (!m || WZ === 1) return m;
        try {
          var svg = this.ownerSVGElement || this, o = svg.createSVGMatrix();
          o.a = m.a / WZ; o.b = m.b / WZ; o.c = m.c / WZ; o.d = m.d / WZ; o.e = m.e / WZ; o.f = m.f / WZ; return o;
        } catch (e) { return m; }
      };
    } catch (e) { if (window.console) console.warn('wi-kit size:', e); }
  })();
  /* The size is there before the page's first script runs (this file is loaded in <head>), so that a page
     that measures while it is being parsed measures in the zoomed page. Layout pages only (data-wi-frame). */
  (function () {
    var H = document.documentElement; if (!H || !H.hasAttribute('data-wi-frame')) return;
    var p = false, v = null, fit = H.getAttribute('data-wi-fit');
    try {
      p = /(?:^#|[#&;,!])present(?:=1|=true)?(?=$|[&;,])/.test(location.hash);
      var q = new URLSearchParams(location.search).get('present'); if (q !== null && q !== '0' && q !== 'false') p = true;
      v = parseFloat(localStorage.getItem('wik.size.' + (p ? 'p' : 'n') + ':' + location.pathname));
    } catch (e) {}
    if (!(isFinite(v) && v >= 0.5 && v <= 4))
      v = p && fit !== 'false' ? Math.min(2.5, Math.max(1, Math.floor(screenWidth(H.clientWidth) / (+fit || 1300) * 20) / 20)) : 1;
    if (v === 1) return;
    WZ = v; H.style.setProperty('--wi-size', String(v));
    var st = document.createElement('style'); st.id = 'wik-zoom0'; st.textContent = 'body{zoom:' + v + '}';
    (document.head || H).appendChild(st);
  })();

  var W = window, D = document;
  /* Animation frames the page asks for: the kit's measuring (steady layout) holds the page for a moment, so it waits
     while the page animates (a tree moving into another view, a step drawn as a transition). */
  var pageRaf = -1e9, kitRaf = false;
  (function () {
    var raf = W.requestAnimationFrame; if (typeof raf !== 'function') return;
    W.requestAnimationFrame = function (cb) { if (!kitRaf) pageRaf = W.performance.now(); return raf.call(W, cb); };
  })();
  function kraf(f) { kitRaf = true; try { return W.requestAnimationFrame(f); } finally { kitRaf = false; } }
  function animating() { return W.performance.now() - pageRaf < 150; }
  /* run f once the page has stopped animating (at most 3 s later: a page that animates all the time is measured anyway) */
  function whenStill(f, t0) {
    var now = W.performance.now(); if (t0 == null) t0 = now;
    if (animating() && now - t0 < 3000) return setTimeout(function () { whenStill(f, t0); }, 120);
    f(); return null;
  }
  if (W.WI_KIT_LOADED) return;
  W.WI_KIT_LOADED = true;
  /* Loaded in <head>, before any script of the page: this is the address as the visitor opened it,
     before the page's own scripts rewrite it. */
  var URL0 = W.WI_KIT_URL0 || W.location.href;
  W.WI_KIT_URL0 = URL0;

  /* ── formulas and code panels ─────────────────────────────────────────────
     Ready as soon as the kit is loaded, before the page's own scripts run (they build their code panels
     early). WIKit.html(node, html) writes html into node; every formula \( … \) or \[ … \] in it is typeset by
     MathJax once and kept, so the next time it is only inserted, which is immediate: a step never waits for
     MathJax. Until a formula is ready, a plain stand-in is shown in its place. WIKit.code builds a code panel
     (README-animation-kit.md, "Code panels"). */
  var WK = W.WIKit = {};
  (function () {
    var cache = {}, wanted = {}, hiQ = [], loQ = [], jobs = [], waiting = [], svgs = {}, svgCbs = {}, fbKeys = [], fbIdx = {};
    var busy = false, ready = false, gaveUp = false, watching = false, typeset = 0;
    var RE = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;
    /* the kit's own formulas are typeset without speech and explorer (fifteen times faster); the page's other
       formulas keep the site's settings */
    var OFF = ['enableEnrichment', 'enableSpeech', 'enableBraille', 'enableExplorer', 'enableComplexity'];
    function watch() {
      if (watching) return; watching = true;
      var t0 = Date.now();
      (function look() {
        var M = W.MathJax;
        if (M && M.startup && M.startup.promise && typeof M.typesetPromise === 'function') {
          M.startup.promise.then(function () { ready = true; run(); }, function () { gaveUp = true; });
          return;
        }
        if (Date.now() - t0 > 20000) { gaveUp = true; hiQ = []; loQ = []; jobs = []; return; }   /* a page without MathJax */
        setTimeout(look, 50);
      })();
    }
    function queue(k, hi) {
      if (cache[k] != null || gaveUp) return;
      if (hi && wanted[k] !== 'hi') { wanted[k] = 'hi'; hiQ.push(k); }
      else if (!wanted[k]) { wanted[k] = 'lo'; loQ.push(k); }
      watch(); if (ready) setTimeout(run, 0);
    }
    function selfContained(s) {
      /* SVG output: glyphs referenced by <use> are copied in, so the formula can be inserted anywhere, any
         number of times */
      [].forEach.call(s.querySelectorAll('use'), function (u) {
        var h = u.getAttribute('href') || u.getAttribute('xlink:href') || '';
        if (h.charAt(0) !== '#') return;
        var t = s.querySelector('[id="' + h.slice(1) + '"]') || D.getElementById(h.slice(1));
        if (!t || !t.getAttribute('d')) return;
        var p = D.createElementNS('http://www.w3.org/2000/svg', 'path'), x = +u.getAttribute('x') || 0, y = +u.getAttribute('y') || 0, tr = u.getAttribute('transform');
        [].forEach.call(u.attributes, function (a) { if (!/^(x|y|width|height|href|xlink:href|transform)$/.test(a.name)) p.setAttribute(a.name, a.value); });
        p.setAttribute('d', t.getAttribute('d'));
        if (x || y || tr) p.setAttribute('transform', (tr ? tr + ' ' : '') + (x || y ? 'translate(' + x + ',' + y + ')' : ''));
        u.parentNode.replaceChild(p, u);
      });
      [].forEach.call(s.querySelectorAll('defs'), function (d) { d.parentNode.removeChild(d); });
      [].forEach.call(s.querySelectorAll('mjx-container'), function (c) {
        c.removeAttribute('tabindex'); c.removeAttribute('ctxtmenu_counter');
        c.className = c.className.replace(/\s*CtxtMenu_Attached_\d+/g, '');
      });
    }
    function run() {
      if (busy || !ready) return;
      if (jobs.length) {
        busy = true;
        var j = jobs.shift(), p;
        try { p = Promise.resolve(j()); } catch (e) { p = Promise.resolve(); }
        p.catch(function () {}).then(function () { busy = false; setTimeout(run, 0); });
        return;
      }
      var keys = [];
      /* small batches: each one is a short task, so clicks, timers and the address are not held up while a new example's
         formulas are typeset */
      while (keys.length < 16 && (hiQ.length || loQ.length)) { var k = (hiQ.length ? hiQ : loQ).shift(); if (cache[k] == null && keys.indexOf(k) < 0) keys.push(k); }
      if (!keys.length) { if (typeset) { typeset = 0; if (WK._drained) try { WK._drained(); } catch (e) {} } return; }
      busy = true;
      var M = W.MathJax, doc = M.startup.document, o = (doc && doc.options) || {}, saved = {};
      OFF.forEach(function (n) { if (n in o) { saved[n] = o[n]; o[n] = false; } });
      var box = D.createElement('div');
      box.className = 'wik-mbox'; box.setAttribute('aria-hidden', 'true');
      box.style.cssText = 'position:absolute;left:-30000px;top:0;visibility:hidden;white-space:nowrap';
      keys.forEach(function (k) { var s = D.createElement('span'); s.innerHTML = k; box.appendChild(s); });
      (D.querySelector('main.wi-anim') || D.body).appendChild(box);   /* in the font of the page */
      var p;
      try { p = M.typesetPromise([box]); } catch (e) { p = Promise.reject(e); }
      p.then(function () {
        for (var n in saved) o[n] = saved[n];
        [].forEach.call(box.children, function (s, i) { selfContained(s); cache[keys[i]] = s.innerHTML; });
        try { if (M.typesetClear) M.typesetClear([box]); } catch (e) {}
        typeset += keys.length;
      }, function (e) {
        for (var n in saved) o[n] = saved[n];
        keys.forEach(function (k) { if (cache[k] == null) cache[k] = ''; });
        if (W.console) console.warn('wi-kit formulas:', e);
      }).then(function () {
        if (box.parentNode) box.parentNode.removeChild(box);
        busy = false; refresh(); setTimeout(run, 0);
      });
    }
    /* a plain stand-in for a formula that is not typeset yet */
    var SYM = { le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', cdot: '·', times: '×', ldots: '…', dots: '…', cdots: '⋯',
      infty: '∞', gets: '←', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', in: '∈', notin: '∉', cup: '∪', cap: '∩',
      subseteq: '⊆', subset: '⊂', emptyset: '∅', varnothing: '∅', land: '∧', wedge: '∧', lor: '∨', vee: '∨', neg: '¬', lnot: '¬',
      lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', sum: '∑', prod: '∏', pm: '±', mid: '|', colon: ':', setminus: '∖', approx: '≈',
      equiv: '≡', oplus: '⊕', circ: '∘', bot: '⊥', top: '⊤', lt: '<', gt: '>', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ',
      epsilon: 'ϵ', varepsilon: 'ε', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'ϕ', varphi: 'φ', chi: 'χ',
      psi: 'ψ', omega: 'ω', theta: 'θ', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Omega: 'Ω',
      log: 'log', ln: 'ln', max: 'max', min: 'min', quad: ' ', qquad: '  ', ',': ' ', ';': ' ', ':': ' ', '!': '', ' ': ' ', '|': '‖' };
    function fallback(m) {
      var t = m.slice(2, -2).replace(/\\\{/g, '\u0001').replace(/\\\}/g, '\u0002');
      for (var i = 0; i < 3; i++) t = t.replace(/\\(?:math[a-z]*|text[a-z]*|operatorname\*?|boldsymbol|mbox|hbox)\s*\{([^{}]*)\}/g, '$1');
      t = t.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1/$2');
      t = t.replace(/\\(?:left|right|[bB]igg?[lr]?)\b/g, '');
      t = t.replace(/\\([a-zA-Z]+|[^a-zA-Z])/g, function (x, n) { return SYM[n] != null ? SYM[n] : n; });
      t = t.replace(/([_^])\s*(?:\{([^{}]*)\}|(&\w+;|[^\s{}]))/g, function (x, op, g, one) { var v = g != null ? g : one; return op === '_' ? '<sub>' + v + '</sub>' : '<sup>' + v + '</sup>'; });
      return t.replace(/[{}]/g, '').replace(/\u0001/g, '{').replace(/\u0002/g, '}');
    }
    function fill(html, hi) {
      var miss = 0;
      var out = String(html).replace(RE, function (m) {
        var c = cache[m];
        if (c) return c;
        if (c == null) { miss++; queue(m, hi); }
        if (fbIdx[m] == null) { fbIdx[m] = fbKeys.length; fbKeys.push(m); }
        return '<span class="wik-mfb" data-wk="' + fbIdx[m] + '">' + fallback(m) + '</span>';
      });
      return { html: out, miss: miss && !gaveUp };
    }
    function setHtml(node, html) {
      if (!node) return node;
      if (html == null) html = '';
      node._wikWant = html;
      var r = fill(html, !WK._run);
      node.innerHTML = r.html;                    /* always: a page may set the same HTML again to reset what it changed */
      if (node._wikMark) mark(node);
      var i = waiting.indexOf(node);
      if (r.miss) { if (i < 0) waiting.push(node); } else if (i >= 0) waiting.splice(i, 1);
      return node;
    }
    /* insertAdjacentHTML with the formulas from the cache */
    function insertHtml(node, pos, html) {
      if (!node) return node;
      var r = fill(html == null ? '' : String(html), !WK._run);
      node.insertAdjacentHTML(pos, r.html);
      var host = /^(beforebegin|afterend)$/i.test(pos) ? node.parentNode : node;
      if (r.miss && host && waiting.indexOf(host) < 0) waiting.push(host);
      if (host && host._wikMark) mark(host);
      return node;
    }
    /* formulas that have arrived replace their stand-ins where they are: whatever the page has changed in the
       meantime (the line being executed, say) stays */
    function refresh() {
      waiting.slice().forEach(function (n) {
        var left = 0;
        if (n.isConnected) [].forEach.call(n.querySelectorAll('.wik-mfb[data-wk]'), function (f) {
          var c = cache[fbKeys[+f.getAttribute('data-wk')]];
          if (c) { var t = D.createElement('template'); t.innerHTML = c; f.parentNode.replaceChild(t.content, f); }
          else if (c == null) left++;
        });
        if (n._wikMark) mark(n);
        if (!left) waiting.splice(waiting.indexOf(n), 1);
      });
      for (var k in svgCbs) if (cache[k] != null) { var f = svgCbs[k]; delete svgCbs[k]; f.forEach(function (g) { try { g(); } catch (e) {} }); }
    }
    /* parts of a formula marked \class{rk rk-KEY}{…} (or HTML with class="rk rk-KEY"): those of the given keys get
       the class cur; it stays when a formula arrives later */
    function mark(el) {
      var ks = el._wikMark || [];
      [].forEach.call(el.querySelectorAll('.rk'), function (e) {
        var on = false;
        for (var i = 0; i < ks.length && !on; i++) on = e.classList.contains('rk-' + ks[i]);
        e.classList.toggle('cur', on);
      });
    }
    WK.mark = function (el, keys) { if (!el) return; el._wikMark = [].concat(keys == null ? [] : Array.from ? Array.from(keys) : keys); mark(el); };
    /* a value written into a formula while the page runs (an index, say): TeX's special characters escaped, tags dropped */
    /* a value put into HTML as text (for a status line that used to be set with textContent) */
    WK.esc = function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    /* a value inside a formula of a status line: TeX specials escaped; mode 1: words upright (a subscript
       like halt), mode 2: words italic as one name (\mathit) */
    WK.tex = function (v, mode) {
      return String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        .replace(/[A-Za-z]{2,}|[\\{}_^#%&$~<>]/g, function (c) {
          if (c.length > 1) return mode === 1 ? '\\mathrm{' + c + '}' : mode === 2 ? '\\mathit{' + c + '}' : c;
          return c === '\\' ? '\\backslash ' : c === '~' ? '\\sim ' : c === '<' ? '\\lt ' : c === '>' ? '\\gt ' : '\\' + c;
        });
    };
    WK.html = setHtml;
    WK.insert = insertHtml;
    WK.math = {
      html: setHtml,
      /* typeset these ahead of time (strings with \( … \) formulas, or TeX alone) */
      prepare: function (list) {
        [].concat(list || []).forEach(function (s) {
          s = String(s);
          if (!/\\[(\[]/.test(s)) s = '\\(' + s + '\\)';
          s.replace(RE, function (m) { queue(m, false); return m; });
        });
      },
      /* typeset elements in place (text written once), through the same queue */
      typeset: function (nodes) { if (gaveUp) return; jobs.push(function () { return W.MathJax.typesetPromise(nodes ? [].concat(nodes) : undefined); }); watch(); if (ready) setTimeout(run, 0); },
      /* a formula for an SVG drawing (pages with mathjax: svg): {vb: [x, y, w, h], inner} in units of 1/1000 em,
         or null while it is typeset; done() is called once it is ready */
      svg: function (tex, done) {
        var k = '\\(' + tex + '\\)';
        if (svgs[k]) return svgs[k];
        var c = cache[k];
        if (c) {
          var t = D.createElement('div'); t.innerHTML = c;
          var sv = t.querySelector('svg');
          if (!sv) return null;
          return (svgs[k] = { vb: sv.getAttribute('viewBox').split(/[\s,]+/).map(Number), inner: sv.innerHTML });
        }
        if (c == null) { queue(k, true); if (done) (svgCbs[k] = svgCbs[k] || []).push(done); }
        return null;
      },
      ready: function () { return ready; },
      busy: function () { return !gaveUp && (busy || jobs.length > 0 || hiQ.length > 0 || loQ.length > 0 || (watching && !ready)); },
      fallback: fallback
    };

    /* ── code panels ── */
    var KW = 'procedure function algorithm for forall foreach each while do if then else elif elseif return end to downto by in of repeat until loop break continue and or not new array let call'.split(' ');
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    /* one line of pseudocode: $…$ formulas, `…` names in teletype, keywords bold (those of the list, and **…**),
       a comment to the end of the line */
    function pseudoLine(s, kwRe, cms, raw) {
      var code = '', cm = null, i = 0, n = s.length, txt = '';
      var put = function (h) { if (cm === null) code += h; else cm += h; };
      var flush = function () {
        if (!txt) return;
        var h = raw ? txt : esc(txt);
        if (cm === null && kwRe) h = h.replace(kwRe, '$1<span class="kw">$2</span>');
        put(h); txt = '';
      };
      while (i < n) {
        var c = s.charAt(i);
        if (c === '\\' && s.charAt(i + 1) === '$') { txt += '$'; i += 2; continue; }
        if (c === '$') {
          var j = i + 1; while (j < n && !(s.charAt(j) === '$' && s.charAt(j - 1) !== '\\')) j++;
          flush(); put('\\(' + esc(s.slice(i + 1, j)) + '\\)'); i = j + 1; continue;      /* TeX is never HTML */
        }
        if (c === '*' && s.charAt(i + 1) === '*') {                 /* **word**: a keyword, marked by hand */
          var z = s.indexOf('**', i + 2); if (z < 0) z = n;
          flush(); put('<span class="kw">' + esc(s.slice(i + 2, z)) + '</span>'); i = z + 2; continue;
        }
        if (c === '`') {
          var e = s.indexOf('`', i + 1); if (e < 0) e = n;
          flush(); put('<span class="tt">' + esc(s.slice(i + 1, e)) + '</span>'); i = e + 1; continue;
        }
        if (cm === null) {
          var hit = null;
          for (var q = 0; q < cms.length; q++) if (cms[q] && s.substr(i, cms[q].length) === cms[q]) { hit = cms[q]; break; }
          if (hit) { flush(); cm = ''; txt = hit; i += hit.length; continue; }
        }
        txt += c; i++;
      }
      flush();
      return code + (cm !== null ? '<span class="cm">' + cm + '</span>' : '');
    }
    /* WIKit.code(el, source, {lang, kw, addKw, comment, indent, nonum, hide, start, html}): el becomes a code panel, one
       line per line of source (a string or an array of strings); returns the line elements (index 0 = line 1).
       Pseudocode: leading spaces give the indentation; Java: lines that _tools/highlight-code.py wrote. */
    WK.code = function (el, src, o) {
      o = o || {};
      var lang = o.lang || 'pseudo', lines = Array.isArray(src) ? src.slice() : String(src).replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
      el.classList.add('wi-code', lang); if (lang === 'java') el.classList.add('hl');
      if (o.start != null) el.style.counterReset = 'wiln ' + (o.start - 1);
      el.classList.toggle('nonum', o.nonum === true);
      var unit = o.indent;
      if (!unit && lang !== 'java') lines.forEach(function (l) { var k = /^ */.exec(l)[0].length; if (k && l.trim() && (!unit || k < unit)) unit = k; });
      var kw = o.kw || KW.concat(o.addKw || []);
      var kwRe = kw.length ? new RegExp('(^|[^A-Za-z0-9_\\-])(' + kw.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![A-Za-z0-9_])', 'g') : null;
      var cms = [].concat(o.comment == null ? '//' : o.comment);
      var nn = o.nonum === true ? null : [].concat(o.nonum || []), nh = [].concat(o.hide || []);
      var html = lines.map(function (l, i) {
        var lead = lang === 'java' ? 0 : /^ */.exec(l)[0].length, lvl = unit ? Math.round(4 * lead / unit) / 4 : 0;   /* quarter levels allowed */
        var body = lang === 'java' ? l : pseudoLine(l.slice(lead), kwRe, cms, !!o.html);
        var off = nn === null || nn.indexOf(i + 1) >= 0;
        return '<div class="l' + (off ? ' nn' : nh.indexOf(i + 1) >= 0 ? ' nh' : '') + '"' + (lvl ? ' style="--i:' + lvl + '"' : '') + '><span>' + (body || '&nbsp;') + '</span></div>';
      }).join('');
      if (lang === 'java') el.innerHTML = html; else setHtml(el, html);
      return [].slice.call(el.children);
    };
    /* WIKit.java(line): one line of Java as HTML in the colors of the Pygments style "wild" (the slides' minted style).
       The rules are those of Pygments 2.21's JavaLexer, applied to the line; only the token classes the style colors
       get a span, as with _tools/highlight-code.py. For code assembled while the page runs (a Max/Min variant, say);
       code that is fixed can be written once with highlight-code.py. */
    var JSTY = ' bp c c1 ch cm cp cpf cs dl fm gd ge gh gi go gp gr gs gu il k kc kd kn kp kr kt m mb mf mh mi mo na nb nc nd ne nf nl nn no nt ow s s1 s2 sa sb sc sd se sh si sr ss sx ';
    var JR = {
      rec: /(\s*)((?:(?:public|private|protected|static|strictfp)(?:\s+))*)(record)\b/y,
      ws: /[^\S\n]+/y, c1: /(\/\/.*?)(\n)/y, cm: /\/\*.*?\*\//y,
      k: /(?:assert|break|case|catch|continue|default|do|else|finally|for|if|goto|instanceof|new|return|switch|this|throw|try|while)\b/y,
      fn: /((?:(?:[A-Za-z_]|\$)[\w.\[\]$<>?]*\s+)+?)((?:[A-Za-z_]|\$)[\w$]*)(\s*)(\()/y,
      nd: /@[A-Za-z_][\w.]*/y,
      kd: /(?:abstract|const|enum|exports|extends|final|implements|native|non-sealed|open|opens|permits|private|protected|provides|public|requires|sealed|static|strictfp|super|synchronized|throws|to|transient|transitive|uses|volatile|with|yield)\b/y,
      kt: /(?:boolean|byte|char|double|float|int|long|short|void)\b/y,
      pkg: /(package)(\s+)/y, kc: /(?:true|false|null)\b/y, cls: /(?:class|interface)\b/y, mod: /module\b/y,
      vr: /(var)(\s+)/y, imp: /(import(?:\s+(?:static|module))?)(\s+)/y,
      sc: /'\\.'|'[^\\]'|'\\u[0-9a-fA-F]{4}'/y, na: /(\.)((?:[A-Za-z_]|\$)[\w$]*)/y,
      dflt: /(\s*)(default)(:)/y, lbl: /(\s*)((?:[A-Za-z_]|\$)[\w$]*)(:)/y, n: /(?:[A-Za-z_]|\$)[\w$]*/y,
      mf: /(?:[0-9][0-9_]*\.(?:[0-9][0-9_]*)?|\.[0-9][0-9_]*)(?:[eE][+\-]?[0-9][0-9_]*)?[fFdD]?|[0-9][eE][+\-]?[0-9][0-9_]*[fFdD]?|[0-9](?:[eE][+\-]?[0-9][0-9_]*)?[fFdD]|0[xX](?:[0-9a-fA-F][0-9a-fA-F_]*\.?|(?:[0-9a-fA-F][0-9a-fA-F_]*)?\.[0-9a-fA-F][0-9a-fA-F_]*)[pP][+\-]?[0-9][0-9_]*[fFdD]?/y,
      mh: /0[xX][0-9a-fA-F][0-9a-fA-F_]*[lL]?/y, mb: /0[bB][01][01_]*[lL]?/y, mo: /0[0-7_]+[lL]?/y, mi: /0|[1-9][0-9_]*[lL]?/y,
      o: /[~^*!%&\[\]<>|+=\/?-]/y, p: /[{}();:.,]/y, sp: /\s+/y, nm: /(?:[A-Za-z_]|\$)[\w$]*/y, nsp: /[\w.]+\*?/y
    };
    function jlex(src, out) {
      var i = 0, n = src.length, state = 'root', m;
      var at = function (k) { var r = JR[k]; r.lastIndex = i; m = r.exec(src); return m && m.index === i; };
      var put = function (c, v) { if (v) out.push([c, v]); };
      while (i < n) {
        var bol = i === 0 || src.charAt(i - 1) === '\n';
        if (state === 'class') {
          if (at('sp')) { put('', m[0]); i += m[0].length; continue; }
          if (at('nm')) { put('nc', m[0]); i += m[0].length; state = 'root'; continue; }
          state = 'root'; continue;
        }
        if (state === 'var') { if (at('nm')) { put('n', m[0]); i += m[0].length; } state = 'root'; continue; }
        if (state === 'import') { if (at('nsp')) { put('nn', m[0]); i += m[0].length; } state = 'root'; continue; }
        if (state === 'string') {
          var j = i;
          while (j < n && src.charAt(j) !== '"') j += src.charAt(j) === '\\' ? 2 : 1;
          put('s', src.slice(i, Math.min(j + 1, n))); i = Math.min(j + 1, n); state = 'root'; continue;
        }
        if (bol && at('rec')) { put('', m[1]); jlex(m[2], out); put('kd', m[3]); i += m[0].length; state = 'class'; continue; }
        if (at('ws')) { put('', m[0]); i += m[0].length; continue; }
        if (at('c1')) { put('c1', m[1]); put('', m[2]); i += m[0].length; continue; }
        if (at('cm')) { put('cm', m[0]); i += m[0].length; continue; }
        if (at('k')) { put('k', m[0]); i += m[0].length; continue; }
        if (at('fn')) { jlex(m[1], out); put('nf', m[2]); put('', m[3]); put('p', m[4]); i += m[0].length; continue; }
        if (at('nd')) { put('nd', m[0]); i += m[0].length; continue; }
        if (at('kd')) { put('kd', m[0]); i += m[0].length; continue; }
        if (at('kt')) { put('kt', m[0]); i += m[0].length; continue; }
        if (at('pkg')) { put('kn', m[1]); put('', m[2]); i += m[0].length; state = 'import'; continue; }
        if (at('kc')) { put('kc', m[0]); i += m[0].length; continue; }
        if (at('cls')) { put('kd', m[0]); i += m[0].length; state = 'class'; continue; }
        if (at('mod')) { put('kd', m[0]); i += m[0].length; state = 'class'; continue; }
        if (at('vr')) { put('kd', m[1]); put('', m[2]); i += m[0].length; state = 'var'; continue; }
        if (at('imp')) { put('kn', m[1]); put('', m[2]); i += m[0].length; state = 'import'; continue; }
        if (src.charAt(i) === '"') { put('s', '"'); i++; state = 'string'; continue; }
        if (at('sc')) { put('sc', m[0]); i += m[0].length; continue; }
        if (at('na')) { put('p', m[1]); put('na', m[2]); i += m[0].length; continue; }
        if (bol && at('dflt')) { put('', m[1]); put('k', m[2]); put('p', m[3]); i += m[0].length; continue; }
        if (bol && at('lbl')) { put('', m[1]); put('nl', m[2]); put('p', m[3]); i += m[0].length; continue; }
        if (at('n')) { put('n', m[0]); i += m[0].length; continue; }
        if (at('mf')) { put('mf', m[0]); i += m[0].length; continue; }
        if (at('mh')) { put('mh', m[0]); i += m[0].length; continue; }
        if (at('mb')) { put('mb', m[0]); i += m[0].length; continue; }
        if (at('mo')) { put('mo', m[0]); i += m[0].length; continue; }
        if (at('mi')) { put('mi', m[0]); i += m[0].length; continue; }
        if (at('o')) { put('o', m[0]); i += m[0].length; continue; }
        if (at('p')) { put('p', m[0]); i += m[0].length; continue; }
        put('', src.charAt(i)); i++;
      }
      return out;
    }
    WK.java = function (line) {
      var toks = jlex(String(line).replace(/\n$/, '') + '\n', []), h = '';
      toks.forEach(function (t) {
        var v = esc(t[1].replace(/\n$/, ''));
        if (!v) return;
        h += t[0] && JSTY.indexOf(' ' + t[0] + ' ') >= 0 ? '<span class="' + t[0] + '">' + v + '</span>' : v;
      });
      return h;
    };
    /* WIKit.python(line): one line of Python in the same colors (the main rules of Pygments' PythonLexer: keywords,
       constants, operator words, builtins, def/class names, numbers, strings, comments, operators, decorators) */
    var PYK = ' assert async await break continue del elif else except finally for global if lambda pass raise nonlocal return try while yield as with def class ';
    var PYB = ' abs all any ascii bin bool bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval filter float format frozenset getattr globals hasattr hash hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property range repr reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip ';
    WK.python = function (line) {
      var s = String(line), h = '', i = 0, prev = '', m;
      var put = function (cls, v) { v = esc(v); h += cls ? '<span class="' + cls + '">' + v + '</span>' : v; };
      var R = [
        [/^#.*/, 'c1'], [/^[ \t]+/, ''], [/^@[A-Za-z_][\w.]*/, 'nd'],
        [/^[rRbBuUfF]{0,2}("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*')/, 's'],
        [/^(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?j?/, 'mf'], [/^0[xX][0-9a-fA-F_]+/, 'mh'], [/^0[bB][01_]+/, 'mb'], [/^\d[\d_]*j?/, 'mi'],
        [/^[A-Za-z_]\w*/, 'name'], [/^(?:\*\*=?|\/\/=?|<<=?|>>=?|[-+*\/%@&|^~<>=!]=?|:=)/, 'o'], [/^[\s\S]/, '']
      ];
      while (i < s.length) {
        var rest = s.slice(i), cls = '', v = rest[0];
        for (var r = 0; r < R.length; r++) if ((m = R[r][0].exec(rest))) { v = m[0]; cls = R[r][1]; break; }
        if (cls === 's') cls = v.indexOf('"') >= 0 && (v.indexOf("'") < 0 || v.indexOf('"') < v.indexOf("'")) ? 's2' : 's1';
        if (cls === 'name') {
          if (prev === 'def') cls = 'nf';
          else if (prev === 'class') cls = 'nc';
          else if (v === 'True' || v === 'False' || v === 'None') cls = 'kc';
          else if (v === 'import' || v === 'from') cls = 'kn';
          else if (/^(in|is|and|or|not)$/.test(v)) cls = 'ow';
          else if (PYK.indexOf(' ' + v + ' ') >= 0) cls = 'k';
          else if (v === 'self' || v === 'cls') cls = 'bp';
          else if (PYB.indexOf(' ' + v + ' ') >= 0 && !/\.\s*$/.test(s.slice(0, i))) cls = 'nb';
          else cls = '';
          prev = v;
        } else if (cls) prev = cls === 'o' ? '' : prev;
        put(cls && JSTY.indexOf(' ' + cls + ' ') >= 0 ? cls : '', v);
        i += v.length;
      }
      return h;
    };
    /* the lines being executed (numbers counted from 1 over all lines of the panel); returns the first of them */
    WK.codeAt = function (el, nums) {
      nums = [].concat(nums == null ? [] : nums);
      var ls = el.children, first = null;
      for (var i = 0; i < ls.length; i++) { var on = nums.indexOf(i + 1) >= 0; ls[i].classList.toggle('cur', on); if (on && !first) first = ls[i]; }
      return first;
    };
  })();

  /* everything else waits until the page is parsed and its settings are there */
  function boot() {
  var CFG = W.WI_KIT_CONFIG || (W.WI_KIT_CONFIG = {});
  var B = D.body;
  /* what follows from the page itself, unless its settings say otherwise
     (scripts and styles that an export has inlined from the site carry data-wi-src and do not count) */
  (function () {
    var css = '', js = '';
    $$('style:not([data-wi-src])').forEach(function (e) { css += e.textContent; });
    $$('script:not([src]):not([data-wi-src])').forEach(function (e) { if (!e.type || /javascript|module/.test(e.type)) js += e.textContent; });
    if (CFG.present === undefined && D.getElementById('exitPres') && /body\.present/.test(css + js)) CFG.present = 'own';
    if (CFG.zoom === undefined && /if\s*\(\s*!\s*\(?\s*\w+\.ctrlKey/.test(js)) CFG.zoom = true;
  })();
  var OWN = CFG.present === 'own', PCLS = CFG.cls || 'present';
  var muted = false;

  function $(s, r) { try { return (r || D).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || D).querySelectorAll(s)); } catch (e) { return []; } }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function list(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }
  function shown(e) { return !!e && (e.offsetParent !== null || (e.getClientRects && e.getClientRects().length > 0)); }
  function isOn() { return B.classList.contains(PCLS); }
  /* the zoom an element is drawn with (the size control of the layout zooms the page): lengths measured on the
     screen are divided by it before they are written into a style */
  var zf = W.wiZoom;
  /* side by side or stacked: decided like the page's CSS (media queries see the real window, also when the page is zoomed) */
  function wide(bp) { try { return W.matchMedia('(min-width: ' + bp + 'px)').matches; } catch (e) { return W.innerWidth >= bp; } }
  function isField(t) { return !!(t && t.closest && t.closest('input[type=text], input[type=number], input[type=search], input:not([type]), textarea, select, [contenteditable]')); }
  /* run fn as if the presentation view were off: what is hidden only for the view counts as visible */
  function unhidden(fn) {
    if (!isOn()) return fn();
    muted = true; B.classList.remove(PCLS);
    try { return fn(); } finally { B.classList.add(PCLS); muted = false; }
  }
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }
  function debounce(fn, ms) { var t = null; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

  /* ── the page's own transport buttons ────────────────────────────────── */
  var T = {
    first: ['#sReset', '#resetBtn', '#btnFirst', '#dRestart', '#gRestart', '#replayBtn', '#restartBtn', '#firstBtn', '#first', '#wReset', '#bReset', '#pfReset', '#aReset', '#t1Reset', '#run-reset', '#btnReset'],
    prev:  ['#sBack', '#backBtn', '#btnPrev', '#prevBtn', '#prev', '#wBack', '#bBack', '#pfBack', '#aBack', '#t1Back', '#run-back', '#gBack'],
    next:  ['#sStep', '#stepBtn', '#btnNext', '#nextBtn', '#next', '#wStep', '#bFwd', '#pfFwd', '#aStep', '#t1Step', '#run-step', '#gFwd', '#dStep', '#gStep'],
    play:  ['#sPlay', '#playBtn', '#btnPlay', '#play', '#wPlay', '#bPlay', '#pfPlay', '#aPlay', '#t1Play', '#run-play', '#btn-play', '#gPlay', '#dPlay'],
    last:  ['#sEnd', '#endBtn', '#btnLast', '#lastBtn', '#last'],
    count: ['#stepNo', '#stepSliderVal', '#stepCount', '#stepLabel', '#counter', '.stepno', '.stepcount']
  };
  var KEYS = { first: 'Home', prev: 'ArrowLeft', next: 'ArrowRight', play: ' ', last: 'End' };
  var KEYCODES = { Home: 36, ArrowLeft: 37, ArrowRight: 39, ' ': 32, End: 35 };
  var TC = CFG.transport === false ? null : (CFG.transport || {});
  function cands(a) { return TC && TC[a] === false ? [] : TC && TC[a] ? list(TC[a]) : T[a]; }
  /* buttons without a known id are recognised by what is written on them */
  var GLY = {
    first: /^(\u21BA|\|<|\u23EE\s*first|first|restart|reset)$/i,
    prev:  /^(\u23EE|<|[\u2039\u2190]\s*(back|prev(ious)?)|back|prev(ious)?)$/i,
    next:  /^(\u23ED|>|(next|step)\s*[\u203A\u2192]?)$/i,
    play:  /^([\u25B6\u23F8]|[\u25B6\u23F8]?\s*(play|pause))$/i,
    last:  /^(\u21E5|>\||\u23ED\u23ED|\u23E9|\u23ED\s*last|last|skip to (the )?end)$/i
  };
  function face(b) { return (b.textContent || '').replace(/[\uFE0E\uFE0F]/g, '').replace(/\s+/g, ' ').trim(); }
  function byFace(a, root) { var bs = $$('button', root); for (var i = 0; i < bs.length; i++) if (shown(bs[i]) && GLY[a].test(face(bs[i]))) return bs[i]; return null; }
  function byId(a) {
    var cs = cands(a);
    for (var i = 0; i < cs.length; i++) { var es = $$(cs[i]); for (var j = 0; j < es.length; j++) if (shown(es[j])) return es[j]; }
    return null;
  }
  function pick(a) {
    if (!TC) return null;
    return unhidden(function () {
      var b = byId(a);
      if (b || !GLY[a] || TC.faces === false || (TC[a] && TC[a] !== true)) return b;
      if (a === 'next') return byFace(a, D);
      /* the other buttons are looked for next to the step button only */
      var nx = byId('next') || byFace('next', D), sc = nx && (nx.closest('.transport, .transport-row, .btn-group, .controls, .card, .row, .group, .ctl') || nx.parentNode);
      for (var k = 0; sc && k < 2; k++, sc = sc.parentNode) { b = byFace(a, sc); if (b) return b; }
      return null;
    });
  }
  function act(a) {
    if (!TC) return false;
    var b = pick(a);
    if (b) { if (!b.disabled) b.click(); return true; }
    if (TC.keys !== true || TC[a] === false || !KEYS[a]) return false;
    var k = KEYS[a];
    D.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k === ' ' ? 'Space' : k, keyCode: KEYCODES[k], which: KEYCODES[k], bubbles: true, cancelable: true }));
    return true;
  }

  /* ── address: tokens of the hash, key=value&key&… ────────────────────── */
  function tokens() { return W.location.hash.replace(/^#/, '').split('&').filter(Boolean); }
  function tokKey(t) { var i = t.indexOf('='); return i < 0 ? t : t.slice(0, i); }
  function writeTokens(ts) {
    var was = hookBusy; hookBusy = true;
    try {
      var h = ts.length ? '#' + ts.join('&') : '';
      if (h === W.location.hash || (!h && !W.location.hash)) return;
      W.history.replaceState(W.history.state, '', h || (W.location.pathname + W.location.search));
    } catch (e) { /* file:// */ } finally { hookBusy = was; }
  }
  function tokens0() { var i = URL0.indexOf('#'); return i < 0 ? [] : URL0.slice(i + 1).split('&').filter(Boolean); }
  function wantsPresent() {
    var isP = function (t) { return t === 'present' || t === 'present=1' || t === 'present=true'; };
    if (tokens().some(isP) || tokens0().some(isP)) return true;
    try { var q = new URLSearchParams(W.location.search).get('present'); return q !== null && q !== '0' && q !== 'false'; } catch (e) { return false; }
  }
  /* pages that rewrite the whole fragment on every change would drop our tokens: put them back */
  var hookBusy = false;
  function reassert() {
    if (hookBusy) return; hookBusy = true;
    try {
      if (!OWN && isOn() && !tokens().some(function (t) { return tokKey(t) === 'present'; })) writeTokens(tokens().concat(['present']));
      if (U && uReady) saveSoon();
      lySave();
    } finally { hookBusy = false; }
  }
  var saveSoon = function () {};
  ['replaceState', 'pushState'].forEach(function (m) {
    try {
      var orig = W.history[m];
      W.history[m] = function () { var r = orig.apply(this, arguments); if (!hookBusy) reassert(); return r; };
    } catch (e) {}
  });
  function syncPresentToken() {
    if (OWN) return;
    var ts = tokens().filter(function (t) { return tokKey(t) !== 'present'; });
    if (isOn()) ts.push('present');
    writeTokens(ts);
  }

  /* ── presentation view ───────────────────────────────────────────────── */
  var AUTO_HIDE = ['.wi-topbar', 'p.subtitle', '.subtitle', 'p.lede', 'p.intro', '.intro', '.mobile-note', 'details.editor', 'details.about',
                   'footer', '.footer', '.footnote', '.page-footer', '.opnote', '.hovhint', '.keyhint'];
  function hideForPresent(own) {            /* own: a page with its own presentation view; only its inputs are looked for */
    var keep = list(CFG.keep).reduce(function (a, s) { return a.concat($$(s)); }, []);
    function mark(e) {
      if (!e || e.classList.contains('only-p')) return;
      for (var i = 0; i < keep.length; i++) if (e === keep[i] || e.contains(keep[i])) return;
      e.classList.add('hide-p');
    }
    var stat = $$('.hide-p');              /* hidden by the page's own markup (before anything is marked here) */
    function markIn(e, c) {                /* shown in the presentation view; a panel of the view layout: "input" */
      if (!e || e.classList.contains('only-p')) return;
      e.classList.remove('hide-p'); e.classList.add('wik-inputs'); e._wikGroup = c;
    }
    var IN = 'select, textarea, input[type=text], input[type=number], input[type=search], input:not([type])';
    if (CFG.auto !== false || own) {
      if (!own) AUTO_HIDE.forEach(function (s) { $$(s).forEach(mark); });
      /* control panels: everything that is not part of the transport */
      var tr = [];
      ['first', 'prev', 'next', 'play', 'last', 'count'].forEach(function (a) { cands(a).forEach(function (s) { tr = tr.concat($$(s)); }); });
      tr = tr.concat($$('.transport, .progress, .phasebar, input.scrub, #scrubber, #stepSlider, .wik-scrub'));
      if (CFG.bar && CFG.bar.scrub) tr = tr.concat($$(CFG.bar.scrub));
      var has = function (e) { for (var i = 0; i < tr.length; i++) if (e === tr[i] || e.contains(tr[i])) return true; return false; };
      /* The part with the inputs (the examples to choose from, the text fields, their buttons) stays in the
         presentation view: another example is often wanted in class. It is a panel of the view layout, named
         "input", and can be hidden there (&hide=input). Controls without any input go as before. */
      var hasIn = function (k) { return k.matches(IN) || !!k.querySelector(IN); };
      /* what only holds the button into the presentation view stays hidden in it */
      var pres = function (k) { return (k.matches('.wik-presslot') || !!k.querySelector('#presBtn, #presentBtn, .wik-presbtn')) && !hasIn(k); };
      if (!CFG.keepControls) $$(CFG.controls || '.controls').forEach(function (c) {
        var whole = !has(c), parts = whole ? [c] : [].slice.call(c.children).filter(function (k) { return !has(k); });
        var input = lyEnabled() && !(LYC && LYC.input === false) && parts.some(hasIn);
        /* a row that the page's markup hides together with its transport: the row comes back, its transport stays hidden */
        if (input && !whole && stat.indexOf(c) >= 0) {
          c.classList.remove('hide-p');
          [].slice.call(c.children).forEach(function (k) { if (has(k) && !k.classList.contains('only-p')) k.classList.add('hide-p'); });
        }
        parts.forEach(function (k) {
          if (!input || pres(k)) { if (!own) mark(k); return; }
          /* the page's own markup may hide single controls of the row: the row is shown complete */
          $$('.hide-p', k).forEach(function (h) { if (stat.indexOf(h) >= 0 && !pres(h) && !h.classList.contains('only-p')) h.classList.remove('hide-p'); });
          markIn(k, c);
        });
      });
    }
    if (!own) list(CFG.hide).forEach(function (s) { $$(s).forEach(function (e) { if (!e.classList.contains('only-p')) { e.classList.add('hide-p'); e.classList.remove('wik-inputs'); } }); });
  }
  function addPresButton() {
    if ($('#presBtn') || CFG.present === false) return;     /* "present": false -- a page without the view */
    var slot = D.createElement('span'); slot.className = 'ctl hide-p wik-presslot';
    var b = D.createElement('button'); b.id = 'presBtn'; b.type = 'button'; b.className = 'wik-presbtn';
    b.title = 'A clutter-free view for the lecture, with mouse and touch controls (Esc to leave)';
    b.textContent = 'Presentation view';
    slot.appendChild(b);
    var host = CFG.presBtnIn ? $(CFG.presBtnIn) : null;
    if (!host) host = $('.titlebar');
    if (!host) {
      var h1 = $(CFG.title || 'h1');
      if (h1 && h1.parentNode) {
        var cs = getComputedStyle(h1);
        host = D.createElement('div'); host.className = 'wik-titlebar';
        host.style.marginTop = cs.marginTop; host.style.marginBottom = cs.marginBottom;
        if (cs.textAlign === 'center') { host.style.justifyContent = 'center'; slot.style.marginLeft = '0'; }
        h1.parentNode.insertBefore(host, h1); host.appendChild(h1);
      }
    }
    if (host) host.appendChild(slot);
    else { slot.style.cssText = 'position:absolute;top:8px;right:12px'; B.appendChild(slot); }
    b.addEventListener('click', function () { setPresent(true); });
  }
  function setPresent(on) {
    if (!on) sizePending = false;
    if (CFG.present === false && on) return;
    if (OWN) {
      if (on === isOn()) return;
      var b = on ? $(CFG.enter || '#presBtn, #presentBtn') : $(CFG.leave || '#exitPres');
      if (b) b.click(); else { B.classList.toggle(PCLS, on); }
      return;
    }
    B.classList.toggle(PCLS, on);
    if (CFG.alsoClass) B.classList.toggle(CFG.alsoClass, on);
    syncPresentToken();
    kraf(function () { try { W.dispatchEvent(new Event('resize')); } catch (e) {} });
  }

  /* ── size: the page's own zoom, remembered per page ────────────────────
     Only for pages inside the shared layout (main.wi-anim). In the presentation view the page is scaled so
     that it fills the window (fit, in the settings or the front matter: the window width in px at which the page is shown at 100 %, default
     1300; false: no scaling); A− / A+ change the size, in the normal view (buttons with data-wik-size in the
     frame) and on the remote. The two views remember their size separately, per page, on this device. */
  var STAGE = $('main.wi-anim'), FRAME = $('#wi-frame'), SIZES = [0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6, 1.8, 2, 2.25, 2.5, 3];
  function sizeKey(p) { return 'wik.size.' + (p ? 'p' : 'n') + ':' + W.location.pathname; }
  function sizeStored(p) { try { var v = parseFloat(W.localStorage.getItem(sizeKey(p))); return isFinite(v) && v >= 0.5 && v <= 4 ? v : null; } catch (e) { return null; } }
  function sizeFit() {
    /* the settings first, else the front matter (data-wi-fit, which the early size code above reads too) */
    var a = D.documentElement.getAttribute('data-wi-fit'), f = CFG.fit !== undefined ? CFG.fit : a;
    var w = f === false || f === 'false' ? 0 : (+f || 1300);
    return w ? clamp(Math.floor(screenWidth(D.documentElement.clientWidth) / w * 20) / 20, 1, 2.5) : 1;
  }
  function sizeFor(p) { var v = sizeStored(p); return v != null ? v : (p ? sizeFit() : 1); }
  /* #present in the address: the presentation view comes a moment after the start, and until then the page keeps
     its presentation size (a page that draws itself in between would otherwise draw at 100 %) */
  var sizePending = false;
  function sizeNow() { return sizeFor(isOn() || sizePending); }
  function sizeZoom(z) {                  /* the body, and the remote and the toast back to their own size */
    WZ = z; B.style.zoom = z === 1 ? '' : String(z);
    var z0 = D.getElementById('wik-zoom0'); if (z0) z0.remove();
    D.documentElement.style.setProperty('--wi-size', String(z));
    [R, toastEl, lyTray].forEach(function (e) { if (e) e.style.zoom = z === 1 ? '' : String(1 / z); });
  }
  function sizeApply() {
    if (!STAGE) return;
    var z = sizeNow();
    if (Math.abs(z - WZ) < 0.001) return;
    sizeZoom(z);
    $$('[data-wik-size-now]').forEach(function (e) { e.textContent = Math.round(z * 100) + ' %'; });
    try { W.dispatchEvent(new Event('resize')); } catch (e) {}
    if (typeof stRestart === 'function') { stSig = null; stRestart(200); }
  }
  function sizeSet(v) {                    /* null: back to the default of the view */
    if (!STAGE) return;
    try { if (v == null) W.localStorage.removeItem(sizeKey(isOn())); else W.localStorage.setItem(sizeKey(isOn()), String(v)); } catch (e) {}
    sizeApply(); toast('Size ' + Math.round(sizeNow() * 100) + ' %' + (v == null ? (isOn() ? ' (fits the window)' : '') : ' · remembered for this page'));
  }
  function sizeStep(d) {
    var z = sizeNow(), i;
    if (d > 0) { for (i = 0; i < SIZES.length && SIZES[i] <= z + 0.001; i++); sizeSet(SIZES[Math.min(i, SIZES.length - 1)]); }
    else { for (i = SIZES.length - 1; i >= 0 && SIZES[i] >= z - 0.001; i--); sizeSet(SIZES[Math.max(i, 0)]); }
  }
  if (STAGE) {
    (function () {                         /* a remembered size is there from the first picture on */
      sizePending = wantsPresent() && !isOn();
      if (sizePending) setTimeout(function () { if (sizePending) { sizePending = false; sizeApply(); } }, 4000);
      var z0 = sizeNow();
      if (z0 !== 1 || WZ !== 1) sizeZoom(z0);
      if (z0 !== 1) {
        /* the page has laid itself out before it was zoomed: let it fit its bars and drawings again */
        var again = function () { try { W.dispatchEvent(new Event('resize')); } catch (e) {} };
        var soon = function () { setTimeout(again, 60); setTimeout(again, 700); };
        if (D.readyState === 'complete') soon(); else W.addEventListener('load', soon);
      }
      $$('[data-wik-size-now]').forEach(function (e) { e.textContent = Math.round(z0 * 100) + ' %'; });
    })();
    D.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-wik-size]'); if (!b) return;
      var a = b.getAttribute('data-wik-size'); if (a === '+') sizeStep(1); else if (a === '-') sizeStep(-1); else sizeSet(null);
    });
    W.addEventListener('resize', function () { if (isOn() && sizeStored(true) == null) sizeApply(); });
  }

  /* ── the remote ──────────────────────────────────────────────────────── */
  var R = null, RB = {}, lock = false, toastEl = null, toastT = null, syncT = null;
  var GLYPH = { first: '↺', prev: '⏮︎', next: '⏭︎', play: '▶︎', pause: '⏸︎', last: '⇥', leave: '✕' };
  function toast(msg) {
    if (!toastEl) { toastEl = D.createElement('div'); toastEl.className = 'wik-toast'; toastEl.setAttribute('role', 'status'); B.appendChild(toastEl); if (WZ !== 1) toastEl.style.zoom = String(1 / WZ); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ── speed of playing, from the remote ─────────────────────────────────────────────────────────────────
     The page's own slider for the delay (or the speed) is moved one notch. It is found by its label: a range
     input next to "delay", "speed", "ms", "steps/s" …, not the step slider. "Delay … ms": larger is slower;
     "speed", "steps/s": larger is faster. A slider with few positions (1..10) moves by one; one from min > 0 over a
     wide range by a factor (fine steps at the fast end); else by an eighth of its range. Settings: speed: false (no buttons), speed: "selector". */
  var SP_NOT = 'input.wik-scrub, input.wik-scrub-src, #scrubber, #stepSlider, #slider, input.scrub, #scrub, #step-slider, #run-scrub';
  /* the words around a slider, nearest first: its own label, then its parent, the parent's parent, then its id and class */
  function spLevels(e) {
    var own = ((e.id && $('label[for="' + e.id + '"]') || {}).textContent || '') + ' ' + (e.title || '') + ' ' + (e.getAttribute('aria-label') || '');
    var lv = [own];
    for (var x = e.parentElement, k = 0; x && k < 2; x = x.parentElement, k++) {
      var t = ''; [].forEach.call(x.childNodes, function (n) { if (n === e) return; if (n.nodeType === 3 || (n.nodeType === 1 && !n.querySelector('input, select, button, svg'))) t += ' ' + n.textContent; });
      lv.push(t);
    }
    lv.push(e.id + ' ' + (typeof e.className === 'string' ? e.className : ''));       /* names last: "speed" is often the id of a delay */
    return lv.map(function (t) { return t.replace(/\s+/g, ' '); });
  }
  function spLabel(e) { return spLevels(e).join(' '); }
  function spFind() {
    if (CFG.speed === false) return null;
    return unhidden(function () {
      var l;
      if (typeof CFG.speed === 'string') l = $$(CFG.speed);
      else {
        var bars = list(CFG.bar).map(function (o) { return o && o.scrub; }).filter(Boolean);
        l = $$('main input[type=range], input[type=range]').filter(function (e) {
          if (e.closest('.wik-remote') || e.matches(SP_NOT) || bars.some(function (b) { try { return e.matches(b); } catch (x) { return false; } })) return false;
          if (/scrub|step|zoom|seek/i.test(e.id + ' ' + (typeof e.className === 'string' ? e.className : ''))) return false;
          return /delay|speed|tempo|\bms\b|\d\s*ms|steps?\s*\/\s*s|per second|fps|pace/i.test(spLabel(e));
        });
      }
      l = l.filter(function (e, i, a) { return a.indexOf(e) === i; });
      return l.filter(function (e) { return e.offsetParent !== null && !e.disabled; })[0] || null;      /* the one of the tab on the screen */
    });
  }
  /* larger value = slower? The nearest words decide: a time ("420ms") or "delay" says slower, and wins over the word
     "speed" (many delay sliders are called speed); "speed", "×", "steps/s" alone say faster. A slider drawn right to
     left (direction: rtl) is turned round. */
  function spSlower(e) {
    var lv = spLevels(e), r = false;
    lv = [lv[0] + ' ' + lv[1]].concat(lv.slice(2));            /* its own label and its row count as one: "speed" + "520ms" */
    for (var i = 0; i < lv.length; i++) {
      if (/delay|\bms\b|\d\s*ms\b/i.test(lv[i])) { r = true; break; }
      if (/speed|tempo|fps|steps?\s*\/\s*s|per second|\d\s*×/i.test(lv[i])) { r = false; break; }
    }
    try { if (W.getComputedStyle(e).direction === 'rtl') r = !r; } catch (x) {}
    return r;
  }
  function spMove(faster) {
    var e = spFind(); if (!e) return;
    var lo = parseFloat(e.min), hi = parseFloat(e.max), st = parseFloat(e.step), v = parseFloat(e.value);
    if (!isFinite(lo)) lo = 0; if (!isFinite(hi)) hi = 100; if (!isFinite(v)) v = (lo + hi) / 2;
    var up = faster !== spSlower(e), n;
    var stp = isFinite(st) && st > 0 ? st : 1;
    if ((hi - lo) / stp <= 12) n = v + (up ? 1 : -1) * stp;                       /* a few positions (1..10): one at a time */
    else if (lo > 0 && hi / lo >= 4) n = up ? v * 1.35 : v / 1.35; else n = v + (up ? 1 : -1) * (hi - lo) / 8;
    if (isFinite(st) && st > 0) n = lo + Math.round((n - lo) / st) * st;
    if (n === v) n = v + (up ? 1 : -1) * (isFinite(st) && st > 0 ? st : (hi - lo) / 100);
    n = Math.min(hi, Math.max(lo, n));
    if (n === v) { toast(faster ? 'As fast as it goes' : 'As slow as it goes'); return; }
    e.value = String(n);
    e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
    /* what the page shows next to its slider ("Delay 340ms", "52 steps/s") */
    var out = '', box = e.parentElement;
    for (var k = 0; box && k < 2 && !out; k++, box = box.parentElement) {
      var txt = unhidden(function () { return [].map.call(box.querySelectorAll('output, span, b, small, .val, .value'), function (x) { return x.childElementCount ? '' : x.textContent; }).join(' '); });
      var m = /(\d[\d.,]*\s*(ms|s\b|steps?\s*\/\s*s|\/s|×|x\b|fps))/i.exec(txt || ''); if (m) out = m[1].replace(/\s+/g, ' ');
    }
    toast((faster ? 'Faster' : 'Slower') + (out ? ' · ' + (spSlower(e) ? 'delay ' : '') + out : ''));
    sync();
  }
  function mkBtn(a, label, title, cls) {
    var b = D.createElement('button'); b.type = 'button'; b.dataset.a = a; b.innerHTML = label; b.title = title;
    b.setAttribute('aria-label', title.replace(/\s*\(.*$/, '')); if (cls) b.className = cls;
    RB[a] = b; return b;
  }
  function buildRemote() {
    if (R) return;
    R = D.createElement('div'); R.className = 'wik-remote only-p'; R.id = 'wikRemote';
    R.setAttribute('role', 'toolbar'); R.setAttribute('aria-label', 'Presentation remote');
    var grip = D.createElement('span'); grip.className = 'wik-grip'; grip.textContent = '⋮⋮';
    grip.title = 'Drag to move the remote (double-click: back to the corner)';
    R.appendChild(grip);
    if (TC) {
      R.appendChild(mkBtn('first', GLYPH.first, 'Back to the first step (Home)'));
      R.appendChild(mkBtn('prev', GLYPH.prev, 'One step back (←) · anywhere on this strip: right click, or wheel up'));
      R.appendChild(mkBtn('next', GLYPH.next + '<small>step</small>', 'One step forward (→) · anywhere on this strip: wheel down; right click steps back', 'wik-pad'));
      R.appendChild(mkBtn('play', GLYPH.play, 'Play / pause (Space)'));
      R.appendChild(mkBtn('last', GLYPH.last, 'To the last step (End)'));
      var c = D.createElement('span'); c.className = 'wik-count'; c.id = 'wikCount'; R.appendChild(c);
      if (CFG.speed !== false) {
        var sp = D.createElement('span'); sp.className = 'wik-speed'; sp.title = 'Speed of playing (the page\'s own delay slider)';
        sp.appendChild(mkBtn('slower', '−', 'Slower: longer delay between the steps when playing'));
        var sl = D.createElement('span'); sl.className = 'lab'; sl.textContent = 'speed'; sp.appendChild(sl);
        sp.appendChild(mkBtn('faster', '+', 'Faster: shorter delay between the steps when playing'));
        R.appendChild(sp); RB.speed = sp; sp.style.display = 'none';
      }
    }
    if (CFG.zoom) {
      if (TC) { var s1 = D.createElement('span'); s1.className = 'wik-sep'; R.appendChild(s1); }
      R.appendChild(mkBtn('zoom', '⌕ wheel zooms', 'Wheel zooms the drawing under the pointer and the window stays put · click again to scroll the window as usual', 'wik-txt'));
      RB.zoom.setAttribute('aria-pressed', 'false');
    }
    if (lyEnabled()) {
      var s4 = D.createElement('span'); s4.className = 'wik-sep'; R.appendChild(s4);
      R.appendChild(mkBtn('layout', '▦<span class="tx">&nbsp;layout</span>', 'Layout: hide panels or give them a row of their own · the view is kept in the address', 'wik-txt'));
      RB.layout.setAttribute('aria-pressed', 'false'); RB.layout.style.display = lyCount > 1 ? '' : 'none'; s4.style.display = RB.layout.style.display; RB.layout._sep = s4;
    }
    if (STAGE) {
      var s3 = D.createElement('span'); s3.className = 'wik-sep'; R.appendChild(s3);
      R.appendChild(mkBtn('smaller', 'A−', 'Smaller · the size is remembered for this page', 'wik-size'));
      R.appendChild(mkBtn('larger', 'A+', 'Larger · the size is remembered for this page (double click on either: fit the window again)', 'wik-size'));
    }
    var s2 = D.createElement('span'); s2.className = 'wik-sep'; R.appendChild(s2);
    R.appendChild(mkBtn('leave', GLYPH.leave, 'Leave the presentation view (Esc)'));
    B.appendChild(R); if (WZ !== 1) R.style.zoom = String(1 / WZ);
    R.addEventListener('dblclick', function (e) { var b = e.target.closest && e.target.closest('button.wik-size'); if (b) sizeSet(null); });

    ['pointerdown', 'mousedown', 'mouseup', 'dblclick', 'touchstart', 'keydown'].forEach(function (t) { R.addEventListener(t, function (e) { e.stopPropagation(); }); });
    R.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
      var a = b.dataset.a;
      if (a === 'leave') setPresent(false);
      else if (a === 'zoom') setLock(!lock);
      else if (a === 'layout') lyEdit(!lyMode);
      else if (a === 'slower' || a === 'faster') spMove(a === 'faster');
      else if (a === 'smaller' || a === 'larger') sizeStep(a === 'larger' ? 1 : -1);
      else act(a);
      setTimeout(sync, 30);
    });
    /* right click anywhere on the strip: one step back */
    R.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); if (TC) { act('prev'); setTimeout(sync, 30); } });
    /* wheel anywhere on the strip: step back and forth, one step per notch */
    var acc = 0, lastStep = 0;
    R.addEventListener('wheel', function (e) {
      e.preventDefault(); e.stopPropagation(); if (!TC) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
      if ((dy > 0) !== (acc > 0)) acc = 0;
      acc += dy;
      var now = Date.now();
      if (Math.abs(acc) >= 30 && now - lastStep > 70) { act(acc > 0 ? 'next' : 'prev'); acc = 0; lastStep = now; setTimeout(sync, 30); }
    }, { passive: false });
    /* drag by the grip; the place is remembered for the session */
    var drag = null;
    function place(r, b) {
      var w = R.offsetWidth || 260, h = R.offsetHeight || 42;
      R.style.right = clamp(r, 4, Math.max(4, W.innerWidth - w - 4)) + 'px';
      R.style.bottom = clamp(b, 4, Math.max(4, W.innerHeight - h - 4)) + 'px';
    }
    grip.addEventListener('pointerdown', function (e) {
      var rc = R.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, r: W.innerWidth - rc.right, b: W.innerHeight - rc.bottom };
      grip.setPointerCapture(e.pointerId); R.classList.add('drag'); e.preventDefault();
    });
    grip.addEventListener('pointermove', function (e) { if (drag) place(drag.r - (e.clientX - drag.x), drag.b - (e.clientY - drag.y)); });
    function endDrag() {
      if (!drag) return; drag = null; R.classList.remove('drag');
      try { W.sessionStorage.setItem('wik-remote', JSON.stringify([parseFloat(R.style.right), parseFloat(R.style.bottom)])); } catch (e) {}
    }
    grip.addEventListener('pointerup', endDrag); grip.addEventListener('pointercancel', endDrag);
    grip.addEventListener('dblclick', function () { R.style.right = ''; R.style.bottom = ''; try { W.sessionStorage.removeItem('wik-remote'); } catch (e) {} });
    try { var p = JSON.parse(W.sessionStorage.getItem('wik-remote') || 'null'); if (p && isFinite(p[0]) && isFinite(p[1])) place(p[0], p[1]); } catch (e) {}
    W.addEventListener('resize', function () { if (R.style.right) place(parseFloat(R.style.right), parseFloat(R.style.bottom)); });
  }
  function sync() {
    if (!R || !isOn()) return;
    if (RB.layout) { RB.layout.style.display = lyCount > 1 ? '' : 'none'; RB.layout._sep.style.display = RB.layout.style.display; }
    if (TC) {
      var src = {};
      ['first', 'prev', 'next', 'play', 'last'].forEach(function (a) { src[a] = pick(a); });
      var keys = TC.keys === true;
      var any = keys || src.next || src.prev || src.play;
      ['first', 'prev', 'next', 'play', 'last'].forEach(function (a) { RB[a].style.display = any ? '' : 'none'; });
      if (R.querySelector('.wik-sep')) R.querySelector('.wik-sep').style.display = any || !CFG.zoom ? '' : 'none';
      RB.first.style.display = any && (src.first || keys) ? '' : 'none';
      RB.first.disabled = src.first ? !!src.first.disabled : !keys;
      RB.prev.disabled = src.prev ? !!src.prev.disabled : !keys;
      RB.next.disabled = src.next ? !!src.next.disabled : !keys;
      RB.play.style.display = any && (src.play || (keys && TC.play !== false && TC.playKey)) ? '' : 'none';
      if (RB.speed) {
        var spE = spFind(); RB.speed.style.display = spE && RB.play && RB.play.style.display !== 'none' ? '' : 'none';
        if (spE) {
          var lo = parseFloat(spE.min) || 0, hi = parseFloat(spE.max), v = parseFloat(spE.value), up = !spSlower(spE);
          if (!isFinite(hi)) hi = 100;
          RB.faster.disabled = up ? v >= hi : v <= lo; RB.slower.disabled = up ? v <= lo : v >= hi;
        }
      }
      RB.last.style.display = any && src.last ? '' : 'none';
      if (src.last) RB.last.disabled = !!src.last.disabled;
      if (src.play) {
        var s = (src.play.getAttribute('aria-label') || '') + ' ' + (src.play.textContent || '') + ' ' + (src.play.className || '');
        var playing = /pause|⏸|❚❚|\bII\b|playing|stop\b/i.test(s) && !/^\s*play\s*\/\s*pause/i.test(src.play.getAttribute('aria-label') || '');
        RB.play.innerHTML = playing ? GLYPH.pause : GLYPH.play;
        RB.play.disabled = !!src.play.disabled;
      }
      var c = pick('count'), ce = $('#wikCount');
      if (ce) { var tx = c ? (c.textContent || '').replace(/\s+/g, ' ').replace(/^step\s*/i, '').trim() : ''; ce.textContent = tx.length <= 14 ? tx : ''; ce.style.display = tx && tx.length <= 14 ? '' : 'none'; }
    }
  }
  var lastOn = null;
  function onPresentChange() {
    if (muted) return;
    var on = isOn();
    if (on === lastOn) return;        /* our own peeking in unhidden() also lands here */
    lastOn = on;
    if (on) { buildRemote(); sync(); clearInterval(syncT); syncT = setInterval(sync, 300); }
    else { clearInterval(syncT); if (lock) setLock(false, true); }
    if (on) sizePending = false;
    D.documentElement.toggleAttribute('data-wi-present', on);      /* the frame of the layout hides with this */
    if (FRAME) FRAME.toggleAttribute('data-bare', on);
    sizeApply();
    if (typeof stRestart === 'function') { stSig = null; stRestart(200); }
    lyPresent(on);
  }

  /* ── wheel zooms: lock the window scroll, pass the wheel on as Ctrl+wheel ── */
  var synthetic = typeof WeakSet === 'function' ? new WeakSet() : null;
  function setLock(on, quiet) {
    lock = !!on; B.classList.toggle('wik-wheelzoom', lock);
    if (R) R.classList.toggle('lock', lock);
    if (RB.zoom) { RB.zoom.classList.toggle('wik-on', lock); RB.zoom.setAttribute('aria-pressed', String(lock)); }
    if (!quiet) toast(lock ? 'Wheel zooms the drawing under the pointer; the window stays put. Click “wheel zooms” again to scroll.' : 'Wheel scrolls the window again.');
  }
  if (CFG.zoom && synthetic) {
    W.addEventListener('wheel', function (e) {
      if (!lock || synthetic.has(e) || !isOn()) return;
      if (R && R.contains(e.target)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.ctrlKey || e.metaKey) { /* a pinch or a real Ctrl+wheel: hand it on unchanged */ }
      var ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, composed: true, view: W, deltaX: e.deltaX, deltaY: e.deltaY, deltaZ: e.deltaZ,
        deltaMode: e.deltaMode, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, ctrlKey: true,
        shiftKey: e.shiftKey, altKey: e.altKey, metaKey: false, buttons: e.buttons });
      synthetic.add(ev);
      (e.target || D).dispatchEvent(ev);
    }, { passive: false, capture: true });
  }

  /* ── address pins for tabs and inputs (pages without their own) ─────────── */
  var U = CFG.url || null, uDefaults = null, uReady = false;
  function slug(s) { return String(s).toLowerCase().replace(/[→←]/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28); }
  /* short names for the buttons of a group: their one data-* value, else their id without the prefix the ids share, else their text */
  function groupToks(bs) {
    var ids = bs.map(function (b) { return b.id || ''; }), pre = '', suf = '';
    if (bs.length > 1 && ids.every(Boolean)) {
      pre = ids[0]; suf = ids[0];
      ids.forEach(function (x) { while (pre && x.indexOf(pre) !== 0) pre = pre.slice(0, -1); });
      ids.forEach(function (x) { while (suf && x.slice(-suf.length) !== suf) suf = suf.slice(1); });
      /* only whole words are cut off: "tab" + "ExpBtn", "mode-" + "enc", never "mode-en" + "c" */
      while (pre && !/[-_]$/.test(pre) && !ids.every(function (x) { return /[A-Z0-9]/.test(x.charAt(pre.length)); })) pre = pre.slice(0, -1);
      while (suf && !/^([A-Z][a-z0-9]*)+$/.test(suf) && !/^[-_]/.test(suf)) suf = suf.slice(1);
      if (ids.some(function (x) { return x.length <= pre.length + suf.length; })) { suf = ''; if (ids.some(function (x) { return x.length === pre.length; })) pre = ''; }
    }
    var seen = {};
    return bs.map(function (b, i) {
      var d = b.dataset || {}, ks = Object.keys(d).filter(function (k) { return k.indexOf('wik') !== 0 || k === 'wik'; });
      var t = d.wik || (ks.length === 1 ? d[ks[0]] : (d.tab || d.view || d.mode || d.v || d.val || d.value || d.k || d.key || d.algo || d.id || ''));
      if (!t && b.id) t = b.id.slice(pre.length, b.id.length - suf.length) || b.id;
      if (!t) t = b.getAttribute('value') || slug(b.textContent) || String(i);
      t = String(t).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || String(i);
      if (seen[t]) t = t + '~' + i; seen[t] = 1;
      return t;
    });
  }
  function btnActive(b, on) {
    if (on) return b.classList.contains(on);
    return /(^|\s)(on|active|sel|selected|current|cur|primary-on)(\s|$)/.test(b.className) || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true';
  }
  function fieldEl(f) { var es = $$(f.sel); return es.length ? es[0] : null; }
  /* a short, readable name for an option of a select: its value if that is simple, else its text up to the first bracket */
  function optTok(o) {
    var v = String(o.value);
    if (/^[\w.\/-]{1,40}$/.test(v)) return v;
    var t = slug(String(o.textContent || v).split(/\s{2,}|\s*[(\u2014\u2013\[]/)[0]);
    return t || slug(v) || '';
  }
  function selToks(e) {
    var seen = {}, out = [];
    [].forEach.call(e.options, function (o, i) { var t = optTok(o) || String(i); if (seen[t]) t = t + '~' + i; seen[t] = 1; out.push(t); });
    return out;
  }
  function readField(f) {
    if (f.group) {
      var bs = $$(f.sel), tk = groupToks(bs), i;
      for (i = 0; i < bs.length; i++) if (btnActive(bs[i], f.on)) return tk[i];
      return null;
    }
    var e = fieldEl(f); if (!e) return null;
    if (e.type === 'checkbox') return e.checked ? '1' : '0';
    if (e.tagName === 'SELECT') return e.selectedIndex < 0 ? null : selToks(e)[e.selectedIndex];
    return String(e.value);
  }
  function readAll() { var o = {}; U.fields.forEach(function (f) { o[f.k] = readField(f); }); return o; }
  function saveUrl() {
    if (!U || !uReady) return;
    var cur = readAll(), own = {}; U.fields.forEach(function (f) { own[f.k] = 1; });
    var ts = tokens().filter(function (t) { return !own[tokKey(t)] && tokKey(t) !== 'present'; });
    U.fields.forEach(function (f) {
      var v = cur[f.k];
      if (v == null || v === uDefaults[f.k]) return;
      if (f.dependsOn && cur[f.dependsOn] !== uDefaults[f.dependsOn] && !f.always) { /* still written: a preset plus an edited text is a valid pin */ }
      ts.push(f.k + '=' + encodeURIComponent(v).replace(/%20/g, '+').replace(/%2C/gi, ',').replace(/%2F/gi, '/').replace(/%3A/gi, ':'));
    });
    if (!OWN && isOn()) ts.push('present');
    else if (OWN) tokens().forEach(function (t) { if (tokKey(t) === 'present') ts.push(t); });
    writeTokens(ts);
  }
  function applyUrl(done) {
    var want = {}, any = false;
    tokens0().concat(tokens()).forEach(function (t) { var i = t.indexOf('='); if (i > 0) { try { want[t.slice(0, i)] = decodeURIComponent(t.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { want[t.slice(0, i)] = t.slice(i + 1); } } });
    var fs = U.fields.filter(function (f) { return want[f.k] !== undefined; });
    if (!fs.length) return done();
    var needApply = false, i = 0, tries = 0;
    (function next() {
      if (i >= fs.length) {
        if (needApply && U.apply) list(U.apply).forEach(function (s) { var b = unhidden(function () { return $$(s).filter(shown)[0]; }) || $(s); if (b) b.click(); });
        return setTimeout(done, U.wait || 60);
      }
      var f = fs[i], v = want[f.k], ok = true, changed = false;
      try {
        if (f.group) {
          var bs = $$(f.sel), tk = groupToks(bs), hit = null, lv = String(v).toLowerCase();
          bs.forEach(function (b, j) { if (!hit && tk[j] === lv) hit = b; });
          if (!hit) ok = false; else if (!btnActive(hit, f.on)) { hit.click(); changed = true; }
        } else {
          var e = fieldEl(f);
          if (!e) ok = false;
          else if (e.type === 'checkbox') { if (e.checked !== (v === '1' || v === 'true')) { e.click(); changed = true; } }
          else if (e.tagName === 'SELECT') {
            var toks = selToks(e), idx = toks.indexOf(v);
            if (idx < 0) idx = [].map.call(e.options, function (o) { return o.value; }).indexOf(v);
            if (idx < 0 && /^\d+$/.test(v) && +v < e.options.length && f.byIndex) idx = +v;
            if (idx < 0) ok = false; else if (e.selectedIndex !== idx) { e.selectedIndex = idx; fire(e, 'input'); fire(e, 'change'); changed = true; }
          } else if (String(e.value) !== v) {
            e.value = v; fire(e, 'input'); fire(e, 'change'); changed = true;
            if (f.enter) e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
            if (f.apply !== false && e.type !== 'range') needApply = true;
          }
        }
      } catch (err) { ok = true; }
      if (!ok && tries++ < 40) return setTimeout(next, 100);     /* options still loading */
      tries = 0; i++;
      setTimeout(next, changed ? (f.wait || U.step || 40) : 0);
    })();
  }
  function initUrl() {
    if (!U || !U.fields || !U.fields.length) { uReady = true; return; }
    /* a visitor may change an input before the pins are ready (MathJax can keep the page busy for a moment after
       loading): the state at load time is then the default, so that the change still goes into the address */
    var early = null, touched = false;
    var touch = function (e) { if (!uReady && e.target && e.target.closest && U.fields.some(function (f) { try { return e.target.closest(f.sel); } catch (x) { return false; } })) touched = true; };
    ['change', 'input', 'click'].forEach(function (t) { D.addEventListener(t, touch, true); });
    var snap = function () { try { early = readAll(); } catch (e) { early = null; } };
    if (D.readyState === 'complete') snap(); else W.addEventListener('load', snap);
    var start = function () {
      uDefaults = U.defaults || readAll();
      if (!U.defaults && touched && early) for (var k in early) if (early[k] != null) uDefaults[k] = early[k];
      ['change', 'input', 'click'].forEach(function (t) { D.removeEventListener(t, touch, true); });
      applyUrl(function () {
        uReady = true;
        if (typeof stRestart === 'function') { stSig = null; stRestart(400); }      /* the pinned example is on the page now */
        /* the kit's own measuring run moves the step slider: those events are not a visitor's changes and must not keep
           postponing the save */
        var save0 = debounce(saveUrl, 220), save = function () { if (!stBusy) save0(); }; saveSoon = debounce(saveUrl, 260);
        D.addEventListener('change', save, true); D.addEventListener('input', save, true); D.addEventListener('click', save, true);
        D.addEventListener('keyup', function (e) { if (e.key === 'Enter') save(); }, true);
        saveUrl();
      });
    };
    var wait = U.delay == null ? 120 : U.delay;
    if (D.readyState === 'complete') setTimeout(start, wait); else W.addEventListener('load', function () { setTimeout(start, wait); });
  }

  /* ── the house progress bar over an older transport ─────────────────────── */
  var PH_MIN = 30, SCALE = 100000, ctx2d = null;
  function textW(s, font) { if (!ctx2d) ctx2d = D.createElement('canvas').getContext('2d'); ctx2d.font = font; return ctx2d.measureText(s).width; }
  function initBar(o) {
    var src = $(o.scrub); if (!src) return null;
    var bar = o.bar ? $(o.bar) : null, own = false;
    var proxy = D.createElement('input'); proxy.type = 'range'; proxy.className = 'wik-scrub scrub'; proxy.min = '0'; proxy.max = String(SCALE); proxy.value = '0';
    proxy.setAttribute('aria-label', src.getAttribute('aria-label') || 'Step');
    proxy.id = 'wikScrub' + (o.id || '');
    /* the new slider takes the old one's place in its row */
    var scs = getComputedStyle(src), pcs = src.parentNode.nodeType === 1 ? getComputedStyle(src.parentNode) : null;
    if (pcs && /flex/.test(pcs.display) && !/column/.test(pcs.flexDirection)) {
      proxy.style.flex = scs.flexGrow + ' ' + scs.flexShrink + ' ' + (scs.flexGrow !== '0' ? (scs.flexBasis === 'auto' ? '120px' : scs.flexBasis) : scs.width);
      proxy.style.width = scs.flexGrow !== '0' ? 'auto' : scs.width; proxy.style.minWidth = scs.minWidth === 'auto' ? '80px' : scs.minWidth;
      proxy.style.margin = scs.marginTop + ' ' + scs.marginRight + ' ' + scs.marginBottom + ' ' + scs.marginLeft;
    } else if (pcs && /grid/.test(pcs.display)) { proxy.style.gridColumn = scs.gridColumnStart + ' / ' + scs.gridColumnEnd; proxy.style.gridRow = scs.gridRowStart + ' / ' + scs.gridRowEnd; }
    else if (scs.display === 'inline-block' || scs.display === 'inline') { proxy.style.display = 'inline-block'; proxy.style.width = scs.width; proxy.style.verticalAlign = 'middle'; }
    src.parentNode.insertBefore(proxy, src);
    src.classList.add('wik-scrub-src'); src.tabIndex = -1; src.setAttribute('aria-hidden', 'true');
    if (!bar && o.make !== false) {
      bar = D.createElement('div'); bar.className = 'wik-bar1'; own = true;
      bar.innerHTML = '<div class="wik-seg1"><span class="wik-fill"></span><span class="wik-lab"></span></div>';
      var after = o.after ? $(o.after) : proxy.nextSibling === src ? src : proxy;
      after.parentNode.insertBefore(bar, after.nextSibling);
      if (o.label) bar.querySelector('.wik-lab').textContent = o.label;
    } else if (bar) bar.classList.add('wik-bar');
    var PW = [], PX = [], PK = [], PWT = 1, sig = '', busy = false;
    var mn = function () { return +src.min || 0; }, N = function () { return Math.max(1, (+src.max || 0) - mn() + 1); }, I = function () { return clamp((+src.value || 0) - mn(), 0, N() - 1); };
    function segs() { return bar && !own ? [].filter.call(bar.children, function (k) { return k.nodeType === 1 && getComputedStyle(k).display !== 'none'; }) : []; }
    function spans(ss) {
      var n = N(), raw = ss.map(function (s) {
        var d = s.dataset, m;
        if (d.from != null && d.to != null && isFinite(+d.from) && isFinite(+d.to)) return Math.max(1, +d.to - +d.from + 1);
        if (d.steps && isFinite(+d.steps)) return Math.max(1, +d.steps);
        m = /steps?\s+(\d+)\s*[–—-]\s*(\d+)/i.exec(s.title || ''); if (m) return Math.max(1, +m[2] - +m[1] + 1);
        var g = parseFloat(s.style.flexGrow); if (isFinite(g) && g > 0 && !o.byWidth) return g;
        g = parseFloat(s.style.flex); if (isFinite(g) && g > 0 && !o.byWidth) return g;
        if (d.wikK) return +d.wikK;
        var pw = parseFloat(s.style.width); if (isFinite(pw) && pw > 0 && /%$/.test(s.style.width)) return pw;
        return Math.max(1e-6, s.getBoundingClientRect().width / zf(s));
      });
      var tot = raw.reduce(function (a, b) { return a + b; }, 0) || 1, out = [], accR = 0, accK = 0;
      raw.forEach(function (r, i) { accR += r; var e = i === raw.length - 1 ? n : Math.round(accR / tot * n); out.push(Math.max(1, e - accK)); accK += out[i]; });
      /* the rounding must leave exactly n steps */
      var diff = n - out.reduce(function (a, b) { return a + b; }, 0), j = out.length - 1;
      while (diff !== 0 && j >= 0) { var t = Math.max(1, out[j] + diff); diff -= t - out[j]; out[j] = t; j--; }
      return out;
    }
    function fit(force) {
      var ss = segs();
      if (!bar) { PK = [N()]; PW = [1]; PX = [0]; PWT = 1; return; }
      var Wd = bar.getBoundingClientRect().width / zf(bar);
      if (own || !ss.length) { PK = [N()]; PW = [Wd || 1]; PX = [0]; PWT = Wd || 1; return; }
      var s2 = N() + '|' + Math.round(Wd) + '|' + ss.length + '|' + ss.map(function (s) { return s.dataset.wikK || s.style.flexGrow || s.title || ''; }).join(',');
      var fresh = ss.some(function (s) { return !s.classList.contains('wik-seg'); });
      if (!force && !fresh && s2 === sig) return;
      busy = true;
      ss.forEach(function (s) { if (!s.classList.contains('wik-seg')) { s.style.width = ''; } });
      var k = spans(ss), w;
      if (!Wd) { busy = false; return; }
      if (ss.length * PH_MIN >= Wd) w = ss.map(function () { return Wd / ss.length; });
      else {
        var fixed = {}, nf = 0;
        for (;;) {
          var rest = 0; k.forEach(function (x, i) { if (!fixed[i]) rest += x; });
          var c = (Wd - nf * PH_MIN) / (rest || 1), more = false;
          k.forEach(function (x, i) { if (!fixed[i] && c * x < PH_MIN) { fixed[i] = 1; nf++; more = true; } });
          if (!more) { w = k.map(function (x, i) { return fixed[i] ? PH_MIN : c * x; }); break; }
        }
      }
      var x = 0; PK = k; PW = w; PX = w.map(function (v) { var a = x; x += v; return a; }); PWT = Wd;
      ss.forEach(function (s, i) {
        s.classList.add('wik-seg'); s.dataset.wikK = k[i]; s.style.width = w[i] + 'px';
        var lab = s.querySelector('.lab, .lbl, .name') || s;
        if (s.dataset.wikName == null) { s.dataset.wikName = (lab.textContent || '').trim(); if (!s.title) s.title = s.dataset.wikName; }
        var full = s.dataset.wikName, cs = getComputedStyle(lab), font = 'bold ' + cs.fontSize + ' ' + cs.fontFamily;
        var short = (o.short && o.short[full]) || full.split(/[\s·:,(]+/)[0];
        var cand = [full, short, full.charAt(0)], pick1 = '';
        for (var q = 0; q < cand.length; q++) if (cand[q] && textW(cand[q], font) <= w[i] - 6) { pick1 = cand[q]; break; }
        if (lab === s) { if (s.childElementCount === 0 && s.textContent !== pick1) s.textContent = pick1; }
        else if (lab.textContent !== pick1) lab.textContent = pick1;
      });
      sig = N() + '|' + Math.round(Wd) + '|' + ss.length + '|' + ss.map(function (s) { return s.dataset.wikK || ''; }).join(',');
      setTimeout(function () { busy = false; }, 0);
    }
    function phaseOf(i) { var a = 0; for (var p = 0; p < PK.length; p++) { if (i < a + PK[p]) return [p, a]; a += PK[p]; } return [PK.length - 1, a - PK[PK.length - 1]]; }
    var ON = /(^|\s)(on|active|cur|current)(\s|$)/;
    function toVal(i) {
      if (!PK.length) return 0;
      var pa = phaseOf(i), p = pa[0], inP = i - pa[1] + 0.5, ss = segs();
      /* what the page shows wins over what the widths suggest: the thumb is over the phase marked as current */
      if (ss.length === PK.length) for (var q = 0; q < ss.length; q++) if (ON.test(ss[q].className)) {
        if (q !== p) {
          var fl = ss[q].querySelector('.fill'), fr = fl ? parseFloat(fl.style.width) / 100 : NaN;
          inP = isFinite(fr) && fr > 0 ? clamp(fr * PK[q] - 0.5, 0.5, PK[q] - 0.5) : (q < p ? PK[q] - 0.5 : 0.5);
          p = q;
        }
        break;
      }
      return Math.round((PX[p] + inP / PK[p] * PW[p]) / PWT * SCALE);
    }
    function fromVal(v) {
      if (!PK.length) return I();
      var x = v / SCALE * PWT, p = 0, a = 0; while (p + 1 < PK.length && PX[p + 1] <= x) { a += PK[p]; p++; }
      return a + clamp(Math.floor((x - PX[p]) / PW[p] * PK[p]), 0, PK[p] - 1);
    }
    function upd() {
      if (D.activeElement === proxy && dragging) return;
      fit(false);
      var v = String(toVal(I())); if (proxy.value !== v) proxy.value = v;
      proxy.disabled = src.disabled;
      if (own) {
        var f = N() > 1 ? (I() + 1) / N() : 1, fill = bar.querySelector('.wik-fill'); fill.style.width = (100 * f) + '%';
        if (!o.label) bar.querySelector('.wik-lab').textContent = 'step ' + (I() + 1) + ' of ' + N();
      }
      var ce = o.count ? $(o.count) : null; if (ce && !ce.style.minWidth) ce.style.minWidth = (2 * String(N()).length + 3) + 'ch';
    }
    var dragging = false;
    function setStep(i) { var v = String(clamp(i, 0, N() - 1) + mn()); if (src.value !== v) { src.value = v; fire(src, 'input'); if (o.change) fire(src, 'change'); } }
    proxy.addEventListener('input', function () { dragging = true; setStep(fromVal(+proxy.value)); });
    proxy.addEventListener('change', function () { dragging = false; if (o.change !== false) fire(src, 'change'); upd(); });
    proxy.addEventListener('pointerup', function () { dragging = false; setTimeout(upd, 0); });
    proxy.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); e.stopPropagation();
      setStep(e.key === 'Home' ? 0 : e.key === 'End' ? N() - 1 : I() + d); upd();
    });
    var later = debounce(upd, 0);
    if (bar && typeof MutationObserver === 'function') new MutationObserver(function () { if (!busy) later(); }).observe(bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    ['click', 'keydown', 'input', 'change'].forEach(function (t) { D.addEventListener(t, later, true); });
    W.addEventListener('resize', debounce(function () { fit(true); upd(); }, 120));
    setInterval(upd, 250);
    upd();
    return { fit: fit, upd: upd, toVal: toVal, fromVal: fromVal };
  }

  /* ── splitters for pages that had none ──────────────────────────────────── */
  function sepAttrs(h, vertical) { h.setAttribute('role', 'separator'); h.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal'); h.tabIndex = 0; }
  function initVsplit(o) {
    var box = $(o.box); if (!box) return;
    var kids = [].filter.call(box.children, function (k) { return getComputedStyle(k).display !== 'none' && !k.classList.contains('wik-vsplit'); });
    var a = kids[o.a || 0], b = kids[o.b == null ? 1 : o.b]; if (!a || !b) return;
    var bp = o.minWidth || 981, lo = o.min || 0.25, hi = o.max || 0.8;
    var ra = a.getBoundingClientRect().width, rb = b.getBoundingClientRect().width;     /* the page's own shares, before we touch anything */
    var h = D.createElement('div'); h.className = 'wik-vsplit'; sepAttrs(h, true);
    h.title = 'Drag to share the width (double-click: back to the default)';
    box.insertBefore(h, b);
    var def = o.def || (ra + rb > 0 && wide(bp) ? clamp(ra / (ra + rb), lo, hi) : 0.6), f = def;
    var st = D.createElement('style'), id = 'wikv' + Math.random().toString(36).slice(2, 7); box.classList.add(id);
    var flex = o.mode === 'flex' || (o.mode !== 'grid' && !/grid/.test(getComputedStyle(box).display));
    st.textContent = flex
      ? '@media (min-width:' + bp + 'px){.' + id + '{display:flex!important;flex-wrap:nowrap!important;gap:0!important;align-items:' + (o.align || 'flex-start') + '}' +
        '.' + id + '>.wik-a{flex:0 0 calc((100% - 18px)*var(--wik-f))!important;min-width:0!important;max-width:none!important;width:auto!important}' +
        '.' + id + '>.wik-b{flex:1 1 0!important;min-width:0!important;max-width:none!important;width:auto!important}}'
      : '@media (min-width:' + bp + 'px){.' + id + '{grid-template-columns:minmax(0,calc((100% - 18px)*var(--wik-f))) 18px minmax(0,1fr)!important;column-gap:0!important}}';
    st.textContent += '@media (max-width:' + (bp - 1) + 'px){.' + id + '>.wik-vsplit{display:none!important}}';
    D.head.appendChild(st); a.classList.add('wik-a'); b.classList.add('wik-b');
    function set(x) { f = clamp(x, lo, hi); box.style.setProperty('--wik-f', f.toFixed(4)); }
    function done() { try { W.dispatchEvent(new Event('resize')); } catch (e) {} }
    set(f); dragBar(h, false, function (e) { var r = box.getBoundingClientRect(); set((e.clientX - r.left - 9) / Math.max(1, r.width - 18)); }, done,
      function () { set(def); done(); }, function (d) { set(f + 0.03 * d); done(); });
  }
  function initHsplit(o) {
    var t = $(o.target); if (!t) return;
    var h = D.createElement('div'); h.className = 'wik-hsplit hide-p'; sepAttrs(h, false);
    h.title = 'Drag to change the height of the drawing (double-click: back to the default)';
    var after = o.after ? $(o.after) : t; after.parentNode.insertBefore(h, after.nextSibling);
    var prop = o.prop || 'height', lo = o.min || 140, h0 = 0, y0 = 0;
    function set(px) {
      if (px == null) { t.style[prop] = ''; if (o.also) $$(o.also).forEach(function (e) { e.style[prop] = ''; }); }
      else { var v = clamp(px, lo, Math.max(lo + 60, 2.5 * W.innerHeight)).toFixed(0) + 'px'; t.style[prop] = v; if (o.also) $$(o.also).forEach(function (e) { e.style[prop] = v; }); }
      if (o.live) done();
    }
    function done() { try { W.dispatchEvent(new Event('resize')); } catch (e) {} }
    dragBar(h, true, function (e, first) { if (first) { y0 = e.clientY; h0 = t.getBoundingClientRect().height / zf(t); } set(h0 + (e.clientY - y0) / zf(t)); }, done,
      function () { set(null); done(); }, function (d) { set(t.getBoundingClientRect().height / zf(t) + 24 * d); done(); });
  }
  function dragBar(h, row, move, done, reset, key) {
    var on = false, raf = 0, first = false;
    h.addEventListener('pointerdown', function (e) { on = true; first = true; h.classList.add('drag'); B.classList.add('wik-dragging'); if (row) B.classList.add('wik-row'); h.setPointerCapture(e.pointerId); e.preventDefault(); move(e, true); first = false; });
    h.addEventListener('pointermove', function (e) { if (!on) return; cancelAnimationFrame(raf); raf = kraf(function () { move(e, false); }); });
    function end() { if (!on) return; on = false; h.classList.remove('drag'); B.classList.remove('wik-dragging', 'wik-row'); setTimeout(done, 20); }
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    h.addEventListener('dblclick', reset);
    h.addEventListener('keydown', function (e) {
      var d = row ? (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0) : (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
      if (d) { e.preventDefault(); e.stopPropagation(); key(d); }
    });
  }

  /* ── house wording: a slider whose value is shown in milliseconds is a "Delay", not a "Speed" ── */
  function fixDelayLabels() {
    if (CFG.labels === false) return;
    $$('label, .lbl, span, b').forEach(function (e) {
      if (e.childElementCount || !/^\s*speed\s*:?\s*$/i.test(e.textContent || '')) return;
      var box = e.parentNode, k = 0;
      while (box && k++ < 2 && !/\d\s*ms\b/.test(box.textContent || '')) box = box.parentNode;
      if (!box || !/\d\s*ms\b/.test(box.textContent || '') || (box.textContent || '').length > 60) return;
      e.textContent = e.textContent.replace(/speed/i, function (m) { return m === 'SPEED' ? 'DELAY' : m.charAt(0) === 'S' ? 'Delay' : 'delay'; });
    });
  }


  /* ── steady layout: while stepping, the parts of the page keep their place ──────────────────────────
     Panels change their height from step to step (one more row, a longer sentence), and everything below
     them jumps. So every block keeps the largest height it has had, as a min-height rule that names the
     block by its place in the page (pages redraw whole panels; the nodes themselves do not survive).
     Blocks only grow while steps are seen for the first time, and never shrink back. A page whose step
     slider can be moved to any step and back without leaving a trace says steady: {prerun: true}: then
     all steps are run through invisibly once the page has loaded, and the room is there from the start.
     Whatever the visitor does besides stepping (another example, a tab, the window size) starts over.
     Settings: steady: false switches it off; steady: {prerun: true} as above;
               steady: {skip: "selector"} leaves blocks alone; steady: {budget: ms} for the run-through. */
  var SO = CFG.steady === false ? null : (CFG.steady && typeof CFG.steady === 'object' ? CFG.steady : {});
  var stMax = {}, stTicks = 0, stStyle = null, stOk = {}, stBusy = false, stSig = null, stTimer = null, stLast = 0, stText = '', stMode = '', stSmax = null;
  var ST_SKIP = 'svg, table, pre, select, option, button, textarea, input, mjx-container, script, style, .wik-remote, .wik-toast, .wik-vsplit, .wik-hsplit';
  var ST_SCRUB = ['input.wik-scrub-src', '#scrubber', '#stepSlider', '#slider', 'input.scrub', '#scrub', '#step-slider', '#run-scrub', '.progress input[type=range]', '.transport input[type=range]'];
  function stSlider() {
    var c = list(CFG.bar).map(function (o) { return o && o.scrub; }).filter(Boolean).concat(ST_SCRUB);
    for (var i = 0; i < c.length; i++) { var l = $$(c[i]); for (var k = 0; k < l.length; k++) if (l[k].type === 'range' && (shown(l[k]) || l[k].classList.contains('wik-scrub-src'))) return l[k]; }
    return null;
  }
  /* every block of the page with its place: cb(selector, element, height) */
  function stWalk(cb) {
    var skip = ST_SKIP + (SO && SO.skip ? ', ' + SO.skip : ''), vh = W.innerHeight || 800;   /* already in the page's CSS px (see the size control) */
    (function walk(el, sel, depth) {
      var kids = el.children;
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (c.matches(skip)) continue;
        /* layout sizes, not what is seen: a zoomed page (presentation view) measures in its own pixels */
        var r = { height: c.offsetHeight || 0, width: c.offsetWidth || 0 };
        if (r.height < 12 || r.width < 100) continue;
        var cls = typeof c.className === 'string' ? c.className.trim().split(/\s+/)[0] : '';
        var me = c.id ? '#' + CSS.escape(c.id) : sel + '>' + c.tagName.toLowerCase() + (cls && /^[A-Za-z_][\w-]*$/.test(cls) ? '.' + cls : '') + ':nth-child(' + (i + 1) + ')';
        var ok = stOk[me];
        if (ok === undefined) {
          var cs = getComputedStyle(c);
          ok = stOk[me] = /^(block|flex|grid|flow-root|list-item)$/.test(cs.display) && /^(static|relative|sticky)$/.test(cs.position) && cs.float === 'none'
            ? (cs.boxSizing === 'border-box' ? 0 : -(parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth)) || 0) : false;
        }
        if (ok !== false && r.height <= 1.5 * vh) cb(me, c, r.height, ok);
        if (depth < 10) walk(c, me, depth + 1);
      }
    })(B, 'body', 0);
  }
  function stMeasure() {
    stTicks++;
    stWalk(function (sel, el, h, adj) {
      var m = stMax[sel];
      if (!m) stMax[sel] = { h: h, adj: adj };
      else if (h > m.h + 0.5) m.h = h;
    });
  }
  function stApply() {
    var css = '';
    for (var sel in stMax) { var m = stMax[sel]; css += sel + '{min-height:' + Math.ceil(m.h + m.adj) + 'px!important}'; }
    if (css === stText) return;
    stText = css;
    if (!stStyle) { stStyle = D.createElement('style'); stStyle.id = 'wik-steady'; D.head.appendChild(stStyle); }
    stStyle.textContent = css;
  }
  function stClear() { stMax = {}; stTicks = 0; stOk = {}; stText = ''; if (stStyle) stStyle.textContent = ''; }
  function stPlaying() {
    var b = pick('play'); if (!b) return false;
    var t = (b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '') + ' ' + (b.className || '');
    return /pause|⏸|❚❚|playing|stop\b/i.test(t) && !/^\s*play\s*\/\s*pause/i.test(b.getAttribute('aria-label') || '');
  }
  /* 0 .. n-1 in an order whose every beginning is spread over the whole range (every 16th, 8th, 4th, ... ):
     if time runs out, the steps looked at are not just the first ones */
  function stOrder(n) {
    var out = [], done = {}, s, k;
    for (s = 16; s >= 1; s = s >> 1) for (k = s >> 1; k < n; k += s) if (!done[k]) { done[k] = 1; out.push(k); }
    for (k = 0; k < n; k++) if (!done[k]) out.push(k);
    return out;
  }
  /* Run through all steps once, measuring. It happens in one go, so nothing of it is painted, and the page
     is put back where it was. Not while the page plays. Formulas that MathJax typesets after a step is
     drawn are not waited for (their typesetting is held back during the run): such text is measured as
     written, and its block may still grow a little when the step is really shown. */
  function stPrerun() {
    stMode = 'grow';
    /* only where the page says so: scrubbing through all steps and back must leave the page exactly as it was */
    if ((SO.prerun !== true && SO.prerun !== 'buttons') || stPlaying()) return false;
    /* Typesetting is held back during the run, and it is noted what was asked for: a page that remembers what
       it has last written into a box does not ask again when the same text comes back, so whatever is still
       waiting when the page is back at its step is typeset at the end. */
    var held = [], asked = [], askAll = false, pass = false;
    var each = function (nodes, f) {
      var l = nodes && (nodes.nodeType || typeof nodes === 'string') ? [nodes] : nodes || [], i, x;
      for (i = 0; i < l.length; i++) { x = l[i]; if (typeof x === 'string') { try { x = D.querySelectorAll(x); } catch (e) { x = []; } [].forEach.call(x, f); } else if (x && x.nodeType === 1) f(x); }
    };
    var hold = function (o, k, sync) {
      if (!o || typeof o[k] !== 'function') return;
      var real = o[k]; held.push([o, k, real]);
      o[k] = function (nodes) {
        if (pass) {                                            /* the step the page is put back to: for real */
          if (nodes == null) { asked = []; askAll = false; }
          else { var got = []; each(nodes, function (e) { got.push(e); }); asked = asked.filter(function (a) { return !got.some(function (g) { return g.contains(a); }); }); }
          return real.apply(this, arguments);
        }
        if (nodes == null) askAll = true; else each(nodes, function (e) { asked.push(e); });
        return sync ? undefined : Promise.resolve();
      };
    };
    var release = function () { held.forEach(function (h) { h[0][h[1]] = h[2]; }); held = []; };
    var typesetLeft = function () {
      var left = [];
      asked.forEach(function (e) { if (e.isConnected && left.indexOf(e) < 0) left.push(e); });
      asked = []; if (!askAll && !left.length) return;
      try {
        /* without clearing first: formulas that are being typeset at this moment are left alone */
        var M = W.MathJax, l = askAll ? undefined : left, p;
        if (M && typeof M.typesetPromise === 'function') p = M.typesetPromise(l);
        else if (typeof W.wiTypeset === 'function') p = W.wiTypeset(l);
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
      askAll = false;
    };
    hold(W, 'wiTypeset'); hold(W.MathJax, 'typesetPromise'); hold(W.MathJax, 'typeset', true);
    var S = stSlider(), budget = W.WI_KIT_BUDGET || (SO.budget || 450) * (stRuns++ ? 0.6 : 1)   /* WI_KIT_BUDGET: a test asks for the complete run, however slow the machine */, t0 = W.performance.now(), done = false;   /* shorter when it is not the first time */
    var cnt = pick('count'), txt = function () { return cnt ? cnt.textContent : ''; };
    /* pages that scroll the current row into view would leave the window scrolled to wherever the last measured step
       was: the window goes back to where it was */
    var sx0 = W.scrollX, sy0 = W.scrollY;
    stBusy = true; WK._run = true;
    try {
      if (S && +S.max - (+S.min || 0) >= 1 && +S.max - (+S.min || 0) <= 3000 && (!S.step || +S.step === 1)) {
        /* a slider of the page's own: one value per step, or a range spread evenly over the steps */
        var v0 = S.value, lo = +S.min || 0, hi = +S.max, c0 = txt(), i = 0;
        var mm = /(\d+)\s*\/\s*(\d+)/.exec(c0), n = hi - lo;                     /* n + 1 pictures to look at */
        if (mm && +mm[2] >= 1 && +mm[2] < n) n = +mm[2];
        try {
          S.value = String(+v0 === hi ? lo : hi); fire(S, 'input');
          if (!cnt || txt() !== c0) {                          /* the page answers at once */
            var order = stOrder(n + 1), looked = 0;
            for (i = 0; i < order.length; i++) {
              S.value = String(Math.round(lo + (hi - lo) * order[i] / n)); fire(S, 'input'); stMeasure(); looked++;
              if (W.performance.now() - t0 > 1.2 * budget) break;
            }
            done = looked > n; stMode = (done ? 'all steps' : looked + ' of ' + (n + 1) + ' steps') + ' (slider)';
          }
        } finally { pass = true; S.value = v0; fire(S, 'input'); }
      } else if (S && cnt && +S.max - (+S.min || 0) >= 10000 && SO.prerun !== 'buttons') {
        /* a slider in the house style: its range is spread over the steps by the widths of the phases, so it is
           sampled densely, and a picture is looked at whenever the step counter says it is another one */
        var w0 = S.value, a = +S.min || 0, b = +S.max, val = {}, got = 0;
        var probe = function (v) { S.value = String(Math.round(v)); fire(S, 'input'); var m = /(\d+)\s*\//.exec(txt()); return m ? +m[1] : null; };
        var take = function (i, v) { if (i == null || val[i] !== undefined) return false; val[i] = v; got++; stMeasure(); return true; };
        var late = function () { return W.performance.now() - t0 > 1.2 * budget; };
        try {
          var i0 = probe(a), i1; take(i0, a); i1 = probe(b); take(i1, b);
          var N = i0 != null && i1 != null ? i1 - i0 + 1 : 0;
          if (N >= 2 && N <= 1500) {
            /* one sample in the middle of where each step would lie if all had the same share ... */
            var ord = stOrder(N), k, x;
            for (x = 0; x < ord.length && !late(); x++) { k = ord[x]; if (k > 0 && k < N - 1) take(probe(a + (b - a) * (k + 0.5) / N), a + (b - a) * (k + 0.5) / N); }
            /* ... then the steps that were missed (narrow ones next to wide ones), by halving between their neighbors */
            for (k = i0 + 1; k < i1 && !late(); k++) {
              if (val[k] !== undefined) continue;
              var lo = k - 1, hi = k + 1; while (val[lo] === undefined) lo--; while (val[hi] === undefined) hi++;
              var vl = val[lo], vh = val[hi];
              for (var h = 0; h < 9; h++) { var mid = (vl + vh) / 2, r = probe(mid); if (r === k) { take(k, mid); break; } if (r == null) break; if (r < k) { vl = mid; if (take(r, mid)) { /* a neighbor, also new */ } } else { vh = mid; take(r, mid); } }
            }
            done = got >= N; stMode = (done ? 'all steps' : got + ' of ' + N + ' steps') + ' (slider)';
          }
        } finally { pass = true; S.value = w0; fire(S, 'input'); }
      } else if (SO.prerun === 'buttons') {
        /* step buttons, from the first step and back. Only where a page asks for it: stepping forth and back
           must leave the page exactly as it was (no random draws, no operations taken from a queue). */
        var next = pick('next'), prev = pick('prev'), m = /^\s*(\d+)\s*\/\s*(\d+)/.exec(txt().replace(/^\s*step\s*/i, ''));
        if (next && prev && cnt && m && +m[1] <= 1 && +m[2] > 1 && +m[2] <= 1500 && !next.disabled) {
          var n = +m[2] + (1 - +m[1]), k = 1, start = txt();           /* counted from 0 or from 1 */
          try {
            stMeasure();
            for (; k < n && !next.disabled; k++) { var before = txt(); next.click(); if (txt() === before) break; stMeasure(); if (W.performance.now() - t0 > budget) { k++; break; } }
            done = k >= n; stMode = done ? 'all steps (buttons)' : k > 1 ? 'some steps (buttons)' : 'grow';
          } finally {
            pass = true;
            if (S && k > 1) { S.value = S.min || '0'; fire(S, 'input'); }
            for (var q = 0; q < n + 2 && txt() !== start; q++) { prev = pick('prev'); if (!prev || prev.disabled) break; prev.click(); }
            if (txt() !== start) { var f = pick('first'); if (f && !f.disabled) f.click(); }
          }
        }
      }
    } catch (e) { if (W.console) console.warn('wi-kit steady:', e); }
    release(); typesetLeft(); stBusy = false; WK._run = false;
    if (W.scrollX !== sx0 || W.scrollY !== sy0) try { W.scrollTo(sx0, sy0); } catch (e) {}
    return stTicks > 0;
  }
  function stSignature() {
    var a = [W.innerWidth, isOn() ? 1 : 0, $$('details[open]').length], S = stSlider();
    if (S) a.push(S.max);
    $$('select, input:not([type=range]):not([type=hidden]), textarea').forEach(function (e) { if (!e.closest('.wik-remote')) a.push(e.type === 'checkbox' || e.type === 'radio' ? (e.checked ? 1 : 0) : String(e.value).slice(0, 80)); });
    $$('button.on, button.active, .tab.on, .tab.active, [aria-selected="true"], [aria-pressed="true"]').forEach(function (e) { if (!stTransport(e)) a.push((e.id || e.textContent || '').trim().slice(0, 24)); });
    return a.join('|');
  }
  function stTransport(t) {
    if (!t || !t.closest) return false;
    if (t.closest('.wik-remote, .wik-bar, .wik-scrub, #phaseBar, .phasebar, .phases, .phasebtn, .wik-vsplit, .wik-hsplit')) return true;
    if (t.type === 'range') return true;                                   /* the step slider, and speed sliders */
    for (var i = 0, a = ['first', 'prev', 'next', 'play', 'last']; i < a.length; i++) { var b = pick(a[i]); if (b && (b === t || b.contains(t))) return true; }
    return false;
  }
  /* the widths of the blocks: a dragged separator changes them, and with them every height */
  function stWidths() {
    var a = [], n = 0;
    for (var sel in stMax) { if (n++ >= 40) break; var e = $(sel); a.push(e ? e.offsetWidth : 0); }
    return a.join(',');
  }
  function stStart() {
    if (!SO || stBusy) return;
    stStarted = true;
    stClear(); stSig = stSignature(); var S = stSlider(); stSmax = S ? S.max : null;
    stPrerun();
    stMeasure(); stApply(); stW = stWidths();
    /* Walking through the steps asks for faces of the fonts that the first step did not need (bold, italic).
       What was measured before they arrived was measured in a fallback face: measure once more when they
       are there, so that the reserved room does not depend on how fast the fonts came. */
    try {
      if (D.fonts && !stFontWatch) {
        stFontWatch = true;
        D.fonts.addEventListener('loadingdone', function () {
          if (stFontRuns >= 4 || stBusy) return;
          stFontRuns++; clearTimeout(stFontT); stFontT = setTimeout(function () { stSig = null; stRuns = 0; stStart(); }, 40);   /* stRuns = 0: with the full time of a first run */
        });
      }
    } catch (e) {}
  }
  var stFontRuns = 0, stFontWatch = false, stFontT = 0, stMathRuns = 0, stMathT = 0, stStarted = false;
  /* formulas typeset after the steps were measured (WIKit.html): measure once more, a few times at most */
  WK._drained = function () {
    if (!SO || !stStarted || stMathRuns >= 4) return;
    /* formulas have arrived: measure again (with the shorter budget of a repeated run; arrivals close together count once) */
    stMathRuns++; clearTimeout(stMathT); stMathT = setTimeout(function () { whenStill(function () { if (stBusy) return; stSig = null; stStart(); }); }, 200);
  };
  /* after something the visitor did: start over, unless nothing that shapes the page has changed */
  function stRestart(ms) {
    if (!SO) return; clearTimeout(stTimer);
    var t0 = null, go = function () {
      var now = W.performance.now(); if (t0 == null) t0 = now;
      if (animating() && now - t0 < 3000) { stTimer = setTimeout(go, 120); return; }     /* not in the middle of an animation */
      if (stSignature() !== stSig) stStart();
    };
    stTimer = setTimeout(go, ms || 140);
  }
  var stTickT0 = null, stHandle = false;
  function stTick() {
    stTimer2 = null;
    if (!SO || stBusy || D.hidden || stHandle) return;
    if (animating()) {                                             /* measure once the animation is over */
      var now = W.performance.now(); if (stTickT0 == null) stTickT0 = now;
      if (now - stTickT0 < 3000) { stTimer2 = setTimeout(stTick, 120); return; }
    }
    stTickT0 = null;
    stLast = W.performance.now();
    var S = stSlider();
    if ((S ? S.max : null) !== stSmax) {                           /* another run: other steps, other heights */
      stClear(); stSmax = S ? S.max : null; stSig = null; stRestart(450);        /* once the page and the address have settled */
      return;
    }
    if (stSig === null) return;                                    /* a restart is on its way */
    stMeasure(); stApply();
  }
  var stTimer2 = null, stW = '', stRuns = 0;
  function stIsBox(n) { return n.nodeType === 1 && n.classList.contains('wik-mbox'); }
  function stInit() {
    if (!SO || typeof CSS === 'undefined' || !CSS.escape) return;
    stStart();
    if (typeof MutationObserver === 'function') new MutationObserver(function (ms) {
      if (stBusy || stTimer2) return;
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t === stStyle || (t.parentNode && t.parentNode === stStyle) || (t.closest && t.closest('.wik-remote, .wik-toast, .wik-mbox'))) continue;
        if (ms[i].type === 'childList' && [].every.call(ms[i].addedNodes, stIsBox) && [].every.call(ms[i].removedNodes, stIsBox)) continue;
        stTimer2 = setTimeout(stTick, Math.max(0, 90 - (W.performance.now() - stLast))); return; }
    }).observe(B, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    /* after the page has answered and the address is written */
    D.addEventListener('click', function (e) { if (e.isTrusted !== false && !stTransport(e.target)) stRestart(450); }, true);
    D.addEventListener('change', function (e) { if (!stBusy && !stTransport(e.target)) stRestart(450); }, true);
    D.addEventListener('keyup', function (e) { if (!/^(Arrow|Page|Home|End| |Spacebar|Shift|Control|Alt|Meta|Tab)/.test(e.key || '')) stRestart(200); }, true);
    W.addEventListener('hashchange', function () { stRestart(200); });
    W.addEventListener('resize', function () { stSig = null; stRestart(220); });
    D.addEventListener('pointerup', function () { setTimeout(function () { if (!stBusy && stWidths() !== stW) { stSig = null; stRestart(60); } }, 120); }, true);
    /* a height handle (the page's own or a separator of the kit; cursor row-resize): the reserved room is dropped while
       it is dragged, so the box can also get smaller, and measured again afterwards (double click: back to automatic) */
    var isHandle = function (t) {
      try { var c = t && t.nodeType === 1 ? W.getComputedStyle(t).cursor : ''; return c === 'row-resize' || c === 'ns-resize' || c === 'n-resize' || c === 's-resize'; } catch (e) { return false; }
    };
    D.addEventListener('pointerdown', function (e) { if (!stBusy && isHandle(e.target)) { stHandle = true; clearTimeout(stTimer); clearTimeout(stTimer2); stTimer2 = null; stClear(); } }, true);
    var handleDone = function () { if (!stHandle) return; stHandle = false; stSig = null; stRestart(150); };
    D.addEventListener('pointerup', handleDone, true); D.addEventListener('pointercancel', handleDone, true);
    D.addEventListener('dblclick', function (e) { if (isHandle(e.target)) { stSig = null; stRestart(150); } }, true);
  }

  /* ── view layout (presentation view) ────────────────────────────────────────────────────────────────────
     For class: show only what is wanted at this point, and let the rest of the page use the room.
       · any panel can be hidden; a column whose panels are all hidden (or moved away) goes too, and the other
         column takes the full width;
       · a panel can be moved into a row of its own above or below the columns (several panels share the row).
     The layout is kept in the address (#present&hide=code,cost&below=legend), so views can be prepared as links;
     it applies in the presentation view only, the normal view always shows the complete page.
     The remote has a "layout" button: in that mode every panel carries its buttons, hidden panels wait in a tray.
     Pages need nothing for this. Panels are found by LY_SEL (settings: layout: {panels: "selector"}); a panel is
     named after its caption (data-wik-panel="name" pins a name, ="no" leaves an element out); layout: false
     switches it off. Nothing here is taken on trust: a page on which a moved panel would change its look, or
     where a row would not come out as a full-width row, keeps that panel in its place and says so. */
  var LYC = CFG.layout, LY = { hide: [], above: [], below: [] }, LY_KEYS = ['hide', 'above', 'below'];
  var LY_SEL = '.sim-box, details.code, .codebox, .card, .panel, [data-wik-panel], .wik-inputs';
  var lyHome = typeof Map === 'function' ? new Map() : null, lyFixed = typeof WeakSet === 'function' ? new WeakSet() : null;
  var lyAddedP = false, lyRow = {}, lyNoRows = false, lyMode = false, lySig = '', lyEff = '', lyTray = null, lyBars = [], lyT = null, lyRO = null, lyCount = 0, lyNamed = false;
  function lyEnabled() { return LYC !== false && !!lyHome && !!lyFixed; }
  function lyRoot() { return $('main') || B; }
  function lySlug(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
    return s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28).replace(/-+$/, '');
  }
  function lyClean(v) { return list(v).map(lySlug).filter(function (s, i, a) { return s && a.indexOf(s) === i; }); }
  function lyCaption(e) {
    var c = $(':scope > .sim-title, :scope > summary, :scope > .sim-head, :scope > h2, :scope > h3, :scope > h4', e) || $('.sim-title, summary', e);
    if (!c) return null;
    var k = c.cloneNode(true);
    $$('.rhs, button, input, select, label, textarea, mjx-container, .wik-mfb, small, script, style', k).forEach(function (x) { x.remove(); });
    var t = k.textContent.replace(/\\\(.*?\\\)|\\\[.*?\\\]|\$[^$]*\$/g, ' ').replace(/\s+/g, ' ').trim();
    return { text: t, dynamic: !!(c.id || k.querySelector('[id]')) };      /* a caption a script writes to has an id */
  }
  /* the panels of the page, in document order: {el, name, label} */
  function lyFind() {
    var root = lyRoot(), sel = LYC && LYC.panels ? LYC.panels + ', .wik-inputs' : LY_SEL;
    var els = $$(sel, root).filter(function (e) { return !e.closest('.wik-remote, .wik-lytray, .wik-lybar, .hide-p, [data-wik-panel="no"]'); });
    els = els.filter(function (e) { return !els.some(function (o) { return o !== e && o.contains(e); }); });
    var at = function (e) { return (lyHome && lyHome.get(e)) || e; };           /* a moved panel counts where its place is */
    els.sort(function (a, b) { var x = at(a), y = at(b); return x === y ? 0 : (x.compareDocumentPosition(y) & 4) ? -1 : 1; });
    var used = {}, out = [];
    /* the parts of one controls row are one panel: the first stands for it, the others go along */
    var groups = [], lead = [];
    els = els.filter(function (e) {
      if (!e.classList.contains('wik-inputs') || !e._wikGroup || e._wikGroup === e) return true;
      var i = groups.indexOf(e._wikGroup); if (i < 0) { groups.push(e._wikGroup); lead.push(e); e._wikMore = []; return true; }
      lead[i]._wikMore.push(e); return false;
    });
    els.forEach(function (e) { if (e._wikName) used[e._wikName] = 1; });
    els.forEach(function (e, i) {
      var more = e.classList.contains('wik-inputs') && e._wikMore && e._wikMore.length ? e._wikMore : null;
      if (e._wikName) { out.push({ el: e, name: e._wikName, more: more }); return; }
      var cap = lyCaption(e), nm = lySlug(e.getAttribute('data-wik-panel')) || (e.classList.contains('wik-inputs') ? 'input' : '');
      if (!nm) {
        var code = e.matches('details.code, .codebox') || !!e.querySelector('.wi-code') || !!(cap && /\b(pseudo)?code\b/i.test(cap.text));
        nm = code ? 'code' : cap && cap.text && !cap.dynamic ? lySlug(cap.text) : e.id ? lySlug(e.id.replace(/([a-z0-9])([A-Z])/g, '$1-$2')) : '';
        if (!nm) nm = $$('svg, canvas', e).some(function (g) { return !g.closest('mjx-container') && (g.tagName !== 'svg' || !g.closest('button, label')); }) ? 'drawing' : 'panel-' + (i + 1);
      }
      var base = nm, k = 2; while (used[nm]) nm = base + '-' + k++; used[nm] = 1; if (lyNamed) e._wikName = nm;
      out.push({ el: e, name: nm, more: more });
    });
    return out;
  }
  function lyLabel(p) { if (p.el.classList.contains('wik-inputs')) return 'the inputs of the page'; var c = lyCaption(p.el); return (c && c.text) || p.name; }
  function lyTokens() { return isOn() ? LY_KEYS.filter(function (k) { return LY[k].length; }).map(function (k) { return k + '=' + LY[k].join(','); }) : []; }
  function lySave() {
    if (!lyEnabled()) return;
    var want = lyTokens(), cur = tokens(), mine = cur.filter(function (t) { return LY_KEYS.indexOf(tokKey(t)) >= 0; });
    var hasP = cur.some(function (t) { return tokKey(t) === 'present'; });
    /* a page with its own presentation view may not keep that view in its address: a link to a view needs it */
    var addP = want.length > 0 && !hasP, dropP = !isOn() && lyAddedP && hasP;
    if (mine.join('&') === want.join('&') && !addP && !dropP) return;
    var rest = cur.filter(function (t) { return LY_KEYS.indexOf(tokKey(t)) < 0 && !(dropP && t === 'present'); });
    if (addP) { rest.push('present'); lyAddedP = true; } else if (dropP) lyAddedP = false;
    writeTokens(rest.concat(want));
  }
  function lyRead() {
    tokens0().concat(tokens()).forEach(function (t) {
      var k = tokKey(t); if (LY_KEYS.indexOf(k) < 0) return;
      try { LY[k] = lyClean(decodeURIComponent(t.slice(k.length + 1).replace(/\+/g, ' ')).split(',')); } catch (e) {}
    });
    LY.below = LY.below.filter(function (n) { return LY.above.indexOf(n) < 0; });
  }
  function lyActive() { return lyMode || LY.hide.length > 0 || LY.above.length > 0 || LY.below.length > 0; }
  function lyBeside(a, b) {
    var p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (!p.width || !q.width || !p.height || !q.height) return false;
    return Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.5 * Math.min(p.height, q.height) && (p.right <= q.left + 3 || q.right <= p.left + 3);
  }
  function lyBack(el) { var h = lyHome.get(el); if (!h) return; if (h.parentNode) { h.parentNode.insertBefore(el, h); h.remove(); } lyHome.delete(el); }
  var LY_FP = ['fontSize', 'fontFamily', 'fontWeight', 'color', 'backgroundColor', 'display', 'paddingLeft', 'paddingTop', 'borderTopWidth', 'lineHeight', 'textTransform', 'letterSpacing'];
  function lyFinger(t) {
    return [t].concat($$('*', t)).filter(function (e) { return !e.closest('svg, mjx-container'); }).slice(0, 300)
      .map(function (e) { var c = W.getComputedStyle(e); return LY_FP.map(function (k) { return c[k]; }).join('|'); }).join('\n');
  }
  var LY_MARKS = ['hid', 'gone', 'sep', 'solo', 'keep', 'ghost'], lyTpl = typeof Map === 'function' ? new Map() : null, lyForced = typeof Map === 'function' ? new Map() : null;
  function lyUnmark() {
    $$('[data-wik-' + LY_MARKS.join('],[data-wik-') + ']').forEach(function (e) { LY_MARKS.forEach(function (k) { e.removeAttribute('data-wik-' + k); }); });
    lyTpl.forEach(function (v, e) { if (v[0]) e.style.setProperty('grid-template-columns', v[0], v[1]); else e.style.removeProperty('grid-template-columns'); });
    lyTpl.clear();
    lyForced.forEach(function (v, e) { if (v[0]) e.style.setProperty('display', v[0], v[1]); else e.style.removeProperty('display'); });
    lyForced.clear();
  }
  function lySnap() { var m = new Map(); lyFind().forEach(function (p) { if (shown(p.el)) m.set(p.el, p.el.getBoundingClientRect()); }); return m; }
  function lyGlide(before) {             /* panels glide to their new places instead of jumping */
    try {
      if (!before || !B.animate || (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      lyFind().forEach(function (p) {
        if (!shown(p.el)) return;
        var a = before.get(p.el), b = p.el.getBoundingClientRect();
        if (!a) { p.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); return; }
        var dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) p.el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.7,.3,1)' });
      });
    } catch (e) {}
  }
  /* bring the page into the state of LY (presentation view), or back to the page's own layout (normal view) */
  function lyApply(glide) {
    if (!lyEnabled()) return;
    var on = isOn(), root = lyRoot(), before = glide ? lySnap() : null, said = '';
    lyUnmark();
    var P = lyFind(), by = {}, nameOf = new Map(); P.forEach(function (p) { by[p.name] = p; nameOf.set(p.el, p.name); }); lyCount = P.length;
    var rowOf = function (n) { return LY.above.indexOf(n) >= 0 ? 'above' : LY.below.indexOf(n) >= 0 ? 'below' : ''; };
    lyHome.forEach(function (h, el) { var n = nameOf.get(el) || ''; if (!on || lyNoRows || !rowOf(n) || !el.isConnected) lyBack(el); });
    if (on) {
      /* 1. where things are while nothing is hidden: the columns, and what stands beside what */
      var hid = []; P.forEach(function (p) { if (LY.hide.indexOf(p.name) >= 0) { hid.push(p.el); (p.more || []).forEach(function (e) { hid.push(e); }); } });
      var atHome = P.filter(function (p) { return !lyHome.has(p.el) && shown(p.el); }).map(function (p) { return p.el; });
      var holds = function (c, set) { return set.some(function (e) { return c === e || c.contains(e); }); };
      var live = function (c) { return P.some(function (p) { return hid.indexOf(p.el) < 0 && shown(p.el) && (c === p.el || c.contains(p.el)); }); };
      var bearing = function (c) { return [].filter.call(c.children, function (k) { return holds(k, atHome); }); };
      var columns = function (c) { var k = bearing(c); for (var i = 0; i < k.length; i++) for (var j = i + 1; j < k.length; j++) if (lyBeside(k[i], k[j])) return true; return false; };
      /* 2. rows: above and below the columns (a page without columns: above its first and below its last panel) */
      var wantRow = P.filter(function (p) { return rowOf(p.name) && hid.indexOf(p.el) < 0 && !lyFixed.has(p.el) && !p.more && (lyHome.has(p.el) || shown(p.el)); });
      if (wantRow.length && atHome.length && !lyNoRows && lyNamed) {      /* not before the page is complete */
        var L = atHome[0]; while (L && !atHome.every(function (e) { return L.contains(e); })) L = L.parentElement;
        var first = null, last = null;
        (function find(c, depth) {
          if (first || !c || depth > 6) return;
          if (columns(c)) { first = last = c; return; }
          bearing(c).sort(function (a, b) { return atHome.filter(function (e) { return b.contains(e); }).length - atHome.filter(function (e) { return a.contains(e); }).length; }).forEach(function (k) { if (atHome.indexOf(k) < 0) find(k, depth + 1); });
        })(L, 0);
        if (!first && L) { var k = bearing(L); if (k.length) { first = k[0]; last = k[k.length - 1]; } else first = last = L; }
        if (first && first !== root && first !== B && first.parentNode) {
          ['above', 'below'].forEach(function (side) {
            var want = wantRow.filter(function (p) { return rowOf(p.name) === side; }); if (!want.length) return;
            var row = lyRow[side]; if (!row) { row = lyRow[side] = D.createElement('div'); row.className = 'wik-row'; row.setAttribute('data-wik-row', side); }
            var anchor = side === 'above' ? first : last;
            if (side === 'above') { if (row.nextElementSibling !== anchor || row.parentNode !== anchor.parentNode) anchor.parentNode.insertBefore(row, anchor); }
            else if (row.previousElementSibling !== anchor || row.parentNode !== anchor.parentNode) anchor.parentNode.insertBefore(row, anchor.nextSibling);
            LY[side].forEach(function (n) {
              var p = by[n]; if (!p || want.indexOf(p) < 0) return;
              if (lyHome.has(p.el)) { if (p.el.parentNode !== row || p.el !== row.lastElementChild) row.appendChild(p.el); return; }
              p.el.setAttribute('data-wik-still', '');       /* no transition under way while its look is compared */
              var f0 = lyFinger(p.el), home = D.createComment('wik-home');
              p.el.parentNode.insertBefore(home, p.el); lyHome.set(p.el, home); row.appendChild(p.el);
              var f1 = lyFinger(p.el); p.el.removeAttribute('data-wik-still');
              if (f1 !== f0) { lyBack(p.el); lyFixed.add(p.el); said = 'The panel "' + p.name + '" keeps its place: it would change its look elsewhere'; }
            });
            /* is it a row of its own, as wide as the columns? */
            if (row.children.length) {
              var rr = row.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
              var ok = row.contains(anchor) ? rr.width > 0 : rr.width >= 0.8 * ar.width && (side === 'above' ? rr.bottom <= ar.top + 6 : rr.top >= ar.bottom - 6);
              if (!ok) { [].slice.call(row.children).forEach(lyBack); lyNoRows = true; said = 'This page cannot give a panel a row of its own'; }
            }
          });
        } else { lyNoRows = true; said = 'This page cannot give a panel a row of its own'; }
      }
      /* 3. what stands beside the things that will go (measured before they go) */
      var chains = [], sizes = new Map();
      var note = function (start) {
        for (var x = start; x && x !== root && x !== B && x.parentElement; x = x.parentElement) {
          if (chains.some(function (c) { return c.x === x; })) continue;
          var sibs = [].filter.call(x.parentElement.children, function (s) { return s !== x; });
          [].forEach.call(x.parentElement.children, function (s) { if (!sizes.has(s)) { var q = s.getBoundingClientRect(); sizes.set(s, { w: q.width, h: q.height }); } });
          var pcs = W.getComputedStyle(x.parentElement), xs = W.getComputedStyle(x);
          chains.push({ x: x, grid: /grid/.test(pcs.display) ? pcs.gridTemplateColumns.trim().split(/\s+/) : null, auto: xs.gridColumnStart === 'auto' && xs.gridRowStart === 'auto',
            kids: [].filter.call(x.parentElement.children, function (s) { var z = sizes.get(s); return z.w > 0 || z.h > 0; }), beside: sibs.filter(function (s) { return live(s) && lyBeside(x, s); }), stacked: sibs.filter(function (s) { return live(s) && !lyBeside(x, s); }),
            seps: sibs.filter(function (s) { if (holds(s, P.map(function (p) { return p.el; }))) return false; var r = s.getBoundingClientRect(); return r.width > 0 && r.width < 30 && r.height > 60; }) });
        }
      };
      hid.forEach(function (e) { if (shown(e)) note(e); });
      lyHome.forEach(function (h) { if (h.parentElement) note(h.parentElement); });
      /* 4. hide; a container left without content goes too; a single column left takes the full width */
      hid.forEach(function (e) { e.setAttribute('data-wik-hid', ''); });
      var homes = []; lyHome.forEach(function (h) { homes.push(h); });
      var had = function (c) { return holds(c, hid) || homes.some(function (h) { return c.contains(h); }); };
      var empty = function (c) {
        if (c.classList.contains('wik-row')) return false;
        for (var k = c.firstElementChild; k; k = k.nextElementSibling) {
          if (k.hasAttribute('data-wik-hid') || !shown(k)) continue;
          var z = sizes.get(k); if (!z) { var r = k.getBoundingClientRect(); z = { w: r.width, h: r.height }; }
          if (z.h < 8 || z.w < 30) continue;
          if (k.matches('.vresize, .wik-hsplit, .wik-vsplit, .splitter, .gutter')) continue;
          if (had(k) && empty(k)) continue;
          return false;
        }
        return had(c);
      };
      var tops = [];
      var climb = function (x, self) {
        if (!x || x === root || x === B) return;
        if (!self && !empty(x)) return;
        while (x.parentElement && x.parentElement !== root && x.parentElement !== B && empty(x.parentElement)) x = x.parentElement;
        if (tops.indexOf(x) < 0) tops.push(x);
      };
      hid.forEach(function (e) { if (e.isConnected) climb(e, true); });
      homes.forEach(function (h) { climb(h.parentElement, false); });
      tops.forEach(function (x) { if (!x.hasAttribute('data-wik-hid')) x.setAttribute('data-wik-gone', ''); });
      var seen = [];
      tops.forEach(function (x) {
        var par = x.parentElement, c = null; chains.forEach(function (q) { if (q.x === x) c = q; });
        if (!c || !par || seen.indexOf(par) >= 0) return; seen.push(par);
        var here = tops.filter(function (t) { return t.parentElement === par; });
        /* the inputs of a controls row: gone as they always were in this view, the row is made for it */
        if (here.every(function (t) { return t.classList.contains('wik-inputs'); })) return;
        var left = c.beside.filter(function (s) { return tops.indexOf(s) < 0; });
        if (!c.stacked.length && left.length === 1) {                 /* one column left: it takes the full width */
          par.setAttribute('data-wik-solo', ''); left[0].setAttribute('data-wik-keep', '');
          c.seps.forEach(function (s) { s.setAttribute('data-wik-sep', ''); });
          return;
        }
        if (!c.grid || c.grid.length < 2) return;                     /* blocks and flex boxes close the gap themselves */
        /* a grid with fixed columns: its other children would slip into the wrong columns */
        var autoAll = here.every(function (t) { var q = null; chains.forEach(function (u) { if (u.x === t) q = u; }); return q && q.auto; });
        if (!autoAll) return;                                         /* placed by name or number: the others stay where they are */
        var simple = c.kids.length === c.grid.length && c.grid.every(function (g) { return /^[\d.]+px$/.test(g); });
        if (simple) {
          var isSep = function (k) { return c.seps.indexOf(k) >= 0 || (k !== x && tops.indexOf(k) < 0 && !live(k) && sizes.get(k) && sizes.get(k).w < 30); };
          var out = c.kids.map(function (k) { return here.indexOf(k) >= 0; });
          c.kids.forEach(function (k, i) {
            if (here.indexOf(k) < 0) return;
            var j = i + 1 < c.kids.length && !out[i + 1] && isSep(c.kids[i + 1]) ? i + 1 : i > 0 && !out[i - 1] && isSep(c.kids[i - 1]) ? i - 1 : -1;
            if (j >= 0) { out[j] = true; c.kids[j].setAttribute('data-wik-sep', ''); }
          });
          var tpl = c.kids.map(function (k, i) { return out[i] ? null : isSep(k) ? c.grid[i] : 'minmax(0,' + parseFloat(c.grid[i]).toFixed(1) + 'fr)'; }).filter(Boolean).join(' ');
          lyTpl.set(par, [par.style.getPropertyValue('grid-template-columns'), par.style.getPropertyPriority('grid-template-columns')]);
          par.style.setProperty('grid-template-columns', tpl, 'important');
        } else here.forEach(function (t) { t.removeAttribute('data-wik-hid'); t.removeAttribute('data-wik-gone'); t.setAttribute('data-wik-ghost', ''); });   /* keeps its room: safe */
      });
    }
    if (on) P.forEach(function (p) {          /* a page with its own presentation view hides its controls itself: the inputs stay */
      if (!p.el.classList.contains('wik-inputs') || LY.hide.indexOf(p.name) >= 0) return;
      [p.el].concat(p.more || []).forEach(function (e) {
        if (!e.parentElement || !shown(e.parentElement) || W.getComputedStyle(e).display !== 'none') return;
        var d = unhidden(function () { return W.getComputedStyle(e).display; });
        if (!d || d === 'none') return;
        lyForced.set(e, [e.style.getPropertyValue('display'), e.style.getPropertyPriority('display')]); e.style.setProperty('display', d, 'important');
      });
    });
    ['above', 'below'].forEach(function (s) { var r = lyRow[s]; if (r && !r.children.length && r.parentNode) r.remove(); });
    lySig = lyFind().map(function (p) { return p.name + (shown(p.el) ? '+' : '-'); }).join(' ');
    var eff = (on ? 1 : 0) + $$('[data-wik-hid],[data-wik-gone],[data-wik-solo]').length + '/' + lyForced.size + '|' + lySig + '|' + ['above', 'below'].map(function (s) { var r = lyRow[s]; return r && r.parentNode ? [].map.call(r.children, function (e) { return nameOf.get(e); }).join(',') : ''; }).join('|');
    if (eff !== lyEff) {
      lyEff = eff;
      if (typeof stClear === 'function') { stClear(); stSig = null; stRuns = 0; stRestart(260); }      /* the room for all steps, measured in this view (the full run) */
      try { W.dispatchEvent(new Event('resize')); } catch (e) {}
      lyGlide(before);
    }
    if (said) toast(said);
  }
  function lySet(o, glide) {
    if (!lyEnabled()) return;
    LY_KEYS.forEach(function (k) { if (o && o[k] !== undefined) LY[k] = lyClean(o[k]); });
    LY.below = LY.below.filter(function (n) { return LY.above.indexOf(n) < 0; });
    lyApply(glide); lySave(); lyUi();
  }
  /* layout mode: every panel carries its buttons; hidden panels wait in the tray */
  function lyBtn(a, label, title, n) { return '<button type="button" data-ly="' + a + '"' + (n ? ' data-n="' + n + '"' : '') + ' title="' + title + '">' + label + '</button>'; }
  function lyPlace() {
    lyBars.forEach(function (b) { var r = b._el.getBoundingClientRect(); b.style.left = (r.right + W.scrollX) + 'px'; b.style.top = (r.top + W.scrollY) + 'px'; });
  }
  function lyUi() {
    lyBars.forEach(function (b) { b.remove(); }); lyBars = [];
    $$('[data-wik-pan]').forEach(function (e) { e.removeAttribute('data-wik-pan'); });
    if (lyRO) { lyRO.disconnect(); lyRO = null; }
    if (lyTray) lyTray.style.display = lyMode ? '' : 'none';
    if (RB.layout) { RB.layout.setAttribute('aria-pressed', String(lyMode)); RB.layout.classList.toggle('on', lyMode); }
    if (!lyMode) return;
    var P = lyFind(), hidden = [];
    P.forEach(function (p) {
      if (LY.hide.indexOf(p.name) >= 0) { hidden.push(p); return; }
      if (!shown(p.el)) return;
      p.el.setAttribute('data-wik-pan', '');
      var row = lyHome.has(p.el) ? p.el.parentNode.getAttribute('data-wik-row') : '', can = !lyNoRows && !lyFixed.has(p.el) && !p.more;
      var bar = D.createElement('div'); bar.className = 'wik-lybar'; bar._el = p.el;
      bar.innerHTML = '<span class="nm"></span>' + lyBtn('hide', 'hide', 'Hide this panel (it waits in the bar at the top)', p.name) +
        lyBtn('only', 'only', 'Hide every other panel: this one gets the room', p.name) +
        (can && row !== 'above' ? lyBtn('above', '↑ row', 'Give it a row of its own above the columns', p.name) : '') +
        (can && row !== 'below' ? lyBtn('below', '↓ row', 'Give it a row of its own below the columns', p.name) : '') +
        (row ? lyBtn('home', '↩ back', 'Back to its place in the page', p.name) : '');
      bar.querySelector('.nm').textContent = p.name; bar.querySelector('.nm').title = lyLabel(p);
      B.appendChild(bar); lyBars.push(bar);
    });
    var box = $('.wik-lyhid', lyTray);
    box.innerHTML = hidden.length ? '<span class="lab">hidden:</span>' + hidden.map(function (p) { return lyBtn('show', p.name + ' <b>+</b>', 'Show this panel again', p.name); }).join('') : '';
    $('[data-ly=reset]', lyTray).disabled = !(LY.hide.length || LY.above.length || LY.below.length);
    lyPlace();
    if (typeof ResizeObserver === 'function') { lyRO = new ResizeObserver(function () { kraf(lyPlace); }); lyRO.observe(lyRoot()); P.forEach(function (p) { lyRO.observe(p.el); }); }
  }
  function lyEdit(on) {
    on = !!on && isOn() && lyEnabled();
    if (on === lyMode) return;
    lyMode = on; B.classList.toggle('wik-lay', on);
    if (on && !lyTray) {
      lyTray = D.createElement('div'); lyTray.className = 'wik-lytray'; lyTray.setAttribute('role', 'toolbar'); lyTray.setAttribute('aria-label', 'Layout of the presentation view');
      lyTray.innerHTML = '<b>Layout</b><span class="hint">hide panels, or give them a row of their own</span><span class="wik-lyhid"></span>' +
        lyBtn('reset', 'all back', 'Every panel back to its place') + lyBtn('link', 'copy link', 'Copy the address of this view: opening it shows the page exactly like this') + lyBtn('done', 'done', 'Leave the layout mode (Esc)');
      B.appendChild(lyTray); if (WZ !== 1) lyTray.style.zoom = String(1 / WZ);
    }
    if (on) lyApply(false);
    lyUi();
  }
  function lyClick(e) {
    var b = e.target.closest && e.target.closest('.wik-lybar button, .wik-lytray button'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var a = b.getAttribute('data-ly'), n = b.getAttribute('data-n'), drop = function (l) { return l.filter(function (x) { return x !== n; }); };
    if (a === 'done') lyEdit(false);
    else if (a === 'reset') lySet({ hide: [], above: [], below: [] }, true);
    else if (a === 'link') {
      lySave(); var url = W.location.href, ok = function () { toast('Link to this view copied'); };
      try { W.navigator.clipboard.writeText(url).then(ok, function () { toast(url); }); } catch (x) { toast(url); }
    }
    else if (a === 'hide') lySet({ hide: LY.hide.concat([n]) }, true);
    else if (a === 'show') lySet({ hide: drop(LY.hide) }, true);
    else if (a === 'only') lySet({ hide: lyFind().filter(function (p) { return p.name !== n && (shown(p.el) || LY.hide.indexOf(p.name) >= 0); }).map(function (p) { return p.name; }) }, true);
    else if (a === 'above') lySet({ above: drop(LY.above).concat([n]), below: drop(LY.below) }, true);
    else if (a === 'below') lySet({ below: drop(LY.below).concat([n]), above: drop(LY.above) }, true);
    else if (a === 'home') lySet({ above: drop(LY.above), below: drop(LY.below) }, true);
  }
  function lyCheck() {                   /* another tab or view of the page: other panels are on the screen */
    if (!isOn() || !lyActive()) return;
    var sig = lyFind().map(function (p) { return p.name + (shown(p.el) ? '+' : '-'); }).join(' ');
    if (sig !== lySig) { lyNoRows = false; lyApply(false); lyUi(); }
  }
  function lyPresent(on) {
    if (!lyEnabled()) return;
    if (!on) { if (lyMode) { lyMode = false; B.classList.remove('wik-lay'); } }
    lyApply(false); lySave(); lyUi();
  }
  function lyInit() {
    if (!lyEnabled()) return;
    lyRead();
    D.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.wik-lybar, .wik-lytray')) { lyClick(e); return; }
      if (isOn() && lyActive()) { clearTimeout(lyT); lyT = setTimeout(lyCheck, 180); }
    }, true);
    D.addEventListener('change', function () { if (isOn() && lyActive()) { clearTimeout(lyT); lyT = setTimeout(lyCheck, 180); } }, true);
    W.addEventListener('resize', function () { if (lyMode) kraf(lyPlace); });
    /* panels that come, go or are built again while the page runs (another example, a tab, a late start) */
    if (typeof MutationObserver === 'function') new MutationObserver(function () {
      if (!isOn() || !lyActive()) return;
      clearTimeout(lyT); lyT = setTimeout(function () { try { lyCheck(); } catch (e) {} }, 90);
    }).observe(lyRoot(), { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    /* Esc leaves the layout mode first (before the page or the kit leave the presentation view) */
    W.addEventListener('keydown', function (e) { if (lyMode && e.key === 'Escape') { lyEdit(false); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  WK.layout = {
    panels: function () { return lyFind().map(function (p) { return { name: p.name, label: lyLabel(p), shown: shown(p.el), hidden: LY.hide.indexOf(p.name) >= 0, ghost: !!p.el.closest('[data-wik-ghost]'), row: lyHome.has(p.el) ? p.el.parentNode.getAttribute('data-wik-row') : '', movable: !lyNoRows && !lyFixed.has(p.el) && !p.more, input: p.el.classList.contains('wik-inputs'), el: p.el }; }); },
    get: function () { return { hide: LY.hide.slice(), above: LY.above.slice(), below: LY.below.slice() }; },
    set: function (o) { lySet(o, false); },
    reset: function () { lySet({ hide: [], above: [], below: [] }, false); },
    edit: function (on) { lyEdit(on !== false); }
  };

  /* ── start ──────────────────────────────────────────────────────────────── */
  var lateDone = false;
  function late() {
    if (lateDone) return; lateDone = true;
    /* Chrome now and then keeps the fallback face in a <select> that was drawn before its web font arrived:
       lay the selects out once more now that the fonts are there */
    try { $$('select').forEach(function (e) { var d = e.style.display; e.style.display = 'none'; void e.offsetWidth; e.style.display = d; }); } catch (e) {}
    try { list(CFG.split && CFG.split.v).forEach(initVsplit); list(CFG.split && CFG.split.h).forEach(initHsplit); } catch (e) { if (W.console) console.warn('wi-kit split:', e); }
    try { list(CFG.bar).forEach(initBar); } catch (e) { if (W.console) console.warn('wi-kit bar:', e); }
    if (!OWN) { try { hideForPresent(); } catch (e) {} }
    else if (wantsPresent() && !isOn()) setPresent(true);
    try { fixDelayLabels(); } catch (e) {}
    /* the panels have their final captions and code now: names are fixed from here on */
    try {
      lyNamed = true; lyCount = lyEnabled() ? lyFind().length : 0; if (isOn() && lyActive()) { lyApply(false); lySave(); }
      [500, 1500, 3500].forEach(function (ms) { setTimeout(function () { try { lyCount = lyEnabled() ? lyFind().length : 0; lyCheck(); } catch (e) {} }, ms); });   /* pages that build their panels late */
    } catch (e) { if (W.console) console.warn('wi-kit layout:', e); }
    sync();
    /* last: when the fonts are there (text heights) and the page has drawn itself */
    var go = function () { setTimeout(function () { try { stInit(); } catch (e) { if (W.console) console.warn('wi-kit steady:', e); } }, 60); };
    /* and when MathJax has typeset the page (at most 4 s): text measured as raw TeX would reserve too much room */
    var mjWait = function () {
      var M = W.MathJax, t0 = Date.now();
      if (!M || !(M.startup || M.loader || M.tex)) return go();
      (function look() {
        var m = W.MathJax;
        if (m && m.startup && m.startup.promise && m.startup.document) { var done = false, f = function () { if (!done) { done = true; setTimeout(go, 120); } }; m.startup.promise.then(f, f); setTimeout(f, 4000 - (Date.now() - t0)); return; }
        if (Date.now() - t0 > 4000) return go();
        setTimeout(look, 50);
      })();
    };
    if (D.fonts && D.fonts.ready && D.fonts.ready.then) D.fonts.ready.then(mjWait, mjWait); else mjWait();
  }
  function init() {
    var css = CFG.css || '';
    if (!OWN) ['.opbar'].concat(list(CFG.collapse)).forEach(function (s) {
      css += 'body.present ' + s + ':not(:has(> :not(.hide-p):not([hidden]):not([style*="display:none"]):not([style*="display: none"]))){display:none!important}';
    });
    if (css) { var st = D.createElement('style'); st.id = 'wi-kit-page-css'; st.textContent = css; D.head.appendChild(st); }
    if (OWN) { try { hideForPresent(true); } catch (e) {} }
    if (!OWN) { try { hideForPresent(); addPresButton(); } catch (e) { if (W.console) console.warn('wi-kit present:', e); } }
    if (typeof MutationObserver === 'function') new MutationObserver(onPresentChange).observe(B, { attributes: true, attributeFilter: ['class'] });
    D.addEventListener('keydown', function (e) {
      if (OWN || !isOn() || e.key !== 'Escape' || isField(e.target)) return;
      setPresent(false); e.preventDefault();
    });
    try { initUrl(); } catch (e) { if (W.console) console.warn('wi-kit url:', e); uReady = true; }
    try { lyInit(); } catch (e) { if (W.console) console.warn('wi-kit layout:', e); LYC = false; }
    if (!OWN && wantsPresent()) { B.classList.add(PCLS); if (CFG.alsoClass) B.classList.add(CFG.alsoClass); setTimeout(function () { try { W.dispatchEvent(new Event('resize')); } catch (e) {} }, 60); }
    onPresentChange();
    var wait = CFG.lateDelay == null ? 80 : CFG.lateDelay;
    if (D.readyState === 'complete') setTimeout(late, wait); else W.addEventListener('load', function () { setTimeout(late, wait); });
    setTimeout(late, 2500);
  }
  Object.assign(WK, { act: act, pick: pick, setPresent: setPresent, isOn: isOn, setLock: setLock, saveUrl: saveUrl, sync: sync, config: CFG, version: '2.0',
              state: function () { return U ? readAll() : {}; }, urlReady: function () { return uReady; },
              steady: function (again) { if (again) { stSig = null; stStart(); } return { on: !!SO, mode: stMode, blocks: Object.keys(stMax).length, measured: stTicks }; } });
  init();
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
