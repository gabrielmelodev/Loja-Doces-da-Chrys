import { checarSenha } from "@/lib/catalogo";
import { obterUso, limparNaoUsadas } from "@/lib/uso";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const negado = checarSenha(req); if (negado) return negado;
  try { return Response.json(await obterUso()); }
  catch (e) { return Response.json({ erro: e instanceof Error ? e.message : "Não foi possível medir o uso." }, { status: 500 }); }
}

export async function POST(req: Request) {
  const negado = checarSenha(req); if (negado) return negado;
  try { return Response.json(await limparNaoUsadas()); }
  catch (e) { return Response.json({ erro: e instanceof Error ? e.message : "Não foi possível limpar." }, { status: 500 }); }
}
