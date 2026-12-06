/* SharkAutos - PDF del informe por bloques (sin cortar textos ni fotos) */
(function () {
  var ANCHO_VISTA = 1100;   // el PDF siempre se arma con el diseño de computador
  var ANCHO_HOJA = 900;     // ancho de la hoja dentro del PDF (px CSS)
  var MM_ANCHO = 190, MM_MX = 10, MM_TOP = 12, MM_BOT = 14;
  var PX_MM = MM_ANCHO / ANCHO_HOJA;
  var ALTO_PAG = Math.floor((297 - MM_TOP - MM_BOT) / PX_MM); // alto útil en px CSS
  var ESCALA = 2;

  function cargar(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  function libs() {
    var p = [];
    if (!window.html2canvas) p.push(cargar('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'));
    if (!(window.jspdf && window.jspdf.jsPDF)) p.push(cargar('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'));
    return Promise.all(p);
  }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Documento aparte, siempre con ancho de computador: así el PDF sale igual desde PC y celular
  function armarMarco() {
    return new Promise(function (ok) {
      var f = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true');
      f.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + ANCHO_VISTA + 'px;height:1400px;border:0;visibility:hidden';
      document.body.appendChild(f);
      // estilos tal como están cargados (incluye los que el sitio agrega con JavaScript)
      var css = '';
      [].forEach.call(document.styleSheets, function (sh) {
        var rs = null;
        try { rs = sh.cssRules; } catch (e) { rs = null; }
        if (rs) { var t = ''; for (var k = 0; k < rs.length; k++) t += rs[k].cssText + '\n'; css += '<style>' + t.replace(/<\/style/gi, '<\\/style') + '</style>'; }
        else if (sh.href) css += '<link rel="stylesheet" href="' + sh.href + '">';
      });
      var inf = document.getElementById('informe').cloneNode(true);
      // colores y medidas definidos fuera del informe (variables CSS heredadas)
      var vivo = document.getElementById('informe'), cs = getComputedStyle(vivo);
      for (var v = 0; v < cs.length; v++) if (cs[v].indexOf('--') === 0) inf.style.setProperty(cs[v], cs.getPropertyValue(cs[v]));
      [].forEach.call(inf.querySelectorAll('.inf-barra,script'), function (n) { n.remove(); });
      [].forEach.call(inf.querySelectorAll('img'), function (im) { im.loading = 'eager'; im.removeAttribute('loading'); if (im.getAttribute('src')) im.src = im.src; });
      var d = f.contentDocument;
      d.open();
      d.write('<!DOCTYPE html><html lang="es" style="' + (document.documentElement.getAttribute('style') || '') + '"><head><meta charset="utf-8"><base href="' + location.origin + '/">' + css +
        '<style>html,body{background:#fff!important;margin:0}#informe{width:' + ANCHO_HOJA + 'px!important;max-width:none!important;margin:0!important;padding:0!important}' +
        '#informe .inf-hoja{width:' + ANCHO_HOJA + 'px!important;max-width:none!important;margin:0!important;box-shadow:none!important}</style></head>' +
        '<body class="' + document.body.className + '"></body></html>');
      d.close();
      d.body.appendChild(d.importNode(inf, true));
      var una = false;
      var listo = function () {
        if (una) return; una = true;
        var imgs = [].slice.call(d.images);
        Promise.all(imgs.map(function (im) {
          if (im.complete && im.naturalWidth) return im.decode ? im.decode().catch(function () {}) : null;
          return new Promise(function (r) { im.onload = im.onerror = r; setTimeout(r, 8000); });
        })).then(function () { return d.fonts && d.fonts.ready; }).then(function () { return espera(300); }).then(function () { ok(f); });
      };
      setTimeout(listo, 150);
    });
  }

  // Elementos que no se pueden partir: textos, fotos, dibujos
  function atomos(el) {
    var base = el.getBoundingClientRect().top, out = [];
    var todos = el.querySelectorAll('*');
    for (var i = 0; i < todos.length; i++) {
      var n = todos[i], t = n.tagName;
      var es = t === 'IMG' || t === 'svg' || t === 'SVG' || t === 'CANVAS' || t === 'TR' || t === 'LI';
      if (!es) {
        for (var c = n.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) { es = true; break; }
      }
      var r = n.getBoundingClientRect();
      if (!es && r.height >= 16 && r.height <= 620) {
        // tarjetas, recuadros y fondos de color: se mueven enteros, nunca se parten
        var st = (n.ownerDocument.defaultView || window).getComputedStyle(n);
        var fondo = st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent' && st.backgroundColor !== 'rgb(255, 255, 255)';
        var borde = parseFloat(st.borderTopWidth) > 0 || parseFloat(st.borderBottomWidth) > 0 || parseFloat(st.borderLeftWidth) > 2;
        var sombra = st.boxShadow && st.boxShadow !== 'none';
        if (fondo || borde || sombra) es = true;
      }
      if (!es) continue;
      if (r.height < 1) continue;
      out.push([r.top - base, r.bottom - base]);
    }
    return out;
  }
  // Mejor corte seguro (en px) no mayor que "max"
  function corte(at, max, min) {
    var cands = [];
    at.forEach(function (a) { cands.push(Math.ceil(a[1]) + 2, Math.floor(a[0]) - 2, a[1], a[0]); });
    cands.sort(function (a, b) { return b - a; });
    for (var i = 0; i < cands.length; i++) {
      var y = cands[i];
      if (y > max || y < min) continue;
      var ok = true;
      for (var j = 0; j < at.length; j++) if (at[j][0] < y - 0.5 && at[j][1] > y + 0.5) { ok = false; break; }
      if (ok) return y;
    }
    return -1;
  }

  // Último recurso (bloque más alto que una página): cortar entre líneas de texto, nunca a mitad de una línea, foto o fila
  function finos(el) {
    var base = el.getBoundingClientRect().top, d = el.ownerDocument, duros = [], lin = [];
    [].forEach.call(el.querySelectorAll('img,svg,canvas,tr'), function (n) { var r = n.getBoundingClientRect(); if (r.height > 0) duros.push([r.top - base, r.bottom - base]); });
    var w = d.createTreeWalker(el, 4), t, rg = d.createRange();
    while ((t = w.nextNode())) {
      if (!t.nodeValue.trim()) continue;
      rg.selectNodeContents(t);
      var rs = rg.getClientRects();
      for (var k = 0; k < rs.length; k++) if (rs[k].height > 0) lin.push([rs[k].top - base, rs[k].bottom - base]);
    }
    return { duros: duros, lin: lin };
  }
  function corteFino(F, ini, max, min) {
    var todo = F.lin.concat(F.duros), cands = [];
    todo.forEach(function (a) { cands.push(a[1] + 1, a[0] - 1); });
    cands.sort(function (a, b) { return b - a; });
    for (var i = 0; i < cands.length; i++) {
      var y = cands[i] - ini;
      if (y > max || y < min) continue;
      var ok = true;
      for (var j = 0; j < todo.length; j++) if (todo[j][0] - ini < y - 0.5 && todo[j][1] - ini > y + 0.5) { ok = false; break; }
      if (ok) return y;
    }
    return -1;
  }

  window.ivPDF = function (patente, b, respaldo, soloCalcular, devolver) { var ejemplo = !!window.IV_EJEMPLO; if (ejemplo) patente = 'FC••65';
    var txt = b ? b.textContent : '';
    if (b) { b.disabled = true; b.textContent = 'Preparando PDF…'; }
    var velo = document.createElement('div');
    velo.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(255,255,255,.96);display:grid;place-items:center;font:600 17px Figtree,Arial,sans-serif;color:#081a3a;text-align:center;padding:20px';
    velo.textContent = 'Preparando su PDF…';
    document.body.appendChild(velo);
    var marco = null;
    var fin = function () { if (b) { b.disabled = false; b.textContent = txt; } velo.remove(); if (marco) setTimeout(function () { marco.remove(); }, 500); };

    return libs().then(armarMarco).then(function (f) {
      marco = f;
      var d = f.contentDocument, W = f.contentWindow;
      // html2canvas dibuja mejor los textos letra a letra (evita letras montadas)
      [].forEach.call(d.querySelectorAll('*'), function (e) { if (W.getComputedStyle(e).letterSpacing === 'normal') e.style.letterSpacing = '0.01px'; });
      var hoja = d.querySelector('.inf-hoja'); [].forEach.call(hoja.querySelectorAll('[data-html2canvas-ignore], .sa-util, .ipd-sec'), function (e) { e.remove(); }); // 22-11-2026: lo que html2canvas no dibuja (y los documentos, que van al final como PDF reales) se quita antes de medir; si no, los cortes y los enlaces quedaban corridos // 18-11-2026: en el PDF solo va la hoja del informe: se quita lo que haya encima (aviso de documentos, botones), que corría el dibujo hacia abajo y dejaba fuera el encabezado
    (function () { var n = hoja; while (n && n !== d.body) { var p = n.previousElementSibling; while (p) { var q = p.previousElementSibling; if (!/^(STYLE|SCRIPT|LINK)$/.test(p.tagName)) p.remove(); p = q; } n = n.parentElement; } })();
      // 18-11-2026: el menú de versión no sirve en papel: si el cliente eligió una, el PDF trae ese valor exacto; si no, el rango
      (function () { var ts = document.getElementById('tas-sel'), tsd = d.getElementById('tas-sel'); if (!tsd) return; if (ts && ts.value !== '' && W.ivTasVer) { tsd.value = ts.value; W.ivTasVer(tsd); } var tv = tsd.closest('.tas-ver'); if (tv) tv.remove(); })();
      // 18-11-2026: html2canvas no respeta object-fit y estiraba las ilustraciones: cada imagen se dibuja con su proporción real, centrada en su espacio
      (function () {
        var nat = {}; [].forEach.call(document.querySelectorAll('img'), function (o) { if (o.naturalWidth) nat[o.currentSrc || o.src] = [o.naturalWidth, o.naturalHeight]; });
        [].forEach.call(d.querySelectorAll('img'), function (im) {
          var cs = W.getComputedStyle(im), fit = cs.objectFit; if (fit !== 'contain' && fit !== 'cover') return;
          var n = im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : nat[im.currentSrc || im.src]; if (!n || !n[0] || !n[1]) return;
          var w = im.clientWidth, h = im.clientHeight; if (!w || !h) return;
          var r = n[0] / n[1], fw, fh;
          if ((fit === 'contain') === (w / h > r)) { fh = h; fw = h * r; } else { fw = w; fh = w / r; }
          if (Math.abs(fw - w) < 1 && Math.abs(fh - h) < 1) return;
          if (fit === 'contain') {
            var px = function (v) { return parseFloat(v) || 0; };
            im.style.cssText += ';box-sizing:content-box;object-fit:fill;max-width:none;max-height:none;min-width:0;min-height:0;flex:none;width:' + fw + 'px;height:' + fh + 'px;margin:' + (px(cs.marginTop) + (h - fh) / 2) + 'px ' + (px(cs.marginRight) + (w - fw) / 2) + 'px ' + (px(cs.marginBottom) + (h - fh) / 2) + 'px ' + (px(cs.marginLeft) + (w - fw) / 2) + 'px';
          } else {
            var cj = d.createElement('span'); cj.style.cssText = 'display:' + (cs.display === 'inline' ? 'inline-block' : cs.display) + ';overflow:hidden;position:relative;flex:none;width:' + w + 'px;height:' + h + 'px;border-radius:' + cs.borderRadius + ';margin:' + cs.margin + ';vertical-align:' + cs.verticalAlign;
            im.parentNode.insertBefore(cj, im); cj.appendChild(im);
            im.style.cssText += ';position:absolute;left:' + (w - fw) / 2 + 'px;top:' + (h - fh) / 2 + 'px;width:' + fw + 'px;height:' + fh + 'px;max-width:none;max-height:none;margin:0;object-fit:fill;border-radius:0';
          }
        });
      })();
      // 18-11-2026: en el PDF no sirve «copiar patente»: se muestra el enlace directo a Auto Seguro
      [].forEach.call(d.querySelectorAll('.as-btn,.as-pasos'), function (e) { e.style.display = 'none'; });
      [].forEach.call(d.querySelectorAll('.as-pdf'), function (e) { e.style.display = 'block'; });
      var R = hoja.getBoundingClientRect(), H0 = R.top, TOT = Math.ceil(R.height);
      // 1) zonas que no se pueden cortar: textos, fotos, dibujos, filas
      var at = atomos(hoja);
      // 2) bloques chicos van enteros; los títulos se quedan con lo que sigue
      var hijos = [];
      if (hoja.querySelector('.inf-top')) hijos.push(hoja.querySelector('.inf-top'));
      [].forEach.call(hoja.querySelector('.inf-cuerpo').children, function (c) { if (c.offsetHeight > 0 && W.getComputedStyle(c).display !== 'none') hijos.push(c); });
      var zonasT = [];   // 22-11-2026: zonas título+contenido; el corte fino nunca cae dentro
      hijos.forEach(function (c, k) {
        var r = c.getBoundingClientRect(), t = r.top - H0, h = r.height;
        if (h <= 320) at.push([t, t + h]);
        if (/^H[1-4]$/.test(c.tagName) && hijos[k + 1]) {
          var n = hijos[k + 1].getBoundingClientRect(), fin = Math.min(n.bottom, n.top + 200);
          if (n.height < 150 && hijos[k + 2]) { var n2 = hijos[k + 2].getBoundingClientRect(); fin = Math.min(n2.bottom, n2.top + 200); }
          at.push([t, fin - H0]); zonasT.push([t, fin - H0]);
        }
      });
      // títulos internos (p. ej. «Puntos a revisar») tampoco quedan solos al pie
      [].forEach.call(hoja.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (t) {
        var n = t.nextElementSibling; if (!n) return;
        var r = t.getBoundingClientRect(), q = n.getBoundingClientRect(), fin = Math.min(q.bottom, q.top + 130);
        var n2 = n.nextElementSibling;
        if (q.height < 150 && n2) { var q2 = n2.getBoundingClientRect(); if (q2.height > 0) fin = Math.min(q2.bottom, q2.top + 200); }
        if (r.height > 0 && q.height > 0) { at.push([r.top - H0, fin - H0]); zonasT.push([r.top - H0, fin - H0]); }
      });
      // 3) cortes de página: el punto seguro más bajo que quepa
      var cortes = [0], ini = 0, niveles = [], F = null;
      while (TOT - ini > ALTO_PAG) {
        var rel = at.map(function (a) { return [a[0] - ini, a[1] - ini]; });
        var c = corte(rel, ALTO_PAG, Math.round(ALTO_PAG * 0.55));
        var nivel = 1;
        if (c < 0) { c = corte(rel, ALTO_PAG, 60); nivel = 2; }
        if (c < 0) { F = F || finos(hoja); c = corteFino(F, ini, ALTO_PAG, 60); nivel = 3; }
        if (c < 0) { c = ALTO_PAG; nivel = 4; }
        niveles.push(nivel);
        ini += c; cortes.push(ini);
      }
      cortes.push(TOT);
      window.__ivCortes = cortes.join(',');
      window.__ivNiveles = niveles.join(',');
      if (soloCalcular) { var info = { paginas: cortes.length - 1, niveles: niveles, alto: TOT }; fin(); return info; }
      // 4) dibujar la hoja por tramos (pocas pasadas = rápido) y armar las páginas
      var TRAMO = 2200, cache = {};
      var tramo = function (k) {
        if (cache[k]) return Promise.resolve(cache[k]);
        var y0 = k * TRAMO, h = Math.min(TRAMO, TOT - y0);
        return window.html2canvas(hoja, {
          scale: ESCALA, useCORS: true, backgroundColor: '#ffffff', logging: false,
          windowWidth: ANCHO_VISTA, windowHeight: Math.max(1400, TOT + 200), scrollX: 0, scrollY: 0,
          x: R.left, y: H0 + y0, width: Math.ceil(R.width), height: h
        }).then(function (cv) { Object.keys(cache).forEach(function (q) { if (q < k - 1) delete cache[q]; }); cache[k] = cv; return cv; });
      };
      // 18-11-2026: el corte final se elige mirando la imagen ya dibujada: solo se corta en una franja blanca de lado a lado, así nunca queda un texto, recuadro o dibujo partido entre dos hojas
    var limpio = function (y, prev) {
      var lo = Math.max(prev + ALTO_PAG * 0.45, y - 420), hi = Math.floor(y);
      if (hi - lo < 8) return Promise.resolve(y);
      var k0 = Math.floor(lo / TRAMO), k1 = Math.floor((hi - 1) / TRAMO), datos = {};
      var cad = Promise.resolve();
      for (var k = k0; k <= k1; k++) (function (k) { cad = cad.then(function () { return tramo(k); }).then(function (cv) { var y0 = k * TRAMO, a = Math.max(lo, y0), b = Math.min(hi, y0 + TRAMO); var py = Math.floor((a - y0) * ESCALA), ph = Math.max(1, Math.ceil((b - a) * ESCALA)); datos[k] = { a: a, py: py, w: cv.width, d: cv.getContext('2d').getImageData(0, py, cv.width, Math.min(ph, cv.height - py)).data, ph: Math.min(ph, cv.height - py), y0: y0 }; }); })(k);
      return cad.then(function () {
        var blanca = function (r) { var k = Math.floor(r / TRAMO), D = datos[k]; if (!D) return false; var fila = Math.floor((r - D.y0) * ESCALA) - D.py; if (fila < 0 || fila >= D.ph) return false; var m = Math.round(6 * ESCALA), base = fila * D.w * 4; for (var x = m; x < D.w - m; x += 2) { var o = base + x * 4; if (D.d[o] < 245 || D.d[o + 1] < 245 || D.d[o + 2] < 245) return false; } return true; };
        // franjas blancas (de abajo hacia arriba); se prefiere el espacio entre secciones (franja alta) y no el que hay entre líneas de un mismo texto
        var franjas = [], ini2 = -1;
        for (var r = hi - 1; r >= lo - 1; r--) { var ok2 = r >= lo && blanca(r); if (ok2) { if (ini2 < 0) ini2 = r; } else if (ini2 >= 0) { franjas.push([r + 1, ini2]); ini2 = -1; } }
        var minimos = [26, 14, 6];
        for (var m2 = 0; m2 < minimos.length; m2++) { for (var j = 0; j < franjas.length; j++) { var fr = franjas[j], alto2 = fr[1] - fr[0] + 1; if (alto2 >= minimos[m2]) { var yy = fr[0] + Math.min(Math.round(alto2 / 2), 12); if (!zonasT.some(function (z) { return z[0] < yy - 0.5 && z[1] > yy + 0.5; })) return yy; } } }
        return y;
      });
    };
    var refinar = function () {
      var i = 1;
      var paso = function () {
        if (i >= cortes.length - 1) { var u = cortes[cortes.length - 2]; if (TOT - u > ALTO_PAG) cortes.splice(cortes.length - 1, 0, u + ALTO_PAG); else return Promise.resolve(); }
        var prev = cortes[i - 1]; if (cortes[i] > prev + ALTO_PAG) cortes[i] = prev + ALTO_PAG;
        return limpio(cortes[i], prev).then(function (y) { cortes[i] = y; i++; return paso(); });
      };
      return paso().then(function () { window.__ivCortes = cortes.join(','); });
    };
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
      var p = 0;
      var pagina = function () {
        if (p >= cortes.length - 1) return Promise.resolve();
        var a = cortes[p], z = cortes[p + 1], alto = z - a;
        var c = document.createElement('canvas');
        c.width = Math.ceil(R.width) * ESCALA; c.height = Math.max(1, Math.round(alto * ESCALA));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        var k1 = Math.floor(a / TRAMO), k2 = Math.floor((z - 0.01) / TRAMO), cad = Promise.resolve();
        for (var k = k1; k <= k2; k++) (function (k) {
          cad = cad.then(function () { return tramo(k); }).then(function (cv) {
            var y0 = k * TRAMO, desde = Math.max(a, y0), hasta = Math.min(z, y0 + TRAMO);
            g.drawImage(cv, 0, Math.round((desde - y0) * ESCALA), cv.width, Math.round((hasta - desde) * ESCALA),
              0, Math.round((desde - a) * ESCALA), cv.width, Math.round((hasta - desde) * ESCALA));
          });
        })(k);
        return cad.then(function () {
          if (p > 0) doc.addPage();
          doc.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', MM_MX, MM_TOP, MM_ANCHO, alto * PX_MM, undefined, 'FAST');
          p++;
          return pagina();
        });
      };
      // 18-11-2026: logo de SharkAutos arriba en todas las hojas (desde la 2.ª; la 1.ª ya lo trae en su encabezado)
    var LG = null;
    var cargarLogo = function () { return new Promise(function (ok) { var im = new Image(); im.onload = function () { try { var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); LG = { d: cv.toDataURL('image/png'), w: im.naturalWidth, h: im.naturalHeight }; } catch (e) {} ok(); }; im.onerror = function () { ok(); }; im.src = '/img/sharkautos-logo-claro.png?v=3'; setTimeout(ok, 6000); }); };
    return Promise.all([refinar(), cargarLogo()]).then(function () { return pagina(); }).then(function () {
        // 18-11-2026: los enlaces quedan clicables en el PDF (zonas de enlace sobre la imagen de cada hoja)
        try {
          var R2 = hoja.getBoundingClientRect();
          [].forEach.call(hoja.querySelectorAll('a[href]'), function (el) {
            var u = el.href, ha = el.getAttribute('href') || '', ir = null; // 22-11-2026: los enlaces internos (#sección) saltan a la hoja de esa sección dentro del PDF
            if (ha.charAt(0) === '#') { var dst = ha.length > 1 && hoja.ownerDocument.getElementById(ha.slice(1)); if (!dst || !hoja.contains(dst)) return; var ty = dst.getBoundingClientRect().top - R2.top; for (var qq = 0; qq < cortes.length - 1; qq++) if (ty >= cortes[qq] && ty < cortes[qq + 1]) { ir = qq + 1; break; } if (!ir) return; }
            else if (!/^(https?:|tel:|mailto:)/.test(u)) return;
            [].forEach.call(el.getClientRects(), function (r) {
              if (!r.width || !r.height) return;
              var y = r.top - R2.top, pg = -1;
              for (var q = 0; q < cortes.length - 1; q++) if (y >= cortes[q] && y < cortes[q + 1]) { pg = q; break; }
              if (pg < 0) return;
              doc.setPage(pg + 1);
              doc.link(MM_MX + (r.left - R2.left) * PX_MM, MM_TOP + (y - cortes[pg]) * PX_MM, r.width * PX_MM, r.height * PX_MM, ir ? { pageNumber: ir } : { url: u });
            });
          });
        } catch (e) { console.warn('enlaces pdf', e); }
        var n = doc.getNumberOfPages();
        for (var q = 1; q <= n; q++) {
          doc.setPage(q); if (q > 1 && LG) { var hl = 6.2, wl = hl * LG.w / LG.h; doc.addImage(LG.d, 'PNG', MM_MX, 3.2, wl, hl); doc.setDrawColor(227, 232, 240); doc.setLineWidth(0.2); doc.line(MM_MX, 10.6, 210 - MM_MX, 10.6); doc.setFontSize(7.5); doc.setTextColor(120, 128, 140); doc.text('Informe de vehículo · ' + patente, 210 - MM_MX, 7.6, { align: 'right' }); } doc.setFontSize(7.5); doc.setTextColor(120, 128, 140);
          doc.text('SharkAutos · Informe ' + patente, MM_MX, 297 - 6);
          doc.text('Página ' + q + ' de ' + n, 210 - MM_MX, 297 - 6, { align: 'right' });
        }
        var bl = doc.output('blob');
        window.__ultimoPdf = bl;
        if (devolver) { fin(); return bl; }
        var u = URL.createObjectURL(bl), a = document.createElement('a');
        a.href = u; a.download = ejemplo ? 'Informe_ejemplo_SharkAutos.pdf' : 'Informe_' + patente + '_SharkAutos.pdf';
        document.body.appendChild(a); a.click();
        setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000);
        fin();
      });
    }).catch(function (e) {
      window.__ivPdfError = String(e && e.message || e);
      fin();
      if (devolver) throw e;
      if (respaldo) respaldo();
    });
  };
})();
