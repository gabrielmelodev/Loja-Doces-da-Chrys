import crypto from "node:crypto";

/* ------------------------------------------------------------------ */
/*  Respostas e utilitários                                           */
/* ------------------------------------------------------------------ */

export const erro = (mensagem: string, status = 400, headers: Record<string, string> = {}) =>
  Response.json({ erro: mensagem }, { status, headers: { "Cache-Control": "no-store", ...headers } });

export const ok = (corpo: unknown = { ok: true }, init: ResponseInit = {}) =>
  Response.json(corpo, { ...init, headers: { "Cache-Control": "no-store", ...(init.headers || {}) } });

/** IP do cliente. Atrás de proxy (Vercel, Railway, Nginx) o primeiro valor de x-forwarded-for é o do visitante. */
export function ipDe(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  return (xf?.split(",")[0] || req.headers.get("x-real-ip") || "local").trim().slice(0, 64);
}

/** Endereço público do site (SITE_URL ou o host da requisição). */
export function origemDe(req: Request): string {
  const fixo = process.env.SITE_URL?.replace(/\/$/, "");
  if (fixo) return fixo;
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return `${proto}://${req.headers.get("host")}`;
}

/**
 * Proteção contra requisições vindas de outros sites (CSRF / abuso do formulário).
 * Navegadores sempre enviam Origin em POST/PUT/PATCH/DELETE; se vier, precisa ser o nosso site.
 */
export function mesmaOrigem(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const o = new URL(origin);
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    if (o.host === host) return true;
    const fixo = process.env.SITE_URL ? new URL(process.env.SITE_URL).host : "";
    return !!fixo && o.host === fixo;
  } catch { return false; }
}

