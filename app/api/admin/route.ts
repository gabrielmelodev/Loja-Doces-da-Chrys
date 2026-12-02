import { checarAdmin, cookieEncerrado, criarCookieSessao, limitar, ipDe, erro, ok, mesmaOrigem } from "@/lib/seguranca";

export const dynamic = "force-dynamic";

/** Login: confere a senha (cabeçalho x-admin-password) e abre uma sessão por cookie HttpOnly de 8 horas. */
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return erro("Origem não autorizada.", 403);
  const lim = limitar(`login:${ipDe(req)}`, 30, 15 * 60_000);
  if (!lim.ok) return erro("Muitas tentativas. Aguarde alguns minutos.", 429);
  const negado = checarAdmin(req); if (negado) return negado;
  const fraca = (process.env.ADMIN_PASSWORD || "").length < 12;
  return ok({ ok: true, avisoSenhaFraca: fraca }, { headers: { "Set-Cookie": criarCookieSessao(req) } });
}

/** Informa se a sessão atual ainda é válida (usado ao recarregar a página). */
export async function GET(req: Request) {
  const negado = checarAdmin(req); if (negado) return negado;
  return ok();
}

/** Sair: apaga o cookie de sessão. */
export async function DELETE(req: Request) {
  if (!mesmaOrigem(req)) return erro("Origem não autorizada.", 403);
  return ok({ ok: true }, { headers: { "Set-Cookie": cookieEncerrado() } });
}
