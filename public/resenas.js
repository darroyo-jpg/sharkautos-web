/* SharkAutos · reseñas públicas (18-11-2026).
   Muestra el promedio y las últimas reseñas de clientes en <section id="sa-resenas"> y agrega la calificación
   a la ficha de producto (JSON-LD) para que Google pueda mostrar las estrellas. No muestra nada hasta tener
   al menos data-min reseñas publicadas (por defecto 5). En la web solo se muestran comentarios de 5 estrellas (pedido de David,
   18-11-2026); la nota promedio y su cantidad, que es lo que lee Google, incluyen todas las calificaciones autorizadas. Las reseñas vienen de la Edge Function sharkautos-resenas. */
(function () {
  var S = document.getElementById('sa-resenas'); if (!S) return; return; /* oculto por David 30-11-2026; quitar este return para mostrar de nuevo */
  var MIN = +(S.getAttribute('data-min') || 5);
  var API = 'https://whdkimkojooargvpzcjg.supabase.co/functions/v1/sharkautos-resenas?op=resumen';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function est(n) { var m = Math.round(n * 2) / 2, h = ''; for (var i = 1; i <= 5; i++) h += '<span' + (i <= m ? ' class="on"' : i - 0.5 === m ? ' class="me"' : '') + '>★</span>'; return h; }
  function coma(n) { return String(n).replace('.', ','); }
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function fecha(f) { var p = f.split('-'); return +p[2] + ' ' + MES[+p[1] - 1] + ' ' + p[0]; }
  fetch(API).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !(d.total >= MIN)) return;
    var css = '<style>#sa-resenas{padding:44px 0;background:#f4f7fc}#sa-resenas .sr-w{max-width:1100px;margin:0 auto;padding:0 18px}' +
      '#sa-resenas .sr-top{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 22px;margin:0 0 20px}' +
      '#sa-resenas h2{margin:0;width:100%;font-family:var(--fh,"Archivo",Arial,sans-serif);font-size:clamp(24px,4vw,34px);color:#0f1b2d;line-height:1.15}' +
      '#sa-resenas .sr-num{font-family:var(--fh,"Archivo",Arial,sans-serif);font-size:56px;font-weight:800;line-height:1;color:#081a3a}' +
      '#sa-resenas .sr-est span{font-size:26px;color:#c9d3e3;letter-spacing:1px}#sa-resenas .sr-est span.on{color:#f5a400}#sa-resenas .sr-est span.me{background:linear-gradient(90deg,#f5a400 50%,#c9d3e3 50%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
      '#sa-resenas .sr-tot{color:#53627a;font-size:15px;margin-top:2px}' +
      '#sa-resenas .sr-lista{display:flex;gap:28px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 14px;-webkit-overflow-scrolling:touch}' +
      '#sa-resenas figure{margin:0;flex:0 0 min(320px,82%);scroll-snap-align:start;padding:0}' +
      '#sa-resenas figure .sr-est span{font-size:18px}#sa-resenas blockquote{margin:6px 0 10px;font-size:17px;line-height:1.5;color:#0f1b2d}' +
      '#sa-resenas figcaption{font-size:14px;color:#53627a}#sa-resenas figcaption b{color:#0f1b2d}' +
      '#sa-resenas .sr-nota{margin:12px 0 0;font-size:13px;color:#53627a}</style>';
    var items = (d.ultimas || []).map(function (r) {
      return '<figure><div class="sr-est" aria-label="' + r.estrellas + ' de 5 estrellas">' + est(r.estrellas) + '</div><blockquote>«' + esc(r.texto) + '»</blockquote><figcaption><b>' + esc(r.nombre) + '</b> · ' + fecha(r.fecha) + '</figcaption></figure>';
    }).join('');
    S.innerHTML = css + '<div class="sr-w"><div class="sr-top"><h2>Lo que dicen quienes ya revisaron su auto</h2><div class="sr-num">' + coma(d.promedio.toFixed(1)) + '</div><div><div class="sr-est" aria-label="' + coma(d.promedio) + ' de 5 estrellas">' + est(d.promedio) + '</div><div class="sr-tot">' + d.total + ' calificaciones de clientes</div></div></div>' +
      (items ? '<div class="sr-lista">' + items + '</div>' : '') + '<p class="sr-nota">Nota promedio de todos los clientes que calificaron su informe. Solo pueden calificar quienes compraron un informe.</p></div>';
    S.hidden = false;
    // estrellas para Google: se agregan a la ficha de producto que ya tiene la página
    [].forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) {
      try {
        var j = JSON.parse(s.textContent); if (j['@type'] !== 'Product') return;
        j.aggregateRating = { '@type': 'AggregateRating', ratingValue: d.promedio, bestRating: 5, worstRating: 1, ratingCount: d.total };
        j.review = (d.ultimas || []).slice(0, 5).map(function (r) { return { '@type': 'Review', author: { '@type': 'Person', name: r.nombre }, datePublished: r.fecha, reviewBody: r.texto, reviewRating: { '@type': 'Rating', ratingValue: r.estrellas, bestRating: 5, worstRating: 1 } }; });
        s.textContent = JSON.stringify(j);
      } catch (e) { }
    });
  }).catch(function () { });
})();
