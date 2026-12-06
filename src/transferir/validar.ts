// Validaciones del lado del cliente (el servidor vuelve a validar todo; esto es solo comodidad).
export function limpiarRut(r: unknown) { return String(r || "").replace(/[^0-9kK]/g, "").toUpperCase(); }
export function formatoRut(r: unknown) {
  const c = limpiarRut(r); if (c.length < 2) return c;
  const cuerpo = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, "."); return `${cuerpo}-${c.slice(-1)}`;
}
export function rutOk(r: unknown) {
  const c = limpiarRut(r); if (c.length < 8 || c.length > 9) return false;
  const cuerpo = c.slice(0, -1), dv = c.slice(-1); let s = 0, m = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) { s += Number(cuerpo[i]) * m; m = m === 7 ? 2 : m + 1; }
  const e = 11 - (s % 11); const d = e === 11 ? "0" : e === 10 ? "K" : String(e);
  return d === dv;
}
export const emailOk = (e: unknown) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e || "").trim());
export const telOk = (t: unknown) => String(t || "").replace(/\D/g, "").length >= 8;
export const pesos = (n: number | string) => "$" + Number(n).toLocaleString("es-CL", { maximumFractionDigits: 3 });
// Reglas de firma del cónyuge (vendedor) — las pidió David; por confirmar con el notario / Registro Civil.
export function requiereConyuge(estado: string, regimen: string) {
  return (estado === "casado" && regimen === "sociedad_conyugal") || estado === "conviviente_civil";
}
// Formatos de patente en Chile. Actual (desde 2007): 4 consonantes + 2 números (sin vocales ni M, N, Ñ, Q). Antiguo: 2 letras + 4 números.
// Motos y remolques: 3 letras + 2 números (actual sin vocales) o 2 letras + 3 números (antiguo).

export function patenteError(p: string) {
  const x = String(p || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (x.length < 5) return "Escriba la patente completa. Ej: BBCC12 (formato actual) o AB1234 (formato antiguo).";
  const actual = /^[BCDFGHJKLPRSTVWXYZ]{4}[0-9]{2}$/, actualMoto = /^[BCDFGHJKLPRSTVWXYZ]{3}[0-9]{2}$/;
  if (actual.test(x) || actualMoto.test(x) || /^[A-Z]{2}\d{4}$/.test(x) || /^[A-Z]{2}\d{3}$/.test(x)) return "";
  if (/^[A-Z]{4}\d{2}$/.test(x) || /^[A-Z]{3}\d{2}$/.test(x))
    return "Esa patente no existe: las patentes del formato actual (4 letras y 2 números) no usan vocales (A, E, I, O, U) ni las letras M, N, Ñ y Q. Revise cada letra. Si su auto es antiguo, la patente son 2 letras y 4 números (ej: AB1234).";
  return "El formato de la patente no es válido. Los formatos en Chile son: BBCC12 (actual: 4 consonantes y 2 números) o AB1234 (antiguo: 2 letras y 4 números).";
}
