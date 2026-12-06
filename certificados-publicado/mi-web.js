/* SharkAutos · Centro de certificados · pestaña «Mi web» (02-12-2026, pedido de David)
   Qué hacen las personas en sharkautos.cl: qué páginas visitan, por dónde entran, qué usan, qué blog leen y a qué hora.
   Datos: función sharkautos_web (Supabase), por la Edge Function sharkautos-config (op «web», mismo permiso que «Mis ventas»). */
(function () {
  var C = window.__CERT; if (!C) return;
  var app = C.app, esc = C.esc;
  var URL_CFG = 'https://whdkimkojooargvpzcjg.supabase.co/functions/v1/sharkautos-config';
  var DIAS = 30, CACHE = {}, VER_TODAS = false;
  try { DIAS = Number(localStorage.getItem('sa_web_dias')) || 30; } catch (e) {}
  if ([7, 30, 90].indexOf(DIAS) < 0) DIAS = 30;

  var ICO = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';

  /* ---------- nombres de las páginas ---------- */
  var NOMBRES = {
    '/': 'Portada · buscador de patente', '/quienes-somos/': 'Quiénes somos', '/revisar-kilometraje/': 'Revisar kilometraje',
    '/permiso-de-circulacion/': 'Permiso de circulación', '/auto-chocado-o-rematado/': 'Auto chocado o rematado', '/app/': 'Instalar la app',
    '/informe-por-patente/': 'Informe por patente', '/patenteschile/': 'Buscador antiguo (sharkazul.com)', '/plantas-revision-tecnica/': 'Plantas de revisión técnica',
    '/empresas/': 'Empresas', '/comparar/': 'Comparador de autos', '/revision-pre-compra/': 'Revisión pre-compra', '/blog/': 'Portada del blog',
    '/blog/auto-importado-chocado/': 'Auto importado chocado', '/blog/de-que-ano-es-mi-patente/': '¿De qué año es mi patente?',
    '/blog/kilometraje-adulterado/': 'Kilometraje adulterado', '/blog/comprar-auto-en-remate/': 'Comprar un auto en remate',
    '/blog/perdida-total-auto/': 'Pérdida total de un auto', '/blog/sacar-auto-zona-franca-santiago/': 'Sacar un auto de Zona Franca a Santiago',
    '/blog/como-revisar-el-vin/': 'Cómo revisar el VIN', '/blog/como-saber-la-version-del-auto/': 'Cómo saber la versión del auto',
    '/blog/pais-de-origen-por-vin/': 'País de origen por el VIN', '/blog/autos-usados-iquique-arica/': 'Autos usados de Iquique y Arica',
    '/blog/auto-de-flota-o-rent-a-car/': 'Auto de flota o rent a car', '/blog/historial-de-propietarios/': 'Historial de propietarios',
    '/blog/comprar-auto-iquique-arica/': 'Comprar auto en Iquique o Arica', '/blog/que-es-el-cav/': '¿Qué es el CAV?',
    '/blog/revision-tecnica-rechazo/': 'Rechazo en la revisión técnica', '/blog/multas-de-transito-auto-usado/': 'Multas de tránsito de un auto usado',
    '/blog/deudas-tag-auto-usado/': 'Deudas de TAG de un auto usado', '/blog/documentos-auto-usado/': 'Documentos de un auto usado',
    '/blog/kilometraje-promedio-por-ano/': 'Kilometraje promedio por año', '/blog/permiso-de-circulacion/': 'Permiso de circulación (blog)',
    '/blog/revisar-camioneta-usada/': 'Revisar una camioneta usada', '/blog/encargo-por-robo-auto/': 'Encargo por robo de un auto',
    '/blog/revisar-auto-usado-antes-de-comprar/': 'Revisar un auto usado antes de comprar', '/blog/duplicado-de-placa-patente/': 'Duplicado de placa patente',
    '/blog/recall-llamado-a-revision/': 'Recall o llamado a revisión', '/blog/costo-transferir-auto-2026/': 'Costo de transferir un auto en 2026',
    '/blog/prendas-y-embargos-auto/': 'Prendas y embargos de un auto'
  };
  var nombre = function (r) {
    if (NOMBRES[r]) return NOMBRES[r];
    var s = String(r || '').replace(/^\/(blog\/)?|\/$/g, '').replace(/-/g, ' ');
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Portada';
  };
  var HERR = ['/patenteschile/', '/revisar-kilometraje/', '/permiso-de-circulacion/', '/auto-chocado-o-rematado/', '/plantas-revision-tecnica/', '/comparar/', '/revision-pre-compra/', '/informe-por-patente/', '/app/'];
  var grupo = function (r) { return r === '/' ? ['Portada', '#081a3a'] : /^\/blog\//.test(r) ? ['Blog', '#8e6fd8'] : HERR.indexOf(r) >= 0 ? ['Herramienta', '#006efa'] : ['Otra', '#9aa7ba']; };

  /* ---------- estilos propios (lo demás usa las clases de «Mis ventas») ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.mw-per{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 4px}.mw-per button{font:inherit;font-weight:700;font-size:14px;border:1px solid #d6e0ee;background:#fff;color:#081a3a;border-radius:999px;padding:8px 16px;cursor:pointer}' +
    '.mw-per button.on{background:#081a3a;color:#fff;border-color:#081a3a}' +
    '.mw-f{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 118px;gap:6px 12px;align-items:center;padding:9px 0;border-top:1px solid #eef2f7}.mw-f:first-child{border-top:0}' +
    '.mw-f .n{font-weight:700;color:#0f1b2d;min-width:0;overflow:hidden;text-overflow:ellipsis}.mw-f .n i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:1px}' +
    '.mw-f .n small{display:block;font-weight:500;color:#6b7a93;font-size:12.5px;white-space:normal}' +
    '.mw-f .b{height:10px;background:#eef2f7;border-radius:6px;overflow:hidden}.mw-f .b em{display:block;height:100%;border-radius:6px}' +
    '.mw-f .v{text-align:right;font-weight:800;color:#0f1b2d;white-space:nowrap}.mw-f .v small{display:block;font-weight:600;color:#6b7a93;font-size:12px}' +
    '.mw-mas{margin-top:8px;font:inherit;font-weight:700;color:#006efa;background:none;border:0;padding:6px 0;cursor:pointer}' +
    '.mw-u{display:grid;grid-template-columns:42px minmax(0,1fr) 96px;gap:4px 12px;align-items:center;padding:10px 0;border-top:1px solid #eef2f7}.mw-u:first-child{border-top:0}' +
    '.mw-u .ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:21px;background:#f1f5fb}' +
    '.mw-u b{color:#0f1b2d}.mw-u small{display:block;color:#6b7a93;font-size:12.5px}.mw-u .v{font-weight:800;font-size:19px;color:#0f1b2d;text-align:right}.mw-u .v small{font-size:12px;font-weight:600}' +
    '.mw-u.nuevo{opacity:.65}' +
    '.mw-tip{display:grid;gap:10px;margin:4px 0 0;padding:0;list-style:none}.mw-tip li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px;align-items:start;background:#f4f7fc;border-radius:14px;padding:12px 14px;color:#0f1b2d;line-height:1.45}' +
    '.mw-tip li span{font-size:20px;line-height:1.2}' +
    '.mw-sem{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;align-items:end;height:120px}.mw-sem div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:5px}' +
    '.mw-sem em{display:block;width:100%;max-width:34px;border-radius:7px 7px 3px 3px;background:#c9d8f3}.mw-sem div.top em{background:#006efa}.mw-sem small{font-size:12px;color:#6b7a93;font-weight:700}' +
    '.mw-cmp{font-size:13px;font-weight:700}.mw-cmp.sube{color:#1e7e45}.mw-cmp.baja{color:#c0392b}' +
    '[data-tema=oscuro] .mw-per button{background:#13213a;color:#e6edf8;border-color:#2a3a57}[data-tema=oscuro] .mw-per button.on{background:#006efa;border-color:#006efa;color:#fff}' +
    '[data-tema=oscuro] .mw-f,[data-tema=oscuro] .mw-u{border-color:#22314d}[data-tema=oscuro] .mw-f .n,[data-tema=oscuro] .mw-f .v,[data-tema=oscuro] .mw-u b,[data-tema=oscuro] .mw-u .v{color:#e6edf8}' +
    '[data-tema=oscuro] .mw-f .b{background:#22314d}[data-tema=oscuro] .mw-u .ic{background:#1a2a45}[data-tema=oscuro] .mw-tip li{background:#16243d;color:#e6edf8}' +
    '@media(max-width:640px){.mw-f{grid-template-columns:minmax(0,1fr) auto}.mw-u{grid-template-columns:42px minmax(0,1fr) 74px}.mw-f .b{grid-column:1/-1;grid-row:2}}';
  document.head.appendChild(css);

  /* ---------- botón en la barra lateral (PC) y en la barra inferior (celular), al lado de «Mis ventas» ---------- */
  function ponerNav() {
    var r = document.querySelector('.cx-rail [data-ir="caja"]');
    if (r && !document.querySelector('.cx-rail [data-ir="web"]')) { var b = document.createElement('button'); b.className = 'cx-rb'; b.type = 'button'; b.setAttribute('data-ir', 'web'); b.hidden = true; b.innerHTML = ICO + '<span>Mi web</span>'; r.insertAdjacentElement('afterend', b); }
    var n = document.querySelector('.cx-nav [data-ir="caja"]');
    if (n && !document.querySelector('.cx-nav [data-ir="web"]')) { var c = document.createElement('button'); c.type = 'button'; c.setAttribute('data-ir', 'web'); c.hidden = true; c.innerHTML = ICO + 'Mi web'; n.insertAdjacentElement('afterend', c); }
  }
  ponerNav();

  /* ---------- pestaña «Mi web» dentro de la fila de pestañas (solo si la persona ve «Mis ventas») ---------- */
  new MutationObserver(function () {
    var tb = app.querySelector('.tabs'); if (!tb) return;
    // si la app se recarga sola (llegó un pedido) estando en «Mi web», se vuelve a pintar «Mi web»
    if (C.TAB === 'web' && !app.querySelector('.mw-per') && !tb.querySelector('.on')) { pintar(false); return; }
    var caja = tb.querySelector('[data-t="caja"]');
    if (!caja || tb.querySelector('[data-t="web"]')) return;
    var b = document.createElement('button'); b.setAttribute('data-t', 'web'); b.textContent = 'Mi web';
    caja.insertAdjacentElement('afterend', b); ponerNav(); C.navSync();
  }).observe(app, { childList: true });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#app .tabs button[data-t]'); if (!b) return;
    if (b.dataset.t === 'web') { e.stopPropagation(); e.preventDefault(); C.TAB = 'web'; pintar(false); return; }
    if (b.dataset.t === 'rec' && C.TAB === 'web') { e.stopPropagation(); e.preventDefault(); CACHE = {}; pintar(true); }
  }, true);
  app.addEventListener('click', function (e) {
    var p = e.target.closest('[data-mw-dias]'); if (p) { DIAS = Number(p.dataset.mwDias); try { localStorage.setItem('sa_web_dias', DIAS); } catch (x) {} pintar(false); return; }
    if (e.target.closest('[data-mw-mas]')) { VER_TODAS = !VER_TODAS; var d = CACHE[DIAS]; if (d) { var box = document.getElementById('mw-pag'); if (box) box.outerHTML = cajaPaginas(d); } }
  });

  function cabecera() {
    var D = C.DATOS || { pedidos: [], basicos: [] };
    var nP = (D.pedidos || []).filter(function (p) { return p.estado !== 'enviado'; }).length, nB = (D.basicos || []).length;
    return '<h1>Mi web</h1><p class="sub">Qué hacen las personas en sharkautos.cl: qué páginas visitan, por dónde entran, qué usan y qué leen.</p>' +
      '<div class="tabs"><button data-t="caja">Mis ventas</button><button data-t="web" class="on">Mi web</button><button data-t="pend">Pendientes (' + nP + ')</button><button data-t="env">Enviados</button><button data-t="bas">Informes $1.990 (' + nB + ')</button><button data-t="rec" class="rec" aria-label="Actualizar">↻<span class="txt"> Actualizar</span></button></div>' +
      '<div class="mw-per" role="group" aria-label="Período">' + [[7, 'Últimos 7 días'], [30, '30 días'], [90, '90 días']].map(function (x) { return '<button type="button" data-mw-dias="' + x[0] + '"' + (x[0] === DIAS ? ' class="on" aria-pressed="true"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }

  function pintar(forzar) {
    var cab = cabecera();
    if (CACHE[DIAS] && !forzar) { app.innerHTML = cab + vista(CACHE[DIAS]); window.scrollTo(0, 0); return; }
    app.innerHTML = cab + '<p class="sub" style="margin-top:22px">Cargando lo que hacen las visitas…</p>';
    var dias = DIAS;
    fetch(URL_CFG, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'web', k: C.K, dias: dias }) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'RED' }; })
      .then(function (r) {
        if (C.TAB !== 'web' || dias !== DIAS) return;
        if (!r || !r.ok) { app.innerHTML = cab + '<div class="vacio">' + (r && r.error === 'SIN_PERMISO' ? 'No tiene acceso a esta pestaña.' : r && r.error === 'RED' ? 'Sin conexión. Revise su internet.' : 'No se pudo cargar. Toque Actualizar.') + '</div>'; return; }
        CACHE[dias] = r; app.innerHTML = cab + vista(r);
      });
  }

  /* ---------- utilidades ---------- */
  var nf = function (v) { return Math.round(v || 0).toLocaleString('es-CL'); };
  var pc = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var pcs = function (a, b) { return !b ? '—' : a > 0 && a / b < 0.005 ? '<1 %' : pc(a, b) + ' %'; };
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var fCorta = function (f) { return Number(f.slice(8, 10)) + ' ' + MESES[Number(f.slice(5, 7)) - 1]; };
  var mas = function (f, n) { var d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var fila = function (o) {
    return '<div class="mw-f"><span class="n"><i style="background:' + o.c + '"></i>' + esc(o.t) + (o.s ? '<small>' + o.s + '</small>' : '') + '</span>' +
      '<span class="b"><em style="width:' + Math.max(2, o.p).toFixed(1) + '%;background:' + o.c + '"></em></span><span class="v">' + o.v + (o.vs ? '<small>' + o.vs + '</small>' : '') + '</span></div>';
  };

  function cajaPaginas(r) {
    var L = r.paginas || [];
    var mx = L.length ? L[0][1] : 1, ver = VER_TODAS ? L : L.slice(0, 10);
    return '<div class="cj-box" id="mw-pag"><h2>Las páginas más visitadas</h2>' + ver.map(function (x) {
      var g = grupo(x[0]);
      return fila({ t: nombre(x[0]), s: g[0] + ' · ' + pcs(x[2], x[1]) + ' buscó una patente' + (x[3] ? ' · ' + nf(x[3]) + ' fue' + (x[3] === 1 ? '' : 'ron') + ' a pagar' : ''), c: g[1], p: x[1] / mx * 100, v: nf(x[1]), vs: 'personas' });
    }).join('') + (L.length > 10 ? '<button type="button" class="mw-mas" data-mw-mas="1">' + (VER_TODAS ? 'Ver menos' : 'Ver las ' + L.length + ' páginas') + '</button>' : '') +
      '<div class="cj-ley"><span><i style="background:#081a3a"></i>Portada</span><span><i style="background:#006efa"></i>Herramienta</span><span><i style="background:#8e6fd8"></i>Blog</span><span><i style="background:#9aa7ba"></i>Otra</span></div></div>';
  }

  /* ---------- hasta dónde bajan en la portada (se mide desde el 03-12-2026) ---------- */
  function cajaPortada(Q) {
    var tit = '<div class="cj-box"><h2>Hasta dónde bajan en la portada</h2>';
    if (!Q.desde || !Q.base) return tit + '<p class="cj-vacio">Se empieza a medir con la publicación de esta noche (2:00). Desde mañana verá aquí cuántas personas llegan a cada parte de la portada: los precios, el informe de muestra, las preguntas frecuentes y el final de la página.</p></div>';
    var S = Q.secs || {}, B = Q.base;
    var pasos = [
      ['Entraron a la portada', B, 'Arriba: el buscador de patente'],
      ['Buscaron una patente', Q.buscaron, 'Escribieron una patente en el buscador'],
      ['Vieron el informe gratis', S.informe, 'Bajaron hasta el resumen gratis de la patente'],
      ['Llegaron al final del informe gratis', S.informe_fin, 'Lo recorrieron completo, hasta abajo'],
      ['Precios · «Elija su informe»', S.precios, 'Los planes y sus precios'],
      ['También motos y camiones', S.vehiculos, ''],
      ['Qué incluye el informe', S.incluye, ''],
      ['Así se ve un informe real', S.ejemplo, 'El informe de muestra'],
      ['Guías para comprar un auto usado', S.blog, 'Los artículos del blog'],
      ['¿Tiene un taller mecánico?', S.talleres, ''],
      ['Preguntas frecuentes', S.preguntas, ''],
      ['Final de la página', S.fin, 'Llegaron hasta el pie de página']
    ];
    var h = tit + pasos.map(function (p, i) {
      var v = p[1] || 0;
      return fila({ t: p[0], s: p[2], c: i === 0 ? '#081a3a' : i < 4 ? '#006efa' : '#ef5a24', p: v / B * 100, v: pcs(v, B), vs: nf(v) + ' personas' });
    }).join('');
    // dónde se pierde más gente (entre secciones de la portada, en orden)
    var orden = pasos.slice(4).filter(function (p) { return p[1] != null; }), peor = null;
    var prev = [pasos[0][0], B];
    orden.forEach(function (p) { var caida = (prev[1] || 0) - (p[1] || 0); if (!peor || caida > peor[2]) peor = [prev[0], p[0], caida]; prev = [p[0], p[1]]; });
    h += '<div class="cj-ley"><span><i style="background:#006efa"></i>Buscador e informe gratis</span><span><i style="background:#ef5a24"></i>Secciones de la portada, de arriba hacia abajo</span></div>';
    if (peor && peor[2] > 0) h += '<p class="cj-pie" style="margin-top:10px">Donde más gente deja de bajar: entre «' + esc(peor[0]) + '» y «' + esc(peor[1]) + '» (' + nf(peor[2]) + ' personas). Lo que esté más abajo de ese punto, pocos lo ven.</p>';
    h += '<p class="cj-pie">Cuenta a la persona cuando la sección llega a la mitad de su pantalla. Medido desde el ' + Q.desde.slice(8, 10) + '-' + Q.desde.slice(5, 7) + '-' + Q.desde.slice(0, 4) + '.</p></div>';
    return h;
  }

  /* ---------- la vista ---------- */
  function vista(r) {
    var K = r.kpi || {}, U = r.usos || {}, P = K.personas || 0, h = '';
    var dif = r.antes ? Math.round((P - r.antes) / r.antes * 100) : null;
    var perTxt = DIAS === 7 ? 'los 7 días anteriores' : 'los ' + DIAS + ' días anteriores';
    h += '<div class="cj-kpis">' +
      '<div class="cj-k uno"><small>Personas · ' + (DIAS === 7 ? 'últimos 7 días' : 'últimos ' + DIAS + ' días') + '</small><b>' + nf(P) + '</b><span>' + nf(P / DIAS) + ' por día · ' + String(Math.round((K.paginas || 0) / (P || 1) * 10) / 10).replace('.', ',') + ' páginas cada una</span>' +
      (dif != null ? '<span class="cj-cmp ' + (dif >= 0 ? 'sube' : 'baja') + '">' + (dif >= 0 ? '▲ ' : '▼ ') + Math.abs(dif) + ' % vs ' + perTxt + '</span>' : '') + '</div>' +
      '<div class="cj-k"><small>Buscaron una patente</small><b>' + pcs(K.buscaron, P) + '</b><span>' + nf(K.buscaron) + ' de ' + nf(P) + ' personas</span></div>' +
      '<div class="cj-k"><small>Fueron a pagar</small><b>' + pcs(K.pagar, P) + '</b><span>' + nf(K.pagar) + ' personas · ' + pcs(K.pagar, K.buscaron) + ' de las que buscaron</span></div>' +
      '<div class="cj-k"><small>Desde el celular</small><b>' + pcs(K.movil, P) + '</b><span>' + nf(P - (K.movil || 0)) + ' desde computador</span></div></div>';

    // personas por día
    var hasta = r.hasta, fechas = []; for (var i = DIAS - 1; i >= 0; i--) fechas.push(mas(hasta, -i));
    var W = 760, H = 210, top = 16, base = 176, mx = 1; fechas.forEach(function (f) { mx = Math.max(mx, ((r.diario || {})[f] || [0])[0]); });
    var e10 = Math.pow(10, Math.floor(Math.log10(mx))), paso = Math.ceil(mx / e10 / 4) * e10, ym = Math.max(mx, paso * 4), bw = (W - 54) / fechas.length;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Personas por día" style="width:100%;height:auto;display:block">';
    for (var g = 0; g <= 4; g++) { var yy = base - (base - top) * g / 4; svg += '<line x1="50" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#e8edf5"/><text x="44" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="#6b7a93">' + nf(ym * g / 4) + '</text>'; }
    var cada = Math.ceil(fechas.length / 8);
    fechas.forEach(function (f, k) {
      var d = (r.diario || {})[f] || [0, 0], x = 54 + k * bw, hp = (base - top) * d[0] / ym, hb = (base - top) * d[1] / ym;
      svg += '<g><title>' + fCorta(f) + ': ' + nf(d[0]) + ' personas · ' + nf(d[1]) + ' buscaron una patente</title><rect x="' + x + '" y="' + top + '" width="' + bw + '" height="' + (base - top) + '" fill="transparent"/>' +
        '<rect x="' + (x + bw * 0.14) + '" y="' + (base - hp) + '" width="' + (bw * 0.72) + '" height="' + hp + '" fill="#c9d8f3" rx="2"/>' +
        '<rect x="' + (x + bw * 0.14) + '" y="' + (base - hb) + '" width="' + (bw * 0.72) + '" height="' + hb + '" fill="#006efa" rx="2"/></g>';
      if (k % cada === 0 || k === fechas.length - 1) svg += '<text x="' + (x + bw / 2) + '" y="' + (base + 16) + '" text-anchor="middle" font-size="11" fill="' + (f === hasta ? '#ef5a24' : '#6b7a93') + '" font-weight="' + (f === hasta ? 700 : 400) + '">' + (f === hasta ? 'Hoy' : fCorta(f)) + '</text>';
    });
    svg += '</svg>';
    h += '<div class="cj-box"><h2>Personas por día</h2>' + svg + '<div class="cj-ley"><span><i style="background:#c9d8f3"></i>Entraron a la página</span><span><i style="background:#006efa"></i>Buscaron una patente</span><span>Toque una barra para ver el detalle</span></div></div>';

    // hasta dónde bajan en la portada
    h += cajaPortada(r.portada || {});

    // páginas y entradas
    h += cajaPaginas(r);
    var E = r.entrada || [], te = E.reduce(function (s, x) { return s + x[1]; }, 0) || 1;
    h += '<div class="cj-box"><h2>Por dónde entran</h2>' + E.slice(0, 8).map(function (x) { var g = grupo(x[0]); return fila({ t: nombre(x[0]), c: g[1], p: x[1] / te * 100, v: pcs(x[1], P), vs: nf(x[1]) + ' personas' }); }).join('') +
      '<p class="cj-pie" style="margin-top:10px">La primera página que vio cada persona. Si una página del blog o una herramienta aparece aquí, es porque Google la está mostrando: conviene cuidarla y agregarle el buscador de patente.</p></div>';

    // qué usan
    var usos = [
      ['🔎', 'Buscaron una patente', 'Escribieron una patente en el buscador', U.busqueda],
      ['📄', 'Vieron el informe gratis', 'Llegaron al resumen gratis de la patente', U.informe],
      ['💳', 'Fueron a pagar', 'Tocaron el botón para comprar el informe', U.pagar],
      ['⚖️', 'Comparador de autos gratis', 'Compararon dos modelos (' + nf(U.home_comparar) + ' llegaron desde la portada)', U.comparar_libre],
      ['🏭', 'Plantas de revisión técnica', 'Entraron a la página de plantas', r.plantas],
      ['📅', '¿Cuándo vence su revisión técnica?', U.prt_vence != null ? 'Consultaron el vencimiento por patente' : 'Se empieza a medir con la publicación de esta noche', U.prt_vence, U.prt_vence == null],
      ['🎥', 'Ver fila en vivo', U.prt_fila != null ? 'Abrieron la cámara de una planta' : 'Se empieza a medir con la publicación de esta noche', U.prt_fila, U.prt_fila == null],
      ['📲', 'Instalaron la app', nf(U.app_abierta) + ' la abrieron desde el celular', U.app_instalada]
    ];
    var mu = Math.max.apply(null, usos.map(function (u) { return u[3] || 0; }).concat([1]));
    h += '<div class="cj-box"><h2>Qué usan en la página</h2>' + usos.map(function (u) {
      return '<div class="mw-u' + (u[4] ? ' nuevo' : '') + '"><span class="ic" aria-hidden="true">' + u[0] + '</span><span><b>' + u[1] + '</b><small>' + u[2] + '</small><span class="mw-f" style="border:0;padding:6px 0 0;display:block"><span class="b" style="display:block"><em style="width:' + Math.max(1.5, (u[3] || 0) / mu * 100).toFixed(1) + '%;background:#006efa"></em></span></span></span><span class="v">' + (u[4] ? '—' : nf(u[3])) + '<small>' + (u[4] ? 'desde esta noche' : pcs(u[3] || 0, P)) + '</small></span></div>';
    }).join('') + '<p class="cj-pie" style="margin-top:10px">Personas distintas por día que hicieron cada cosa. El porcentaje es sobre todas las personas del período.</p></div>';

    // blog
    var B = r.blog || [], mb = B.length ? B[0][1] : 1;
    h += '<div class="cj-box"><h2>Blog · lo que más leen</h2>' + (B.length ? B.slice(0, 10).map(function (x) {
      return fila({ t: nombre(x[0]), s: pcs(x[2], x[1]) + ' leyó hasta el final · ' + pcs(x[3], x[1]) + ' fue a buscar una patente', c: '#8e6fd8', p: x[1] / mb * 100, v: nf(x[1]), vs: 'lectores' });
    }).join('') : '<p class="cj-vacio">Todavía no hay lecturas en este período.</p>') +
      '<p class="cj-pie" style="margin-top:10px">«Leyó hasta el final»: llegó al final del artículo. «Fue a buscar una patente»: desde el artículo tocó un enlace al buscador.</p></div>';

    // horas y días
    var HR = r.horas || [], mh = Math.max.apply(null, HR.concat([1])), topH = HR.map(function (n, i) { return [n, i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3).map(function (x) { return x[1]; });
    var SE = r.semana || [], ms = Math.max.apply(null, SE.concat([1])), iS = SE.indexOf(ms), DS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], DL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
    h += '<div class="cj-dos"><div class="cj-box"><h2>A qué hora entran</h2><div class="cj-hrs">' + HR.map(function (n, i) { return '<div class="cj-hr' + (topH.indexOf(i) >= 0 ? ' top' : '') + '" title="' + i + ':00 · ' + nf(n) + ' personas"><em style="height:' + Math.max(3, n / mh * 100).toFixed(0) + '%"></em><small>' + (i % 3 === 0 ? i : '') + '</small></div>'; }).join('') +
      '</div><p class="cj-pie" style="margin-top:8px">Horas con más visitas: ' + topH.slice().sort(function (a, b) { return a - b; }).map(function (i) { return i + ':00'; }).join(', ') + '.</p></div>' +
      '<div class="cj-box"><h2>Qué día entran</h2><div class="mw-sem">' + SE.map(function (n, i) { return '<div class="' + (i === iS ? 'top' : '') + '" title="' + DL[i] + ': ' + nf(n) + ' personas"><em style="height:' + Math.max(4, n / ms * 100).toFixed(0) + '%"></em><small>' + DS[i] + '</small></div>'; }).join('') +
      '</div><p class="cj-pie" style="margin-top:8px">El día más fuerte es el ' + DL[iS] + '. Suma de todos los ' + (DIAS === 7 ? 'días de la semana' : 'días del período') + '.</p></div></div>';

    // lo que nos dice
    var tips = [];
    tips.push(['🎯', 'De cada 100 personas que entran, <b>' + pc(K.buscaron, P) + '</b> buscan una patente y <b>' + (P ? String(Math.round(K.pagar / P * 1000) / 10).replace('.', ',') : 0) + '</b> van a pagar.']);
    var otras = (r.paginas || []).filter(function (x) { return x[0] !== '/' && x[1] >= Math.max(8, DIAS / 2); });
    var mejor = otras.slice().sort(function (a, b) { return b[2] / b[1] - a[2] / a[1]; })[0];
    if (mejor) tips.push(['🏆', 'La página que más lleva a buscar una patente es <b>' + esc(nombre(mejor[0])) + '</b>: ' + pcs(mejor[2], mejor[1]) + ' de sus visitas busca. Vale la pena darle más visibilidad.']);
    var floja = otras.filter(function (x) { return x[1] >= 10; }).sort(function (a, b) { return a[2] / a[1] - b[2] / b[1]; })[0];
    if (floja && (!mejor || floja[0] !== mejor[0]) && floja[2] / floja[1] < 0.5) tips.push(['🛠️', '<b>' + esc(nombre(floja[0])) + '</b> tiene visitas, pero solo ' + pcs(floja[2], floja[1]) + ' busca una patente después. Conviene ponerle el buscador más arriba y más visible.']);
    if (B.length) { var b0 = B[0]; tips.push(['📚', 'El artículo más leído es <b>' + esc(nombre(b0[0])) + '</b> (' + nf(b0[1]) + ' lectores). ' + pcs(b0[2], b0[1]) + ' lo lee hasta el final' + (b0[2] / b0[1] < 0.4 ? ': un resumen corto al inicio y el buscador más arriba ayudarían a aprovecharlo.' : ': el tema interesa, escriba más artículos parecidos.')]); }
    var ent = E.filter(function (x) { return x[0] !== '/'; })[0];
    if (ent && E[0]) tips.push(['🚪', pcs(E[0][0] === '/' ? E[0][1] : 0, P) + ' entra directo por la portada. La siguiente puerta de entrada es <b>' + esc(nombre(ent[0])) + '</b>.']);
    if (topH.length) tips.push(['⏰', 'Las visitas se concentran a las ' + topH.slice().sort(function (a, b) { return a - b; }).map(function (i) { return i + ':00'; }).join(', ') + ' y el ' + DL[iS] + '. Publique en redes y suba la publicidad un poco antes.']);
    h += '<div class="cj-box"><h2>Lo que nos dicen los números</h2><ul class="mw-tip">' + tips.map(function (t) { return '<li><span aria-hidden="true">' + t[0] + '</span><div>' + t[1] + '</div></li>'; }).join('') + '</ul></div>';

    h += '<p class="cj-pie">Las personas se cuentan por día y sin cookies (la misma persona en dos días distintos cuenta dos veces). No incluye robots ni sus propias visitas a este centro de certificados. Datos desde el 13-11-2026.</p>';
    return h;
  }
})();
