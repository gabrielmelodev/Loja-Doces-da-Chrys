import { lerCatalogo, validar, salvarCatalogo, checarSenha } from "@/lib/catalogo";
import { explicarErroBanco } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try { return Response.json(await lerCatalogo(), { headers: { "Cache-Control": "no-store" } }); }
  catch { return Response.json({ erro: "Catálogo não encontrado." }, { status: 500 }); }
}

export async function PUT(req: Request) {
  const negado = checarSenha(req); if (negado) return negado;
  let catalogo;
  try { catalogo = validar(await req.json()); }
  catch (e) { return Response.json({ erro: e instanceof Error ? e.message : "Catálogo inválido." }, { status: 400 }); }

  try { await salvarCatalogo(catalogo); }
  catch (e) { return Response.json({ erro: `Não foi possível gravar o catálogo. ${explicarErroBanco(e)}` }, { status: 500 }); }

  return Response.json(catalogo);
}
