// transferencia-certificados v1 (06-12-2026) — pestaña «Transferencias» de sharkautos.cl/certificados/ + receptor de documentos notariados.
// Acceso: la MISMA llave de /certificados/ (HMAC 'certificados|<service key>', 30 días) y los mismos correos autorizados (informes_patente_ajustes.certificados_correos).
//   POST {op:'lista', k}                              → trámites recientes con partes, pagos y documentos notariados
//   POST {op:'subir', k, id, nombre}                  → URL firmada para subir el PDF notariado a tr-docs
//   POST {op:'registrar', k, id, ruta, nombre}        → registra el PDF subido (origen manual)
//   POST {op:'ver', k, nid}                           → URL firmada para ver/descargar
//   POST {op:'enviar', k, nid, extra?}                → envía el PDF por correo al vendedor, comprador (y representantes), con registro
//   POST ?accion=documento (header x-firmak-secret)   → FirmaK entrega un documento: {referencia (id del trámite), nombre, pdf_base64}
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const URL_SB = Deno.env.get("SUPABASE_URL")!, SERVICIO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const sb = createClient(URL_SB, SERVICIO, { auth: { persistSession: false } });
const RESEND = Deno.env.get("RESEND_API_KEY") || "";
const SECRETO_FK = Deno.env.get("FIRMAK_WEBHOOK_SECRET") || "";
const BUCKET = "tr-docs", PAGINA = "https://sharkautos.cl/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const emailOk = (e: unknown) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e || "").trim());
const esc = (x: unknown) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c]);
const cors = { "Access-Control-Allow-Origin": "https://sharkautos.cl", "Access-Control-Allow-Headers": "content-type, x-firmak-secret", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "origin" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json" } });
function igual(a: string, b: string) { if (!a || !b || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }

// ---- llave de /certificados/ (idéntica a informe-patente) ----
let llave: CryptoKey | null = null;
async function firmaCert(txt: string) {
  if (!llave) llave = await crypto.subtle.importKey("raw", new TextEncoder().encode("certificados|" + SERVICIO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", llave, new TextEncoder().encode(txt)));
  return Array.from(s.slice(0, 20)).map((v) => v.toString(16).padStart(2, "0")).join("");
}
const deb64u = (s: string) => { try { return decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))); } catch { return ""; } };
async function quien(k: unknown): Promise<string | null> {
  const m = /^([A-Za-z0-9_-]{4,200})\.(\d{13})\.([0-9a-f]{40})$/.exec(String(k || ""));
  if (!m || Date.now() > Number(m[2]) || !igual(await firmaCert(m[1] + "." + m[2]), m[3])) return null;
  const email = deb64u(m[1]).toLowerCase();
  const { data } = await sb.from("informes_patente_ajustes").select("v").eq("k", "certificados_correos").maybeSingle();
  const v: any = data?.v;
  const lista = (Array.isArray(v) ? v : String(v || "").split(/[\s,]+/)).map((x: string) => String(x).trim().toLowerCase());
  return lista.includes(email) ? email : null;
}

async function correo(para: string[], asunto: string, cuerpo: string, adjuntos?: { filename: string; content: string }[]) {
  para = [...new Set(para.map((x) => String(x || "").trim().toLowerCase()).filter(emailOk))];
  if (!RESEND || !para.length) return false;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;background:#f4f7fc;padding:24px 12px"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e3e8f0">
  <div style="background:#081a3a;padding:18px 22px"><img src="https://sharkautos.cl/img/sharkautos-logo-oscuro.png?v=3" alt="SharkAutos" width="180" height="52" style="display:block;border:0;height:auto;max-width:180px"></div>
  <div style="padding:22px;font-size:15px;line-height:1.55;color:#0f1b2d">${cuerpo}</div>
  <div style="padding:14px 22px;background:#f4f7fc;color:#53627a;font-size:12.5px">SharkAutos · SharkAzul SpA · ¿Dudas? Responda este correo o escriba a soporte@sharkazul.com</div></div></div>`;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + RESEND, "content-type": "application/json" }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ from: "SharkAutos <notificaciones@sharkazul.com>", to: para, reply_to: ["soporte@sharkazul.com"], subject: asunto, html, ...(adjuntos?.length ? { attachments: adjuntos } : {}) }) }).catch(() => null);
  if (!r?.ok) console.error("correo", r?.status, r ? (await r.text().catch(() => "")).slice(0, 200) : "");
  return !!r?.ok;
}
const b64 = (buf: ArrayBuffer) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const limpio = (n: string) => String(n || "documento.pdf").replace(/[^\w.\- áéíóúñÁÉÍÓÚÑ]/g, "_").slice(0, 90);

async function destinatarios(id: string) {
  const { data: ps } = await sb.from("tr_partes").select("rol,nombre,email").eq("transferencia_id", id);
  return (ps ?? []).filter((p: any) => ["vendedor", "comprador", "representante_vendedor", "representante_comprador"].includes(p.rol) && emailOk(p.email));
}

async function lista() {
  const { data: ts } = await sb.from("tr_transferencias").select("id,patente,estado,pago_estado,created_at,modo_prueba,vehiculo,precio,firmak_pendiente,docs_enviados_at,tr_partes(rol,nombre,email,rut),tr_pagos(tipo,estado,monto,pagado_at),tr_notariados(id,nombre,origen,recibido_at,enviado_at,enviado_a)").order("created_at", { ascending: false }).limit(60);
  return ts ?? [];
}

async function guardarNotariado(id: string, nombre: string, ruta: string, origen: "manual" | "firmak", por: string) {
  const { data, error } = await sb.from("tr_notariados").insert({ transferencia_id: id, nombre: limpio(nombre), ruta, origen, subido_por: por }).select("*").single();
  if (error) throw new Error(error.message);
  await sb.from("tr_eventos").insert({ transferencia_id: id, tipo: "documento_notariado_recibido", detalle: { origen, nombre: data.nombre } });
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const url = new URL(req.url);
  try {
    // ---- FirmaK entrega un documento notariado ----
    if (url.searchParams.get("accion") === "documento") {
      if (!SECRETO_FK) return json({ error: "firmak_no_configurado" }, 503);
      if (!igual(req.headers.get("x-firmak-secret") ?? "", SECRETO_FK)) return json({ error: "no_autorizado" }, 401);
      const b = await req.json().catch(() => null);
      if (!b || !UUID.test(String(b.referencia || ""))) return json({ error: "referencia_invalida" }, 400);
      const { data: t } = await sb.from("tr_transferencias").select("id,patente").eq("id", b.referencia).maybeSingle();
      if (!t) return json({ error: "no_existe" }, 404);
      let bytes: Uint8Array | null = null;
      if (typeof b.pdf_base64 === "string") bytes = Uint8Array.from(atob(b.pdf_base64), (c) => c.charCodeAt(0));
      else if (typeof b.url === "string" && /^https:\/\//.test(b.url)) { const r = await fetch(b.url, { signal: AbortSignal.timeout(30000) }); if (r.ok) bytes = new Uint8Array(await r.arrayBuffer()); }
      if (!bytes || bytes.length < 100 || bytes.length > 25_000_000 || String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") return json({ error: "no_es_pdf" }, 400);
      const nombre = limpio(b.nombre || `documento-notariado-${t.patente}.pdf`);
      const ruta = `notariados/${t.id}/${Date.now()}-${nombre}`;
      const up = await sb.storage.from(BUCKET).upload(ruta, bytes, { contentType: "application/pdf", upsert: false });
      if (up.error) return json({ error: "no_se_guardo" }, 500);
      const fila = await guardarNotariado(t.id, nombre, ruta, "firmak", "firmak");
      await correo(["soporte@sharkazul.com"], `📄 Documento notariado recibido · ${t.patente}`, `<p><b>FirmaK entregó un documento notariado de la patente ${esc(t.patente)}.</b></p><p>Ya está en el módulo de certificados, pestaña «Transferencias», listo para enviar al comprador y al vendedor.</p><p style="margin:18px 0"><a href="${PAGINA}certificados/" style="background:#006efa;color:#fff;text-decoration:none;padding:13px 22px;border-radius:999px;font-weight:700;display:inline-block">Abrir certificados</a></p>`);
      return json({ ok: true, id: fila.id });
    }

    if (req.method !== "POST") return json({ error: "metodo" }, 405);
    const b = await req.json().catch(() => null);
    if (!b) return json({ error: "cuerpo_invalido" }, 400);
    const quienEs = await quien(b.k);
    if (!quienEs) return json({ ok: false, error: "SIN_ACCESO" });

    if (b.op === "lista") return json({ ok: true, transferencias: await lista() });

    if (b.op === "subir") {
      if (!UUID.test(String(b.id))) return json({ ok: false, error: "NO_EXISTE" });
      const nombre = limpio(b.nombre);
      const ruta = `notariados/${b.id}/${Date.now()}-${nombre}`;
      const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(ruta);
      if (error || !data) return json({ ok: false, error: "NO_SUBIO" });
      return json({ ok: true, url: data.signedUrl, ruta, nombre });
    }
    if (b.op === "registrar") {
      if (!UUID.test(String(b.id)) || !String(b.ruta).startsWith(`notariados/${b.id}/`)) return json({ ok: false, error: "NO_EXISTE" });
      const dl = await sb.storage.from(BUCKET).download(String(b.ruta));
      if (dl.error || !dl.data) return json({ ok: false, error: "NO_SUBIO" });
      const head = new Uint8Array(await dl.data.slice(0, 4).arrayBuffer());
      if (String.fromCharCode(...head) !== "%PDF") { await sb.storage.from(BUCKET).remove([String(b.ruta)]); return json({ ok: false, error: "NO_ES_PDF" }); }
      const fila = await guardarNotariado(String(b.id), String(b.nombre || "documento.pdf"), String(b.ruta), "manual", quienEs);
      return json({ ok: true, id: fila.id });
    }
    if (b.op === "ver") {
      if (!UUID.test(String(b.nid))) return json({ ok: false, error: "NO_EXISTE" });
      const { data: n } = await sb.from("tr_notariados").select("ruta").eq("id", b.nid).maybeSingle();
      if (!n) return json({ ok: false, error: "NO_EXISTE" });
      const s = await sb.storage.from(BUCKET).createSignedUrl(n.ruta, 600);
      return json({ ok: !!s.data, url: s.data?.signedUrl });
    }
    if (b.op === "enviar") {
      if (!UUID.test(String(b.nid))) return json({ ok: false, error: "NO_EXISTE" });
      const { data: n } = await sb.from("tr_notariados").select("*").eq("id", b.nid).maybeSingle();
      if (!n) return json({ ok: false, error: "NO_EXISTE" });
      const { data: t } = await sb.from("tr_transferencias").select("id,patente,token,vehiculo").eq("id", n.transferencia_id).single();
      const dests = await destinatarios(t.id);
      const extra = (Array.isArray(b.extra) ? b.extra : []).map((x: unknown) => String(x).trim().toLowerCase()).filter(emailOk).slice(0, 3);
      const para = [...new Set([...dests.map((d: any) => String(d.email).toLowerCase()), ...extra])];
      if (!para.length) return json({ ok: false, error: "SIN_DESTINATARIOS" });
      const dl = await sb.storage.from(BUCKET).download(n.ruta);
      if (dl.error || !dl.data) return json({ ok: false, error: "NO_SUBIO" });
      const contenido = b64(await dl.data.arrayBuffer());
      const v = t.vehiculo || {};
      const ok = await correo(para, `Sus documentos notariados · transferencia ${t.patente}`,
        `<p style="margin:0 0 12px"><b>Su transferencia del vehículo ${esc(t.patente)} ${esc(v.marca ?? "")} ${esc(v.modelo ?? "")} ya fue firmada y autorizada por el notario.</b></p>
         <p>Adjuntamos el documento notariado. Guárdelo: es su respaldo de la compraventa.</p>
         <p>Puede ver el estado del trámite en el seguimiento:</p><p style="margin:18px 0"><a href="${PAGINA}transferir/seguimiento/?t=${esc(t.token)}" style="background:#006efa;color:#fff;text-decoration:none;padding:13px 22px;border-radius:999px;font-weight:700;display:inline-block">Ver mi trámite</a></p>`,
        [{ filename: n.nombre.endsWith(".pdf") ? n.nombre : n.nombre + ".pdf", content: contenido }]);
      if (!ok) return json({ ok: false, error: "CORREO" });
      const hist = Array.isArray(n.enviado_a) ? n.enviado_a : [];
      await sb.from("tr_notariados").update({ enviado_at: new Date().toISOString(), enviado_a: [...hist, { at: new Date().toISOString(), por: quienEs, para }] }).eq("id", n.id);
      await sb.from("tr_transferencias").update({ docs_enviados_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", t.id);
      await sb.from("tr_eventos").insert({ transferencia_id: t.id, tipo: "documentos_enviados", detalle: { para, por: quienEs, nombre: n.nombre } });
      return json({ ok: true, a: para });
    }
    return json({ ok: false, error: "OP" }, 400);
  } catch (e) {
    console.error("transferencia-certificados", String((e as Error)?.message ?? e));
    return json({ ok: false, error: "ERROR" });
  }
});
