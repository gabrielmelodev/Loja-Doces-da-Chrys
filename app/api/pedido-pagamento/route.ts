import { buscarPedido, salvarPedido } from "@/lib/db";
import { negarSeExceder } from "@/lib/seguranca";

/** Cliente (com o link secreto do pedido) avisa que pagou. A loja confirma depois no admin. */
export async function POST(req: Request) {
  const lim = negarSeExceder(req, "pagamento", 20, 10 * 60_000); if (lim) return lim;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const p = await buscarPedido(String(b.token || ""));
  if (!p) return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });
  if (!["saiu para entrega", "entregue"].includes(p.status)) return Response.json({ erro: "O aviso de pagamento libera quando o pedido sair para entrega." }, { status: 400 });
  if (p.pago) return Response.json({ ok: true });
  const forma = ["Pix", "Dinheiro", "Cartão"].includes(String(b.forma)) ? String(b.forma) : "Pix";
  p.avisoPagamento = { forma, em: new Date().toISOString() };
  await salvarPedido(p);
  return Response.json({ ok: true });
}
