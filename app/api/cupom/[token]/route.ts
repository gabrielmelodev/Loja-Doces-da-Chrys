import { buscarLead } from "@/lib/db";
import { cupomPublico } from "@/lib/leads";
import { erro, ok, negarSeExceder } from "@/lib/seguranca";

export const dynamic = "force-dynamic";

/** Dados do cupom para quem tem o link secreto. Não devolve telefone, e-mail nem CPF. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const lim = negarSeExceder(req, "cupom", 60, 10 * 60_000); if (lim) return lim;
  const { token } = await params;
  const lead = await buscarLead(token).catch(() => null);
  if (!lead) return erro("Cupom não encontrado.", 404);
  return ok(cupomPublico(lead));
}
