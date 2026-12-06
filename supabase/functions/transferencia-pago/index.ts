// transferencia-pago v1 (06-12-2026) — dos pagos con Flow, correos y contacto.
//   POST {accion:'crear', t, tipo:'servicio'|'impuestos'}   → {ok, url}  (el monto sale SIEMPRE de la base de datos)
//   POST {accion:'verificar', t}                            → consulta a Flow los pagos pendientes de ese trámite
//   POST ?accion=flow&p=<id>     (aviso de Flow)            → confirma consultando a Flow (orden y monto)
//   POST|GET ?accion=volver&p=<id> (la persona vuelve)      → confirma y redirige al seguimiento
//   POST {accion:'contacto', tipo:'automotora'|'consulta', nombre, empresa?, telefono, email, mensaje}
// Pago 1 «servicio» = honorarios SharkAutos + servicios recomendados. Pago 2 «impuestos» = impuesto + arancel Registro Civil (+ notaría si se define).
// Secretos: SHARK_FLOW_API_KEY, SHARK_FLOW_SECRET_KEY, RESEND_API_KEY (los mismos de informe-patente). TR_CORS_LOCAL=1 solo para pruebas locales.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const FN = `${URL_SB}/functions/v1/transferencia-pago`;
const PAGINA = "https://sharkautos.cl/";
const ENV = {
  FLOW_KEY: Deno.env.get("SHARK_FLOW_API_KEY") || "", FLOW_SECRET: Deno.env.get("SHARK_FLOW_SECRET_KEY") || "",
  FLOW_BASE: Deno.env.get("SHARK_FLOW_AMBIENTE") === "sandbox" ? "https://sandbox.flow.cl/api" : "https://www.flow.cl/api",
  RESEND: Deno.env.get("RESEND_API_KEY") || "",
};
const LOCAL = Deno.env.get("TR_CORS_LOCAL") === "1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{32,64}$/;
const esc = (x: unknown) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c]);
const pesos = (n: number) => "$" + Math.round(n).toLocaleString("es-CL");
const emailOk = (e: unknown) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e || "").trim());

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  const ok = o === "https://sharkautos.cl" || (LOCAL && /^http:\/\/(localhost|127\.0\.0\.1):5173$/.test(o));
  return { "Access-Control-Allow-Origin": ok ? o : "https://sharkautos.cl", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "origin" };
}
let H: Record<string, string> = {};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...H, "content-type": "application/json" } });

