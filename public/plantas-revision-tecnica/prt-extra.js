/* SharkAutos · Plantas de revisión técnica: vencimiento por patente, fila en vivo y días con menos fila (02-12-2026) */
(function () {
  var SB = 'https://whdkimkojooargvpzcjg.supabase.co/rest/v1/rpc/';
  var KEY = 'sb_publishable_j6e764Oo5um87duDPcWA2g_CkQarsyO';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIGITO_MES = { 9: 0, 0: 1, 1: 3, 2: 4, 3: 5, 4: 6, 5: 7, 6: 8, 7: 9, 8: 10 };
  // Señales en vivo públicas de cada empresa (se abren en su sitio oficial)
  var APPLUS = { 'A-1302': 'pintana', 'A-1301': 'quilicura', 'B-1334': 'quinta', 'B-1335': 'sanjoaquin', 'B-1336': 'sanramon', 'AB0535': 'sanantonio', 'AB0910': 'temuco', 'AB0911': 'victoria', 'AB0835': 'hualpen', 'AB0836': 'tome' };
  var DEKRA = { 'B-1355': 'independencia', 'B-1354': 'reina', 'A-1315': 'pudahuel', 'A-1317': 'renca', 'A-1316': 'sanbernardo', 'AB1601': 'chillan', 'AB0829': 'coronel' };
  var SGS = ['B-1353', 'B-1350', 'B-1352', 'B-1351', 'B-1349'];
  var CHRT_COMUNAS = ['quilicura', 'penalolen', 'la pintana', 'san antonio', 'valparaiso', 'rancagua', 'litueche', 'talca', 'linares', 'licanten'];
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
  function camara(p) {
    if (!p) return null;
    if (APPLUS[p.c]) return { url: 'https://www.applusprt.cl/#/se%C3%B1ales/' + APPLUS[p.c], de: 'Applus' };
    var o = norm(p.o), m = norm(p.m);
    if (o.indexOf('chilena de revisiones') >= 0 && CHRT_COMUNAS.some(function (c) { return m.indexOf(c) >= 0; })) return { url: 'https://chrt.cl/senal-en-vivo/', de: 'Chilena de Revisiones Técnicas' };
    if (o.indexOf('san damaso') >= 0) return { url: 'https://sandamaso.cl/streaming', de: 'San Dámaso' };
    if (DEKRA[p.c]) return { url: 'https://www.dekraprt.cl/es/' + DEKRA[p.c] + '/', de: 'Dekra' };
    if (o.indexOf('sgs') >= 0 && SGS.indexOf(p.c) >= 0) return { url: 'https://www.revisionestecnicas.cl/camaras', de: 'SGS' };
    if (p.c === 'AB0537') return { url: 'https://moodyrevisionestecnicas.cl/camaras-losandes/', de: 'Moody' };
    return null;
  }
  function rpc(fn, body) {
    return fetch(SB + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  // 02-12-2026: se mide qué usan en esta página (se ve en el centro de certificados, pestaña «Mi web»)
  function ev(t) { try { fetch('https://whdkimkojooargvpzcjg.supabase.co/functions/v1/sharkautos-visita', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tipo: t, ruta: location.pathname, ref: document.referrer }) }).catch(function () {}); } catch (e) {} }
  var VISTAS = {};
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.sv-vivo')) ev('prt_fila'); });
  function fecha(s) { var p = String(s).split('-'); return +p[2] + ' de ' + MESES[+p[1] - 1] + ' de ' + p[0]; }
  function miles(n) { return Math.abs(n).toLocaleString('es-CL'); }

  var css = document.createElement('style');
  css.textContent =
    '.sv-band{background:#fff;padding:34px 0 10px}.sv-box{display:grid;grid-template-columns:1.1fr 1fr;gap:28px;align-items:center;background:linear-gradient(135deg,#0b2552,#081a3a);border-radius:24px;padding:30px;color:#fff;box-shadow:0 18px 40px rgba(8,26,58,.18)}' +
    '.sv-box h2{color:#fff;margin:0 0 6px;font-size:28px;line-height:1.15}.sv-box p{margin:0;color:#c5d3ef;font-size:17px}' +
    '.sv-f{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;align-items:center}.sv-placa{position:relative;background:#fff;border:3px solid #111;border-radius:10px;padding:15px 10px 4px;width:200px}' +
    '.sv-placa:before{content:"CHILE";position:absolute;top:3px;left:0;right:0;text-align:center;font:700 8px/1 Arial;letter-spacing:.4em;color:#111}' +
    '.sv-placa input{border:0;outline:0;width:100%;text-align:center;font:800 28px/1.1 "Arial Narrow",Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:none;padding:0;color:#111}' +
    '.sv-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 26px;border-radius:999px;border:0;background:#e8602c;color:#fff;font-family:inherit;font-weight:700;font-size:17px;line-height:1;cursor:pointer;box-shadow:0 8px 18px rgba(232,96,44,.3);text-decoration:none;white-space:nowrap}.sv-btn:hover{background:#d14f1d}' +
    '.sv-res{background:rgba(255,255,255,.07);border-radius:18px;padding:22px;min-height:150px;display:flex;flex-direction:column;justify-content:center;gap:8px}' +
    '.sv-res .n{font-size:54px;font-weight:900;line-height:1}.sv-res .n.ok{color:#5ee0a6}.sv-res .n.mal{color:#ff8a6a}.sv-res .n.am{color:#ffc94a}.sv-res b{color:#fff}.sv-res small{color:#c5d3ef;font-size:15px}.sv-res .sv-btn{align-self:flex-start;margin-top:8px}' +
        '.sv-extra{margin-top:16px;padding-top:16px;border-top:1px solid #e3e8f0}.sv-vivo{display:flex;align-items:center;gap:10px;width:100%;justify-content:center;min-height:46px;border-radius:999px;background:#081a3a;color:#fff!important;font-weight:700;text-decoration:none;margin-bottom:14px}' +
    '.sv-vivo i{width:10px;height:10px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 4px rgba(255,77,77,.25);animation:svp 1.4s infinite}@keyframes svp{50%{box-shadow:0 0 0 8px rgba(255,77,77,0)}}' +
    '.sv-fl h4{margin:0 0 4px;font-size:16px;color:#081a3a}.sv-fl p{margin:0 0 12px;font-size:14px;color:#53627a}.sv-bars{display:flex;align-items:flex-end;gap:6px;height:90px}' +
    '.sv-bars div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px}.sv-bars i{display:block;width:100%;max-width:34px;border-radius:7px 7px 3px 3px;background:#c9d8f3}.sv-bars div.min i{background:linear-gradient(180deg,#2cc58a,#14915f)}.sv-bars div.max i{background:linear-gradient(180deg,#ff9a62,#e8602c)}.sv-bars span{font-size:12px;color:#53627a;font-weight:700}' +
    '.sv-tip{margin-top:10px;font-size:14px;color:#0f1b2d;background:#f4f7fc;border-radius:12px;padding:10px 12px}' +
    '@media(max-width:820px){.sv-box{grid-template-columns:1fr;padding:22px;gap:18px}.sv-box h2{font-size:24px}.sv-placa{width:100%}.sv-f .sv-btn{width:100%}.sv-res .n{font-size:44px}}';
  document.head.appendChild(css);

  /* ---------- 1. ¿Cuándo vence su revisión técnica? ---------- */
  var hero = document.querySelector('#prt .p-hero');
  if (hero) {
    var band = document.createElement('section');
    band.className = 'sv-band';
    band.innerHTML = '<div class="in"><div class="sv-box"><div><h2>¿Cuándo vence su revisión técnica?</h2><p>Escriba la patente y le decimos cuántos días le quedan, según el registro oficial de revisiones técnicas.</p>' +
      '<form class="sv-f" id="sv-form"><div class="sv-placa"><input id="sv-pat" maxlength="6" placeholder="ABCD12" aria-label="Patente" autocomplete="off"></div><button class="sv-btn" type="submit">Consultar</button></form></div>' +
      '<div class="sv-res" id="sv-res"><b>Así de simple</b><small>También le mostramos qué días hay menos fila en cada planta y cuáles tienen cámara en vivo.</small></div></div></div>';
    hero.parentNode.insertBefore(band, hero.nextSibling);
    var inp = band.querySelector('#sv-pat'), res = band.querySelector('#sv-res');
    inp.addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    band.querySelector('#sv-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var p = inp.value;
      if (p.length < 5) { res.innerHTML = '<b>Revise la patente</b><small>Debe tener 5 o 6 caracteres, por ejemplo ABCD12.</small>'; return; }
      res.innerHTML = '<small>Buscando…</small>';
      ev('prt_vence');
      rpc('sa_revision_vence', { p_patente: p }).then(function (d) {
        var dig = (p.match(/(\d)(?!.*\d)/) || [])[1], mes = dig != null ? DIGITO_MES[+dig] : null;
        var cal = mes != null ? '<small>Por el último dígito (' + dig + ') le corresponde en <b>' + MESES[mes] + '</b>.</small>' : '';
        var cta = '<a class="sv-btn" href="/">Ver el historial de esta patente</a>';
        if (!d || !d.encontrada) {
          res.innerHTML = '<b>No encontramos una revisión aprobada para ' + p + '</b>' + (cal || '<small>Revise el calendario por dígito de su patente.</small>') + cta;
          return;
        }
        var n = d.dias, cls = n < 0 ? 'mal' : (n <= 30 ? 'am' : 'ok');
        var txt = n < 0 ? 'días vencida' : (n === 0 ? 'vence hoy' : (n === 1 ? 'día para que venza' : 'días para que venza'));
        res.innerHTML = '<div class="n ' + cls + '">' + (n === 0 ? '¡Hoy!' : miles(n)) + '</div><b>' + (n === 0 ? 'Su revisión técnica vence hoy' : txt.charAt(0).toUpperCase() + txt.slice(1)) + '</b>' +
          '<small>' + (n < 0 ? 'Venció el ' : 'Vence el ') + fecha(d.vence) + '. Última aprobación: ' + fecha(d.ultima) + (d.planta ? ' en ' + d.planta : '') + '.</small>' + (n < 0 ? '<small>Circular con la revisión vencida es una infracción grave.</small>' : '') + cta;
        try { if (window.gtag) gtag('event', 'consulta_vencimiento_rt'); } catch (x) {}
      });
    });
  }

  /* ---------- 2 y 3. Fila en vivo y días con menos fila en la ficha de cada planta ---------- */
  var FLUJO = null, DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  rpc('sa_prt_flujo').then(function (d) { FLUJO = d || {}; pintar(); });
  function planta() {
    var det = document.querySelector('#p-det .o'); if (!det || !window.__D) return null;
    var m = det.textContent.match(/código\s+([A-Z0-9-]+)/i); if (!m) return null;
    return window.__D.filter(function (x) { return x.c === m[1]; })[0] || null;
  }
  function pintar() {
    var det = document.querySelector('#p-det'), x = det && det.querySelector('.x'); if (!x) return;
    var p = planta(), old = x.querySelector('.sv-extra'); if (old) old.remove(); if (!p) return;
    if (!VISTAS[p.c]) { VISTAS[p.c] = 1; ev('prt_planta'); }
    var cam = camara(p), f = FLUJO && FLUJO[p.c], h = '';
    if (cam) h += '<a class="sv-vivo" href="' + cam.url + '" target="_blank" rel="noopener"><i></i>Ver fila en vivo</a>';
    if (f && f.d) {
      var dd = f.d.slice(1, 7), tot = dd.reduce(function (a, b) { return a + b; }, 0);
      if (tot >= 60) {
        var lv = dd.slice(0, 5), mx = Math.max.apply(null, dd), iMin = lv.indexOf(Math.min.apply(null, lv)), iMax = lv.indexOf(Math.max.apply(null, lv));
        var s = f.s || [0, 0, 0, 0], fin = s[3] / 10 * 7 > Math.max(s[0], s[1], s[2]); // última parte del mes tiene ~10 días
        h += '<div class="sv-fl"><h4>Días con menos fila</h4><p>Autos atendidos por día, según las revisiones técnicas de esta planta en los últimos 2 años.</p><div class="sv-bars">' +
          dd.map(function (v, i) { return '<div class="' + (i === iMin ? 'min' : (i === iMax ? 'max' : '')) + '"><i style="height:' + Math.max(8, Math.round(v / mx * 100)) + '%"></i><span>' + DIAS[i + 1] + '</span></div>'; }).join('') +
          '</div><div class="sv-tip">De lunes a viernes, conviene ir el <b>' + DIAS_L[iMin + 1] + '</b>; el <b>' + DIAS_L[iMax + 1] + '</b> es el día más lleno.' + (fin ? ' Evite los últimos días del mes: es cuando más autos llegan.' : '') + '</div></div>';
      }
    }
    if (!h) return;
    var e = document.createElement('div'); e.className = 'sv-extra'; e.innerHTML = h;
    var ven = x.querySelector('.p-venta'); if (ven) x.insertBefore(e, ven); else x.appendChild(e);
  }
  var det = document.querySelector('#p-det');
  if (det) new MutationObserver(function () { if (!det.querySelector('.sv-extra')) pintar(); }).observe(det, { childList: true, subtree: true });
})();
