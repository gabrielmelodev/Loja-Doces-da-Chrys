import { buscarLead, salvarLead } from "@/lib/db";
import { erro, lerJson, mesmaOrigem, negarSeExceder, ok } from "@/lib/seguranca";

export const dynamic = "force-dynamic";

/**
 * O cliente pede para não receber mais ofertas. Só acontece por POST (clique no botão da página),
 * nunca por GET, para que a pré-visualização de links do WhatsApp não descadastre ninguém sem querer.
 * O cupom já emitido continua valendo.
 */
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return erro("Origem não autorizada.", 403);
  const lim = negarSeExceder(req, "descadastrar", 20, 10 * 60_000); if (lim) return lim;
  const b = await lerJson(req, 512);
  const lead = b ? await buscarLead(String(b.token || "")).catch(() => null) : null;
  if (!lead) return erro("Link inválido ou já removido.", 404);
  if (!lead.optout) { lead.optout = { em: new Date().toISOString(), origem: "cliente" }; await salvarLead(lead); }
  return ok();
}