// ---------- Flow ----------
async function firma(params: Record<string, string>) {
  const cadena = Object.keys(params).filter((k) => k !== "s").sort().map((k) => k + params[k]).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(ENV.FLOW_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(cadena));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function flow(metodo: "GET" | "POST", ruta: string, params: Record<string, unknown>) {
  if (!ENV.FLOW_KEY || !ENV.FLOW_SECRET) throw new Error("FLOW_SIN_CLAVES");
  const p: Record<string, string> = { apiKey: ENV.FLOW_KEY, ...Object.fromEntries(Object.entries(params).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])) };
  p.s = await firma(p);
  const qs = new URLSearchParams(p).toString();
  const r = metodo === "GET" ? await fetch(`${ENV.FLOW_BASE}/${ruta}?${qs}`, { signal: AbortSignal.timeout(20000) })
    : await fetch(`${ENV.FLOW_BASE}/${ruta}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: qs, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("flow", ruta, r.status, j?.code, j?.message); throw new Error(`FLOW_${r.status}`); }
  return j;
}
const orden = (p: { id: string; intento: number }) => `TR-${p.id}-${p.intento}`;

// ---------- correo ----------
async function correo(para: string[], asunto: string, cuerpo: string, replyTo?: string) {
  para = [...new Set(para.map((x) => String(x || "").trim().toLowerCase()).filter(emailOk))];
  if (!ENV.RESEND || !para.length) return false;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;background:#f4f7fc;padding:24px 12px"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e3e8f0">
  <div style="background:#081a3a;padding:18px 22px"><img src="https://sharkautos.cl/img/sharkautos-logo-oscuro.png?v=3" alt="SharkAutos" width="180" height="52" style="display:block;border:0;height:auto;max-width:180px"></div>
  <div style="padding:22px;font-size:15px;line-height:1.55;color:#0f1b2d">${cuerpo}</div>
  <div style="padding:14px 22px;background:#f4f7fc;color:#53627a;font-size:12.5px">SharkAutos · SharkAzul SpA · ¿Dudas? Responda este correo o escriba a soporte@sharkazul.com</div></div></div>`;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + ENV.RESEND, "content-type": "application/json" }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ from: "SharkAutos <notificaciones@sharkazul.com>", to: para, reply_to: [replyTo && emailOk(replyTo) ? replyTo : "soporte@sharkazul.com"], subject: asunto, html }) }).catch(() => null);
  if (!r?.ok) console.error("correo", r?.status, r ? (await r.text().catch(() => "")).slice(0, 200) : "");
  return !!r?.ok;
}
const boton = (url: string, txt: string) => `<p style="margin:18px 0"><a href="${esc(url)}" style="background:#006efa;color:#fff;text-decoration:none;padding:13px 22px;border-radius:999px;font-weight:700;display:inline-block">${esc(txt)}</a></p>`;
const linkSeg = (token: string) => `${PAGINA}transferir/seguimiento/?t=${token}`;
async function cfg() { const { data } = await sb.from("tr_config").select("*").eq("id", 1).single(); return data as any; }
async function evento(id: string, tipo: string, detalle: unknown) { await sb.from("tr_eventos").insert({ transferencia_id: id, tipo, detalle }); }

// ---------- montos (siempre desde la base) ----------
function nominal(t: any, tipo: string) {
  if (tipo === "servicio") return Number(t.servicio) + Number(t.servicios_total || 0);
  return Math.round(Number(t.impuesto)) + Number(t.arancel_rc) + Number(t.notaria || 0);
}
const NOMBRE: Record<string, string> = { servicio: "Servicio de transferencia", impuestos: "Impuesto y arancel del Registro Civil" };

async function crear(tok: string, tipo: string) {
  if (!TOKEN.test(tok) || !["servicio", "impuestos"].includes(tipo)) return { ok: false, error: "solicitud_invalida" };
  const { data: t } = await sb.from("tr_transferencias").select("*").eq("token", tok).maybeSingle();
  if (!t) return { ok: false, error: "no_existe" };
  if (t.estado === "bloqueada") return { ok: false, error: "bloqueada" };
  const c = await cfg(); if (!c?.activo) return { ok: false, error: "servicio_no_disponible" };
  const { data: pagos } = await sb.from("tr_pagos").select("*").eq("transferencia_id", t.id);
  const mio = (pagos ?? []).find((p: any) => p.tipo === tipo);
  if (mio?.estado === "pagado") return { ok: false, error: "ya_pagado" };
  if (tipo === "impuestos" && !(pagos ?? []).some((p: any) => p.tipo === "servicio" && p.estado === "pagado")) return { ok: false, error: "falta_pago_servicio" };
  if (tipo === "impuestos" && !t.datos_completos) return { ok: false, error: "falta_datos" };
  if (!emailOk(t.pagador_email)) return { ok: false, error: "sin_correo" };
  const nom = nominal(t, tipo);
  const monto = c.modo_prueba && c.monto_prueba ? Number(c.monto_prueba) : nom;
  if (monto < 1) return { ok: false, error: "monto_invalido" };
  let p: any;
  if (mio) {
    const { data } = await sb.from("tr_pagos").update({ monto, monto_nominal: nom, estado: "pendiente", intento: mio.intento + 1, updated_at: new Date().toISOString() }).eq("id", mio.id).neq("estado", "pagado").select("*").single();
    p = data;
  } else {
    const { data } = await sb.from("tr_pagos").insert({ transferencia_id: t.id, tipo, monto, monto_nominal: nom }).select("*").single();
    p = data;
  }
  if (!p) return { ok: false, error: "no_se_pudo_crear" };
  const j = await flow("POST", "payment/create", { commerceOrder: orden(p), subject: `${NOMBRE[tipo]} · patente ${t.patente}${c.modo_prueba ? " (PRUEBA)" : ""}`, currency: "CLP", amount: monto, email: t.pagador_email,
    urlConfirmation: `${FN}?accion=flow&p=${p.id}`, urlReturn: `${FN}?accion=volver&p=${p.id}`, paymentMethod: 9 });
  if (!j.url || !j.token) throw new Error("FLOW_SIN_URL");
  await sb.from("tr_pagos").update({ flow_token: j.token, flow_orden: j.flowOrder ? String(j.flowOrder) : null }).eq("id", p.id);
  await evento(t.id, "pago_iniciado", { tipo, monto, intento: p.intento });
  if (!mio && tipo === "servicio") await correo([t.pagador_email], `Su solicitud de transferencia · ${t.patente}`, `<p style="margin:0 0 12px"><b>Recibimos su solicitud de transferencia del vehículo ${esc(t.patente)}.</b></p><p>Si no alcanzó a completar el pago, puede retomarlo desde el seguimiento de su trámite. Guarde este correo: el enlace es su acceso.</p>${boton(linkSeg(t.token), "Ver mi trámite")}`).catch(() => null);
  return { ok: true, url: `${j.url}?token=${j.token}`, monto };
}