/** Lê o corpo JSON com limite de tamanho (evita corpo gigante). */
export async function lerJson(req: Request, maxBytes = 8192): Promise<Record<string, unknown> | null> {
  try {
    const texto = await req.text();
    if (texto.length > maxBytes) return null;
    const v = JSON.parse(texto);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch { return null; }
}

/* ------------------------------------------------------------------ */
/*  Limite de requisições (em memória)                                */
/*  Observação: em hospedagem serverless cada instância tem a sua      */
/*  memória; para limite global use um serviço como Upstash/Redis.     */
/* ------------------------------------------------------------------ */

const baldes = new Map<string, number[]>();

export function limitar(chave: string, max: number, janelaMs: number): { ok: boolean; esperaS: number } {
  const agora = Date.now();
  const recentes = (baldes.get(chave) || []).filter((t) => agora - t < janelaMs);
  if (recentes.length >= max) return { ok: false, esperaS: Math.ceil((janelaMs - (agora - recentes[0])) / 1000) };
  recentes.push(agora);
  baldes.set(chave, recentes);
  if (baldes.size > 5000) for (const [k, v] of baldes) if (!v.some((t) => agora - t < janelaMs)) baldes.delete(k);
  return { ok: true, esperaS: 0 };
}

export const negarSeExceder = (req: Request, nome: string, max: number, janelaMs: number): Response | null => {
  const r = limitar(`${nome}:${ipDe(req)}`, max, janelaMs);
  return r.ok ? null : erro(`Muitas tentativas. Tente de novo em ${Math.max(1, Math.ceil(r.esperaS / 60))} min.`, 429, { "Retry-After": String(r.esperaS) });
};

/* ------------------------------------------------------------------ */
/*  Segredos e HMAC                                                   */
/* ------------------------------------------------------------------ */

/** Segredo do app. Defina APP_SECRET (32+ caracteres aleatórios) no servidor. */
function segredo(): string {
  const s = process.env.APP_SECRET;
  if (s && s.length >= 16) return s;
  // Sem APP_SECRET: deriva de valores que só o servidor conhece (funciona, mas defina APP_SECRET).
  return crypto.createHash("sha256").update(`chrys|${process.env.ADMIN_PASSWORD || ""}|${process.env.SUPABASE_SERVICE_ROLE_KEY || ""}`).digest("hex");
}

export const hmac = (contexto: string, valor: string) =>
  crypto.createHmac("sha256", segredo()).update(`${contexto}|${valor}`).digest("hex");

const iguais = (a: string, b: string) => {
  const h = (v: string) => crypto.createHash("sha256").update(v).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};

/** Hash que não permite voltar ao dado original (usado para IP e CPF). */
export const hashDado = (tipo: "ip" | "cpf", valor: string) => hmac(tipo, valor).slice(0, 40);

/* ------------------------------------------------------------------ */
/*  Sessão do administrador (cookie HttpOnly assinado)                 */
/* ------------------------------------------------------------------ */

export const COOKIE_ADMIN = "chrys_admin";
const SESSAO_MS = 8 * 60 * 60 * 1000;

// Inclui a senha atual na assinatura: trocar ADMIN_PASSWORD derruba todas as sessões abertas.
const assinaturaSessao = (corpo: string) => hmac("sessao", `${corpo}|${process.env.ADMIN_PASSWORD || ""}`);

export function criarCookieSessao(req: Request): string {
  const corpo = `${Date.now() + SESSAO_MS}.${crypto.randomBytes(12).toString("hex")}`;
  const seguro = origemDe(req).startsWith("https://") ? "; Secure" : "";
  return `${COOKIE_ADMIN}=${corpo}.${assinaturaSessao(corpo)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSAO_MS / 1000}${seguro}`;
}

export const cookieEncerrado = () => `${COOKIE_ADMIN}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;

function sessaoValida(req: Request): boolean {
  const cookie = req.headers.get("cookie") || "";
  const m = new RegExp(`(?:^|;\\s*)${COOKIE_ADMIN}=([^;]+)`).exec(cookie);
  if (!m) return false;
  const partes = m[1].split(".");
  if (partes.length !== 3) return false;
  const corpo = `${partes[0]}.${partes[1]}`;
  if (!(Number(partes[0]) > Date.now())) return false;
  return iguais(partes[2], assinaturaSessao(corpo));
}

/* ------------------------------------------------------------------ */
/*  Bloqueio por tentativas de senha erradas                          */
/* ------------------------------------------------------------------ */

const MAX_FALHAS = 5, JANELA_FALHAS = 15 * 60 * 1000;
const falhas = new Map<string, number[]>();
const recentesFalhas = (ip: string) => (falhas.get(ip) || []).filter((t) => Date.now() - t < JANELA_FALHAS);
const bloqueado = (ip: string) => recentesFalhas(ip).length >= MAX_FALHAS;
const registrarFalha = (ip: string) => { falhas.set(ip, [...recentesFalhas(ip), Date.now()]); };

/** Registra o resultado de um login (usado só pela rota /api/admin). */
export function senhaCorreta(req: Request): boolean {
  const esperado = process.env.ADMIN_PASSWORD || "";
  const enviado = req.headers.get("x-admin-password") || "";
  return !!esperado && !!enviado && iguais(enviado, esperado);
}

/**
 * Autoriza chamadas do painel. Aceita o cookie de sessão (preferido) ou, para o login,
 * o cabeçalho x-admin-password. Retorna null se autorizado, ou a Response de erro.
 */
export function checarAdmin(req: Request): Response | null {
  if (!process.env.ADMIN_PASSWORD) return erro("Defina a variável ADMIN_PASSWORD no servidor para liberar o painel.", 503);
  const ip = ipDe(req);
  if (bloqueado(ip)) return erro("Muitas tentativas incorretas. Aguarde 15 minutos.", 429, { "Retry-After": "900" });

  if (sessaoValida(req)) {
    const leitura = req.method === "GET" || req.method === "HEAD";
    if (!leitura && !mesmaOrigem(req)) return erro("Origem não autorizada.", 403);
    return null;
  }
  const enviado = req.headers.get("x-admin-password") || "";
  if (!enviado) return erro("Sessão expirada. Entre novamente.", 401);
  if (senhaCorreta(req)) return null;
  registrarFalha(ip);
  return erro("Senha incorreta.", 401);
}

/* ------------------------------------------------------------------ */
/*  Texto e CSV                                                       */
/* ------------------------------------------------------------------ */

/** Remove caracteres de controle e limita o tamanho. */
export const limpar = (v: unknown, max: number) =>
  String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

/** Escapa uma célula de CSV e neutraliza "injeção de fórmula" (=, +, -, @) ao abrir no Excel/Sheets. */
export function celulaCsv(v: unknown): string {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
