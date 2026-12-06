// transferencia-calculo v3.1 (06-12-2026): v2 + servicio recomendado ($5.900), pagador (quién inicia), CORS localhost solo con TR_CORS_LOCAL=1.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SBU = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(SBU, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const LOCAL = Deno.env.get("TR_CORS_LOCAL") === "1";
function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  const ok = o === "https://sharkautos.cl" || (LOCAL && /^http:\/\/(localhost|127\.0\.0\.1):5173$/.test(o));
  return { "Access-Control-Allow-Origin": ok ? o : "https://sharkautos.cl", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "origin" };
}
let H: Record<string, string> = {};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...H, "content-type": "application/json" } });
const TASA_MIL = 15;

async function vehiculo(patente: string) {
  const r = await fetch(`${SBU}/functions/v1/informe-patente`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "permiso", patente }) });
  const d = await r.json().catch(() => null);
  if (!d || !d.ok || !d.encontrado) return null;
  const vs: any[] = (d.tasacion?.versiones ?? []).filter((v: any) => Number(v.tasacion) > 0)
    .map((v: any) => ({ version: String(v.version ?? ""), tasacion: Math.round(Number(v.tasacion)) }));
  const uniq = vs.filter((v, i) => vs.findIndex((w) => w.version === v.version && w.tasacion === v.tasacion) === i);
  return { patente: d.patente ?? patente, marca: d.marca ?? null, modelo: d.modelo ?? null, anio: d.anio ?? null, exacta: !!d.tasacion?.exacta, versiones: uniq };
}
function elegir(v: any, version?: string, tasacion?: number) {
  if (!v || !v.versiones.length) return { error: "tasacion_no_disponible" };
  const dist = new Set(v.versiones.map((x: any) => x.tasacion));
  if (version) { const f = v.versiones.find((x: any) => x.version === version && (!tasacion || x.tasacion === tasacion)); if (!f) return { error: "version_invalida" }; return { tasacion: f.tasacion, version: f.version }; }
  if (dist.size === 1) return { tasacion: v.versiones[0].tasacion, version: v.versiones[0].version };
  return { error: "version_requerida" };
}
async function config() {
  const { data: c } = await sb.from("tr_config").select("servicio,arancel_rc,notaria,servicios_precio,activo,modo_prueba").eq("id", 1).single();
  if (!c) throw new Error("sin_config");
  return c;
}
async function desglose(precio: number, tasacion: number, quien: string) {
  const c = await config();
  const base = Math.max(precio, tasacion);
  const impM = base * TASA_MIL;
  const fijoM = (c.arancel_rc + c.servicio + (c.notaria ?? 0)) * 1000;
  const totM = impM + fijoM;
  let compM = totM, vendM = 0;
  if (quien === "vendedor") { compM = 0; vendM = totM; } else if (quien === "mitad") { vendM = Math.floor(totM / 2); compM = totM - vendM; }
  return { precio, tasacion, base, base_origen: tasacion > precio ? "tasacion_sii" : "precio", tasa: 0.015, impuesto: impM / 1000, arancel_rc: c.arancel_rc, servicio: c.servicio, notaria: c.notaria ?? null,
    servicios_precio: c.servicios_precio, total: totM / 1000, por_parte: { comprador: compM / 1000, vendedor: vendM / 1000 } };
}

const patOk = (p: string) => /^[A-Z0-9]{5,8}$/.test(p);
const num = (x: unknown) => { const n = Number(String(x ?? "").replace(/\D/g, "")); return Number.isFinite(n) ? n : 0; };
async function hashIp(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "sin_ip").split(",")[0].trim() || "sin_ip";
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|sharkautos"));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
const CONF = ["cedula_vigente", "clave_unica", "no_conyuges", "sin_deuda_alimentos", "datos_veraces"];