async function confirmar(pagoId: string, token: string) {
  if (!UUID.test(pagoId)) return { ok: false, motivo: "SIN_PAGO" };
  const { data: p } = await sb.from("tr_pagos").select("*").eq("id", pagoId).maybeSingle();
  if (!p) return { ok: false, motivo: "NO_EXISTE" };
  if (p.estado === "pagado") return { ok: true, ya_estaba: true, p };
  const st = token ? await flow("GET", "payment/getStatus", { token }) : await flow("GET", "payment/getStatusByCommerceId", { commerceId: orden(p) });
  if (String(st.commerceOrder) !== orden(p)) return { ok: false, motivo: "ORDEN_NO_COINCIDE", p };
  const e = Number(st.status);
  if (e === 2) {
    if (Math.round(Number(st.amount)) !== Number(p.monto)) return { ok: false, motivo: "MONTO_NO_COINCIDE", p };
    // solo uno gana si Flow avisa y la persona vuelve al mismo tiempo
    const { data: g } = await sb.from("tr_pagos").update({ estado: "pagado", pagado_at: new Date().toISOString(), flow_orden: st.flowOrder ? String(st.flowOrder) : p.flow_orden,
      medio: String(st.paymentData?.media || "").slice(0, 40), updated_at: new Date().toISOString() }).eq("id", p.id).neq("estado", "pagado").select("*");
    if (g?.length) await despuesDePago(g[0]).catch((x) => console.error("despues_de_pago", String(x?.message)));
    return { ok: true, confirmado: true, p };
  }
  if (e === 3 || e === 4) { await sb.from("tr_pagos").update({ estado: e === 3 ? "rechazado" : "anulado", updated_at: new Date().toISOString() }).eq("id", p.id).eq("estado", "pendiente"); return { ok: true, estado: "rechazado", p }; }
  return { ok: true, estado: "pendiente", p };
}

