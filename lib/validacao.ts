/** Validações usadas no servidor (o navegador também valida, mas nunca é confiável). */
export const soDigitos = (v: string) => v.replace(/\D/g, "");

export const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

export function emailValido(v: string) {
  return v.length <= 120 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v);
}

export function celularValido(v: string) {
  const d = soDigitos(v);
  if (d.length !== 10 && d.length !== 11) return false;
  if (Number(d.slice(0, 2)) < 11) return false;
  return !(d.length === 11 && d[2] !== "9");
}

export function cpfValido(v: string) {
  const c = soDigitos(v);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  for (const n of [9, 10]) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    let d = (s * 10) % 11; if (d === 10) d = 0;
    if (d !== Number(c[n])) return false;
  }
  return true;
}

export function nascimentoValido(v: string, hoje: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v > hoje) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && Number(v.slice(0, 4)) >= 1900;
}

/** Chave do telefone: DDD + últimos 8 dígitos (ignora +55 e o 9 extra). Igual à usada em /api/acompanhar. */
export function chaveTelefone(t: string) {
  let d = soDigitos(t); if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  return d.slice(0, 2) + d.slice(-8);
}

/** Número pronto para wa.me (com 55). */
export function telefoneWa(t: string) { const d = soDigitos(t); return d.length <= 11 ? `55${d}` : d; }

export const primeiroNome = (n: string) => (n.trim().split(/\s+/)[0] || "").replace(/^./, (c) => c.toLocaleUpperCase("pt-BR"));
export const hojeBR = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
export const diaBR = (iso: string) => iso.split("-").reverse().join("/");
export function somarDias(iso: string, dias: number) {
  const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10);
}