// Reglas de firma del cónyuge (vendedor); POR CONFIRMAR con notario / Registro Civil.
function requiereConyuge(estado: string, regimen: string) {
  if (estado === "casado" && regimen === "sociedad_conyugal") return true;
  if (estado === "conviviente_civil") return true;
  return false;
}
const ESTADOS = ["soltero", "casado", "conviviente_civil", "divorciado", "viudo"];
const REGIMENES = ["sociedad_conyugal", "separacion_bienes", "participacion_gananciales", "comunidad", "sin_comunidad"];
const s = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);
// Dirección estructurada: región, comuna, calle y número son obligatorios (de ahí sale el domicilio que usa el Registro Civil).
function dirDe(d: any) {
  if (!d || typeof d !== "object") return null;
  const o = { region: s(d.region, 60), comuna: s(d.comuna, 60), calle: s(d.calle, 100), numero: s(d.numero, 12), depto: s(d.depto, 30) };
  if (!o.region || !o.comuna || o.calle.length < 2 || !o.numero) return null;
  return { ...o, texto: `${o.calle} ${o.numero}${o.depto ? ", " + o.depto : ""}, ${o.comuna}, ${o.region}` };
}

function armarPartes(b: any, estricto = false) {
  const partes: any[] = [], docs: any[] = [];
  for (const rol of ["vendedor", "comprador"]) {
    const x = b[rol]; if (!x || typeof x !== "object") return { error: "datos_incompletos", rol };
    const tipo = x.tipo === "empresa" ? "empresa" : "persona";
    const dir: any = dirDe(x.direccion) ?? (!estricto && s(x.domicilio, 200).length >= 6 ? { texto: s(x.domicilio, 200) } : null); if (!dir) return { error: "direccion_invalida", rol };
    const base = { rol, tipo, nombre: s(x.nombre, 120), rut: s(x.rut, 12), email: s(x.email, 120), telefono: s(x.telefono, 20), domicilio: dir.texto, direccion: dir };
    if (tipo === "empresa") {
      const rp = x.representante; if (!rp || typeof rp !== "object") return { error: "falta_representante", rol };
      partes.push({ ...base, razon_social: s(x.razon_social || x.nombre, 160), nombre: s(x.razon_social || x.nombre, 120), firma_requerida: false });
      partes.push({ rol: `representante_${rol}`, tipo: "persona", nombre: s(rp.nombre, 120), rut: s(rp.rut, 12), email: s(rp.email, 120), telefono: s(rp.telefono, 20), domicilio: dir.texto, direccion: dir, firma_requerida: true });
      docs.push({ rol, tipo: "erut" }, { rol, tipo: "estatuto" });
    } else {
      const ec = ESTADOS.includes(x.estado_civil) ? x.estado_civil : null;
      const rg = REGIMENES.includes(x.regimen) ? x.regimen : null;
      if (!ec) return { error: "falta_estado_civil", rol };
      if (rol === "vendedor" && ec === "casado" && !rg) return { error: "falta_regimen", rol };
      partes.push({ ...base, estado_civil: ec, regimen: rg, firma_requerida: true });
      if (rol === "vendedor" && requiereConyuge(ec, rg ?? "")) {
        const cy = x.conyuge; if (!cy || typeof cy !== "object") return { error: "falta_conyuge", rol };
        partes.push({ rol: "conyuge_vendedor", tipo: "persona", nombre: s(cy.nombre, 120), rut: s(cy.rut, 12), email: s(cy.email, 120), telefono: s(cy.telefono, 20), domicilio: base.domicilio, estado_civil: ec, regimen: rg, firma_requerida: true });
      }
    }
  }
  return { partes, docs };
}

async function completar(b: any) {
  const tok = String(b.t ?? "");
  if (!/^[0-9a-f]{32,64}$/.test(tok)) return { error: "no_existe" };
  const { data: t } = await sb.from("tr_transferencias").select("id").eq("token", tok).maybeSingle();
  if (!t) return { error: "no_existe" };
  const ap: any = armarPartes(b, true);
  if (ap.error) return ap;
  const { data, error } = await sb.rpc("tr_completar_srv", { p: { id: t.id, partes: ap.partes, docs: ap.docs } });
  if (error) return { error: "no_se_pudo_completar" };
  return data?.ok ? { ...data, partes_firman: ap.partes.filter((x: any) => x.firma_requerida).map((x: any) => x.rol), documentos: ap.docs } : data;
}