async function despuesDePago(p: any) {
  const { data: t } = await sb.from("tr_transferencias").select("*, tr_partes(*)").eq("id", p.transferencia_id).single();
  const c = await cfg(); const soporte = c?.email_soporte || "soporte@sharkazul.com";
  const url = linkSeg(t.token);
  const prueba = t.modo_prueba ? `<p style="background:#fff4d6;color:#7a4b00;padding:8px 12px;border-radius:8px"><b>MODO PRUEBA</b></p>` : "";
  const resumen = `<p style="margin:0 0 6px">Vehículo: <b>${esc(t.patente)}</b> ${esc(t.vehiculo?.marca ?? "")} ${esc(t.vehiculo?.modelo ?? "")} ${esc(t.vehiculo?.anio ?? "")}<br>Monto pagado: <b>${pesos(p.monto)}</b></p>`;
  if (p.tipo === "servicio") {
    await sb.from("tr_transferencias").update({ estado: t.estado === "iniciada" ? "revision" : t.estado, pago_estado: "parcial", updated_at: new Date().toISOString() }).eq("id", t.id);
    await evento(t.id, "pago_servicio", { monto: p.monto });
    await correo([t.pagador_email], `Recibimos su pago · Transferencia ${t.patente}`,
      `${prueba}<p style="margin:0 0 12px"><b>Recibimos el pago del servicio de transferencia.</b></p>${resumen}
       <p><b>El siguiente paso:</b> complete los datos del vendedor y del comprador (nombre, RUT, domicilio, celular y correo). Con ellos preparamos el contrato. Después paga el impuesto y el arancel del Registro Civil (${pesos(nominal(t, "impuestos"))}) y recién ahí se firma. Todo desde el seguimiento de su trámite:</p>${boton(url, "Completar los datos")}`);
    await correo([soporte], `💳 Pago 1 recibido · ${t.patente}`, `<p><b>Pago del servicio recibido</b> (${pesos(p.monto)}${t.modo_prueba ? ", PRUEBA" : ""}). Pagador: ${esc(t.pagador_email)} (${esc(t.pagador_rol)}).</p>${boton(url, "Ver trámite")}`);
  } else {
    await sb.from("tr_transferencias").update({ estado: "pagada", pago_estado: "pagado", firmak_pendiente: true, updated_at: new Date().toISOString() }).eq("id", t.id);
    await evento(t.id, "pago_impuestos", { monto: p.monto });
    await evento(t.id, "firmak_pendiente", { motivo: "pagos completos; falta enviar a FirmaK" });
    const partes: any[] = (t.tr_partes ?? []).filter((x: any) => x.firma_requerida);
    await correo(partes.map((x) => x.email), `Pago completo · su transferencia ${t.patente} sigue con la firma`,
      `${prueba}<p style="margin:0 0 12px"><b>Recibimos todos los pagos de la transferencia del vehículo ${esc(t.patente)}.</b></p>${resumen}
       <p>Lo que sigue: <b>usted y la otra parte recibirán, por correo y por WhatsApp, un enlace para firmar</b> el contrato con Clave Única o reconocimiento facial, ante notario. No necesita ir a ninguna notaría.</p>
       <p>Puede ver el avance cuando quiera:</p>${boton(url, "Ver el seguimiento")}`);
    await correo([soporte], `✅ Pagos completos · ${t.patente} — enviar a FirmaK`,
      `<p><b>El trámite de la patente ${esc(t.patente)} está pagado completo y espera el envío a FirmaK.</b>${t.modo_prueba ? " (PRUEBA)" : ""}</p>
       <p>${partes.map((x) => `${esc(x.rol)}: ${esc(x.nombre)} · ${esc(x.rut)} · ${esc(x.email)} · ${esc(x.telefono ?? "")}`).join("<br>")}</p>${boton(url, "Ver trámite")}`);
  }
}

