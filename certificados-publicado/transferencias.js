/* SharkAutos · Centro de certificados · pestaña «Transferencias» (06-12-2026)
   Recibe los documentos notariados de las transferencias (los entrega FirmaK o se suben a mano) y los envía por correo al comprador y al vendedor.
   Datos: Edge Function transferencia-certificados (misma llave de acceso que el resto de la página). */
(function () {
  var C = window.__CERT; if (!C) return;
  var app = C.app, esc = C.esc;
  var URL_TR = 'https://whdkimkojooargvpzcjg.supabase.co/functions/v1/transferencia-certificados';
  var TABS = '', LISTA = null, OCUPADO = {};
  var call = function (b) {
    b.k = C.K;
    return fetch(URL_TR, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'RED' }; });
  };
  var ERR = { SIN_ACCESO: 'Su acceso venció. Pida un enlace nuevo.', NO_ES_PDF: 'El archivo no es un PDF válido.', NO_SUBIO: 'El archivo no se alcanzó a subir. Intente de nuevo.', CORREO: 'No se pudo enviar el correo. Intente de nuevo en unos minutos.', RED: 'Sin conexión. Revise su internet.', SIN_DESTINATARIOS: 'Este trámite no tiene correos de comprador ni vendedor.' };
  var msg = function (e) { return ERR[e] || 'Ocurrió un problema (' + (e || 'error') + '). Intente de nuevo.'; };
  var fecha = function (iso) { var d = new Date(iso), f = function (o) { return new Intl.DateTimeFormat('es-CL', Object.assign({ timeZone: 'America/Santiago' }, o)).format(d); }; return f({ day: 'numeric', month: 'short' }) + ' ' + f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); };
  var pesos = function (n) { return '$' + Math.round(n || 0).toLocaleString('es-CL'); };

  var css = document.createElement('style');
  css.textContent =
    '.tx-t{background:#fff;border-radius:18px;padding:18px;margin:0 0 14px;box-shadow:0 6px 20px rgba(8,26,58,.06)}' +
    '.tx-t h3{margin:0 0 2px;font-size:18px}.tx-t .sub{margin:0 0 8px}' +
    '.tx-chip{display:inline-block;font-size:12.5px;font-weight:700;border-radius:999px;padding:3px 10px;background:#eaf1ff;color:#006efa;margin-right:6px}' +
    '.tx-chip.ok{background:#e7f6ef;color:#14804a}.tx-chip.no{background:#fff4d6;color:#7a4b00}.tx-chip.pr{background:#fdecec;color:#b3261e}' +
    '.tx-pt{font-size:14px;color:#53627a;margin:6px 0}.tx-doc{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px dashed #e3e8f0;padding:10px 0}' +
    '.tx-doc b{flex:1 1 220px;word-break:break-all}.tx-b{font:inherit;font-weight:700;font-size:14px;border:1px solid #d6e0ee;background:#fff;color:#081a3a;border-radius:999px;padding:8px 14px;cursor:pointer}' +
    '.tx-b.p{background:#006efa;color:#fff;border-color:#006efa}.tx-b:disabled{opacity:.5;cursor:wait}.tx-sub{margin-top:10px}';
  document.head.appendChild(css);

  // pestaña dentro de la fila de pestañas
  new MutationObserver(function () {
    var tb = app.querySelector('.tabs'); if (!tb) return;
    if (!tb.querySelector('[data-t="tr"]')) {
      var b = document.createElement('button'); b.setAttribute('data-t', 'tr'); b.textContent = 'Transferencias';
      var ref = tb.querySelector('[data-t="web"]') || tb.querySelector('[data-t="caja"]');
      if (ref) ref.insertAdjacentElement('afterend', b); else tb.insertBefore(b, tb.firstChild);
    }
    TABS = tb.outerHTML.replace(/ class="on"/g, '').replace(/ on"/g, '"');
    if (C.TAB === 'tr' && !app.querySelector('.tx-t') && !app.querySelector('.tx-cab') && !tb.querySelector('.on')) pintar(false);
  }).observe(app, { childList: true });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#app .tabs button[data-t]'); if (!b) return;
    if (b.dataset.t === 'tr') { e.stopPropagation(); e.preventDefault(); C.TAB = 'tr'; pintar(false); return; }
    if (b.dataset.t === 'rec' && C.TAB === 'tr') { e.stopPropagation(); e.preventDefault(); pintar(true); }
  }, true);

  function cabecera() {
    var t = TABS.replace('data-t="tr"', 'data-t="tr" class="on"');
    return '<div class="tx-cab"><h1>Transferencias</h1><p class="sub">Trámites de transferencia de vehículos. Aquí llegan los documentos notariados y desde aquí se envían al comprador y al vendedor.</p>' + t + '</div>';
  }

  function pagoChip(t, tipo, nombre) {
    var p = (t.tr_pagos || []).filter(function (x) { return x.tipo === tipo; })[0];
    return '<span class="tx-chip ' + (p && p.estado === 'pagado' ? 'ok' : 'no') + '">' + nombre + ': ' + (p ? (p.estado === 'pagado' ? 'pagado ' + pesos(p.monto) : p.estado) : 'sin pagar') + '</span>';
  }
  function tarjeta(t) {
    var v = t.vehiculo || {}, partes = (t.tr_partes || []).filter(function (p) { return /^(vendedor|comprador)$/.test(p.rol); });
    var docs = (t.tr_notariados || []).map(function (d) {
      var env = d.enviado_at ? '<span class="tx-chip ok">Enviado ' + fecha(d.enviado_at) + '</span>' : '<span class="tx-chip no">Pendiente de enviar</span>';
      return '<div class="tx-doc"><b>📄 ' + esc(d.nombre) + '</b><small>' + (d.origen === 'firmak' ? 'FirmaK' : 'Subido a mano') + ' · ' + fecha(d.recibido_at) + '</small>' + env +
        '<button class="tx-b" data-tx="ver" data-n="' + d.id + '">Ver</button>' +
        '<button class="tx-b p" data-tx="enviar" data-n="' + d.id + '"' + (OCUPADO[d.id] ? ' disabled' : '') + '>' + (d.enviado_at ? 'Reenviar' : 'Enviar al comprador y vendedor') + '</button></div>';
    }).join('');
    var est = t.estado === 'bloqueada' ? 'pr' : t.estado === 'completada' ? 'ok' : '';
    return '<div class="tx-t" data-id="' + t.id + '"><h3>' + esc(t.patente) + ' · ' + esc((v.marca || '') + ' ' + (v.modelo || '') + ' ' + (v.anio || '')) + '</h3>' +
      '<p class="sub">' + fecha(t.created_at) + ' · precio ' + pesos(t.precio) + (t.modo_prueba ? ' · <b>PRUEBA</b>' : '') + '</p>' +
      '<p><span class="tx-chip ' + est + '">' + esc(t.estado) + '</span>' + pagoChip(t, 'servicio', 'Pago 1') + pagoChip(t, 'impuestos', 'Pago 2') + (t.firmak_pendiente ? '<span class="tx-chip no">Falta enviar a FirmaK</span>' : '') + '</p>' +
      partes.map(function (p) { return '<p class="tx-pt"><b>' + (p.rol === 'vendedor' ? 'Vendedor' : 'Comprador') + ':</b> ' + esc(p.nombre) + ' · ' + esc(p.email) + '</p>'; }).join('') +
      (docs || '<p class="tx-pt">Aún no hay documentos notariados.</p>') +
      '<div class="tx-sub"><label class="tx-b" style="display:inline-block">Subir PDF notariado<input type="file" accept="application/pdf" data-tx="subir" data-id="' + t.id + '" hidden></label></div></div>';
  }

  function pintar(forzar) {
    var cab = cabecera();
    if (LISTA && !forzar) { app.innerHTML = cab + vista(); return; }
    app.innerHTML = cab + '<p class="sub" style="margin-top:22px">Cargando transferencias…</p>';
    call({ op: 'lista' }).then(function (r) {
      if (C.TAB !== 'tr') return;
      if (!r || !r.ok) { app.innerHTML = cab + '<div class="vacio">' + esc(msg(r && r.error)) + '</div>'; return; }
      LISTA = r.transferencias || []; app.innerHTML = cab + vista();
    });
  }
  function vista() { return LISTA.length ? LISTA.map(tarjeta).join('') : '<div class="vacio">Todavía no hay transferencias.</div>'; }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tx]'); if (!b || b.tagName === 'INPUT') return;
    var n = b.dataset.n;
    if (b.dataset.tx === 'ver') { call({ op: 'ver', nid: n }).then(function (r) { if (r.ok && r.url) window.open(r.url, '_blank', 'noopener'); else C.toast(msg(r.error)); }); }
    if (b.dataset.tx === 'enviar') {
      if (!window.confirm('¿Enviar el documento notariado por correo al comprador y al vendedor de este trámite?')) return;
      OCUPADO[n] = true; b.disabled = true; b.textContent = 'Enviando…';
      call({ op: 'enviar', nid: n }).then(function (r) {
        delete OCUPADO[n];
        if (r.ok) { C.toast('Enviado a ' + (r.a || []).join(', ')); pintar(true); } else { C.toast(msg(r.error)); b.disabled = false; b.textContent = 'Enviar al comprador y vendedor'; }
      });
    }
  });
  app.addEventListener('change', function (e) {
    var inp = e.target; if (!inp || inp.dataset.tx !== 'subir' || !inp.files.length) return;
    var f = inp.files[0], id = inp.dataset.id;
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) { C.toast(msg('NO_ES_PDF')); return; }
    C.toast('Subiendo…');
    call({ op: 'subir', id: id, nombre: f.name }).then(function (r) {
      if (!r.ok) throw new Error(r.error);
      var fd = new FormData(); fd.append('cacheControl', '60'); fd.append('', f, f.name);
      return fetch(r.url, { method: 'PUT', headers: { 'x-upsert': 'true' }, body: fd }).then(function (x) { if (!x.ok) throw new Error('NO_SUBIO'); return call({ op: 'registrar', id: id, ruta: r.ruta, nombre: r.nombre }); });
    }).then(function (r) { if (!r.ok) throw new Error(r.error); C.toast('Documento recibido. Ya puede enviarlo.'); pintar(true); })
      .catch(function (er) { C.toast(msg(er && er.message)); });
  });
})();
