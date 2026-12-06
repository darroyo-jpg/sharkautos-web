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
