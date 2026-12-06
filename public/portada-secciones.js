/* SharkAutos · portada: hasta dónde bajan las visitas (02-12-2026, pedido de David).
   Registra una sola vez por visita cada sección que la persona alcanzó a ver. Se ve en el centro de certificados, pestaña «Mi web». */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var URL = 'https://whdkimkojooargvpzcjg.supabase.co/functions/v1/sharkautos-visita';
  var vistas = {};
  function ev(sec) {
    if (vistas[sec]) return; vistas[sec] = 1;
    try { fetch(URL, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tipo: 'portada', ruta: '/#' + sec, ref: document.referrer }) }).catch(function () {}); } catch (e) {}
  }
  // sección de la portada → nombre corto que se guarda
  var SECS = { 'v-elija': 'precios', 'v-vehiculos': 'vehiculos', 'v-incluye': 'incluye', 'v-ejemplo': 'ejemplo', 'v-blog': 'blog', 'talleres': 'talleres', 'v-faq': 'preguntas', 'v-informe': 'informe' };
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, s = el.getAttribute('data-sa-sec');
      if (!s || el.offsetHeight < 40) return;   // secciones ocultas no cuentan
      ev(s); io.unobserve(el);
    });
  }, { threshold: 0, rootMargin: '0px 0px -45% 0px' });   // cuenta cuando la sección llega a la mitad de la pantalla
  Object.keys(SECS).forEach(function (id) { var el = document.getElementById(id); if (el) { el.setAttribute('data-sa-sec', SECS[id]); io.observe(el); } });
  // final del informe gratis (después de buscar una patente) y pie de página
  var fin = function (el, s) { if (el) { el.setAttribute('data-sa-sec', s); io.observe(el); } };
  fin(document.querySelector('footer'), 'fin');
  var inf = document.getElementById('v-informe');
  // el informe gratis aparece al buscar una patente: se vuelve a mirar cuando se muestra o cambia
  if (inf) new MutationObserver(function () {
    if (inf.classList.contains('oculto') || inf.offsetHeight < 40) return;
    if (!vistas.informe) { io.unobserve(inf); io.observe(inf); }
    var u = inf.lastElementChild;
    if (u && !vistas.informe_fin) { io.unobserve(u); fin(u, 'informe_fin'); }
  }).observe(inf, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
})();
