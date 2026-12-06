// Centro de certificados · Configuración (19-11-2026)
// Personas y accesos, perfiles y permisos (qué ve cada uno) y los datos del estado de resultados (gastos fijos, equipos, impuestos).
// Los permisos se validan en el servidor (función sharkautos-config); esta pantalla solo los muestra y edita.
(function () {
  var C = window.__CERT; if (!C) return;
  var FN = 'https://whdkimkojooargvpzcjg.supabase.co/functions/v1/sharkautos-config';
  var PERMS = [['caja', 'Mis ventas', 'Ventas del día y del mes, gráfico, margen por servicio y origen de las visitas.'],
    ['eerr', 'Estado de resultados', 'Resultado del día y del mes, gastos fijos, impuestos y proyección.'],
    ['pend', 'Pendientes', 'Pedidos de certificados por enviar: subir los PDF y enviarlos al cliente.'],
    ['env', 'Enviados', 'Certificados ya enviados y si el cliente abrió el correo.'],
    ['bas', 'Informes $1.990', 'Ver y reenviar los informes pagados sin certificados.'],
    ['config', 'Configuración', 'Esta pantalla: personas, permisos y datos del estado de resultados.']];
  var TABS = [['caja', 'Mis ventas'], ['pend', 'Pendientes'], ['env', 'Enviados'], ['bas', 'Informes $1.990'], ['cfg', 'Configuración']];
  var PERM_TAB = { caja: 'caja', pend: 'pend', env: 'env', bas: 'bas', cfg: 'config' };
  var esc = C.esc, app = C.app;
  var YO = null, CFG = null, SEC = '', borr = null, sucio = false;
  var llamar = function (b) { b.k = C.K; return fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'RED' }; }); };
  var puede = function (p) { return !!(YO && YO.permisos && YO.permisos[p]); };
  var ERR = { RED: 'No hay conexión. Intente de nuevo.', SIN_PERMISO: 'Su perfil no tiene permiso para esto.', SOLO_ADMIN: 'Solo un Administrador puede hacer este cambio.', CORREO: 'Revise el correo: no es válido.', PERFIL_EN_USO: 'Ese perfil lo tiene asignado una persona. Cámbiele el perfil primero.' };
  var msgErr = function (r) { return ERR[r && r.error] || 'No se pudo guardar. Intente de nuevo.'; };

  // ---------- permisos al entrar: se esconden las pestañas que la persona no puede ver ----------
  window.__cfgPerm = function () {
    return llamar({ op: 'yo' }).then(function (r) {
      YO = r && r.ok ? r : { permisos: { pend: true, env: true, bas: true } };   // si falla, solo lo básico
      var ok = function (t) { return puede(PERM_TAB[t]); };
      if (!ok(C.TAB)) { var p = ['pend', 'env', 'bas', 'caja', 'cfg'].filter(ok)[0]; if (p) C.TAB = p; }
    });
  };
  var filtrar = function () {
    var tb = app.querySelector('.tabs'); if (!tb || !YO) return;
    [].forEach.call(tb.querySelectorAll('button[data-t]'), function (b) { var t = b.dataset.t; if (PERM_TAB[t] && !puede(PERM_TAB[t])) b.remove(); });
    if (puede('config') && !tb.querySelector('[data-t="cfg"]')) { var b = document.createElement('button'); b.dataset.t = 'cfg'; b.textContent = 'Configuración'; var rec = tb.querySelector('[data-t="rec"]'); tb.insertBefore(b, rec); }
    C.navSync();
  };
  new MutationObserver(filtrar).observe(app, { childList: true });

  // ---------- pantalla ----------
  var ICO = {
    personas: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    perfiles: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
    gastos: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    equipos: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    tasas: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'
  };
  var ico = function (k) { return '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[k] + '</svg>'; };
  var GRUPOS = [['Su equipo', [['personas', 'Personas y accesos', 'Quién entra al centro de certificados y con qué perfil.'], ['perfiles', 'Perfiles y permisos', 'Qué ve cada perfil: ventas, estado de resultados, certificados…']]],
    ['Estado de resultados', [['gastos', 'Gastos fijos', 'Agregue, cambie o elimine los gastos del mes: servidores, internet, sueldos, arriendo…'], ['equipos', 'Equipos y depreciación', 'Computadores y otros equipos que se descuentan mes a mes.'], ['tasas', 'Impuestos y comisiones', 'IVA, impuesto de primera categoría, comisión de Flow y costo de los certificados.']]]];

  var cabecera = function () {
    var cnt = function (t) { if (!C.DATOS) return ''; if (t === 'pend') { var n = C.DATOS.pedidos.filter(function (p) { return p.estado !== 'enviado'; }).length; return ' (' + n + ')'; } if (t === 'bas') return ' (' + (C.DATOS.basicos || []).length + ')'; return ''; };
    return '<h1>Configuración</h1><p class="sub">Personas, permisos y los datos del estado de resultados.</p><div class="tabs">' +
      TABS.filter(function (t) { return puede(PERM_TAB[t[0]]); }).map(function (t) { return '<button data-t="' + t[0] + '"' + (t[0] === 'cfg' ? ' class="on"' : '') + '>' + t[1] + cnt(t[0]) + '</button>'; }).join('') +
      '<button data-t="rec" class="rec" aria-label="Actualizar">↻<span class="txt"> Actualizar</span></button></div>';
  };
  var volver = '<button class="cf-volver" data-cf-ir="">‹ Configuración</button>';
  var pesos = function (v) { return '$' + Math.round(Number(v) || 0).toLocaleString('es-CL'); };
  var aNum = function (s) { s = String(s == null ? '' : s).trim().replace(/\s|\$/g, ''); if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); var n = Number(s); return isFinite(n) ? n : 0; };
  var verNum = function (n, dec) { return Number(n || 0).toLocaleString('es-CL', { maximumFractionDigits: dec == null ? 0 : dec }); };

  window.__cfgPintar = function () {
    if (!puede('config')) { C.TAB = 'pend'; return C.pintar(); }
    if (!CFG) { app.innerHTML = cabecera() + '<p class="sub" style="margin-top:22px">Cargando configuración…</p>';
      return llamar({ op: 'leer' }).then(function (r) { if (C.TAB !== 'cfg') return; if (!r || !r.ok) { app.innerHTML = cabecera() + '<div class="vacio">' + esc(msgErr(r)) + '</div>'; return; } CFG = r; borr = null; window.__cfgPintar(); }); }
    var h = cabecera();
    if (!SEC) {
      h += GRUPOS.map(function (g) {
        return '<h2 class="cf-grupo">' + g[0] + '</h2><div class="cj-box cf-lista">' + g[1].map(function (s) {
          return '<button class="cf-item" data-cf-ir="' + s[0] + '"><span class="cf-ic">' + ico(s[0]) + '</span><span class="cf-tx"><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="cf-fl" aria-hidden="true">›</span></button>'; }).join('') + '</div>';
      }).join('');
    } else h += volver + SECCION[SEC]();
    app.innerHTML = h;
  };

  // ---------- secciones ----------
  var perfilNombre = function (id) { var p = (CFG.perfiles || []).filter(function (x) { return x.id === id; })[0]; return p ? p.nombre : id; };
  var selPerfil = function (val, attr, dis) { return '<select ' + attr + (dis ? ' disabled' : '') + '>' + CFG.perfiles.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === val ? ' selected' : '') + '>' + esc(p.nombre) + '</option>'; }).join('') + '</select>'; };
  var SECCION = {
    personas: function () {
      return '<div class="cj-box"><h2>Personas y accesos</h2><p class="cj-pie" style="margin:-4px 0 12px">Cada persona entra con su correo: pide el enlace en la pantalla de inicio y le llega al correo. Lo que ve depende de su perfil.</p>' +
        '<div class="cf-filas">' + CFG.equipo.map(function (x, i) { var du = x.email === CFG.dueno;
          return '<div class="cf-per"><div class="cf-per-d"><b>' + esc(x.nombre || x.email) + (du ? ' <span class="cf-tag">Dueño</span>' : '') + '</b><small>' + esc(x.email) + '</small></div>' +
            '<label class="cf-campo"><span>Perfil</span>' + selPerfil(x.perfil, 'data-cf-perfil="' + i + '"', du) + '</label>' +
            '<div class="cf-acc"><button class="btn sec chico" data-cf-enlace="' + esc(x.email) + '">Enviar enlace</button>' + (du ? '' : '<button class="btn sec chico cf-rojo" data-cf-quitar="' + i + '">Quitar</button>') + '</div></div>'; }).join('') + '</div></div>' +
        '<div class="cj-box"><h2>Agregar persona</h2><div class="cf-form"><label class="cf-campo"><span>Nombre</span><input id="cf-n-nom" maxlength="60" placeholder="Ej.: María Pérez"></label>' +
        '<label class="cf-campo"><span>Correo</span><input id="cf-n-mail" type="email" maxlength="120" placeholder="nombre@correo.cl" autocomplete="off"></label>' +
        '<label class="cf-campo"><span>Perfil</span>' + selPerfil('secretaria', 'id="cf-n-perfil"') + '</label><button class="btn" data-cf-agregar="1">Agregar</button></div>' +
        '<p class="estado" id="cf-est"></p><p class="cj-pie">Después de agregarla, toque «Enviar enlace» para que le llegue el acceso a su correo.</p></div>';
    },
    perfiles: function () {
      if (!borr) borr = JSON.parse(JSON.stringify(CFG.perfiles));
      var esAdmin = YO.perfil === 'admin';
      return '<div class="cj-box"><h2>Perfiles y permisos</h2><p class="cj-pie" style="margin:-4px 0 4px">Un perfil es un conjunto de permisos (por ejemplo «Secretaria»), no una persona. Encienda lo que puede ver cada perfil y toque «Guardar cambios». Se aplica a todas las personas con ese perfil.</p>' +
        (esAdmin ? '' : '<p class="estado err">Solo un Administrador puede cambiar los perfiles.</p>') + '</div>' +
        borr.map(function (p, i) { var fijo = p.id === 'admin', usan = CFG.equipo.filter(function (x) { return x.perfil === p.id; }).length;
          return '<div class="cj-box cf-perfil"><div class="cf-pf-cab">' + (fijo || !esAdmin ? '<h2>' + esc(p.nombre) + '</h2>' : '<input class="cf-pf-nom" data-cf-pnom="' + i + '" value="' + esc(p.nombre) + '" maxlength="40" aria-label="Nombre del perfil">') +
            '<small>' + usan + (usan === 1 ? ' persona' : ' personas') + (fijo ? ' · tiene todo, no se puede cambiar' : '') + '</small>' + (!fijo && esAdmin ? '<button class="btn sec chico cf-rojo" data-cf-pborrar="' + i + '"' + (usan ? ' disabled title="Cámbiele el perfil a esas personas primero"' : '') + '>Eliminar</button>' : '') + '</div>' +
            '<div class="cf-sws">' + PERMS.map(function (q) { var on = fijo || !!(p.p && p.p[q[0]]);
              return '<label class="cf-sw"><input type="checkbox" data-cf-pp="' + i + '" data-k="' + q[0] + '"' + (on ? ' checked' : '') + (fijo || !esAdmin ? ' disabled' : '') + '><i></i><span><b>' + q[1] + '</b><small>' + q[2] + '</small></span></label>'; }).join('') + '</div></div>'; }).join('') +
        (esAdmin ? '<div class="cf-barra"><button class="btn sec" data-cf-pnuevo="1">+ Nuevo perfil</button><button class="btn" data-cf-pguardar="1">Guardar cambios</button><span class="estado" id="cf-est"></span></div>' : '');
    },
    gastos: function () {
      if (!borr) borr = JSON.parse(JSON.stringify(CFG.eerr.gastos));
      return '<div class="cj-box"><h2>Gastos fijos</h2><p class="cj-pie" style="margin:-4px 0 12px">Se reparten por día en el estado de resultados (gasto del mes ÷ días del mes). Los anuales se dividen en 12. En dólares o UF se pasan a pesos con el valor del día. La publicidad de Google Ads y la IA se suman solas: no las agregue aquí.</p>' +
        '<div class="cf-filas">' + borr.map(function (g, i) {
          return '<div class="cf-g' + (g.activo === false ? ' cf-off' : '') + '"><label class="cf-campo cf-g-nom"><span>Gasto</span><input data-cf-g="' + i + '" data-k="nombre" value="' + esc(g.nombre) + '" maxlength="60"></label>' +
            '<label class="cf-campo cf-g-mon"><span>Monto</span><input data-cf-g="' + i + '" data-k="monto" inputmode="decimal" value="' + esc(verNum(g.monto, 2)) + '"></label>' +
            '<label class="cf-campo cf-g-sel"><span>Moneda</span><select data-cf-g="' + i + '" data-k="moneda">' + ['CLP', 'USD', 'UF'].map(function (m) { return '<option' + (g.moneda === m ? ' selected' : '') + ' value="' + m + '">' + (m === 'CLP' ? 'Pesos' : m === 'USD' ? 'Dólares' : 'UF') + '</option>'; }).join('') + '</select></label>' +
            '<label class="cf-campo cf-g-sel"><span>Se paga</span><select data-cf-g="' + i + '" data-k="frecuencia"><option value="mensual"' + (g.frecuencia !== 'anual' ? ' selected' : '') + '>Cada mes</option><option value="anual"' + (g.frecuencia === 'anual' ? ' selected' : '') + '>Una vez al año</option></select></label>' +
            '<label class="cf-sw cf-sw-c" title="Si lo apaga, deja de contarse sin borrarlo"><input type="checkbox" data-cf-g="' + i + '" data-k="activo"' + (g.activo !== false ? ' checked' : '') + '><i></i><span><b>Se cuenta</b></span></label>' +
            '<button class="cf-x" data-cf-gborrar="' + i + '" aria-label="Eliminar ' + esc(g.nombre) + '">×</button></div>'; }).join('') + '</div>' +
        '<div class="cf-barra"><button class="btn sec" data-cf-gnuevo="1">+ Agregar gasto</button><button class="btn" data-cf-guardar="eerr">Guardar cambios</button><span class="estado" id="cf-est"></span></div></div>';
    },
    equipos: function () {
      if (!borr) borr = JSON.parse(JSON.stringify(CFG.eerr.activos));
      return '<div class="cj-box"><h2>Equipos y depreciación</h2><p class="cj-pie" style="margin:-4px 0 12px">El valor del equipo se descuenta en partes iguales cada mes durante su vida útil. Para computadores, el SII usa 6 años (72 meses).</p>' +
        '<div class="cf-filas">' + borr.map(function (a, i) {
          return '<div class="cf-g"><label class="cf-campo cf-g-nom"><span>Equipo</span><input data-cf-a="' + i + '" data-k="nombre" value="' + esc(a.nombre) + '" maxlength="60"></label>' +
            '<label class="cf-campo cf-g-mon"><span>Valor ($)</span><input data-cf-a="' + i + '" data-k="valor" inputmode="numeric" value="' + esc(verNum(a.valor)) + '"></label>' +
            '<label class="cf-campo cf-g-sel"><span>Vida útil (meses)</span><input data-cf-a="' + i + '" data-k="vida_meses" inputmode="numeric" value="' + esc(a.vida_meses) + '"></label>' +
            '<div class="cf-campo cf-g-sel"><span>Al mes</span><b class="cf-dep">' + pesos(a.valor / Math.max(1, a.vida_meses)) + '</b></div>' +
            '<button class="cf-x" data-cf-aborrar="' + i + '" aria-label="Eliminar ' + esc(a.nombre) + '">×</button></div>'; }).join('') + '</div>' +
        '<div class="cf-barra"><button class="btn sec" data-cf-anuevo="1">+ Agregar equipo</button><button class="btn" data-cf-guardar="eerr">Guardar cambios</button><span class="estado" id="cf-est"></span></div></div>';
    },
    tasas: function () {
      var E = CFG.eerr, pc = function (v) { return verNum(v * 100, 2); };
      var c = function (id, t, v, suf, ayuda) { return '<label class="cf-campo"><span>' + t + '</span><span class="cf-suf">' + (suf === '$' ? '<em>$</em>' : '') + '<input id="' + id + '" inputmode="decimal" value="' + esc(v) + '">' + (suf === '$' ? '' : '<em>' + suf + '</em>') + '</span><small>' + ayuda + '</small></label>'; };
      return '<div class="cj-box"><h2>Impuestos y comisiones</h2><div class="cf-form cf-form-2">' +
        c('cf-t-iva', 'IVA', pc(E.iva), '%', 'Las ventas se muestran sin IVA.') + c('cf-t-idpc', 'Impuesto de primera categoría', pc(E.tasa_idpc), '%', 'Régimen Pro Pyme General: 12,5 %.') +
        c('cf-t-flow', 'Comisión de Flow', pc(E.flow_tarjeta), '%', 'Por cada pago, más IVA.') + c('cf-t-cert', 'Certificados de cada informe completo', verNum(E.cert_costo), '$', 'CAV + multas (el de TAG es gratis), con la comisión de la tarjeta.') +
        '</div><div class="cf-barra"><button class="btn" data-cf-guardar="tasas">Guardar cambios</button><span class="estado" id="cf-est"></span></div></div>';
    }
  };

  // ---------- acciones ----------
  var est = function (s, err) { var e = document.getElementById('cf-est'); if (e) { e.textContent = s; e.className = 'estado' + (err ? ' err' : ''); } };
  var guardarEquipo = function (eq, ok) { est('Guardando…'); return llamar({ op: 'guardar_equipo', equipo: eq }).then(function (r) { if (!r.ok) return est(msgErr(r), true); CFG.equipo = r.equipo; window.__cfgPintar(); C.toast(ok || 'Guardado'); }); };
  var leerFilas = function (attr) { [].forEach.call(app.querySelectorAll('[' + attr + ']'), function (x) { var i = +x.getAttribute(attr), k = x.dataset.k, o = borr[i]; if (!o) return;
    o[k] = x.type === 'checkbox' ? x.checked : (k === 'monto' || k === 'valor' || k === 'vida_meses') ? aNum(x.value) : x.value; }); };
  app.addEventListener('change', function (e) {
    var t = e.target; if (C.TAB !== 'cfg') return;
    if (t.matches('[data-cf-perfil]')) { var eq = CFG.equipo.map(function (x) { return Object.assign({}, x); }); eq[+t.dataset.cfPerfil].perfil = t.value; guardarEquipo(eq, 'Perfil cambiado'); }
    if (t.matches('[data-cf-g],[data-cf-a]')) { sucio = true; if (t.matches('[data-cf-a]')) { leerFilas('data-cf-a'); var d = t.closest('.cf-g').querySelector('.cf-dep'); var a = borr[+t.dataset.cfA]; if (d && a) d.textContent = pesos(a.valor / Math.max(1, a.vida_meses)); } if (t.dataset.k === 'activo') t.closest('.cf-g').classList.toggle('cf-off', !t.checked); }
    if (t.matches('[data-cf-pp]')) { var p = borr[+t.dataset.cfPp]; p.p = p.p || {}; p.p[t.dataset.k] = t.checked; sucio = true; }
    if (t.matches('[data-cf-pnom]')) { borr[+t.dataset.cfPnom].nombre = t.value; sucio = true; }
  });
  app.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t || C.TAB !== 'cfg') return;
    var d = t.dataset;
    if (d.cfIr != null) { if (sucio && !confirm('Tiene cambios sin guardar. ¿Salir igual?')) return; SEC = d.cfIr; borr = null; sucio = false; window.__cfgPintar(); window.scrollTo(0, 0); return; }
    if (d.cfAgregar) {
      var n = document.getElementById('cf-n-nom').value.trim(), m = document.getElementById('cf-n-mail').value.trim().toLowerCase(), pf = document.getElementById('cf-n-perfil').value;
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m)) return est('Escriba un correo válido.', true);
      if (CFG.equipo.some(function (x) { return x.email === m; })) return est('Esa persona ya está en la lista.', true);
      return guardarEquipo(CFG.equipo.concat([{ email: m, nombre: n, perfil: pf }]), 'Persona agregada');
    }
    if (d.cfQuitar != null) { var x = CFG.equipo[+d.cfQuitar]; if (!x || !confirm('¿Quitar a ' + (x.nombre || x.email) + '? Ya no podrá entrar.')) return; return guardarEquipo(CFG.equipo.filter(function (_, i) { return i !== +d.cfQuitar; }), 'Persona quitada'); }
    if (d.cfEnlace) { t.disabled = true; t.textContent = 'Enviando…'; return C.api({ op: 'cert_acceso', email: d.cfEnlace }).then(function () { t.textContent = 'Enlace enviado'; }); }
    if (d.cfPnuevo) { borr.push({ id: 'p' + Date.now().toString(36), nombre: 'Nuevo perfil', p: { pend: true, env: true } }); sucio = true; window.__cfgPintar(); var ins = app.querySelectorAll('.cf-pf-nom'); if (ins.length) { ins[ins.length - 1].focus(); ins[ins.length - 1].select(); } return; }
    if (d.cfPborrar != null) { borr.splice(+d.cfPborrar, 1); sucio = true; return window.__cfgPintar(); }
    if (d.cfPguardar) { [].forEach.call(app.querySelectorAll('[data-cf-pnom]'), function (x) { borr[+x.dataset.cfPnom].nombre = x.value; }); est('Guardando…');
      return llamar({ op: 'guardar_perfiles', perfiles: borr }).then(function (r) { if (!r.ok) return est(msgErr(r), true); CFG.perfiles = r.perfiles; borr = null; sucio = false; window.__cfgPintar(); C.toast('Permisos guardados'); }); }
    if (d.cfGnuevo) { leerFilas('data-cf-g'); borr.push({ nombre: '', monto: 0, moneda: 'CLP', frecuencia: 'mensual', activo: true, fuente: 'real' }); sucio = true; window.__cfgPintar(); var gs = app.querySelectorAll('[data-k="nombre"]'); if (gs.length) gs[gs.length - 1].focus(); return; }
    if (d.cfGborrar != null) { leerFilas('data-cf-g'); var g = borr[+d.cfGborrar]; if (g && g.nombre && !confirm('¿Eliminar «' + g.nombre + '»? Si solo quiere dejar de contarlo, apague «Se cuenta».')) return; borr.splice(+d.cfGborrar, 1); sucio = true; return window.__cfgPintar(); }
    if (d.cfAnuevo) { leerFilas('data-cf-a'); borr.push({ nombre: '', valor: 0, vida_meses: 72 }); sucio = true; window.__cfgPintar(); return; }
    if (d.cfAborrar != null) { leerFilas('data-cf-a'); borr.splice(+d.cfAborrar, 1); sucio = true; return window.__cfgPintar(); }
    if (d.cfGuardar) {
      var E = CFG.eerr, cuerpo = { op: 'guardar_eerr', gastos: E.gastos, activos: E.activos };
      if (SEC === 'gastos') { leerFilas('data-cf-g'); if (borr.some(function (g) { return !String(g.nombre).trim(); })) return est('Falta el nombre de un gasto.', true); cuerpo.gastos = borr; }
      if (SEC === 'equipos') { leerFilas('data-cf-a'); if (borr.some(function (a) { return !String(a.nombre).trim(); })) return est('Falta el nombre de un equipo.', true); cuerpo.activos = borr; }
      if (SEC === 'tasas') { cuerpo.iva = Math.round(aNum(document.getElementById('cf-t-iva').value) * 1e4) / 1e6; cuerpo.tasa_idpc = Math.round(aNum(document.getElementById('cf-t-idpc').value) * 1e4) / 1e6; cuerpo.flow_tarjeta = Math.round(aNum(document.getElementById('cf-t-flow').value) * 1e4) / 1e6; cuerpo.cert_costo = aNum(document.getElementById('cf-t-cert').value); }
      est('Guardando…');
      return llamar(cuerpo).then(function (r) { if (!r.ok) return est(msgErr(r), true); CFG = null; borr = null; sucio = false; C.toast('Guardado · el estado de resultados ya usa estos datos'); window.__cfgPintar(); });
    }
  });

  var css = document.createElement('style');
  css.textContent = '.cf-grupo{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#53627a;margin:22px 0 8px}' +
    '.cf-lista{padding:0!important;overflow:hidden}.cf-item{display:flex;align-items:center;gap:14px;width:100%;background:none;border:0;border-top:1px solid var(--line,#dde4ee);padding:14px 16px;text-align:left;cursor:pointer;color:inherit;font:inherit}.cf-item:first-child{border-top:0}.cf-item:hover{background:rgba(0,110,250,.05)}' +
    '.cf-ic{flex:none;width:40px;height:40px;border-radius:12px;background:#081a3a;color:#fff;display:grid;place-items:center}.cf-ic svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.8}.cf-tx{flex:1;min-width:0}.cf-tx b{display:block;font-size:16px}.cf-tx small{display:block;color:#53627a;font-size:13.5px;margin-top:2px}.cf-fl{font-size:24px;color:#9aa7ba}' +
    '.cf-volver{background:none;border:0;color:#006efa;font:inherit;font-weight:700;font-size:15px;padding:12px 0 4px;cursor:pointer}' +
    '.cf-filas{display:grid;gap:10px}.cf-per{display:grid;grid-template-columns:1fr 220px 230px;gap:12px;align-items:end;padding:12px 0;border-top:1px solid var(--line,#dde4ee)}.cf-per:first-child{border-top:0;padding-top:0}.cf-per-d b{display:block}.cf-per-d small{color:#53627a;word-break:break-all}.cf-tag{font-size:11px;background:#081a3a;color:#fff;border-radius:6px;padding:2px 7px;margin-left:4px;vertical-align:2px}' +
    '.cf-acc{display:flex;gap:6px;flex-wrap:wrap}.cf-rojo{color:#c0392b!important}' +
    '.cf-campo{display:flex;flex-direction:column;gap:4px;min-width:0}.cf-campo>span{font-size:12px;font-weight:700;color:#53627a}.cf-campo small{color:#7a879b;font-size:12px}' +
    '.cf-campo input,.cf-campo select,.cf-pf-nom{width:100%;box-sizing:border-box;height:42px;border:1px solid var(--line,#cfd8e6);border-radius:10px;padding:0 11px;font:inherit;font-size:15px;background:#fff;color:#0f1b2d}' +
    '.cf-suf{display:flex;align-items:center;gap:6px}.cf-suf em{font-style:normal;font-weight:700;color:#53627a}' +
    '.cf-form{display:grid;grid-template-columns:1fr 1fr 200px auto;gap:12px;align-items:end}.cf-form-2{grid-template-columns:1fr 1fr}' +
    '.cf-g{display:grid;grid-template-columns:1.6fr 1fr 120px 150px 130px 36px;gap:10px;align-items:end;padding:10px 0;border-top:1px solid var(--line,#dde4ee)}.cf-g:first-child{border-top:0;padding-top:0}.cf-off .cf-g-nom input,.cf-off .cf-g-mon input{opacity:.5;text-decoration:line-through}.cf-dep{height:42px;display:flex;align-items:center}' +
    '.cf-x{width:36px;height:42px;border:0;background:none;color:#c0392b;font-size:26px;cursor:pointer;border-radius:10px}.cf-x:hover{background:rgba(192,57,43,.08)}' +
    '.cf-barra{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}.cf-barra .estado{margin:0}' +
    '.cf-pf-cab{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px}.cf-pf-cab h2{margin:0}.cf-pf-cab small{color:#53627a;flex:1}.cf-pf-nom{max-width:280px;font-weight:700;font-size:17px}' +
    '.cf-sws{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}' +
    '.cf-sw{display:flex;gap:12px;align-items:flex-start;padding:9px 0;cursor:pointer}.cf-sw input{position:absolute;opacity:0;pointer-events:none}.cf-sw i{flex:none;width:44px;height:26px;border-radius:13px;background:#c9d3e3;position:relative;transition:background .15s;margin-top:1px}.cf-sw i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s;box-shadow:0 1px 3px rgba(0,0,0,.25)}' +
    '.cf-sw input:checked+i{background:#1e7e45}.cf-sw input:checked+i::after{transform:translateX(18px)}.cf-sw input:disabled+i{opacity:.55}.cf-sw input:focus-visible+i{outline:2px solid #006efa;outline-offset:2px}.cf-sw span b{display:block;font-size:15px}.cf-sw span small{display:block;color:#53627a;font-size:13px}.cf-sw-c{align-items:center;padding:0;height:42px;white-space:nowrap}' +
    'html[data-tema=oscuro] .cf-campo input,html[data-tema=oscuro] .cf-campo select,html[data-tema=oscuro] .cf-pf-nom{background:#0f1b2d;color:#dce5f2;border-color:#2a3a55}html[data-tema=oscuro] .cf-item,html[data-tema=oscuro] .cf-per,html[data-tema=oscuro] .cf-g{border-color:#22324c}html[data-tema=oscuro] .cf-ic{background:#1d3a6b}html[data-tema=oscuro] .cf-tx small,html[data-tema=oscuro] .cf-sw span small,html[data-tema=oscuro] .cf-grupo{color:#9fb3d1}' +
    '@media(max-width:760px){.cf-per{grid-template-columns:1fr}.cf-acc{justify-content:flex-start}.cf-form,.cf-form-2{grid-template-columns:1fr}.cf-sws{grid-template-columns:1fr}.cf-g{grid-template-columns:1fr 1fr;position:relative;padding-right:0}.cf-g-nom{grid-column:1/-1;padding-right:40px}.cf-x{position:absolute;right:0;top:28px}.cf-g:first-child .cf-x{top:18px}}';
  document.head.appendChild(css);
})();