Deno.serve(async (req) => {
  H = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  const b = await req.json().catch(() => null);
  if (!b) return json({ error: "cuerpo_invalido" }, 400);
  if (b.accion === "completar") return json(await completar(b));
  const patente = String(b.patente ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!patOk(patente)) return json({ error: "patente_invalida" });
  const accion = b.accion;

  if (accion === "consultar") {
    const v = await vehiculo(patente);
    if (!v) return json({ error: "no_encontrada" });
    let sp = 5900; try { sp = (await config()).servicios_precio; } catch { /* usa el valor por defecto */ }
    return json({ ok: true, vehiculo: v, requiere_version: new Set(v.versiones.map((x) => x.tasacion)).size > 1, servicios_precio: sp });
  }

  const precio = num(b.precio);
  if (precio <= 0 || precio > 5_000_000_000) return json({ error: "precio_invalido" });
  const quien = ["comprador", "vendedor", "mitad"].includes(b.quien_paga) ? b.quien_paga : "comprador";
  const v = await vehiculo(patente);
  if (!v) return json({ error: "no_encontrada" });
  const e: any = elegir(v, b.version ? String(b.version) : undefined, num(b.tasacion));
  if (e.error) return json({ error: e.error, vehiculo: v });
  let dg; try { dg = await desglose(precio, e.tasacion, quien); } catch { return json({ error: "servicio_no_disponible" }, 503); }

  if (accion === "calcular") return json({ ok: true, vehiculo: v, version: e.version, desglose: dg });

  // Compatibilidad: formulario antiguo (con vendedor y comprador completos) — se mantiene mientras exista en el sitio.
  if (accion === "iniciar" && b.vendedor && b.comprador) {
    const conf = b.confirmaciones ?? {};
    if (!CONF.every((k) => conf[k] === true)) return json({ error: "confirmaciones_incompletas" });
    const ap: any = armarPartes(b);
    if (ap.error) return json(ap);
    const km = num(b.km);
    const p = { patente, quien_paga: quien, desglose: dg, tasacion_version: e.version, vehiculo: v, km: km > 0 && km < 2_000_000 ? km : null, confirmaciones: conf, ip_hash: await hashIp(req), partes: ap.partes, docs: ap.docs };
    const { data, error } = await sb.rpc("tr_iniciar_srv", { p });
    if (error) return json({ error: "no_se_pudo_iniciar" }, 400);
    if (!data?.ok) return json(data);
    return json({ ...data, id: undefined, desglose: dg, partes_firman: ap.partes.filter((x: any) => x.firma_requerida).map((x: any) => x.rol), documentos: ap.docs });
  }

  if (accion === "iniciar") {
    const conf = b.confirmaciones ?? {};
    if (conf.acepta_terminos !== true) return json({ error: "confirmaciones_incompletas" });
    if (!CONF.every((k) => conf[k] === true)) return json({ error: "confirmaciones_incompletas" });
    const email = s(b.email, 120).toLowerCase(), telefono = s(b.telefono, 20);
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email)) return json({ error: "correo_invalido" });
    if (telefono.replace(/\D/g, "").length < 8) return json({ error: "telefono_invalido" });
    const pagadorRol = b.pagador === "vendedor" ? "vendedor" : "comprador";
    const km = num(b.km);
    const extra = b.servicios === true;
    const cfg = await config();
    const stot = extra ? cfg.servicios_precio : 0;
    const p = {
      patente, desglose: dg, tasacion_version: e.version, vehiculo: v, km: km > 0 && km < 2_000_000 ? km : null, confirmaciones: conf, ip_hash: await hashIp(req),
      pagador_rol: pagadorRol, pagador_email: email, telefono, servicios_total: stot,
      servicios_extra: extra ? [{ id: "informe_completo", nombre: "Informe completo del vehículo", precio: stot }] : [],
    };
    const { data, error } = await sb.rpc("tr_iniciar_min", { p });
    if (error) return json({ error: "no_se_pudo_iniciar" }, 400);
    if (!data?.ok) return json(data);
    return json({ ok: true, token: data.token, modo_prueba: data.modo_prueba, total: Number(dg.total) + stot, desglose: dg, servicios_total: stot });
  }
  return json({ error: "accion_desconocida" }, 400);
});