// ---------- contacto (automotoras / consultas) ----------
async function hashIp(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "sin_ip").split(",")[0].trim() || "sin_ip";
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|sharkautos-contacto"));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
async function contacto(b: any, req: Request) {
  const tipo = b.tipo === "automotora" ? "automotora" : "consulta";
  const nombre = String(b.nombre ?? "").trim().slice(0, 120), email = String(b.email ?? "").trim().slice(0, 160).toLowerCase();
  const telefono = String(b.telefono ?? "").trim().slice(0, 30), empresa = String(b.empresa ?? "").trim().slice(0, 160), mensaje = String(b.mensaje ?? "").trim().slice(0, 2000);
  if (nombre.length < 2 || !emailOk(email) || (tipo === "automotora" && telefono.replace(/\D/g, "").length < 8)) return { ok: false, error: "datos_incompletos" };
  if (tipo === "consulta" && mensaje.length < 5) return { ok: false, error: "datos_incompletos" };
  if (b.web) return { ok: true };   // campo trampa para robots
  const ip = await hashIp(req);
  const { count } = await sb.from("tr_contactos").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gt("created_at", new Date(Date.now() - 3600e3).toISOString());
  if ((count ?? 0) >= 5) return { ok: false, error: "demasiados_intentos" };
  await sb.from("tr_contactos").insert({ tipo, nombre, empresa, telefono, email, mensaje, ip_hash: ip });
  const c = await cfg();
  const ok = await correo([c?.email_soporte || "soporte@sharkazul.com"], tipo === "automotora" ? `🚗 Automotora interesada: ${empresa || nombre}` : `✉️ Consulta de transferencia: ${nombre}`,
    `<p><b>${tipo === "automotora" ? "Contacto de automotora" : "Consulta desde «Transferir mi auto»"}</b></p><p>Nombre: ${esc(nombre)}<br>${empresa ? `Empresa: ${esc(empresa)}<br>` : ""}Correo: ${esc(email)}<br>Teléfono: ${esc(telefono)}</p><p style="white-space:pre-wrap">${esc(mensaje)}</p>`, email);
  return { ok: true, enviado: ok };
}

Deno.serve(async (req) => {
  H = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  const url = new URL(req.url);
  const accion = url.searchParams.get("accion");
  try {
    if (accion === "flow" || accion === "volver") {
      const fd = req.method === "POST" ? await req.formData().catch(() => null) : null;
      const token = String(fd?.get("token") || url.searchParams.get("token") || "");
      const pid = String(url.searchParams.get("p"));
      if (accion === "flow") { const r = await confirmar(pid, token); return json({ ok: r.ok }); }
      const r: any = await confirmar(pid, token).catch((e) => ({ ok: false, motivo: String(e.message) }));
      const p = r.p || (UUID.test(pid) ? (await sb.from("tr_pagos").select("*").eq("id", pid).maybeSingle()).data : null);
      let tk = ""; if (p) tk = (await sb.from("tr_transferencias").select("token").eq("id", p.transferencia_id).maybeSingle()).data?.token ?? "";
      const estado = r.confirmado || r.ya_estaba ? "ok" : r.estado === "rechazado" ? "rechazado" : "pendiente";
      return Response.redirect(tk ? `${PAGINA}transferir/seguimiento/?t=${tk}&pago=${estado}` : `${PAGINA}transferir/`, 303);
    }
    if (req.method !== "POST") return json({ error: "metodo" }, 405);
    const b = await req.json().catch(() => null);
    if (!b) return json({ error: "cuerpo_invalido" }, 400);
    if (b.accion === "crear") return json(await crear(String(b.t || ""), String(b.tipo || "")));
    if (b.accion === "verificar") {
      const tok = String(b.t || ""); if (!TOKEN.test(tok)) return json({ ok: false });
      const { data: t } = await sb.from("tr_transferencias").select("id").eq("token", tok).maybeSingle(); if (!t) return json({ ok: false });
      const { data: ps } = await sb.from("tr_pagos").select("id,flow_token").eq("transferencia_id", t.id).eq("estado", "pendiente").not("flow_token", "is", null);
      for (const p of ps ?? []) await confirmar(p.id, "").catch(() => null);
      return json({ ok: true });
    }
    if (b.accion === "contacto") return json(await contacto(b, req));
    return json({ error: "accion_desconocida" }, 400);
  } catch (e) {
    const m = String((e as Error)?.message ?? e);
    console.error("transferencia-pago", m);
    return json({ ok: false, error: /^FLOW/.test(m) ? "pago_no_disponible" : "error" });
  }
});
